# 🛡️ Plataforma GRO

**Gerenciamento de Riscos Ocupacionais com Inteligência Artificial**

Sistema completo para geração automática de documentos de SST (Segurança e Saúde no Trabalho) utilizando IA Claude da Anthropic.

---

## 📋 Funcionalidades

### ✅ Já Funcionando
- 🏛️ **Cadastro de Empresas** (públicas e privadas)
- 🏢 **Subunidades** (setores sem CNPJ próprio)
- ⚠️ **Gestão de Riscos** (físico, químico, biológico, ergonômico, acidente, psicossocial)
- 👷 **Cadastro de Funcionários** com vinculação a setores
- 📊 **Dashboard** com estatísticas em tempo real
- 💾 **Banco de dados JSON** (arquivo local, fácil backup)

### 🤖 Com IA Anthropic (após configurar chave)
- 📄 **LTCAT** - Laudo Técnico das Condições Ambientais do Trabalho
- 📋 **PGR** - Programa de Gerenciamento de Riscos
- 🏥 **PCMSO** - Programa de Controle Médico de Saúde Ocupacional
- ⚠️ **Laudos NR-15** (Insalubridade) e **NR-16** (Periculosidade)
- 👤 **PPP** - Perfil Profissiográfico Previdenciário
- 📑 **ASO, NR-9, NR-17, PCMAT** e outros programas

---

## 🚀 Como Usar

### 1. Deploy Rápido

**Opção A - Glitch.com (Recomendado)**
[![Remix on Glitch](https://cdn.glitch.com/2703baf2-b643-4da7-ab91-7ee2a2d00b5b%2Fremix-button.svg)](https://glitch.com/edit/#!/import/github/cesaria2310/plataforma-gro)

**Opção B - Replit.com**
[![Run on Replit](https://replit.com/badge/github/cesaria2310/plataforma-gro)](https://replit.com/new/github/cesaria2310/plataforma-gro)

**Opção C - Render.com**
[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy)

### 2. Rodar Localmente

```bash
# Clone o repositório
git clone https://github.com/cesaria2310/plataforma-gro.git
cd plataforma-gro

# Instalar dependências (nenhuma! Node.js puro)
# Apenas certifique-se de ter Node.js 18+ instalado

# Rodar o servidor
node server.js

# Acessar no navegador
http://localhost:8080
```

### 3. Credenciais Padrão

```
Email: admin@gro.local
Senha: Admin@GRO2025
```

⚠️ **Troque a senha após primeiro acesso!**

---

## 🔑 Configurar IA (Opcional)

Para gerar documentos com IA:

1. Crie conta em: https://console.anthropic.com
2. Obtenha sua **API Key** em Settings → API Keys
3. Na plataforma, vá em **Configurações** (menu lateral)
4. Cole sua chave API
5. Clique em **Salvar**
6. ✅ Pronto! Agora pode gerar LTCAT, Programas e PPP

**Custo estimado por documento:**
- LTCAT: ~$0.05 - $0.15 USD
- Programa GRO: ~$0.08 - $0.20 USD  
- PPP: ~$0.05 - $0.12 USD

---

## 📁 Estrutura do Projeto

```
plataforma-gro/
├── server.js          # Servidor Node.js (backend + API)
├── package.json       # Metadados do projeto
├── public/            # Frontend (HTML/CSS/JS)
│   ├── css/
│   │   └── app.css    # Estilos da interface
│   └── js/
│       ├── api.js     # Cliente da API
│       ├── app.js     # Roteador SPA
│       └── pages.js   # Renderização das páginas
├── data/              # Banco JSON (criado automaticamente)
│   ├── users.json
│   ├── companies.json
│   ├── risks.json
│   ├── employees.json
│   ├── ltcats.json
│   ├── programs.json
│   ├── ppps.json
│   └── token_log.json
└── README.md          # Este arquivo
```

---

## 🛠️ Stack Técnica

- **Backend:** Node.js 18+ (módulos nativos, zero dependências)
- **Frontend:** HTML5 + CSS3 + JavaScript Vanilla
- **Banco:** JSON (arquivos locais)
- **IA:** Anthropic Claude Sonnet 4 via API REST
- **Deploy:** Compatível com Glitch, Replit, Render, Railway, Vercel

**Por que zero dependências?**
- ✅ Segurança máxima (sem vulnerabilidades de terceiros)
- ✅ Deploy instantâneo
- ✅ Fácil manutenção
- ✅ Performance otimizada

---

## 📖 Base Legal dos Documentos Gerados

Todos os documentos são gerados conforme legislação brasileira vigente:

- **LTCAT:** Lei 8.213/1991 (Art. 57, 58, 68) + IN INSS 128/2022
- **PGR:** NR-1 (Portaria MTE 672/2021 e 1.419/2024)
- **PCMSO:** NR-7 (Portaria MTE 3.214/1978)
- **NR-15:** Portaria MTE 3.214/1978 + CLT Art. 189-192
- **NR-16:** Portaria MTE 3.214/1978 + CLT Art. 193
- **PPP:** IN INSS 128/2022 (Anexo XV) + Lei 8.213/1991
- **ASO:** NR-7 item 7.4 + Portaria MTE 1.031/2024
- **NR-9:** Portaria MTE 723/2022
- **NR-17:** Portaria MTE 1.419/2024
- **PCMAT:** NR-18 (Portaria MTE 3.214/1978)

**A IA é instruída a NUNCA inventar normas ou citar legislação inexistente.**

---

## 🔐 Segurança

- ✅ Sessões com cookies HttpOnly
- ✅ Senhas hasheadas com SHA-256
- ✅ Validação de entrada em todas as APIs
- ✅ CORS configurado
- ✅ Proteção contra XSS e SQL Injection (não usa SQL)
- ✅ Rate limiting na API Claude (evita gastos excessivos)

---

## 💡 Roadmap

### Versão Atual (v1.0)
- [x] Cadastros completos
- [x] Gestão de riscos
- [x] Geração de LTCAT
- [x] Geração de todos os programas GRO
- [x] Geração de PPP
- [x] Monitor de tokens/custos
- [x] Interface responsiva

### Próximas Versões
- [ ] Exportação para PDF
- [ ] Exportação para DOCX
- [ ] Upload de arquivos (anexos)
- [ ] Assinatura digital
- [ ] Multi-tenancy (várias empresas)
- [ ] Banco de dados SQL (PostgreSQL/MySQL)
- [ ] Autenticação OAuth2
- [ ] Notificações por email
- [ ] Agenda de exames ocupacionais
- [ ] Integração com eSocial

---

## 🤝 Contribuindo

Contribuições são bem-vindas! Por favor:

1. Faça um Fork do projeto
2. Crie uma branch para sua feature (`git checkout -b feature/MinhaFeature`)
3. Commit suas mudanças (`git commit -m 'Adiciona MinhaFeature'`)
4. Push para a branch (`git push origin feature/MinhaFeature`)
5. Abra um Pull Request

---

## 📄 Licença

MIT License - veja [LICENSE](LICENSE) para detalhes.

---

## 👤 Autor

**cesaria2310**

- GitHub: [@cesaria2310](https://github.com/cesaria2310)

---

## 🙏 Agradecimentos

- **Anthropic** - pela API Claude
- **Ministério do Trabalho** - pelas Normas Regulamentadoras
- **INSS** - pela IN 128/2022
- Comunidade de Segurança do Trabalho no Brasil

---

## 📞 Suporte

Encontrou um bug ou tem uma sugestão? 
- Abra uma [Issue](https://github.com/cesaria2310/plataforma-gro/issues)
- Entre em contato via GitHub

---

**⚠️ AVISO LEGAL**

Esta plataforma é uma ferramenta de apoio técnico. Os documentos gerados devem ser **revisados e assinados por profissional habilitado** (Engenheiro de Segurança do Trabalho, Médico do Trabalho) antes de uso oficial. A responsabilidade técnica pelos documentos é sempre do profissional que os assina.
