@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>nul
if errorlevel 1 (
  echo Node.js 22+ is required. Install it, reopen this window and try again.
  pause
  exit /b 1
)
node ".\sign-b13-s6b.mjs" wizard
if errorlevel 1 (
  echo No new installable APK was issued. Keep your original app and save.
  pause
  exit /b 1
)
echo Verified update: WindStars-0.4.0-B13-S6B-Official-UPDATE.apk
pause
