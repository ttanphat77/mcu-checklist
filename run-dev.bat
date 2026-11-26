@echo off
cd /d "%~dp0"
where npm >nul 2>nul || (echo Node.js is not installed. Get it from https://nodejs.org & pause & exit /b 1)
if not exist node_modules (
  echo Installing packages...
  call npm install --no-audit --no-fund || (pause & exit /b 1)
)
start "" http://localhost:3001
call npm run dev
pause
