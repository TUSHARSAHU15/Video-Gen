import fs from 'node:fs';
import path from 'node:path';
import { STUDIO_ROOT } from './env';

export type StoryboardModel =
  | 'opencode/deepseek-v4.1-flash-free'
  | 'opencode/nemotron-3.5-super-vl-free'
  | 'opencode/mimo-v2.6-flash-free'
  | 'opencode/flint-40b-free'
  | 'opencode/big-pickle'
  | 'gemini-4-hydrogen'
  | 'gemini-4-neon';

export type TtsModel = 'gemini-3.8-flash-tts' | 'gemini-3.8-flash-lite-tts';
export type TtsFallback = 'local' | 'edge';

export interface StudioModelSettings {
  storyboardModel: StoryboardModel;
  ttsModel: TtsModel;
  ttsFallback: TtsFallback;
}

const SETTINGS_PATH = path.join(STUDIO_ROOT, 'studio-settings.json');

const DEFAULT_SETTINGS: StudioModelSettings = {
  storyboardModel: 'opencode/deepseek-v4.1-flash-free',
  ttsModel: 'gemini-3.8-flash-tts',
  ttsFallback: 'local',
};

const VALID_STORYBOARD_MODELS = new Set<StoryboardModel>([
  'opencode/deepseek-v4.1-flash-free',
  'opencode/nemotron-3.5-super-vl-free',
  'opencode/mimo-v2.6-flash-free',
  'opencode/flint-40b-free',
  'opencode/big-pickle',
  'gemini-4-hydrogen',
  'gemini-4-neon',
]);
const VALID_TTS_MODELS = new Set<TtsModel>(['gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts']);
const VALID_TTS_FALLBACKS = new Set<TtsFallback>(['local', 'edge']);

export function getStudioSettings(): StudioModelSettings {
  if (!fs.existsSync(SETTINGS_PATH)) {
    return { ...DEFAULT_SETTINGS };
  }
  try {
    const raw = JSON.parse(fs.readFileSync(SETTINGS_PATH, 'utf-8')) as Partial<StudioModelSettings>;
    return {
      storyboardModel:
        raw.storyboardModel && VALID_STORYBOARD_MODELS.has(raw.storyboardModel)
          ? raw.storyboardModel
          : DEFAULT_SETTINGS.storyboardModel,
      ttsModel:
        raw.ttsModel && VALID_TTS_MODELS.has(raw.ttsModel)
          ? raw.ttsModel
          : DEFAULT_SETTINGS.ttsModel,
      ttsFallback:
        raw.ttsFallback && VALID_TTS_FALLBACKS.has(raw.ttsFallback)
          ? raw.ttsFallback
          : DEFAULT_SETTINGS.ttsFallback,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveStudioSettings(patch: Partial<StudioModelSettings>): StudioModelSettings {
  const current = getStudioSettings();
  const next: StudioModelSettings = {
    storyboardModel:
      patch.storyboardModel && VALID_STORYBOARD_MODELS.has(patch.storyboardModel)
        ? patch.storyboardModel
        : current.storyboardModel,
    ttsModel:
      patch.ttsModel && VALID_TTS_MODELS.has(patch.ttsModel)
        ? patch.ttsModel
        : current.ttsModel,
    ttsFallback:
      patch.ttsFallback && VALID_TTS_FALLBACKS.has(patch.ttsFallback)
        ? patch.ttsFallback
        : current.ttsFallback,
  };
  fs.writeFileSync(SETTINGS_PATH, JSON.stringify(next, null, 2), 'utf-8');
  return next;
}
