#!/bin/bash
# ============================================================
# SCRIPT DE DEPLOY AUTOMÁTICO - Plataforma GRO
# Roda no Windows (Git Bash), Mac ou Linux
# ============================================================

set -e  # Para no primeiro erro

GITHUB_TOKEN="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"
GITHUB_USER="cesaria2310"
REPO_NAME="plataforma-gro"

echo ""
echo "╔══════════════════════════════════════════════════╗"
echo "║   🛡️  PLATAFORMA GRO - DEPLOY AUTOMÁTICO         ║"
echo "╚══════════════════════════════════════════════════╝"
echo ""

# ── Verificar dependências ──────────────────────────────
echo "🔍 Verificando dependências..."

if ! command -v git &> /dev/null; then
    echo "❌ Git não encontrado. Instale em: https://git-scm.com"
    exit 1
fi

if ! command -v curl &> /dev/null; then
    echo "❌ curl não encontrado. Instale curl primeiro."
    exit 1
fi

echo "✅ Git instalado: $(git --version)"
echo "✅ curl instalado"
echo ""

# ── Verificar token do GitHub ───────────────────────────
echo "🔑 Testando token do GitHub..."

USER_INFO=$(curl -s -H "Authorization: token $GITHUB_TOKEN" https://api.github.com/user)

if echo "$USER_INFO" | grep -q "login"; then
    GITHUB_USER=$(echo "$USER_INFO" | grep -o '"login":"[^"]*"' | cut -d'"' -f4)
    echo "✅ Autenticado como: $GITHUB_USER"
else
    echo "❌ Token do GitHub inválido ou expirado"
    echo "   Gere um novo em: https://github.com/settings/tokens/new"
    exit 1
fi
echo ""

# ── Verificar se repositório já existe ──────────────────
echo "📦 Verificando se repositório '$REPO_NAME' já existe..."

REPO_CHECK=$(curl -s -H "Authorization: token $GITHUB_TOKEN" \
    "https://api.github.com/repos/$GITHUB_USER/$REPO_NAME")

if echo "$REPO_CHECK" | grep -q '"id"'; then
    echo "⚠️  Repositório já existe!"
    read -p "   Deseja substituir? (s/N): " CONFIRM
    if [[ ! "$CONFIRM" =~ ^[Ss]$ ]]; then
        echo "   Operação cancelada."
        exit 0
    fi
    echo "   Continuando..."
else
    echo "✅ Repositório não existe, será criado"
fi
echo ""

# ── Criar repositório ───────────────────────────────────
echo "🚀 Criando repositório no GitHub..."

CREATE_RESPONSE=$(curl -s -X POST \
    -H "Authorization: token $GITHUB_TOKEN" \
    -H "Content-Type: application/json" \
    https://api.github.com/user/repos \
    -d "{
        \"name\": \"$REPO_NAME\",
        \"description\": \"Plataforma GRO - Gerenciamento de Riscos Ocupacionais com IA\",
        \"private\": false,
        \"auto_init\": false
    }")

if echo "$CREATE_RESPONSE" | grep -q '"id"'; then
    echo "✅ Repositório criado com sucesso!"
    REPO_URL=$(echo "$CREATE_RESPONSE" | grep -o '"html_url":"[^"]*"' | cut -d'"' -f4)
    echo "   URL: $REPO_URL"
elif echo "$CREATE_RESPONSE" | grep -q "name already exists"; then
    echo "ℹ️  Repositório já existia, continuando..."
    REPO_URL="https://github.com/$GITHUB_USER/$REPO_NAME"
else
    echo "❌ Erro ao criar repositório:"
    echo "$CREATE_RESPONSE" | grep -o '"message":"[^"]*"' | cut -d'"' -f4
    exit 1
fi
echo ""

# ── Preparar arquivos locais ────────────────────────────
echo "📁 Preparando arquivos locais..."

# Verificar se pasta gro-github existe
if [ ! -d "gro-github" ]; then
    echo "❌ Pasta 'gro-github' não encontrada!"
    echo "   Certifique-se de estar na pasta onde extraiu o ZIP."
    exit 1
fi

cd gro-github
echo "✅ Pasta encontrada: $(pwd)"
echo ""

# ── Inicializar Git ─────────────────────────────────────
echo "🔧 Inicializando Git..."

# Limpar git anterior se existir
rm -rf .git

git init
git config user.name "$GITHUB_USER"
git config user.email "$GITHUB_USER@users.noreply.github.com"

echo "✅ Git inicializado"
echo ""

# ── Adicionar arquivos ──────────────────────────────────
echo "📝 Adicionando arquivos ao commit..."

git add .
git status --short

echo ""

# ── Commit ──────────────────────────────────────────────
echo "💾 Fazendo commit inicial..."

git commit -m "🚀 Commit inicial - Plataforma GRO v1.0

- Sistema completo de gestão de riscos ocupacionais
- Backend Node.js puro (zero dependências)
- Frontend HTML5 + CSS3 + JavaScript Vanilla
- Integração com Claude AI (Anthropic)
- Geração automática de LTCAT, PGR, PCMSO, PPP, etc
- Baseado em legislação brasileira (NR-1, NR-7, NR-15, IN 128/2022)
- Deploy compatível com Glitch, Replit, Render
"

echo "✅ Commit realizado"
echo ""

# ── Push para GitHub ────────────────────────────────────
echo "⬆️  Enviando código para GitHub..."

git branch -M main
git remote add origin "https://$GITHUB_TOKEN@github.com/$GITHUB_USER/$REPO_NAME.git"

if git push -u origin main --force; then
    echo ""
    echo "✅ Código enviado com sucesso!"
else
    echo ""
    echo "❌ Erro ao enviar código. Verifique sua conexão."
    exit 1
fi

echo ""
echo "╔══════════════════════════════════════════════════╗"
echo "║              ✅ DEPLOY CONCLUÍDO!                 ║"
echo "╚══════════════════════════════════════════════════╝"
echo ""
echo "📦 Repositório GitHub:"
echo "   $REPO_URL"
echo ""
echo "🚀 PRÓXIMOS PASSOS:"
echo ""
echo "1. Deploy no Glitch (Recomendado):"
echo "   → Acesse: https://glitch.com"
echo "   → New Project → Import from GitHub"
echo "   → Cole: https://github.com/$GITHUB_USER/$REPO_NAME"
echo ""
echo "2. Deploy no Replit:"
echo "   → Acesse: https://replit.com"
echo "   → Create → Import from GitHub"
echo "   → Cole: https://github.com/$GITHUB_USER/$REPO_NAME"
echo ""
echo "3. Deploy no Render:"
echo "   → Acesse: https://render.com"
echo "   → New + → Web Service"
echo "   → Connect GitHub: $REPO_NAME"
echo "   → Start command: node server.js"
echo ""
echo "📧 Credenciais padrão:"
echo "   Email: admin@gro.local"
echo "   Senha: Admin@GRO2025"
echo ""
echo "🔑 Para ativar IA (gerar documentos):"
echo "   1. Obtenha API key em: https://console.anthropic.com"
echo "   2. Na plataforma: Configurações → Cole a chave"
echo ""
echo "═══════════════════════════════════════════════════"
echo "Pronto! 🎉"
echo ""
