@echo off
setlocal
title K02 - Fiber Standards Assistant
cd /d "%~dp0"

echo ==================================================
echo   K02  Fiber Composition and Standard Assistant
echo ==================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js not found. Please install Node.js 20 or newer.
  echo.
  pause
  exit /b 1
)

set "PM=npm"
where bun >nul 2>nul && set "PM=bun"

netstat -ano | findstr ":3000" | findstr "LISTENING" >nul 2>nul
if not errorlevel 1 (
  echo [INFO] Port 3000 is already in use.
  echo        Opening the browser directly - the server is probably running.
  echo.
  start "" "http://localhost:3000/dashboard/standards"
  ping -n 3 127.0.0.1 >nul
  exit /b 0
)

if not exist "node_modules\next" (
  echo [1/2] Installing dependencies with %PM%, first run may take a few minutes...
  if "%PM%"=="bun" (
    call bun install
  ) else (
    call npm install --no-audit --no-fund
  )
  if errorlevel 1 (
    echo.
    echo [ERROR] Install failed. Check your network or Node.js setup.
    pause
    exit /b 1
  )
  echo.
) else (
  echo [1/2] Dependencies ready.
)

echo [2/2] Starting dev server at http://localhost:3000
echo        Keep this window open. Press Ctrl+C to stop.
echo.

start "opening-browser" /min cmd /c "ping -n 7 127.0.0.1 >nul & start http://localhost:3000/dashboard/standards"

call %PM% run dev

echo.
echo Dev server stopped.
pause
