/* Backup em .json: montar, ler e comparar. Não mexe na tela, no aparelho nem no Google (quem faz isso é o app.js).
 *
 * Formato 2: { app, formato, versao, criado_em, nome, contagem: { aba: n }, conferencia, dados: { aba: [itens] } }
 *   conferencia = SHA-256 de "dados": mostra se o arquivo chegou inteiro e sem alteração (não é proteção por senha).
 * Formato 1 (até a 0.4.1): igual, sem contagem e sem conferencia. Continua aceito.
 */
(function () {
  'use strict';
  const APP = 'Guia'; // não mudar: é o que identifica os backups já feitos
  const FORMATO = 2;

  async function resumo(txt) {
    if (!(window.crypto && crypto.subtle)) return '';
    const b = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt)));
    return Array.from(b).map((x) => x.toString(16).padStart(2, '0')).join('');
  }

  // listas = { aba: [itens] }
  async function montar(listas, info) {
    const contagem = {};
    Object.keys(listas).forEach((t) => { contagem[t] = listas[t].length; });
    return JSON.stringify({
      app: APP, formato: FORMATO, versao: info.versao, criado_em: new Date().toISOString(), nome: info.nome || '',
      contagem, conferencia: await resumo(JSON.stringify(listas)), dados: listas,
    });
  }

  // devolve { listas, nome, criado_em } ou { erro }
  async function ler(txt, tabelas) {
    let o; try { o = JSON.parse(txt); } catch (e) { return { erro: 'Esse arquivo não é um backup do Gênese, ou está incompleto.' }; }
    if (o && ['Grifo', 'Giro', 'Ginga', 'ShapeUp'].includes(o.app)) return { erro: 'Esse é um backup de outro app. Para trazer os dados, entre no Gênese e use "Importar de um backup", no Perfil.' };
    if (!o || o.app !== APP || !o.dados || typeof o.dados !== 'object') return { erro: 'Esse arquivo não é um backup do Gênese.' };
    const formato = Number(o.formato) || 1;
    if (formato > FORMATO) return { erro: 'Esse backup é de uma versão mais nova do app. Atualize o app e tente de novo.' };
    if (formato >= 2) {
      const r = await resumo(JSON.stringify(o.dados));
      const inteiro = Object.keys(o.contagem || {}).every((t) => Array.isArray(o.dados[t]) && o.dados[t].length === o.contagem[t]);
      if (!inteiro || (r && o.conferencia && r !== o.conferencia)) return { erro: 'Esse backup foi alterado ou está incompleto. Nada foi mudado no app.' };
    }
    const listas = {};
    Object.keys(tabelas).forEach((t) => {
      const l = Array.isArray(o.dados[t]) ? o.dados[t] : [];
      const porId = {}; // id repetido: vale o último, como na planilha
      l.forEach((x) => {
        if (!x || typeof x !== 'object' || !x.id) return;
        const item = {}; tabelas[t].forEach((c) => { item[c] = x[c] === undefined || x[c] === null ? '' : x[c]; });
        porId[item.id] = item;
      });
      listas[t] = Object.values(porId);
    });
    const quando = Date.parse(o.criado_em);
    return { listas, nome: String(o.nome || '').slice(0, 40), criado_em: isNaN(quando) ? null : new Date(quando) };
  }

  // o que falta fazer para a lista atual ficar igual à do backup
  function diferencas(atual, backup, colunas) {
    const antes = {}; atual.forEach((x) => { antes[x.id] = x; });
    const depois = {}; backup.forEach((x) => { depois[x.id] = 1; });
    const txt = (v) => (v === undefined || v === null ? '' : String(v));
    return {
      incluir: backup.filter((x) => !antes[x.id]),
      trocar: backup.filter((x) => antes[x.id] && colunas.some((c) => txt(x[c]) !== txt(antes[x.id][c]))),
      apagar: atual.filter((x) => !depois[x.id]).map((x) => x.id),
    };
  }

  window.GuiaBackup = { montar, ler, diferencas };
})();
