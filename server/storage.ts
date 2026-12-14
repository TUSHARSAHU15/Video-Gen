import fs from 'node:fs';
import path from 'node:path';
import type { ProjectConfig, ProjectSummary, SceneItem } from '../src/types/project';
import { PROJECTS_DIR, STUDIO_ROOT } from './env';

export function sanitizeId(id: string): string {
  const clean = id.toLowerCase().replace(/[^a-z0-9_-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
  if (!clean) {
    throw new Error('Invalid project or asset ID');
  }
  return clean;
}

export function getProjectDir(projectId: string): string {
  return path.join(PROJECTS_DIR, sanitizeId(projectId));
}

export function getProjectMediaDir(projectId: string): string {
  return path.join(getProjectDir(projectId), 'media');
}

export function getProjectRendersDir(projectId: string): string {
  return path.join(getProjectDir(projectId), 'renders');
}

export function getProjectJsonPath(projectId: string): string {
  return path.join(getProjectDir(projectId), 'project.json');
}

function copyIfExists(src: string, dest: string): boolean {
  if (!fs.existsSync(src)) return false;
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
  return true;
}

function seedStarterAudio(projectId: string): {
  bgmUrl?: string;
  bgmName?: string;
  assets: ProjectConfig['assets'];
  sfxUrls: ProjectConfig['sfxUrls'];
} {
  const mediaDir = getProjectMediaDir(projectId);
  fs.mkdirSync(mediaDir, { recursive: true });
  const assetsDir = path.join(STUDIO_ROOT, 'assets');

  const bgmCopied = copyIfExists(
    path.join(assetsDir, 'bgm', 'wholesome.mp3'),
    path.join(mediaDir, 'bgm.mp3')
  );

  const sfxUrls: ProjectConfig['sfxUrls'] = {};
  for (const cue of ['clock', 'reveal', 'chime', 'cta'] as const) {
    if (copyIfExists(path.join(assetsDir, 'sfx', `${cue}.mp3`), path.join(mediaDir, 'sfx', `${cue}.mp3`))) {
      sfxUrls[cue] = `/media/${projectId}/sfx/${cue}.mp3`;
    }
  }

  return {
    bgmUrl: bgmCopied ? `/media/${projectId}/bgm.mp3` : undefined,
    bgmName: bgmCopied ? 'Wholesome (Light Acoustic)' : undefined,
    assets: bgmCopied
      ? [
          {
            id: 'asset-bgm-wholesome',
            name: 'Wholesome.mp3',
            kind: 'bgm',
            url: `/media/${projectId}/bgm.mp3`,
            mimeType: 'audio/mpeg',
            createdAt: new Date().toISOString(),
          },
        ]
      : [],
    sfxUrls,
  };
}

export function createBlankProject(id: string, name: string): ProjectConfig {
  const safeId = sanitizeId(id);
  const starter = seedStarterAudio(safeId);
  return {
    id: safeId,
    name: name.trim() || 'Untitled App Promo',
    updatedAt: new Date().toISOString(),
    context: {
      prompt: '',
      brandName: name.trim() || 'MySaaS',
      tagline: 'Work Smarter. Ship Faster.',
      targetAudience: 'Founders, Teams & Creators',
      language: 'English',
      handleOrWebsite: 'mysaas.app',
      dmKeyword: 'DEMO',
      primaryColor: '#4F46E5',
      accentColor: '#F59E0B',
      aspectRatio: '9:16',
      fps: 30,
    },
    audio: {
      engine: 'gemini',
      voice: 'Puck',
      bgmUrl: starter.bgmUrl,
      bgmName: starter.bgmName,
      voVolume: 1.0,
      bgmVolume: 0.13,
      bgmSwellVolume: 0.23,
      sfxVolume: 0.18,
      autoDucking: true,
    },
    subtitles: {
      enabled: true,
      style: 'pill',
      fontSize: 34,
      bottomOffset: 210,
      textColor: '#FFFFFF',
      highlightColor: '#FBBF24',
    },
    assets: starter.assets,
    sfxUrls: starter.sfxUrls,
    scenes: [
      {
        id: 'scene-01',
        template: 'hook',
        variant: 'warm',
        badge: 'THE PROBLEM',
        headline: 'Still juggling 5 disconnected tools?',
        subheadline: 'Save 10+ hours every week',
        bullets: ['Manual spreadsheets', 'Lost updates'],
        metrics: [],
        ttsText: 'Still wasting hours every week juggling disconnected tools?',
        captionText: 'Still wasting hours every week juggling disconnected tools?',
        voiceStyle: 'Relatable, engaging creator hook with energetic opening pace',
        sfxCue: 'clock',
        audioDurationSec: 4.2,
        durationFrames: 138,
      },
      {
        id: 'scene-02',
        template: 'hero',
        variant: 'dark',
        badge: 'MEET YOUR SOLUTION',
        headline: name.trim() || 'MySaaS',
        subheadline: 'Everything your team needs in one clean workspace.',
        bullets: ['Fast Setup', 'Real-Time Sync', 'Built for Scale'],
        metrics: [],
        ttsText: `Meet ${name.trim() || 'MySaaS'} — your all-in-one workspace built for speed.`,
        captionText: `Meet ${name.trim() || 'MySaaS'} — your all-in-one workspace built for speed.`,
        voiceStyle: 'Upbeat, smiling, energetic product reveal',
        sfxCue: 'reveal',
        audioDurationSec: 4.5,
        durationFrames: 147,
      },
      {
        id: 'scene-03',
        template: 'phone',
        variant: 'light',
        badge: 'MOBILE EXPERIENCE',
        headline: 'Control everything on the go',
        subheadline: 'Instant alerts & clean mobile UX',
        bullets: ['Live status updates', 'One-tap actions', 'Push notifications'],
        metrics: [],
        ttsText: 'Track everything from your phone with instant real-time notifications.',
        captionText: 'Track everything from your phone with instant real-time notifications.',
        voiceStyle: 'Warm, confident, friendly narrator',
        sfxCue: 'chime',
        audioDurationSec: 4.3,
        durationFrames: 141,
      },
      {
        id: 'scene-04',
        template: 'laptop',
        variant: 'light',
        badge: 'WEB DASHBOARD',
        headline: 'Your entire operation in one view',
        subheadline: 'Analytics, automation & team control',
        bullets: ['Unified dashboard', 'Automated reports', 'Role permissions'],
        metrics: [
          { label: 'Active Users', value: '2,400+' },
          { label: 'Time Saved', value: '12 hrs/wk' },
          { label: 'Uptime', value: '99.9%' },
        ],
        ttsText: 'And from the web dashboard, monitor analytics, automations, and your whole team in one place.',
        captionText: 'Monitor analytics, automations, and your whole team in one dashboard.',
        voiceStyle: 'Confident, polished SaaS narrator',
        sfxCue: 'chime',
        audioDurationSec: 5.0,
        durationFrames: 162,
      },
      {
        id: 'scene-05',
        template: 'cta',
        variant: 'dark',
        badge: 'GET STARTED',
        headline: 'Try it today',
        subheadline: 'Launch your smarter workflow in minutes.',
        bullets: [],
        metrics: [],
        ttsText: 'Ready to upgrade your workflow? Message us today for a live demo!',
        captionText: 'Ready to upgrade your workflow? Message us today for a live demo!',
        voiceStyle: 'Warm, inviting call to action',
        sfxCue: 'cta',
        audioDurationSec: 4.6,
        durationFrames: 180,
      },
    ],
  };
}

export function seedDemoProjectIfNeeded(): void {
  fs.mkdirSync(PROJECTS_DIR, { recursive: true });
  const existing = fs.readdirSync(PROJECTS_DIR, { withFileTypes: true }).filter((d) => d.isDirectory());
  if (existing.length > 0) return;

  const id = 'smartschool-demo';
  const mediaDir = getProjectMediaDir(id);
  const rendersDir = getProjectRendersDir(id);
  fs.mkdirSync(mediaDir, { recursive: true });
  fs.mkdirSync(rendersDir, { recursive: true });

  const starter = seedStarterAudio(id);

  const demoScenesData: Array<{
    id: string;
    template: SceneItem['template'];
    variant: SceneItem['variant'];
    badge: string;
    headline: string;
    subheadline: string;
    bullets: string[];
    metrics: SceneItem['metrics'];
    ttsText: string;
    captionText: string;
    voiceStyle: string;
    sfxCue: SceneItem['sfxCue'];
    audioDurationSec: number;
    durationFrames: number;
  }> = [
    {
      id: 'scene-01',
      template: 'hook',
      variant: 'warm',
      badge: '8:00 AM SCHOOL RUSH',
      headline: 'हर सुबह वही टेंशन?',
      subheadline: '8:00 AM Rush',
      bullets: ['बस कहाँ पहुंची?', 'बच्चा स्कूल पहुंचा या नहीं?'],
      metrics: [],
      ttsText: 'सुबह के 8 बजे… <short pause> और फिर वही टेंशन! बस कहाँ पहुंची? बच्चा स्कूल पहुंचा या नहीं?',
      captionText: "सुबह के 8 बजे… और फिर वही टेंशन! 'बस कहाँ पहुंची?' 'बच्चा स्कूल पहुंचा या नहीं?'",
      voiceStyle: 'Conversational Indian Hindi male creator speaking directly to camera for an Instagram Reel; relatable, slightly urgent opening hook, warm and natural',
      sfxCue: 'clock',
      audioDurationSec: 5.616,
      durationFrames: 179,
    },
    {
      id: 'scene-02',
      template: 'problems',
      variant: 'warm',
      badge: 'THE REAL PROBLEM',
      headline: 'बिखरा हुआ स्कूल मैनेजमेंट',
      subheadline: 'Daily Chaos',
      bullets: ['Parents परेशान — बस व अटेंडेंस अपडेट नहीं', 'Teachers रजिस्टर्स के बोझ में उलझे', 'Fee, Homework और Reports अलग-अलग जगह'],
      metrics: [],
      ttsText: 'Parents परेशान, Teachers रजिस्टर्स में उलझे, और पूरा स्कूल मैनेजमेंट… अलग-अलग जगह बिखरा हुआ!',
      captionText: 'Parents परेशान, Teachers रजिस्टर में उलझे, और पूरा स्कूल मैनेजमेंट बिखरा हुआ!',
      voiceStyle: 'Empathetic, relatable conversational Indian Hindi narrator; brisk rhythm building light frustration before the reveal',
      sfxCue: 'none',
      audioDurationSec: 6.48,
      durationFrames: 205,
    },
    {
      id: 'scene-03',
      template: 'hero',
      variant: 'dark',
      badge: 'ALL-IN-ONE SOLUTION',
      headline: 'SmartSchool',
      subheadline: 'Complete School Management System — 3 Apps + 1 Admin Panel',
      bullets: ['Parents App', 'Students App', 'Teachers App', 'Admin Panel'],
      metrics: [],
      ttsText: 'लेकिन अब ये सारी टेंशन खत्म! <short pause> मिलिए SmartSchool से — आपका ऑल-इन-वन स्कूल मैनेजमेंट सिस्टम!',
      captionText: 'अब ये सारी टेंशन खत्म! मिलिए SmartSchool से — पूरा स्कूल, बस एक सिस्टम में!',
      voiceStyle: 'Upbeat, smiling, energetic Indian Hindi promo narrator; bright enthusiastic lift on the product reveal',
      sfxCue: 'reveal',
      audioDurationSec: 6.456,
      durationFrames: 205,
    },
    {
      id: 'scene-04',
      template: 'phone',
      variant: 'light',
      badge: 'PARENTS APP',
      headline: 'लाइव बस ट्रैकिंग और अलर्ट्स',
      subheadline: 'Peace of mind for every parent',
      bullets: ['Live School Bus GPS', 'Instant Arrival Alert', 'Fee & Attendance Status'],
      metrics: [],
      ttsText: 'Parents App पर मिले स्कूल बस की लाइव लोकेशन, और बच्चे के स्कूल पहुंचते ही — तुरंत नोटिफिकेशन!',
      captionText: 'Parents App पर बस की लाइव लोकेशन, और बच्चे के स्कूल पहुंचते ही तुरंत अलर्ट!',
      voiceStyle: 'Warm, reassuring, upbeat Indian Hindi narrator; friendly smile in the voice',
      sfxCue: 'chime',
      audioDurationSec: 6.192,
      durationFrames: 197,
    },
    {
      id: 'scene-05',
      template: 'phone',
      variant: 'light',
      badge: 'STUDENTS APP',
      headline: 'सब कुछ बस एक टैप पर',
      subheadline: 'Homework, Timetable & Results',
      bullets: ['Daily Homework Feed', 'Exam Results & Scorecards', 'Digital Timetable'],
      metrics: [],
      ttsText: 'Students App में रोज़ का होमवर्क, टाइमटेबल और एग्जाम रिजल्ट — सब कुछ बस एक टैप पर!',
      captionText: 'Students App में होमवर्क, टाइमटेबल और रिजल्ट — सब कुछ बस एक टैप पर!',
      voiceStyle: 'Lively, crisp, youthful Indian Hindi narrator; enthusiastic and snappy',
      sfxCue: 'chime',
      audioDurationSec: 4.92,
      durationFrames: 159,
    },
    {
      id: 'scene-06',
      template: 'metrics',
      variant: 'light',
      badge: 'TEACHERS APP',
      headline: '10 सेकंड में पूरी क्लास की अटेंडेंस',
      subheadline: 'Zero Paper Registers',
      bullets: ['1-Tap Attendance', 'Auto Cloud Save', 'Instant Parent Sync'],
      metrics: [
        { label: 'Attendance Speed', value: '10 Sec' },
        { label: 'Auto Saved', value: '100%' },
      ],
      ttsText: 'Teachers App से पूरी क्लास की अटेंडेंस सिर्फ़ 10 सेकंड में, और हर स्टूडेंट का रिकॉर्ड अपने आप सेव!',
      captionText: 'Teachers App से पूरी क्लास की अटेंडेंस सिर्फ़ 10 सेकंड में — और सारा डेटा ऑटो-सेव!',
      voiceStyle: 'Confident, punchy Indian Hindi promo narrator; highlighting speed and ease',
      sfxCue: 'chime',
      audioDurationSec: 6.24,
      durationFrames: 198,
    },
    {
      id: 'scene-07',
      template: 'laptop',
      variant: 'light',
      badge: 'ADMIN PANEL',
      headline: 'पूरा स्कूल एक ही डैशबोर्ड से कंट्रोल',
      subheadline: 'For Principals & School Owners',
      bullets: ['Bus Fleet', 'Staff & Teachers', 'Fees & Results'],
      metrics: [
        { label: 'Students', value: '1,250+' },
        { label: 'Attendance', value: '97.2%' },
        { label: 'Live Buses', value: '18' },
      ],
      ttsText: 'और Admin Panel से प्रिंसिपल और ओनर — बस, टीचर्स, फीस और रिजल्ट, पूरा स्कूल एक ही डैशबोर्ड से कंट्रोल करें!',
      captionText: 'और Admin Panel से बस, टीचर्स, फीस और रिजल्ट — पूरा स्कूल एक ही डैशबोर्ड से कंट्रोल!',
      voiceStyle: 'Confident, polished Indian Hindi narrator; authoritative yet warm',
      sfxCue: 'chime',
      audioDurationSec: 7.704,
      durationFrames: 242,
    },
    {
      id: 'scene-08',
      template: 'cta',
      variant: 'dark',
      badge: 'UPGRADE YOUR SCHOOL',
      headline: 'SmartSchool',
      subheadline: 'Smart School Management. Smarter Education!',
      bullets: [],
      metrics: [],
      ttsText: 'तीन डेडिकेटेड ऐप्स और एक पावरफुल एडमिन पैनल! <short pause> अपने स्कूल को स्मार्ट और डिजिटल बनाने के लिए, आज ही हमें DM करें!',
      captionText: '3 Dedicated Apps + 1 Powerful Admin Panel — आज ही DM करें और स्कूल को बनाएं Smart!',
      voiceStyle: 'Warm, exciting, clear Indian Hindi call-to-action; smiling, inviting, memorable ending',
      sfxCue: 'cta',
      audioDurationSec: 8.088,
      durationFrames: 285,
    },
  ];

  const scenes: SceneItem[] = demoScenesData.map((s) => ({
    ...s,
  }));

  const demo: ProjectConfig = {
    id,
    name: 'SmartSchool Promo (Demo)',
    updatedAt: new Date().toISOString(),
    context: {
      prompt: 'Create a 55-second energetic Hinglish Reels promo for SmartSchool, an all-in-one School Management System with Parents, Students, Teachers apps and an Admin Panel.',
      brandName: 'SmartSchool',
      tagline: 'Smart School Management. Smarter Education!',
      targetAudience: 'School Principals, Owners & EdTech Decision Makers in India',
      language: 'Hinglish',
      handleOrWebsite: '@yourhandle',
      dmKeyword: 'SCHOOL',
      primaryColor: '#4F46E5',
      accentColor: '#F59E0B',
      aspectRatio: '9:16',
      fps: 30,
    },
    audio: {
      engine: 'gemini',
      voice: 'Puck',
      bgmUrl: starter.bgmUrl,
      bgmName: starter.bgmName,
      voVolume: 1.0,
      bgmVolume: 0.13,
      bgmSwellVolume: 0.23,
      sfxVolume: 0.18,
      autoDucking: true,
    },
    subtitles: {
      enabled: true,
      style: 'pill',
      fontSize: 34,
      bottomOffset: 210,
      textColor: '#FFFFFF',
      highlightColor: '#FBBF24',
    },
    assets: starter.assets,
    scenes,
    sfxUrls: starter.sfxUrls,
  };

  saveProject(demo);
}

export function listProjects(): ProjectSummary[] {
  fs.mkdirSync(PROJECTS_DIR, { recursive: true });
  const dirs = fs.readdirSync(PROJECTS_DIR, { withFileTypes: true }).filter((d) => d.isDirectory());
  const summaries: ProjectSummary[] = [];
  for (const dir of dirs) {
    const jsonPath = path.join(PROJECTS_DIR, dir.name, 'project.json');
    if (!fs.existsSync(jsonPath)) continue;
    try {
      const proj = JSON.parse(fs.readFileSync(jsonPath, 'utf-8')) as ProjectConfig;
      summaries.push({
        id: proj.id,
        name: proj.name,
        updatedAt: proj.updatedAt,
        aspectRatio: proj.context.aspectRatio,
        sceneCount: proj.scenes.length,
        brandName: proj.context.brandName,
      });
    } catch {
      // skip corrupt project json
    }
  }
  return summaries.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function getProject(projectId: string): ProjectConfig | null {
  const jsonPath = getProjectJsonPath(projectId);
  if (!fs.existsSync(jsonPath)) return null;
  return JSON.parse(fs.readFileSync(jsonPath, 'utf-8')) as ProjectConfig;
}

export function saveProject(project: ProjectConfig): ProjectConfig {
  const dir = getProjectDir(project.id);
  fs.mkdirSync(dir, { recursive: true });
  fs.mkdirSync(getProjectMediaDir(project.id), { recursive: true });
  fs.mkdirSync(getProjectRendersDir(project.id), { recursive: true });
  const updated: ProjectConfig = {
    ...project,
    updatedAt: new Date().toISOString(),
  };
  fs.writeFileSync(getProjectJsonPath(project.id), JSON.stringify(updated, null, 2), 'utf-8');
  return updated;
}

export function deleteProject(projectId: string): boolean {
  const dir = getProjectDir(projectId);
  if (!fs.existsSync(dir)) return false;
  fs.rmSync(dir, { recursive: true, force: true });
  return true;
}
