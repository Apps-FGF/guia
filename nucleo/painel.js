/* Painel: os resultados da pessoa ao longo do tempo. Só lê e mostra: nada é criado nem gravado aqui.
 *
 *   Início   = quanto do dia já foi
 *   Painel   = como está indo, nesta semana ou nas últimas 4, em abas (ABAS_PAINEL):
 *     Resultados = o que foi feito e as metas
 *     Game       = nível, XP, medalhas e histórico (nucleo/game.js)
 *     a evolução de cada módulo entra depois, como mais uma aba
 *   Metas    = criar, mudar e acompanhar cada meta
 * Como o Início, não conhece nenhum módulo por dentro: módulo novo em MODULOS e meta nova já aparecem.
 * Detalhes em docs/painel.md. Os arquivos dividem as mesmas variáveis e são carregados em ordem pelo index.html.
 */
'use strict';

const SEMANAS_NO_PAINEL = 4;
let periodoPainel = 'semana'; // semana | semanas
// aba nova: um item aqui e o bloco data-aba="id" no index.html
const ABAS_PAINEL = [{ id: 'resultados', nome: 'Resultados', desenhar: () => desenharResultados() }, { id: 'game', nome: 'Game', desenhar: () => desenharGame() }];
let abaPainel = 'resultados';
function abrirGame() { abaPainel = 'game'; irPara('painel'); }

// de segunda até hoje, nesta semana ou contando as 3 anteriores. Dia que ainda não chegou não entra na conta
const inicioDoPainel = () => somaDias(segundaDe(hoje()), periodoPainel === 'semana' ? 0 : -7 * (SEMANAS_NO_PAINEL - 1));
function diasEntre(de, ate) { const l = []; for (let d = de; d <= ate; d = somaDias(d, 1)) l.push(d); return l; }

// mudar o alvo cria outra versão da meta (campo seguinte); para a pessoa, continua sendo a mesma
function versoesDaMeta(m) {
  const l = [m]; let antes;
  while ((antes = estado.metas.find((x) => x.seguinte === l[l.length - 1].id)) && !l.includes(antes)) l.push(antes);
  return l;
}
/* { parte, texto } de uma meta no período, ou null se ela ainda não caiu em nenhum dia dele.
 * Por dia: em quantos dias foi cumprida. Por semana: quanto já foi, nesta semana, ou em quantas semanas foi cumprida.
 * Por mês: sempre quanto já foi neste mês, porque 4 semanas não fecham um mês. */
function metaNoPeriodo(m, dias) {
  const versoes = versoesDaMeta(m);
  const noDia = (d) => { for (const v of versoes) { const e = metaNoDia(v, d); if (e) return e; } return null; };
  const per = periodoDe(m);
  if (per.longo) {
    if (periodoPainel === 'semana' || m.periodo === 'mes') {
      const de = per.de(hoje()); const alvo = alvoDoPeriodo(m, de); const feito = somaEntre(m, de, per.ate(de));
      return { parte: feito / alvo, texto: deQuanto(m, feito, alvo) + ' ' + per.neste + (ehLimite(m) ? (feito > alvo ? ' · passou do limite' : '') : feito >= alvo ? ' · cumprida' : '') };
    }
    const semanas = {}; dias.forEach((d) => { const e = noDia(d); if (e && !(e.limite && e.aberta)) semanas[e.periodo.de] = e.periodo.cumprido; });
    const l = Object.values(semanas); const ok = l.filter(Boolean).length;
    return l.length ? { parte: ok / l.length, texto: 'cumprida em ' + ok + ' de ' + plural(l.length, 'semana', 'semanas') } : null;
  }
  const l = dias.map((d) => ({ d, e: noDia(d) })).filter((x) => x.e && !x.e.aberta); if (!l.length) return null;
  const ok = l.filter((x) => x.e.pronta).length; let media = '';
  if (m.tipo !== 'feito') {
    const fechados = l.filter((x) => x.d < hoje() || x.e.pronta); // hoje pela metade puxaria a média para baixo
    if (fechados.length) media = ' · média ' + valorMeta(m, Math.round(fechados.reduce((t, x) => t + x.e.feito, 0) / fechados.length)).replace(' ', '\u00a0');
  }
  return { parte: ok / l.length, texto: 'cumprida em ' + ok + ' de ' + plural(l.length, 'dia', 'dias') + media };
}

// linha que abre outra tela: desenho à esquerda, título e detalhe
function linhaPainel(desenho, titulo, detalhe, abrir, valor) {
  const b = el('button', 'area'); b.type = 'button'; b.appendChild(desenho);
  const t = el('span', 'item-txt'); t.appendChild(titulo); t.appendChild(el('small', '', detalhe)); b.appendChild(t);
  if (valor) b.appendChild(el('span', 'area-pct', valor));
  b.insertAdjacentHTML('beforeend', '<svg class="ic-seta" aria-hidden="true"><use href="#i-seta"/></svg>');
  b.onclick = abrir; return b;
}

// XP por dia (nesta semana) ou por semana (últimas 4). O valor fica em cima da barra
function graficoXp(de) {
  const h = hoje(); const semanal = periodoPainel === 'semanas'; const cols = [];
  for (let i = 0; i < (semanal ? SEMANAS_NO_PAINEL : 7); i++) {
    const d = somaDias(de, semanal ? i * 7 : i); const ate = semanal ? somaDias(d, 6) : d; const atual = d <= h && h <= ate;
    const nome = NOMES_DIA[dataDe(d).getDay()];
    cols.push({ v: evolucao.ganhoEntre(d, ate), atual, rotulo: semanal ? (atual ? 'esta' : diaCurto(d)) : (atual ? 'hoje' : nome.slice(0, 3)), nome: semanal ? 'Semana de ' + diaCurto(d) : nome });
  }
  const maior = Math.max(...cols.map((c) => c.v)); const box = el('div', 'xp-barras');
  cols.forEach((c) => {
    const col = el('div', 'xp-col' + (c.atual ? ' atual' : '')); col.setAttribute('role', 'img'); col.setAttribute('aria-label', c.nome + ': ' + numero(c.v) + ' XP');
    const area = el('div', 'xp-area'); const barra = el('i'); barra.style.height = (maior > 0 && c.v > 0 ? Math.max(3, 80 * c.v / maior) : 0) + '%';
    if (c.v) area.appendChild(el('span', '', numero(c.v)));
    area.appendChild(barra); col.appendChild(area); col.appendChild(el('small', '', c.rotulo)); box.appendChild(col);
  });
  return box;
}

function desenharPainel() {
  const abas = $('p-abas'); abas.innerHTML = ''; abas.appendChild(segmentado(ABAS_PAINEL.map((a) => [a.id, a.nome]), abaPainel, (v) => { abaPainel = v; desenharPainel(); }));
  document.querySelectorAll('[data-aba]').forEach((b) => b.classList.toggle('escondido', b.dataset.aba !== abaPainel));
  const per = $('p-periodo'); per.innerHTML = '';
  per.appendChild(segmentado([['semana', 'Esta semana'], ['semanas', SEMANAS_NO_PAINEL + ' semanas']], periodoPainel, (v) => { periodoPainel = v; desenharPainel(); }));
  ABAS_PAINEL.find((a) => a.id === abaPainel).desenhar();
}
function desenharResultados() {
  const de = inicioDoPainel(); const dias = diasEntre(de, hoje());

  // o que foi feito do planejado, por módulo
  const areas = MODULOS.map((m) => ({ m, dias: dias.map((d) => m.progresso(d)) }));
  areas.forEach((a) => { a.feitos = a.dias.reduce((t, p) => t + p.feitos, 0); a.total = a.dias.reduce((t, p) => t + p.total, 0); });
  const s = areas.reduce((t, a) => ({ feitos: t.feitos + a.feitos, total: t.total + a.total }), { feitos: 0, total: 0 });
  const topo = $('p-anel'); topo.innerHTML = '';
  topo.appendChild(anel(areas.map((a) => ({ id: a.m.id, valor: a.feitos })), s.total, 'grande', s.total ? [porCento(s), s.feitos + ' de ' + s.total] : ['Livre', 'nada planejado']));

  const planejados = dias.map((d, i) => areas.reduce((t, a) => ({ feitos: t.feitos + a.dias[i].feitos, total: t.total + a.dias[i].total }), { feitos: 0, total: 0 })).filter((p) => p.total);
  const cumpridas = dias.flatMap((d) => metasQueContam(d)).reduce((t, { e }) => ({ feitos: t.feitos + (e.pronta ? 1 : 0), total: t.total + 1 }), { feitos: 0, total: 0 });
  const nums = $('p-nums'); nums.innerHTML = '';
  [[planejados.length ? planejados.filter((p) => p.feitos === p.total).length + ' de ' + planejados.length : '–', 'dias com tudo feito'], [cumpridas.total ? cumpridas.feitos + ' de ' + cumpridas.total : '–', 'metas do dia cumpridas']].forEach(([v, n]) => {
    const c = el('div'); c.appendChild(el('b', '', v)); c.appendChild(el('small', 'muted', n)); nums.appendChild(c);
  });

  const lista = $('p-areas'); lista.innerHTML = '';
  areas.forEach((a) => {
    const marca = el('b'); marca.innerHTML = a.m.marca; const logo = el('span', 'p-logo');
    logo.innerHTML = '<svg class="logo" aria-hidden="true"><use href="#i-' + a.m.icone + '"/></svg>';
    const l = linhaPainel(logo, marca, a.total ? a.feitos + ' de ' + a.total + (a.feitos === 1 ? ' feito' : ' feitos') : 'nada planejado', () => irPara(a.m.tela), porCento(a));
    l.classList.add('cor-' + a.m.id); lista.appendChild(l);
  });

  // metas em andamento
  const metas = $('p-metas'); metas.innerHTML = ''; const atuais = metasAtuais().filter(temFonte);
  atuais.forEach((m) => {
    const r = metaNoPeriodo(m, dias) || { parte: 0, texto: 'ainda sem dia desta meta no período' };
    const pct = Math.min(100, Math.floor(100 * r.parte));
    const l = linhaPainel(anel([{ valor: r.parte }], 1, 'selo', [pct + '%']), el('b', '', m.titulo), r.texto, () => irPara('metas'));
    l.classList.add('cor-' + moduloDaMeta(m), 'p-meta'); metas.appendChild(l);
  });
  // as que o módulo já traz prontas: o treino do programa, as contas do dia
  MODULOS.filter((m) => m.metaDoDia).forEach((m) => {
    const r = doDiaEntre(m, de, hoje()); if (!r.total) return;
    const l = linhaPainel(anel([{ valor: r.feitos }], r.total, 'selo', [porCento(r)]), el('b', '', m.metaDoDia.titulo()), r.feitos + ' de ' + r.total + ' até hoje', () => irPara('metas'));
    l.classList.add('cor-' + m.id, 'p-meta'); metas.appendChild(l);
  });
  if (!metas.children.length) {
    metas.appendChild(el('p', 'muted pequeno nada-hoje', 'Nenhuma meta em andamento. Crie uma para acompanhar o resultado aqui.'));
    const b = el('button', 'cinza largo', 'Ir para Metas'); b.type = 'button'; b.onclick = () => irPara('metas'); metas.appendChild(b);
  }
}
