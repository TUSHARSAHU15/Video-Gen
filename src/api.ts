import type {
  AssetKind,
  ProjectConfig,
  ProjectContext,
  ProjectSummary,
  RenderJobStatus,
  VoiceEngine,
} from './types/project';

async function handleJson<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

export async function fetchHealth(): Promise<{
  ok: boolean;
  hasGeminiKey: boolean;
  hasOpencode: boolean;
  hasLocalTts: boolean;
  ffmpegOk: boolean;
}> {
  return handleJson(await fetch('/api/health'));
}

export async function fetchProjects(): Promise<ProjectSummary[]> {
  const data = await handleJson<{ projects: ProjectSummary[] }>(await fetch('/api/projects'));
  return data.projects;
}

export async function createProject(name: string): Promise<ProjectConfig> {
  const data = await handleJson<{ project: ProjectConfig }>(
    await fetch('/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    }),
  );
  return data.project;
}

export async function fetchProject(id: string): Promise<ProjectConfig> {
  const data = await handleJson<{ project: ProjectConfig }>(await fetch(`/api/projects/${id}`));
  return data.project;
}

export async function updateProject(project: ProjectConfig): Promise<ProjectConfig> {
  const data = await handleJson<{ project: ProjectConfig }>(
    await fetch(`/api/projects/${project.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(project),
    }),
  );
  return data.project;
}

export async function deleteProject(id: string): Promise<void> {
  await handleJson(await fetch(`/api/projects/${id}`, { method: 'DELETE' }));
}

export async function uploadAsset(
  projectId: string,
  file: File,
  kind: AssetKind,
  sceneId?: string,
): Promise<ProjectConfig> {
  const form = new FormData();
  form.append('file', file);
  form.append('kind', kind);
  if (sceneId) form.append('sceneId', sceneId);

  const data = await handleJson<{ project: ProjectConfig }>(
    await fetch(`/api/projects/${projectId}/assets`, {
      method: 'POST',
      body: form,
    }),
  );
  return data.project;
}

export async function deleteAsset(projectId: string, assetId: string): Promise<ProjectConfig> {
  const data = await handleJson<{ project: ProjectConfig }>(
    await fetch(`/api/projects/${projectId}/assets/${assetId}`, { method: 'DELETE' }),
  );
  return data.project;
}

export async function generateAiStoryboard(
  projectId: string,
  context: ProjectContext,
): Promise<{ project: ProjectConfig; notice?: string }> {
  return handleJson<{ project: ProjectConfig; notice?: string }>(
    await fetch(`/api/projects/${projectId}/ai/storyboard`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ context }),
    }),
  );
}

export async function generateSceneAudio(
  projectId: string,
  sceneId: string,
  payload: { engine: VoiceEngine; voice: string; ttsText: string; voiceStyle: string },
): Promise<{ project: ProjectConfig; notice?: string }> {
  return handleJson<{ project: ProjectConfig; notice?: string }>(
    await fetch(`/api/projects/${projectId}/audio/scene/${sceneId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  );
}

export async function generateAllAudio(
  projectId: string,
  payload: { engine: VoiceEngine; voice: string; force?: boolean },
): Promise<{ project: ProjectConfig; notice?: string }> {
  return handleJson<{ project: ProjectConfig; notice?: string }>(
    await fetch(`/api/projects/${projectId}/audio/generate-all`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  );
}

export async function remasterBgm(projectId: string): Promise<ProjectConfig> {
  const data = await handleJson<{ project: ProjectConfig }>(
    await fetch(`/api/projects/${projectId}/audio/master-bgm`, {
      method: 'POST',
    }),
  );
  return data.project;
}

export async function startRender(projectId: string): Promise<RenderJobStatus> {
  const data = await handleJson<{ job: RenderJobStatus }>(
    await fetch(`/api/projects/${projectId}/render`, { method: 'POST' }),
  );
  return data.job;
}

export async function pollRender(jobId: string): Promise<RenderJobStatus> {
  const data = await handleJson<{ job: RenderJobStatus }>(await fetch(`/api/render/${jobId}`));
  return data.job;
}

export type StoryboardModelId =
  | 'opencode/deepseek-v4.1-flash-free'
  | 'opencode/nemotron-3.5-super-vl-free'
  | 'opencode/mimo-v2.6-flash-free'
  | 'opencode/flint-40b-free'
  | 'opencode/big-pickle'
  | 'gemini-4-hydrogen'
  | 'gemini-4-neon';

export interface StudioSettings {
  hasGeminiKey: boolean;
  maskedKey: string | null;
  source: 'local-env' | 'legacy-env' | 'process' | 'none';
  storyboardModel: StoryboardModelId;
  ttsModel: 'gemini-3.8-flash-tts' | 'gemini-3.8-flash-lite-tts';
  ttsFallback: 'local' | 'edge';
  hasOpencode?: boolean;
  hasLocalTts?: boolean;
}

export async function fetchSettings(): Promise<StudioSettings> {
  return handleJson(await fetch('/api/settings'));
}

export async function updateSettings(payload: {
  apiKey?: string;
  clearApiKey?: boolean;
  storyboardModel?: StudioSettings['storyboardModel'];
  ttsModel?: StudioSettings['ttsModel'];
  ttsFallback?: StudioSettings['ttsFallback'];
}): Promise<StudioSettings> {
  return handleJson(
    await fetch('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  );
}

export async function testGeminiConnection(
  apiKey?: string,
  storyboardModel?: StudioSettings['storyboardModel'],
): Promise<{ ok: boolean; model?: string; latencyMs?: number; error?: string }> {
  const res = await fetch('/api/settings/test', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ apiKey, storyboardModel }),
  });
  return res.json();
}
