@echo off
setlocal
cd /d "%~dp0"
if not exist "package.json" goto fail
if not exist ".env" goto fail
if not exist "node_modules\electron\dist\electron.exe" goto fail
if not exist "hydra-native\hydra-native.node" goto fail
where yarn >nul 2>&1 || goto fail
echo Compilando NEXO una vez, sin reinstalar dependencias...
call yarn electron-vite build
if errorlevel 1 goto fail
if not exist "out\main\index.js" goto fail
if not exist "out\renderer\index.html" goto fail
echo.
echo Compilacion lista. Ejecuta ABRIR-NEXO.bat para probar.
pause
exit /b 0
:fail
echo No se pudo preparar NEXO. Copia el error de arriba.
pause
exit /b 1
