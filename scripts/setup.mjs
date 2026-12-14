import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { ensureBrowser } from '@remotion/renderer';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STUDIO_ROOT = path.resolve(__dirname, '..');

const MODEL_FILES = [
  {
    name: 'kokoro-v1.0.int8.onnx',
    url: 'https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.int8.onnx',
  },
  {
    name: 'voices-v1.0.bin',
    url: 'https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin',
  },
];

async function canRun(cmd, args = ['--version'], useShell = false) {
  try {
    await execFileAsync(cmd, args, {
      timeout: 10000,
      windowsHide: true,
      shell: useShell,
    });
    return true;
  } catch {
    return false;
  }
}

function resolveBin(envVarName, candidates, fallback) {
  const override = process.env[envVarName]?.trim();
  if (override) return override;
  for (const candidate of candidates) {
    if (candidate && fs.existsSync(candidate)) return candidate;
  }
  return fallback;
}

async function downloadFile(url, dest) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const tmp = `${dest}.tmp`;
  console.log(`[setup] Downloading ${path.basename(dest)}...`);
  const res = await fetch(url, { redirect: 'follow' });
  if (!res.ok || !res.body) {
    throw new Error(`HTTP ${res.status} downloading ${url}`);
  }
  await pipeline(Readable.fromWeb(res.body), fs.createWriteStream(tmp));
  fs.renameSync(tmp, dest);
  const mb = (fs.statSync(dest).size / (1024 * 1024)).toFixed(1);
  console.log(`[setup] Saved ${path.basename(dest)} (${mb} MB)`);
}

function parseHasGeminiKey() {
  if (process.env.GEMINI_API_KEY?.trim() || process.env.GOOGLE_API_KEY?.trim()) {
    return true;
  }
  const envPath = path.join(STUDIO_ROOT, '.env');
  if (!fs.existsSync(envPath)) return false;
  for (const raw of fs.readFileSync(envPath, 'utf-8').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const k = line.slice(0, eq).trim().replace(/^export\s+/, '');
    const v = line.slice(eq + 1).trim();
    if ((k === 'GEMINI_API_KEY' || k === 'GOOGLE_API_KEY') && v.length > 0) {
      return true;
    }
  }
  return false;
}

async function main() {
  console.log('[setup] Configuring Promo Video Studio...');

  // 1. Ensure .env exists (without overwriting an existing one)
  const envPath = path.join(STUDIO_ROOT, '.env');
  const envExamplePath = path.join(STUDIO_ROOT, '.env.example');
  if (!fs.existsSync(envPath) && fs.existsSync(envExamplePath)) {
    fs.copyFileSync(envExamplePath, envPath);
    console.log('[setup] Created .env from .env.example');
  }

  // 2. Ensure Kokoro ONNX local TTS models exist
  const modelsDir = process.env.KOKORO_MODELS_DIR?.trim() || path.join(STUDIO_ROOT, 'models');
  fs.mkdirSync(modelsDir, { recursive: true });
  let kokoroModelsOk = true;
  for (const file of MODEL_FILES) {
    const dest = path.join(modelsDir, file.name);
    if (fs.existsSync(dest) && fs.statSync(dest).size > 1024 * 1024) {
      console.log(`[setup] Model present: ${file.name}`);
      continue;
    }
    try {
      await downloadFile(file.url, dest);
    } catch (err) {
      kokoroModelsOk = false;
      console.warn(`[setup] Warning: failed to download ${file.name}: ${err.message}`);
    }
  }

  // 3. Verify ffmpeg & ffprobe
  const ffmpegBin = resolveBin(
    'FFMPEG_BIN',
    ['/opt/homebrew/bin/ffmpeg', '/usr/local/bin/ffmpeg'],
    'ffmpeg',
  );
  const ffprobeBin = resolveBin(
    'FFPROBE_BIN',
    ['/opt/homebrew/bin/ffprobe', '/usr/local/bin/ffprobe'],
    'ffprobe',
  );
  const ffmpegOk = await canRun(ffmpegBin, ['-version']);
  const ffprobeOk = await canRun(ffprobeBin, ['-version']);

  // 4. Warm Python uv cache for local Kokoro + Edge TTS
  const home = os.homedir();
  const uvBin = resolveBin(
    'UV_BIN',
    process.platform === 'win32'
      ? [path.join(home, '.local', 'bin', 'uv.exe'), path.join(home, '.cargo', 'bin', 'uv.exe')]
      : [
          path.join(home, '.local', 'bin', 'uv'),
          path.join(home, '.cargo', 'bin', 'uv'),
          '/opt/homebrew/bin/uv',
          '/usr/local/bin/uv',
        ],
    'uv',
  );
  let uvOk = await canRun(uvBin, ['--version']);
  let pythonTtsOk = false;
  if (uvOk) {
    console.log('[setup] Warming uv cache for local Kokoro & Edge TTS...');
    try {
      await execFileAsync(
        uvBin,
        [
          'run',
          '--with',
          'kokoro-onnx',
          '--with',
          'soundfile',
          '--with',
          'edge-tts',
          'python',
          '-c',
          'import kokoro_onnx, soundfile, edge_tts; print("ok")',
        ],
        { timeout: 300000, windowsHide: true },
      );
      pythonTtsOk = true;
    } catch (err) {
      console.warn(`[setup] Warning: uv TTS warmup failed: ${err.message}`);
    }
  } else {
    console.warn('[setup] Warning: uv not found. Local Kokoro/Edge TTS requires uv (https://docs.astral.sh/uv/).');
  }

  // 5. Ensure Remotion Chrome Headless Shell is installed
  console.log('[setup] Ensuring Remotion headless browser is ready...');
  let browserOk = false;
  try {
    await ensureBrowser({ logLevel: 'info' });
    browserOk = true;
  } catch (err) {
    console.warn(`[setup] Warning: ensureBrowser failed: ${err.message}`);
  }

  // 6. Check OpenCode CLI
  const opencodeBin = resolveBin(
    'OPENCODE_BIN',
    process.platform === 'win32'
      ? [path.join(home, '.opencode', 'bin', 'opencode.exe')]
      : [
          path.join(home, '.opencode', 'bin', 'opencode'),
          '/opt/homebrew/bin/opencode',
          '/usr/local/bin/opencode',
        ],
    'opencode',
  );
  const opencodeOk = await canRun(opencodeBin, ['--version'], process.platform === 'win32');

  // 7. Summary
  const hasBgm = fs.existsSync(path.join(STUDIO_ROOT, 'assets', 'bgm', 'wholesome.mp3'));
  const hasGemini = parseHasGeminiKey();

  console.log('\n[setup] Capability Summary:');
  console.log(`  - Starter BGM & SFX assets : ${hasBgm ? 'READY' : 'MISSING'}`);
  console.log(`  - ffmpeg / ffprobe         : ${ffmpegOk && ffprobeOk ? 'READY' : 'MISSING (install ffmpeg)'}`);
  console.log(`  - Remotion headless browser: ${browserOk ? 'READY' : 'CHECK LOGS'}`);
  console.log(`  - Local Kokoro + Edge TTS  : ${kokoroModelsOk && pythonTtsOk ? 'READY' : 'PARTIAL (needs uv + models)'}`);
  console.log(`  - OpenCode AI CLI          : ${opencodeOk ? 'READY' : 'NOT FOUND (template/Gemini storyboard still works)'}`);
  console.log(`  - Gemini API Key (.env)    : ${hasGemini ? 'CONFIGURED' : 'OPTIONAL (add in Settings UI or .env)'}`);
}

main().catch((err) => {
  console.error('[setup] Fatal error:', err);
  process.exit(1);
});
