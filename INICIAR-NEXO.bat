@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>&1 || (echo Instala Node.js LTS. & goto fail)
where yarn >nul 2>&1 || (echo Instala Yarn 1.22.22: npm install -g yarn@1.22.22 & goto fail)
where git >nul 2>&1 || (echo Instala Git. & goto fail)
where cargo >nul 2>&1 || (echo Instala Rust desde rustup.rs. & goto fail)
if not exist .env (copy .env.nexo.example .env >nul & echo Configura el archivo .env segun LEEME-NEXO.md antes de continuar. & goto fail)
findstr /r /c:"^MAIN_VITE_API_URL=https://." .env >nul || (echo Completa MAIN_VITE_API_URL en .env. & goto fail)
if not exist node_modules\electron\dist\electron.exe goto install
if not exist hydra-native\hydra-native.node goto install
goto run
:install
call yarn install --frozen-lockfile
if errorlevel 1 goto fail
:run
call yarn dev
if errorlevel 1 goto fail
exit /b 0
:fail
pause
exit /b 1
