@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>nul
if errorlevel 1 (
  echo WindStars R8-57.1 requires Node.js 22 or 24 and Edge or Chrome.
  echo Please read START-HERE.txt before launching.
  pause
  exit /b 1
)
node.exe "%~dp0play.mjs" --high
if errorlevel 1 pause
