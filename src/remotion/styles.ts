import type {
  AnimationStyle,
  AspectRatio,
  CornerStyle,
  FontPresetId,
  HeadlineAnimation,
  MotionBackdrop,
  ProjectContext,
  SceneThemeVariant,
  SpacingDensity,
  TextScale,
  ThemeId,
  TransitionStyle,
} from '../types/project';

export interface ThemePreset {
  id: ThemeId;
  name: string;
  description: string;
  primaryColor: string;
  accentColor: string;
  defaultFontId: FontPresetId;
  defaultCornerStyle: CornerStyle;
  pattern: 'dots' | 'grid' | 'none';
  showOrbs: boolean;
  glassCards: boolean;
  darkBadgeText: string;
  darkHighlight: string;
  getBackground: (variant: SceneThemeVariant, primary: string, accent: string) => string;
  getCardStyle: (isDark: boolean, primary: string) => {
    backgroundColor: string;
    border: string;
    boxShadow: string;
    backdropFilter?: string;
  };
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'saas-indigo',
    name: 'SaaS Indigo',
    description: 'Clean modern product look with subtle dot grid & glow',
    primaryColor: '#4F46E5',
    accentColor: '#F59E0B',
    defaultFontId: 'jakarta-inter',
    defaultCornerStyle: 'rounded',
    pattern: 'dots',
    showOrbs: true,
    glassCards: false,
    darkBadgeText: '#FDE68A',
    darkHighlight: '#FDE68A',
    getBackground: (variant, primary, accent) =>
      variant === 'dark'
        ? `linear-gradient(155deg, #0F172A 0%, #1E1B4B 48%, ${primary} 100%)`
        : variant === 'warm'
          ? `linear-gradient(160deg, #FFFBEB 0%, #FFFFFF 52%, ${accent}22 100%)`
          : `linear-gradient(160deg, #F8FAFC 0%, #FFFFFF 52%, ${primary}1A 100%)`,
    getCardStyle: (isDark) => ({
      backgroundColor: isDark ? 'rgba(255,255,255,0.10)' : '#FFFFFF',
      border: isDark ? '1.5px solid rgba(255,255,255,0.20)' : '1.5px solid #E2E8F0',
      boxShadow: isDark
        ? '0 18px 42px rgba(2, 6, 23, 0.35)'
        : '0 16px 36px rgba(15, 23, 42, 0.08)',
    }),
  },
  {
    id: 'midnight-neon',
    name: 'Midnight Neon',
    description: 'High-contrast dark glassmorphism with electric cyan & violet',
    primaryColor: '#06B6D4',
    accentColor: '#A855F7',
    defaultFontId: 'space-dm',
    defaultCornerStyle: 'rounded',
    pattern: 'grid',
    showOrbs: true,
    glassCards: true,
    darkBadgeText: '#67E8F9',
    darkHighlight: '#67E8F9',
    getBackground: (variant, primary, accent) =>
      variant === 'light'
        ? `linear-gradient(155deg, #F0FDFA 0%, #FFFFFF 50%, ${primary}1F 100%)`
        : variant === 'warm'
          ? `linear-gradient(155deg, #18181B 0%, #2E1065 55%, ${accent}44 100%)`
          : `linear-gradient(155deg, #05050A 0%, #0F172A 52%, ${primary}38 100%)`,
    getCardStyle: (isDark, primary) => ({
      backgroundColor: isDark ? 'rgba(15, 23, 42, 0.62)' : 'rgba(255, 255, 255, 0.88)',
      border: isDark ? `1.5px solid ${primary}4D` : '1.5px solid #E2E8F0',
      boxShadow: isDark
        ? `0 20px 50px rgba(0, 0, 0, 0.55), 0 0 24px ${primary}18`
        : '0 16px 36px rgba(15, 23, 42, 0.08)',
      backdropFilter: 'blur(14px)',
    }),
  },
  {
    id: 'minimal-mono',
    name: 'Minimal Mono',
    description: 'Crisp editorial monochrome with zero clutter',
    primaryColor: '#18181B',
    accentColor: '#3F3F46',
    defaultFontId: 'outfit-geist',
    defaultCornerStyle: 'sharp',
    pattern: 'none',
    showOrbs: false,
    glassCards: false,
    darkBadgeText: '#FAFAFA',
    darkHighlight: '#E4E4E7',
    getBackground: (variant) =>
      variant === 'dark'
        ? 'linear-gradient(160deg, #09090B 0%, #18181B 100%)'
        : variant === 'warm'
          ? 'linear-gradient(160deg, #FAFAF9 0%, #F4F4F5 100%)'
          : 'linear-gradient(160deg, #FFFFFF 0%, #F4F4F5 100%)',
    getCardStyle: (isDark) => ({
      backgroundColor: isDark ? '#18181B' : '#FFFFFF',
      border: isDark ? '1.5px solid #27272A' : '1.5px solid #E4E4F0',
      boxShadow: isDark
        ? '0 12px 30px rgba(0, 0, 0, 0.4)'
        : '0 8px 24px rgba(24, 24, 27, 0.06)',
    }),
  },
  {
    id: 'warm-sunset',
    name: 'Warm Sunset',
    description: 'Friendly creator palette with coral & amber warmth',
    primaryColor: '#EA580C',
    accentColor: '#DB2777',
    defaultFontId: 'poppins-nunito',
    defaultCornerStyle: 'pill',
    pattern: 'dots',
    showOrbs: true,
    glassCards: false,
    darkBadgeText: '#FED7AA',
    darkHighlight: '#FDBA74',
    getBackground: (variant, primary, accent) =>
      variant === 'dark'
        ? `linear-gradient(155deg, #1C1917 0%, #431407 52%, ${accent}55 100%)`
        : variant === 'warm'
          ? `linear-gradient(155deg, #FFF7ED 0%, #FFFFFF 50%, ${accent}1F 100%)`
          : `linear-gradient(155deg, #FFFBEB 0%, #FFFFFF 52%, ${primary}1A 100%)`,
    getCardStyle: (isDark) => ({
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.10)' : '#FFFFFF',
      border: isDark ? '1.5px solid rgba(255, 237, 213, 0.22)' : '1.5px solid #FED7AA',
      boxShadow: isDark
        ? '0 20px 44px rgba(0, 0, 0, 0.35)'
        : '0 18px 36px rgba(234, 88, 12, 0.08)',
    }),
  },
  {
    id: 'fintech-emerald',
    name: 'Fintech Emerald',
    description: 'Trustworthy navy & emerald for finance, B2B & health',
    primaryColor: '#059669',
    accentColor: '#0EA5E9',
    defaultFontId: 'jakarta-inter',
    defaultCornerStyle: 'rounded',
    pattern: 'grid',
    showOrbs: true,
    glassCards: false,
    darkBadgeText: '#6EE7B7',
    darkHighlight: '#6EE7B7',
    getBackground: (variant, primary, accent) =>
      variant === 'dark'
        ? `linear-gradient(155deg, #020617 0%, #064E3B 55%, ${accent}44 100%)`
        : variant === 'warm'
          ? `linear-gradient(160deg, #ECFDF5 0%, #FFFFFF 55%, ${accent}1A 100%)`
          : `linear-gradient(160deg, #F8FAFC 0%, #FFFFFF 55%, ${primary}18 100%)`,
    getCardStyle: (isDark) => ({
      backgroundColor: isDark ? 'rgba(6, 78, 59, 0.42)' : '#FFFFFF',
      border: isDark ? '1.5px solid rgba(110, 231, 183, 0.25)' : '1.5px solid #D1FAE5',
      boxShadow: isDark
        ? '0 18px 40px rgba(0, 0, 0, 0.4)'
        : '0 14px 32px rgba(5, 150, 105, 0.08)',
    }),
  },
  {
    id: 'royal-violet',
    name: 'Royal Violet',
    description: 'Bold AI-native gradient with plum & electric rose',
    primaryColor: '#7C3AED',
    accentColor: '#EC4899',
    defaultFontId: 'playfair-inter',
    defaultCornerStyle: 'rounded',
    pattern: 'dots',
    showOrbs: true,
    glassCards: true,
    darkBadgeText: '#DDD6FE',
    darkHighlight: '#F9A8D4',
    getBackground: (variant, primary, accent) =>
      variant === 'dark'
        ? `linear-gradient(150deg, #0F0720 0%, #2E1065 50%, ${accent}48 100%)`
        : variant === 'warm'
          ? `linear-gradient(160deg, #FDF2F8 0%, #FFFFFF 52%, ${primary}1A 100%)`
          : `linear-gradient(160deg, #F5F3FF 0%, #FFFFFF 52%, ${accent}1A 100%)`,
    getCardStyle: (isDark) => ({
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.10)' : 'rgba(255, 255, 255, 0.92)',
      border: isDark ? '1.5px solid rgba(221, 214, 254, 0.24)' : '1.5px solid #EDE9FE',
      boxShadow: isDark
        ? '0 22px 48px rgba(15, 7, 32, 0.48)'
        : '0 16px 38px rgba(124, 58, 237, 0.10)',
      backdropFilter: 'blur(10px)',
    }),
  },
];

export interface FontPreset {
  id: FontPresetId;
  name: string;
  description: string;
  headingFamily: string;
  bodyFamily: string;
  googleFontsCss: string;
}

export const ALL_GOOGLE_FONTS_URL =
  'https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700;800&family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;700;800&family=Noto+Sans+Devanagari:wght@400;600;700;800&family=Nunito:wght@500;700;800&family=Outfit:wght@500;700;800&family=Playfair+Display:wght@700;800&family=Plus+Jakarta+Sans:wght@600;700;800&family=Poppins:wght@600;700;800&family=Space+Grotesk:wght@600;700&display=swap';

export const FONT_PRESETS: FontPreset[] = [
  {
    id: 'jakarta-inter',
    name: 'Jakarta + Inter',
    description: 'Crisp SaaS standard',
    headingFamily: "'Plus Jakarta Sans', 'Noto Sans Devanagari', 'Inter', sans-serif",
    bodyFamily: "'Inter', 'Noto Sans Devanagari', sans-serif",
    googleFontsCss: ALL_GOOGLE_FONTS_URL,
  },
  {
    id: 'space-dm',
    name: 'Space Grotesk + DM',
    description: 'Modern tech & AI',
    headingFamily: "'Space Grotesk', 'Noto Sans Devanagari', sans-serif",
    bodyFamily: "'DM Sans', 'Noto Sans Devanagari', sans-serif",
    googleFontsCss: ALL_GOOGLE_FONTS_URL,
  },
  {
    id: 'outfit-geist',
    name: 'Outfit + Geist',
    description: 'Clean geometric minimal',
    headingFamily: "'Outfit', 'Noto Sans Devanagari', sans-serif",
    bodyFamily: "'Geist', 'Inter', 'Noto Sans Devanagari', sans-serif",
    googleFontsCss: ALL_GOOGLE_FONTS_URL,
  },
  {
    id: 'poppins-nunito',
    name: 'Poppins + Nunito',
    description: 'Friendly & rounded',
    headingFamily: "'Poppins', 'Noto Sans Devanagari', sans-serif",
    bodyFamily: "'Nunito', 'Noto Sans Devanagari', sans-serif",
    googleFontsCss: ALL_GOOGLE_FONTS_URL,
  },
  {
    id: 'playfair-inter',
    name: 'Playfair + Inter',
    description: 'Editorial luxury',
    headingFamily: "'Playfair Display', 'Noto Sans Devanagari', serif",
    bodyFamily: "'Inter', 'Noto Sans Devanagari', sans-serif",
    googleFontsCss: ALL_GOOGLE_FONTS_URL,
  },
  {
    id: 'mono-tech',
    name: 'JetBrains Mono',
    description: 'Developer & terminal',
    headingFamily: "'JetBrains Mono', 'Noto Sans Devanagari', monospace",
    bodyFamily: "'Inter', 'Noto Sans Devanagari', sans-serif",
    googleFontsCss: ALL_GOOGLE_FONTS_URL,
  },
];

export interface AnimationPreset {
  id: AnimationStyle;
  name: string;
  description: string;
  springConfig: { damping: number; stiffness: number; mass: number };
  enterFrames: number;
  exitFrames: number;
  slideDistance: number;
  staggerStep: number;
  scaleFrom: number;
  orbAmplitude: number;
}

export const ANIMATION_PRESETS: AnimationPreset[] = [
  {
    id: 'snappy',
    name: 'Snappy',
    description: 'Crisp, fast SaaS motion',
    springConfig: { damping: 16, stiffness: 180, mass: 0.7 },
    enterFrames: 10,
    exitFrames: 8,
    slideDistance: 18,
    staggerStep: 6,
    scaleFrom: 0.93,
    orbAmplitude: 20,
  },
  {
    id: 'smooth',
    name: 'Smooth',
    description: 'Gentle, cinematic ease',
    springConfig: { damping: 24, stiffness: 95, mass: 1.0 },
    enterFrames: 16,
    exitFrames: 12,
    slideDistance: 12,
    staggerStep: 9,
    scaleFrom: 0.96,
    orbAmplitude: 14,
  },
  {
    id: 'bouncy',
    name: 'Bouncy',
    description: 'Energetic social pop',
    springConfig: { damping: 9, stiffness: 170, mass: 0.75 },
    enterFrames: 10,
    exitFrames: 7,
    slideDistance: 26,
    staggerStep: 7,
    scaleFrom: 0.86,
    orbAmplitude: 26,
  },
  {
    id: 'minimal',
    name: 'Minimal',
    description: 'Subtle fade, zero bounce',
    springConfig: { damping: 32, stiffness: 140, mass: 0.9 },
    enterFrames: 12,
    exitFrames: 10,
    slideDistance: 6,
    staggerStep: 4,
    scaleFrom: 0.99,
    orbAmplitude: 6,
  },
];

export interface SpacingTokens {
  topProgressTop: number;
  badgeTop: number;
  stageTop: number;
  stageBottom: number;
  sidePadding: number;
  headerMarginBottom: number;
  sectionGap: number;
  cardPaddingWide: string;
  cardPaddingPortrait: string;
  gridGap: number;
}

export function getSpacingTokens(
  density: SpacingDensity,
  aspectRatio: AspectRatio,
  subtitlesEnabled: boolean,
  subtitleBottomOffset: number,
): SpacingTokens {
  const isWide = aspectRatio === '16:9';
  const isSquare = aspectRatio === '1:1';
  const mult = density === 'compact' ? 0.78 : density === 'airy' ? 1.24 : 1.0;

  const baseStageTop = isWide ? 108 : isSquare ? 116 : 152;
  const baseBadgeTop = isWide ? 54 : isSquare ? 60 : 88;
  const baseSubBottom = subtitlesEnabled
    ? isWide
      ? 135
      : isSquare
        ? 185
        : Math.max(255, subtitleBottomOffset + 90)
    : 56;

  return {
    topProgressTop: isWide ? 24 : isSquare ? 28 : 42,
    badgeTop: Math.round(baseBadgeTop * (density === 'compact' ? 0.9 : 1)),
    stageTop: Math.round(baseStageTop * (density === 'compact' ? 0.92 : density === 'airy' ? 1.08 : 1)),
    stageBottom: baseSubBottom,
    sidePadding: Math.round((isWide ? 64 : 36) * mult),
    headerMarginBottom: Math.round((isWide ? 20 : 26) * mult),
    sectionGap: Math.round((isWide ? 22 : 26) * mult),
    cardPaddingWide:
      density === 'compact' ? '18px 20px' : density === 'airy' ? '32px 30px' : '26px 24px',
    cardPaddingPortrait:
      density === 'compact' ? '18px 22px' : density === 'airy' ? '30px 34px' : '24px 28px',
    gridGap: Math.round((isWide ? 22 : 18) * mult),
  };
}

export function getCornerTokens(cornerStyle: CornerStyle) {
  switch (cornerStyle) {
    case 'sharp':
      return { cardRadius: 10, badgeRadius: 6, pillRadius: 8, iconRadius: 8 };
    case 'pill':
      return { cardRadius: 34, badgeRadius: 999, pillRadius: 999, iconRadius: 999 };
    case 'rounded':
    default:
      return { cardRadius: 24, badgeRadius: 999, pillRadius: 18, iconRadius: 14 };
  }
}

export function getTextScaleMultiplier(scale: TextScale): number {
  switch (scale) {
    case 'sm':
      return 0.88;
    case 'lg':
      return 1.12;
    case 'md':
    default:
      return 1.0;
  }
}

export function resolveVideoStyle(context: ProjectContext) {
  const theme = THEME_PRESETS.find((t) => t.id === context.themeId) ?? THEME_PRESETS[0];
  const font = FONT_PRESETS.find((f) => f.id === context.fontId) ?? FONT_PRESETS[0];
  const animation =
    ANIMATION_PRESETS.find((a) => a.id === context.animationStyle) ?? ANIMATION_PRESETS[0];
  const density: SpacingDensity = context.spacingDensity ?? 'balanced';
  const cornerStyle: CornerStyle = context.cornerStyle ?? theme.defaultCornerStyle;
  const textScale: TextScale = context.textScale ?? 'md';
  const showProgressBar = context.showProgressBar !== false;
  const showBadge = context.showBadge !== false;
  const transitionStyle: TransitionStyle = context.transitionStyle ?? 'fade';
  const motionBackdrop: MotionBackdrop = context.motionBackdrop ?? 'orbs';
  const headlineAnimation: HeadlineAnimation = context.headlineAnimation ?? 'fade';

  return {
    theme,
    font,
    animation,
    transitionStyle,
    motionBackdrop,
    headlineAnimation,
    density,
    cornerStyle,
    corners: getCornerTokens(cornerStyle),
    textScale,
    textMult: getTextScaleMultiplier(textScale),
    showProgressBar,
    showBadge,
  };
}
