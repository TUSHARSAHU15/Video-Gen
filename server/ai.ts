import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { GoogleGenAI } from '@google/genai';
import type { ProjectConfig, SceneItem } from '../src/types/project';
import { isRateLimitError } from './audio';
import { resolveOpencodeBin } from './env';
import { getStudioSettings } from './settings';
import { getProjectMediaDir } from './storage';

function runOpencodeCli(args: string[], timeoutMs = 120_000): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn(resolveOpencodeBin(), args, {
      cwd: os.tmpdir(),
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    const outChunks: Buffer[] = [];
    const errChunks: Buffer[] = [];
    let settled = false;

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      child.kill('SIGKILL');
      reject(new Error(`OpenCode CLI timed out after ${timeoutMs / 1000}s`));
    }, timeoutMs);

    child.stdout.on('data', (chunk: Buffer) => outChunks.push(chunk));
    child.stderr.on('data', (chunk: Buffer) => errChunks.push(chunk));
    child.on('error', (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(err);
    });
    child.on('close', (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      const stdout = Buffer.concat(outChunks).toString('utf-8');
      const stderr = Buffer.concat(errChunks).toString('utf-8');
      if (code === 0) {
        resolve(stdout);
      } else {
        reject(new Error(`OpenCode CLI exited with code ${code}: ${stderr || stdout}`));
      }
    });
  });
}

const STORYBOARD_SCHEMA = {
  type: 'object',
  properties: {
    scenes: {
      type: 'array',
      description: 'Ordered list of 6 to 8 promotional video scenes.',
      items: {
        type: 'object',
        properties: {
          template: {
            type: 'string',
            enum: ['hook', 'problems', 'hero', 'phone', 'laptop', 'metrics', 'cta'],
          },
          variant: {
            type: 'string',
            enum: ['light', 'dark', 'warm'],
          },
          badge: { type: 'string' },
          headline: { type: 'string' },
          subheadline: { type: 'string' },
          bullets: {
            type: 'array',
            items: { type: 'string' },
          },
          metrics: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                label: { type: 'string' },
                value: { type: 'string' },
              },
              required: ['label', 'value'],
            },
          },
          screenshotAssetId: {
            type: 'string',
            description: 'Optional asset ID from the provided screenshots list that matches this scene.',
          },
          ttsText: {
            type: 'string',
            description: 'Conversational spoken voiceover script.',
          },
          captionText: {
            type: 'string',
            description: 'Clean display subtitle text matching ttsText without bracket tags.',
          },
          voiceStyle: {
            type: 'string',
            description: 'Acting delivery direction for TTS (e.g., upbeat creator, warm, confident).',
          },
          sfxCue: {
            type: 'string',
            enum: ['none', 'clock', 'reveal', 'chime', 'cta'],
          },
          visualType: {
            type: 'string',
            enum: [
              'auto',
              'taxi-ride',
              'bus-route',
              'map-tracking',
              'food-delivery',
              'clinic-health',
              'school-edu',
              'ecommerce-cart',
              'analytics-growth',
            ],
            description:
              'Topic-specific animated illustration for this scene (e.g. taxi-ride for taxi/cab apps, bus-route for bus/transit systems, map-tracking for GPS/live tracking, food-delivery for delivery apps, clinic-health for medical/clinic, school-edu for education, ecommerce-cart for shopping, analytics-growth for SaaS/dashboards). Use auto for generic scenes.',
          },
          layoutStyle: {
            type: 'string',
            enum: ['standard', 'kinetic-statement', 'bento-grid', 'timeline', 'spotlight', 'split'],
            description:
              'Visual composition for this scene. Vary layoutStyle across consecutive scenes so every scene looks unique and non-templated.',
          },
          customSvg: {
            type: 'object',
            description:
              'Optional bespoke multi-layer animated SVG illustration tailored to the exact product niche (use viewBox "0 0 600 320" and fill/stroke "primary", "accent", "text", or hex colors).',
            properties: {
              viewBox: { type: 'string' },
              title: { type: 'string' },
              layers: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    kind: { type: 'string', enum: ['path', 'rect', 'circle', 'ellipse', 'line', 'text'] },
                    d: { type: 'string' },
                    x: { type: 'number' },
                    y: { type: 'number' },
                    width: { type: 'number' },
                    height: { type: 'number' },
                    rx: { type: 'number' },
                    cx: { type: 'number' },
                    cy: { type: 'number' },
                    r: { type: 'number' },
                    ry: { type: 'number' },
                    x1: { type: 'number' },
                    y1: { type: 'number' },
                    x2: { type: 'number' },
                    y2: { type: 'number' },
                    text: { type: 'string' },
                    fontSize: { type: 'number' },
                    fill: { type: 'string' },
                    stroke: { type: 'string' },
                    strokeWidth: { type: 'number' },
                    opacity: { type: 'number' },
                    motion: { type: 'string', enum: ['none', 'bob', 'drive', 'spin', 'pulse', 'draw', 'pop'] },
                    speed: { type: 'number' },
                  },
                  required: ['id', 'kind'],
                },
              },
            },
            required: ['viewBox', 'layers'],
          },
        },
        required: [
          'template',
          'variant',
          'badge',
          'headline',
          'subheadline',
          'bullets',
          'metrics',
          'ttsText',
          'captionText',
          'voiceStyle',
          'sfxCue',
        ],
      },
    },
  },
  required: ['scenes'],
};

interface GeneratedSceneRaw {
  template?: SceneItem['template'];
  variant?: SceneItem['variant'];
  badge?: string;
  headline?: string;
  subheadline?: string;
  bullets?: string[];
  metrics?: { label: string; value: string }[];
  screenshotAssetId?: string;
  ttsText?: string;
  captionText?: string;
  voiceStyle?: string;
  sfxCue?: SceneItem['sfxCue'];
  visualType?: SceneItem['visualType'];
  layoutStyle?: SceneItem['layoutStyle'];
  customSvg?: SceneItem['customSvg'];
}

export interface StoryboardGenerationResult {
  scenes: SceneItem[];
  modelUsed: string;
  notice: string;
}

const VALID_TEMPLATES = new Set<SceneItem['template']>([
  'hook',
  'problems',
  'hero',
  'phone',
  'laptop',
  'metrics',
  'cta',
]);
const VALID_VARIANTS = new Set<SceneItem['variant']>(['light', 'dark', 'warm']);
const VALID_SFX = new Set<SceneItem['sfxCue']>(['none', 'clock', 'reveal', 'chime', 'cta']);
const VALID_VISUALS = new Set<NonNullable<SceneItem['visualType']>>([
  'auto',
  'taxi-ride',
  'bus-route',
  'map-tracking',
  'food-delivery',
  'clinic-health',
  'school-edu',
  'ecommerce-cart',
  'analytics-growth',
]);
const VALID_LAYOUTS = new Set<NonNullable<SceneItem['layoutStyle']>>([
  'standard',
  'kinetic-statement',
  'bento-grid',
  'timeline',
  'spotlight',
  'split',
]);

function inferVisualFromPrompt(prompt: string, template: SceneItem['template']): SceneItem['visualType'] {
  if (template === 'hero' || template === 'cta') return 'auto';
  const p = prompt.toLowerCase();
  if (/\b(taxi|cab|uber|ola|ride|rickshaw|auto\s*booking)\b/.test(p)) return 'taxi-ride';
  if (/\b(bus|transit|shuttle|metro|fleet|school\s*bus)\b/.test(p)) return 'bus-route';
  if (/\b(gps|track|location|map|route|navigation)\b/.test(p)) return 'map-tracking';
  if (/\b(food|delivery|courier|restaurant|zomato|swiggy|parcel)\b/.test(p)) return 'food-delivery';
  if (/\b(clinic|hospital|doctor|health|patient|medical|dental)\b/.test(p)) return 'clinic-health';
  if (/\b(school|student|college|learn|course|tuition|exam)\b/.test(p)) return 'school-edu';
  if (/\b(shop|store|cart|ecommerce|order|product|retail)\b/.test(p)) return 'ecommerce-cart';
  if (/\b(analytics|dashboard|saas|crm|revenue|growth|invoice)\b/.test(p)) return 'analytics-growth';
  return 'auto';
}

function normalizeGeneratedScenes(
  rawScenes: GeneratedSceneRaw[],
  project: ProjectConfig,
): SceneItem[] {
  const screenshots = project.assets.filter((a) => a.kind === 'mobile' || a.kind === 'web');
  const validAssetIds = new Set(screenshots.map((s) => s.id));
  const fps = project.context.fps || 30;

  return rawScenes.map((s, idx) => {
    const rawTts = String(s.ttsText || s.captionText || s.headline || '').trim();
    const rawCaption = String(s.captionText || rawTts)
      .replace(/<[^>]+>/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    const words = rawCaption.split(/\s+/).filter(Boolean).length;
    const estSec = Math.max(3.2, Math.min(9.5, Number((words / 2.6).toFixed(2))));
    const padSec = idx === rawScenes.length - 1 ? 1.4 : 0.35;
    const durationFrames = Math.max(
      idx === rawScenes.length - 1 ? 180 : 120,
      Math.ceil((estSec + padSec) * fps),
    );

    const template = s.template && VALID_TEMPLATES.has(s.template) ? s.template : 'phone';
    const variant = s.variant && VALID_VARIANTS.has(s.variant) ? s.variant : 'light';
    const sfxCue = s.sfxCue && VALID_SFX.has(s.sfxCue) ? s.sfxCue : 'none';
    const visualType =
      s.visualType && VALID_VISUALS.has(s.visualType)
        ? s.visualType
        : inferVisualFromPrompt(`${project.context.brandName} ${project.context.prompt}`, template);
    const layoutStyle =
      s.layoutStyle && VALID_LAYOUTS.has(s.layoutStyle)
        ? s.layoutStyle
        : idx === 0
          ? 'kinetic-statement'
          : idx === 2
            ? 'bento-grid'
            : idx === 4
              ? 'timeline'
              : 'standard';
    const customSvg =
      s.customSvg && Array.isArray(s.customSvg.layers) && s.customSvg.layers.length > 0
        ? s.customSvg
        : undefined;

    return {
      id: `scene-${String(idx + 1).padStart(2, '0')}`,
      template,
      variant,
      badge: s.badge || `SCENE ${idx + 1}`,
      headline: s.headline || '',
      subheadline: s.subheadline || '',
      bullets: Array.isArray(s.bullets) ? s.bullets.map(String) : [],
      metrics: Array.isArray(s.metrics)
        ? s.metrics
            .filter((m) => m && m.label && m.value)
            .map((m) => ({ label: String(m.label), value: String(m.value) }))
        : [],
      screenshotAssetId:
        s.screenshotAssetId && validAssetIds.has(s.screenshotAssetId)
          ? s.screenshotAssetId
          : undefined,
      ttsText: rawTts,
      captionText: rawCaption,
      voiceStyle: s.voiceStyle || 'energetic, natural promo narrator',
      sfxCue,
      visualType,
      layoutStyle,
      customSvg,
      audioUrl: undefined,
      audioDurationSec: estSec,
      durationFrames,
    };
  });
}

function buildStoryboardPrompt(project: ProjectConfig, strictJsonInstructions: boolean): string {
  const screenshots = project.assets.filter((a) => a.kind === 'mobile' || a.kind === 'web');
  const screenshotSummary =
    screenshots.length > 0
      ? screenshots
          .map((s) => `- id="${s.id}", kind="${s.kind}", filename="${s.name}"`)
          .join('\n')
      : 'None uploaded yet.';

  const basePrompt = `You are a senior SaaS & Mobile App promo video director and copywriter.
Generate an engaging, high-converting 6 to 8 scene promo video storyboard in JSON.

Product Context:
- Brand Name: ${project.context.brandName}
- Tagline: ${project.context.tagline}
- Target Audience: ${project.context.targetAudience}
- Language: ${project.context.language} (If Hinglish, write natural spoken Hinglish in Devanagari + English product terms like "Parents App", "Dashboard", "10 seconds" — NOT stiff formal textbook Hindi!)
- Handle / Website: ${project.context.handleOrWebsite}
- CTA / DM Keyword: ${project.context.dmKeyword}
- Aspect Ratio: ${project.context.aspectRatio}
- User Prompt / Brief: ${project.context.prompt || 'Create a punchy App/SaaS product promo highlighting pain points, product reveal, key screens, and clear CTA.'}

Uploaded Screenshots (assign matching screenshotAssetId to phone/laptop scenes when relevant):
${screenshotSummary}

Rules:
- Start with a punchy 'hook' or 'problems' scene, reveal with 'hero', showcase features with 'phone' / 'laptop' / 'metrics', and end with 'cta'.
- Make every scene visually unique: vary 'layoutStyle' across scenes ('kinetic-statement', 'bento-grid', 'timeline', 'spotlight', 'split', 'standard').
- Wrap 1-2 power words in **double asterisks** inside 'headline' (e.g. "Book a Taxi in **10 Seconds**") so they get an animated highlight sweep.
- Pick a matching 'visualType' OR generate a clean, multi-layer animated 'customSvg' (viewBox "0 0 600 320") tailored to the exact product/industry (taxi, bus, clinic, SaaS, etc.) so the video never looks like a generic template.
- Write authentic, human, domain-specific copy and realistic metrics for the niche.
- Keep each scene's ttsText concise (1-2 punchy spoken sentences, ~4-7 seconds when read aloud).
- Omit <...> angle-bracket tags from captionText.`;

  if (!strictJsonInstructions) {
    return basePrompt;
  }

  return `${basePrompt}

OUTPUT FORMAT REQUIREMENT:
Return ONLY a raw, valid JSON object (no markdown fences, no commentary) with exactly this shape:
{
  "scenes": [
    {
      "template": "hook" | "problems" | "hero" | "phone" | "laptop" | "metrics" | "cta",
      "variant": "light" | "dark" | "warm",
      "badge": "SHORT UPPERCASE PILL",
      "headline": "Short punchy on-screen title",
      "subheadline": "Short supporting line",
      "bullets": ["Point 1", "Point 2"],
      "metrics": [{"label": "Metric", "value": "10s"}],
      "screenshotAssetId": "optional asset id from list above or empty string",
      "ttsText": "Spoken narration line",
      "captionText": "Subtitle text matching ttsText",
      "voiceStyle": "Acting tone direction",
      "sfxCue": "none" | "clock" | "reveal" | "chime" | "cta"
    }
  ]
}`;
}

function extractJsonObject(rawText: string): { scenes: GeneratedSceneRaw[] } {
  let cleaned = rawText.trim();
  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch) {
    cleaned = fenceMatch[1].trim();
  }
  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    throw new Error('Model response did not contain a valid JSON object.');
  }
  const jsonSlice = cleaned.slice(firstBrace, lastBrace + 1);
  const parsed = JSON.parse(jsonSlice) as { scenes?: GeneratedSceneRaw[] };
  if (!Array.isArray(parsed.scenes) || parsed.scenes.length === 0) {
    throw new Error('Storyboard JSON returned no scenes.');
  }
  return { scenes: parsed.scenes };
}

async function generateStoryboardWithOpencode(
  project: ProjectConfig,
  model: string,
): Promise<SceneItem[]> {
  const promptText = buildStoryboardPrompt(project, true);
  const screenshots = project.assets.filter((a) => a.kind === 'mobile' || a.kind === 'web');
  const mediaDir = getProjectMediaDir(project.id);

  const fileArgs: string[] = [];
  if (model.includes('-vl-')) {
    for (const shot of screenshots.slice(0, 4)) {
      const fileName = path.basename(shot.url.split('?')[0]);
      const filePath = path.join(mediaDir, fileName);
      if (fs.existsSync(filePath)) {
        fileArgs.push('-f', filePath);
      }
    }
  }

  const stdout = await runOpencodeCli(
    ['run', '--pure', '--dir', os.tmpdir(), '-m', model, '--format', 'json', ...fileArgs, promptText],
    120_000,
  );

  const textChunks: string[] = [];
  for (const line of stdout.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      const ev = JSON.parse(trimmed) as {
        type?: string;
        part?: { text?: string };
        error?: { message?: string };
      };
      if (ev.type === 'text' && ev.part?.text) {
        textChunks.push(ev.part.text);
      } else if (ev.type === 'error' && ev.error?.message) {
        throw new Error(ev.error.message);
      }
    } catch (err) {
      if (err instanceof SyntaxError) continue;
      throw err;
    }
  }

  const combinedText = textChunks.join('');
  if (!combinedText.trim()) {
    throw new Error(`OpenCode (${model}) returned empty output.`);
  }

  const parsed = extractJsonObject(combinedText);
  return normalizeGeneratedScenes(parsed.scenes, project);
}

async function generateStoryboardWithGemini(
  project: ProjectConfig,
  model: string,
): Promise<SceneItem[]> {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY missing');
  }

  const ai = new GoogleGenAI({ apiKey });
  const promptText = buildStoryboardPrompt(project, false);
  const screenshots = project.assets.filter((a) => a.kind === 'mobile' || a.kind === 'web');

  const inputParts: Array<Record<string, unknown>> = [];
  const mediaDir = getProjectMediaDir(project.id);
  for (const shot of screenshots.slice(0, 4)) {
    const fileName = path.basename(shot.url.split('?')[0]);
    const filePath = path.join(mediaDir, fileName);
    if (fs.existsSync(filePath)) {
      const b64 = fs.readFileSync(filePath).toString('base64');
      inputParts.push({
        type: 'image',
        mime_type: shot.mimeType || 'image/png',
        data: b64,
      });
    }
  }
  inputParts.push({ type: 'text', text: promptText });

  const interaction = await ai.interactions.create({
    model,
    input: inputParts as never,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: STORYBOARD_SCHEMA,
    } as never,
  });

  const rawText = interaction.output_text;
  if (!rawText) {
    throw new Error('Gemini returned empty storyboard response.');
  }

  const parsed = JSON.parse(rawText) as { scenes: GeneratedSceneRaw[] };
  if (!Array.isArray(parsed.scenes) || parsed.scenes.length === 0) {
    throw new Error('Gemini returned no scenes.');
  }

  return normalizeGeneratedScenes(parsed.scenes, project);
}

export async function generateStoryboard(
  project: ProjectConfig,
): Promise<StoryboardGenerationResult> {
  const { storyboardModel } = getStudioSettings();

  if (storyboardModel.startsWith('opencode/')) {
    const scenes = await generateStoryboardWithOpencode(project, storyboardModel);
    return {
      scenes,
      modelUsed: storyboardModel,
      notice: `Storyboard created via OpenCode (${storyboardModel}) — 0 Gemini quota used.`,
    };
  }

  try {
    const scenes = await generateStoryboardWithGemini(project, storyboardModel);
    return {
      scenes,
      modelUsed: storyboardModel,
      notice: `Storyboard created via ${storyboardModel}.`,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (isRateLimitError(err) || /GEMINI_API_KEY missing/i.test(msg)) {
      const fallbackModel = 'opencode/deepseek-v4.1-flash-free';
      const scenes = await generateStoryboardWithOpencode(project, fallbackModel);
      return {
        scenes,
        modelUsed: fallbackModel,
        notice: `Gemini unavailable/rate-limited — generated storyboard with OpenCode (${fallbackModel}).`,
      };
    }
    throw err;
  }
}
