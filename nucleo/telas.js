/* Telas: linha de status, menu, troca de tela e a folha que sobe de baixo.
 *
 * Os arquivos dividem as mesmas variáveis e são carregados em ordem pelo index.html:
 * nucleo/backup.js, nucleo/dados.js, nucleo/drive.js, nucleo/telas.js, nucleo/inicio.js, modulos/guia.js, app.js.
 */
'use strict';

// ---------- Linha de status embaixo dos ícones do menu ----------
let salvoTxt = '';
let mostrandoSalvo = false;
let salvoTimer = null;
function salvou(txt) {
  terminouEdicao();
  const { ganho, nivel } = evolucao.conciliar();
  salvoTxt = (txt || '') + (ganho ? ' ' + (ganho > 0 ? '+' : '−') + Math.abs(ganho) + ' XP' : ''); mostrandoSalvo = true;
  clearTimeout(salvoTimer); salvoTimer = null;
  if (!ehGoogle()) salvoTimer = setTimeout(esconderSalvo, 3200);
  desenhar(); atualizarStatus(); sincronizar();
  if (nivel) festejarNivel(nivel);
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
// o Gênese é neutro (branco); a cor de um app só aparece nas telas dele
const TELAS_NEUTRAS = ['', 'inicio', 'metas', 'perfil'];
const corDaTela = (nome) => document.body.classList.toggle('neutro', TELAS_NEUTRAS.indexOf(nome) >= 0);
function mostrar(tela) {
  $('tela-login').classList.toggle('escondido', tela !== 'login');
  $('tela-boas-vindas').classList.toggle('escondido', tela !== 'boas-vindas');
  $('tela-app').classList.toggle('escondido', tela !== 'app');
  corDaTela(tela === 'app' ? secao : '');
  window.scrollTo(0, 0); $('conteudo').scrollTop = 0;
}
$('btn-google').onclick = () => { $('msg-login').className = 'msg'; $('msg-login').textContent = 'Abrindo o Google…'; irParaGoogle(false); };
$('btn-sair').onclick = () => {
  if (ehGoogle() && estado.fila.length && !confirm('Há ' + estado.fila.length + ' registro(s) que ainda não subiram para o Drive e serão perdidos. Sair mesmo assim?')) return;
  sair();
};

// módulos do Gênese: cada arquivo em modulos/ se apresenta aqui (o que ele precisa ter está em nucleo/inicio.js)
const MODULOS = [];
// nome: [título, ícone, tela pai (para o botão voltar), módulo]
const SECOES = {
  inicio: ['Início', 'genese'],
  metas: ['Metas', 'meta'],
  tarefas: ['Tarefas', 'logo', '', 'guia'],
  lembretes: ['Lembretes', 'logo', '', 'guia'],
  evolucao: ['Evolução', 'logo', '', 'guia'],
  'todas-tarefas': ['Todas as tarefas', 'tarefa', 'tarefas', 'guia'],
  concluidos: ['Concluídos', 'check', 'lembretes', 'guia'],
  perfil: ['Perfil', 'perfil'],
};
// a tela aberta vale enquanto o app está aberto (recarregar e ir ao Google voltam para ela); abrir de novo começa no Início
let secao = 'inicio';
try { const s = sessionStorage.getItem('guia-secao'); if (SECOES[s]) secao = s; } catch (e) { /* sem armazenamento */ }

function irPara(nome) {
  terminouEdicao();
  fecharFolha();
  if (nome !== secao && diaTela[nome] !== undefined) diaTela[nome] = hoje(); // entrou na tela: volta para hoje
  secao = SECOES[nome] ? nome : 'inicio';
  try { sessionStorage.setItem('guia-secao', secao); } catch (e) { /* sem armazenamento */ }
  corDaTela(secao);
  const [titulo, icone, pai, idModulo] = SECOES[secao];
  const modulo = MODULOS.find((m) => m.id === idModulo);
  document.querySelectorAll('[data-secao]').forEach((s) => s.classList.toggle('escondido', s.dataset.secao !== secao));
  document.querySelectorAll('nav [data-ir]').forEach((b) => {
    const ativo = b.dataset.aba === (idModulo || secao);
    b.classList.toggle('ativo', ativo);
    b.setAttribute('aria-current', ativo ? 'page' : 'false');
  });
  // abas do módulo: só nas telas principais dele (as de dentro têm o botão voltar)
  document.querySelectorAll('[data-abas]').forEach((s) => s.classList.toggle('escondido', s.dataset.abas !== idModulo || !!pai));
  document.querySelectorAll('[data-abas] [data-ir]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.ir === secao)));
  if (modulo && !pai) $('titulo-secao').innerHTML = modulo.marca;
  else $('titulo-secao').textContent = titulo;
  $('ic-secao').innerHTML = '<svg' + (icone === 'logo' || icone === 'genese' ? ' class="logo"' : '') + '><use href="#i-' + icone + '"/></svg>';
  $('voltar').classList.toggle('escondido', !pai);
  document.title = secao === 'inicio' ? 'Gênese' : titulo + ' · Gênese';
  $('conteudo').scrollTop = 0;
  desenhar();
}
document.querySelectorAll('[data-ir]').forEach((b) => { b.onclick = () => irPara(b.dataset.ir); });
$('voltar').onclick = () => irPara(SECOES[secao][2] || 'inicio');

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
