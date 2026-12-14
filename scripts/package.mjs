import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STUDIO_ROOT = path.resolve(__dirname, '..');

const zipName = 'promo-video-studio-dist.zip';
const tarName = 'promo-video-studio-dist.tar.gz';
const zipOut = path.join(STUDIO_ROOT, zipName);
const tarOut = path.join(STUDIO_ROOT, tarName);

const tmpZip = path.join(os.tmpdir(), `${zipName}.${process.pid}.tmp`);
const tmpTar = path.join(os.tmpdir(), `${tarName}.${process.pid}.tmp`);

const pyScript = `
import os
import stat
import sys
import tarfile
import time
import zipfile

root = os.path.abspath(sys.argv[1])
zip_path = sys.argv[2]
tar_path = sys.argv[3]

EXCLUDE_DIRS = {
    'node_modules',
    'dist',
    'dist-server',
    'dist-remotion',
    'projects',
    'models',
    '.git',
}
EXCLUDE_FILES = {'.env', 'studio-settings.json', '.DS_Store'}
EXCLUDE_EXTS = ('.tar.gz', '.zip', '.log', '.tmp')

def should_skip_file(name):
    if name in EXCLUDE_FILES:
        return True
    return any(name.endswith(ext) for ext in EXCLUDE_EXTS)

def is_executable(full_path, rel_path):
    if rel_path.endswith(('.sh', '.command')):
        return True
    try:
        return bool(os.stat(full_path).st_mode & stat.S_IXUSR)
    except OSError:
        return False

files = []
for dirpath, dirnames, filenames in os.walk(root):
    dirnames[:] = sorted(d for d in dirnames if d not in EXCLUDE_DIRS)
    for fname in sorted(filenames):
        if should_skip_file(fname):
            continue
        full_path = os.path.join(dirpath, fname)
        rel_path = os.path.relpath(full_path, root).replace(os.sep, '/')
        files.append((full_path, rel_path))

now = time.localtime()
with zipfile.ZipFile(zip_path, 'w', compression=zipfile.ZIP_DEFLATED) as zf, \\
     tarfile.open(tar_path, 'w:gz') as tf:
    for full_path, rel_path in files:
        arcname = f'promo-video-studio/{rel_path}'
        mode = 0o755 if is_executable(full_path, rel_path) else 0o644

        zi = zipfile.ZipInfo(arcname, date_time=now[:6])
        zi.compress_type = zipfile.ZIP_DEFLATED
        zi.create_system = 3  # Unix permissions preserved for macOS/Linux
        zi.external_attr = ((stat.S_IFREG | mode) & 0xFFFF) << 16
        with open(full_path, 'rb') as fh:
            zf.writestr(zi, fh.read())

        ti = tf.gettarinfo(full_path, arcname=arcname)
        ti.mode = mode
        with open(full_path, 'rb') as fh:
            tf.addfile(ti, fh)
`;

console.log(`[package] Creating ${zipName} and ${tarName}...`);
try {
  execFileSync('python3', ['-c', pyScript, STUDIO_ROOT, tmpZip, tmpTar], {
    cwd: STUDIO_ROOT,
    stdio: 'inherit',
  });

  if (fs.existsSync(zipOut)) fs.rmSync(zipOut);
  if (fs.existsSync(tarOut)) fs.rmSync(tarOut);
  fs.copyFileSync(tmpZip, zipOut);
  fs.copyFileSync(tmpTar, tarOut);
} finally {
  fs.rmSync(tmpZip, { force: true });
  fs.rmSync(tmpTar, { force: true });
}

const zipMb = (fs.statSync(zipOut).size / (1024 * 1024)).toFixed(2);
const tarMb = (fs.statSync(tarOut).size / (1024 * 1024)).toFixed(2);
console.log(`[package] Created ${zipOut} (${zipMb} MB)`);
console.log(`[package] Created ${tarOut} (${tarMb} MB)`);
