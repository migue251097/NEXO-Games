@echo off
setlocal
cd /d "%~dp0"
if not exist "out\main\index.js" goto fail
if not exist "out\renderer\index.html" goto fail
if not exist "node_modules\electron\dist\electron.exe" goto fail
if not exist "build\NEXO-Games.ico" goto fail
powershell -NoProfile -Command "$ErrorActionPreference='Stop'; $root=(Get-Location).Path; $desktop=[Environment]::GetFolderPath('DesktopDirectory'); if(-not (Test-Path -LiteralPath $desktop)){throw 'No se encontro el escritorio'}; $w=New-Object -ComObject WScript.Shell; $s=$w.CreateShortcut((Join-Path $desktop 'NEXO Games.lnk')); $s.TargetPath=Join-Path $root 'node_modules\electron\dist\electron.exe'; $s.Arguments='.'; $s.WorkingDirectory=$root; $s.IconLocation=(Join-Path $root 'build\NEXO-Games.ico')+',0'; $s.Description='NEXO Games - inicio rapido'; $s.Save(); Write-Host ('Acceso creado en '+$desktop)"
if errorlevel 1 goto fail
pause
exit /b 0
:fail
echo No se pudo crear el acceso directo. Revisa la compilacion y las rutas.
pause
exit /b 1
