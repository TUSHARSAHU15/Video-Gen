import React from 'react';
import type { PlayerRef } from '@remotion/player';
import { Plus, Settings } from 'lucide-react';
import {
  createProject,
  deleteAsset,
  fetchHealth,
  fetchProject,
  fetchProjects,
  generateAiStoryboard,
  generateAllAudio,
  generateSceneAudio,
  pollRender,
  startRender,
  updateProject,
  uploadAsset,
  type StudioSettings,
} from './api';
import { CreateStep } from './components/CreateStep';
import { EditStep } from './components/EditStep';
import { ExportStep } from './components/ExportStep';
import { SettingsModal } from './components/SettingsModal';
import type {
  AssetKind,
  ProjectConfig,
  ProjectSummary,
  RenderJobStatus,
  SceneItem,
} from './types/project';
import { stripSpeechTags } from './utils/media';

type WizardStep = 'create' | 'edit' | 'export';

function buildScenesFromScript(rawScript: string, project: ProjectConfig): SceneItem[] {
  const paragraphs = rawScript
    .split(/\n\s*\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const lines =
    paragraphs.length > 0
      ? paragraphs
      : rawScript
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean);

  if (lines.length === 0) {
    throw new Error('Please write or paste at least one line in the script box.');
  }

  const screenshots = project.assets.filter((a) => a.kind === 'mobile' || a.kind === 'web');
  const fps = project.context.fps || 30;
  let shotCursor = 0;

  return lines.map((line, idx) => {
    const cleanCaption = stripSpeechTags(line);
    const isFirst = idx === 0;
    const isLast = idx === lines.length - 1 && lines.length > 1;
    const isSecondHero = idx === 1 && lines.length >= 3;

    let template: SceneItem['template'] = 'phone';
    let variant: SceneItem['variant'] = 'light';
    let sfxCue: SceneItem['sfxCue'] = 'chime';
    let screenshotAssetId: string | undefined;

    if (isFirst) {
      template = 'hook';
      variant = 'warm';
      sfxCue = 'clock';
    } else if (isLast) {
      template = 'cta';
      variant = 'dark';
      sfxCue = 'cta';
    } else if (isSecondHero) {
      template = 'hero';
      variant = 'dark';
      sfxCue = 'reveal';
    } else if (shotCursor < screenshots.length) {
      const shot = screenshots[shotCursor++];
      template = shot.kind === 'web' ? 'laptop' : 'phone';
      screenshotAssetId = shot.id;
    } else {
      template = idx % 2 === 0 ? 'phone' : 'metrics';
    }

    const words = cleanCaption.split(/\s+/).filter(Boolean).length;
    const estSec = Math.max(3.2, Math.min(9.5, Number((words / 2.6).toFixed(2))));
    const durationFrames = Math.max(
      isLast ? 180 : 120,
      Math.ceil((estSec + (isLast ? 1.4 : 0.35)) * fps),
    );

    const shortHeadline =
      cleanCaption.length > 48 ? `${cleanCaption.slice(0, 45).trim()}...` : cleanCaption;

    return {
      id: `scene-${String(idx + 1).padStart(2, '0')}`,
      template,
      variant,
      badge: isFirst
        ? 'HOOK'
        : isLast
          ? 'GET STARTED'
          : isSecondHero
            ? project.context.brandName.toUpperCase()
            : `STEP ${idx + 1}`,
      headline: isSecondHero || isLast ? project.context.brandName : shortHeadline,
      subheadline: project.context.tagline,
      bullets: [],
      metrics: [],
      screenshotAssetId,
      ttsText: line,
      captionText: cleanCaption,
      voiceStyle: isFirst
        ? 'Engaging, conversational creator opening hook'
        : isLast
          ? 'Warm, inviting call to action'
          : 'Upbeat, confident product narrator',
      sfxCue,
      audioUrl: undefined,
      audioDurationSec: estSec,
      durationFrames,
    };
  });
}

export function App() {
  const [step, setStep] = React.useState<WizardStep>('create');
  const [projects, setProjects] = React.useState<ProjectSummary[]>([]);
  const [project, setProject] = React.useState<ProjectConfig | null>(null);
  const [previewProject, setPreviewProject] = React.useState<ProjectConfig | null>(null);
  const [selectedSceneId, setSelectedSceneId] = React.useState<string>('');
  const [hasGeminiKey, setHasGeminiKey] = React.useState<boolean>(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [infoMsg, setInfoMsg] = React.useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = React.useState(false);

  const [generationStatus, setGenerationStatus] = React.useState<string | null>(null);
  const [isUploadingMedia, setIsUploadingMedia] = React.useState(false);
  const [busySceneId, setBusySceneId] = React.useState<string | null>(null);
  const [isUploadingBgm, setIsUploadingBgm] = React.useState(false);
  const [renderJob, setRenderJob] = React.useState<RenderJobStatus | null>(null);

  const playerRef = React.useRef<PlayerRef>(null);
  const saveTimerRef = React.useRef<number | null>(null);
  const previewTimerRef = React.useRef<number | null>(null);

  const syncProjectImmediate = React.useCallback((next: ProjectConfig) => {
    if (previewTimerRef.current) window.clearTimeout(previewTimerRef.current);
    setProject(next);
    setPreviewProject(next);
  }, []);

  const loadProjectById = React.useCallback(
    async (id: string) => {
      const loaded = await fetchProject(id);
      syncProjectImmediate(loaded);
      setSelectedSceneId(loaded.scenes[0]?.id ?? '');
      setRenderJob(null);
    },
    [syncProjectImmediate],
  );

  React.useEffect(() => {
    void (async () => {
      try {
        const [health, list] = await Promise.all([fetchHealth(), fetchProjects()]);
        setHasGeminiKey(health.hasGeminiKey);
        setProjects(list);
        if (list[0]) {
          await loadProjectById(list[0].id);
        }
      } catch (err) {
        setErrorMsg((err as Error).message);
      }
    })();
  }, [loadProjectById]);

  // Update input state immediately, debounce backend save & preview refresh (prevents flickering)
  const scheduleProjectEdit = React.useCallback((nextProject: ProjectConfig, immediatePreview = false) => {
    setProject(nextProject);

    if (immediatePreview) {
      if (previewTimerRef.current) window.clearTimeout(previewTimerRef.current);
      setPreviewProject(nextProject);
    } else {
      if (previewTimerRef.current) window.clearTimeout(previewTimerRef.current);
      previewTimerRef.current = window.setTimeout(() => {
        setPreviewProject(nextProject);
      }, 500);
    }

    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(async () => {
      try {
        await updateProject(nextProject);
        setProjects(await fetchProjects());
      } catch (err) {
        setErrorMsg((err as Error).message);
      }
    }, 450);
  }, []);

  const jumpToScene = React.useCallback(
    (sceneId: string) => {
      setSelectedSceneId(sceneId);
      const source = previewProject ?? project;
      if (!source) return;
      let cursor = 0;
      for (const s of source.scenes) {
        if (s.id === sceneId) {
          playerRef.current?.seekTo(cursor);
          break;
        }
        cursor += Math.max(60, Math.round(s.durationFrames || 150));
      }
    },
    [previewProject, project],
  );

  const handleCreateProject = async () => {
    const name = window.prompt('New video project name:', 'My App Launch');
    if (!name?.trim()) return;
    try {
      setErrorMsg(null);
      const created = await createProject(name.trim());
      syncProjectImmediate(created);
      setSelectedSceneId(created.scenes[0]?.id ?? '');
      setProjects(await fetchProjects());
      setRenderJob(null);
      setStep('create');
    } catch (err) {
      setErrorMsg((err as Error).message);
    }
  };

  const handleGenerateFromPrompt = async () => {
    if (!project) return;
    try {
      setErrorMsg(null);
      setInfoMsg(null);
      setGenerationStatus('Writing scenes...');
      await updateProject(project);
      const storyboardRes = await generateAiStoryboard(project.id, project.context);
      syncProjectImmediate(storyboardRes.project);
      setSelectedSceneId(storyboardRes.project.scenes[0]?.id ?? '');

      setGenerationStatus('Recording voiceover...');
      const voicedRes = await generateAllAudio(storyboardRes.project.id, {
        engine: storyboardRes.project.audio.engine,
        voice: storyboardRes.project.audio.voice,
      });
      syncProjectImmediate(voicedRes.project);
      setSelectedSceneId(voicedRes.project.scenes[0]?.id ?? '');

      const notices = [storyboardRes.notice, voicedRes.notice].filter(Boolean);
      if (notices.length > 0) setInfoMsg(notices.join(' · '));
      setStep('edit');
    } catch (err) {
      setErrorMsg((err as Error).message);
    } finally {
      setGenerationStatus(null);
    }
  };

  const handleGenerateFromScript = async (rawScript: string) => {
    if (!project) return;
    try {
      setErrorMsg(null);
      setGenerationStatus('Recording voiceover...');
      const scenes = buildScenesFromScript(rawScript, project);
      const updated = await updateProject({ ...project, scenes });
      syncProjectImmediate(updated);
      setSelectedSceneId(updated.scenes[0]?.id ?? '');

      const voicedRes = await generateAllAudio(updated.id, {
        engine: updated.audio.engine,
        voice: updated.audio.voice,
      });
      syncProjectImmediate(voicedRes.project);
      setSelectedSceneId(voicedRes.project.scenes[0]?.id ?? '');
      if (voicedRes.notice) setInfoMsg(voicedRes.notice);
      setStep('edit');
    } catch (err) {
      setErrorMsg((err as Error).message);
    } finally {
      setGenerationStatus(null);
    }
  };

  const handleUploadAsset = async (file: File, kind: AssetKind, sceneId?: string) => {
    if (!project) return;
    try {
      setErrorMsg(null);
      if (kind === 'bgm') setIsUploadingBgm(true);
      else setIsUploadingMedia(true);
      const updated = await uploadAsset(project.id, file, kind, sceneId);
      syncProjectImmediate(updated);
    } catch (err) {
      setErrorMsg((err as Error).message);
    } finally {
      setIsUploadingMedia(false);
      setIsUploadingBgm(false);
    }
  };

  const handleDeleteAsset = async (assetId: string) => {
    if (!project) return;
    try {
      setErrorMsg(null);
      const updated = await deleteAsset(project.id, assetId);
      syncProjectImmediate(updated);
    } catch (err) {
      setErrorMsg((err as Error).message);
    }
  };

  const handleRegenSceneVoice = async (sceneId: string) => {
    if (!project) return;
    const scene = project.scenes.find((s) => s.id === sceneId);
    if (!scene) return;
    try {
      setErrorMsg(null);
      setBusySceneId(sceneId);
      await updateProject(project);
      const result = await generateSceneAudio(project.id, sceneId, {
        engine: project.audio.engine,
        voice: project.audio.voice,
        ttsText: scene.ttsText,
        voiceStyle: scene.voiceStyle,
      });
      syncProjectImmediate(result.project);
      if (result.notice) setInfoMsg(result.notice);
    } catch (err) {
      setErrorMsg((err as Error).message);
    } finally {
      setBusySceneId(null);
    }
  };

  const handleStartRender = async () => {
    if (!project) return;
    try {
      setErrorMsg(null);
      await updateProject(project);
      const initialJob = await startRender(project.id);
      setRenderJob(initialJob);

      const timer = window.setInterval(async () => {
        try {
          const latest = await pollRender(initialJob.jobId);
          setRenderJob(latest);
          if (latest.status === 'done' || latest.status === 'error') {
            window.clearInterval(timer);
          }
        } catch (err) {
          window.clearInterval(timer);
          setErrorMsg((err as Error).message);
        }
      }, 1000);
    } catch (err) {
      setErrorMsg((err as Error).message);
    }
  };

  const steps: { id: WizardStep; label: string }[] = [
    { id: 'create', label: '1. Create' },
    { id: 'edit', label: '2. Edit' },
    { id: 'export', label: '3. Download' },
  ];

  return (
    <div className="min-h-screen bg-black text-zinc-100 flex flex-col">
      {/* Minimal Header */}
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-black/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-[1280px] items-center justify-between gap-4 px-5">
          <div className="flex items-center gap-2.5">
            <span className="h-2 w-2 rounded-full bg-white" />
            <span className="text-sm font-semibold tracking-tight text-white">Promo Studio</span>
          </div>

          {/* 3-Step Indicator */}
          <nav className="flex items-center gap-1 rounded-xl border border-white/10 bg-[#0A0A0B] p-1">
            {steps.map(({ id, label }) => {
              const active = step === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setStep(id)}
                  className={`rounded-lg px-3 py-1 text-xs font-medium transition ${
                    active ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            {projects.length > 0 && project && (
              <select
                value={project.id}
                onChange={(e) => void loadProjectById(e.target.value)}
                className="hidden sm:block max-w-[170px] rounded-lg border border-white/10 bg-[#0A0A0B] px-2.5 py-1.5 text-xs text-zinc-200 focus:outline-none"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={handleCreateProject}
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#0A0A0B] px-2.5 py-1.5 text-xs text-zinc-300 hover:border-white/25 hover:text-white"
            >
              <Plus className="h-3.5 w-3.5" /> New
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#0A0A0B] px-2.5 py-1.5 text-xs text-zinc-300 hover:border-white/25 hover:text-white"
              title="API Settings"
            >
              <Settings className="h-3.5 w-3.5" />
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  hasGeminiKey ? 'bg-emerald-400' : 'bg-amber-400'
                }`}
              />
            </button>
          </div>
        </div>
      </header>

      {infoMsg && (
        <div className="mx-auto mt-4 w-full max-w-[1280px] px-5">
          <div className="flex items-center justify-between rounded-xl border border-white/15 bg-[#0A0A0B] px-4 py-2.5 text-xs text-zinc-200">
            <span>{infoMsg}</span>
            <button type="button" onClick={() => setInfoMsg(null)} className="text-zinc-400 hover:text-white">
              Dismiss
            </button>
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="mx-auto mt-4 w-full max-w-[1280px] px-5">
          <div className="flex items-center justify-between rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
            <span>{errorMsg}</span>
            <button type="button" onClick={() => setErrorMsg(null)} className="font-medium hover:underline">
              Dismiss
            </button>
          </div>
        </div>
      )}

      {!project || !previewProject ? (
        <div className="flex flex-1 items-center justify-center p-8 text-xs text-zinc-500">
          Loading...
        </div>
      ) : (
        <main className="mx-auto w-full max-w-[1280px] flex-1 px-5 py-6">
          {step === 'create' && (
            <CreateStep
              project={project}
              hasGeminiKey={hasGeminiKey}
              generationStatus={generationStatus}
              isUploadingMedia={isUploadingMedia}
              onChangeContext={(nextContext) =>
                scheduleProjectEdit({ ...project, context: nextContext })
              }
              onChangeAudio={(patch) =>
                scheduleProjectEdit({ ...project, audio: { ...project.audio, ...patch } }, true)
              }
              onUploadAsset={handleUploadAsset}
              onDeleteAsset={(assetId) => void handleDeleteAsset(assetId)}
              onGenerateFromPrompt={() => void handleGenerateFromPrompt()}
              onGenerateFromScript={(raw) => void handleGenerateFromScript(raw)}
              onGoToEdit={() => setStep('edit')}
              onOpenSettings={() => setSettingsOpen(true)}
            />
          )}

          {step === 'edit' && (
            <EditStep
              project={project}
              previewProject={previewProject}
              playerRef={playerRef}
              selectedSceneId={selectedSceneId}
              busySceneId={busySceneId}
              hasGeminiKey={hasGeminiKey}
              isUploadingMedia={isUploadingMedia}
              isUploadingBgm={isUploadingBgm}
              onSelectScene={jumpToScene}
              onChangeScenes={(nextScenes: SceneItem[]) =>
                scheduleProjectEdit({ ...project, scenes: nextScenes })
              }
              onChangeContext={(patch) =>
                scheduleProjectEdit(
                  { ...project, context: { ...project.context, ...patch } },
                  true,
                )
              }
              onRegenSceneVoice={(sceneId) => void handleRegenSceneVoice(sceneId)}
              onUploadAsset={handleUploadAsset}
              onChangeSubtitles={(patch) =>
                scheduleProjectEdit(
                  { ...project, subtitles: { ...project.subtitles, ...patch } },
                  true,
                )
              }
              onChangeAudio={(patch) =>
                scheduleProjectEdit(
                  { ...project, audio: { ...project.audio, ...patch } },
                  true,
                )
              }
              onGoToExport={() => setStep('export')}
            />
          )}

          {step === 'export' && (
            <ExportStep
              project={project}
              renderJob={renderJob}
              onStartRender={() => void handleStartRender()}
              onBackToEdit={() => setStep('edit')}
            />
          )}
        </main>
      )}

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onSettingsChanged={(s: StudioSettings) => setHasGeminiKey(s.hasGeminiKey)}
      />
    </div>
  );
}

export default App;
