/* Agenda, no G•uia: num dia só, tudo o que existe no app com data. Só lê e mostra; quem grava é a tela de cada coisa.
 *   tarefas    = as do G•uia
 *   metas      = as cadastradas e o que os módulos põem no dia (campo tarefas): treino do programa, conta que vence
 *   lembretes  = os do G•uia
 *   o resto    = o campo agenda de cada módulo, em MODULOS:
 *     agenda: { nome: 'Reuniões',      texto do filtro
 *       itens: (dia) => [{ titulo, hora, hora_fim, detalhe, feito, marcar, abrir, passou }] }
 *     hora e hora_fim: 'HH:MM' ou ''. Com marcar, a linha ganha o círculo; sem ele, é só um compromisso. passou apaga a linha.
 *     O que já vai em tarefas(dia) não se repete aqui.
 * No lugar do anel grande, cada dia da semana tem o seu anel. Os arquivos dividem as mesmas variáveis e são carregados em ordem pelo index.html.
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
    return x.marcar ? itemLinha(o) : linhaCompromisso(o);
  } })));
  return l.sort(porHora);
}
// quanto do que se marca já foi feito no dia: tarefas, metas e lembretes
function feitoNoDia(dia) {
  const l = tarefasDoDia(dia).concat(tarefasDosModulos(dia)).map((x) => x.feito).concat(metasQueContam(dia).map((x) => x.e.pronta), lembretesDoDia(dia).map((x) => !!x.feito_em));
  return { feitos: l.filter(Boolean).length, total: l.length };
}
const compromissosDoDia = (dia) => modulosDaAgenda().reduce((n, m) => n + m.agenda.itens(dia).length, 0);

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
  diasEntre(de, ate).forEach((dia) => {
    const comp = compromissosDoDia(dia); let col;
    if (mes) {
      // a tarefa de todo dia encheria o mês de pontos: aqui contam os lembretes e as tarefas que não são diárias
      const outros = lembretesDoDia(dia).length + tarefasDosModulos(dia).length + tarefasDoDia(dia).filter((x) => x.t.frequencia !== 'diaria').length;
      col = el('button', 'agd-dia' + (dia === h ? ' hoje' : '') + (dia.slice(0, 7) !== d.slice(0, 7) ? ' fora-do-mes' : ''), String(Number(dia.slice(8))));
      const p = el('span', 'agd-pontos'); if (comp) p.appendChild(el('i', 'cheio')); if (outros) p.appendChild(el('i')); col.appendChild(p);
      col.setAttribute('aria-label', nomeDia(dia) + ' ' + diaCurto(dia) + (comp ? ', com compromisso' : '') + (outros ? ', com tarefa, meta ou lembrete' : ''));
    } else {
      const f = feitoNoDia(dia);
      col = colunaDia('button', dia, f.feitos, f.total, (f.total ? f.feitos + ' de ' + f.total + ' feitos' : 'nada para fazer') + (comp ? ', com compromisso' : ''));
      const p = el('span', 'agd-pontos'); if (comp) p.appendChild(el('i', 'cheio')); col.appendChild(p);
    }
    col.type = 'button'; col.setAttribute('aria-pressed', String(dia === d)); col.onclick = () => escolherDia(dia); grade.appendChild(col);
  });
  box.appendChild(grade);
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
  if (d === h) grupoPerdidas(box, atrasadosDaAgenda(), ['atrasado', 'atrasados']);
  const itens = itensDaAgenda(d).filter((x) => filtroAgenda === 'tudo' || x.de === filtroAgenda);
  const comHora = itens.filter((x) => ehHora(x.hora)), semHora = itens.filter((x) => !ehHora(x.hora));
  const titulo = nomeDia(d) + (d === h || Math.abs(Math.round((dataDe(d) - dataDe(h)) / 86400000)) === 1 ? ', ' + diaCurto(d) : '');
  if (!itens.length) { box.appendChild(el('div', 'rotulo', titulo)); box.appendChild(el('p', 'muted pequeno nada-hoje', 'Nada neste dia. Toque no + para adicionar.')); }
  else { grupo(box, titulo, comHora.map((x) => x.linha())); grupo(box, comHora.length ? 'Sem hora' : titulo + ' · sem hora', semHora.map((x) => x.linha())); }
  if (d === h && (filtroAgenda === 'tudo' || filtroAgenda === 'lembretes')) {
    grupo(box, 'Lembretes sem data', estado.lembretes.filter((x) => !x.feito_em && !ehDia(x.dia)).sort(ordenarTitulo).map((x) => linhaLembrete(x)));
  }
}
