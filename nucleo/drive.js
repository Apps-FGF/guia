/* Google: login, planilha no Drive e sincronização. É o único arquivo que conversa com o Google.
 * Outro lugar para guardar os dados (ex.: OneDrive) entraria como um arquivo equivalente a este.
 *
 * Os arquivos dividem as mesmas variáveis e são carregados em ordem pelo index.html:
 * nucleo/backup.js, nucleo/dados.js, nucleo/drive.js, nucleo/telas.js, nucleo/inicio.js, modulos/guia.js, app.js.
 */
'use strict';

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

// a planilha mais antiga com esse nome, ou null
async function achaPlanilha(nome) {
  const q = "name='" + nome + "' and mimeType='application/vnd.google-apps.spreadsheet' and trashed=false";
  const r = await google(DRIVE + '?q=' + encodeURIComponent(q) + '&fields=files(id)&orderBy=createdTime&pageSize=1');
  return r.files && r.files.length ? r.files[0].id : null;
}

/* A planilha se chamava "Guia - dados" até a 1.17.0. Ela é renomeada no lugar: o id, as abas e as linhas continuam os mesmos,
 * e quem já está conectado, mesmo numa versão anterior, segue usando a mesma planilha, porque o app guarda o id dela.
 * Só um caso cria outra: entrar no Google, pela primeira vez, num aparelho que ainda abriu a versão anterior.
 * Quando esse aparelho atualiza, o que ele gravou passa para a planilha certa (a que já tem o nome novo). */
async function acertarNomeDaPlanilha() {
  if (planilha.nome !== NOME_PLANILHA_ANTIGO) return; // já trocado, ou a pessoa escolheu outro nome
  const certa = await achaPlanilha(NOME_PLANILHA);
  if (certa && certa !== planilha.id) { await passarParaPlanilha(certa); return; }
  try {
    await google(DRIVE + '/' + planilha.id + '?fields=id', { method: 'PATCH', body: { name: NOME_PLANILHA } });
    planilha.nome = NOME_PLANILHA; guardar.gravar('guia-planilha', planilha);
  } catch (e) { if (e.status === 401) throw e; console.error(e); } // é só o nome: sincroniza assim mesmo e tenta na próxima
}
// leva os dados da planilha em uso para outra. A de origem não é mudada nem apagada.
async function passarParaPlanilha(id) {
  const origem = planilha;
  await enviarFila(); await baixarTudo();
  const dados = JSON.parse(JSON.stringify(estado));
  try {
    await carregaAbas(id);
    guardar.gravar('guia-planilha', origem); // se o app fechar no meio, recomeça da origem
    await baixarTudo();
    juntarDados(dados); // entra na fila e sobe em seguida
    guardar.gravar('guia-planilha', planilha);
  } catch (e) { planilha = origem; guardar.gravar('guia-planilha', origem); throw e; }
}

async function achaOuCriaPlanilha() {
  if (planilha && planilha.id) {
    try { await carregaAbas(planilha.id); }
    catch (e) { if (e.status !== 404 && e.status !== 403) throw e; planilha = null; }
    if (planilha) { await acertarNomeDaPlanilha(); return; }
  }
  const achada = await achaPlanilha(NOME_PLANILHA) || await achaPlanilha(NOME_PLANILHA_ANTIGO);
  if (achada) { await carregaAbas(achada); await acertarNomeDaPlanilha(); return; }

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

// junta por id a uma cópia dos dados: o que só existe nela entra; no que existe nos dois, fica a versão mais recente
function juntarDados(dados) {
  emLoteDe(() => Object.keys(TABELAS).forEach((t) => {
    const atuais = {}; listaDe(t).forEach((x) => { atuais[x.id] = x; });
    const trocar = [];
    (dados[CHAVES[t]] || []).forEach((x) => {
      if (!x || !x.id) return;
      const y = atuais[x.id];
      if (!y) registrar(t, x);
      else if (String(x.registrado_em || '') > String(y.registrado_em || '')) trocar.push(x);
    });
    if (trocar.length) substituirVarios(t, trocar);
  }));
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
    dadosProntos();
    evolucao.conciliar(); // o que foi feito em outro aparelho também entra no histórico de XP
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
