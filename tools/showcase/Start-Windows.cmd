@echo off
cd /d "%~dp0"
set PYTHONUTF8=1
where py.exe >nul 2>nul
if %errorlevel%==0 (
  py -3 Start.py
) else (
  python Start.py
)
if errorlevel 1 pause
