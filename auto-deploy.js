#!/usr/bin/env node
const https = require('https');
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const TOKEN = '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';
const REPO_NAME = 'plataforma-gro';

console.log('\n╔══════════════════════════════════════════════════╗');
console.log('║   🛡️  PLATAFORMA GRO - DEPLOY AUTOMÁTICO         ║');
console.log('╚══════════════════════════════════════════════════╝\n');

// GitHub API call
function githubAPI(method, path, data) {
  return new Promise((resolve, reject) => {
    const postData = data ? JSON.stringify(data) : '';
    const opts = {
      hostname: 'api.github.com',
      path,
      method,
      headers: {
        'Authorization': `token ${TOKEN}`,
        'User-Agent': 'PlataformaGRO',
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      }
    };
    
    const req = https.request(opts, res => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(body));
        } catch(e) {
          resolve(body);
        }
      });
    });
    
    req.on('error', reject);
    if (postData) req.write(postData);
    req.end();
  });
}

async function main() {
  try {
    // 1. Verificar token
    console.log('🔑 Validando token do GitHub...');
    const user = await githubAPI('GET', '/user');
    if (!user.login) {
      console.error('❌ Token inválido!');
      process.exit(1);
    }
    console.log(`✅ Autenticado como: ${user.login}\n`);
    
    // 2. Criar repositório
    console.log('📦 Criando repositório...');
    const repo = await githubAPI('POST', '/user/repos', {
      name: REPO_NAME,
      description: 'Plataforma GRO - Gerenciamento de Riscos Ocupacionais',
      private: false
    });
    
    if (repo.html_url || repo.message?.includes('already exists')) {
      const url = repo.html_url || `https://github.com/${user.login}/${REPO_NAME}`;
      console.log(`✅ Repositório: ${url}\n`);
      
      // 3. Inicializar Git
      console.log('🔧 Inicializando Git...');
      try { execSync('git --version', {stdio: 'ignore'}); } 
      catch(e) { 
        console.error('❌ Git não instalado! Baixe em: https://git-scm.com');
        process.exit(1);
      }
      
      execSync('git init', {stdio: 'inherit'});
      execSync(`git config user.name "${user.login}"`, {stdio: 'inherit'});
      execSync(`git config user.email "${user.login}@users.noreply.github.com"`, {stdio: 'inherit'});
      
      // 4. Commit
      console.log('\n💾 Fazendo commit...');
      execSync('git add .', {stdio: 'inherit'});
      execSync('git commit -m "🚀 Deploy automático - Plataforma GRO v1.0"', {stdio: 'inherit'});
      
      // 5. Push
      console.log('\n⬆️  Enviando para GitHub...');
      execSync('git branch -M main', {stdio: 'inherit'});
      execSync(`git remote add origin https://${TOKEN}@github.com/${user.login}/${REPO_NAME}.git`, {stdio: 'ignore'});
      execSync('git push -u origin main --force', {stdio: 'inherit'});
      
      console.log('\n╔══════════════════════════════════════════════════╗');
      console.log('║              ✅ DEPLOY CONCLUÍDO!                 ║');
      console.log('╚══════════════════════════════════════════════════╝\n');
      console.log(`📦 GitHub: ${url}\n`);
      console.log('🚀 PRÓXIMO PASSO:\n');
      console.log('   1. Acesse: https://glitch.com');
      console.log('   2. New Project → Import from GitHub');
      console.log(`   3. Cole: ${url}`);
      console.log('   4. Aguarde 30 segundos');
      console.log('   5. Clique em "Show" para ver rodando\n');
      console.log('📧 Login: admin@gro.local / Admin@GRO2025\n');
      
    } else {
      console.error('❌ Erro ao criar repositório:', repo.message);
      process.exit(1);
    }
    
  } catch(e) {
    console.error('❌ Erro:', e.message);
    process.exit(1);
  }
}

main();
