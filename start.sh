#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

export PATH="/opt/homebrew/bin:/usr/local/bin:$HOME/.local/bin:$HOME/.cargo/bin:$HOME/.opencode/bin:$PATH"

if [ ! -f dist-server/index.mjs ] || [ ! -f dist/index.html ] || [ ! -f dist-remotion/index.html ]; then
  echo "[start.sh] Production build artifacts missing — running npm run build..."
  npm run build
fi

exec node dist-server/index.mjs
