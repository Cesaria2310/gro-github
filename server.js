#!/usr/bin/env node
// ═══════════════════════════════════════════════════
// PLATAFORMA GRO — Servidor de Testes Local
// Node.js puro (sem dependências externas)
// Banco: arquivos JSON em /data/
// ═══════════════════════════════════════════════════
const http   = require('http');
const fs     = require('fs');
const path   = require('path');
const crypto = require('crypto');
const https  = require('https');
const url    = require('url');

const PORT       = 8080;
const DATA_DIR   = path.join(__dirname, 'data');
const PUBLIC_DIR = path.join(__dirname, 'public');

// ── Banco JSON simples ──────────────────────────────
function dbRead(table) {
  const file = path.join(DATA_DIR, table + '.json');
  if (!fs.existsSync(file)) fs.writeFileSync(file, '[]');
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch(e) { return []; }
}
function dbWrite(table, data) {
  fs.writeFileSync(path.join(DATA_DIR, table + '.json'), JSON.stringify(data, null, 2));
}
function dbInsert(table, obj) {
  const rows = dbRead(table);
  obj.id = obj.id || crypto.randomBytes(4).toString('hex');
  obj.created_at = obj.created_at || new Date().toISOString();
  obj.updated_at = new Date().toISOString();
  rows.push(obj);
  dbWrite(table, rows);
  return obj;
}
function dbUpdate(table, id, patch) {
  const rows = dbRead(table);
  const idx  = rows.findIndex(r => r.id == id);
  if (idx === -1) return null;
  rows[idx] = { ...rows[idx], ...patch, updated_at: new Date().toISOString() };
  dbWrite(table, rows);
  return rows[idx];
}
function dbDelete(table, id) {
  const rows = dbRead(table).filter(r => r.id != id);
  dbWrite(table, rows);
}

// ── Seed inicial ────────────────────────────────────
function seed() {
  if (dbRead('users').length === 0) {
    dbInsert('users', {
      id: 'admin1',
      name: 'Administrador',
      email: 'admin@gro.local',
      password: crypto.createHash('sha256').update('Admin@GRO2025').digest('hex'),
      role: 'admin',
      api_key: '',
      active: true
    });
    console.log('✅ Usuário admin criado: admin@gro.local / Admin@GRO2025');
  }

  if (dbRead('companies').length === 0) {
    const c = dbInsert('companies', {
      id: 'c1',
      parent_id: null,
      type: 'publica',
      name: 'Secretaria Municipal de Saúde de Nova Iguaçu',
      cnpj: '28.636.919/0001-44',
      cnae: '8412-4/00',
      cnae_desc: 'Regulação das atividades de saúde, educação e serviços culturais',
      address: 'Rua Cel. Agostinho Moreira Guimarães, 255 - Centro',
      city: 'Nova Iguaçu', state: 'RJ', cep: '26215-000',
      responsible: 'Eng. Carlos Mendes', crea_crm: 'CREA-RJ 2025101-D',
      grau_risco: 3, nat_juridica: 'Administração Pública Municipal',
      active: true
    });
    dbInsert('companies', {
      id: 's1',
      parent_id: 'c1',
      type: 'publica',
      name: 'Perícia Médica',
      cnpj: '', cnae: '',
      cnae_desc: 'Setor de Perícia Médica — sem CNPJ/CNAE próprio',
      description: 'Realiza avaliações médico-periciais para concessão de benefícios e licenças de servidores.',
      city: 'Nova Iguaçu', state: 'RJ',
      active: true
    });
    dbInsert('risks', {
      company_id: 's1', type: 'biologico',
      agent: 'Vírus, Bactérias, Fungos e Parasitas',
      source: 'Contato direto com pacientes',
      intensity: 'Alto', epi: 'Luvas, máscara PFF2, avental',
      insalubre: true, periculoso: false
    });
    dbInsert('risks', {
      company_id: 's1', type: 'ergonomico',
      agent: 'Postura inadequada e sobrecarga biomecânica',
      source: 'Trabalho sentado por tempo prolongado',
      intensity: 'Médio', epi: '',
      insalubre: false, periculoso: false
    });
    console.log('✅ Empresa demo cadastrada');
  }
}

// ── Helpers HTTP ────────────────────────────────────
function parseBody(req) {
  return new Promise(resolve => {
    let body = '';
    req.on('data', c => body += c);
    req.on('end', () => {
      try {
        if (req.headers['content-type']?.includes('application/json'))
          return resolve(JSON.parse(body));
        // form-urlencoded
        const p = {};
        new URLSearchParams(body).forEach((v,k) => p[k] = v);
        resolve(p);
      } catch { resolve({}); }
    });
  });
}
function json(res, data, code = 200) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8',
                         'Access-Control-Allow-Origin': '*' });
  res.end(JSON.stringify(data));
}
function html(res, content, code = 200) {
  res.writeHead(code, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(content);
}

// ── Sessões em memória ──────────────────────────────
const sessions = {};
function getSession(req) {
  const cookie = req.headers.cookie || '';
  const match  = cookie.match(/gro_sess=([^;]+)/);
  return match ? sessions[match[1]] : null;
}
function createSession(user) {
  const token = crypto.randomBytes(32).toString('hex');
  sessions[token] = { user_id: user.id, user_name: user.name, user_role: user.role, api_key: user.api_key };
  return token;
}
function setCookie(res, token) {
  res.setHeader('Set-Cookie', `gro_sess=${token}; Path=/; HttpOnly; SameSite=Lax`);
}

// ── API Claude ──────────────────────────────────────
function callClaude(apiKey, system, user) {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 4096,
      system,
      messages: [{ role: 'user', content: user }]
    });
    const req = https.request({
      hostname: 'api.anthropic.com',
      path: '/v1/messages',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'Content-Length': Buffer.byteLength(payload)
      }
    }, res => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => {
        try {
          const d = JSON.parse(data);
          if (d.error) return reject(new Error(d.error.message));
          const text = (d.content||[]).map(b => b.text||'').join('\n');
          resolve({ text, input_tokens: d.usage?.input_tokens||0, output_tokens: d.usage?.output_tokens||0 });
        } catch(e) { reject(e); }
      });
    });
    req.on('error', reject);
    req.setTimeout(120000, () => { req.destroy(); reject(new Error('Tempo esgotado')); });
    req.write(payload);
    req.end();
  });
}

// ── Roteador API ────────────────────────────────────
async function handleAPI(req, res, action, body, query, sess) {

  // ── Empresas ──
  if (action === 'list_companies') {
    const companies = dbRead('companies').filter(c => c.active !== false);
    companies.forEach(c => {
      c.risk_count = dbRead('risks').filter(r => r.company_id == c.id).length;
      c.emp_count  = dbRead('employees').filter(e => e.company_id == c.id && e.active !== false).length;
      if (c.parent_id) {
        const p = companies.find(x => x.id == c.parent_id);
        c.parent_name = p?.name;
      }
    });
    return json(res, { data: companies });
  }

  if (action === 'save_company') {
    const d = body;
    if (d.id) { dbUpdate('companies', d.id, d); return json(res, { ok: true, id: d.id, msg: 'Empresa atualizada com sucesso.' }); }
    const c = dbInsert('companies', { ...d, parent_id: d.parent_id||null, active: true });
    return json(res, { ok: true, id: c.id, msg: 'Empresa cadastrada com sucesso.' });
  }

  if (action === 'delete_company') {
    dbUpdate('companies', body.id, { active: false });
    return json(res, { ok: true });
  }

  // ── Riscos ──
  if (action === 'list_risks') {
    const cid = query.company_id;
    return json(res, { data: dbRead('risks').filter(r => r.company_id == cid) });
  }
  if (action === 'save_risk') {
    const d = body;
    if (d.id) { dbUpdate('risks', d.id, d); return json(res, { ok: true, id: d.id }); }
    const r = dbInsert('risks', d);
    return json(res, { ok: true, id: r.id });
  }
  if (action === 'delete_risk') {
    dbDelete('risks', body.id);
    return json(res, { ok: true });
  }

  // ── Funcionários ──
  if (action === 'list_employees') {
    const cid = query.company_id;
    let rows = dbRead('employees').filter(e => e.active !== false);
    if (cid) rows = rows.filter(e => e.company_id == cid);
    const companies = dbRead('companies');
    rows.forEach(e => { e.company_name = companies.find(c => c.id == e.company_id)?.name; });
    return json(res, { data: rows });
  }
  if (action === 'save_employee') {
    const d = body;
    if (d.id) { dbUpdate('employees', d.id, d); return json(res, { ok: true, id: d.id, msg: 'Funcionário atualizado com sucesso.' }); }
    const e = dbInsert('employees', { ...d, active: true });
    return json(res, { ok: true, id: e.id, msg: 'Funcionário cadastrado com sucesso.' });
  }
  if (action === 'delete_employee') {
    dbUpdate('employees', body.id, { active: false });
    return json(res, { ok: true });
  }

  // ── LTCAT ──
  if (action === 'generate_ltcat') {
    const cid = body.company_id;
    const apiKey = sess.api_key;
    if (!apiKey) return json(res, { error: 'Chave de API não configurada. Acesse Configurações.' }, 400);

    const c = dbRead('companies').find(x => x.id == cid);
    if (!c) return json(res, { error: 'Empresa não encontrada' }, 404);
    const risks = dbRead('risks').filter(r => r.company_id == cid);
    const riskText = risks.map(r => `  - [${r.type.toUpperCase()}] ${r.agent} | Fonte: ${r.source} | Intensidade: ${r.intensity}`).join('\n') || '  Nenhum risco específico cadastrado — avaliar conforme CNAE.';

    let parentInfo = '';
    if (c.parent_id) {
      const p = dbRead('companies').find(x => x.id == c.parent_id);
      parentInfo = `\nSUBUNIDADE DE: ${p?.name} (CNPJ: ${p?.cnpj})\nCNPJ PRÓPRIO: ${c.cnpj||'NÃO POSSUI'}\nCNAE PRÓPRIO: ${c.cnae||'NÃO DEFINIDO'}`;
    }

    const system = `Você é Engenheiro de Segurança do Trabalho habilitado pelo CONFEA, especialista em elaboração de LTCAT.
Fundamento legal: Lei 8.213/1991 Art.57, 58 e 68; Decreto 3.048/1999; IN INSS 128/2022; NR-9 (Portaria MTE 723/2022); NR-15 (Portaria MTE 3.214/1978 e att.); CLT.
REGRAS ABSOLUTAS:
1. NUNCA cite artigos, portarias ou normas inexistentes.
2. Use numeração hierárquica (1., 1.1, 1.1.1).
3. Conclua com tabela resumo de riscos e assinatura do responsável técnico.
4. Liste TODAS as referências legais ao final com número, data e ementa.`;

    const prompt = `Elabore LTCAT completo para:
EMPRESA: ${c.name}
CNPJ: ${c.cnpj||'Não informado'} | CNAE: ${c.cnae||'Não definido'} — ${c.cnae_desc||''}
TIPO: ${c.type==='publica'?'Administração Pública':'Empresa Privada'}
NATUREZA JURÍDICA: ${c.nat_juridica||''}
GRAU DE RISCO (NR-4): ${c.grau_risco||'A definir'}
ENDEREÇO: ${c.address||''} — ${c.city||''}/${c.state||''}
RESPONSÁVEL: ${c.responsible||''} | Reg.: ${c.crea_crm||''}
DESCRIÇÃO: ${c.description||'Empresa/sede principal'}
${parentInfo}
RISCOS LEVANTADOS:
${riskText}

Estrutura:
1. IDENTIFICAÇÃO DA EMPRESA
2. OBJETIVO E ABRANGÊNCIA
3. METODOLOGIA E BASE LEGAL
4. DESCRIÇÃO DAS ATIVIDADES E POSTOS DE TRABALHO
5. IDENTIFICAÇÃO E AVALIAÇÃO DOS AGENTES NOCIVOS (5.1 Físicos; 5.2 Químicos; 5.3 Biológicos; 5.4 Ergonômicos; 5.5 Acidentes)
6. MEDIDAS DE CONTROLE
7. CONCLUSÃO TÉCNICA
8. TABELA RESUMO DE RISCOS
9. REFERÊNCIAS LEGAIS
10. ASSINATURA E RESPONSABILIDADE TÉCNICA`;

    try {
      const result = await callClaude(apiKey, system, prompt);
      const ltcat = dbInsert('ltcats', {
        company_id: cid, company_name: c.name,
        title: `LTCAT — ${c.name}`, content: result.text,
        status: 'ativo', generated_by: sess.user_id,
        input_tokens: result.input_tokens, output_tokens: result.output_tokens,
        cost_usd: (result.input_tokens/1e6*3.0 + result.output_tokens/1e6*15.0).toFixed(6)
      });
      dbInsert('token_log', {
        user_id: sess.user_id, action: `LTCAT — ${c.name}`,
        input_tokens: result.input_tokens, output_tokens: result.output_tokens,
        cost_usd: ltcat.cost_usd, model: 'claude-sonnet-4-20250514'
      });
      return json(res, { ok: true, ltcat_id: ltcat.id, content: result.text,
        tokens: { input: result.input_tokens, output: result.output_tokens, cost_usd: ltcat.cost_usd } });
    } catch(e) {
      return json(res, { error: 'Erro ao chamar IA: ' + e.message }, 500);
    }
  }

  // ── Programas ──
  if (action === 'generate_program') {
    const { ltcat_id, type } = body;
    const apiKey = sess.api_key;
    if (!apiKey) return json(res, { error: 'Chave de API não configurada.' }, 400);

    const progs = {
      pgr:   { label:'PGR',   full:'Programa de Gerenciamento de Riscos',                   lei:'NR-1 (Portaria MTE 672/2021 + 1.419/2024)' },
      pcmso: { label:'PCMSO', full:'Programa de Controle Médico de Saúde Ocupacional',      lei:'NR-7 (Portaria MTE 3.214/1978)' },
      nr15:  { label:'NR-15', full:'Laudo de Insalubridade',                                lei:'NR-15 (Portaria MTE 3.214/1978) + CLT Art.189-192' },
      nr16:  { label:'NR-16', full:'Laudo de Periculosidade',                               lei:'NR-16 (Portaria MTE 3.214/1978) + CLT Art.193' },
      aso:   { label:'ASO',   full:'Atestado de Saúde Ocupacional',                         lei:'NR-7 item 7.4 + Portaria MTE 1.031/2024' },
      nr9:   { label:'NR-9',  full:'Programa de Prevenção de Riscos Ambientais',            lei:'NR-9 (Portaria MTE 723/2022)' },
      nr17:  { label:'NR-17', full:'Laudo Ergonômico / Análise Ergonômica do Trabalho',    lei:'NR-17 (Portaria MTE 1.419/2024)' },
      pcmat: { label:'PCMAT', full:'Prog. Condições e Meio Ambiente do Trabalho — Construção', lei:'NR-18 (Portaria MTE 3.214/1978)' },
    };
    const pi = progs[type];
    if (!pi) return json(res, { error: 'Tipo de programa não reconhecido' }, 400);

    const ltcat = dbRead('ltcats').find(l => l.id == ltcat_id);
    if (!ltcat) return json(res, { error: 'LTCAT não localizado' }, 404);

    const system = `Você é especialista sênior em Saúde e Segurança do Trabalho (SST) no Brasil.
REGRAS ABSOLUTAS:
1. Baseie-se EXCLUSIVAMENTE em legislação brasileira vigente.
2. NUNCA invente normas, portarias, artigos ou parágrafos.
3. Cite a lei pelo número correto, data e ementa.
4. Use numeração hierárquica. Linguagem técnica formal.
5. Liste TODAS as referências legais ao final.`;

    const prompt = `Com base no LTCAT abaixo, elabore o ${pi.full} (${pi.label}) completo:
EMPRESA: ${ltcat.company_name}
=== LTCAT BASE ===
${ltcat.content.slice(0, 2000)}
(... continua ...)
Base legal para ${pi.label}: ${pi.lei}
Estrutura obrigatória: 1.Identificação 2.Objetivo e Abrangência 3.Base Legal (cite artigos de ${pi.lei}) 4.Metodologia 5.Diagnóstico/Avaliação 6.Medidas de Prevenção 7.Responsabilidades 8.Cronograma 9.Periodicidade de Revisão 10.Referências Legais 11.Assinatura`;

    try {
      const result = await callClaude(apiKey, system, prompt);
      const cost = (result.input_tokens/1e6*3.0 + result.output_tokens/1e6*15.0).toFixed(6);
      const prog = dbInsert('programs', {
        ltcat_id, company_id: ltcat.company_id, type, label: pi.label,
        title: `${pi.label} — ${ltcat.company_name}`, content: result.text,
        status: 'ativo', generated_by: sess.user_id,
        input_tokens: result.input_tokens, output_tokens: result.output_tokens, cost_usd: cost
      });
      dbInsert('token_log', { user_id: sess.user_id, action: `${pi.label} — ${ltcat.company_name}`,
        input_tokens: result.input_tokens, output_tokens: result.output_tokens, cost_usd: cost, model: 'claude-sonnet-4-20250514' });
      return json(res, { ok: true, program_id: prog.id, content: result.text,
        tokens: { input: result.input_tokens, output: result.output_tokens, cost_usd: cost } });
    } catch(e) { return json(res, { error: 'Erro ao chamar IA: ' + e.message }, 500); }
  }

  // ── PPP ──
  if (action === 'generate_ppp') {
    const { employee_id, ltcat_id } = body;
    const apiKey = sess.api_key;
    if (!apiKey) return json(res, { error: 'Chave de API não configurada.' }, 400);

    const emp = dbRead('employees').find(e => e.id == employee_id);
    if (!emp) return json(res, { error: 'Funcionário não encontrado' }, 404);
    const comp = dbRead('companies').find(c => c.id == emp.company_id);
    const ltcat = ltcat_id ? dbRead('ltcats').find(l => l.id == ltcat_id) : null;

    const system = `Você é especialista em elaboração de PPP (Perfil Profissiográfico Previdenciário) conforme IN INSS 128/2022.
REGRAS: 1.Preencha todos os campos do Anexo XV da IN 128/2022. 2.Use códigos corretos da Tabela 63 do RPS/Decreto 3.048/1999. 3.NUNCA invente códigos. 4.Cite: Lei 8.213/1991; Decreto 3.048/1999; IN INSS 128/2022.`;

    const prompt = `Elabore PPP completo conforme Anexo XV da IN INSS 128/2022:
TRABALHADOR: ${emp.name} | CPF: ${emp.cpf||'N/I'} | PIS/NIT: ${emp.pis_pasep||'N/I'}
MATRÍCULA: ${emp.matricula||'N/I'} | CARGO: ${emp.role} | CBO: ${emp.cbo||'N/I'}
EMPRESA: ${comp?.name} | CNPJ: ${comp?.cnpj||'N/I'} | CNAE: ${comp?.cnae||'N/I'}
REGIME: ${emp.regime||'CLT'} | ADMISSÃO: ${emp.admission_date||'N/I'}
SETOR: ${emp.sector||'N/I'} | ATIVIDADES: ${emp.activities||'A detalhar'}
${ltcat ? `LTCAT DO SETOR:\n${ltcat.content.slice(0,1000)}` : ''}
Preencher Seções I a VII do Anexo XV IN 128/2022.`;

    try {
      const result = await callClaude(apiKey, system, prompt);
      const cost = (result.input_tokens/1e6*3.0 + result.output_tokens/1e6*15.0).toFixed(6);
      const ppp = dbInsert('ppps', {
        employee_id, company_id: emp.company_id, ltcat_id: ltcat_id||null,
        employee_name: emp.name, company_name: comp?.name,
        content: result.text, status: 'ativo', generated_by: sess.user_id,
        input_tokens: result.input_tokens, output_tokens: result.output_tokens, cost_usd: cost
      });
      dbInsert('token_log', { user_id: sess.user_id, action: `PPP — ${emp.name}`,
        input_tokens: result.input_tokens, output_tokens: result.output_tokens, cost_usd: cost, model: 'claude-sonnet-4-20250514' });
      return json(res, { ok: true, ppp_id: ppp.id, content: result.text,
        tokens: { input: result.input_tokens, output: result.output_tokens, cost_usd: cost } });
    } catch(e) { return json(res, { error: 'Erro ao chamar IA: ' + e.message }, 500); }
  }

  // ── Listagens ──
  if (action === 'list_ltcats') {
    const cid = query.company_id;
    let rows = dbRead('ltcats');
    if (cid) rows = rows.filter(l => l.company_id == cid);
    return json(res, { data: rows.sort((a,b) => b.created_at > a.created_at ? 1 : -1) });
  }
  if (action === 'list_programs') {
    const cid = query.company_id;
    let rows = dbRead('programs');
    if (cid) rows = rows.filter(p => p.company_id == cid);
    return json(res, { data: rows.sort((a,b) => b.created_at > a.created_at ? 1 : -1) });
  }
  if (action === 'list_ppps') {
    return json(res, { data: dbRead('ppps').sort((a,b) => b.created_at > a.created_at ? 1 : -1) });
  }
  if (action === 'get_document') {
    const { type, id } = query;
    const tables = { ltcat: 'ltcats', program: 'programs', ppp: 'ppps' };
    const table = tables[type];
    if (!table) return json(res, { error: 'Tipo inválido' }, 400);
    const row = dbRead(table).find(r => r.id == id);
    if (!row) return json(res, { error: 'Não encontrado' }, 404);
    return json(res, { data: row });
  }
  if (action === 'delete_document') {
    const tables = { ltcat: 'ltcats', program: 'programs', ppp: 'ppps' };
    const table = tables[body.type];
    if (!table) return json(res, { error: 'Tipo inválido' }, 400);
    dbDelete(table, body.id);
    return json(res, { ok: true });
  }
  if (action === 'token_report') {
    const logs = dbRead('token_log').sort((a,b) => b.created_at > a.created_at ? 1 : -1).slice(0, 200);
    const totals = logs.reduce((acc, l) => ({
      total_in:   (acc.total_in||0)   + (parseInt(l.input_tokens)||0),
      total_out:  (acc.total_out||0)  + (parseInt(l.output_tokens)||0),
      total_cost: (acc.total_cost||0) + (parseFloat(l.cost_usd)||0),
    }), {});
    return json(res, { data: logs, totals });
  }
  if (action === 'save_api_key') {
    const users = dbRead('users');
    const idx = users.findIndex(u => u.id == sess.user_id);
    if (idx !== -1) { users[idx].api_key = body.api_key; dbWrite('users', users); }
    sess.api_key = body.api_key;
    return json(res, { ok: true, msg: 'Chave de API salva com sucesso.' });
  }

  return json(res, { error: 'Ação não reconhecida: ' + action }, 400);
}

// ── Servidor HTTP ────────────────────────────────────
const server = http.createServer(async (req, res) => {
  const parsed   = url.parse(req.url, true);
  const pathname = parsed.pathname;
  const query    = parsed.query;

  // CORS preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' });
    return res.end();
  }

  // ── Arquivos estáticos ──
  if (pathname.startsWith('/css/') || pathname.startsWith('/js/')) {
    const filePath = path.join(PUBLIC_DIR, pathname);
    if (fs.existsSync(filePath)) {
      const ext  = path.extname(filePath);
      const mime = { '.css': 'text/css', '.js': 'application/javascript' }[ext] || 'text/plain';
      res.writeHead(200, { 'Content-Type': mime + '; charset=utf-8' });
      return res.end(fs.readFileSync(filePath));
    }
    res.writeHead(404); return res.end('Não encontrado');
  }

  // ── Login ──
  if (pathname === '/login' || pathname === '/login.php') {
    if (req.method === 'POST') {
      const body = await parseBody(req);
      const users = dbRead('users');
      const hash  = crypto.createHash('sha256').update(body.password||'').digest('hex');
      const user  = users.find(u => u.email === body.email && u.password === hash && u.active !== false);
      if (user) {
        const token = createSession(user);
        setCookie(res, token);
        res.writeHead(302, { Location: '/' }); return res.end();
      }
      return html(res, loginPage('E-mail ou senha incorretos.'));
    }
    return html(res, loginPage());
  }

  // ── Logout ──
  if (pathname === '/logout') {
    res.writeHead(302, { 'Set-Cookie': 'gro_sess=; Path=/; Max-Age=0', Location: '/login' });
    return res.end();
  }

  // ── API ──
  if (pathname === '/api' || pathname === '/api/handler.php') {
    const sess = getSession(req);
    if (!sess) return json(res, { error: 'Sessão expirada. Faça login novamente.' }, 401);
    const body   = req.method === 'POST' ? await parseBody(req) : {};
    const action = body.action || query.action || '';
    try { return await handleAPI(req, res, action, body, query, sess); }
    catch(e) { return json(res, { error: 'Erro interno: ' + e.message }, 500); }
  }

  // ── App principal ──
  const sess = getSession(req);
  if (!sess) { res.writeHead(302, { Location: '/login' }); return res.end(); }

  const perfis = { admin: 'Administrador', tecnico: 'Técnico de SST', visualizador: 'Visualizador' };
  const perfilLabel = perfis[sess.user_role] || sess.user_role;
  return html(res, appPage(sess.user_name, perfilLabel));
});

// ── HTML: Login ──────────────────────────────────────
function loginPage(erro = '') {
  return `<!DOCTYPE html><html lang="pt-BR"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Login — Plataforma GRO</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:'Inter',sans-serif;background:linear-gradient(135deg,#0f172a 0%,#1e3a5f 60%,#0f4c75 100%);min-height:100vh;display:flex;align-items:center;justify-content:center;padding:20px}
.card{background:#fff;border-radius:20px;padding:48px 44px;width:100%;max-width:420px;box-shadow:0 32px 80px rgba(0,0,0,.4)}
.logo{display:flex;align-items:center;gap:12px;margin-bottom:36px}
.logo-icon{width:52px;height:52px;background:linear-gradient(135deg,#f59e0b,#d97706);border-radius:14px;display:flex;align-items:center;justify-content:center;font-size:26px}
.logo-text h1{font-size:22px;font-weight:800;color:#0f172a}
.logo-text p{font-size:12px;color:#6b7280;margin-top:1px}
label{display:block;font-size:12px;font-weight:600;color:#374151;margin-bottom:6px}
input{width:100%;padding:11px 14px;border:1.5px solid #e5e7eb;border-radius:9px;font-size:14px;font-family:inherit;outline:none;margin-bottom:16px}
input:focus{border-color:#3b82f6;box-shadow:0 0 0 3px rgba(59,130,246,.12)}
button{width:100%;padding:13px;background:linear-gradient(135deg,#1e3a5f,#1e40af);color:#fff;border:none;border-radius:9px;font-size:15px;font-weight:700;cursor:pointer;font-family:inherit}
.erro{background:#fef2f2;border:1px solid #fca5a5;color:#dc2626;padding:10px 14px;border-radius:8px;font-size:13px;margin-bottom:16px}
.rodape{margin-top:28px;text-align:center;font-size:12px;color:#9ca3af}
</style></head><body>
<div class="card">
  <div class="logo">
    <div class="logo-icon">🛡️</div>
    <div class="logo-text"><h1>Plataforma GRO</h1><p>Gerenciamento de Riscos Ocupacionais</p></div>
  </div>
  ${erro ? `<div class="erro">⚠️ ${erro}</div>` : ''}
  <form method="post" action="/login">
    <label>E-mail</label>
    <input type="email" name="email" placeholder="seu@email.com" required autofocus>
    <label>Senha</label>
    <input type="password" name="password" placeholder="••••••••" required>
    <button type="submit">Entrar na Plataforma →</button>
  </form>
  <div class="rodape">Plataforma GRO v1.0 — Powered by Claude AI</div>
</div></body></html>`;
}

// ── HTML: App ─────────────────────────────────────────
function appPage(userName, perfilLabel) {
  const cssContent  = fs.existsSync(path.join(PUBLIC_DIR, 'css/app.css'))  ? fs.readFileSync(path.join(PUBLIC_DIR, 'css/app.css'), 'utf8')  : '';
  const apiJS       = fs.existsSync(path.join(PUBLIC_DIR, 'js/api.js'))    ? fs.readFileSync(path.join(PUBLIC_DIR, 'js/api.js'), 'utf8')    : '';
  const pagesJS     = fs.existsSync(path.join(PUBLIC_DIR, 'js/pages.js'))  ? fs.readFileSync(path.join(PUBLIC_DIR, 'js/pages.js'), 'utf8')  : '';
  const appJS       = fs.existsSync(path.join(PUBLIC_DIR, 'js/app.js'))    ? fs.readFileSync(path.join(PUBLIC_DIR, 'js/app.js'), 'utf8')    : '';
  const initial     = userName.charAt(0).toUpperCase();

  return `<!DOCTYPE html><html lang="pt-BR"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Plataforma GRO — Gerenciamento de Riscos Ocupacionais</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;600&display=swap" rel="stylesheet">
<style>${cssContent}</style>
</head><body>

<aside class="sidebar" id="sidebar">
  <div class="sidebar-logo">
    <div class="logo-icon">🛡️</div>
    <div class="logo-text">
      <span class="logo-title">Plataforma GRO</span>
      <span class="logo-sub">v1.0.0</span>
    </div>
  </div>
  <nav class="sidebar-nav">
    <button class="nav-item active" data-page="dashboard"><span class="nav-icon">📊</span><span>Painel Principal</span></button>
    <div class="nav-group-label">CADASTROS</div>
    <button class="nav-item" data-page="companies"><span class="nav-icon">🏛️</span><span>Empresas e Órgãos</span></button>
    <button class="nav-item" data-page="employees"><span class="nav-icon">👷</span><span>Funcionários</span></button>
    <div class="nav-group-label">DOCUMENTOS SST</div>
    <button class="nav-item" data-page="ltcats"><span class="nav-icon">📄</span><span>Laudos LTCAT</span></button>
    <button class="nav-item" data-page="programs"><span class="nav-icon">📋</span><span>Programas GRO</span></button>
    <button class="nav-item" data-page="ppps"><span class="nav-icon">👤</span><span>Perfis PPP</span></button>
    <div class="nav-group-label">CONTROLE</div>
    <button class="nav-item" data-page="tokens"><span class="nav-icon">💰</span><span>Consumo e Custos</span></button>
    <button class="nav-item" data-page="settings"><span class="nav-icon">⚙️</span><span>Configurações</span></button>
  </nav>
  <div class="sidebar-footer">
    <div class="user-info">
      <div class="user-avatar">${initial}</div>
      <div class="user-detail">
        <span class="user-name">${userName}</span>
        <span class="user-role">${perfilLabel}</span>
      </div>
    </div>
    <a href="/logout" class="logout-btn">🚪 Sair do Sistema</a>
  </div>
</aside>

<main class="main-content" id="main">
  <div class="topbar">
    <div class="topbar-left">
      <button class="menu-toggle" id="menuToggle">☰</button>
      <h1 class="page-title" id="pageTitle">Painel Principal</h1>
    </div>
    <div class="topbar-right">
      <div class="token-badge" id="topbarTokens"><span class="token-icon">⚡</span><span id="topTokenCost">$0,0000</span></div>
      <div id="loadingSpinner" class="spinner hidden">⚙️</div>
    </div>
  </div>
  <div class="page-content" id="pageContent">
    <div style="padding:60px;text-align:center;color:#9ca3af">⏳ Carregando painel...</div>
  </div>
</main>

<div id="modalOverlay" class="modal-overlay hidden">
  <div class="modal-box" id="modalBox">
    <div class="modal-header">
      <h2 id="modalTitle">Janela</h2>
      <button class="modal-close" id="modalClose">✕</button>
    </div>
    <div id="modalBody" class="modal-body"></div>
  </div>
</div>
<div id="toast" class="toast hidden"></div>
<div id="docViewerOverlay" class="modal-overlay hidden">
  <div class="modal-box doc-viewer">
    <div class="modal-header">
      <h2 id="docViewerTitle">Visualizar Documento</h2>
      <div style="display:flex;gap:8px;align-items:center;">
        <button class="btn btn-ghost btn-sm" onclick="printDoc()">🖨️ Imprimir</button>
        <button class="modal-close" onclick="closeDocViewer()">✕</button>
      </div>
    </div>
    <div id="docViewerContent" class="doc-content"></div>
  </div>
</div>

<script>
// Adaptar endpoint da API para o servidor Node
const API_ENDPOINT = '/api';
</script>
<script>${apiJS.replace("endpoint: '/api/handler.php'", "endpoint: '/api'")}</script>
<script>${pagesJS}</script>
<script>${appJS}</script>
</body></html>`;
}

// ── Inicializar ──────────────────────────────────────
fs.mkdirSync(DATA_DIR, { recursive: true });
seed();

server.listen(PORT, '0.0.0.0', () => {
  console.log('');
  console.log('╔══════════════════════════════════════════════╗');
  console.log('║       🛡️  PLATAFORMA GRO — INICIADA          ║');
  console.log('╠══════════════════════════════════════════════╣');
  console.log(`║  Acesse: http://localhost:${PORT}               ║`);
  console.log('║  Login:  admin@gro.local                     ║');
  console.log('║  Senha:  Admin@GRO2025                       ║');
  console.log('╚══════════════════════════════════════════════╝');
  console.log('');
});
