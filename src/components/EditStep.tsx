import React from 'react';
import { Player, type PlayerRef } from '@remotion/player';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  Copy,
  ImagePlus,
  Loader2,
  Music,
  Palette,
  Play,
  Plus,
  RefreshCw,
  SlidersHorizontal,
  Square,
  Trash2,
} from 'lucide-react';
import { PromoVideo } from '../remotion/PromoVideo';
import {
  ANIMATION_PRESETS,
  FONT_PRESETS,
  THEME_PRESETS,
  resolveVideoStyle,
} from '../remotion/styles';
import {
  getDimensions,
  getTotalDurationFrames,
  type AssetKind,
  type CornerStyle,
  type HeadlineAnimation,
  type MotionBackdrop,
  type ProjectConfig,
  type ProjectContext,
  type SceneItem,
  type SceneLayoutStyle,
  type SceneObjectType,
  type SceneTemplate,
  type SceneThemeVariant,
  type SceneVisualType,
  type SpacingDensity,
  type SubtitleStyle,
  type TextScale,
  type TransitionStyle,
} from '../types/project';
import { detectScreenshotKind, stripSpeechTags } from '../utils/media';

interface EditStepProps {
  project: ProjectConfig;
  previewProject: ProjectConfig;
  playerRef: React.RefObject<PlayerRef>;
  selectedSceneId: string;
  busySceneId: string | null;
  hasGeminiKey: boolean;
  isUploadingMedia: boolean;
  isUploadingBgm: boolean;
  onSelectScene: (sceneId: string) => void;
  onChangeScenes: (next: SceneItem[]) => void;
  onChangeContext: (patch: Partial<ProjectContext>) => void;
  onRegenSceneVoice: (sceneId: string) => void;
  onUploadAsset: (file: File, kind: AssetKind, sceneId?: string) => Promise<void>;
  onChangeSubtitles: (patch: Partial<ProjectConfig['subtitles']>) => void;
  onChangeAudio: (patch: Partial<ProjectConfig['audio']>) => void;
  onGoToExport: () => void;
}

export const EditStep: React.FC<EditStepProps> = ({
  project,
  previewProject,
  playerRef,
  selectedSceneId,
  busySceneId,
  hasGeminiKey,
  isUploadingMedia,
  isUploadingBgm,
  onSelectScene,
  onChangeScenes,
  onChangeContext,
  onRegenSceneVoice,
  onUploadAsset,
  onChangeSubtitles,
  onChangeAudio,
  onGoToExport,
}) => {
  const activeIdx = Math.max(
    0,
    project.scenes.findIndex((s) => s.id === selectedSceneId),
  );
  const scene = project.scenes[activeIdx];

  const [isListening, setIsListening] = React.useState(false);
  const [editorTab, setEditorTab] = React.useState<'scenes' | 'style'>('scenes');
  const [showSceneDetails, setShowSceneDetails] = React.useState(false);
  const audioRef = React.useRef<HTMLAudioElement | null>(null);

  React.useEffect(() => {
    audioRef.current?.pause();
    audioRef.current = null;
    setIsListening(false);
  }, [scene?.id]);

  React.useEffect(() => {
    return () => {
      audioRef.current?.pause();
      audioRef.current = null;
    };
  }, []);

  if (!scene) return null;

  const screenshots = project.assets.filter((a) => a.kind === 'mobile' || a.kind === 'web');
  const isBusy = busySceneId === scene.id;
  const bgmEnabled = project.audio.bgmEnabled !== false;

  const updateScene = (patch: Partial<SceneItem>) => {
    onChangeScenes(project.scenes.map((s) => (s.id === scene.id ? { ...s, ...patch } : s)));
  };

  const toggleListen = () => {
    if (!scene.audioUrl) return;
    if (isListening) {
      audioRef.current?.pause();
      setIsListening(false);
      return;
    }
    audioRef.current?.pause();
    const el = new Audio(scene.audioUrl);
    audioRef.current = el;
    setIsListening(true);
    el.onended = () => setIsListening(false);
    el.onerror = () => setIsListening(false);
    void el.play();
  };

  const addScene = () => {
    const id = `scene-${Date.now()}`;
    const next: SceneItem = {
      id,
      template: 'phone',
      variant: 'light',
      badge: `SCENE ${project.scenes.length + 1}`,
      headline: 'New Scene Title',
      subheadline: project.context.tagline,
      bullets: [],
      metrics: [],
      ttsText: 'Write what the voice should say in this scene.',
      captionText: 'Write what the voice should say in this scene.',
      voiceStyle: 'Upbeat, conversational product narrator',
      sfxCue: 'chime',
      audioDurationSec: 4.0,
      durationFrames: 132,
    };
    onChangeScenes([...project.scenes, next]);
    onSelectScene(id);
  };

  const deleteScene = () => {
    if (project.scenes.length <= 1) return;
    const next = project.scenes.filter((s) => s.id !== scene.id);
    onChangeScenes(next);
    const nextIdx = Math.min(activeIdx, next.length - 1);
    if (next[nextIdx]) onSelectScene(next[nextIdx].id);
  };

  const duplicateScene = () => {
    const id = `scene-${Date.now()}`;
    const copy: SceneItem = {
      ...scene,
      id,
      bullets: [...scene.bullets],
      metrics: scene.metrics.map((m) => ({ ...m })),
    };
    const next = [...project.scenes];
    next.splice(activeIdx + 1, 0, copy);
    onChangeScenes(next);
    onSelectScene(id);
  };

  const moveScene = (dir: -1 | 1) => {
    const targetIdx = activeIdx + dir;
    if (targetIdx < 0 || targetIdx >= project.scenes.length) return;
    const next = [...project.scenes];
    const [item] = next.splice(activeIdx, 1);
    next.splice(targetIdx, 0, item);
    onChangeScenes(next);
  };

  const selectScreenshot = (assetId: string | undefined) => {
    if (!assetId) {
      updateScene({ screenshotAssetId: undefined });
      return;
    }
    const asset = screenshots.find((a) => a.id === assetId);
    const nextTemplate =
      asset?.kind === 'web'
        ? 'laptop'
        : asset?.kind === 'mobile'
          ? 'phone'
          : scene.template;
    updateScene({ screenshotAssetId: assetId, template: nextTemplate });
  };

  const handleUploadNewScreenshot = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const kind = await detectScreenshotKind(file);
    await onUploadAsset(file, kind, scene.id);
  };

  const handleUploadBgm = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await onUploadAsset(file, 'bgm');
  };

  const { width, height } = getDimensions(previewProject.context.aspectRatio);
  const fps = previewProject.context.fps || 30;
  const totalFrames = getTotalDurationFrames(previewProject.scenes);
  const totalSec = (totalFrames / fps).toFixed(1);
  const resolvedStyle = resolveVideoStyle(project.context);

  const aspectBoxClass =
    previewProject.context.aspectRatio === '9:16'
      ? 'max-w-[360px] aspect-[9/16]'
      : previewProject.context.aspectRatio === '1:1'
        ? 'max-w-[440px] aspect-square'
        : 'w-full max-w-[580px] aspect-video';

  return (
    <div className="mx-auto grid w-full max-w-[1280px] grid-cols-1 gap-8 py-4 lg:grid-cols-12">
      {/* Left: Scene & Style Editor */}
      <section className="lg:col-span-6 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div className="inline-flex rounded-xl border border-white/10 bg-[#0A0A0B] p-1">
            <button
              type="button"
              onClick={() => setEditorTab('scenes')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium transition ${
                editorTab === 'scenes' ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Scenes
            </button>
            <button
              type="button"
              onClick={() => setEditorTab('style')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium transition ${
                editorTab === 'style' ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Palette className="h-3.5 w-3.5" />
              Theme &amp; Style
            </button>
          </div>
        </div>

        {editorTab === 'style' ? (
          <div className="rounded-2xl border border-white/[0.08] bg-[#0A0A0B] p-6 space-y-6">
            {/* 1. Prebuilt Themes */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-zinc-300">Prebuilt Themes</span>
                <span className="text-[11px] text-zinc-500">{resolvedStyle.theme.name}</span>
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {THEME_PRESETS.map((preset) => {
                  const active = resolvedStyle.theme.id === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        onChangeContext({
                          themeId: preset.id,
                          primaryColor: preset.primaryColor,
                          accentColor: preset.accentColor,
                          fontId: preset.defaultFontId,
                          cornerStyle: preset.defaultCornerStyle,
                        })
                      }
                      className={`flex flex-col items-start gap-1.5 rounded-xl border p-3 text-left transition ${
                        active
                          ? 'border-white bg-white/10 text-white'
                          : 'border-white/10 bg-[#111113] text-zinc-300 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-white/20"
                          style={{ backgroundColor: preset.primaryColor }}
                        />
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-white/20"
                          style={{ backgroundColor: preset.accentColor }}
                        />
                      </div>
                      <div className="text-xs font-semibold leading-tight">{preset.name}</div>
                      <div className="text-[10px] text-zinc-500 line-clamp-1">
                        {preset.description}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Brand Colors Override */}
            <div className="grid grid-cols-2 gap-3 border-t border-white/[0.06] pt-4">
              <label className="flex items-center justify-between rounded-xl border border-white/10 bg-[#111113] px-3 py-2 text-xs text-zinc-300">
                <span>Primary Color</span>
                <input
                  type="color"
                  value={project.context.primaryColor}
                  onChange={(e) => onChangeContext({ primaryColor: e.target.value })}
                  className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent p-0"
                />
              </label>
              <label className="flex items-center justify-between rounded-xl border border-white/10 bg-[#111113] px-3 py-2 text-xs text-zinc-300">
                <span>Accent Color</span>
                <input
                  type="color"
                  value={project.context.accentColor}
                  onChange={(e) => onChangeContext({ accentColor: e.target.value })}
                  className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent p-0"
                />
              </label>
            </div>

            {/* 2. Font Pairing */}
            <div className="space-y-2.5 border-t border-white/[0.06] pt-4">
              <span className="text-xs font-medium text-zinc-300">Animation &amp; Title Font</span>
              <div className="grid grid-cols-2 gap-2">
                {FONT_PRESETS.map((f) => {
                  const active = resolvedStyle.font.id === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => onChangeContext({ fontId: f.id })}
                      className={`rounded-xl border px-3 py-2.5 text-left transition ${
                        active
                          ? 'border-white bg-white text-black'
                          : 'border-white/10 bg-[#111113] text-zinc-300 hover:border-white/25'
                      }`}
                    >
                      <div
                        className="text-xs font-bold"
                        style={{ fontFamily: f.headingFamily }}
                      >
                        {f.name}
                      </div>
                      <div
                        className={`text-[10px] ${active ? 'text-zinc-700' : 'text-zinc-500'}`}
                      >
                        {f.description}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Animation Style */}
            <div className="space-y-2.5 border-t border-white/[0.06] pt-4">
              <span className="text-xs font-medium text-zinc-300">Animation Style</span>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {ANIMATION_PRESETS.map((anim) => {
                  const active = resolvedStyle.animation.id === anim.id;
                  return (
                    <button
                      key={anim.id}
                      type="button"
                      onClick={() => onChangeContext({ animationStyle: anim.id })}
                      className={`rounded-xl border px-3 py-2 text-left transition ${
                        active
                          ? 'border-white bg-white text-black'
                          : 'border-white/10 bg-[#111113] text-zinc-300 hover:border-white/25'
                      }`}
                    >
                      <div className="text-xs font-semibold">{anim.name}</div>
                      <div
                        className={`text-[10px] ${active ? 'text-zinc-700' : 'text-zinc-500'}`}
                      >
                        {anim.description}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3b. Scene Transition */}
            <div className="space-y-2 border-t border-white/[0.06] pt-4">
              <span className="text-xs font-medium text-zinc-300">Scene Transition</span>
              <div className="grid grid-cols-4 gap-1.5 rounded-xl border border-white/10 bg-[#111113] p-1">
                {(['cut', 'fade', 'slide', 'zoom'] as TransitionStyle[]).map((tr) => (
                  <button
                    key={tr}
                    type="button"
                    onClick={() => onChangeContext({ transitionStyle: tr })}
                    className={`rounded-lg py-1.5 text-xs font-medium capitalize transition ${
                      resolvedStyle.transitionStyle === tr
                        ? 'bg-white text-black'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {tr}
                  </button>
                ))}
              </div>
            </div>

            {/* 3c. Background Motion & Headline Effect */}
            <div className="grid grid-cols-1 gap-4 border-t border-white/[0.06] pt-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <span className="text-[11px] font-medium text-zinc-400">Background Objects</span>
                <div className="flex flex-wrap gap-1 rounded-xl border border-white/10 bg-[#111113] p-1">
                  {(['orbs', 'blocks', 'circles', 'particles', 'clean'] as MotionBackdrop[]).map(
                    (bg) => (
                      <button
                        key={bg}
                        type="button"
                        onClick={() => onChangeContext({ motionBackdrop: bg })}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-medium capitalize transition ${
                          resolvedStyle.motionBackdrop === bg
                            ? 'bg-white text-black'
                            : 'text-zinc-400 hover:text-white'
                        }`}
                      >
                        {bg}
                      </button>
                    ),
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-[11px] font-medium text-zinc-400">Headline Effect</span>
                <div className="flex flex-wrap gap-1 rounded-xl border border-white/10 bg-[#111113] p-1">
                  {(
                    [
                      { id: 'fade', label: 'Smooth' },
                      { id: 'words', label: 'Word Pop' },
                      { id: 'typewriter', label: 'Type' },
                      { id: 'masked-line', label: 'Masked' },
                      { id: 'highlight', label: 'Highlight' },
                    ] as { id: HeadlineAnimation; label: string }[]
                  ).map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => onChangeContext({ headlineAnimation: h.id })}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                        resolvedStyle.headlineAnimation === h.id
                          ? 'bg-white text-black'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {h.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 4. Spacing, Text Scale & Corners */}
            <div className="grid grid-cols-1 gap-4 border-t border-white/[0.06] pt-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <span className="text-[11px] font-medium text-zinc-400">Spacing</span>
                <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/10 bg-[#111113] p-1">
                  {(['compact', 'balanced', 'airy'] as SpacingDensity[]).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => onChangeContext({ spacingDensity: d })}
                      className={`rounded-lg py-1 text-[11px] font-medium capitalize transition ${
                        resolvedStyle.density === d
                          ? 'bg-white text-black'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-[11px] font-medium text-zinc-400">Text Size</span>
                <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/10 bg-[#111113] p-1">
                  {(['sm', 'md', 'lg'] as TextScale[]).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => onChangeContext({ textScale: s })}
                      className={`rounded-lg py-1 text-[11px] font-medium uppercase transition ${
                        resolvedStyle.textScale === s
                          ? 'bg-white text-black'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-[11px] font-medium text-zinc-400">Corners</span>
                <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/10 bg-[#111113] p-1">
                  {(['sharp', 'rounded', 'pill'] as CornerStyle[]).map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => onChangeContext({ cornerStyle: c })}
                      className={`rounded-lg py-1 text-[11px] font-medium capitalize transition ${
                        resolvedStyle.cornerStyle === c
                          ? 'bg-white text-black'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 5. Subtitle Style & Scene Chrome */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-4">
              <div className="space-y-1.5">
                <span className="text-[11px] font-medium text-zinc-400">Subtitle Style</span>
                <div className="inline-flex gap-1 rounded-xl border border-white/10 bg-[#111113] p-1">
                  {(['pill', 'bold', 'minimal'] as SubtitleStyle[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => onChangeSubtitles({ style: st })}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-medium capitalize transition ${
                        project.subtitles.style === st
                          ? 'bg-white text-black'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2 pt-4">
                <button
                  type="button"
                  onClick={() =>
                    onChangeContext({ showProgressBar: !resolvedStyle.showProgressBar })
                  }
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                    resolvedStyle.showProgressBar
                      ? 'border-white/30 bg-white/10 text-white'
                      : 'border-white/10 bg-[#111113] text-zinc-500'
                  }`}
                >
                  Progress Bar: {resolvedStyle.showProgressBar ? 'On' : 'Off'}
                </button>
                <button
                  type="button"
                  onClick={() => onChangeContext({ showBadge: !resolvedStyle.showBadge })}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                    resolvedStyle.showBadge
                      ? 'border-white/30 bg-white/10 text-white'
                      : 'border-white/10 bg-[#111113] text-zinc-500'
                  }`}
                >
                  Badge: {resolvedStyle.showBadge ? 'On' : 'Off'}
                </button>
              </div>
            </div>

            {/* 6. Subtitle Sizing, Position & Colors */}
            <div className="grid grid-cols-1 gap-3 border-t border-white/[0.06] pt-4 sm:grid-cols-2">
              <label className="space-y-1.5">
                <div className="flex justify-between text-[11px] text-zinc-400">
                  <span>Subtitle Size</span>
                  <span className="font-mono text-zinc-300">{project.subtitles.fontSize}px</span>
                </div>
                <input
                  type="range"
                  min={22}
                  max={52}
                  step={1}
                  value={project.subtitles.fontSize}
                  onChange={(e) => onChangeSubtitles({ fontSize: Number(e.target.value) })}
                  className="w-full cursor-pointer"
                />
              </label>

              <label className="space-y-1.5">
                <div className="flex justify-between text-[11px] text-zinc-400">
                  <span>Subtitle Bottom Offset</span>
                  <span className="font-mono text-zinc-300">{project.subtitles.bottomOffset}px</span>
                </div>
                <input
                  type="range"
                  min={40}
                  max={340}
                  step={5}
                  value={project.subtitles.bottomOffset}
                  onChange={(e) => onChangeSubtitles({ bottomOffset: Number(e.target.value) })}
                  className="w-full cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between rounded-xl border border-white/10 bg-[#111113] px-3 py-2 text-xs text-zinc-300">
                <span>Subtitle Text</span>
                <input
                  type="color"
                  value={project.subtitles.textColor}
                  onChange={(e) => onChangeSubtitles({ textColor: e.target.value })}
                  className="h-5 w-7 cursor-pointer rounded border-0 bg-transparent p-0"
                />
              </label>
              <label className="flex items-center justify-between rounded-xl border border-white/10 bg-[#111113] px-3 py-2 text-xs text-zinc-300">
                <span>Active Word Highlight</span>
                <input
                  type="color"
                  value={project.subtitles.highlightColor}
                  onChange={(e) => onChangeSubtitles({ highlightColor: e.target.value })}
                  className="h-5 w-7 cursor-pointer rounded border-0 bg-transparent p-0"
                />
              </label>
            </div>

            {/* 7. Audio Mix */}
            <div className="space-y-3 border-t border-white/[0.06] pt-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-zinc-300">Audio Mix</span>
                <button
                  type="button"
                  onClick={() => onChangeAudio({ autoDucking: !project.audio.autoDucking })}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                    project.audio.autoDucking
                      ? 'border-white/30 bg-white/10 text-white'
                      : 'border-white/10 bg-[#111113] text-zinc-500'
                  }`}
                >
                  Auto-Duck Music: {project.audio.autoDucking ? 'On' : 'Off'}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1">
                  <div className="flex justify-between text-[11px] text-zinc-400">
                    <span>Voiceover</span>
                    <span className="font-mono text-zinc-300">
                      {Math.round(project.audio.voVolume * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1.5}
                    step={0.05}
                    value={project.audio.voVolume}
                    onChange={(e) => onChangeAudio({ voVolume: Number(e.target.value) })}
                    className="w-full cursor-pointer"
                  />
                </label>
                <label className="space-y-1">
                  <div className="flex justify-between text-[11px] text-zinc-400">
                    <span>Music</span>
                    <span className="font-mono text-zinc-300">
                      {Math.round(project.audio.bgmVolume * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={0.6}
                    step={0.01}
                    value={project.audio.bgmVolume}
                    onChange={(e) => onChangeAudio({ bgmVolume: Number(e.target.value) })}
                    className="w-full cursor-pointer"
                  />
                </label>
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-1.5">
              {project.scenes.map((s, idx) => {
                const active = s.id === scene.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => onSelectScene(s.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                      active
                        ? 'bg-white text-black'
                        : 'border border-white/10 bg-[#0A0A0B] text-zinc-400 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    Scene {idx + 1}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={addScene}
                className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#0A0A0B] px-3 py-1.5 text-xs text-zinc-300 hover:border-white/25 hover:text-white"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </div>

            {/* Single Uncluttered Scene Card */}
            <div className="rounded-2xl border border-white/[0.08] bg-[#0A0A0B] p-6 space-y-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-zinc-400">
                  Scene {activeIdx + 1} of {project.scenes.length} ·{' '}
                  <span className="font-mono text-zinc-500">
                    {(scene.durationFrames / 30).toFixed(1)}s
                  </span>
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={activeIdx === 0}
                    onClick={() => moveScene(-1)}
                    className="rounded-lg border border-white/10 bg-[#111113] p-1 text-zinc-400 hover:text-white disabled:opacity-30"
                    title="Move scene left"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={activeIdx >= project.scenes.length - 1}
                    onClick={() => moveScene(1)}
                    className="rounded-lg border border-white/10 bg-[#111113] p-1 text-zinc-400 hover:text-white disabled:opacity-30"
                    title="Move scene right"
                  >
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={duplicateScene}
                    className="rounded-lg border border-white/10 bg-[#111113] p-1 text-zinc-400 hover:text-white"
                    title="Duplicate scene"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>

                  <div className="inline-flex rounded-lg border border-white/10 bg-[#111113] p-0.5">
                    {(['light', 'dark', 'warm'] as SceneThemeVariant[]).map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => updateScene({ variant: v })}
                        className={`rounded-md px-2 py-0.5 text-[10px] font-medium capitalize transition ${
                          scene.variant === v
                            ? 'bg-white text-black'
                            : 'text-zinc-400 hover:text-white'
                        }`}
                      >
                        {v}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    disabled={project.scenes.length <= 1}
                    onClick={deleteScene}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-zinc-500 hover:bg-white/5 hover:text-rose-400 disabled:opacity-30"
                    title="Delete scene"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

          {/* 1. What the voice says */}
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-zinc-300">What the voice says</span>
            <textarea
              rows={3}
              value={scene.ttsText}
              onChange={(e) => {
                const nextText = e.target.value;
                updateScene({
                  ttsText: nextText,
                  captionText: stripSpeechTags(nextText),
                });
              }}
              className="w-full rounded-xl border border-white/10 bg-[#111113] px-3.5 py-2.5 text-sm leading-relaxed text-white focus:border-white/30 focus:outline-none"
            />
          </label>

          {/* 2. Big title on screen */}
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-zinc-300">Title shown on screen</span>
            <input
              type="text"
              value={scene.headline}
              onChange={(e) => updateScene({ headline: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-[#111113] px-3.5 py-2.5 text-sm text-white focus:border-white/30 focus:outline-none"
            />
          </label>

          {/* 3. Screenshot for this scene */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-zinc-300">Screenshot for this scene</span>
              <label className="inline-flex cursor-pointer items-center gap-1 text-xs text-zinc-400 hover:text-white">
                <ImagePlus className="h-3.5 w-3.5" />
                {isUploadingMedia ? 'Uploading...' : '+ Upload new'}
                <input
                  type="file"
                  accept="image/*"
                  disabled={isUploadingMedia}
                  onChange={(e) => void handleUploadNewScreenshot(e)}
                  className="hidden"
                />
              </label>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => selectScreenshot(undefined)}
                className={`rounded-xl border px-3 py-2 text-xs font-medium transition ${
                  !scene.screenshotAssetId
                    ? 'border-white bg-white text-black'
                    : 'border-white/10 bg-[#111113] text-zinc-400 hover:border-white/25 hover:text-white'
                }`}
              >
                Auto Design
              </button>

              {screenshots.map((shot) => {
                const selected = scene.screenshotAssetId === shot.id;
                return (
                  <button
                    key={shot.id}
                    type="button"
                    onClick={() => selectScreenshot(shot.id)}
                    className={`flex items-center gap-2 rounded-xl border p-1.5 pr-2.5 text-left transition ${
                      selected
                        ? 'border-white bg-white text-black'
                        : 'border-white/10 bg-[#111113] text-zinc-300 hover:border-white/25'
                    }`}
                  >
                    <img
                      src={shot.url}
                      alt={shot.name}
                      className="h-8 w-8 rounded object-cover object-top"
                    />
                    <span className="max-w-[90px] truncate text-[11px] font-medium">
                      {shot.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. Scene Layout Composition */}
          <div className="space-y-2 border-t border-white/[0.06] pt-3">
            <span className="text-xs font-medium text-zinc-300">Scene Layout</span>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'standard', label: 'Standard' },
                  { id: 'kinetic-statement', label: 'Kinetic Statement' },
                  { id: 'bento-grid', label: 'Bento Grid' },
                  { id: 'timeline', label: 'Timeline' },
                  { id: 'spotlight', label: 'Spotlight' },
                  { id: 'split', label: 'Split' },
                ] as { id: SceneLayoutStyle; label: string }[]
              ).map((ly) => {
                const active = (scene.layoutStyle ?? 'standard') === ly.id;
                return (
                  <button
                    key={ly.id}
                    type="button"
                    onClick={() => updateScene({ layoutStyle: ly.id })}
                    className={`rounded-xl border px-2.5 py-1.5 text-[11px] font-medium transition ${
                      active
                        ? 'border-white bg-white text-black'
                        : 'border-white/10 bg-[#111113] text-zinc-400 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    {ly.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 5. Topic Visual / Industry Animation */}
          <div className="space-y-2 border-t border-white/[0.06] pt-3">
            <span className="text-xs font-medium text-zinc-300">
              Topic Visual / Animation <span className="text-zinc-500">(when no screenshot)</span>
            </span>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'auto', label: 'Auto' },
                  { id: 'taxi-ride', label: 'Taxi Ride' },
                  { id: 'bus-route', label: 'Bus Route' },
                  { id: 'map-tracking', label: 'GPS Map' },
                  { id: 'food-delivery', label: 'Delivery' },
                  { id: 'clinic-health', label: 'Clinic' },
                  { id: 'school-edu', label: 'School' },
                  { id: 'ecommerce-cart', label: 'Storefront' },
                  { id: 'analytics-growth', label: 'Analytics' },
                ] as { id: SceneVisualType; label: string }[]
              ).map((vis) => {
                const active = (scene.visualType ?? 'auto') === vis.id;
                return (
                  <button
                    key={vis.id}
                    type="button"
                    onClick={() => updateScene({ visualType: vis.id })}
                    className={`rounded-xl border px-2.5 py-1.5 text-[11px] font-medium transition ${
                      active
                        ? 'border-white bg-white text-black'
                        : 'border-white/10 bg-[#111113] text-zinc-400 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    {vis.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 5. Animated Object / Character Overlay */}
          <div className="space-y-2 border-t border-white/[0.06] pt-3">
            <span className="text-xs font-medium text-zinc-300">
              Animated Character / Object
            </span>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'none', label: 'None' },
                  { id: 'character-wave', label: 'Waving Mascot' },
                  { id: 'character-point', label: 'Pointing Mascot' },
                  { id: 'toast', label: 'Toast Pill' },
                  { id: 'sparkle-burst', label: 'Sparkles' },
                  { id: 'arrow', label: 'Pointer Arrow' },
                ] as { id: SceneObjectType; label: string }[]
              ).map((obj) => {
                const active = (scene.objectType ?? 'none') === obj.id;
                return (
                  <button
                    key={obj.id}
                    type="button"
                    onClick={() => updateScene({ objectType: obj.id })}
                    className={`rounded-xl border px-2.5 py-1.5 text-[11px] font-medium transition ${
                      active
                        ? 'border-white bg-white text-black'
                        : 'border-white/10 bg-[#111113] text-zinc-400 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    {obj.label}
                  </button>
                );
              })}
            </div>
            {(scene.objectType === 'character-wave' ||
              scene.objectType === 'character-point' ||
              scene.objectType === 'toast') && (
              <input
                type="text"
                value={scene.objectLabel ?? ''}
                onChange={(e) => updateScene({ objectLabel: e.target.value })}
                placeholder={
                  scene.objectType === 'toast'
                    ? 'Toast text (e.g. Automated in seconds)'
                    : 'Speech bubble text (optional)'
                }
                className="w-full rounded-xl border border-white/10 bg-[#111113] px-3 py-2 text-xs text-white placeholder-zinc-600 focus:border-white/30 focus:outline-none"
              />
            )}
          </div>

          {/* Collapsible Scene Layout & Content Details */}
          <div className="border-t border-white/[0.06] pt-3">
            <button
              type="button"
              onClick={() => setShowSceneDetails((v) => !v)}
              className="flex w-full items-center justify-between text-xs font-medium text-zinc-400 hover:text-white"
            >
              <span>Layout, Badge, Bullets &amp; Metrics</span>
              <ChevronDown
                className={`h-4 w-4 transition-transform ${showSceneDetails ? 'rotate-180' : ''}`}
              />
            </button>

            {showSceneDetails && (
              <div className="mt-4 space-y-4">
                <div className="space-y-1.5">
                  <span className="text-[11px] font-medium text-zinc-400">Scene Template</span>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      ['hook', 'problems', 'hero', 'phone', 'laptop', 'metrics', 'cta'] as SceneTemplate[]
                    ).map((tpl) => (
                      <button
                        key={tpl}
                        type="button"
                        onClick={() => updateScene({ template: tpl })}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium capitalize transition ${
                          scene.template === tpl
                            ? 'border-white bg-white text-black'
                            : 'border-white/10 bg-[#111113] text-zinc-400 hover:text-white'
                        }`}
                      >
                        {tpl}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <label className="block space-y-1">
                    <span className="text-[11px] font-medium text-zinc-400">Badge Pill</span>
                    <input
                      type="text"
                      value={scene.badge}
                      onChange={(e) => updateScene({ badge: e.target.value })}
                      className="w-full rounded-xl border border-white/10 bg-[#111113] px-3 py-2 text-xs text-white focus:border-white/30 focus:outline-none"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[11px] font-medium text-zinc-400">Subheadline</span>
                    <input
                      type="text"
                      value={scene.subheadline}
                      onChange={(e) => updateScene({ subheadline: e.target.value })}
                      className="w-full rounded-xl border border-white/10 bg-[#111113] px-3 py-2 text-xs text-white focus:border-white/30 focus:outline-none"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[11px] font-medium text-zinc-400">Duration (sec)</span>
                    <input
                      type="number"
                      min={2}
                      max={30}
                      step={0.5}
                      value={Number((scene.durationFrames / (project.context.fps || 30)).toFixed(1))}
                      onChange={(e) => {
                        const sec = Math.max(2, Math.min(30, Number(e.target.value) || 2));
                        updateScene({
                          durationFrames: Math.round(sec * (project.context.fps || 30)),
                        });
                      }}
                      className="w-full rounded-xl border border-white/10 bg-[#111113] px-3 py-2 text-xs font-mono text-white focus:border-white/30 focus:outline-none"
                    />
                  </label>
                </div>

                <label className="block space-y-1">
                  <span className="text-[11px] font-medium text-zinc-400">
                    Bullets / Chips (one per line)
                  </span>
                  <textarea
                    rows={3}
                    value={scene.bullets.join('\n')}
                    onChange={(e) =>
                      updateScene({
                        bullets: e.target.value
                          .split('\n')
                          .map((l) => l.trim())
                          .filter(Boolean),
                      })
                    }
                    placeholder="Fast Setup&#10;Cloud Sync"
                    className="w-full rounded-xl border border-white/10 bg-[#111113] px-3 py-2 text-xs leading-relaxed text-white placeholder-zinc-600 focus:border-white/30 focus:outline-none"
                  />
                </label>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-zinc-400">Metrics</span>
                    <button
                      type="button"
                      onClick={() =>
                        updateScene({
                          metrics: [...scene.metrics, { value: '3x', label: 'Faster' }],
                        })
                      }
                      className="text-[11px] text-zinc-300 hover:text-white"
                    >
                      + Add Metric
                    </button>
                  </div>
                  {scene.metrics.map((m, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={m.value}
                        placeholder="Value (e.g. 10x)"
                        onChange={(e) => {
                          const next = scene.metrics.map((item, i) =>
                            i === idx ? { ...item, value: e.target.value } : item,
                          );
                          updateScene({ metrics: next });
                        }}
                        className="w-28 rounded-lg border border-white/10 bg-[#111113] px-2.5 py-1.5 text-xs text-white focus:border-white/30 focus:outline-none"
                      />
                      <input
                        type="text"
                        value={m.label}
                        placeholder="Label (e.g. Speed)"
                        onChange={(e) => {
                          const next = scene.metrics.map((item, i) =>
                            i === idx ? { ...item, label: e.target.value } : item,
                          );
                          updateScene({ metrics: next });
                        }}
                        className="flex-1 rounded-lg border border-white/10 bg-[#111113] px-2.5 py-1.5 text-xs text-white focus:border-white/30 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateScene({
                            metrics: scene.metrics.filter((_, i) => i !== idx),
                          })
                        }
                        className="rounded-lg p-1.5 text-zinc-500 hover:text-rose-400"
                        title="Remove metric"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Listen & Regenerate Voice */}
          <div className="flex flex-wrap items-center gap-2.5 border-t border-white/[0.06] pt-4">
            <button
              type="button"
              disabled={!scene.audioUrl}
              onClick={toggleListen}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-medium transition ${
                isListening
                  ? 'border-white bg-white text-black'
                  : 'border-white/15 bg-[#111113] text-zinc-200 hover:border-white/35 disabled:opacity-40'
              }`}
            >
              {isListening ? <Square className="h-3 w-3 fill-current" /> : <Play className="h-3.5 w-3.5" />}
              {isListening ? 'Stop' : scene.audioUrl ? `Listen (${scene.audioDurationSec.toFixed(1)}s)` : 'No Voice'}
            </button>

            <button
              type="button"
              disabled={isBusy}
              onClick={() => onRegenSceneVoice(scene.id)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#111113] px-3.5 py-2 text-xs font-medium text-white hover:border-white/35 disabled:opacity-40"
            >
              {isBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
              {isBusy ? 'Updating Voice...' : 'Regenerate Voice'}
            </button>
          </div>
        </div>
        </>
        )}
      </section>

      {/* Right: Calm Live Preview */}
      <aside className="lg:col-span-6">
        <div className="lg:sticky lg:top-20 rounded-2xl border border-white/[0.08] bg-[#0A0A0B] p-5 flex flex-col items-center gap-5">
          <div className="flex w-full items-center justify-between text-xs text-zinc-400">
            <span className="font-medium text-zinc-200">Video Preview</span>
            <span className="font-mono text-[11px] text-zinc-500">
              {width}×{height} · {totalSec}s
            </span>
          </div>

          <div
            className={`mx-auto w-full overflow-hidden rounded-xl border border-white/10 bg-black ${aspectBoxClass}`}
          >
            <Player
              ref={playerRef}
              component={PromoVideo as unknown as React.FC<Record<string, unknown>>}
              inputProps={{ project: previewProject, assetBaseUrl: '' }}
              durationInFrames={totalFrames}
              fps={fps}
              compositionWidth={width}
              compositionHeight={height}
              controls
              style={{ width: '100%', height: '100%' }}
            />
          </div>

          {/* 2 Plain Switches */}
          <div className="flex w-full flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onChangeSubtitles({ enabled: !project.subtitles.enabled })}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                  project.subtitles.enabled
                    ? 'border-white/30 bg-white/10 text-white'
                    : 'border-white/10 bg-[#111113] text-zinc-500'
                }`}
              >
                Subtitles: {project.subtitles.enabled ? 'On' : 'Off'}
              </button>

              <button
                type="button"
                onClick={() => onChangeAudio({ bgmEnabled: !bgmEnabled })}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                  bgmEnabled
                    ? 'border-white/30 bg-white/10 text-white'
                    : 'border-white/10 bg-[#111113] text-zinc-500'
                }`}
              >
                Music: {bgmEnabled ? 'On' : 'Off'}
              </button>

              <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1.5 text-xs text-zinc-400 hover:text-white">
                <Music className="h-3.5 w-3.5" />
                {isUploadingBgm ? 'Updating...' : 'Change Music'}
                <input
                  type="file"
                  accept="audio/*"
                  disabled={isUploadingBgm}
                  onChange={(e) => void handleUploadBgm(e)}
                  className="hidden"
                />
              </label>
            </div>

            <button
              type="button"
              onClick={onGoToExport}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-black transition hover:bg-zinc-200"
            >
              Next: Download Video <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
};
