@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Hay cai Node.js 22 tro len, hoac xem cach chay bang Python trong README.md.
  pause
  exit /b 1
)
node server.mjs --open-demo
if errorlevel 1 pause

