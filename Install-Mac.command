#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

set +e
./install.sh
STATUS=$?
set -e

echo ""
if [ "$STATUS" -eq 0 ]; then
  echo "Done! You can now double-click Start-Mac.command to launch Promo Video Studio."
else
  echo "Setup finished with exit code $STATUS. Check the messages above."
fi
read -r -p "Press Enter to close..."
exit "$STATUS"
