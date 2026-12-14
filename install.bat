@echo off
setlocal enabledelayedexpansion

cd /d "%~dp0"
set "PATH=%USERPROFILE%\.local\bin;%USERPROFILE%\.cargo\bin;%USERPROFILE%\.opencode\bin;%PATH%"

echo ==^> Checking prerequisites...
where node >nul 2>&1
if errorlevel 1 (
  echo Error: Node.js 18+ is required. Install LTS from https://nodejs.org/
  pause
  exit /b 1
)

where npm >nul 2>&1
if errorlevel 1 (
  echo Error: npm is required. Install Node.js LTS from https://nodejs.org/
  pause
  exit /b 1
)

for /f %%v in ('node -p "process.versions.node.split('.')[0]"') do set NODE_MAJOR=%%v
if !NODE_MAJOR! LSS 18 (
  echo Error: Node.js 18+ required ^(found v!NODE_MAJOR!^). Install LTS from https://nodejs.org/
  pause
  exit /b 1
)

where ffmpeg >nul 2>&1
if errorlevel 1 (
  echo Warning: ffmpeg not found in PATH.
  echo   Install via winget: winget install Gyan.FFmpeg
  echo   After installing, open a new terminal and run install.bat again if needed.
)

where uv >nul 2>&1
if errorlevel 1 (
  echo ==^> Installing uv ^(for local Kokoro ^& Edge TTS^)...
  powershell -ExecutionPolicy ByPass -NoProfile -Command "irm https://astral.sh/uv/install.ps1 | iex"
  if errorlevel 1 (
    echo Warning: uv auto-install failed; continuing. You can still use Gemini TTS.
  )
)

echo ==^> Installing Node dependencies...
if exist package-lock.json (
  call npm ci
) else (
  call npm install
)
if errorlevel 1 (
  echo Error: npm install failed.
  pause
  exit /b 1
)

echo ==^> Running studio setup ^(models, TTS environment, Remotion browser^)...
call npm run setup
if errorlevel 1 (
  echo Error: npm run setup failed.
  pause
  exit /b 1
)

echo ==^> Building web UI, server bundle, and Remotion bundle...
call npm run build
if errorlevel 1 (
  echo Error: npm run build failed.
  pause
  exit /b 1
)

echo.
echo Installation complete!
echo Double-click start.bat ^(or run npm start^) to open Promo Video Studio at http://127.0.0.1:3001
pause
