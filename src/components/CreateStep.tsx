import React from 'react';
import { ArrowRight, ImagePlus, Loader2, Sparkles, X } from 'lucide-react';
import { THEME_PRESETS } from '../remotion/styles';
import type {
  AspectRatio,
  AssetKind,
  ProjectConfig,
  ProjectContext,
  VoiceEngine,
} from '../types/project';
import { detectScreenshotKind } from '../utils/media';

interface CreateStepProps {
  project: ProjectConfig;
  hasGeminiKey: boolean;
  generationStatus: string | null;
  isUploadingMedia: boolean;
  onChangeContext: (next: ProjectContext) => void;
  onChangeAudio: (patch: Partial<ProjectConfig['audio']>) => void;
  onUploadAsset: (file: File, kind: AssetKind) => Promise<void>;
  onDeleteAsset: (assetId: string) => void;
  onGenerateFromPrompt: () => void;
  onGenerateFromScript: (rawScript: string) => void;
  onGoToEdit: () => void;
  onOpenSettings: () => void;
}

const VOICE_OPTIONS = [
  { id: 'gemini:Puck', label: 'Male (Gemini → Local fallback)' },
  { id: 'gemini:Zephyr', label: 'Female (Gemini → Local fallback)' },
  { id: 'local:hm_omega', label: 'Local Offline (Kokoro)' },
  { id: 'edge:hi-IN-MadhurNeural', label: 'Free Online (Edge)' },
];

export const CreateStep: React.FC<CreateStepProps> = ({
  project,
  hasGeminiKey,
  generationStatus,
  isUploadingMedia,
  onChangeContext,
  onChangeAudio,
  onUploadAsset,
  onDeleteAsset,
  onGenerateFromPrompt,
  onGenerateFromScript,
  onGoToEdit,
  onOpenSettings,
}) => {
  const [mode, setMode] = React.useState<'ai' | 'script'>('ai');
  const [scriptDraft, setScriptDraft] = React.useState(() =>
    project.scenes.map((s) => s.ttsText).filter(Boolean).join('\n\n'),
  );

  React.useEffect(() => {
    setScriptDraft(project.scenes.map((s) => s.ttsText).filter(Boolean).join('\n\n'));
  }, [project.id]);

  const { context, audio } = project;
  const screenshots = project.assets.filter((a) => a.kind === 'mobile' || a.kind === 'web');
  const currentVoiceKey = `${audio.engine}:${audio.voice}`;
  const selectedVoiceValue = VOICE_OPTIONS.some((v) => v.id === currentVoiceKey)
    ? currentVoiceKey
    : audio.engine === 'local'
      ? 'local:hm_omega'
      : audio.engine === 'edge'
        ? 'edge:hi-IN-MadhurNeural'
        : 'gemini:Puck';

  const isGenerating = Boolean(generationStatus);

  const handleVoiceChange = (val: string) => {
    const [engine, ...rest] = val.split(':');
    onChangeAudio({ engine: engine as VoiceEngine, voice: rest.join(':') });
  };

  const handleScreenshotsPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    for (const file of files) {
      const kind = await detectScreenshotKind(file);
      await onUploadAsset(file, kind);
    }
  };

  const handleSubmit = () => {
    if (mode === 'ai') {
      onGenerateFromPrompt();
    } else {
      onGenerateFromScript(scriptDraft);
    }
  };

  return (
    <div className="mx-auto w-full max-w-2xl py-6 space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight text-white">
          What video do you want to make?
        </h1>
        <p className="text-xs text-zinc-400">
          Describe your app or paste your script. Upload screenshots if you have them.
        </p>
      </div>

      {/* Mode Switch */}
      <div className="flex justify-center">
        <div className="inline-flex rounded-xl border border-white/10 bg-[#0A0A0B] p-1">
          <button
            type="button"
            onClick={() => setMode('ai')}
            className={`rounded-lg px-4 py-1.5 text-xs font-medium transition ${
              mode === 'ai' ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Write with AI
          </button>
          <button
            type="button"
            onClick={() => setMode('script')}
            className={`rounded-lg px-4 py-1.5 text-xs font-medium transition ${
              mode === 'script' ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
            }`}
          >
            I have my own script
          </button>
        </div>
      </div>

      {/* Main Card */}
      <div className="rounded-2xl border border-white/10 bg-[#0A0A0B] p-6 space-y-5">
        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-zinc-400">App or Product Name</span>
          <input
            type="text"
            value={context.brandName}
            onChange={(e) => onChangeContext({ ...context, brandName: e.target.value })}
            placeholder="e.g. SmartSchool, InvoiceFlow"
            className="w-full rounded-xl border border-white/10 bg-[#111113] px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:border-white/30 focus:outline-none"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-zinc-400">
            {mode === 'ai' ? 'What does your app do?' : 'Your Script (leave a blank line between scenes)'}
          </span>
          {mode === 'ai' ? (
            <textarea
              rows={4}
              value={context.prompt}
              onChange={(e) => onChangeContext({ ...context, prompt: e.target.value })}
              placeholder="Describe what your app does, who it's for, and what problem it solves..."
              className="w-full resize-none rounded-xl border border-white/10 bg-[#111113] px-3.5 py-3 text-sm leading-relaxed text-white placeholder-zinc-600 focus:border-white/30 focus:outline-none"
            />
          ) : (
            <textarea
              rows={6}
              value={scriptDraft}
              onChange={(e) => setScriptDraft(e.target.value)}
              placeholder={
                'Scene 1: Still wasting hours on manual work?\n\nScene 2: Meet SmartApp — everything automated in seconds.'
              }
              className="w-full resize-y rounded-xl border border-white/10 bg-[#111113] px-3.5 py-3 text-sm leading-relaxed text-white placeholder-zinc-600 focus:border-white/30 focus:outline-none"
            />
          )}
        </label>

        {/* Single Screenshot Upload */}
        <div className="space-y-2.5 border-t border-white/[0.06] pt-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-400">
              Add App Screenshots <span className="text-zinc-600">(optional)</span>
            </span>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 bg-[#111113] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-white/35 hover:text-white">
              <ImagePlus className="h-3.5 w-3.5" />
              {isUploadingMedia ? 'Uploading...' : '+ Add Screenshots'}
              <input
                type="file"
                accept="image/*"
                multiple
                disabled={isUploadingMedia}
                onChange={(e) => void handleScreenshotsPick(e)}
                className="hidden"
              />
            </label>
          </div>

          {screenshots.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {screenshots.map((shot) => (
                <div
                  key={shot.id}
                  className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#111113] p-1.5 pr-2"
                >
                  <img
                    src={shot.url}
                    alt={shot.name}
                    className="h-9 w-9 rounded object-cover object-top"
                  />
                  <div>
                    <div className="max-w-[100px] truncate text-[11px] text-zinc-200">{shot.name}</div>
                    <div className="text-[10px] text-zinc-500">
                      {shot.kind === 'web' ? 'Laptop' : 'Phone'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteAsset(shot.id)}
                    className="rounded p-0.5 text-zinc-500 hover:bg-white/10 hover:text-rose-400"
                    title="Remove screenshot"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Theme Quick Picker */}
        <div className="space-y-2 border-t border-white/[0.06] pt-4">
          <span className="text-xs font-medium text-zinc-400">Theme</span>
          <div className="flex flex-wrap gap-2">
            {THEME_PRESETS.map((preset) => {
              const active = (context.themeId ?? 'saas-indigo') === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() =>
                    onChangeContext({
                      ...context,
                      themeId: preset.id,
                      primaryColor: preset.primaryColor,
                      accentColor: preset.accentColor,
                      fontId: preset.defaultFontId,
                      cornerStyle: preset.defaultCornerStyle,
                    })
                  }
                  className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                    active
                      ? 'border-white bg-white text-black'
                      : 'border-white/10 bg-[#111113] text-zinc-300 hover:border-white/25 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-1">
                    <span
                      className="h-2.5 w-2.5 rounded-full border border-black/20"
                      style={{ backgroundColor: preset.primaryColor }}
                    />
                    <span
                      className="h-2.5 w-2.5 rounded-full border border-black/20"
                      style={{ backgroundColor: preset.accentColor }}
                    />
                  </span>
                  {preset.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* 3 Plain Choices */}
        <div className="grid grid-cols-1 gap-3 border-t border-white/[0.06] pt-4 sm:grid-cols-3">
          <label className="space-y-1.5">
            <span className="text-xs font-medium text-zinc-400">Video Size</span>
            <select
              value={context.aspectRatio}
              onChange={(e) =>
                onChangeContext({ ...context, aspectRatio: e.target.value as AspectRatio })
              }
              className="w-full rounded-xl border border-white/10 bg-[#111113] px-3 py-2 text-xs text-white focus:border-white/30 focus:outline-none"
            >
              <option value="9:16">Reel (Vertical)</option>
              <option value="16:9">YouTube (Wide)</option>
              <option value="1:1">Square</option>
            </select>
          </label>

          <label className="space-y-1.5">
            <span className="text-xs font-medium text-zinc-400">Language</span>
            <select
              value={context.language}
              onChange={(e) =>
                onChangeContext({
                  ...context,
                  language: e.target.value as ProjectContext['language'],
                })
              }
              className="w-full rounded-xl border border-white/10 bg-[#111113] px-3 py-2 text-xs text-white focus:border-white/30 focus:outline-none"
            >
              <option value="Hinglish">Hinglish</option>
              <option value="English">English</option>
              <option value="Hindi">Hindi</option>
            </select>
          </label>

          <label className="space-y-1.5">
            <span className="text-xs font-medium text-zinc-400">Voice</span>
            <select
              value={selectedVoiceValue}
              onChange={(e) => handleVoiceChange(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#111113] px-3 py-2 text-xs text-white focus:border-white/30 focus:outline-none"
            >
              {VOICE_OPTIONS.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        {audio.engine === 'gemini' && !hasGeminiKey && (
          <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#111113] px-3.5 py-2.5 text-xs text-zinc-300">
            <span>No Gemini key set — OpenCode writes the script and voice falls back locally.</span>
            <button type="button" onClick={onOpenSettings} className="font-semibold text-white underline">
              Settings
            </button>
          </div>
        )}

        <button
          type="button"
          disabled={isGenerating}
          onClick={handleSubmit}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-black transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isGenerating ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              {generationStatus}
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              Generate Video
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </div>

      {project.scenes.length > 0 && (
        <div className="text-center">
          <button
            type="button"
            onClick={onGoToEdit}
            className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition"
          >
            Continue editing &ldquo;{project.name}&rdquo; <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
