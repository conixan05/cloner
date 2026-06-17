@echo off
echo Deteniendo CLONER (puertos 3001 y 5173)...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr /R /C:":3001 .*LISTENING"') do taskkill /F /PID %%a >nul 2>&1
for /f "tokens=5" %%a in ('netstat -ano ^| findstr /R /C:":5173 .*LISTENING"') do taskkill /F /PID %%a >nul 2>&1
echo Listo. Ahora puedes ejecutar iniciar.bat de nuevo.
pause
