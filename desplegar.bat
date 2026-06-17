@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo.
echo  CLONER - Desplegar TODO en linea (Render)
echo  ==========================================
echo.
echo  1. Sube el proyecto a GitHub (solo la primera vez):
echo     - Crea un repo en https://github.com/new
echo     - En esta carpeta ejecuta:
echo         git init
echo         git add .
echo         git commit -m "CLONER"
echo         git branch -M main
echo         git remote add origin TU_REPO_URL
echo         git push -u origin main
echo.
echo  2. Abre Render y conecta el repo:
echo     https://dashboard.render.com/blueprints
echo     - New Blueprint Instance
echo     - Elige tu repo (render.yaml ya esta configurado)
echo.
echo  3. En Render, anade las variables de entorno (Environment):
echo     Copia los valores de cloner_ia\.env
echo     - FACEPP_API_KEY
echo     - FACEPP_API_SECRET
echo     - GROQ_API_KEY
echo     - JWT_SECRET (Render ya genera una)
echo.
echo  4. Deploy. Cuando termine, abre:
echo     https://TU-SERVICIO.onrender.com/app
echo.
echo  (Netlify solo sirve la web sin API; usa Render para TODO.)
echo.
start https://dashboard.render.com/blueprints
start https://github.com/new
pause
