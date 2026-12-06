@echo off
setlocal
cd /d "%~dp0"
if not exist "node_modules\vite\package.json" (
  call npm ci
  if errorlevel 1 goto failed
)
if not exist "dist\index.html" (
  call npm run build
  if errorlevel 1 goto failed
)
call npm start
exit /b %errorlevel%
:failed
pause
exit /b 1
