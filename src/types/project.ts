export type SceneTemplate =
  | 'hook'
  | 'problems'
  | 'hero'
  | 'phone'
  | 'laptop'
  | 'metrics'
  | 'cta';

export type AspectRatio = '9:16' | '16:9' | '1:1';
export type SubtitleStyle = 'pill' | 'bold' | 'minimal';
export type VoiceEngine = 'gemini' | 'edge' | 'local' | 'custom';
export type SfxCueType = 'none' | 'clock' | 'reveal' | 'chime' | 'cta';
export type AssetKind = 'logo' | 'mobile' | 'web' | 'bgm' | 'voice';
export type SceneThemeVariant = 'light' | 'dark' | 'warm';

export type ThemeId =
  | 'saas-indigo'
  | 'midnight-neon'
  | 'minimal-mono'
  | 'warm-sunset'
  | 'fintech-emerald'
  | 'royal-violet';

export type FontPresetId =
  | 'jakarta-inter'
  | 'space-dm'
  | 'outfit-geist'
  | 'poppins-nunito'
  | 'playfair-inter'
  | 'mono-tech';

export type AnimationStyle = 'snappy' | 'smooth' | 'bouncy' | 'minimal';
export type TransitionStyle = 'cut' | 'fade' | 'slide' | 'zoom';
export type SpacingDensity = 'compact' | 'balanced' | 'airy';
export type CornerStyle = 'sharp' | 'rounded' | 'pill';
export type TextScale = 'sm' | 'md' | 'lg';
export type MotionBackdrop = 'orbs' | 'blocks' | 'circles' | 'particles' | 'clean';
export type HeadlineAnimation = 'fade' | 'words' | 'typewriter' | 'masked-line' | 'highlight';
export type SceneLayoutStyle =
  | 'standard'
  | 'kinetic-statement'
  | 'bento-grid'
  | 'timeline'
  | 'spotlight'
  | 'split';

export interface CustomSvgLayer {
  id: string;
  kind: 'path' | 'rect' | 'circle' | 'ellipse' | 'line' | 'text';
  d?: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  rx?: number;
  cx?: number;
  cy?: number;
  r?: number;
  ry?: number;
  x1?: number;
  y1?: number;
  x2?: number;
  y2?: number;
  text?: string;
  fontSize?: number;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  opacity?: number;
  motion?: 'none' | 'bob' | 'drive' | 'spin' | 'pulse' | 'draw' | 'pop';
  speed?: number;
}

export interface CustomSvgSpec {
  viewBox: string;
  title?: string;
  layers: CustomSvgLayer[];
}
export type SceneObjectType =
  | 'none'
  | 'character-wave'
  | 'character-point'
  | 'toast'
  | 'sparkle-burst'
  | 'arrow';
export type SceneVisualType =
  | 'auto'
  | 'taxi-ride'
  | 'bus-route'
  | 'map-tracking'
  | 'food-delivery'
  | 'clinic-health'
  | 'school-edu'
  | 'ecommerce-cart'
  | 'analytics-growth';

export interface ProjectAsset {
  id: string;
  name: string;
  kind: AssetKind;
  url: string;
  mimeType: string;
  createdAt: string;
}

export interface SceneMetric {
  label: string;
  value: string;
}

export interface SceneItem {
  id: string;
  template: SceneTemplate;
  variant: SceneThemeVariant;
  badge: string;
  headline: string;
  subheadline: string;
  bullets: string[];
  metrics: SceneMetric[];
  screenshotAssetId?: string;
  ttsText: string;
  captionText: string;
  voiceStyle: string;
  sfxCue: SfxCueType;
  audioUrl?: string;
  audioHash?: string;
  audioDurationSec: number;
  durationFrames: number;
  objectType?: SceneObjectType;
  objectLabel?: string;
  visualType?: SceneVisualType;
  layoutStyle?: SceneLayoutStyle;
  customSvg?: CustomSvgSpec;
}

export interface ProjectContext {
  prompt: string;
  brandName: string;
  tagline: string;
  targetAudience: string;
  language: 'Hinglish' | 'Hindi' | 'English';
  handleOrWebsite: string;
  dmKeyword: string;
  logoAssetId?: string;
  primaryColor: string;
  accentColor: string;
  aspectRatio: AspectRatio;
  fps: number;
  themeId?: ThemeId;
  fontId?: FontPresetId;
  animationStyle?: AnimationStyle;
  transitionStyle?: TransitionStyle;
  spacingDensity?: SpacingDensity;
  cornerStyle?: CornerStyle;
  textScale?: TextScale;
  showProgressBar?: boolean;
  showBadge?: boolean;
  motionBackdrop?: MotionBackdrop;
  headlineAnimation?: HeadlineAnimation;
}

export interface ProjectAudioConfig {
  engine: VoiceEngine;
  voice: string;
  bgmEnabled?: boolean;
  bgmUrl?: string;
  bgmName?: string;
  voVolume: number;
  bgmVolume: number;
  bgmSwellVolume: number;
  sfxVolume: number;
  autoDucking: boolean;
}

export interface ProjectSubtitlesConfig {
  enabled: boolean;
  style: SubtitleStyle;
  fontSize: number;
  bottomOffset: number;
  textColor: string;
  highlightColor: string;
}

export interface ProjectConfig {
  id: string;
  name: string;
  updatedAt: string;
  context: ProjectContext;
  audio: ProjectAudioConfig;
  subtitles: ProjectSubtitlesConfig;
  assets: ProjectAsset[];
  scenes: SceneItem[];
  sfxUrls?: Partial<Record<Exclude<SfxCueType, 'none'>, string>>;
}

export interface ProjectSummary {
  id: string;
  name: string;
  updatedAt: string;
  aspectRatio: AspectRatio;
  sceneCount: number;
  brandName: string;
}

export interface RenderJobStatus {
  jobId: string;
  projectId: string;
  status: 'queued' | 'bundling' | 'rendering' | 'done' | 'error';
  progress: number;
  outputUrl?: string;
  error?: string;
  updatedAt: string;
}

export const FPS = 30;

export function getDimensions(aspectRatio: AspectRatio): { width: number; height: number } {
  switch (aspectRatio) {
    case '16:9':
      return { width: 1920, height: 1080 };
    case '1:1':
      return { width: 1080, height: 1080 };
    case '9:16':
    default:
      return { width: 1080, height: 1920 };
  }
}

export function getTotalDurationFrames(scenes: SceneItem[]): number {
  return Math.max(
    90,
    scenes.reduce((acc, s) => acc + Math.max(60, Math.round(s.durationFrames || 150)), 0),
  );
}

export function resolveAssetUrl(url: string | undefined, assetBaseUrl = ''): string {
  if (!url) return '';
  if (/^(https?:|data:|blob:)/i.test(url)) return url;
  const cleanBase = assetBaseUrl.replace(/\/+$/, '');
  const cleanPath = url.startsWith('/') ? url : `/${url}`;
  return `${cleanBase}${cleanPath}`;
}
