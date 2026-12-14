import fs from 'node:fs';
import path from 'node:path';
import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
import type { ProjectConfig, RenderJobStatus } from '../src/types/project';
import { STUDIO_ROOT } from './env';
import { getProjectRendersDir } from './storage';

const jobs = new Map<string, RenderJobStatus>();
let cachedBundlePromise: Promise<string> | null = null;

function getRemotionBundle(): Promise<string> {
  const prebuiltDir = path.join(STUDIO_ROOT, 'dist-remotion');
  if (fs.existsSync(path.join(prebuiltDir, 'index.html'))) {
    return Promise.resolve(prebuiltDir);
  }
  if (!cachedBundlePromise) {
    const entryPoint = path.join(STUDIO_ROOT, 'src', 'remotion', 'index.ts');
    cachedBundlePromise = bundle({
      entryPoint,
      onProgress: (p) => {
        if (p === 100) {
          console.log('[render] Remotion bundle ready');
        }
      },
    }).catch((err) => {
      cachedBundlePromise = null;
      throw err;
    });
  }
  return cachedBundlePromise;
}

export function getRenderJob(jobId: string): RenderJobStatus | null {
  return jobs.get(jobId) ?? null;
}

export function startRenderJob(project: ProjectConfig, port: number): RenderJobStatus {
  const jobId = `job-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const status: RenderJobStatus = {
    jobId,
    projectId: project.id,
    status: 'queued',
    progress: 0,
    updatedAt: new Date().toISOString(),
  };
  jobs.set(jobId, status);

  const updateJob = (patch: Partial<RenderJobStatus>) => {
    const current = jobs.get(jobId);
    if (!current) return;
    jobs.set(jobId, {
      ...current,
      ...patch,
      updatedAt: new Date().toISOString(),
    });
  };

  void (async () => {
    try {
      updateJob({ status: 'bundling', progress: 5 });
      const serveUrl = await getRemotionBundle();

      const assetBaseUrl = `http://127.0.0.1:${port}`;
      const inputProps = { project, assetBaseUrl };
      const composition = await selectComposition({
        serveUrl,
        id: 'PromoVideo',
        inputProps,
      });

      const rendersDir = getProjectRendersDir(project.id);
      fs.mkdirSync(rendersDir, { recursive: true });
      const fileName = `${project.id}-${Date.now()}.mp4`;
      const outputLocation = path.join(rendersDir, fileName);

      updateJob({ status: 'rendering', progress: 15 });

      await renderMedia({
        composition,
        serveUrl,
        codec: 'h264',
        outputLocation,
        inputProps,
        onProgress: ({ progress }) => {
          const pct = Math.min(99, Math.max(15, Math.round(15 + progress * 84)));
          updateJob({ status: 'rendering', progress: pct });
        },
      });

      updateJob({
        status: 'done',
        progress: 100,
        outputUrl: `/renders/${project.id}/${fileName}`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`[render] Job ${jobId} failed:`, msg);
      updateJob({
        status: 'error',
        error: msg,
      });
    }
  })();

  return status;
}
