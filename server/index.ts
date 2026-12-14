import fs from 'node:fs';
import path from 'node:path';
import cors from 'cors';
import express from 'express';
import multer from 'multer';
import { GoogleGenAI } from '@google/genai';
import type { AssetKind, ProjectAsset, ProjectConfig, VoiceEngine } from '../src/types/project';
import { getTotalDurationFrames } from '../src/types/project';
import { generateStoryboard } from './ai';
import {
  checkFfmpeg,
  computeSceneAudioHash,
  masterBgm,
  masterVoice,
  synthesizeBatchVoices,
  synthesizeSceneVoiceWithFallback,
} from './audio';
import {
  checkOpencode,
  clearGeminiApiKey,
  getKeyInfo,
  hasGeminiApiKey,
  loadStudioEnv,
  resolveKokoroModels,
  saveGeminiApiKey,
  STUDIO_ROOT,
} from './env';
import { getRenderJob, startRenderJob } from './render';
import { getStudioSettings, saveStudioSettings } from './settings';
import {
  createBlankProject,
  deleteProject,
  getProject,
  getProjectMediaDir,
  getProjectRendersDir,
  listProjects,
  sanitizeId,
  saveProject,
  seedDemoProjectIfNeeded,
} from './storage';

loadStudioEnv();
seedDemoProjectIfNeeded();

const PORT = Number(process.env.PORT || 3001);
const app = express();

app.use(cors());
app.use(express.json({ limit: '15mb' }));

// Static media and rendered videos per project
app.use('/media/:projectId', (req, res, next) => {
  try {
    const dir = getProjectMediaDir(req.params.projectId);
    express.static(dir)(req, res, next);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

app.use('/renders/:projectId', (req, res, next) => {
  try {
    const dir = getProjectRendersDir(req.params.projectId);
    express.static(dir)(req, res, next);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, _file, cb) => {
      try {
        const dir = getProjectMediaDir(String(req.params.projectId));
        fs.mkdirSync(dir, { recursive: true });
        cb(null, dir);
      } catch (err) {
        cb(err as Error, '');
      }
    },
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname) || '.bin';
      const base = path
        .basename(file.originalname, ext)
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, '-');
      cb(null, `upload-${Date.now()}-${base}${ext}`);
    },
  }),
  limits: { fileSize: 50 * 1024 * 1024 },
});

app.get('/api/health', async (_req, res) => {
  const [ffmpegOk, hasOpencode] = await Promise.all([checkFfmpeg(), checkOpencode()]);
  res.json({
    ok: true,
    hasGeminiKey: hasGeminiApiKey(),
    hasOpencode,
    hasLocalTts: Boolean(resolveKokoroModels()),
    ffmpegOk,
  });
});

app.get('/api/settings', async (_req, res) => {
  const hasOpencode = await checkOpencode();
  res.json({
    ...getKeyInfo(),
    ...getStudioSettings(),
    hasOpencode,
    hasLocalTts: Boolean(resolveKokoroModels()),
  });
});

app.put('/api/settings', async (req, res) => {
  try {
    const { apiKey, clearApiKey, storyboardModel, ttsModel, ttsFallback } = req.body ?? {};
    if (clearApiKey) {
      clearGeminiApiKey();
    } else if (typeof apiKey === 'string' && apiKey.trim()) {
      saveGeminiApiKey(apiKey);
    }
    const modelSettings = saveStudioSettings({ storyboardModel, ttsModel, ttsFallback });
    const hasOpencode = await checkOpencode();
    res.json({
      ...getKeyInfo(),
      ...modelSettings,
      hasOpencode,
      hasLocalTts: Boolean(resolveKokoroModels()),
    });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

app.post('/api/settings/test', async (req, res) => {
  try {
    const candidateKey =
      typeof req.body?.apiKey === 'string' && req.body.apiKey.trim()
        ? req.body.apiKey.trim()
        : process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '';
    if (!candidateKey) {
      res.status(400).json({ ok: false, error: 'No Gemini API key provided or saved.' });
      return;
    }

    const { storyboardModel } = getStudioSettings();
    const requestedModel =
      typeof req.body?.storyboardModel === 'string' && req.body.storyboardModel
        ? req.body.storyboardModel
        : storyboardModel;
    const model = requestedModel.startsWith('gemini-') ? requestedModel : 'gemini-4-hydrogen';

    const startMs = Date.now();
    const ai = new GoogleGenAI({ apiKey: candidateKey });
    await ai.interactions.create({
      model,
      input: 'Reply with OK',
    });
    const latencyMs = Date.now() - startMs;
    res.json({ ok: true, model, latencyMs });
  } catch (err) {
    res.status(400).json({ ok: false, error: (err as Error).message });
  }
});

app.get('/api/projects', (_req, res) => {
  res.json({ projects: listProjects() });
});

app.post('/api/projects', (req, res) => {
  try {
    const rawName = String(req.body?.name || 'New SaaS Promo').trim();
    const baseId = sanitizeId(rawName);
    let candidateId = baseId;
    let counter = 2;
    while (getProject(candidateId)) {
      candidateId = `${baseId}-${counter++}`;
    }
    const project = saveProject(createBlankProject(candidateId, rawName));
    res.status(201).json({ project });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

app.get('/api/projects/:id', (req, res) => {
  try {
    const project = getProject(req.params.id);
    if (!project) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }
    res.json({ project });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

app.put('/api/projects/:id', (req, res) => {
  try {
    const existing = getProject(req.params.id);
    if (!existing) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }
    const incoming = req.body as ProjectConfig;
    const saved = saveProject({
      ...incoming,
      id: existing.id,
    });
    res.json({ project: saved });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

app.delete('/api/projects/:id', (req, res) => {
  try {
    const ok = deleteProject(req.params.id);
    if (!ok) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

app.post('/api/projects/:id/assets', upload.single('file'), async (req, res) => {
  try {
    const project = getProject(req.params.id);
    if (!project) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }
    if (!req.file) {
      res.status(400).json({ error: 'No file uploaded' });
      return;
    }

    const kind = (String(req.body?.kind || 'mobile') as AssetKind) || 'mobile';
    const sceneId = req.body?.sceneId ? String(req.body.sceneId) : undefined;
    const mediaDir = getProjectMediaDir(project.id);
    const stamp = Date.now();

    if (kind === 'bgm') {
      const customRaw = path.join(mediaDir, 'bgm-custom' + path.extname(req.file.filename));
      fs.renameSync(req.file.path, customRaw);
      const outBgm = path.join(mediaDir, 'bgm.mp3');
      const totalSec = getTotalDurationFrames(project.scenes) / (project.context.fps || 30) + 3;
      await masterBgm(customRaw, totalSec, outBgm);

      const bgmUrl = `/media/${project.id}/bgm.mp3?v=${stamp}`;
      const asset: ProjectAsset = {
        id: `asset-${stamp}`,
        name: req.file.originalname,
        kind: 'bgm',
        url: bgmUrl,
        mimeType: 'audio/mpeg',
        createdAt: new Date().toISOString(),
      };
      project.assets = [...project.assets.filter((a) => a.kind !== 'bgm'), asset];
      project.audio.bgmUrl = bgmUrl;
      project.audio.bgmName = req.file.originalname;
      const saved = saveProject(project);
      res.json({ project: saved, asset });
      return;
    }

    if (kind === 'voice' && sceneId) {
      const safeSceneId = sanitizeId(sceneId);
      const outMp3 = path.join(mediaDir, `${safeSceneId}.mp3`);
      const durSec = await masterVoice(req.file.path, outMp3);
      if (fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }

      const fps = project.context.fps || 30;
      const idx = project.scenes.findIndex((s) => s.id === sceneId);
      if (idx !== -1) {
        const isLast = idx === project.scenes.length - 1;
        project.scenes[idx] = {
          ...project.scenes[idx],
          audioUrl: `/media/${project.id}/${safeSceneId}.mp3?v=${stamp}`,
          audioDurationSec: Number(durSec.toFixed(3)),
          durationFrames: Math.max(isLast ? 180 : 120, Math.ceil((durSec + (isLast ? 1.4 : 0.35)) * fps)),
        };
      }
      const saved = saveProject(project);
      res.json({ project: saved });
      return;
    }

    const asset: ProjectAsset = {
      id: `asset-${stamp}-${Math.random().toString(36).slice(2, 6)}`,
      name: req.file.originalname,
      kind,
      url: `/media/${project.id}/${req.file.filename}`,
      mimeType: req.file.mimetype,
      createdAt: new Date().toISOString(),
    };
    project.assets.push(asset);
    if (kind === 'logo') {
      project.context.logoAssetId = asset.id;
    } else if (sceneId) {
      const sIdx = project.scenes.findIndex((s) => s.id === sceneId);
      if (sIdx !== -1) {
        project.scenes[sIdx].screenshotAssetId = asset.id;
      }
    }

    const saved = saveProject(project);
    res.json({ project: saved, asset });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

app.delete('/api/projects/:id/assets/:assetId', (req, res) => {
  try {
    const project = getProject(req.params.id);
    if (!project) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }
    const target = project.assets.find((a) => a.id === req.params.assetId);
    if (target) {
      const fileName = path.basename(target.url.split('?')[0]);
      const filePath = path.join(getProjectMediaDir(project.id), fileName);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
      project.assets = project.assets.filter((a) => a.id !== req.params.assetId);
      if (project.context.logoAssetId === target.id) {
        project.context.logoAssetId = undefined;
      }
      project.scenes = project.scenes.map((s) =>
        s.screenshotAssetId === target.id ? { ...s, screenshotAssetId: undefined } : s,
      );
    }
    const saved = saveProject(project);
    res.json({ project: saved });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

app.post('/api/projects/:id/ai/storyboard', async (req, res) => {
  try {
    const project = getProject(req.params.id);
    if (!project) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }
    const incomingContext = req.body?.context;
    if (incomingContext) {
      project.context = { ...project.context, ...incomingContext };
    }
    const result = await generateStoryboard(project);
    project.scenes = result.scenes;
    const saved = saveProject(project);
    res.json({ project: saved, notice: result.notice });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

app.post('/api/projects/:id/audio/scene/:sceneId', async (req, res) => {
  try {
    const project = getProject(req.params.id);
    if (!project) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }
    const idx = project.scenes.findIndex((s) => s.id === req.params.sceneId);
    if (idx === -1) {
      res.status(404).json({ error: 'Scene not found' });
      return;
    }

    if (req.body?.ttsText !== undefined) {
      project.scenes[idx].ttsText = String(req.body.ttsText);
    }
    if (req.body?.voiceStyle !== undefined) {
      project.scenes[idx].voiceStyle = String(req.body.voiceStyle);
    }

    const engine = (req.body?.engine as VoiceEngine) || project.audio.engine || 'gemini';
    const voice = String(req.body?.voice || project.audio.voice || 'Puck');
    const safeSceneId = sanitizeId(project.scenes[idx].id);
    const outMp3 = path.join(getProjectMediaDir(project.id), `${safeSceneId}.mp3`);

    const result = await synthesizeSceneVoiceWithFallback(
      project.scenes[idx],
      {
        engine,
        voice,
        language: project.context.language,
      },
      outMp3,
    );
    const fps = project.context.fps || 30;
    const isLast = idx === project.scenes.length - 1;
    project.scenes[idx] = {
      ...project.scenes[idx],
      audioUrl: `/media/${project.id}/${safeSceneId}.mp3?v=${Date.now()}`,
      audioHash: result.hash,
      audioDurationSec: Number(result.durationSec.toFixed(3)),
      durationFrames: Math.max(
        isLast ? 180 : 120,
        Math.ceil((result.durationSec + (isLast ? 1.4 : 0.35)) * fps),
      ),
    };

    const saved = saveProject(project);
    res.json({ project: saved, notice: result.notice });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

app.post('/api/projects/:id/audio/generate-all', async (req, res) => {
  try {
    const project = getProject(req.params.id);
    if (!project) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }

    const engine = (req.body?.engine as VoiceEngine) || project.audio.engine || 'gemini';
    const voice = String(req.body?.voice || project.audio.voice || 'Puck');
    const force = Boolean(req.body?.force);
    const fps = project.context.fps || 30;
    const mediaDir = getProjectMediaDir(project.id);

    const pendingIndices: number[] = [];
    for (let i = 0; i < project.scenes.length; i++) {
      const scene = project.scenes[i];
      const safeSceneId = sanitizeId(scene.id);
      const mp3Path = path.join(mediaDir, `${safeSceneId}.mp3`);
      const expectedHash = computeSceneAudioHash(scene, engine, voice);
      const isCached =
        !force &&
        Boolean(scene.audioUrl) &&
        fs.existsSync(mp3Path) &&
        scene.audioHash === expectedHash;
      if (!isCached) {
        pendingIndices.push(i);
      }
    }

    if (pendingIndices.length === 0) {
      res.json({
        project,
        notice: 'All scene voices are already up to date (0 API calls used).',
      });
      return;
    }

    let notice: string | undefined;
    const stamp = Date.now();

    if (pendingIndices.length === 1) {
      const idx = pendingIndices[0];
      const scene = project.scenes[idx];
      const safeSceneId = sanitizeId(scene.id);
      const outMp3 = path.join(mediaDir, `${safeSceneId}.mp3`);
      const result = await synthesizeSceneVoiceWithFallback(
        scene,
        {
          engine,
          voice,
          language: project.context.language,
        },
        outMp3,
      );
      const isLast = idx === project.scenes.length - 1;
      project.scenes[idx] = {
        ...scene,
        audioUrl: `/media/${project.id}/${safeSceneId}.mp3?v=${stamp}`,
        audioHash: result.hash,
        audioDurationSec: Number(result.durationSec.toFixed(3)),
        durationFrames: Math.max(
          isLast ? 180 : 120,
          Math.ceil((result.durationSec + (isLast ? 1.4 : 0.35)) * fps),
        ),
      };
      notice = result.notice;
    } else {
      const targetScenes = pendingIndices.map((i) => project.scenes[i]);
      const batchResult = await synthesizeBatchVoices(
        targetScenes,
        {
          engine,
          voice,
          language: project.context.language,
        },
        mediaDir,
      );
      for (const item of batchResult.items) {
        const idx = project.scenes.findIndex((s) => s.id === item.sceneId);
        if (idx === -1) continue;
        const safeSceneId = sanitizeId(project.scenes[idx].id);
        const isLast = idx === project.scenes.length - 1;
        project.scenes[idx] = {
          ...project.scenes[idx],
          audioUrl: `/media/${project.id}/${safeSceneId}.mp3?v=${stamp}`,
          audioHash: item.hash,
          audioDurationSec: Number(item.durationSec.toFixed(3)),
          durationFrames: Math.max(
            isLast ? 180 : 120,
            Math.ceil((item.durationSec + (isLast ? 1.4 : 0.35)) * fps),
          ),
        };
      }
      notice = batchResult.notice;
    }

    const saved = saveProject(project);
    res.json({ project: saved, notice });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

app.post('/api/projects/:id/audio/master-bgm', async (req, res) => {
  try {
    const project = getProject(req.params.id);
    if (!project) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }
    const mediaDir = getProjectMediaDir(project.id);
    const customFiles = fs
      .readdirSync(mediaDir)
      .filter((f) => f.startsWith('bgm-custom'));
    if (customFiles.length === 0) {
      res.status(400).json({ error: 'No custom BGM source file uploaded yet.' });
      return;
    }
    const srcPath = path.join(mediaDir, customFiles[0]);
    const outBgm = path.join(mediaDir, 'bgm.mp3');
    const totalSec = getTotalDurationFrames(project.scenes) / (project.context.fps || 30) + 3;
    await masterBgm(srcPath, totalSec, outBgm);
    project.audio.bgmUrl = `/media/${project.id}/bgm.mp3?v=${Date.now()}`;
    const saved = saveProject(project);
    res.json({ project: saved });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

app.post('/api/projects/:id/render', (req, res) => {
  try {
    const project = getProject(req.params.id);
    if (!project) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }
    const job = startRenderJob(project, PORT);
    res.status(202).json({ job });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

app.get('/api/render/:jobId', (req, res) => {
  const job = getRenderJob(req.params.jobId);
  if (!job) {
    res.status(404).json({ error: 'Render job not found' });
    return;
  }
  res.json({ job });
});

const distDir = path.join(STUDIO_ROOT, 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (
      req.path.startsWith('/api/') ||
      req.path.startsWith('/media/') ||
      req.path.startsWith('/renders/')
    ) {
      next();
      return;
    }
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, '127.0.0.1', () => {
  const mode = fs.existsSync(distDir) ? 'standalone' : 'api-dev';
  console.log(
    `[promo-video-studio] Studio (${mode}) running at http://127.0.0.1:${PORT} (Gemini key: ${hasGeminiApiKey() ? 'configured' : 'missing'})`,
  );
});
