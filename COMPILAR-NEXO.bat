@echo off
setlocal
cd /d "%~dp0"
if not exist .env (echo Configura .env segun LEEME-NEXO.md. & goto fail)
findstr /r /c:"^MAIN_VITE_API_URL=https://." .env >nul || (echo Completa MAIN_VITE_API_URL en .env. & goto fail)
call yarn install --frozen-lockfile
if errorlevel 1 goto fail
call yarn typecheck
if errorlevel 1 goto fail
call yarn build:win --publish never
if errorlevel 1 goto fail
echo Revisa la carpeta dist.
pause
exit /b 0
:fail
echo La compilacion no termino. Revisa el error anterior.
pause
exit /b 1
