# 🔄 ATUALIZAR CÓDIGO NO REPLIT

O menu não está funcionando. Vou te ensinar a atualizar:

## MÉTODO 1 - Atualizar pelo GitHub (Recomendado)

### 1. Fazer novo upload no GitHub
1. Baixe o novo ZIP que vou te enviar
2. Extraia
3. Vá em: https://github.com/cesaria2310/plataforma-gro
4. Clique nos arquivos antigos e delete cada um
5. Clique em "Add file" → "Upload files"
6. Arraste os novos arquivos
7. Commit

### 2. Reimportar no Replit
1. Delete o Repl atual
2. Crie novo importando do GitHub novamente
3. Clique em Run

## MÉTODO 2 - Editar Direto no Replit (Mais Rápido)

### 1. Abrir o arquivo
No Replit, na lista de arquivos à esquerda:
1. Expanda a pasta "public"
2. Expanda a pasta "js"
3. Clique em "app.js"

### 2. Encontrar a linha
Pressione Ctrl+F e busque por:
```
// Cliques no menu de navegação
```

### 3. Substituir o código
Substitua as linhas 64-67 por:

```javascript
  // Cliques no menu de navegação
  const navItems = document.querySelectorAll('.nav-item[data-page]');
  console.log('[GRO] Itens de menu encontrados:', navItems.length);
  
  navItems.forEach(btn => {
    console.log('[GRO] Configurando menu:', btn.dataset.page);
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      console.log('[GRO] Clique no menu:', btn.dataset.page);
      navigate(btn.dataset.page);
    });
  });
```

### 4. Salvar
Pressione Ctrl+S

### 5. Reiniciar
Clique em "Stop" e depois "Run" novamente

---

## OU ESPERE 2 MINUTOS

Vou te enviar um novo ZIP com TUDO corrigido.
Aí você só deleta o Repl e cria novo.
