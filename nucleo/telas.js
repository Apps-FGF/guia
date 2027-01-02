/* Telas: linha de status, menu, troca de tela e a folha que sobe de baixo.
 *
 * Os arquivos dividem as mesmas variáveis e são carregados em ordem pelo index.html:
 * nucleo/backup.js, nucleo/dados.js, nucleo/drive.js, nucleo/telas.js, nucleo/inicio.js, modulos/guia.js, app.js.
 */
'use strict';

// ---------- Etiqueta de status logo acima do menu ----------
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
const TELAS_NEUTRAS = ['', 'inicio', 'painel', 'metas', 'perfil'];
function corDaTela(nome) {
  document.body.classList.toggle('neutro', TELAS_NEUTRAS.indexOf(nome) >= 0);
  MODULOS.forEach((m) => document.body.classList.toggle('cor-' + m.id, !!SECOES[nome] && SECOES[nome][2] === m.id));
}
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
// nome: [título, tela pai (para o botão voltar), módulo, bloco do index.html (se não for o do mesmo nome)]
const SECOES = {
  inicio: ['Início'],
  painel: ['Painel'],
  metas: ['Metas'],
  tarefas: ['Tarefas', '', 'guia'],
  lembretes: ['Lembretes', '', 'guia'],
  agenda: ['Agenda', '', 'guia'],
  evolucao: ['Evolução', '', 'guia'],
  'todas-tarefas': ['Todas as tarefas', 'tarefas', 'guia'],
  concluidos: ['Concluídos', 'lembretes', 'guia'],
  hidratacao: ['Hidratação', '', 'ginga'],
  sono: ['Sono', '', 'ginga'],
  treino: ['Treino', '', 'ginga'],
  'tr-programas': ['Programas', 'treino', 'ginga'],
  'tr-modelos': ['Treinos salvos', 'treino', 'ginga'],
  'tr-exercicios': ['Exercícios', 'treino', 'ginga'],
  financas: ['Resumo', '', 'giro'],
  lancamentos: ['Lançamentos', '', 'giro'],
  faturas: ['Faturas', '', 'giro'],
  'giro-analise': ['Análise', '', 'giro'],
  'giro-importar': ['Importar fatura', 'faturas', 'giro'],
  'cad-conta': ['Contas', 'financas', 'giro', 'giro-cadastro'],
  'cad-cartao': ['Cartões', 'financas', 'giro', 'giro-cadastro'],
  'cad-categoria': ['Categorias', 'financas', 'giro', 'giro-cadastro'],
  'cad-fixa': ['Contas fixas', 'financas', 'giro', 'giro-cadastro'],
  suplementacao: ['Suplementação', '', 'gomo'],
  nutricao: ['Nutrição', '', 'gomo'],
  alimentos: ['Alimentos', 'nutricao', 'gomo'],
  repositorio: ['Repositório', '', 'grifo'],
  grifos: ['Todos os grifos', 'repositorio', 'grifo'],
  colecoes: ['Coleções', 'repositorio', 'grifo'],
  fontes: ['Fontes', 'repositorio', 'grifo'],
  colecao: ['Coleção', 'grifos', 'grifo'],
  pasta: ['Pasta', 'colecao', 'grifo'],
  biblioteca: ['Biblioteca', '', 'grifo'],
  reunioes: ['Reuniões', '', 'galera'],
  jogos: ['Jogos', '', 'galera'],
  perfil: ['Perfil'],
};
// tela do menu que fica acesa: a própria ou, nas telas de dentro, a de onde elas partem
const telaDoMenu = (nome) => (SECOES[nome][1] ? telaDoMenu(SECOES[nome][1]) : nome);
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
  const [titulo, pai, idModulo, bloco] = SECOES[secao];
  const modulo = MODULOS.find((m) => m.id === idModulo);
  document.querySelectorAll('[data-secao]').forEach((s) => s.classList.toggle('escondido', s.dataset.secao !== (bloco || secao)));
  document.querySelectorAll('nav [data-ir]').forEach((b) => {
    const ativo = b.dataset.ir === telaDoMenu(secao);
    b.classList.toggle('ativo', ativo);
    b.setAttribute('aria-current', ativo ? 'page' : 'false');
  });
  // no celular o menu mostra um grupo por vez: o da casa ou o do módulo aberto ("fora" só vale no celular)
  document.querySelectorAll('[data-menu]').forEach((g) => g.classList.toggle('fora', g.dataset.menu !== (idModulo || 'casa')));
  document.querySelector('.menu-volta').classList.toggle('fora', !idModulo);
  if (modulo && !pai) $('titulo-secao').innerHTML = modulo.marca;
  else $('titulo-secao').textContent = titulo;
  $('data-hoje').classList.toggle('escondido', secao !== 'inicio');
  // canto do topo: o + da tela do módulo (no Início, quem desenha ali é a evolução)
  const acao = $('topo-acao'); acao.innerHTML = '';
  const tela = modulo && modulo.telas.find((t) => t.id === secao);
  if (tela && tela.criar) {
    const b = el('button', 'primario redondo'); b.type = 'button'; b.setAttribute('aria-label', tela.criar[0]);
    b.innerHTML = '<svg><use href="#i-mais"/></svg>'; b.onclick = tela.criar[1]; acao.appendChild(b);
  }
  $('voltar').classList.toggle('escondido', !pai);
  document.title = secao === 'inicio' ? 'Gênese' : titulo + ' · Gênese';
  $('conteudo').scrollTop = 0;
  desenhar();
}
document.querySelectorAll('[data-ir]').forEach((b) => { b.onclick = () => irPara(b.dataset.ir); });
$('voltar').onclick = () => irPara(SECOES[secao][1] || 'inicio');

// grupo do menu de cada módulo, a partir de MODULOS[].telas. Chamado uma vez pelo app.js, depois que os módulos se apresentam.
function montarMenus() {
  MODULOS.forEach((m) => {
    const g = el('div', 'menu-grupo fora cor-' + m.id); g.dataset.menu = m.id;
    const nome = el('div', 'menu-modulo'); nome.innerHTML = m.marca; g.appendChild(nome);
    m.telas.forEach((t) => {
      const b = el('button'); b.type = 'button'; b.dataset.ir = t.id;
      b.innerHTML = '<svg><use href="#i-' + t.icone + '"/></svg>'; b.appendChild(el('span', '', t.nome));
      b.onclick = () => irPara(t.id); g.appendChild(b);
    });
    $('menu-status').before(g);
  });
}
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
