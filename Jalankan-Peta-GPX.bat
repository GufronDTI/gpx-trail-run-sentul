@echo off
setlocal
title GPX Trail Run Sentul
set "PORT=8765"
set "URL=http://localhost:%PORT%/"
set "DIR=%~dp0docs"

if not exist "%DIR%\index.html" (
  echo Folder docs atau index.html tidak ditemukan di: %DIR%
  pause
  exit /b 1
)

where python >nul 2>nul
if errorlevel 1 (
  echo Python tidak ditemukan. Pasang Python dari https://www.python.org/downloads/ lalu jalankan file ini lagi.
  pause
  exit /b 1
)

rem Jalankan server hanya jika port belum dipakai
netstat -ano | findstr /r /c:":%PORT% .*LISTENING" >nul
if errorlevel 1 (
  echo Menjalankan server lokal di %URL%
  start "Server GPX Trail Run Sentul (tutup jendela ini untuk berhenti)" /min cmd /c python -m http.server %PORT% --bind 127.0.0.1 --directory "%DIR%"
) else (
  echo Port %PORT% sudah aktif, memakai server yang ada.
)

timeout /t 2 /nobreak >nul
if defined NOBROWSER goto :eof

set "CHROME=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not exist "%CHROME%" set "CHROME=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not exist "%CHROME%" set "CHROME=%LocalAppData%\Google\Chrome\Application\chrome.exe"

if exist "%CHROME%" (
  start "" "%CHROME%" "%URL%"
) else (
  echo Chrome tidak ditemukan, membuka browser bawaan.
  start "" "%URL%"
)
echo Peta dibuka di %URL%
echo Untuk berhenti, tutup jendela "Server GPX Trail Run Sentul" di taskbar.
timeout /t 4 >nul
endlocal
