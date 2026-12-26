@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>nul
if errorlevel 1 (
  echo Node.js 22 or 24 and Edge or Chrome are required.
  pause
  exit /b 1
)
if "%~1"=="" (
  node.exe "%~dp0retest.mjs" 1 detail
) else (
  node.exe "%~dp0retest.mjs" 1 detail "%~f1"
)
if errorlevel 1 (
  echo Incomplete. Do not use this run as a performance result.
  pause
  exit /b 1
)
pause
