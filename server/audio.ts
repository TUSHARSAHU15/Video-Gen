import { execFile } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { GoogleGenAI } from '@google/genai';
import type { SceneItem, VoiceEngine } from '../src/types/project';
import {
  resolveFfmpegBin,
  resolveFfprobeBin,
  resolveKokoroModels,
  resolveUvBin,
  STUDIO_ROOT,
} from './env';
import { getStudioSettings, type TtsModel } from './settings';

const execFileAsync = promisify(execFile);

const FEMALE_GEMINI_VOICES = new Set([
  'Zephyr',
  'Kore',
  'Sulafat',
  'Aoede',
  'Leda',
  'Despina',
  'Autonoe',
  'Callirrhoe',
  'Erinome',
  'Laomedeia',
  'Achernar',
  'Vindemiatrix',
  'Pulcherrima',
]);

export class GeminiRateLimitError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'GeminiRateLimitError';
  }
}

export interface VoiceSynthesisOptions {
  engine: VoiceEngine;
  voice: string;
  language?: 'Hinglish' | 'Hindi' | 'English';
  preferredModel?: TtsModel;
}

export interface SceneSynthesisResult {
  durationSec: number;
  engineUsed: VoiceEngine;
  modelUsed?: TtsModel;
  voiceUsed: string;
  hash: string;
  notice?: string;
}

export interface BatchSynthesisResult {
  items: Array<{
    sceneId: string;
    durationSec: number;
    hash: string;
  }>;
  engineUsed: VoiceEngine;
  modelUsed?: TtsModel;
  voiceUsed: string;
  notice?: string;
}

interface SilenceInterval {
  start: number;
  end: number;
  mid: number;
  duration: number;
}

export function computeSceneAudioHash(
  scene: Pick<SceneItem, 'ttsText' | 'voiceStyle'>,
  engine: VoiceEngine,
  voice: string,
): string {
  const payload = JSON.stringify({
    text: (scene.ttsText || '').trim(),
    style: (scene.voiceStyle || '').trim(),
    engine,
    voice: voice || '',
  });
  return crypto.createHash('sha256').update(payload).digest('hex').slice(0, 16);
}

export function isRateLimitError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  const status = (err as { status?: number })?.status;
  if (status === 429) return true;
  return /429|RESOURCE_EXHAUSTED|rate.?limit|quota/i.test(msg);
}

export function mapVoiceToEdgeFallback(
  voice: string,
  language: 'Hinglish' | 'Hindi' | 'English' = 'Hinglish',
): string {
  if (/Neural$/i.test(voice)) return voice;
  const isFemale = FEMALE_GEMINI_VOICES.has(voice);
  if (language === 'English') {
    return isFemale ? 'en-IN-NeerjaExpressiveNeural' : 'en-IN-PrabhatNeural';
  }
  return isFemale ? 'hi-IN-SwaraNeural' : 'hi-IN-MadhurNeural';
}

export async function checkFfmpeg(): Promise<boolean> {
  try {
    await execFileAsync(resolveFfmpegBin(), ['-version']);
    await execFileAsync(resolveFfprobeBin(), ['-version']);
    return true;
  } catch {
    return false;
  }
}

export async function probeDuration(filePath: string): Promise<number> {
  const { stdout } = await execFileAsync(resolveFfprobeBin(), [
    '-v',
    'error',
    '-show_entries',
    'format=duration',
    '-of',
    'default=noprint_wrappers=1:nokey=1',
    filePath,
  ]);
  const parsed = Number.parseFloat(stdout.trim());
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new Error(`Invalid audio duration from ffprobe for ${path.basename(filePath)}`);
  }
  return parsed;
}

export async function masterVoice(rawPath: string, outMp3: string): Promise<number> {
  const tmpTrimmed = path.join(
    os.tmpdir(),
    `trimmed-${Date.now()}-${Math.random().toString(36).slice(2)}.wav`,
  );
  try {
    const trimAf =
      'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02,' +
      'areverse,' +
      'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,' +
      'areverse';

    await execFileAsync(resolveFfmpegBin(), [
      '-y',
      '-i',
      rawPath,
      '-af',
      trimAf,
      '-ar',
      '48000',
      '-ac',
      '1',
      tmpTrimmed,
    ]);

    let srcForMaster = tmpTrimmed;
    let dur = 0;
    try {
      dur = await probeDuration(tmpTrimmed);
    } catch {
      dur = 0;
    }
    if (dur < 0.5) {
      srcForMaster = rawPath;
      dur = await probeDuration(rawPath);
    }

    const fadeOutStart = Math.max(0.05, dur - 0.025);
    const masterAf = [
      'highpass=f=80',
      'equalizer=f=180:t=q:w=1.2:g=1.5',
      'equalizer=f=3200:t=q:w=1.3:g=2.0',
      'equalizer=f=7500:t=q:w=1.8:g=-1.2',
      'acompressor=threshold=-18dB:ratio=2.5:attack=10:release=80:makeup=1.5',
      'loudnorm=I=-15:TP=-1.5:LRA=9',
      `afade=t=in:st=0:d=0.015,afade=t=out:st=${fadeOutStart.toFixed(3)}:d=0.025`,
    ].join(',');

    fs.mkdirSync(path.dirname(outMp3), { recursive: true });
    await execFileAsync(resolveFfmpegBin(), [
      '-y',
      '-i',
      srcForMaster,
      '-af',
      masterAf,
      '-ar',
      '48000',
      '-ac',
      '2',
      '-c:a',
      'libmp3lame',
      '-b:a',
      '192k',
      outMp3,
    ]);

    return await probeDuration(outMp3);
  } finally {
    if (fs.existsSync(tmpTrimmed)) {
      fs.unlinkSync(tmpTrimmed);
    }
  }
}

export async function masterBgm(srcPath: string, durationSec: number, outMp3: string): Promise<void> {
  const targetSec = Math.max(20, durationSec);
  const fadeOutStart = Math.max(0.5, targetSec - 2.0);
  const af = [
    'highpass=f=45',
    'lowpass=f=12000',
    'equalizer=f=2200:t=q:w=1.1:g=-3.5',
    'loudnorm=I=-16:TP=-1.5:LRA=8',
    `afade=t=in:st=0:d=0.8,afade=t=out:st=${fadeOutStart.toFixed(3)}:d=2.0`,
  ].join(',');

  fs.mkdirSync(path.dirname(outMp3), { recursive: true });
  await execFileAsync(resolveFfmpegBin(), [
    '-y',
    '-stream_loop',
    '-1',
    '-i',
    srcPath,
    '-t',
    targetSec.toFixed(3),
    '-af',
    af,
    '-ar',
    '48000',
    '-ac',
    '2',
    '-c:a',
    'libmp3lame',
    '-b:a',
    '192k',
    outMp3,
  ]);
}

async function synthesizeEdgeRawAndMaster(text: string, edgeVoice: string, outMp3: string): Promise<number> {
  const tmpRaw = path.join(
    os.tmpdir(),
    `edge-${Date.now()}-${Math.random().toString(36).slice(2)}.mp3`,
  );
  try {
    await execFileAsync(resolveUvBin(), [
      'run',
      '--with',
      'edge-tts',
      'edge-tts',
      '--voice',
      edgeVoice,
      '--rate=+6%',
      '--text',
      text,
      '--write-media',
      tmpRaw,
    ]);
    return await masterVoice(tmpRaw, outMp3);
  } finally {
    if (fs.existsSync(tmpRaw)) {
      fs.unlinkSync(tmpRaw);
    }
  }
}

async function callGeminiTtsWithFallback(
  text: string,
  style: string,
  voice: string,
  preferredModel: TtsModel,
): Promise<{ wavBuffer: Buffer; modelUsed: TtsModel; fellBackModel: boolean }> {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey) {
    throw new GeminiRateLimitError('GEMINI_API_KEY is not configured.');
  }

  const alternateModel: TtsModel =
    preferredModel === 'gemini-3.8-flash-tts' ? 'gemini-3.8-flash-lite-tts' : 'gemini-3.8-flash-tts';
  const candidates: TtsModel[] = [preferredModel, alternateModel];

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { apiVersion: 'v1beta' },
  });

  let lastRateLimitErr: unknown = null;
  for (let i = 0; i < candidates.length; i++) {
    const model = candidates[i];
    try {
      const interaction = await ai.interactions.create({
        model,
        input: [
          {
            type: 'user_input',
            content: [
              {
                type: 'text',
                text,
                annotations: [
                  {
                    type: 'speech_metadata',
                    style,
                  },
                ],
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [{ voice: voice || 'Puck' }],
        },
      });

      const outputAudio = interaction.output_audio;
      if (!outputAudio?.data) {
        throw new Error(`Gemini TTS returned no audio (status=${interaction.status ?? 'unknown'})`);
      }
      return {
        wavBuffer: Buffer.from(outputAudio.data, 'base64'),
        modelUsed: model,
        fellBackModel: i > 0,
      };
    } catch (err) {
      if (isRateLimitError(err)) {
        lastRateLimitErr = err;
        console.warn(`[audio] Rate limit hit on ${model}, trying fallback...`);
        continue;
      }
      throw err;
    }
  }

  throw new GeminiRateLimitError(
    lastRateLimitErr instanceof Error
      ? lastRateLimitErr.message
      : 'Gemini TTS rate limit reached on all models.',
  );
}

async function detectSilences(
  wavPath: string,
  totalDur: number,
  noiseDb: number,
  minDurationSec: number,
): Promise<SilenceInterval[]> {
  const { stderr } = await execFileAsync(resolveFfmpegBin(), [
    '-i',
    wavPath,
    '-af',
    `silencedetect=noise=${noiseDb}dB:d=${minDurationSec}`,
    '-f',
    'null',
    '-',
  ]);

  const intervals: SilenceInterval[] = [];
  let pendingStart: number | null = null;

  for (const line of stderr.split(/\r?\n/)) {
    const startMatch = line.match(/silence_start:\s*([0-9.]+)/);
    if (startMatch) {
      pendingStart = Number.parseFloat(startMatch[1]);
      continue;
    }
    const endMatch = line.match(/silence_end:\s*([0-9.]+)\s*\|\s*silence_duration:\s*([0-9.]+)/);
    if (endMatch) {
      const end = Number.parseFloat(endMatch[1]);
      const duration = Number.parseFloat(endMatch[2]);
      const start = pendingStart ?? Math.max(0, end - duration);
      pendingStart = null;
      const mid = (start + end) / 2;
      if (mid > 0.4 && mid < totalDur - 0.4) {
        intervals.push({ start, end, mid, duration });
      }
    }
  }

  return intervals;
}

function pickSplitPoints(
  silences: SilenceInterval[],
  scenes: SceneItem[],
  totalDur: number,
): number[] {
  const n = scenes.length;
  if (n <= 1) return [];

  const weights = scenes.map((s) => {
    const cleaned = (s.ttsText || s.captionText || s.headline || '')
      .replace(/<[^>]+>/g, '')
      .trim();
    return Math.max(10, cleaned.length);
  });
  const totalWeight = weights.reduce((a, b) => a + b, 0);

  const expDur = weights.map((w) => (w / totalWeight) * totalDur);
  const minSeg = expDur.map((d) => Math.min(2.2, Math.max(1.2, d * 0.45)));

  const expected: number[] = [];
  let cum = 0;
  for (let k = 0; k < n - 1; k++) {
    cum += expDur[k];
    expected.push(cum);
  }

  const m = silences.length;
  const kCount = n - 1;
  if (m < kCount) {
    return expected;
  }

  // Dynamic programming to pick K strictly increasing silences maximizing duration - alignment penalty
  const NEG_INF = -1e12;
  const dp: number[][] = Array.from({ length: kCount }, () => Array(m).fill(NEG_INF));
  const prevIdx: number[][] = Array.from({ length: kCount }, () => Array(m).fill(-1));

  for (let j = 0; j < m; j++) {
    const s = silences[j];
    if (s.mid >= minSeg[0] && totalDur - s.mid >= minSeg[kCount]) {
      dp[0][j] = s.duration * 3.0 - Math.abs(s.mid - expected[0]);
    }
  }

  for (let k = 1; k < kCount; k++) {
    for (let j = k; j < m; j++) {
      const curr = silences[j];
      if (totalDur - curr.mid < minSeg[kCount]) continue;
      const score = curr.duration * 3.0 - Math.abs(curr.mid - expected[k]);
      for (let p = k - 1; p < j; p++) {
        if (dp[k - 1][p] <= NEG_INF / 2) continue;
        if (curr.mid - silences[p].mid < minSeg[k]) continue;
        const candidate = dp[k - 1][p] + score;
        if (candidate > dp[k][j]) {
          dp[k][j] = candidate;
          prevIdx[k][j] = p;
        }
      }
    }
  }

  let bestEnd = -1;
  let bestScore = NEG_INF / 2;
  for (let j = kCount - 1; j < m; j++) {
    if (dp[kCount - 1][j] > bestScore) {
      bestScore = dp[kCount - 1][j];
      bestEnd = j;
    }
  }

  if (bestEnd === -1) {
    return expected;
  }

  const chosen = Array<number>(kCount);
  let cur = bestEnd;
  for (let k = kCount - 1; k >= 0; k--) {
    chosen[k] = silences[cur].mid;
    cur = prevIdx[k][cur];
  }
  return chosen;
}

async function sliceWav(fullWav: string, startSec: number, endSec: number, outWav: string): Promise<void> {
  await execFileAsync(resolveFfmpegBin(), [
    '-y',
    '-i',
    fullWav,
    '-ss',
    startSec.toFixed(3),
    '-to',
    endSec.toFixed(3),
    '-c:a',
    'pcm_s16le',
    outWav,
  ]);
}

function getSceneText(scene: SceneItem): string {
  const text = scene.ttsText.trim() || scene.captionText.trim() || scene.headline.trim();
  if (!text) {
    throw new Error(`Scene ${scene.id} has empty script text.`);
  }
  return text;
}

export function mapVoiceToLocalKokoro(
  voice: string,
  language: 'Hinglish' | 'Hindi' | 'English' = 'Hinglish',
): { voice: string; lang: string } {
  if (/^(hf|hm|af|am)_/i.test(voice)) {
    return {
      voice,
      lang: voice.startsWith('h') ? 'hi' : 'en-us',
    };
  }
  const isFemale = FEMALE_GEMINI_VOICES.has(voice) || /Swara|Neerja/i.test(voice);
  if (language === 'English') {
    return { voice: isFemale ? 'af_heart' : 'am_puck', lang: 'en-us' };
  }
  return { voice: isFemale ? 'hf_alpha' : 'hm_omega', lang: 'hi' };
}

async function synthesizeKokoroScenes(
  scenes: SceneItem[],
  options: VoiceSynthesisOptions,
  mediaDir: string,
): Promise<{ items: BatchSynthesisResult['items']; voiceUsed: string }> {
  const models = resolveKokoroModels();
  if (!models) {
    throw new Error('Local Kokoro ONNX models not found in models/.');
  }

  const mapped = mapVoiceToLocalKokoro(options.voice || 'Puck', options.language);
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kokoro-'));
  const batchJsonPath = path.join(tmpDir, 'batch.json');
  const scriptPath = path.join(STUDIO_ROOT, 'server', 'kokoro_tts.py');

  try {
    const jobs = scenes.map((scene, idx) => ({
      sceneId: scene.id,
      text: getSceneText(scene),
      voice: mapped.voice,
      lang: mapped.lang,
      speed: 1.03,
      out_wav: path.join(tmpDir, `raw-${idx}.wav`),
    }));
    fs.writeFileSync(batchJsonPath, JSON.stringify(jobs), 'utf-8');

    await execFileAsync(
      resolveUvBin(),
      [
        'run',
        '--with',
        'kokoro-onnx',
        '--with',
        'soundfile',
        'python',
        scriptPath,
        '--model',
        models.modelPath,
        '--voices',
        models.voicesPath,
        '--batch-json',
        batchJsonPath,
      ],
      { maxBuffer: 10 * 1024 * 1024, timeout: 180_000 },
    );

    const items: BatchSynthesisResult['items'] = [];
    for (let i = 0; i < scenes.length; i++) {
      const scene = scenes[i];
      const safeId = scene.id.toLowerCase().replace(/[^a-z0-9_-]/g, '-');
      const outMp3 = path.join(mediaDir, `${safeId}.mp3`);
      const durationSec = await masterVoice(jobs[i].out_wav, outMp3);
      items.push({
        sceneId: scene.id,
        durationSec,
        hash: computeSceneAudioHash(scene, options.engine, options.voice),
      });
    }
    return { items, voiceUsed: mapped.voice };
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

async function synthesizeEdgeScenes(
  scenes: SceneItem[],
  options: VoiceSynthesisOptions,
  mediaDir: string,
): Promise<{ items: BatchSynthesisResult['items']; voiceUsed: string }> {
  const edgeVoice = mapVoiceToEdgeFallback(options.voice || 'Puck', options.language);
  const items: BatchSynthesisResult['items'] = [];
  for (const scene of scenes) {
    const safeId = scene.id.toLowerCase().replace(/[^a-z0-9_-]/g, '-');
    const outMp3 = path.join(mediaDir, `${safeId}.mp3`);
    const durationSec = await synthesizeEdgeRawAndMaster(getSceneText(scene), edgeVoice, outMp3);
    items.push({
      sceneId: scene.id,
      durationSec,
      hash: computeSceneAudioHash(scene, options.engine, options.voice),
    });
  }
  return { items, voiceUsed: edgeVoice };
}

async function runFallbackVoices(
  scenes: SceneItem[],
  options: VoiceSynthesisOptions,
  mediaDir: string,
  reasonPrefix: string,
): Promise<BatchSynthesisResult> {
  const { ttsFallback } = getStudioSettings();
  const hasKokoro = Boolean(resolveKokoroModels());

  if (ttsFallback === 'local' && hasKokoro) {
    const res = await synthesizeKokoroScenes(scenes, options, mediaDir);
    return {
      items: res.items,
      engineUsed: 'local',
      voiceUsed: res.voiceUsed,
      notice: `${reasonPrefix} — generated locally offline with Kokoro (${res.voiceUsed}).`,
    };
  }

  try {
    const res = await synthesizeEdgeScenes(scenes, options, mediaDir);
    return {
      items: res.items,
      engineUsed: 'edge',
      voiceUsed: res.voiceUsed,
      notice: `${reasonPrefix} — switched to Free Edge voice (${res.voiceUsed}).`,
    };
  } catch (edgeErr) {
    if (hasKokoro) {
      const res = await synthesizeKokoroScenes(scenes, options, mediaDir);
      return {
        items: res.items,
        engineUsed: 'local',
        voiceUsed: res.voiceUsed,
        notice: `${reasonPrefix} — generated locally offline with Kokoro (${res.voiceUsed}).`,
      };
    }
    throw edgeErr;
  }
}

export async function synthesizeSceneVoiceWithFallback(
  scene: SceneItem,
  options: VoiceSynthesisOptions,
  outMp3: string,
): Promise<SceneSynthesisResult> {
  if (options.engine === 'custom') {
    throw new Error('Custom engine expects an uploaded audio file rather than TTS synthesis.');
  }

  const text = getSceneText(scene);
  const preferredModel = options.preferredModel || getStudioSettings().ttsModel;
  const hash = computeSceneAudioHash(scene, options.engine, options.voice);
  const mediaDir = path.dirname(outMp3);

  if (options.engine === 'local') {
    const res = await synthesizeKokoroScenes([scene], options, mediaDir);
    return {
      durationSec: res.items[0].durationSec,
      engineUsed: 'local',
      voiceUsed: res.voiceUsed,
      hash,
    };
  }

  if (options.engine === 'edge') {
    const edgeVoice = mapVoiceToEdgeFallback(options.voice, options.language);
    try {
      const durationSec = await synthesizeEdgeRawAndMaster(text, edgeVoice, outMp3);
      return { durationSec, engineUsed: 'edge', voiceUsed: edgeVoice, hash };
    } catch (edgeErr) {
      if (resolveKokoroModels()) {
        const res = await synthesizeKokoroScenes([scene], options, mediaDir);
        return {
          durationSec: res.items[0].durationSec,
          engineUsed: 'local',
          voiceUsed: res.voiceUsed,
          hash,
          notice: `Edge TTS unavailable — generated locally offline with Kokoro (${res.voiceUsed}).`,
        };
      }
      throw edgeErr;
    }
  }

  const tmpWav = path.join(
    os.tmpdir(),
    `gemini-${Date.now()}-${Math.random().toString(36).slice(2)}.wav`,
  );
  try {
    const { wavBuffer, modelUsed, fellBackModel } = await callGeminiTtsWithFallback(
      text,
      scene.voiceStyle || 'energetic, natural promo narrator',
      options.voice || 'Puck',
      preferredModel,
    );
    fs.writeFileSync(tmpWav, wavBuffer);
    const durationSec = await masterVoice(tmpWav, outMp3);
    return {
      durationSec,
      engineUsed: 'gemini',
      modelUsed,
      voiceUsed: options.voice || 'Puck',
      hash,
      notice: fellBackModel
        ? `Primary Gemini TTS hit rate limit — used ${modelUsed} automatically.`
        : undefined,
    };
  } catch (err) {
    if (err instanceof GeminiRateLimitError) {
      const fb = await runFallbackVoices([scene], options, mediaDir, 'Gemini audio quota reached');
      return {
        durationSec: fb.items[0].durationSec,
        engineUsed: fb.engineUsed,
        voiceUsed: fb.voiceUsed,
        hash,
        notice: fb.notice,
      };
    }
    throw err;
  } finally {
    if (fs.existsSync(tmpWav)) {
      fs.unlinkSync(tmpWav);
    }
  }
}

export async function synthesizeBatchVoices(
  scenes: SceneItem[],
  options: VoiceSynthesisOptions,
  mediaDir: string,
): Promise<BatchSynthesisResult> {
  if (scenes.length === 0) {
    return { items: [], engineUsed: options.engine, voiceUsed: options.voice };
  }

  if (options.engine === 'custom') {
    throw new Error('Custom engine expects uploaded audio files.');
  }

  const preferredModel = options.preferredModel || getStudioSettings().ttsModel;

  if (options.engine === 'local') {
    const res = await synthesizeKokoroScenes(scenes, options, mediaDir);
    return {
      items: res.items,
      engineUsed: 'local',
      voiceUsed: res.voiceUsed,
      notice: `Generated ${scenes.length} scenes locally offline with Kokoro (${res.voiceUsed}).`,
    };
  }

  if (options.engine === 'edge') {
    try {
      const res = await synthesizeEdgeScenes(scenes, options, mediaDir);
      return { items: res.items, engineUsed: 'edge', voiceUsed: res.voiceUsed };
    } catch (edgeErr) {
      if (resolveKokoroModels()) {
        const res = await synthesizeKokoroScenes(scenes, options, mediaDir);
        return {
          items: res.items,
          engineUsed: 'local',
          voiceUsed: res.voiceUsed,
          notice: `Edge TTS unavailable — generated locally offline with Kokoro (${res.voiceUsed}).`,
        };
      }
      throw edgeErr;
    }
  }

  // 1-Request Batch Gemini TTS (strip internal tags so only inter-scene <long pause> boundaries appear)
  const combinedTranscript = scenes
    .map((s) =>
      getSceneText(s)
        .replace(/<[^>]+>/g, '')
        .replace(/\s+/g, ' ')
        .trim(),
    )
    .join('\n\n<long pause> <long pause>\n\n');
  const styleSummary =
    scenes.find((s) => s.voiceStyle?.trim())?.voiceStyle ||
    'Conversational, upbeat, natural promo narrator; clear pause between sections';

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gemini-batch-'));
  const fullWav = path.join(tmpDir, 'full.wav');

  try {
    const { wavBuffer, modelUsed, fellBackModel } = await callGeminiTtsWithFallback(
      combinedTranscript,
      styleSummary,
      options.voice || 'Puck',
      preferredModel,
    );
    fs.writeFileSync(fullWav, wavBuffer);

    const totalDur = await probeDuration(fullWav);
    let silences = await detectSilences(fullWav, totalDur, -38, 0.45);
    if (silences.length < scenes.length - 1) {
      silences = await detectSilences(fullWav, totalDur, -32, 0.25);
    }

    const splitPoints = pickSplitPoints(silences, scenes, totalDur);
    const boundaries = [0, ...splitPoints, totalDur];

    const items: BatchSynthesisResult['items'] = [];
    for (let i = 0; i < scenes.length; i++) {
      const scene = scenes[i];
      const safeId = scene.id.toLowerCase().replace(/[^a-z0-9_-]/g, '-');
      const slicePath = path.join(tmpDir, `slice-${i}.wav`);
      const outMp3 = path.join(mediaDir, `${safeId}.mp3`);

      await sliceWav(fullWav, boundaries[i], boundaries[i + 1], slicePath);
      const durationSec = await masterVoice(slicePath, outMp3);
      items.push({
        sceneId: scene.id,
        durationSec,
        hash: computeSceneAudioHash(scene, options.engine, options.voice),
      });
    }

    const notice = fellBackModel
      ? `Generated ${scenes.length} scenes in 1 batch request using ${modelUsed} (primary model rate-limited).`
      : `Generated ${scenes.length} scenes in 1 Gemini batch request (${modelUsed}).`;

    return {
      items,
      engineUsed: 'gemini',
      modelUsed,
      voiceUsed: options.voice || 'Puck',
      notice,
    };
  } catch (err) {
    if (err instanceof GeminiRateLimitError) {
      return await runFallbackVoices(scenes, options, mediaDir, 'Gemini audio quota reached');
    }
    throw err;
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}
