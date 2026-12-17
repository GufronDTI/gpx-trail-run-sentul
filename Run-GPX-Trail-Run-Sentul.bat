@echo off
setlocal
title GPX Trail Run Sentul
set "PORT=8765"
set "URL=http://localhost:%PORT%/"
set "DIR=%~dp0docs"

if not exist "%DIR%\index.html" (
  echo The docs folder or index.html was not found in: %DIR%
  pause
  exit /b 1
)

where python >nul 2>nul
if errorlevel 1 (
  echo Python was not found. Install it from https://www.python.org/downloads/ and run this file again.
  pause
  exit /b 1
)

rem Start the server only if the port is not already in use
netstat -ano | findstr /r /c:":%PORT% .*LISTENING" >nul
if errorlevel 1 (
  echo Starting local server at %URL%
  start "GPX Trail Run Sentul server (close this window to stop)" /min cmd /c python -m http.server %PORT% --bind 127.0.0.1 --directory "%DIR%"
) else (
  echo Port %PORT% is already active, using the existing server.
)

timeout /t 2 /nobreak >nul
if defined NOBROWSER goto :eof

set "CHROME=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not exist "%CHROME%" set "CHROME=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not exist "%CHROME%" set "CHROME=%LocalAppData%\Google\Chrome\Application\chrome.exe"

if exist "%CHROME%" (
  start "" "%CHROME%" "%URL%"
) else (
  echo Chrome was not found, opening the default browser.
  start "" "%URL%"
)
echo Map opened at %URL%
echo To stop, close the "GPX Trail Run Sentul server" window in the taskbar.
timeout /t 4 >nul
endlocal
