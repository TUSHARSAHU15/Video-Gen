#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

export PATH="/opt/homebrew/bin:/usr/local/bin:$HOME/.local/bin:$HOME/.cargo/bin:$HOME/.opencode/bin:$PATH"

echo "==> Checking prerequisites..."
if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  echo "Error: Node.js (>= 18) and npm are required. Install from https://nodejs.org/" >&2
  exit 1
fi

NODE_MAJOR="$(node -p "process.versions.node.split('.')[0]")"
if [ "$NODE_MAJOR" -lt 18 ]; then
  echo "Error: Node.js 18+ required (found $(node -v))." >&2
  exit 1
fi

if ! command -v ffmpeg >/dev/null 2>&1 || ! command -v ffprobe >/dev/null 2>&1; then
  echo "Warning: ffmpeg/ffprobe not found in PATH."
  echo "  Ubuntu/Debian: sudo apt-get install -y ffmpeg"
  echo "  macOS:         brew install ffmpeg"
fi

if ! command -v uv >/dev/null 2>&1; then
  if command -v curl >/dev/null 2>&1; then
    echo "==> Installing uv (for local Kokoro & Edge TTS)..."
    curl -LsSf https://astral.sh/uv/install.sh | sh || echo "Warning: uv auto-install failed; continuing."
    export PATH="$HOME/.local/bin:$PATH"
  else
    echo "Warning: uv not found and curl unavailable. Install uv manually for offline Kokoro/Edge TTS."
  fi
fi

echo "==> Installing Node dependencies..."
if [ -f package-lock.json ]; then
  npm ci
else
  npm install
fi

echo "==> Running studio setup (models, TTS environment, Remotion browser)..."
npm run setup

echo "==> Building web UI, server bundle, and Remotion bundle..."
npm run build

echo ""
echo "Installation complete!"
echo "Start Promo Video Studio with:"
echo "  ./start.sh"
echo "or:"
echo "  npm start"
