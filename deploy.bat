@echo off
REM ============================================================
REM SCRIPT DE DEPLOY AUTOMÁTICO - Plataforma GRO (Windows)
REM Execute com Git Bash ou instale Git em https://git-scm.com
REM ============================================================

setlocal enabledelayedexpansion

set GITHUB_TOKEN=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
set REPO_NAME=plataforma-gro

echo.
echo ========================================================
echo    PLATAFORMA GRO - DEPLOY AUTOMATICO (Windows)
echo ========================================================
echo.

REM Verificar se Git está instalado
where git >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERRO] Git nao encontrado!
    echo Por favor, instale Git em: https://git-scm.com
    pause
    exit /b 1
)

echo [OK] Git instalado
echo.

REM Verificar se curl está instalado
where curl >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERRO] curl nao encontrado!
    echo Execute este script no Git Bash que vem com o Git
    pause
    exit /b 1
)

echo [OK] curl instalado
echo.

echo ATENCAO: Este script vai criar o repositorio no GitHub
echo          e fazer upload de todos os arquivos.
echo.
pause

echo.
echo Iniciando deploy...
echo.

REM Executar o script bash (Git Bash deve estar instalado)
"%PROGRAMFILES%\Git\bin\bash.exe" deploy.sh

if %errorlevel% equ 0 (
    echo.
    echo ========================================================
    echo                  DEPLOY CONCLUIDO!
    echo ========================================================
    echo.
) else (
    echo.
    echo [ERRO] Deploy falhou. Verifique os erros acima.
    echo.
)

pause
