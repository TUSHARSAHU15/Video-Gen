@echo off
setlocal

cd /d "%~dp0"
set "PATH=%USERPROFILE%\.local\bin;%USERPROFILE%\.cargo\bin;%USERPROFILE%\.opencode\bin;%PATH%"

if not exist dist-server\index.mjs (
  echo [start.bat] Production build artifacts missing -- running npm run build...
  call npm run build
  if errorlevel 1 pause & exit /b 1
) else if not exist dist\index.html (
  echo [start.bat] Production build artifacts missing -- running npm run build...
  call npm run build
  if errorlevel 1 pause & exit /b 1
) else if not exist dist-remotion\index.html (
  echo [start.bat] Production build artifacts missing -- running npm run build...
  call npm run build
  if errorlevel 1 pause & exit /b 1
)

echo Starting Promo Video Studio at http://127.0.0.1:3001 ...
start "" /b cmd /c "timeout /t 2 /nobreak >nul & start http://127.0.0.1:3001"
node dist-server\index.mjs
if errorlevel 1 pause
