@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"

REM ===========================================================================
REM  Sistema BB - atualizacao completa
REM
REM   atualizar.cmd            importa provas de entrada/, recalcula e abre
REM   atualizar.cmd anki       faz tambem o sync do Anki (precisa do Anki aberto)
REM   atualizar.cmd build      so recalcula, nao abre o navegador
REM ===========================================================================

REM --- localiza o Node (instalado via fnm, normalmente fora do PATH) ---------
where node >nul 2>&1
if %errorlevel%==0 goto :temnode

set "FNMDIR=%APPDATA%\fnm\node-versions"
if exist "%FNMDIR%" (
  for /f "delims=" %%v in ('dir /b /ad /o-n "%FNMDIR%" 2^>nul') do (
    if exist "%FNMDIR%\%%v\installation\node.exe" (
      set "PATH=%FNMDIR%\%%v\installation;!PATH!"
      goto :temnode
    )
  )
)

echo.
echo   Node.js nao encontrado.
echo   Procurei no PATH e em %FNMDIR%
echo.
exit /b 1

:temnode
for /f "tokens=*" %%v in ('node -v') do set NODEV=%%v
echo.
echo   Node %NODEV%

REM --- sync do Anki (opcional) ----------------------------------------------
if /i "%~1"=="anki" (
  echo   Sincronizando Anki...
  call node scripts\anki-sync.mjs
)

REM --- importa provas novas de entrada/ --------------------------------------
dir /b entrada\*.txt 2>nul | findstr /v "^_" >nul
if %errorlevel%==0 (
  echo   Importando provas de entrada/ ...
  call node scripts\importar-prova.mjs
)

REM --- recalcula -------------------------------------------------------------
call node scripts\build.mjs
if errorlevel 1 (
  echo.
  echo   Build falhou. Corrija os dados e rode de novo.
  echo.
  exit /b 1
)

if /i "%~1"=="build" goto :fim
start "" "%~dp0dashboard\index.html"

:fim
endlocal
