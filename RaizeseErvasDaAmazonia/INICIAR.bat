@echo off
echo ==========================================
echo   Raizes e Ervas da Amazonia - Servidor
echo ==========================================
echo.
echo Iniciando o servidor Django (Backend)...
echo Acesse: http://localhost:8000
echo.
start "Django Backend" cmd /k "cd /d "%~dp0" && venv\Scripts\python.exe manage.py runserver"
echo.
echo Para o frontend, instale o Node.js e execute:
echo   cd frontend
echo   npm install
echo   npm run dev
echo.
pause
