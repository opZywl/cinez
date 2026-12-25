@echo off
setlocal
if not exist "%~dp0ferramentas\abrir.mjs" goto incompleto
where node >nul 2>nul
if errorlevel 1 goto semnode
node -e "const [a,b]=process.versions.node.split('.').map(Number);process.exit(a>22||a===22&&b>11||a===20&&b>18?0:1)"
if errorlevel 1 goto nodeantigo
goto fora_do_lote 2>nul || node "%~dp0ferramentas\abrir.mjs" %*

:incompleto
set "MOTIVO=Faltam arquivos do projeto ao lado do abrir.cmd."
set "DICA=Se ele veio em um .zip, extraia tudo antes e abra de novo."
goto falha

:semnode
set "MOTIVO=Falta o Node.js neste computador."
set "DICA=Baixe o instalador LTS em https://nodejs.org, instale e abra o abrir.cmd de novo."
goto falha

:nodeantigo
for /f "delims=" %%v in ('node -v') do set "MOTIVO=O Cinez pede o Node.js 22.12 ou mais novo, e aqui tem o %%v."
set "DICA=Atualize em https://nodejs.org e abra o abrir.cmd de novo."

:falha
for /f %%e in ('echo prompt $E^| cmd /d /q') do set "ESC=%%e"
echo.
echo   %ESC%[91mERRO%ESC%[0m  %MOTIVO%
echo         %DICA%
echo.
pause
exit /b 1
