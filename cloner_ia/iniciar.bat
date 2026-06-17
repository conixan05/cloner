@echo off
cd /d "%~dp0"
where node >nul 2>&1
if %errorlevel% equ 0 (
  set NODE=node
) else (
  set NODE=%LOCALAPPDATA%\Programs\cursor\resources\app\resources\helpers\node.exe
)
if not exist "%NODE%" (
  echo No se encontro Node. Instala Node.js 20+ o abre este proyecto en Cursor.
  pause
  exit /b 1
)

netstat -ano | findstr /R /C:":3001 .*LISTENING" >nul 2>&1
if %errorlevel% equ 0 (
  echo.
  echo  CLONER ya esta corriendo en los puertos 3001 y 5173.
  echo  Abre: http://localhost:5173/app
  echo.
  echo  Si quieres reiniciar, cierra la otra ventana con Ctrl+C
  echo  o ejecuta detener.bat y vuelve a iniciar.
  echo.
  start http://localhost:5173/app
  pause
  exit /b 0
)

echo Iniciando CLONER...
echo.
echo  URL de la app: http://localhost:5173/app
echo  Para detener: Ctrl+C
echo.
start "" cmd /c "timeout /t 3 /nobreak >nul && start http://localhost:5173/app"
"%NODE%" scripts\dev.mjs
pause
