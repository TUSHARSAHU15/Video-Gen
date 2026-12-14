# Promo Video Studio

Self-contained App & SaaS Promo Video Studio built with React, Express, Remotion, OpenCode AI storyboard generation, Gemini 1-request Batch TTS, and offline Kokoro ONNX / Edge TTS.

## Prerequisites

- **Node.js 18+** (includes `npm`) — https://nodejs.org/
- **ffmpeg** and **ffprobe** on `PATH`:
  - **Windows:** `winget install Gyan.FFmpeg` (restart terminal afterward)
  - **macOS:** `brew install ffmpeg`
  - **Ubuntu/Debian:** `sudo apt-get install -y ffmpeg`
- Optional: Free **Gemini API key** from [Google AI Studio](https://aistudio.google.com/apikey) (can be pasted in **Settings** inside the app or in `.env`)
- Optional: [OpenCode CLI](https://opencode.ai/) for free DeepSeek storyboard generation

---

## One-Step Install & Start

### Windows (`.zip`)

1. Extract `promo-video-studio-dist.zip` and open the `promo-video-studio` folder.
2. Double-click **`install.bat`** (or run `install.bat` in Command Prompt / PowerShell).
3. Once finished, double-click **`start.bat`** — it launches the server and opens `http://127.0.0.1:3001`.

### macOS (`.zip` or `.tar.gz`)

1. Unzip `promo-video-studio-dist.zip` (Finder creates the `promo-video-studio` folder).
2. Double-click **`Install-Mac.command`** (if Gatekeeper prompts on first run, right-click -> **Open**; or run `./install.sh` in Terminal).
3. Double-click **`Start-Mac.command`** (or run `./start.sh` in Terminal) — it opens `http://127.0.0.1:3001`.

### Linux

```bash
tar -xzf promo-video-studio-dist.tar.gz
cd promo-video-studio
./install.sh
./start.sh
```

Then open `http://127.0.0.1:3001` in your browser.

---

## What the Installer Sets Up

1. Installs npm dependencies (`npm ci` / `npm install`).
2. Creates `.env` from `.env.example` if absent.
3. Downloads local **Kokoro ONNX int8** TTS models (~116 MB) into `models/`.
4. Installs `uv` (if missing) and warms Python packages (`kokoro-onnx`, `soundfile`, `edge-tts`).
5. Installs the Remotion Chromium Headless Shell (`ensureBrowser`).
6. Compiles `dist/` (Vite React UI), `dist-server/index.mjs` (Express server), and `dist-remotion/` (pre-bundled video renderer).

---

## Development Mode

```bash
npm run dev
```

Runs the Express API server (`127.0.0.1:3001`) and Vite dev server (`127.0.0.1:5173`) concurrently.

## Shareable Archives (Windows, macOS & Linux)

Create clean shareable archives excluding `.env`, `node_modules/`, `projects/`, `models/`, and build outputs:

```bash
npm run package
```

Outputs:
- `promo-video-studio-dist.zip` (recommended for Windows & macOS)
- `promo-video-studio-dist.tar.gz` (for Linux / CLI)
