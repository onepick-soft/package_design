@echo off
setlocal
pushd "%~dp0"
where node.exe >nul 2>nul
if errorlevel 1 (
  echo Foldly requires Node.js 22.12 or newer. Install Node.js and try again.
  pause
  popd
  exit /b 1
)
if not exist "node_modules\.bin\vite.cmd" (
  call npm.cmd ci
  if errorlevel 1 goto failed
)
if not exist "dist\index.html" (
  call npm.cmd run build
  if errorlevel 1 goto failed
)
echo Foldly Studio - http://127.0.0.1:5173/
echo Press Ctrl+C to stop the local server.
call npm.cmd start -- --open
if errorlevel 1 goto failed
popd
exit /b 0
:failed
echo If Foldly is already running, open http://127.0.0.1:5173/ in your browser.
pause
popd
exit /b 1
