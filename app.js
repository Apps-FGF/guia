/* G•uia — app pessoal de lembretes, by G./LAB. Mesma base do G/inga e do G+iro (apps-fgf/ginga e apps-fgf/giro, branch gh-pages).
 *
 * Duas formas de entrar:
 *  - Google: os dados ficam numa planilha "Guia - dados" no Google Drive da pessoa.
 *    Permissão pedida: só drive.file = o app só enxerga os arquivos que ele mesmo criou.
 *  - Sem conta (neste aparelho): nome + PIN; os dados ficam só no navegador do aparelho,
 *    com backup/restauração por arquivo .json.
 * Não existe servidor nosso: o navegador conversa direto com o Google (ou com ninguém, no modo sem conta).
 *
 * Funciona sem internet: tudo é salvo primeiro no aparelho (fila de pendências)
 * e enviado para a planilha quando houver conexão.
 *
 * IMPORTANTE: os apps da família moram no mesmo endereço (apps-fgf.github.io), então dividem o mesmo
 * localStorage. Por isso todas as chaves deste app começam com "guia-".
 *
 * Para criar um módulo novo: adicione a aba em TABELAS (e em CHAVES),
 * e o app cria a aba nas planilhas que já existem na próxima sincronização.
 * Detalhes em docs/arquitetura.md e docs/dados.md.
 */
(function () {
  'use strict';

  const VERSAO = '0.6.0';

  // app travado sem zoom (o iOS ignora user-scalable=no no Safari, então bloqueia o gesto de pinça aqui)
  ['gesturestart', 'gesturechange', 'gestureend'].forEach((ev) => document.addEventListener(ev, (e) => e.preventDefault(), { passive: false }));
  document.addEventListener('touchmove', (e) => { if (e.touches.length > 1 || (e.scale !== undefined && e.scale !== 1)) e.preventDefault(); }, { passive: false });

  // ---------- Estrutura da planilha ----------
  const NOME_PLANILHA = 'Guia - dados';
  const TABELAS = {
    // lembrete: acontece uma vez. dia (AAAA-MM-DD) e hora (HH:MM) opcionais; feito_em vazio = pendente
    // despertador = sim | nao (cria alarme no Relógio do iPhone pelo app Atalhos). Desde 0.3.0
    // Colunas novas entram SEMPRE no fim: a planilha é lida pela posição das colunas.
    Lembretes: ['id', 'titulo', 'dia', 'hora', 'obs', 'feito_em', 'registrado_em', 'despertador'],
    // tarefa que se repete. frequencia = diaria | semanal | mensal; dias_semana = "1,4" (0 = domingo); dia_mes = 1 a 31;
    // inicio = primeiro dia que conta (antes dele não há "não cumprida"); ativa = sim | nao (pausada)
    // prioridade = urgente | alta | media | baixa (vazio = media). Desde 0.3.0
    // frequencia = unica (uma vez, no dia "data") desde 0.4.0
    Tarefas: ['id', 'titulo', 'frequencia', 'dias_semana', 'dia_mes', 'hora', 'obs', 'inicio', 'ativa', 'registrado_em', 'prioridade', 'data'],
    // tarefa feita num dia. id = tarefa_id@dia (o mesmo dia não conta duas vezes)
    Conclusoes: ['id', 'tarefa_id', 'dia', 'registrado_em'],
    // escolhas da pessoa (chave/valor; vale a linha mais recente de cada chave)
    Preferencias: ['id', 'chave', 'valor', 'registrado_em'],
  };
  // nome da lista no aparelho para cada aba
  const CHAVES = { Lembretes: 'lembretes', Tarefas: 'tarefas', Conclusoes: 'conclusoes', Preferencias: 'prefs' };
  const NUMEROS = { Tarefas: ['dia_mes'] }; // colunas que são número
  const TEXTOS = { Lembretes: ['dia', 'hora'], Tarefas: ['dias_semana', 'hora', 'inicio', 'data'], Conclusoes: ['dia'] }; // continuam texto

  const cfg = window.GUIA_CONFIG || {};
  const temGoogle = !!cfg.googleClientId; // sem ID do Google, só existe a opção "sem conta"
  // Só o Drive, e só os arquivos criados pelo app. Sem openid/email: assim o Google mostra uma tela só.
  const ESCOPOS = 'https://www.googleapis.com/auth/drive.file';

  // ---------- Utilidades ----------
  const $ = (id) => document.getElementById(id);
  const dd = (n) => String(n).padStart(2, '0');
  const iso = (d) => d.getFullYear() + '-' + dd(d.getMonth() + 1) + '-' + dd(d.getDate());
  const hoje = () => iso(new Date());
  const diaCurto = (dia) => { const [, m, d] = dia.split('-'); return d + '/' + m; };
  const NOMES_DIA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const nomeMes = (ym) => { const [a, m] = ym.split('-'); const t = MESES[Number(m) - 1]; return t.charAt(0).toUpperCase() + t.slice(1) + ' ' + a; };
  const somaMes = (ym, n) => { const [a, m] = ym.split('-').map(Number); const d = new Date(a, m - 1 + n, 1); return d.getFullYear() + '-' + dd(d.getMonth() + 1); };
  const novoId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
  const base = () => location.origin + location.pathname.replace(/index\.html$/, '');
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
  const semAcento = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

  const guardar = {
    ler(k, padrao) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : padrao; } catch (e) { return padrao; } },
    gravar(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; /* sem armazenamento */ } },
    apagar(k) { try { localStorage.removeItem(k); } catch (e) { /* */ } },
  };

  // aviso rápido (erros e dicas), logo acima do menu
  let avisoTimer;
  function avisar(txt, ms) {
    const a = $('aviso'); a.textContent = txt; a.classList.add('ver');
    clearTimeout(avisoTimer); avisoTimer = setTimeout(() => a.classList.remove('ver'), ms || 2600);
  }

  // ---------- Sessão: quem está usando e de que forma ----------
  // sessao = { modo: 'google' } | { modo: 'local', id }   (fica até a pessoa tocar em Sair)
  const CHAVE_TOKEN = 'guia-token';
  const CHAVE_CONTA = 'guia-conta';
  const CHAVE_LOCAIS = 'guia-locais'; // usuários sem conta deste aparelho: [{ id, nome, sal, pin }]
  let sessao = guardar.ler('guia-sessao', null);
  const ehGoogle = () => !!(sessao && sessao.modo === 'google');
  const ehLocal = () => !!(sessao && sessao.modo === 'local');
  let locais = guardar.ler(CHAVE_LOCAIS, []);
  const usuarioLocal = () => (ehLocal() ? locais.find((u) => u.id === sessao.id) : null);
  function definirSessao(s) { sessao = s; if (s) guardar.gravar('guia-sessao', s); else guardar.apagar('guia-sessao'); }

  // ---------- Dados no aparelho (cópia + fila de pendências para o Drive) ----------
  // Google: 'guia-dados'. Sem conta: 'guia-local-<id>' (um por usuário do aparelho).
  const chaveDados = () => (ehGoogle() ? 'guia-dados' : ehLocal() ? 'guia-local-' + sessao.id : null);
  const estadoVazio = () => { const e = { fila: [] }; Object.values(CHAVES).forEach((k) => { e[k] = []; }); return e; };
  let estado = estadoVazio();
  function carregarEstado() {
    estado = Object.assign(estadoVazio(), chaveDados() ? guardar.ler(chaveDados(), {}) : {});
    estado.fila = estado.fila.filter((f) => TABELAS[f.tabela]); // abas que deixaram de existir
  }
  // espaço do navegador cheio (ele é dividido com os outros apps da família): avisa, uma vez por abertura, em vez de falhar calado
  let avisouEspaco = false;
  let naoCoube = false; // a última gravação no aparelho falhou
  const salvarEstado = () => {
    if (!chaveDados()) return;
    naoCoube = !guardar.gravar(chaveDados(), estado);
    if (!naoCoube || avisouEspaco) return;
    avisouEspaco = true;
    setTimeout(() => alert('O espaço deste navegador está cheio e o Guia não conseguiu salvar no aparelho. ' +
      (ehGoogle() ? 'Mantenha o app aberto, com internet, até os registros subirem para o Drive.' : 'Faça um backup no Perfil antes de fechar o app.')), 0);
  };
  const listaDe = (tabela) => estado[CHAVES[tabela]];

  let emLote = false; // registrando muitos itens de uma vez: grava no aparelho só no fim
  function registrar(tabela, item) {
    listaDe(tabela).push(item);
    if (ehGoogle()) estado.fila.push({ op: 'add', tabela, item });
    if (!emLote) salvarEstado();
  }
  function emLoteDe(fn) { emLote = true; try { fn(); } finally { emLote = false; salvarEstado(); } }
  function remover(tabela, id) {
    estado[CHAVES[tabela]] = listaDe(tabela).filter((r) => r.id !== id);
    if (ehGoogle()) {
      const antes = estado.fila.length;
      // se ainda não saiu para a planilha, basta tirar da fila. Se já saiu (f.enviado), pode ter chegado lá: precisa do "apagar"
      estado.fila = estado.fila.filter((f) => !(f.op === 'add' && !f.enviado && f.item.id === id));
      if (estado.fila.length === antes) estado.fila.push({ op: 'del', tabela, id });
    }
    if (!emLote) salvarEstado();
  }

  // troca vários itens (mesmo id) de uma vez: primeiro todos os "apagar", depois todos os "incluir"
  function substituirVarios(tabela, itens) {
    if (!itens.length) return;
    const ids = {}; itens.forEach((x) => { ids[x.id] = 1; });
    estado[CHAVES[tabela]] = listaDe(tabela).filter((r) => !ids[r.id]);
    if (ehGoogle()) {
      const naFila = {}; estado.fila.forEach((f) => { if (f.op === 'add' && !f.enviado && ids[f.item.id]) naFila[f.item.id] = 1; });
      estado.fila = estado.fila.filter((f) => !(f.op === 'add' && !f.enviado && ids[f.item.id]));
      itens.forEach((x) => { if (!naFila[x.id]) estado.fila.push({ op: 'del', tabela, id: x.id }); });
    }
    itens.forEach((x) => { listaDe(tabela).push(x); if (ehGoogle()) estado.fila.push({ op: 'add', tabela, item: x }); });
    if (!emLote) salvarEstado();
  }

  // ---------- Preferências (aba Preferencias: vale a linha mais recente de cada chave) ----------
  function pref(chave, padrao) {
    const ps = estado.prefs.filter((x) => x.chave === chave).sort((a, b) => (a.registrado_em < b.registrado_em ? -1 : 1));
    return ps.length ? String(ps[ps.length - 1].valor) : padrao;
  }
  function definirPref(chave, valor) {
    estado.prefs.filter((x) => x.chave === chave).forEach((x) => remover('Preferencias', x.id));
    registrar('Preferencias', { id: novoId(), chave, valor: String(valor), registrado_em: new Date().toISOString() });
  }

  // ---------- Login com Google (redirecionamento, funciona no app da tela de início) ----------
  let token = guardar.ler(CHAVE_TOKEN, null);     // { valor, expira }
  let conta = guardar.ler(CHAVE_CONTA, null);     // { email }
  const tokenValido = () => token && token.expira > Date.now() + 60000;

  function irParaGoogle(silencioso) {
    const st = novoId();
    try { sessionStorage.setItem('guia-state', st); } catch (e) { /* */ }
    const p = new URLSearchParams({
      client_id: cfg.googleClientId,
      redirect_uri: base(),
      response_type: 'token',
      scope: ESCOPOS,
      state: st,
    });
    if (conta && conta.email) p.set('login_hint', conta.email);
    if (silencioso) p.set('prompt', 'none');
    else if (!conta) p.set('prompt', 'select_account');
    location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + p.toString());
  }

  // Volta do Google: o token vem depois do "#" no endereço
  function lerRetornoDoGoogle() {
    if (!location.hash || location.hash.length < 2) return null;
    const h = new URLSearchParams(location.hash.slice(1));
    if (!h.has('access_token') && !h.has('error')) return null;
    history.replaceState(null, '', base());
    let esperado = null;
    try { esperado = sessionStorage.getItem('guia-state'); sessionStorage.removeItem('guia-state'); } catch (e) { /* */ }
    if (h.get('state') !== esperado) return { erro: 'state' };
    if (h.has('error')) return { erro: h.get('error') };
    if (!String(h.get('scope') || '').includes('drive.file')) return { erro: 'sem_drive' };
    token = { valor: h.get('access_token'), expira: Date.now() + Number(h.get('expires_in') || 3600) * 1000, escopos: h.get('scope') || '' };
    guardar.gravar(CHAVE_TOKEN, token);
    return { ok: true };
  }

  function sair() {
    if (ehGoogle()) {
      if (token) fetch('https://oauth2.googleapis.com/revoke?token=' + encodeURIComponent(token.valor), { method: 'POST' }).catch(() => {});
      token = null; conta = null;
      [CHAVE_TOKEN, CHAVE_CONTA, chaveDados(), 'guia-planilha', 'guia-renovou', 'guia-sinc'].forEach(guardar.apagar);
    }
    // sem conta: os dados continuam no aparelho, só fecha a sessão
    const eraLocal = ehLocal();
    definirSessao(null);
    estado = estadoVazio();
    mostrar('login');
    if (eraLocal) abrirLoginLocal();
  }

  // ---------- Google Drive / Sheets ----------
  class ErroGoogle extends Error { constructor(status, msg) { super(msg); this.status = status; } }

  async function google(url, opcoes) {
    opcoes = opcoes || {};
    const r = await fetch(url, {
      method: opcoes.method || 'GET',
      headers: Object.assign({ Authorization: 'Bearer ' + token.valor }, opcoes.body ? { 'Content-Type': 'application/json' } : {}),
      body: opcoes.body ? JSON.stringify(opcoes.body) : undefined,
    });
    if (!r.ok) {
      let msg = r.status + '';
      try { const j = await r.json(); msg = (j.error && (j.error.message || j.error)) || msg; } catch (e) { /* */ }
      throw new ErroGoogle(r.status, msg);
    }
    return r.status === 204 ? null : r.json();
  }
  const SHEETS = 'https://sheets.googleapis.com/v4/spreadsheets';
  const DRIVE = 'https://www.googleapis.com/drive/v3/files';
  const faixa = (aba, resto) => encodeURIComponent("'" + aba + "'" + (resto || ''));

  let planilha = guardar.ler('guia-planilha', null); // { id, abas: {nome: sheetId} }

  async function achaOuCriaPlanilha() {
    if (planilha && planilha.id) {
      try { await carregaAbas(planilha.id); return; }
      catch (e) { if (e.status !== 404 && e.status !== 403) throw e; planilha = null; }
    }
    const q = "name='" + NOME_PLANILHA + "' and mimeType='application/vnd.google-apps.spreadsheet' and trashed=false";
    const r = await google(DRIVE + '?q=' + encodeURIComponent(q) + '&fields=files(id)&orderBy=createdTime&pageSize=1');
    if (r.files && r.files.length) { await carregaAbas(r.files[0].id); return; }

    const nova = await google(SHEETS, { method: 'POST', body: {
      properties: { title: NOME_PLANILHA, locale: 'pt_BR' },
      sheets: Object.keys(TABELAS).map((t) => ({ properties: { title: t, gridProperties: { frozenRowCount: 1, columnCount: Math.max(26, TABELAS[t].length) } } })),
    } });
    await google(SHEETS + '/' + nova.spreadsheetId + '/values:batchUpdate', { method: 'POST', body: {
      valueInputOption: 'RAW',
      data: Object.keys(TABELAS).map((t) => ({ range: "'" + t + "'!A1", values: [TABELAS[t]] })),
    } });
    await carregaAbas(nova.spreadsheetId);
  }

  async function carregaAbas(id) {
    const r = await google(SHEETS + '/' + id + '?fields=properties.title,sheets.properties(sheetId,title,gridProperties.columnCount)');
    const abas = {};
    r.sheets.forEach((s) => { abas[s.properties.title] = s.properties.sheetId; });
    // módulo novo no app? cria a aba que falta
    const faltando = Object.keys(TABELAS).filter((t) => !(t in abas));
    if (faltando.length) {
      const add = await google(SHEETS + '/' + id + ':batchUpdate', { method: 'POST', body: {
        requests: faltando.map((t) => ({ addSheet: { properties: { title: t, gridProperties: { frozenRowCount: 1, columnCount: Math.max(26, TABELAS[t].length) } } } })),
      } });
      add.replies.forEach((rep) => { abas[rep.addSheet.properties.title] = rep.addSheet.properties.sheetId; });
      await google(SHEETS + '/' + id + '/values:batchUpdate', { method: 'POST', body: {
        valueInputOption: 'RAW', data: faltando.map((t) => ({ range: "'" + t + "'!A1", values: [TABELAS[t]] })),
      } });
    }
    // aba nova do Google vem com 26 colunas (A a Z): abre espaço antes de escrever numa aba com mais colunas do que isso
    const estreitas = r.sheets.map((s) => s.properties).filter((p) => TABELAS[p.title] && p.gridProperties && p.gridProperties.columnCount < TABELAS[p.title].length);
    if (estreitas.length) {
      await google(SHEETS + '/' + id + ':batchUpdate', { method: 'POST', body: {
        requests: estreitas.map((p) => ({ appendDimension: { sheetId: p.sheetId, dimension: 'COLUMNS', length: TABELAS[p.title].length - p.gridProperties.columnCount } })),
      } });
    }
    // colunas novas em abas antigas: atualiza a linha de títulos (uma vez por versão do app)
    const versao = Object.keys(TABELAS).map((t) => t + ':' + TABELAS[t].length).join(',');
    if (!planilha || planilha.id !== id || planilha.cab !== versao) {
      const nomes = Object.keys(TABELAS).filter((t) => faltando.indexOf(t) < 0);
      if (nomes.length) {
        const r1 = await google(SHEETS + '/' + id + '/values:batchGet?' + nomes.map((t) => 'ranges=' + faixa(t, '!1:1')).join('&'));
        const corrigir = nomes.filter((t, i) => ((r1.valueRanges[i].values || [[]])[0] || []).join('|') !== TABELAS[t].join('|'));
        if (corrigir.length) {
          await google(SHEETS + '/' + id + '/values:batchUpdate', { method: 'POST', body: {
            valueInputOption: 'RAW', data: corrigir.map((t) => ({ range: "'" + t + "'!A1", values: [TABELAS[t]] })),
          } });
        }
      }
    }
    planilha = { id, abas, cab: versao, nome: (r.properties && r.properties.title) || NOME_PLANILHA };
    guardar.gravar('guia-planilha', planilha);
  }

  // letra da coluna: 1 = A, 26 = Z, 27 = AA
  const letraColuna = (n) => (n > 26 ? letraColuna(Math.floor((n - 1) / 26)) : '') + String.fromCharCode(65 + (n - 1) % 26);
  const paraLinha = (tabela, item) => TABELAS[tabela].map((c) => (item[c] === undefined ? '' : item[c]));
  function deLinha(tabela, linha) {
    const o = {};
    TABELAS[tabela].forEach((c, i) => { o[c] = linha[i] === undefined ? '' : linha[i]; });
    // se alguém editou a planilha à mão, a data pode ter virado número de série
    if (typeof o.dia === 'number') o.dia = iso(new Date(Date.UTC(1899, 11, 30) + o.dia * 86400000 + 43200000));
    (NUMEROS[tabela] || []).forEach((c) => { if (o[c] !== '') o[c] = Number(String(o[c]).replace(',', '.')) || 0; });
    (TEXTOS[tabela] || []).forEach((c) => { o[c] = String(o[c]); });
    return o;
  }

  // Envia a fila para a planilha. Registros seguidos da mesma aba vão juntos numa chamada só.
  // O envio é RAW: o que o app grava chega igual na planilha (sem o Sheets converter texto em número ou data).
  async function enviarFila() {
    while (estado.fila.length) {
      const f = estado.fila[0];
      let n = 1;
      while (n < estado.fila.length && n < 300 && estado.fila[n].op === f.op && estado.fila[n].tabela === f.tabela) n++;
      const lote = estado.fila.slice(0, n);
      const lerIds = async () => ((await google(SHEETS + '/' + planilha.id + '/values/' + faixa(f.tabela, '!A:A'))).values || []).map((l) => l[0]);
      if (f.op === 'add') {
        // já tentou enviar antes e ficou sem resposta? A linha pode ter chegado: confere para não gravar duas vezes
        let novos = lote;
        if (lote.some((x) => x.enviado)) { const ids = await lerIds(); novos = lote.filter((x) => !x.enviado || ids.indexOf(x.item.id) < 0); }
        // a conferência levou um tempo: o que a pessoa desfez nesse meio-tempo não sobe
        novos = novos.filter((x) => estado.fila.indexOf(x) >= 0);
        if (novos.length) {
          novos.forEach((x) => { x.enviado = true; });
          salvarEstado();
          await google(SHEETS + '/' + planilha.id + '/values/' + faixa(f.tabela, '!A1') + ':append?valueInputOption=RAW&insertDataOption=INSERT_ROWS',
            { method: 'POST', body: { values: novos.map((x) => paraLinha(x.tabela, x.item)) } });
        }
      } else {
        // apaga todas as linhas com o id (uma falha antiga de conexão pode ter deixado cópias)
        const apagar = {}; lote.forEach((x) => { apagar[x.id] = 1; });
        const linhas = (await lerIds()).map((id, i) => (i > 0 && apagar[id] ? i : 0)).filter(Boolean).reverse(); // de baixo para cima
        if (linhas.length) {
          await google(SHEETS + '/' + planilha.id + ':batchUpdate', { method: 'POST', body: {
            requests: linhas.map((i) => ({ deleteDimension: { range: { sheetId: planilha.abas[f.tabela], dimension: 'ROWS', startIndex: i, endIndex: i + 1 } } })),
          } });
        }
      }
      // tira da fila exatamente o que foi enviado: a pessoa pode ter mexido na fila durante o envio
      estado.fila = estado.fila.filter((x) => lote.indexOf(x) < 0);
      salvarEstado();
    }
  }

  async function baixarTudo() {
    const nomes = Object.keys(TABELAS);
    const r = await google(SHEETS + '/' + planilha.id + '/values:batchGet?valueRenderOption=UNFORMATTED_VALUE&' +
      nomes.map((t) => 'ranges=' + faixa(t, '!A2:' + letraColuna(TABELAS[t].length))).join('&'));
    const dados = {};
    nomes.forEach((t, i) => { dados[t] = (r.valueRanges[i].values || []).filter((l) => l[0]).map((l) => deLinha(t, l)); });
    // reaplica o que foi registrado enquanto baixava (ainda na fila)
    estado.fila.forEach((f) => {
      if (!dados[f.tabela]) return;
      if (f.op === 'add') dados[f.tabela].push(f.item);
      else dados[f.tabela] = dados[f.tabela].filter((x) => x.id !== f.id);
    });
    // mesmo id repetido (ex.: dois aparelhos criaram a mesma categoria pronta): fica só o último
    nomes.forEach((t) => {
      const vistos = {}; dados[t].forEach((x, k) => { vistos[x.id] = k; });
      estado[CHAVES[t]] = dados[t].filter((x, k) => vistos[x.id] === k);
    });
    salvarEstado();
  }

  // ---------- Sincronização ----------
  let sincronizando = false;
  let editando = false;      // a pessoa digitou algo que ainda não salvou
  let renovarDepois = false; // o acesso venceu com um formulário em uso
  ['input', 'change'].forEach((ev) => document.addEventListener(ev, () => { editando = true; }));
  function terminouEdicao() {
    editando = false;
    if (renovarDepois) { renovarDepois = false; setTimeout(sincronizar, 0); }
  }
  let ultimoErro = '';
  async function sincronizar() {
    if (!ehGoogle() || sincronizando) return;
    if (!navigator.onLine) { atualizarStatus(); return; }
    if (!tokenValido()) {
      // renovar sai desta página: com um formulário em uso, espera a pessoa salvar ou fechar, para não perder o que foi digitado
      if (editando || !$('folha').classList.contains('escondido')) { renovarDepois = true; return; }
      // renova o acesso sem perguntar nada (no máximo uma vez a cada 2 minutos)
      const ult = Number(guardar.ler('guia-renovou', 0));
      if (Date.now() - ult > 120000) { guardar.gravar('guia-renovou', Date.now()); irParaGoogle(true); }
      else { ultimoErro = 'Toque em "Sincronizar" para entrar de novo no Google.'; atualizarStatus(); }
      return;
    }
    sincronizando = true; atualizarStatus();
    try {
      if (!conta || !conta.email) {
        // e-mail e nome vêm do próprio Drive (não precisa pedir a permissão de e-mail ao Google)
        const u = await google('https://www.googleapis.com/drive/v3/about?fields=user(emailAddress,displayName)');
        conta = { email: u.user.emailAddress, nome: u.user.displayName || '' }; guardar.gravar(CHAVE_CONTA, conta);
      }
      await achaOuCriaPlanilha();
      await enviarFila();
      await baixarTudo();
      continuarMigracao(); // veio do modo sem conta: junta os dados do aparelho aos do Drive
      ultimoErro = '';
      guardar.gravar('guia-sinc', Date.now());
    } catch (e) {
      if (e.status === 401) { token = null; guardar.apagar(CHAVE_TOKEN); }
      ultimoErro = e.status === 403 ? 'O Google recusou o acesso à planilha.' : 'Não consegui sincronizar agora. Tento de novo depois.';
      console.error(e);
    } finally {
      sincronizando = false;
      concluirMigracao();
      desenhar(); atualizarStatus();
      if (!ultimoErro && estado.fila.length) setTimeout(sincronizar, 500);
    }
  }

  // ---------- Linha de status embaixo dos ícones do menu ----------
  let salvoTxt = '';
  let mostrandoSalvo = false;
  let salvoTimer = null;
  function salvou(txt) {
    terminouEdicao();
    salvoTxt = txt || ''; mostrandoSalvo = true;
    clearTimeout(salvoTimer); salvoTimer = null;
    if (!ehGoogle()) salvoTimer = setTimeout(esconderSalvo, 3200);
    desenhar(); atualizarStatus(); sincronizar();
  }
  function esconderSalvo() { mostrandoSalvo = false; salvoTimer = null; atualizarStatus(); }

  function atualizarStatus() {
    const st = $('menu-status');
    let txt = '', cls = '', acao = null;
    const pre = salvoTxt ? salvoTxt + ' · ' : '';
    if (ehGoogle()) {
      const pend = estado.fila.length;
      if (!navigator.onLine && pend) { txt = 'Sem internet · ' + pend + (pend === 1 ? ' registro guardado' : ' registros guardados') + ' no aparelho, vão para o Drive depois'; cls = 'pend'; }
      else if (ultimoErro) { txt = ultimoErro; cls = 'pend'; acao = ['Sincronizar', () => { guardar.apagar('guia-renovou'); irParaGoogle(false); }]; }
      else if (mostrandoSalvo && (sincronizando || pend)) { txt = pre + 'Salvando no seu Google Drive…'; cls = 'salvando'; }
      else if (mostrandoSalvo) {
        txt = pre + '✓ Salvo no seu Google Drive'; cls = 'ok';
        if (!salvoTimer) salvoTimer = setTimeout(esconderSalvo, 3000);
      }
    } else if (ehLocal() && naoCoube) { txt = 'Não foi salvo: o espaço do navegador está cheio. Faça um backup no Perfil.'; cls = 'pend'; }
    else if (ehLocal() && mostrandoSalvo) { txt = pre + '✓ Salvo neste aparelho'; cls = 'ok'; }
    st.innerHTML = '';
    st.className = 'menu-status' + (txt ? ' ver ' + cls : '');
    if (!txt) return;
    st.appendChild(el('span', '', txt));
    if (acao) { const b = el('button', 'link', acao[0]); b.type = 'button'; b.onclick = acao[1]; st.appendChild(b); }
  }

  // ---------- Telas e menu ----------
  function mostrar(tela) {
    $('tela-login').classList.toggle('escondido', tela !== 'login');
    $('tela-boas-vindas').classList.toggle('escondido', tela !== 'boas-vindas');
    $('tela-app').classList.toggle('escondido', tela !== 'app');
    window.scrollTo(0, 0); $('conteudo').scrollTop = 0;
  }
  $('btn-google').onclick = () => { $('msg-login').className = 'msg'; $('msg-login').textContent = 'Abrindo o Google…'; irParaGoogle(false); };
  $('btn-sair').onclick = () => {
    if (ehGoogle() && estado.fila.length && !confirm('Há ' + estado.fila.length + ' registro(s) que ainda não subiram para o Drive e serão perdidos. Sair mesmo assim?')) return;
    sair();
  };

  // nome: [título, ícone, tela pai (para o botão voltar), bloco da página]
  const SECOES = {
    home: ['Guia', 'logo'],
    lembretes: ['Lembretes', 'lembrete'],
    perfil: ['Perfil', 'perfil'],
    'todas-tarefas': ['Todas as tarefas', 'tarefa', 'home'],
    concluidos: ['Concluídos', 'check', 'lembretes'],
  };
  // aba do menu que fica acesa em cada tela
  const MENU_DE = (n) => (SECOES[n][2] ? MENU_DE(SECOES[n][2]) : n);
  let secao = guardar.ler('guia-secao', 'home');
  if (!SECOES[secao]) secao = 'home';

  function irPara(nome) {
    terminouEdicao();
    fecharFolha();
    if (nome !== secao && diaTela[nome] !== undefined) diaTela[nome] = hoje(); // entrou na tela: volta para hoje
    secao = SECOES[nome] ? nome : 'home';
    guardar.gravar('guia-secao', secao);
    const [titulo, icone, pai, bloco] = SECOES[secao];
    document.querySelectorAll('[data-secao]').forEach((s) => s.classList.toggle('escondido', s.dataset.secao !== (bloco || secao)));
    document.querySelectorAll('nav [data-ir]').forEach((b) => {
      const ativo = b.dataset.ir === MENU_DE(secao);
      b.classList.toggle('ativo', ativo);
      b.setAttribute('aria-current', ativo ? 'page' : 'false');
    });
    if (secao === 'home') $('titulo-secao').innerHTML = '<span class="wordmark">G<span class="simbolo">•</span>uia</span>';
    else $('titulo-secao').textContent = titulo;
    $('ic-secao').innerHTML = '<svg' + (icone === 'logo' ? ' class="logo"' : '') + '><use href="#i-' + icone + '"/></svg>';
    $('voltar').classList.toggle('escondido', !pai);
    document.title = secao === 'home' ? 'Guia' : titulo + ' · Guia';
    $('conteudo').scrollTop = 0;
    desenhar();
  }
  document.querySelectorAll('[data-ir]').forEach((b) => { b.onclick = () => irPara(b.dataset.ir); });
  $('voltar').onclick = () => irPara(SECOES[secao][2] || 'home');

  // botões (i): mostram/escondem a explicação
  document.querySelectorAll('[data-info]').forEach((b) => {
    b.setAttribute('aria-expanded', 'false');
    b.onclick = () => {
      const t = $(b.dataset.info); const abrir = t.classList.contains('escondido');
      t.classList.toggle('escondido', !abrir); b.setAttribute('aria-expanded', String(abrir));
    };
  });

  // ---------- Folha que sobe de baixo (formulários) ----------
  let aoFecharFolha = null;
  function abrirFolha(titulo, montar, aoFechar) {
    $('folha-titulo').textContent = titulo;
    const c = $('folha-corpo'); c.innerHTML = ''; c.scrollTop = 0;
    aoFecharFolha = aoFechar || null;
    montar(c);
    $('folha').classList.remove('escondido');
  }
  function fecharFolha() {
    if ($('folha').classList.contains('escondido')) return;
    $('folha').classList.add('escondido'); $('folha-corpo').innerHTML = '';
    const f = aoFecharFolha; aoFecharFolha = null; if (f) f();
    terminouEdicao();
  }
  $('folha-fechar').onclick = fecharFolha;
  $('folha-fundo').onclick = fecharFolha;
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') fecharFolha(); });

  // campos de formulário
  function campo(form, rotulo, tag, attrs, valor) {
    const l = el('label', '', rotulo); const i = el(tag);
    Object.keys(attrs || {}).forEach((k) => { if (k === 'opcoes') return; i.setAttribute(k, attrs[k]); });
    if (tag === 'select') (attrs.opcoes || []).forEach((o) => { const op = el('option', '', Array.isArray(o) ? o[1] : o); op.value = Array.isArray(o) ? o[0] : o; i.appendChild(op); });
    if (valor !== undefined && valor !== null) i.value = valor;
    l.appendChild(i); form.appendChild(l);
    return i;
  }
  function segmentado(opcoes, valor, aoMudar) {
    const box = el('div', 'segmentado');
    opcoes.forEach(([v, txt]) => {
      const b = el('button', '', txt); b.type = 'button'; b.dataset.v = v;
      b.setAttribute('aria-pressed', String(v === valor));
      b.onclick = () => { box.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); aoMudar(v); };
      box.appendChild(b);
    });
    return box;
  }

  // ---------- Lembretes e tarefas ----------
  // Lembrete: acontece uma vez (data e hora opcionais). Concluir = gravar feito_em.
  // Tarefa: se repete (diária, semanal em dias da semana, mensal num dia do mês). Concluir vale só para aquele dia
  //   e vira uma linha em Conclusoes (id = tarefa_id@dia). Ocorrência que passa do dia sem conclusão = "não cumprida".
  const HORA_PADRAO = '08:00';
  // dia aberto em cada tela (seletor ‹ data ›, como no G/inga). Aqui vale passado e futuro.
  const diaTela = { home: hoje(), lembretes: hoje() };
  const DIAS_NAO_CUMPRIDAS = 7; // quantos dias para trás a tela inicial mostra tarefas não cumpridas
  const DIAS_PROXIMOS = 7;      // quantos dias para frente a tela inicial mostra as tarefas
  const SEMANA = [['0', 'dom'], ['1', 'seg'], ['2', 'ter'], ['3', 'qua'], ['4', 'qui'], ['5', 'sex'], ['6', 'sáb']];
  const FREQUENCIAS = [['unica', 'Uma vez'], ['diaria', 'Diária'], ['semanal', 'Semanal'], ['mensal', 'Mensal']];
  const PRIORIDADES = [['urgente', 'Urgente'], ['alta', 'Alta'], ['media', 'Média'], ['baixa', 'Baixa']];
  const PESO = { urgente: 0, alta: 1, media: 2, baixa: 3 };
  const prioridadeDe = (t) => (PESO[t.prioridade] !== undefined ? t.prioridade : 'media');
  const porPrioridade = (a, b) => PESO[prioridadeDe(a)] - PESO[prioridadeDe(b)];

  // ---------- Despertador no iPhone (app Atalhos) ----------
  // Um app web não cria alarme no Relógio. O caminho é um atalho "Guia Despertador" do app Atalhos.
  // O Guia abre o link shortcuts://run-shortcut mandando "HH:MM\ntítulo"; o atalho separa as linhas,
  // transforma a primeira em horário (Obter Datas da Entrada) e cria o alarme com a segunda como rótulo.
  // Instalação em um toque: link do iCloud do atalho pronto em config.js (atalhoDespertador).
  // O alarme do Relógio não tem data: toca na próxima vez que der aquele horário.
  const ATALHO = 'Guia Despertador';
  const ehIphone = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  // texto enviado: "HH:MM" + quebra de linha + título (o atalho separa por linhas)
  const linkAtalho = (hora, titulo) => 'shortcuts://run-shortcut?name=' + encodeURIComponent(ATALHO) + '&input=text&text=' + encodeURIComponent(hora + '\n' + String(titulo || 'Guia').replace(/\s+/g, ' ').trim());
  function criarAlarme(l) {
    if (!ehHora(l.hora)) { avisar('Coloque uma hora no lembrete para criar o alarme'); return; }
    if (!ehIphone()) { avisar('O despertador funciona só no iPhone (pelo app Atalhos)'); return; }
    location.href = linkAtalho(l.hora, l.titulo);
  }
  function testarAlarme() {
    if (!ehIphone()) { avisar('O teste funciona só no iPhone'); return; }
    const d = new Date(Date.now() + 2 * 60000);
    location.href = linkAtalho(dd(d.getHours()) + ':' + dd(d.getMinutes()), 'Teste do Guia');
  }
  const LINK_ATALHO = cfg.atalhoDespertador || ''; // link do iCloud do atalho pronto
  function passosAtalho(passos) {
    const ol = el('ol', 'passos');
    passos.forEach(([t, d], i) => {
      const li = el('li', 'passo');
      li.appendChild(el('span', 'passo-n', String(i + 1)));
      const tx = el('div'); tx.appendChild(Object.assign(el('div', 'passo-t'), { innerHTML: t })); if (d) tx.appendChild(Object.assign(el('p'), { innerHTML: d }));
      li.appendChild(tx); ol.appendChild(li);
    });
    return ol;
  }
  const PASSOS_A_MAO = [
    ['Abra o app <b>Atalhos</b> e toque no <b>+</b>', 'Fica no canto de cima, à direita.'],
    ['Dê o nome <b>' + ATALHO + '</b>', 'Toque em “Novo Atalho”, lá em cima, depois em <b>Renomear</b>. Escreva exatamente assim.'],
    ['Ação <b>Dividir Texto</b>', 'Busque <b>dividir</b>. Ela já vem com <b>Entrada do Atalho</b> e <b>Novas Linhas</b>. Não mude nada.'],
    ['Ação <b>Obter Item da Lista</b>', 'Busque <b>item da lista</b>. Deixe <b>Primeiro Item</b>. É a hora.'],
    ['Ação <b>Obter Datas da Entrada</b>', 'Busque <b>datas</b>. Ela pega o <b>Item da Lista</b> de cima e transforma em horário.'],
    ['Outra ação <b>Obter Item da Lista</b>', 'Toque na lista em azul e escolha <b>Texto Dividido</b>. Troque <b>Primeiro Item</b> por <b>Último Item</b>. É o título.'],
    ['Ação <b>Criar Alarme</b>', 'Busque <b>alarme</b>. Toque no horário em azul › <b>Selecionar Variável</b> › bloco <b>Datas</b>. Toque na setinha da ação e, em <b>Rótulo</b>, escolha o último <b>Item da Lista</b>.'],
    ['Toque em <b>OK</b> e teste', 'Volte ao Guia e toque em <b>Testar o atalho</b>.'],
  ];
  function abrirAjudaDespertador() {
    abrirFolha('Despertador no iPhone', (c) => {
      const box = el('div', 'ajuda');
      box.appendChild(Object.assign(el('p'), { innerHTML: 'O Guia cria o alarme no app <b>Relógio</b>, com o título do lembrete, usando um atalho do app <b>Atalhos</b>. Você instala o atalho <b>uma vez só</b>.' }));
      const testar = () => { const t = el('button', 'cinza largo', 'Testar o atalho'); t.type = 'button'; t.onclick = testarAlarme; return t; };
      if (LINK_ATALHO) {
        box.appendChild(passosAtalho([
          ['Instale o atalho', 'Toque no botão abaixo. O app Atalhos abre: toque em <b>Adicionar Atalho</b>.'],
          ['Volte ao Guia e teste', 'O teste cria um alarme “Teste do Guia” para daqui a 2 minutos. Na primeira vez, toque em <b>Abrir</b> e em <b>Permitir</b>.'],
        ]));
        const inst = el('a', 'botao-link primario largo', 'Instalar o atalho'); inst.href = LINK_ATALHO; inst.target = '_blank'; inst.rel = 'noopener';
        box.appendChild(inst); box.appendChild(testar());
        const det = el('details', 'registros espaco-cima'); det.appendChild(el('summary', '', 'Prefere montar à mão?'));
        det.appendChild(passosAtalho(PASSOS_A_MAO)); box.appendChild(det);
      } else {
        box.appendChild(passosAtalho(PASSOS_A_MAO));
        box.appendChild(testar());
      }
      box.appendChild(Object.assign(el('p', 'muted pequeno espaco-cima'), { innerHTML: 'Se o teste der erro, confira o nome do atalho (<b>' + ATALHO + '</b>, com espaço e maiúsculas).' }));
      box.appendChild(el('p', 'muted pequeno', 'O alarme do Relógio não guarda data: toca na próxima vez que der aquele horário. Por isso o Guia cria o alarme sozinho só para lembretes de hoje ou de amanhã. Para os outros, toque no relógio ao lado do lembrete no dia (ou na véspera).'));
      c.appendChild(box);
    });
  }
  const dataDe = (s) => { const [a, m, d] = String(s).split('-').map(Number); return new Date(a, m - 1, d); };
  const somaDias = (s, n) => { const d = dataDe(s); d.setDate(d.getDate() + n); return iso(d); };
  const ehDia = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''));
  const ehHora = (s) => /^\d{2}:\d{2}$/.test(String(s || ''));
  const ordenarTitulo = (a, b) => String(a.titulo).localeCompare(String(b.titulo), 'pt-BR');
  function nomeDia(dia) {
    const h = hoje();
    if (dia === h) return 'Hoje';
    if (dia === somaDias(h, 1)) return 'Amanhã';
    if (dia === somaDias(h, -1)) return 'Ontem';
    const n = NOMES_DIA[dataDe(dia).getDay()];
    return n.charAt(0).toUpperCase() + n.slice(1) + ', ' + diaCurto(dia) + (dia.slice(0, 4) !== h.slice(0, 4) ? '/' + dia.slice(0, 4) : '');
  }

  function tarefaNoDia(t, dia) {
    if (t.ativa === 'nao') return false;
    if (t.frequencia === 'unica') return t.data === dia;
    if (ehDia(t.inicio) && dia < t.inicio) return false;
    const d = dataDe(dia);
    if (t.frequencia === 'diaria') return true;
    if (t.frequencia === 'semanal') return String(t.dias_semana).split(',').includes(String(d.getDay()));
    if (t.frequencia === 'mensal') {
      const ultimo = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); // dia 31 em mês de 30 cai no último dia
      return d.getDate() === Math.min(Number(t.dia_mes) || 1, ultimo);
    }
    return false;
  }
  function descreverTarefa(t) {
    let f = 'Todo dia';
    if (t.frequencia === 'semanal') {
      const dias = String(t.dias_semana).split(',').filter(Boolean);
      f = dias.length === 7 ? 'Todo dia' : 'Toda semana: ' + SEMANA.filter(([v]) => dias.includes(v)).map(([, n]) => n).join(', ');
    } else if (t.frequencia === 'mensal') f = 'Todo mês, dia ' + t.dia_mes;
    else if (t.frequencia === 'unica') f = ehDia(t.data) ? 'Uma vez: ' + nomeDia(t.data) : 'Uma vez';
    const p = PRIORIDADES.find(([v]) => v === prioridadeDe(t))[1];
    return [p, f, t.hora, t.ativa === 'nao' ? 'pausada' : ''].filter(Boolean).join(' · ');
  }
  const conclusaoDe = (t, dia) => estado.conclusoes.find((c) => c.tarefa_id === t.id && c.dia === dia);

  function marcarTarefa(t, dia) {
    const c = conclusaoDe(t, dia);
    if (c) { remover('Conclusoes', c.id); salvou('Desmarcada'); return; }
    registrar('Conclusoes', { id: t.id + '@' + dia, tarefa_id: t.id, dia, registrado_em: new Date().toISOString() });
    salvou('Feito!');
  }
  function marcarLembrete(l) {
    const feito = l.feito_em ? '' : new Date().toISOString();
    substituirVarios('Lembretes', [Object.assign({}, l, { feito_em: feito, registrado_em: new Date().toISOString() })]);
    salvou(feito ? 'Feito!' : 'Desmarcado');
  }

  // botões do formulário (Apagar + Salvar) e envio
  function botoesForm(f, editar, aoApagar) {
    const botoes = el('div', 'form-botoes espaco-cima');
    if (editar) {
      const apagar = el('button', 'cinza perigo', 'Apagar'); apagar.type = 'button'; apagar.onclick = aoApagar;
      botoes.appendChild(apagar);
    }
    const ok = el('button', 'primario', editar ? 'Salvar' : 'Criar'); ok.type = 'submit'; botoes.appendChild(ok);
    f.appendChild(botoes);
  }

  function abrirLembrete(item) {
    const editar = !!item;
    item = item || {};
    abrirFolha(editar ? 'Editar lembrete' : 'Novo lembrete', (c) => {
      const f = el('form', 'formulario'); f.noValidate = true;
      const titulo = campo(f, 'O que lembrar', 'input', { maxlength: 80, placeholder: 'ex.: Levar o carro na revisão', required: '', autocomplete: 'off' }, item.titulo);
      const duas = el('div', 'duas'); f.appendChild(duas);
      const dia = campo(duas, 'Data (opcional)', 'input', { type: 'date' }, editar ? item.dia : diaTela.lembretes);
      const hora = campo(duas, 'Hora (opcional)', 'input', { type: 'time' }, editar ? item.hora : HORA_PADRAO);
      const obs = campo(f, 'Observação (opcional)', 'input', { maxlength: 160, autocomplete: 'off' }, item.obs);
      f.appendChild(el('div', 'muted pequeno dica-campo', 'Sem data, o lembrete fica no grupo "Sem data".'));
      const lDesp = el('label', 'linha-chave'); lDesp.appendChild(el('span', '', 'Despertador no iPhone'));
      const desp = el('input', 'chave'); desp.type = 'checkbox'; desp.checked = item.despertador === 'sim';
      lDesp.appendChild(desp); f.appendChild(lDesp);
      const ajuda = el('button', 'link pequeno dica-campo', 'Como configurar o despertador (uma vez só)'); ajuda.type = 'button';
      ajuda.onclick = abrirAjudaDespertador; f.appendChild(ajuda);
      botoesForm(f, editar, () => {
        if (!confirm('Apagar o lembrete "' + item.titulo + '"?')) return;
        remover('Lembretes', item.id); fecharFolha(); salvou('Lembrete apagado');
      });
      f.onsubmit = (e) => {
        e.preventDefault();
        const t = titulo.value.trim().replace(/\s+/g, ' ');
        if (!t) { avisar('Escreva o que lembrar'); titulo.focus(); return; }
        const d = ehDia(dia.value) ? dia.value : '';
        const novo = {
          id: editar ? item.id : novoId(), titulo: t, dia: d, hora: d && ehHora(hora.value) ? hora.value : '',
          obs: obs.value.trim(), feito_em: item.feito_em || '', registrado_em: new Date().toISOString(),
          despertador: desp.checked ? 'sim' : 'nao',
        };
        if (desp.checked && !novo.hora) { avisar('Para o despertador, coloque data e hora'); hora.focus(); return; }
        if (editar) substituirVarios('Lembretes', [novo]); else registrar('Lembretes', novo);
        fecharFolha(); salvou(editar ? 'Lembrete salvo' : 'Lembrete criado');
        // alarme novo ou com hora/data trocada, para hoje ou amanhã: já abre o Atalhos
        const mudou = !editar || item.despertador !== 'sim' || item.hora !== novo.hora || item.dia !== novo.dia || item.titulo !== novo.titulo;
        if (desp.checked && mudou && (novo.dia === hoje() || novo.dia === somaDias(hoje(), 1)) && ehIphone()) setTimeout(() => criarAlarme(novo), 300);
      };
      c.appendChild(f);
      if (!editar) setTimeout(() => titulo.focus(), 80);
    });
  }

  function abrirTarefa(item) {
    const editar = !!item;
    item = item || {};
    let freq = item.frequencia || (diaTela.home !== hoje() ? 'unica' : 'diaria');
    let dias = item.dias_semana ? String(item.dias_semana).split(',').filter(Boolean) : [String(new Date().getDay())];
    abrirFolha(editar ? 'Editar tarefa' : 'Nova tarefa', (c) => {
      const f = el('form', 'formulario'); f.noValidate = true;
      const titulo = campo(f, 'Tarefa', 'input', { maxlength: 80, placeholder: 'ex.: Regar as plantas', required: '', autocomplete: 'off' }, item.titulo);
      let prio = prioridadeDe(item);
      f.appendChild(el('span', 'rot-campo', 'Prioridade'));
      const segP = segmentado(PRIORIDADES, prio, (v) => { prio = v; });
      segP.classList.add('quatro', 'prioridades'); f.appendChild(segP);
      f.appendChild(el('span', 'rot-campo', 'Repete'));
      const seg = segmentado(FREQUENCIAS, freq, (v) => { freq = v; mostrarFreq(); });
      seg.classList.add('quatro'); f.appendChild(seg);
      // uma vez: o dia (vem com o dia que está aberto na tela)
      const boxUnica = el('div', 'campo-extra');
      const dataUnica = campo(boxUnica, 'Dia', 'input', { type: 'date' }, ehDia(item.data) ? item.data : diaTela.home);
      boxUnica.appendChild(el('div', 'muted pequeno dica-campo', 'Dá para marcar como feita antes do dia, se você adiantar.'));
      f.appendChild(boxUnica);
      // semanal: um ou mais dias da semana
      const boxSemana = el('div', 'campo-extra');
      boxSemana.appendChild(el('span', 'rot-campo', 'Em quais dias'));
      const esc = el('div', 'escolhas dias-semana');
      SEMANA.forEach(([v, n]) => {
        const b = el('button', '', n); b.type = 'button'; b.setAttribute('aria-pressed', String(dias.includes(v)));
        b.onclick = () => {
          dias = dias.includes(v) ? dias.filter((x) => x !== v) : dias.concat(v);
          b.setAttribute('aria-pressed', String(dias.includes(v)));
        };
        esc.appendChild(b);
      });
      boxSemana.appendChild(esc); f.appendChild(boxSemana);
      // mensal: dia do mês
      const boxMes = el('div', 'campo-extra');
      const diaMes = campo(boxMes, 'Dia do mês', 'input', { type: 'number', inputmode: 'numeric', min: 1, max: 31, placeholder: 'ex.: 10' }, item.dia_mes || new Date().getDate());
      boxMes.appendChild(el('div', 'muted pequeno dica-campo', 'Nos meses sem esse dia (ex.: 31), a tarefa aparece no último dia do mês.'));
      f.appendChild(boxMes);
      function mostrarFreq() {
        boxUnica.classList.toggle('escondido', freq !== 'unica');
        boxSemana.classList.toggle('escondido', freq !== 'semanal');
        boxMes.classList.toggle('escondido', freq !== 'mensal');
      }
      mostrarFreq();
      const hora = campo(f, 'Hora (opcional)', 'input', { type: 'time' }, editar ? item.hora : HORA_PADRAO);
      const obs = campo(f, 'Observação (opcional)', 'input', { maxlength: 160, autocomplete: 'off' }, item.obs);
      let pausa = null;
      if (editar) {
        const l = el('label', 'linha-chave'); l.appendChild(el('span', '', 'Pausada'));
        pausa = el('input', 'chave'); pausa.type = 'checkbox'; pausa.checked = item.ativa === 'nao';
        l.appendChild(pausa); f.appendChild(l);
      }
      botoesForm(f, editar, () => {
        if (!confirm('Apagar a tarefa "' + item.titulo + '"? O histórico do que foi feito também sai.')) return;
        emLoteDe(() => {
          estado.conclusoes.filter((x) => x.tarefa_id === item.id).forEach((x) => remover('Conclusoes', x.id));
          remover('Tarefas', item.id);
        });
        fecharFolha(); salvou('Tarefa apagada');
      });
      f.onsubmit = (e) => {
        e.preventDefault();
        const t = titulo.value.trim().replace(/\s+/g, ' ');
        if (!t) { avisar('Dê um nome à tarefa'); titulo.focus(); return; }
        const dm = Math.round(Number(diaMes.value));
        if (freq === 'semanal' && !dias.length) { avisar('Escolha pelo menos um dia da semana'); return; }
        if (freq === 'unica' && !ehDia(dataUnica.value)) { avisar('Escolha o dia da tarefa'); dataUnica.focus(); return; }
        if (freq === 'mensal' && !(dm >= 1 && dm <= 31)) { avisar('Dia do mês entre 1 e 31'); diaMes.focus(); return; }
        const novo = {
          id: editar ? item.id : novoId(), titulo: t, frequencia: freq,
          dias_semana: freq === 'semanal' ? dias.slice().sort().join(',') : '', dia_mes: freq === 'mensal' ? dm : '',
          hora: ehHora(hora.value) ? hora.value : '', obs: obs.value.trim(),
          // criada olhando um dia passado: passa a contar desde aquele dia
          inicio: editar && ehDia(item.inicio) ? item.inicio : (diaTela.home < hoje() ? diaTela.home : hoje()), ativa: pausa && pausa.checked ? 'nao' : 'sim',
          registrado_em: new Date().toISOString(), prioridade: prio, data: freq === 'unica' ? dataUnica.value : '',
        };
        if (editar) substituirVarios('Tarefas', [novo]); else registrar('Tarefas', novo);
        fecharFolha(); salvou(editar ? 'Tarefa salva' : 'Tarefa criada');
      };
      c.appendChild(f);
      if (!editar) setTimeout(() => titulo.focus(), 80);
    });
  }
  $('l-novo').onclick = () => abrirLembrete();
  $('h-tarefa').onclick = () => abrirTarefa();
  $('t-nova').onclick = () => abrirTarefa();

  // uma linha da lista: círculo para marcar + texto (toque abre para editar) + hora
  // o = { titulo, detalhe, hora, feito, atrasado, marcar(), abrir() }
  function itemLinha(o) {
    const li = el('li', 'item' + (o.feito ? ' feito' : '') + (o.atrasado ? ' atrasado' : ''));
    const b = el('button', 'marcar'); b.type = 'button';
    b.setAttribute('aria-label', (o.feito ? 'Desmarcar ' : 'Marcar como feito: ') + o.titulo);
    b.innerHTML = '<svg><use href="#i-ok"/></svg>';
    b.onclick = (e) => { e.stopPropagation(); o.marcar(); };
    li.appendChild(b);
    const t = el('div', 'item-txt'); t.appendChild(el('span', 'ml', o.titulo));
    if (o.detalhe) t.appendChild(el('small', '', o.detalhe));
    li.appendChild(t);
    if (o.prioridade && o.prioridade !== 'media') li.appendChild(el('span', 'prio prio-' + o.prioridade, PRIORIDADES.find(([v]) => v === o.prioridade)[1]));
    if (o.hora) li.appendChild(el('span', 'quando', o.hora));
    if (o.alarme) {
      const a = el('button', 'alarme'); a.type = 'button'; a.setAttribute('aria-label', 'Criar alarme no Relógio');
      a.innerHTML = '<svg><use href="#i-alarme"/></svg>';
      a.onclick = (e) => { e.stopPropagation(); o.alarme(); };
      li.appendChild(a);
    }
    li.onclick = o.abrir;
    return li;
  }
  const linhaTarefa = (t, dia, extra) => itemLinha({
    titulo: t.titulo, hora: t.hora, feito: !!conclusaoDe(t, dia), prioridade: prioridadeDe(t),
    detalhe: [extra, t.obs].filter(Boolean).join(' · '),
    atrasado: String(extra || '').startsWith('não cumprida') || (dia === hoje() && !conclusaoDe(t, dia) && t.hora && t.hora < horaAgora()),
    marcar: () => marcarTarefa(t, dia), abrir: () => abrirTarefa(t),
  });
  const linhaLembrete = (l, extra) => itemLinha({
    titulo: l.titulo, hora: l.hora, feito: !!l.feito_em,
    alarme: l.despertador === 'sim' && !l.feito_em && ehHora(l.hora) ? () => criarAlarme(l) : null,
    detalhe: [extra, l.obs].filter(Boolean).join(' · '),
    atrasado: !l.feito_em && ehDia(l.dia) && (l.dia < hoje() || (l.dia === hoje() && l.hora && l.hora < horaAgora())),
    marcar: () => marcarLembrete(l), abrir: () => abrirLembrete(l),
  });
  const horaAgora = () => { const d = new Date(); return dd(d.getHours()) + ':' + dd(d.getMinutes()); };
  const porHora = (a, b) => (a.hora || '99') < (b.hora || '99') ? -1 : (a.hora || '99') > (b.hora || '99') ? 1 : 0;

  function grupo(box, titulo, linhas) {
    if (!linhas.length) return;
    box.appendChild(el('div', 'rotulo', titulo));
    const card = el('section', 'card card-lista'); const ul = el('ul');
    linhas.forEach((l) => ul.appendChild(l));
    card.appendChild(ul); box.appendChild(card);
  }

  // ---------- Seletor de dia (‹ data ›), como no G/inga, mas também para o futuro ----------
  function desenharSeletorDia(qual) {
    const box = document.querySelector('[data-dia-de="' + qual + '"]');
    box.innerHTML = '';
    const d = diaTela[qual];
    const ant = el('button', 'cinza quadradinho', '‹'); ant.type = 'button'; ant.setAttribute('aria-label', 'Dia anterior');
    ant.onclick = () => { diaTela[qual] = somaDias(d, -1); desenhar(); };
    const prox = el('button', 'cinza quadradinho', '›'); prox.type = 'button'; prox.setAttribute('aria-label', 'Próximo dia');
    prox.onclick = () => { diaTela[qual] = somaDias(d, 1); desenhar(); };
    const meio = el('label', 'dia-meio');
    const n = NOMES_DIA[dataDe(d).getDay()];
    const rel = d === hoje() ? 'Hoje' : d === somaDias(hoje(), -1) ? 'Ontem' : d === somaDias(hoje(), 1) ? 'Amanhã' : n.charAt(0).toUpperCase() + n.slice(1);
    meio.appendChild(el('b', '', rel + ', ' + dataDe(d).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '') + (d.slice(0, 4) !== hoje().slice(0, 4) ? ' de ' + d.slice(0, 4) : '')));
    const inp = el('input'); inp.type = 'date'; inp.value = d; inp.className = 'dia-escondido'; inp.setAttribute('aria-label', 'Escolher dia');
    inp.addEventListener('change', () => { if (inp.value) { diaTela[qual] = inp.value; desenhar(); } });
    meio.appendChild(inp);
    const linha = el('div', 'seletor-linha'); linha.appendChild(ant); linha.appendChild(meio); linha.appendChild(prox); box.appendChild(linha);
    if (d !== hoje()) {
      const volta = el('button', 'link centro-bloco voltar-hoje', 'Voltar para hoje'); volta.type = 'button';
      volta.onclick = () => { diaTela[qual] = hoje(); desenhar(); };
      box.appendChild(volta);
    }
  }

  // ---------- Tela inicial: tarefas do dia ----------
  // pendentes primeiro; entre elas, da mais urgente para a menos, e depois pela hora
  const ordemTarefa = (a, b) => (a.feito !== b.feito ? (a.feito ? 1 : -1) : porPrioridade(a.t, b.t) || porHora(a.t, b.t) || ordenarTitulo(a.t, b.t));
  const tarefasDoDia = (dia) => estado.tarefas.filter((t) => tarefaNoDia(t, dia)).map((t) => ({ t, feito: !!conclusaoDe(t, dia) })).sort(ordemTarefa);
  function desenharHome() {
    desenharSeletorDia('home');
    const h = hoje();
    const box = $('h-listas'); box.innerHTML = '';
    const tarefas = estado.tarefas;
    const temAlgo = tarefas.some((t) => t.ativa !== 'nao');
    const d = diaTela.home;

    if (d !== h) {
      // outro dia: as tarefas daquele dia. No passado, o que ficou sem marcar é "não cumprida";
      // no futuro, marcar = adiantar.
      const linhas = tarefasDoDia(d).map(({ t, feito }) => linhaTarefa(t, d, d < h && !feito ? 'não cumprida' : ''));
      if (linhas.length) grupo(box, d < h ? 'Tarefas do dia' : 'Tarefas do dia (marque para adiantar)', linhas);
      else { box.appendChild(el('div', 'rotulo', 'Tarefas do dia')); box.appendChild(el('p', 'muted pequeno nada-hoje', 'Nenhuma tarefa neste dia.')); }
      $('h-vazio').classList.add('escondido');
      return;
    }

    // Não cumpridas: tarefas dos últimos dias que passaram sem conclusão (mais antigas primeiro)
    const perdidas = [];
    for (let i = DIAS_NAO_CUMPRIDAS; i >= 1; i--) {
      const dia = somaDias(h, -i);
      tarefasDoDia(dia).filter((x) => !x.feito).forEach(({ t }) => perdidas.push(linhaTarefa(t, dia, 'não cumprida · ' + nomeDia(dia))));
    }
    const deHoje = tarefasDoDia(h).map(({ t }) => linhaTarefa(t, h));

    // Próximas: as que não são diárias, nos próximos dias (as diárias ficariam repetidas em todo dia)
    const futuras = [];
    for (let i = 1; i <= DIAS_PROXIMOS; i++) {
      const dia = somaDias(h, i);
      const doDia = tarefasDoDia(dia).filter((x) => x.t.frequencia !== 'diaria');
      if (doDia.length) { futuras.push(el('li', 'titulo-grupo', nomeDia(dia))); doDia.forEach(({ t }) => futuras.push(linhaTarefa(t, dia))); }
    }

    grupo(box, 'Não cumpridas', perdidas);
    if (deHoje.length) grupo(box, 'Hoje', deHoje);
    else if (temAlgo) { box.appendChild(el('div', 'rotulo', 'Hoje')); box.appendChild(el('p', 'muted pequeno nada-hoje', 'Nenhuma tarefa para hoje.')); }
    grupo(box, 'Próximas', futuras);
    $('h-vazio').classList.toggle('escondido', !!temAlgo || !!perdidas.length);
  }

  // ---------- Lembretes ----------
  function desenharLembretes() {
    desenharSeletorDia('lembretes');
    const h = hoje();
    const box = $('l-listas'); box.innerHTML = '';
    const d = diaTela.lembretes;
    const doDia = (dia) => estado.lembretes.filter((l) => l.dia === dia).sort((a, b) => (!!a.feito_em !== !!b.feito_em ? (a.feito_em ? 1 : -1) : porHora(a, b)));
    if (d !== h) {
      const linhas = doDia(d).map((l) => linhaLembrete(l));
      if (linhas.length) grupo(box, 'Lembretes do dia', linhas);
      else { box.appendChild(el('div', 'rotulo', 'Lembretes do dia')); box.appendChild(el('p', 'muted pequeno nada-hoje', 'Nenhum lembrete neste dia.')); }
      $('l-vazio').classList.add('escondido');
      return;
    }
    const pend = estado.lembretes.filter((l) => !l.feito_em);
    const porDiaHora = (a, b) => (a.dia !== b.dia ? (a.dia < b.dia ? -1 : 1) : porHora(a, b));
    const atrasados = pend.filter((l) => ehDia(l.dia) && l.dia < h).sort(porDiaHora).map((l) => linhaLembrete(l, nomeDia(l.dia)));
    // hoje: pendentes por hora; os concluídos hoje ficam riscados no fim
    const deHoje = doDia(h).map((l) => linhaLembrete(l));
    const proximos = []; let d0 = null;
    pend.filter((l) => ehDia(l.dia) && l.dia > h).sort(porDiaHora).forEach((l) => {
      if (l.dia !== d0) { d0 = l.dia; proximos.push(el('li', 'titulo-grupo', nomeDia(l.dia))); }
      proximos.push(linhaLembrete(l));
    });
    const semData = pend.filter((l) => !ehDia(l.dia)).sort(ordenarTitulo).map((l) => linhaLembrete(l));
    grupo(box, 'Atrasados', atrasados);
    grupo(box, 'Hoje', deHoje);
    grupo(box, 'Próximos', proximos);
    grupo(box, 'Sem data', semData);
    $('l-vazio').classList.toggle('escondido', !!box.children.length);
  }

  // ---------- Tela de tarefas ----------
  function desenharTarefas() {
    const ul = $('t-lista'); ul.innerHTML = '';
    const lista = estado.tarefas.slice().sort((a, b) => ((a.ativa === 'nao') - (b.ativa === 'nao')) || porPrioridade(a, b) || ordenarTitulo(a, b));
    $('t-rotulo').textContent = 'Suas tarefas' + (lista.length ? ' (' + lista.length + ')' : '');
    if (!lista.length) ul.appendChild(el('li', 'vazio', 'Nenhuma tarefa ainda. Crie uma para o que se repete.'));
    lista.forEach((t) => {
      const li = el('li', 'item-clica' + (t.ativa === 'nao' ? ' pausada' : ''));
      const tx = el('div', 'item-txt'); tx.appendChild(el('span', 'ml', t.titulo)); tx.appendChild(el('small', '', descreverTarefa(t)));
      li.appendChild(tx); li.appendChild(el('span', 'marca-escolha', '›'));
      li.onclick = () => abrirTarefa(t);
      ul.appendChild(li);
    });
  }

  // ---------- Lembretes concluídos ----------
  function desenharConcluidos() {
    const ul = $('c-lista'); ul.innerHTML = '';
    const lista = estado.lembretes.filter((l) => l.feito_em).sort((a, b) => (a.feito_em < b.feito_em ? 1 : -1)).slice(0, 50);
    if (!lista.length) ul.appendChild(el('li', 'vazio', 'Nenhum lembrete concluído ainda.'));
    lista.forEach((l) => ul.appendChild(linhaLembrete(l, 'feito em ' + new Date(l.feito_em).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }))));
  }

  // ---------- Perfil ----------
  function desenharPerfil() {
    const u = usuarioLocal();
    if (ehGoogle()) {
      $('conta-email').textContent = (conta && conta.email) || 'Conta Google';
      $('conta-onde').textContent = 'Seus dados ficam na planilha "' + (planilha && planilha.nome ? planilha.nome : NOME_PLANILHA) + '" do seu Google Drive.';
    } else {
      $('conta-email').textContent = (u ? u.nome : 'Usuário') + ' · sem conta';
      $('conta-onde').textContent = 'Seus dados ficam só neste aparelho. Se apagar o app ou os dados do navegador, eles se perdem: faça backup.';
    }
    const ult = Number(guardar.ler(chaveBackup(), 0));
    $('backup-info').textContent = (ult ? 'Último backup neste aparelho: ' + new Date(ult).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) + '.'
      : 'Você ainda não fez backup neste aparelho.') + ' Guarde o arquivo no iCloud, no Google Drive ou no seu e-mail. Ele não tem senha: quem abrir consegue ler.';
    $('btn-apagar-local').classList.toggle('escondido', !ehLocal());
    $('btn-sair').textContent = ehLocal() ? 'Sair (trocar de usuário)' : 'Sair';
    $('versao-app').textContent = 'Versão ' + VERSAO;
    dicaInstalar($('perfil-instalar'), ehLocal());
  }

  // ---------- Backup ----------
  // .json: backup completo, nas duas formas de entrar; pode ser restaurado aqui ou em outro aparelho (nucleo/backup.js).
  // .csv: cópia para abrir no Excel ou no Google Planilhas (separada por ";"). Não serve para restaurar.
  function montarCsv() {
    const cel = (v) => { const t = v === undefined || v === null ? '' : String(v); return /[;"\n\r]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
    const linhas = ['Guia - backup de ' + new Date().toLocaleString('pt-BR')];
    Object.keys(TABELAS).forEach((t) => {
      linhas.push('', '[' + t + ']', TABELAS[t].map(cel).join(';'));
      listaDe(t).forEach((i) => linhas.push(TABELAS[t].map((c) => cel(typeof i[c] === 'number' ? String(i[c]).replace('.', ',') : i[c])).join(';')));
    });
    return '﻿' + linhas.join('\r\n');
  }
  function montarJson() {
    const listas = {}; Object.keys(TABELAS).forEach((t) => { listas[t] = listaDe(t); });
    const u = usuarioLocal();
    return window.GuiaBackup.montar(listas, { versao: VERSAO, nome: u ? u.nome : (conta && conta.nome) || '' });
  }
  const chaveBackup = () => 'guia-backup-' + (ehLocal() ? sessao.id : 'google');

  async function compartilharArquivo(conteudo, nome, tipo) {
    const arq = new File([conteudo], nome, { type: tipo });
    if (navigator.canShare && navigator.canShare({ files: [arq] })) {
      try { await navigator.share({ files: [arq], title: 'Backup Guia' }); return true; } catch (e) { if (e.name === 'AbortError') return false; }
    }
    const a = el('a'); a.href = URL.createObjectURL(arq); a.download = arq.name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    return true;
  }

  async function fazerBackup() {
    const ok = await compartilharArquivo(await montarJson(), 'guia-backup-' + hoje() + '.json', 'application/json');
    if (ok) { guardar.gravar(chaveBackup(), Date.now()); avisar('Backup pronto'); desenhar(); atualizarStatus(); }
  }
  $('btn-backup').onclick = fazerBackup;
  $('btn-csv').onclick = async () => {
    if (await compartilharArquivo(montarCsv(), 'guia-dados-' + hoje() + '.csv', 'text/csv')) avisar('Cópia dos dados pronta');
  };

  // restaurar: no Perfil (troca os dados atuais) ou na tela de entrar (cria um usuário com os dados)
  let destinoImportar = null;
  function escolherArquivo(destino) { destinoImportar = destino; $('arq-importar').value = ''; $('arq-importar').click(); }
  $('arq-importar').addEventListener('change', async () => {
    const f = $('arq-importar').files[0]; if (!f) return;
    const b = await window.GuiaBackup.ler(await f.text(), TABELAS);
    if (b.erro) { avisar(b.erro, 6000); return; }
    if (destinoImportar === 'login') {
      const e = estadoVazio(); Object.keys(TABELAS).forEach((t) => { e[CHAVES[t]] = b.listas[t]; });
      prepararImportacaoNoLogin({ nome: b.nome, estado: e }); return;
    }
    abrirRestauracao(b);
  });

  // Google: só restaura com a planilha em dia, para comparar com o que está mesmo no Drive
  async function planilhaEmDia() {
    if (!ehGoogle()) return true;
    if (!navigator.onLine || !tokenValido()) { sincronizar(); return false; } // com o acesso vencido, renova ao fechar a janela
    for (let i = 0; sincronizando && i < 60; i++) await new Promise((r) => setTimeout(r, 500));
    await sincronizar();
    return !sincronizando && !ultimoErro && !estado.fila.length;
  }
  const NOMES_ABA = { Tarefas: 'Tarefas', Conclusoes: 'Tarefas marcadas como feitas', Lembretes: 'Lembretes' };
  function abrirRestauracao(b) {
    abrirFolha('Restaurar backup', (c) => {
      c.appendChild(el('p', 'muted pequeno', 'Backup' + (b.criado_em ? ' de ' + b.criado_em.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '') + (b.nome ? ' · ' + b.nome : '') +
        '. Ao restaurar, os dados de hoje são trocados pelos do arquivo' + (ehGoogle() ? ', aqui e na planilha do seu Google Drive.' : '.')));
      const ul = el('ul', 'lista'); ul.id = 'rb-contagem'; c.appendChild(ul);
      const contar = () => {
        ul.innerHTML = '';
        Object.keys(NOMES_ABA).forEach((t) => {
          const li = el('li'); const tx = el('div', 'item-txt'); tx.appendChild(el('span', 'ml', NOMES_ABA[t]));
          tx.appendChild(el('small', '', 'hoje: ' + listaDe(t).length + ' · no backup: ' + b.listas[t].length)); li.appendChild(tx); ul.appendChild(li);
        });
      };
      contar();
      const msg = el('p', 'msg');
      c.appendChild(el('p', 'muted pequeno', 'Primeiro guarde uma cópia do que você tem hoje. Se mudar de ideia, é só restaurar essa cópia.'));
      const b1 = el('button', 'cinza largo', '1. Guardar cópia dos dados de hoje'); b1.type = 'button'; b1.id = 'rb-copia';
      const b2 = el('button', 'primario largo espaco-cima', '2. Trocar pelos dados do backup'); b2.type = 'button'; b2.id = 'rb-trocar'; b2.disabled = true;
      const atuais = () => JSON.stringify(Object.keys(TABELAS).map(listaDe));
      let copiado = null; // como estavam os dados quando a cópia foi feita
      // sincroniza antes da cópia e de novo antes da troca: outro aparelho pode ter gravado algo nesse meio-tempo
      async function conferir() {
        b1.disabled = b2.disabled = true; msg.className = 'msg'; msg.textContent = ehGoogle() ? 'Conferindo a planilha no Drive…' : '';
        const emDia = await planilhaEmDia();
        if (!c.contains(b2)) return false; // fechou a janela enquanto conferia
        contar();
        if (!emDia) { msg.className = 'msg erro'; msg.textContent = 'Não consegui conferir a planilha no Drive. Nada foi mudado. Feche esta janela, espere o app sincronizar e tente de novo.'; return false; }
        msg.textContent = ''; b1.disabled = false; b2.disabled = copiado !== atuais();
        return true;
      }
      b1.onclick = async () => {
        const agora = atuais();
        if (!await compartilharArquivo(await montarJson(), 'guia-antes-de-restaurar-' + hoje() + '.json', 'application/json')) return;
        copiado = agora; b1.textContent = '✓ Cópia dos dados de hoje pronta'; b2.disabled = false;
      };
      b2.onclick = async () => {
        if (!await conferir()) return;
        if (copiado !== atuais()) { b1.textContent = '1. Guardar cópia dos dados de hoje'; msg.className = 'msg erro'; msg.textContent = 'Chegaram registros novos do Drive. Guarde a cópia de novo antes de trocar.'; return; }
        if (!confirm('Trocar os dados de hoje pelos do backup?')) return;
        aplicarBackup(b.listas);
        fecharFolha(); salvou('Backup restaurado');
      };
      c.appendChild(b1); c.appendChild(b2); c.appendChild(msg);
      conferir();
    });
  }
  // muda só o que é diferente; no Google, a fila leva as mudanças para a planilha
  function aplicarBackup(listas) {
    emLoteDe(() => Object.keys(TABELAS).forEach((t) => {
      const d = window.GuiaBackup.diferencas(listaDe(t), listas[t], TABELAS[t]);
      d.apagar.forEach((id) => remover(t, id));
      substituirVarios(t, d.trocar);
      d.incluir.forEach((x) => registrar(t, x));
    }));
  }
  $('btn-restaurar').onclick = () => escolherArquivo('perfil');
  $('btn-apagar-local').onclick = () => {
    const u = usuarioLocal(); if (!u) return;
    if (!confirm('Apagar TODOS os dados de ' + u.nome + ' deste aparelho? Isso não pode ser desfeito.')) return;
    if (!confirm('Tem certeza? Se não tiver backup, os dados serão perdidos.')) return;
    guardar.apagar(chaveDados()); guardar.apagar('guia-backup-' + u.id);
    locais = locais.filter((x) => x.id !== u.id); guardar.gravar(CHAVE_LOCAIS, locais);
    sair(); avisar('Dados apagados deste aparelho');
  };

  // ---------- Modo sem conta: lembrete de backup e dica de instalar ----------
  function desenharAlertaBackup() {
    const box = $('alerta-backup');
    let atrasado = false, ult = 0;
    if (ehLocal() && secao === 'home') {
      ult = Number(guardar.ler('guia-backup-' + sessao.id, 0));
      const u = usuarioLocal();
      const desde = ult || (u && u.criado_em ? Date.parse(u.criado_em) : Date.now());
      atrasado = Date.now() - desde > 7 * 86400000;
    }
    box.classList.toggle('escondido', !atrasado);
    if (!atrasado) return;
    box.innerHTML = '';
    box.appendChild(el('span', '', ult ? 'Seu último backup tem mais de 7 dias.' : 'Você ainda não fez backup dos seus dados.'));
    const b = el('button', 'link', 'Fazer backup'); b.type = 'button'; b.onclick = fazerBackup; box.appendChild(b);
  }
  const instalado = () => !!(navigator.standalone || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches));
  function dicaInstalar(box, mostrarSe) {
    if (!mostrarSe || instalado()) { box.classList.add('escondido'); return; }
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    box.innerHTML = '<b>Instale o app na tela de início.</b> Assim ele abre como um app e o aparelho guarda seus dados com mais segurança. ' +
      (ios ? 'No Safari, toque em <b>Compartilhar</b> e depois em <b>Adicionar à Tela de Início</b>.'
        : 'No Chrome, abra o menu <b>⋮</b> e toque em <b>Instalar app</b> (ou <b>Adicionar à tela inicial</b>).');
    box.classList.remove('escondido');
  }

  // ---------- Desenho geral ----------
  function desenhar() {
    if ($('tela-app').classList.contains('escondido')) return;
    desenharAlertaBackup();
    if (secao === 'home') desenharHome();
    else if (secao === 'lembretes') desenharLembretes();
    else if (secao === 'todas-tarefas') desenharTarefas();
    else if (secao === 'concluidos') desenharConcluidos();
    else if (secao === 'perfil') desenharPerfil();
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden || $('tela-app').classList.contains('escondido')) return;
    desenhar(); sincronizar();
  });
  window.addEventListener('online', sincronizar);
  window.addEventListener('offline', atualizarStatus);

  // ---------- Entrar sem conta (nome + PIN, dados só neste aparelho) ----------
  // O PIN só tranca a entrada neste aparelho (não criptografa os dados). Guardamos um resumo (hash) dele, nunca o PIN.
  async function resumoPin(sal, pin) {
    const txt = 'guia:' + sal + ':' + pin;
    if (window.crypto && crypto.subtle) {
      const b = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt)));
      return Array.from(b).map((x) => x.toString(16).padStart(2, '0')).join('');
    }
    let h = 5381; for (let i = 0; i < txt.length; i++) h = ((h * 33) ^ txt.charCodeAt(i)) >>> 0;
    return 'x' + h.toString(16);
  }
  let llModo = 'criar';       // 'criar' | 'entrar'
  let llEscolhido = null;     // usuário escolhido para entrar
  let importando = null;      // backup carregado na tela de entrar, esperando nome + PIN
  const msgLocal = (t, erro) => { $('msg-local').className = 'msg' + (erro ? ' erro' : ''); $('msg-local').textContent = t || ''; };

  function abrirLoginLocal(modo) {
    $('login-escolha').classList.add('escondido'); $('login-local').classList.remove('escondido');
    llModo = modo || (locais.length ? 'entrar' : 'criar');
    if (llModo === 'entrar' && !llEscolhido && locais.length === 1) llEscolhido = locais[0];
    desenharLoginLocal();
  }
  function desenharLoginLocal() {
    const criar = llModo === 'criar';
    $('ll-titulo').textContent = importando ? 'Restaurar backup' : criar ? 'Criar usuário neste aparelho' : 'Quem está usando?';
    const box = $('ll-contas'); box.innerHTML = '';
    box.classList.toggle('escondido', criar);
    if (!criar) locais.forEach((u) => {
      const b = el('button', '', u.nome); b.type = 'button'; b.setAttribute('aria-pressed', String(!!llEscolhido && llEscolhido.id === u.id));
      b.onclick = () => { llEscolhido = u; desenharLoginLocal(); $('ll-pin').focus(); };
      box.appendChild(b);
    });
    $('ll-rot-nome').classList.toggle('escondido', !criar);
    $('ll-rot-pin2').classList.toggle('escondido', !criar);
    $('ll-pin').closest('label').classList.toggle('escondido', !criar && !llEscolhido);
    $('ll-entrar').classList.toggle('escondido', !criar && !llEscolhido);
    $('ll-entrar').textContent = criar ? (importando ? 'Restaurar e entrar' : 'Criar e entrar') : 'Entrar';
    $('ll-alternar').classList.toggle('escondido', !!importando || (criar && !locais.length));
    $('ll-alternar').textContent = criar ? 'Já tenho usuário neste aparelho' : 'Criar outro usuário';
    $('ll-importar').classList.toggle('escondido', !!importando);
    $('ll-pin').value = ''; $('ll-pin2').value = '';
    dicaInstalar($('ll-instalar'), true);
  }
  function prepararImportacaoNoLogin(b) {
    importando = b; llModo = 'criar'; desenharLoginLocal();
    $('ll-nome').value = b.nome;
    msgLocal('Backup carregado' + (b.nome ? ' (' + b.nome + ')' : '') + '. Confirme o nome e crie um PIN para entrar.');
  }
  $('btn-local').onclick = () => { msgLocal(''); abrirLoginLocal(); };
  $('ll-alternar').onclick = () => { msgLocal(''); llEscolhido = null; abrirLoginLocal(llModo === 'criar' ? 'entrar' : 'criar'); };
  $('ll-importar').onclick = () => escolherArquivo('login');
  $('ll-voltar').onclick = () => {
    importando = null; llEscolhido = null; msgLocal('');
    $('login-local').classList.add('escondido'); $('login-escolha').classList.remove('escondido');
  };
  $('form-local').addEventListener('submit', async (e) => {
    e.preventDefault();
    const pin = $('ll-pin').value.trim();
    if (!/^\d{4,6}$/.test(pin)) { msgLocal('O PIN deve ter de 4 a 6 números.', true); $('ll-pin').focus(); return; }
    if (llModo === 'entrar') {
      if (!llEscolhido) return;
      if (await resumoPin(llEscolhido.sal, pin) !== llEscolhido.pin) { msgLocal('PIN incorreto.', true); $('ll-pin').value = ''; $('ll-pin').focus(); return; }
      entrarLocal(llEscolhido); return;
    }
    const nome = $('ll-nome').value.trim().replace(/\s+/g, ' ');
    if (nome.length < 2) { msgLocal('Digite seu nome.', true); $('ll-nome').focus(); return; }
    if (locais.some((u) => u.nome.toLowerCase() === nome.toLowerCase())) { msgLocal('Já existe um usuário com esse nome neste aparelho.', true); return; }
    if (pin !== $('ll-pin2').value.trim()) { msgLocal('Os dois PINs não são iguais.', true); $('ll-pin2').focus(); return; }
    const u = { id: novoId(), nome, sal: novoId(), criado_em: new Date().toISOString() };
    u.pin = await resumoPin(u.sal, pin);
    locais.push(u); guardar.gravar(CHAVE_LOCAIS, locais);
    if (importando) guardar.gravar('guia-local-' + u.id, importando.estado);
    importando = null;
    entrarLocal(u);
  });
  function entrarLocal(u) {
    definirSessao({ modo: 'local', id: u.id });
    llEscolhido = null; msgLocal(''); $('ll-nome').value = '';
    // pede ao navegador para não apagar os dados do app quando faltar espaço
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* */ }
    abrirApp();
  }

  // ---------- Mudar a forma de acesso (sem conta ↔ Google), a qualquer momento ----------
  // Sem conta → Google: confirma o PIN, entra no Google e o app junta os dados do aparelho aos do Drive.
  //   Depois que tudo subiu para o Drive, o usuário sem conta é apagado do aparelho.
  // Google → sem conta: o acesso ao Google tem de estar válido e sincronizado; a pessoa cria nome + PIN,
  //   os dados são copiados para o aparelho e o app sai do Google. A planilha continua no Drive.
  const CHAVE_MIGRAR = 'guia-migrar'; // { de: 'local', id, fase: 'copiar'|'enviar' } | { de: 'google', fase: 'confirmar' }
  const migracao = () => guardar.ler(CHAVE_MIGRAR, null);

  function continuarMigracao() {
    const m = migracao();
    if (!m || m.de !== 'local' || m.fase !== 'copiar' || !ehGoogle()) return;
    const dados = guardar.ler('guia-local-' + m.id, null);
    if (dados) {
      // junta por id: o que só existe no aparelho sobe; o que existe nos dois fica com a versão mais recente
      emLoteDe(() => Object.keys(TABELAS).forEach((t) => {
        const lista = dados[CHAVES[t]] || [];
        const atuais = {}; listaDe(t).forEach((x) => { atuais[x.id] = x; });
        const trocar = [];
        lista.forEach((x) => {
          if (!x || !x.id) return;
          const y = atuais[x.id];
          if (!y) registrar(t, x);
          else if (String(x.registrado_em || '') > String(y.registrado_em || '')) trocar.push(x);
        });
        if (trocar.length) substituirVarios(t, trocar);
      }));
    }
    guardar.gravar(CHAVE_MIGRAR, Object.assign({}, m, { fase: 'enviar' }));
  }
  // chamado depois de cada sincronização: quando a fila esvazia, os dados do aparelho já estão no Drive
  function concluirMigracao() {
    const m = migracao();
    if (!m || m.de !== 'local' || m.fase !== 'enviar' || !ehGoogle() || ultimoErro || estado.fila.length) return;
    guardar.apagar('guia-local-' + m.id); guardar.apagar('guia-backup-' + m.id);
    locais = locais.filter((x) => x.id !== m.id); guardar.gravar(CHAVE_LOCAIS, locais);
    guardar.apagar(CHAVE_MIGRAR);
    avisar('Pronto! Seus dados agora ficam no seu Google Drive.');
  }

  function abrirTrocaAcesso() {
    abrirFolha('Forma de acesso', (c) => {
      const u = usuarioLocal();
      const atual = el('div', 'acesso-atual');
      atual.appendChild(el('small', 'muted', 'Hoje você usa'));
      atual.appendChild(el('b', '', ehGoogle() ? 'Conta Google' + (conta && conta.email ? ' · ' + conta.email : '') : 'Sem conta, neste aparelho' + (u ? ' · ' + u.nome : '')));
      atual.appendChild(el('small', 'muted', ehGoogle() ? 'Dados na planilha do seu Google Drive, em qualquer aparelho.' : 'Dados só neste aparelho, protegidos pelo seu PIN.'));
      c.appendChild(atual);
      if (ehLocal()) montarLocalParaGoogle(c, u); else montarGoogleParaLocal(c);
      if (emBoasVindas) {
        // ainda no primeiro acesso: dá para desistir e voltar à tela de entrar
        const v = el('button', 'link centro-bloco espaco-cima', ehLocal() ? 'Desistir deste usuário e voltar à tela de entrar' : 'Sair e voltar à tela de entrar'); v.type = 'button';
        v.onclick = () => {
          if (ehLocal()) {
            if (!confirm('Apagar o usuário ' + (u ? u.nome : '') + ' que você acabou de criar e voltar à tela de entrar?')) return;
            guardar.apagar(chaveDados()); locais = locais.filter((x) => !u || x.id !== u.id); guardar.gravar(CHAVE_LOCAIS, locais);
          }
          fecharFolha(); emBoasVindas = false; sair();
        };
        c.appendChild(v);
      }
    });
  }

  const ICONE_GOOGLE = '<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.8 6C12.3 13.6 17.6 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 7l7.5 5.8c4.4-4 6.8-10 6.8-17.3z"/><path fill="#FBBC05" d="M10.4 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.8-6C1 16.6 0 20.2 0 24s1 7.4 2.6 10.7l7.8-6z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.4 0-11.7-4.1-13.6-9.8l-7.8 6C6.6 42.6 14.6 48 24 48z"/></svg>';

  function montarLocalParaGoogle(c, u) {
    c.appendChild(el('div', 'sub-rotulo', 'Passar para a conta Google'));
    if (!temGoogle) { c.appendChild(el('p', 'muted pequeno', 'Esta instalação do app não tem a entrada com Google configurada.')); return; }
    c.appendChild(el('p', 'muted pequeno', 'Seus dados vão para uma planilha no seu Google Drive e você passa a entrar de qualquer aparelho. ' +
      'O que você já registrou aqui é levado junto; depois que tudo chegar ao Drive, o usuário sem conta sai deste aparelho.'));
    const f = el('form', 'formulario');
    const l = el('label', '', 'Para confirmar, digite seu PIN'); const i = el('input'); i.type = 'password'; i.inputMode = 'numeric'; i.maxLength = 6; i.autocomplete = 'off'; i.placeholder = '••••';
    l.appendChild(i); f.appendChild(l);
    const msg = el('p', 'msg erro'); f.appendChild(msg);
    const b = el('button', 'google'); b.type = 'submit';
    b.innerHTML = ICONE_GOOGLE + ' Confirmar e entrar com Google';
    f.appendChild(b);
    f.onsubmit = async (e) => {
      e.preventDefault();
      if (!u) return;
      if (!navigator.onLine) { msg.textContent = 'Precisa de internet para entrar no Google.'; return; }
      if (await resumoPin(u.sal, i.value.trim()) !== u.pin) { msg.textContent = 'PIN incorreto.'; i.value = ''; i.focus(); return; }
      salvarEstado();
      guardar.gravar(CHAVE_MIGRAR, { de: 'local', id: u.id, fase: 'copiar', em: Date.now() });
      // começa limpo do lado do Google neste aparelho
      token = null; conta = null; [CHAVE_TOKEN, CHAVE_CONTA, 'guia-dados', 'guia-planilha', 'guia-renovou', 'guia-sinc'].forEach(guardar.apagar);
      msg.className = 'msg'; msg.textContent = 'Abrindo o Google…';
      irParaGoogle(false);
    };
    c.appendChild(f);
    setTimeout(() => i.focus(), 80);
  }

  function montarGoogleParaLocal(c) {
    c.appendChild(el('div', 'sub-rotulo', 'Passar a usar sem conta, só neste aparelho'));
    c.appendChild(el('p', 'muted pequeno', 'Seus dados são copiados para este aparelho e o app sai da sua conta Google. ' +
      'A planilha continua no seu Drive (você pode apagá-la lá, se quiser). Sem conta, os dados ficam só neste aparelho: faça backups.'));
    const box = el('div'); c.appendChild(box);
    const pronto = () => ehGoogle() && tokenValido() && navigator.onLine && !estado.fila.length && !ultimoErro && !sincronizando;
    function desenharPasso() {
      box.innerHTML = '';
      if (!navigator.onLine) { box.appendChild(el('p', 'msg erro', 'Conecte-se à internet: antes de trocar, o app confere que tudo está no Drive.')); return; }
      if (!tokenValido()) {
        box.appendChild(el('p', 'muted pequeno', 'Para sua segurança, confirme que é você entrando no Google de novo.'));
        const b = el('button', 'google', 'Confirmar no Google'); b.type = 'button';
        b.onclick = () => { guardar.gravar(CHAVE_MIGRAR, { de: 'google', fase: 'confirmar', em: Date.now() }); guardar.apagar('guia-renovou'); irParaGoogle(false); };
        box.appendChild(b); return;
      }
      if (!pronto()) {
        const aberta = () => !$('folha').classList.contains('escondido') && box.isConnected;
        if (ultimoErro && !sincronizando) {
          box.appendChild(el('p', 'msg erro', ultimoErro));
          const b = el('button', 'cinza largo', 'Tentar de novo'); b.type = 'button';
          b.onclick = () => { ultimoErro = ''; box.innerHTML = ''; box.appendChild(el('p', 'muted pequeno', 'Conferindo se está tudo salvo no Drive…')); sincronizar().then(() => { if (aberta()) desenharPasso(); }); };
          box.appendChild(b); return;
        }
        box.appendChild(el('p', 'muted pequeno', 'Conferindo se está tudo salvo no Drive…'));
        if (sincronizando) setTimeout(() => { if (aberta()) desenharPasso(); }, 700);
        else sincronizar().then(() => { if (aberta()) desenharPasso(); });
        return;
      }
      const f = el('form', 'formulario');
      const ln = el('label', '', 'Seu nome'); const n = el('input'); n.maxLength = 40; n.value = ((conta && conta.nome) || '').split(' ')[0]; n.autocomplete = 'off'; ln.appendChild(n); f.appendChild(ln);
      const lp = el('label', '', 'Crie um PIN (4 a 6 números)'); const p1 = el('input'); p1.type = 'password'; p1.inputMode = 'numeric'; p1.maxLength = 6; p1.autocomplete = 'off'; p1.placeholder = '••••'; lp.appendChild(p1); f.appendChild(lp);
      const lp2 = el('label', '', 'Repita o PIN'); const p2 = el('input'); p2.type = 'password'; p2.inputMode = 'numeric'; p2.maxLength = 6; p2.autocomplete = 'off'; p2.placeholder = '••••'; lp2.appendChild(p2); f.appendChild(lp2);
      const msg = el('p', 'msg erro'); f.appendChild(msg);
      const b = el('button', 'primario largo', 'Copiar para este aparelho e sair do Google'); b.type = 'submit'; f.appendChild(b);
      f.onsubmit = async (e) => {
        e.preventDefault();
        const nome = n.value.trim().replace(/\s+/g, ' ');
        if (nome.length < 2) { msg.textContent = 'Digite seu nome.'; n.focus(); return; }
        if (locais.some((x) => x.nome.toLowerCase() === nome.toLowerCase())) { msg.textContent = 'Já existe um usuário com esse nome neste aparelho.'; n.focus(); return; }
        if (!/^\d{4,6}$/.test(p1.value.trim())) { msg.textContent = 'O PIN deve ter de 4 a 6 números.'; p1.focus(); return; }
        if (p1.value.trim() !== p2.value.trim()) { msg.textContent = 'Os dois PINs não são iguais.'; p2.focus(); return; }
        if (!pronto()) { desenharPasso(); return; }
        const u = { id: novoId(), nome, sal: novoId(), criado_em: new Date().toISOString() };
        u.pin = await resumoPin(u.sal, p1.value.trim());
        const copia = estadoVazio();
        Object.values(CHAVES).forEach((k) => { copia[k] = JSON.parse(JSON.stringify(estado[k] || [])); });
        guardar.gravar('guia-local-' + u.id, copia);
        locais.push(u); guardar.gravar(CHAVE_LOCAIS, locais);
        // sai do Google (revoga o acesso e apaga a cópia do Google deste aparelho)
        if (token) fetch('https://oauth2.googleapis.com/revoke?token=' + encodeURIComponent(token.valor), { method: 'POST' }).catch(() => {});
        token = null; conta = null; planilha = null;
        [CHAVE_TOKEN, CHAVE_CONTA, 'guia-dados', 'guia-planilha', 'guia-renovou', 'guia-sinc', CHAVE_MIGRAR].forEach(guardar.apagar);
        fecharFolha(); emBoasVindas = false;
        entrarLocal(u);
        avisar('Pronto! Agora seus dados ficam só neste aparelho.');
      };
      box.appendChild(f);
    }
    desenharPasso();
  }
  $('btn-acesso').onclick = abrirTrocaAcesso;
  $('bv-acesso').onclick = abrirTrocaAcesso;

  // ---------- Boas-vindas (só no primeiro acesso) ----------
  let emBoasVindas = false;
  function abrirBoasVindas() {
    emBoasVindas = true;
    const u = usuarioLocal();
    const nome = ((u ? u.nome : (conta && conta.nome)) || '').split(' ')[0];
    $('bv-ola').textContent = nome ? 'Boas-vindas, ' + nome + '!' : 'Boas-vindas!';
    mostrar('boas-vindas');
  }
  $('bv-continuar').onclick = () => {
    definirPref('boas_vindas', new Date().toISOString());
    emBoasVindas = false;
    secao = 'home';
    entrarNoApp();
    avisar('Tudo pronto!');
  };

  // ---------- Abrir o app ----------
  async function abrirApp() {
    carregarEstado();
    const t = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'short' });
    $('data-hoje').textContent = t.charAt(0).toUpperCase() + t.slice(1);
    $('tela-app').classList.remove('carregando');
    // Google, primeira vez neste aparelho: traz os dados do Drive antes (a pessoa pode já ter usado em outro aparelho)
    const m = migracao();
    if (ehGoogle() && ((!pref('boas_vindas', '') && !guardar.ler('guia-sinc', 0)) || (m && m.de === 'local' && m.fase === 'copiar')) && navigator.onLine && tokenValido()) {
      mostrar('login');
      $('login-escolha').classList.remove('escondido'); $('login-local').classList.add('escondido');
      $('msg-login').className = 'msg'; $('msg-login').textContent = 'Carregando seus dados do Drive…';
      await sincronizar();
      $('msg-login').textContent = '';
    }
    if (!pref('boas_vindas', '')) { abrirBoasVindas(); return; }
    entrarNoApp();
    // voltou do Google para confirmar a troca para "sem conta": continua de onde parou
    if (ehGoogle() && m && m.de === 'google') { guardar.apagar(CHAVE_MIGRAR); irPara('perfil'); abrirTrocaAcesso(); }
  }
  function entrarNoApp() {
    mostrar('app');
    irPara(secao); atualizarStatus(); sincronizar();
  }

  // ---------- Início ----------
  (function iniciar() {
    if (!temGoogle) { ['btn-google', 'txt-google', 'ou-google'].forEach((id) => $(id).classList.add('escondido')); }
    const ret = temGoogle ? lerRetornoDoGoogle() : null;
    if (ret && ret.ok) { definirSessao({ modo: 'google' }); guardar.apagar('guia-renovou'); }
    if (ret && ret.erro) {
      const mg = migracao();
      if (mg && mg.de === 'local' && locais.some((x) => x.id === mg.id)) {
        // desistiu de passar para o Google: continua sem conta, como estava
        guardar.apagar(CHAVE_MIGRAR); definirSessao({ modo: 'local', id: mg.id }); abrirApp();
        avisar('Você continua sem conta, neste aparelho.'); return;
      }
      if (mg && mg.de === 'google') guardar.apagar(CHAVE_MIGRAR);
      const jaEntrou = ehGoogle() && !!conta;
      if (jaEntrou && (ret.erro === 'interaction_required' || ret.erro === 'login_required' || ret.erro === 'consent_required')) {
        ultimoErro = 'Toque em "Sincronizar" para entrar de novo no Google.';
        abrirApp(); return;
      }
      if (jaEntrou && ret.erro === 'access_denied') { abrirApp(); return; }
      if (!jaEntrou) definirSessao(null);
      mostrar('login');
      $('msg-login').className = 'msg erro';
      $('msg-login').textContent = ret.erro === 'access_denied' ? 'Você cancelou a entrada com o Google.'
        : ret.erro === 'sem_drive' ? 'Para guardar seus dados, marque a permissão do Google Drive ao entrar.'
        : 'Não foi possível entrar (' + ret.erro + '). Tente de novo.';
      return;
    }
    if (ehLocal() && !usuarioLocal()) definirSessao(null); // usuário apagado
    if (ehGoogle() && !temGoogle) definirSessao(null);
    if (ehLocal() || (ehGoogle() && (tokenValido() || conta))) { abrirApp(); return; }
    definirSessao(null);
    mostrar('login');
  })();

  // Menu de baixo: é um componente só, fora da área que rola, com a mesma altura em todas as páginas.
  // No app instalado do iPhone, o iOS às vezes deixa uma faixa no fim da tela fora da página.
  // Quando a faixa existe, o menu tira o espaço extra de baixo (conta feita só ao abrir ou girar a tela).
  function colarMenu() {
    const menu = document.querySelector('.menu');
    if (!menu) return;
    let faixa = 0;
    if (navigator.standalone && window.innerWidth < 700) {
      const retrato = window.matchMedia('(orientation: portrait)').matches;
      faixa = Math.round((retrato ? screen.height : screen.width) - window.innerHeight);
    }
    menu.classList.toggle('sem-folga', faixa > 1 && faixa < 120);
  }
  ['resize', 'orientationchange', 'pageshow', 'load'].forEach((ev) => window.addEventListener(ev, () => setTimeout(colarMenu, 60)));
  colarMenu();

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    // Atualização automática: procura versão nova ao abrir/voltar para o app e a cada 30 min.
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((reg) => {
      const procurar = () => reg.update().catch(() => {});
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') procurar(); });
      window.addEventListener('focus', procurar);
      setInterval(procurar, 30 * 60 * 1000);
    }).catch(() => {});
    let jaTinhaVersao = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (jaTinhaVersao) $('nova-versao').classList.remove('escondido');
      jaTinhaVersao = true;
    });
    $('nv-atualizar').addEventListener('click', () => location.reload());
  }
})();
