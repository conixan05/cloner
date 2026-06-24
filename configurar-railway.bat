@echo off
chcp 65001 >nul
cd /d "%~dp0cloner_ia"
echo.
echo  CLONER - Configurar variables en Railway (automatico)
echo  ======================================================
echo.

where railway >nul 2>&1
if %errorlevel% neq 0 (
  echo Instalando Railway CLI...
  call npm install -g @railway/cli
)

if not exist ".env" (
  echo No se encontro cloner_ia\.env
  pause
  exit /b 1
)

echo Subiendo variables desde .env ...
echo.

powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0cloner_ia\scripts\railway-env.ps1"

echo.
echo Listo. Railway reiniciara el servicio solo.
echo Abre: https://cloner.up.railway.app/app
echo.
pause
