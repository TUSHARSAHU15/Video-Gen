import React from 'react';
import { ArrowLeft, Check, Download, Film, Loader2 } from 'lucide-react';
import { resolveVideoStyle } from '../remotion/styles';
import {
  getDimensions,
  getTotalDurationFrames,
  type ProjectConfig,
  type RenderJobStatus,
} from '../types/project';

interface ExportStepProps {
  project: ProjectConfig;
  renderJob: RenderJobStatus | null;
  onStartRender: () => void;
  onBackToEdit: () => void;
}

export const ExportStep: React.FC<ExportStepProps> = ({
  project,
  renderJob,
  onStartRender,
  onBackToEdit,
}) => {
  const { width, height } = getDimensions(project.context.aspectRatio);
  const fps = project.context.fps || 30;
  const totalSec = (getTotalDurationFrames(project.scenes) / fps).toFixed(1);
  const bgmEnabled = project.audio.bgmEnabled !== false;
  const resolvedStyle = resolveVideoStyle(project.context);

  const isRendering =
    renderJob?.status === 'queued' ||
    renderJob?.status === 'bundling' ||
    renderJob?.status === 'rendering';

  const formatLabel =
    project.context.aspectRatio === '9:16'
      ? 'Vertical Reel'
      : project.context.aspectRatio === '16:9'
        ? 'Wide Video'
        : 'Square Video';

  return (
    <div className="mx-auto w-full max-w-xl py-8 space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight text-white">Download Your Video</h1>
        <p className="text-xs text-zinc-400">
          Review the details below and export a ready-to-post MP4 file.
        </p>
      </div>

      {/* Summary Card */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#0A0A0B] p-6 space-y-6">
        <div className="flex items-center justify-between border-b border-white/[0.06] pb-4">
          <div className="text-sm font-medium text-white">{project.name}</div>
          <span className="font-mono text-xs text-zinc-500">
            {width}×{height}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-4 text-xs">
          <div className="rounded-xl border border-white/[0.06] bg-[#111113] p-3.5">
            <div className="text-zinc-500">Format</div>
            <div className="mt-1 font-medium text-white">{formatLabel}</div>
          </div>
          <div className="rounded-xl border border-white/[0.06] bg-[#111113] p-3.5">
            <div className="text-zinc-500">Length</div>
            <div className="mt-1 font-medium text-white">
              {totalSec}s ({project.scenes.length} scenes)
            </div>
          </div>
          <div className="rounded-xl border border-white/[0.06] bg-[#111113] p-3.5">
            <div className="text-zinc-500">Subtitles</div>
            <div className="mt-1 font-medium text-white">
              {project.subtitles.enabled ? 'On' : 'Off'}
            </div>
          </div>
          <div className="rounded-xl border border-white/[0.06] bg-[#111113] p-3.5">
            <div className="text-zinc-500">Background Music</div>
            <div className="mt-1 font-medium text-white">{bgmEnabled ? 'On' : 'Off'}</div>
          </div>
          <div className="rounded-xl border border-white/[0.06] bg-[#111113] p-3.5">
            <div className="text-zinc-500">Theme &amp; Font</div>
            <div className="mt-1 font-medium text-white">
              {resolvedStyle.theme.name} · {resolvedStyle.font.name}
            </div>
          </div>
          <div className="rounded-xl border border-white/[0.06] bg-[#111113] p-3.5">
            <div className="text-zinc-500">Motion &amp; Spacing</div>
            <div className="mt-1 font-medium text-white capitalize">
              {resolvedStyle.animation.name} · {resolvedStyle.transitionStyle} · {resolvedStyle.density}
            </div>
          </div>
        </div>

        {!renderJob || renderJob.status === 'error' ? (
          <div className="space-y-3">
            {renderJob?.status === 'error' && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
                {renderJob.error || 'Could not create MP4. Please try again.'}
              </div>
            )}
            <button
              type="button"
              onClick={onStartRender}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-black transition hover:bg-zinc-200"
            >
              <Film className="h-4 w-4" />
              Create MP4 Video
            </button>
          </div>
        ) : isRendering ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-2 text-zinc-300">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                {renderJob.status === 'bundling' ? 'Preparing video...' : 'Creating MP4...'}
              </span>
              <span className="font-mono text-zinc-400">{renderJob.progress}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-900">
              <div
                className="h-full bg-white transition-all"
                style={{ width: `${renderJob.progress}%` }}
              />
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-300">
              <Check className="h-4 w-4" />
              Your MP4 video is ready!
            </div>

            {renderJob.outputUrl && (
              <>
                <video
                  controls
                  src={renderJob.outputUrl}
                  className="max-h-[360px] w-full rounded-xl border border-white/10 bg-black"
                />
                <div className="flex flex-wrap gap-2.5">
                  <a
                    href={renderJob.outputUrl}
                    download={`${project.id}.mp4`}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-black transition hover:bg-zinc-200"
                  >
                    <Download className="h-4 w-4" /> Download MP4
                  </a>
                  <button
                    type="button"
                    onClick={onStartRender}
                    className="rounded-xl border border-white/15 bg-[#111113] px-4 py-3 text-xs font-medium text-zinc-200 hover:border-white/35"
                  >
                    Re-export
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      <div className="text-center">
        <button
          type="button"
          onClick={onBackToEdit}
          className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Edit
        </button>
      </div>
    </div>
  );
};
