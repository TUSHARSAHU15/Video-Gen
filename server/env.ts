import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const STUDIO_ROOT = path.resolve(__dirname, '..');
export const PROJECTS_DIR = path.join(STUDIO_ROOT, 'projects');

export type KeySource = 'local-env' | 'process' | 'none';

let keySource: KeySource = 'none';

function parseEnvFile(filePath: string): Record<string, string> {
  const result: Record<string, string> = {};
  if (!fs.existsSync(filePath)) return result;
  const lines = fs.readFileSync(filePath, 'utf-8').split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const cleaned = line.startsWith('export ') ? line.slice(7).trim() : line;
    const eqIdx = cleaned.indexOf('=');
    if (eqIdx === -1) continue;
    const key = cleaned.slice(0, eqIdx).trim();
    let val = cleaned.slice(eqIdx + 1).trim();
    if (
      val.length >= 2 &&
      ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'")))
    ) {
      val = val.slice(1, -1);
    }
    if (key) result[key] = val;
  }
  return result;
}

export function loadStudioEnv(): void {
  if (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY) {
    keySource = 'process';
    return;
  }

  const localEnv = parseEnvFile(path.join(STUDIO_ROOT, '.env'));
  for (const [k, v] of Object.entries(localEnv)) {
    if (!process.env[k]) process.env[k] = v;
  }
  if (localEnv.GEMINI_API_KEY || localEnv.GOOGLE_API_KEY) {
    keySource = 'local-env';
    return;
  }

  keySource = 'none';
}

export function hasGeminiApiKey(): boolean {
  return Boolean(process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY);
}

export function getKeyInfo(): {
  hasGeminiKey: boolean;
  maskedKey: string | null;
  source: KeySource;
} {
  const key = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
  if (!key) {
    return { hasGeminiKey: false, maskedKey: null, source: 'none' };
  }
  const suffix = key.length >= 4 ? key.slice(-4) : key;
  return {
    hasGeminiKey: true,
    maskedKey: `••••••••${suffix}`,
    source: keySource === 'none' ? 'process' : keySource,
  };
}

export function saveGeminiApiKey(rawKey: string): void {
  const clean = rawKey.trim();
  if (!clean) {
    throw new Error('API key cannot be empty.');
  }

  const envPath = path.join(STUDIO_ROOT, '.env');
  const existingLines = fs.existsSync(envPath)
    ? fs.readFileSync(envPath, 'utf-8').split(/\r?\n/)
    : [];

  const filtered = existingLines.filter((line) => {
    const t = line.trim();
    return !(t.startsWith('GEMINI_API_KEY=') || t.startsWith('export GEMINI_API_KEY='));
  });
  while (filtered.length > 0 && filtered[filtered.length - 1] === '') {
    filtered.pop();
  }
  filtered.push(`GEMINI_API_KEY=${clean}`);
  fs.writeFileSync(envPath, `${filtered.join('\n')}\n`, 'utf-8');

  process.env.GEMINI_API_KEY = clean;
  keySource = 'local-env';
}

export function clearGeminiApiKey(): void {
  const envPath = path.join(STUDIO_ROOT, '.env');
  if (fs.existsSync(envPath)) {
    const existingLines = fs.readFileSync(envPath, 'utf-8').split(/\r?\n/);
    const filtered = existingLines.filter((line) => {
      const t = line.trim();
      return !(t.startsWith('GEMINI_API_KEY=') || t.startsWith('export GEMINI_API_KEY='));
    });
    fs.writeFileSync(envPath, `${filtered.join('\n').trim()}\n`, 'utf-8');
  }
  delete process.env.GEMINI_API_KEY;
  delete process.env.GOOGLE_API_KEY;
  keySource = 'none';
}

function resolveBinary(
  envVarName: string,
  candidates: string[],
  fallback: string,
): string {
  const override = process.env[envVarName]?.trim();
  if (override) {
    return override;
  }
  for (const candidate of candidates) {
    if (candidate && fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return fallback;
}

export function resolveFfmpegBin(): string {
  return resolveBinary(
    'FFMPEG_BIN',
    ['/opt/homebrew/bin/ffmpeg', '/usr/local/bin/ffmpeg'],
    'ffmpeg',
  );
}

export function resolveFfprobeBin(): string {
  return resolveBinary(
    'FFPROBE_BIN',
    ['/opt/homebrew/bin/ffprobe', '/usr/local/bin/ffprobe'],
    'ffprobe',
  );
}

export function resolveUvBin(): string {
  const home = os.homedir();
  const candidates =
    process.platform === 'win32'
      ? [
          path.join(home, '.local', 'bin', 'uv.exe'),
          path.join(home, '.cargo', 'bin', 'uv.exe'),
        ]
      : [
          path.join(home, '.local', 'bin', 'uv'),
          path.join(home, '.cargo', 'bin', 'uv'),
          '/opt/homebrew/bin/uv',
          '/usr/local/bin/uv',
        ];
  return resolveBinary('UV_BIN', candidates, 'uv');
}

export function resolveOpencodeBin(): string {
  const home = os.homedir();
  const candidates =
    process.platform === 'win32'
      ? [path.join(home, '.opencode', 'bin', 'opencode.exe')]
      : [
          path.join(home, '.opencode', 'bin', 'opencode'),
          '/opt/homebrew/bin/opencode',
          '/usr/local/bin/opencode',
        ];
  return resolveBinary('OPENCODE_BIN', candidates, 'opencode');
}

export async function checkOpencode(): Promise<boolean> {
  try {
    await execFileAsync(resolveOpencodeBin(), ['--version'], {
      timeout: 5000,
      windowsHide: true,
      shell: process.platform === 'win32',
    });
    return true;
  } catch {
    return false;
  }
}

export function resolveKokoroModels(): { modelPath: string; voicesPath: string } | null {
  const candidates = [
    process.env.KOKORO_MODELS_DIR?.trim(),
    path.join(STUDIO_ROOT, 'models'),
  ].filter((d): d is string => Boolean(d));
  for (const dir of candidates) {
    const modelPath = path.join(dir, 'kokoro-v1.0.int8.onnx');
    const voicesPath = path.join(dir, 'voices-v1.0.bin');
    if (fs.existsSync(modelPath) && fs.existsSync(voicesPath)) {
      return { modelPath, voicesPath };
    }
  }
  return null;
}
