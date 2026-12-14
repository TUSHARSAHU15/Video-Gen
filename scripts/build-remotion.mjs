import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bundle } from '@remotion/bundler';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STUDIO_ROOT = path.resolve(__dirname, '..');
const entryPoint = path.join(STUDIO_ROOT, 'src', 'remotion', 'index.ts');
const outDir = path.join(STUDIO_ROOT, 'dist-remotion');

fs.rmSync(outDir, { recursive: true, force: true });

let lastLogged = -1;
console.log('[build:remotion] Bundling Remotion composition -> dist-remotion/');
await bundle({
  entryPoint,
  outDir,
  onProgress: (progress) => {
    const pct = Math.floor(progress);
    if (pct === 100 || (pct >= lastLogged + 25 && pct < 100)) {
      lastLogged = pct;
      console.log(`[build:remotion] ${pct}%`);
    }
  },
});
console.log('[build:remotion] Ready at dist-remotion/index.html');
