@echo off
chcp 65001 >nul
cd /d "%~dp0cloner_ia"
echo.
echo  CLONER - Subir SIN Git (Railway)
echo  ================================
echo.
echo  1. Se abrira el navegador para iniciar sesion en Railway.
echo  2. Luego sube el proyecto desde esta carpeta.
echo.
where railway >nul 2>&1
if %errorlevel% neq 0 (
  echo Instalando Railway CLI...
  call npm install -g @railway/cli
)
echo.
echo  Iniciando sesion...
call railway login
echo.
echo  Creando proyecto (elige un nombre cuando pregunte)...
call railway init
echo.
echo  Subiendo archivos (puede tardar varios minutos)...
call railway up
echo.
echo  Cuando termine, en https://railway.app:
echo  - Tu proyecto - Settings - Generate Domain
echo  - Variables: pega FACEPP_API_KEY, FACEPP_API_SECRET, GROQ_API_KEY del .env
echo  - Abre: https://TU-DOMINIO.railway.app/app
echo.
pause
