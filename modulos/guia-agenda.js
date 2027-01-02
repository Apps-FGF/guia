/* Agenda, no G•uia: num dia só, tudo o que existe no app com data. Só lê e mostra; quem grava é a tela de cada coisa.
 *   tarefas    = as do G•uia
 *   metas      = as cadastradas e o que os módulos põem no dia (campo tarefas): treino do programa, conta que vence
 *   lembretes  = os do G•uia
 *   o resto    = o campo agenda de cada módulo, em MODULOS:
 *     agenda: { nome: 'Reuniões',      texto do filtro
 *       itens: (dia) => [{ titulo, hora, hora_fim, detalhe, feito, marcar, abrir, passou }] }
 *     hora e hora_fim: 'HH:MM' ou ''. Com marcar, a linha ganha o círculo; sem ele, é só um compromisso. passou apaga a linha.
 *     O que já vai em tarefas(dia) não se repete aqui.
 * No lugar do anel grande, cada dia do calendário tem o seu, com as cores dos módulos. Os arquivos dividem as mesmas variáveis e são carregados em ordem pelo index.html.
 */
'use strict';

diaTela.agenda = hoje();
let vistaAgenda = 'semana'; // semana | mes
let filtroAgenda = 'tudo';  // tudo | tarefas | metas | lembretes | id do módulo

// uma linha sem círculo: acontece, não se marca. o = { titulo, detalhe, hora, passou, abrir }
function linhaCompromisso(o) {
  const li = el('li', 'item compromisso' + (o.passou ? ' passou' : ''));
  const t = el('button', 'item-txt'); t.type = 'button'; t.appendChild(el('span', 'ml', o.titulo)); if (o.detalhe) t.appendChild(el('small', '', o.detalhe));
  li.appendChild(t); if (o.hora) li.appendChild(el('span', 'quando', o.hora));
  li.onclick = o.abrir; return li;
}

const modulosDaAgenda = () => MODULOS.filter((m) => m.agenda);
// [{ de, hora, titulo, linha }]: o que a Agenda mostra num dia, já com a linha pronta para desenhar
function itensDaAgenda(dia) {
  const perdida = (feito) => (dia < hoje() && !feito ? 'não cumprida · ' : '');
  const l = [];
  tarefasDoDia(dia).forEach(({ t, feito }) => l.push({ de: 'tarefas', hora: t.hora, linha: () => linhaTarefa(t, dia, perdida(feito) + 'Tarefa') }));
  tarefasDosModulos(dia).forEach((x) => l.push({ de: 'metas', hora: x.hora, linha: () => linhaDoModulo(x, dia, 'Meta') }));
  metasDoDia(dia).forEach(({ m, e }) => l.push({ de: 'metas', hora: '', linha: () => linhaMeta(m, e, dia, 'Meta') }));
  lembretesDoDia(dia).forEach((x) => l.push({ de: 'lembretes', hora: x.hora, linha: () => linhaLembrete(x, 'Lembrete') }));
  modulosDaAgenda().forEach((m) => m.agenda.itens(dia).forEach((x) => l.push({ de: m.id, hora: x.hora, linha: () => {
    const o = Object.assign({}, x, { detalhe: [x.detalhe, x.hora_fim ? 'até ' + x.hora_fim : ''].filter(Boolean).join(' · ') });
    const li = x.marcar ? itemLinha(o) : linhaCompromisso(o); li.dataset.modulo = m.id; return li;
  } })));
  return l.sort(porHora);
}
// o que cada módulo tem no dia, para o anel do calendário: [{ m, feitos, total }], na ordem de MODULOS.
// A tarefa de todo dia e as metas encheriam o mês de cor: ficam só na lista. Compromisso que já passou conta como feito
function modulosNoDia(dia) {
  return MODULOS.map((m) => {
    const l = (m.tarefas ? m.tarefas(dia) : []).concat(m.agenda ? m.agenda.itens(dia) : []).map((x) => !!(x.feito || x.passou))
      .concat(m.id === 'guia' ? tarefasDoDia(dia).filter((x) => x.t.frequencia !== 'diaria').map((x) => x.feito).concat(lembretesDoDia(dia).map((x) => !!x.feito_em)) : []);
    return { m, feitos: l.filter(Boolean).length, total: l.length };
  }).filter((x) => x.total);
}
const nomeNaLegenda = (m) => m.legenda || (m.agenda ? m.agenda.nome : m.nome);
// o anel de um dia: um pedaço igual para cada módulo, na cor dele. Cor forte = feito; apagada = previsto
function anelDosModulos(dia, partes) {
  const tam = 100 / (partes.length || 1), vao = partes.length > 1 ? 5 : 0; let arcos = '';
  partes.forEach((p, i) => {
    const arco = (n, cls) => '<circle class="cor-' + p.m.id + cls + '" cx="50" cy="50" r="45" pathLength="100" stroke-dasharray="' + n.toFixed(2) + ' 200" stroke-dashoffset="' + (-(i * tam + vao / 2)).toFixed(2) + '"/>';
    arcos += arco(tam - vao, ' previsto') + (p.feitos ? arco((tam - vao) * p.feitos / p.total, '') : '');
  });
  const box = el('div', 'anel mini'); box.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true">' + arcos + '</svg>';
  const n = el('div', 'anel-n'); n.appendChild(el('b', '', String(Number(dia.slice(8))))); box.appendChild(n); return box;
}
// a barra na cor do módulo, em cada linha da lista. A linha diz de qual módulo é em data-modulo; sem isso, é do G•uia
function comCor(li) {
  li.classList.add('cor-' + (li.dataset.modulo || 'guia')); li.insertBefore(el('span', 'faixa'), li.firstChild); return li;
}

// o que já passou e ficou sem fazer
function atrasadosDaAgenda() {
  const h = hoje(); const l = [];
  const ver = (x) => filtroAgenda === 'tudo' || filtroAgenda === x;
  if (ver('tarefas') || ver('metas')) {
    for (let i = DIAS_NAO_CUMPRIDAS; i >= 1; i--) {
      const dia = somaDias(h, -i);
      if (ver('metas')) tarefasDosModulos(dia).filter((x) => !x.feito).forEach((x) => l.push(linhaDoModulo(x, dia, nomeDia(dia))));
      if (ver('tarefas')) tarefasDoDia(dia).filter((x) => !x.feito).forEach(({ t }) => l.push(linhaTarefa(t, dia, 'não cumprida · ' + nomeDia(dia))));
    }
    if (ver('metas')) linhasMetasPerdidas().forEach((x) => l.push(x));
  }
  if (ver('lembretes')) {
    estado.lembretes.filter((x) => !x.feito_em && ehDia(x.dia) && x.dia < h).sort((a, b) => (a.dia !== b.dia ? (a.dia < b.dia ? -1 : 1) : porHora(a, b)))
      .forEach((x) => l.push(linhaLembrete(x, 'Lembrete · ' + nomeDia(x.dia))));
  }
  return l;
}

function criarNaAgenda() {
  const dia = diaTela.agenda;
  abrirFolha('Adicionar em ' + nomeDia(dia).toLowerCase(), (c) => {
    const ul = el('ul', 'rp-organizar');
    [['tarefa', 'Tarefa', () => { diaTela.tarefas = dia; abrirTarefa(); }], ['lembrete', 'Lembrete', () => { diaTela.lembretes = dia; abrirLembrete(); }],
      ['calendario', 'Reunião', () => abrirReuniao(null, dia)]].forEach(([icone, nome, abrir]) => {
      const li = el('li'); const b = el('button'); b.type = 'button';
      b.innerHTML = '<svg><use href="#i-' + icone + '"/></svg><span>' + nome + '</span><svg class="ic-seta"><use href="#i-seta"/></svg>';
      b.onclick = abrir; li.appendChild(b); ul.appendChild(li);
    });
    c.appendChild(ul);
  });
}

// ---------- Tela ----------
const escolherDia = (d) => { diaTela.agenda = d; desenhar(); };
function desenharCalendario() {
  const d = diaTela.agenda, h = hoje(), mes = vistaAgenda === 'mes';
  const box = $('agd-cal'); box.innerHTML = '';
  const andar = (n) => {
    if (!mes) { escolherDia(somaDias(d, 7 * n)); return; }
    const ym = somaMes(d.slice(0, 7), n); const ultimo = Number(fimDoMes(ym + '-01').slice(8)); escolherDia(ym + '-' + dd(Math.min(Number(d.slice(8)), ultimo)));
  };
  const seta = (txt, n, nome) => { const b = el('button', 'cinza quadradinho', txt); b.type = 'button'; b.setAttribute('aria-label', nome); b.onclick = () => andar(n); return b; };
  const topo = el('div', 'seletor-linha'); topo.appendChild(seta('‹', -1, mes ? 'Mês anterior' : 'Semana anterior'));
  const meio = el('label', 'dia-meio'); meio.appendChild(el('b', '', nomeMes(d.slice(0, 7))));
  const inp = el('input', 'dia-escondido'); inp.type = 'date'; inp.value = d; inp.setAttribute('aria-label', 'Escolher dia');
  inp.addEventListener('change', () => { if (inp.value) escolherDia(inp.value); });
  meio.appendChild(inp); topo.appendChild(meio); topo.appendChild(seta('›', 1, mes ? 'Próximo mês' : 'Próxima semana')); box.appendChild(topo);

  const de = segundaDe(mes ? d.slice(0, 8) + '01' : d); const ate = mes ? somaDias(segundaDe(fimDoMes(d)), 6) : somaDias(de, 6);
  const grade = el('div', mes ? 'agd-mes' : 'semana agd-semana');
  if (mes) ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'].forEach((n) => grade.appendChild(el('small', '', n)));
  const naTela = [];
  diasEntre(de, ate).forEach((dia) => {
    const partes = modulosNoDia(dia); let col;
    partes.forEach((p) => { if (!naTela.includes(p.m)) naTela.push(p.m); });
    const descricao = partes.map((p) => nomeNaLegenda(p.m) + ' ' + p.feitos + ' de ' + p.total).join(', ') || 'nada marcado';
    if (mes) {
      col = el('button', 'agd-dia' + (dia === h ? ' hoje' : '') + (dia.slice(0, 7) !== d.slice(0, 7) ? ' fora-do-mes' : ''));
      col.appendChild(anelDosModulos(dia, partes)); col.setAttribute('aria-label', (nomeDia(dia).includes('/') ? nomeDia(dia) : nomeDia(dia) + ', ' + diaCurto(dia)) + ': ' + descricao);
    } else {
      col = colunaDia('button', dia, 0, 0, descricao); col.classList.remove('livre'); col.querySelector('.anel').replaceWith(anelDosModulos(dia, partes));
    }
    col.type = 'button'; col.setAttribute('aria-pressed', String(dia === d)); col.onclick = () => escolherDia(dia); grade.appendChild(col);
  });
  box.appendChild(grade);
  if (naTela.length) {
    const leg = el('div', 'agd-legenda');
    MODULOS.filter((m) => naTela.includes(m)).forEach((m) => { const s = el('span'); s.appendChild(el('i', 'cor-' + m.id)); s.appendChild(document.createTextNode(nomeNaLegenda(m))); leg.appendChild(s); });
    box.appendChild(leg);
  }
  const pe = el('div', 'agd-pe'); const lado = el('button', 'link', mes ? 'Ver a semana' : 'Ver o mês'); lado.type = 'button';
  lado.onclick = () => { vistaAgenda = mes ? 'semana' : 'mes'; desenharAgenda(); };
  if (d !== h) { const v = el('button', 'link', 'Voltar para hoje'); v.type = 'button'; v.onclick = () => escolherDia(h); pe.appendChild(v); }
  pe.appendChild(lado); box.appendChild(pe);
}
function desenharAgenda() {
  desenharCalendario();
  const d = diaTela.agenda, h = hoje();
  const filtros = $('agd-filtros'); filtros.innerHTML = '';
  [['tudo', 'Tudo'], ['tarefas', 'Tarefas'], ['metas', 'Metas'], ['lembretes', 'Lembretes']].concat(modulosDaAgenda().map((m) => [m.id, m.agenda.nome])).forEach(([v, n]) => {
    const b = el('button', '', n); b.type = 'button'; b.setAttribute('aria-pressed', String(filtroAgenda === v));
    b.onclick = () => { filtroAgenda = v; desenharAgenda(); }; filtros.appendChild(b);
  });
  const box = $('agd-dia-lista'); box.innerHTML = '';
  if (d === h) grupoPerdidas(box, atrasadosDaAgenda().map(comCor), ['atrasado', 'atrasados']);
  const itens = itensDaAgenda(d).filter((x) => filtroAgenda === 'tudo' || x.de === filtroAgenda);
  const comHora = itens.filter((x) => ehHora(x.hora)), semHora = itens.filter((x) => !ehHora(x.hora));
  const titulo = nomeDia(d) + (d === h || Math.abs(Math.round((dataDe(d) - dataDe(h)) / 86400000)) === 1 ? ', ' + diaCurto(d) : '');
  if (!itens.length) { box.appendChild(el('div', 'rotulo', titulo)); box.appendChild(el('p', 'muted pequeno nada-hoje', 'Nada neste dia. Toque no + para adicionar.')); }
  else { grupo(box, titulo, comHora.map((x) => comCor(x.linha()))); grupo(box, comHora.length ? 'Sem hora' : titulo + ' · sem hora', semHora.map((x) => comCor(x.linha()))); }
  if (d === h && (filtroAgenda === 'tudo' || filtroAgenda === 'lembretes')) {
    grupo(box, 'Lembretes sem data', estado.lembretes.filter((x) => !x.feito_em && !ehDia(x.dia)).sort(ordenarTitulo).map((x) => comCor(linhaLembrete(x))));
  }
}
