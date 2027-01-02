/* Início do Gênese: a abertura do app. Junta o dia de todos os módulos.
 *
 * O Início não conhece nenhum módulo por dentro. Cada módulo se apresenta em MODULOS (veja modulos/guia.js) com:
 *   id, nome, marca (HTML do nome), icone, area, tela (primeira tela do módulo)
 *   progresso(dia) -> { feitos, total }   o que foi planejado e feito num dia
 *                                         inclui as metas do próprio módulo: metasQueContam(dia, id)
 *   parte(dia)     -> 0 a 1 ou null       quanto do dia já foi, contando o que está pela metade (opcional; sem ele, vale feitos/total)
 *   avisos()       -> [{ texto, acao: [texto, função] }]   o que pede atenção, no alto do Início (opcional)
 *   resumo()       -> texto curto para a linha do módulo
 *   metas          -> metas possíveis com os registros do módulo (opcional; veja nucleo/metas.js)
 *   tarefas(dia)   -> [{ titulo, detalhe, feito, marcar, abrir }]   o que o módulo põe no dia, além das metas cadastradas (opcional): o treino do
 *                                         programa, a conta que vence. Aparece na Agenda e conta em progresso e parte do próprio módulo.
 *                                         Não vai para a tela Tarefas, que é só do que a pessoa cria nela
 *   metaDoDia      -> { titulo(), descricao(), periodo: semana | mes, tela, abre }   cartão pronto em Metas: fazer tudo o que veio em tarefas(dia) (opcional)
 *   agenda         -> { nome, itens(dia) }   compromissos com data, para a Agenda do G•uia (opcional; veja modulos/guia-agenda.js)
 *   legenda        -> nome do que o módulo põe na Agenda, na legenda do calendário (opcional; sem ele, vale agenda.nome ou o nome do módulo)
 *   perfilMudou()  -> roda quando os dados do Perfil mudam (opcional)
 *   dadosProntos() -> roda quando os dados estão em dia: depois de sincronizar ou, sem conta, ao abrir (opcional)
 *   telas          -> [{ id, nome, icone, criar: [texto, função] }]   menu do módulo (até 4); criar = o + do topo (opcional)
 * A cor do módulo vem da classe "cor-<id>" no styles.css. Na linha do Início vai só o símbolo, sem o G: #i-so-<id>, no index.html.
 *
 * O nível, no canto do topo, vem de desenharSeloNivel (nucleo/game.js).
 */
'use strict';

function saudacao() {
  const h = new Date().getHours(); const n = comoChamar(); // nucleo/perfil.js
  return (h < 5 ? 'Boa noite' : h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite') + (n ? ', ' + n : '');
}

// anel de progresso, o desenho que se repete no app todo.
// partes = [{ valor, id }]: cada módulo ocupa a sua parte, na sua cor (sem id, vale a cor da tela)
function anel(partes, total, cls, centro) {
  const cheias = partes.filter((p) => p.valor > 0);
  const vao = cheias.length > 1 ? 0.8 : 0; let antes = 0, arcos = '';
  cheias.forEach((p) => {
    const tam = 100 * Math.min(1, p.valor / total);
    arcos += '<circle' + (p.id ? ' class="cor-' + p.id + '"' : '') + ' cx="50" cy="50" r="45" pathLength="100" stroke="var(--accent-2)" stroke-dasharray="' + Math.max(0.5, tam - vao).toFixed(2) + ' 200" stroke-dashoffset="' + (-antes).toFixed(2) + '"/>';
    antes += tam;
  });
  const box = el('div', 'anel ' + (cls || ''));
  box.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="45" stroke="#ffffff1a"/>' + arcos + '</svg>';
  const n = el('div', 'anel-n'); n.appendChild(el('b', '', centro[0])); if (centro[1]) n.appendChild(el('small', '', centro[1])); box.appendChild(n);
  return box;
}
const porCento = (p) => (p.total ? Math.floor(100 * p.feitos / p.total) + '%' : '');
// o dia de um módulo no Início: { feitos, total, valor }. valor = feitos mais a parte do que está pela metade (meia meta de água = 0,5)
function diaDoModulo(m, dia) {
  const p = m.progresso(dia); const parte = m.parte ? m.parte(dia) : null;
  return { feitos: p.feitos, total: p.total, valor: parte === null ? p.feitos : parte * p.total };
}
const porCentoDoDia = (d) => (d.total ? Math.floor(100 * d.valor / d.total + 1e-6) + '%' : '');
const somaDosModulos = (dia) => MODULOS.map((m) => diaDoModulo(m, dia)).reduce((a, p) => ({ feitos: a.feitos + p.feitos, total: a.total + p.total, valor: a.valor + p.valor }), { feitos: 0, total: 0, valor: 0 });

function desenharDia() {
  const partes = MODULOS.map((m) => ({ id: m.id, valor: diaDoModulo(m, hoje()).valor }));
  const s = somaDosModulos(hoje());
  const topo = $('inicio-anel'); topo.innerHTML = '';
  topo.appendChild(anel(partes, s.total, 'enorme', !s.total ? ['Livre', 'nada marcado para hoje']
    : [porCentoDoDia(s), s.feitos === s.total ? 'tudo feito por hoje' : s.feitos + ' de ' + s.total + (s.feitos === 1 ? ' feito' : ' feitos')]));
}

// um dia da semana com o anel pequeno; tag = div ou button
function colunaDia(tag, dia, valor, total, descricao) {
  const eHoje = dia === hoje(); const nome = NOMES_DIA[dataDe(dia).getDay()];
  const col = el(tag, 'sem-dia' + (eHoje ? ' hoje' : '') + (total ? '' : ' livre'));
  col.setAttribute('aria-label', (eHoje ? 'Hoje' : nome) + ': ' + descricao);
  col.appendChild(el('span', '', eHoje ? 'hoje' : nome.slice(0, 3)));
  col.appendChild(anel([{ valor: total ? valor : 0 }], total, 'mini', [String(dataDe(dia).getDate())]));
  return col;
}
// últimos 7 dias: quanto do planejado foi feito em cada um. Dia sem nada planejado fica tracejado, não é falha.
function desenharSemana() {
  const box = $('inicio-semana'); box.innerHTML = '';
  for (let i = 6; i >= 0; i--) {
    const dia = somaDias(hoje(), -i); const s = somaDosModulos(dia);
    const col = colunaDia('div', dia, s.valor, s.total, s.total ? s.feitos + ' de ' + s.total : 'nada planejado'); col.setAttribute('role', 'img');
    box.appendChild(col);
  }
}

// uma linha por módulo: marca, resumo e quanto do dia dele já foi
function desenharAreas() {
  const box = $('inicio-areas'); box.innerHTML = ''; box.style.setProperty('--modulos', MODULOS.length); // a altura mínima depende de quantos são
  MODULOS.forEach((m) => {
    const b = el('button', 'area cor-' + m.id); b.type = 'button';
    b.innerHTML = '<svg class="logo" aria-hidden="true"><use href="#i-so-' + m.id + '"/></svg><span class="item-txt"><b>' + m.marca + '</b></span>';
    b.querySelector('.item-txt').appendChild(el('small', '', m.resumo()));
    b.appendChild(el('span', 'area-pct', porCentoDoDia(diaDoModulo(m, hoje()))));
    b.insertAdjacentHTML('beforeend', '<svg class="ic-seta" aria-hidden="true"><use href="#i-seta"/></svg>');
    b.onclick = () => irPara(m.tela); box.appendChild(b);
  });
}

const dadosProntos = () => MODULOS.forEach((m) => { if (m.dadosProntos) m.dadosProntos(); });

function desenharAvisos(box, avisos) {
  box.innerHTML = '';
  avisos.forEach((a) => {
    const l = el('div', 'alerta-backup'); l.appendChild(el('span', '', a.texto));
    const b = el('button', 'link', a.acao[0]); b.type = 'button'; b.onclick = a.acao[1]; l.appendChild(b); box.appendChild(l);
  });
}
function desenharInicio() {
  $('titulo-secao').textContent = saudacao();
  desenharAvisos($('inicio-avisos'), MODULOS.flatMap((m) => (m.avisos ? m.avisos() : [])));
  desenharSeloNivel(); desenharDia(); desenharSemana(); desenharAreas();
}
