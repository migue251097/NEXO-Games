@echo off
setlocal
cd /d "%~dp0"
if not exist "out\main\index.js" goto fail
if not exist "out\renderer\index.html" goto fail
set "ELECTRON_RENDERER_URL="
set "ELECTRON_RUN_AS_NODE="
call yarn start --skipBuild
if errorlevel 1 goto fail
exit /b 0
:fail
echo No se pudo abrir NEXO. Ejecuta PREPARAR-INICIO-RAPIDO.bat si falta la compilacion.
pause
exit /b 1
