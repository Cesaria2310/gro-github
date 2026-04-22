@echo off
chcp 65001 >nul
title Plataforma GRO - Deploy Automático

echo.
echo ╔══════════════════════════════════════════════════╗
echo ║   🛡️  PLATAFORMA GRO - DEPLOY AUTOMÁTICO         ║
echo ╚══════════════════════════════════════════════════╝
echo.

REM Verificar Node.js
where node >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js não encontrado!
    echo.
    echo 📥 SOLUÇÃO:
    echo    1. Acesse: https://nodejs.org
    echo    2. Baixe a versão LTS
    echo    3. Instale
    echo    4. Execute este arquivo novamente
    echo.
    pause
    exit /b 1
)

echo ✅ Node.js encontrado
node --version
echo.

REM Verificar Git
where git >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Git não encontrado!
    echo.
    echo 📥 SOLUÇÃO:
    echo    1. Acesse: https://git-scm.com
    echo    2. Baixe e instale
    echo    3. Execute este arquivo novamente
    echo.
    pause
    exit /b 1
)

echo ✅ Git encontrado
git --version
echo.

echo 🚀 Iniciando deploy...
echo.

REM Executar o script Node.js
node auto-deploy.js

if %errorlevel% equ 0 (
    echo.
    echo ════════════════════════════════════════════════════
    echo ✅ DEPLOY CONCLUÍDO COM SUCESSO!
    echo ════════════════════════════════════════════════════
    echo.
) else (
    echo.
    echo ❌ Erro durante o deploy
    echo.
)

pause
