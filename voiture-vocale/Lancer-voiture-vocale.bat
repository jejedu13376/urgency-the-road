@echo off
cd /d "%~dp0"
set "PAGE=%~dp0Voiture-vocale.html"
if not exist "%PAGE%" (
  echo Fichier introuvable :
  echo %PAGE%
  pause
  exit /b 1
)
powershell -NoProfile -ExecutionPolicy Bypass -Command "Unblock-File -LiteralPath $env:PAGE"
set "URL=%PAGE:\=/%"
start "" "file:///%URL%"
