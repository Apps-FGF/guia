/* Início do Gênese: a abertura do app. Junta o dia de todos os módulos.
 *
 * O Início não conhece nenhum módulo por dentro. Cada módulo se apresenta em MODULOS (veja modulos/guia.js) com:
 *   id, nome, marca (HTML do nome), icone, area, tela (primeira tela do módulo)
 *   progresso(dia) -> { feitos, total }   o que foi planejado e feito num dia
 *                                         inclui as metas do próprio módulo: metasQueContam(dia, id)
 *   parte()        -> 0 a 1               quanto do dia de hoje já foi, se der para medir melhor que feitos/total (opcional)
 *   pendentes()    -> [li, ...]           o que falta hoje, do mais importante para o menos
 *   avisos()       -> [{ texto, acao: [texto, função] }]   o que pede atenção, no alto do Início (opcional)
 *   resumo()       -> texto curto para a linha do módulo
 *   metas          -> metas possíveis com os registros do módulo (opcional; veja nucleo/metas.js)
 *   acoes          -> [[texto, função]]   o que o + do menu cria
 *   telas          -> [{ id, nome, icone, criar: [texto, função] }]   menu do módulo (até 4); criar = o + do topo (opcional)
 * A cor do módulo vem da classe "cor-<id>" no styles.css.
 *
 * O nível, no canto do topo, vem de desenharSeloNivel (modulos/guia-evolucao.js).
 */
'use strict';

const MAX_NO_INICIO = 3; // quantos itens pendentes o Início mostra

function primeiroNome() {
  const u = usuarioLocal();
  return ((u ? u.nome : conta && conta.nome) || '').trim().split(' ')[0];
}
function saudacao() {
  const h = new Date().getHours(); const n = primeiroNome();
  return (h < 5 ? 'Boa noite' : h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite') + (n ? ', ' + n : '');
}

// anel de progresso, o desenho que se repete no app todo.
// partes = [{ valor, id }]: cada módulo ocupa a sua parte, na sua cor (sem id, vale a cor da tela)
function anel(partes, total, cls, centro) {
  const cheias = partes.filter((p) => p.valor > 0);
  const vao = cheias.length > 1 ? 0.8 : 0; let antes = 0, arcos = '';
  cheias.forEach((p) => {
    const tam = 100 * Math.min(1, p.valor / total);
    arcos += '<circle' + (p.id ? ' class="cor-' + p.id + '"' : '') + ' cx="50" cy="50" r="45" pathLength="100" stroke="var(--accent)" stroke-dasharray="' + Math.max(0.5, tam - vao).toFixed(2) + ' 200" stroke-dashoffset="' + (-antes).toFixed(2) + '"/>';
    antes += tam;
  });
  const box = el('div', 'anel ' + (cls || ''));
  box.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="45" stroke="#ffffff1a"/>' + arcos + '</svg>';
  const n = el('div', 'anel-n'); n.appendChild(el('b', '', centro[0])); if (centro[1]) n.appendChild(el('small', '', centro[1])); box.appendChild(n);
  return box;
}
const porCento = (p) => (p.total ? Math.floor(100 * p.feitos / p.total) + '%' : '');
const porCentoDoModulo = (m) => { const p = m.parte ? m.parte() : null; return p === null ? porCento(m.progresso(hoje())) : Math.floor(100 * p) + '%'; };
const somaDosModulos = (dia) => MODULOS.map((m) => m.progresso(dia)).reduce((a, p) => ({ feitos: a.feitos + p.feitos, total: a.total + p.total }), { feitos: 0, total: 0 });

function desenharDia() {
  const partes = MODULOS.map((m) => ({ id: m.id, valor: m.progresso(hoje()).feitos }));
  const s = somaDosModulos(hoje());
  const topo = $('inicio-anel'); topo.innerHTML = '';
  topo.appendChild(anel(partes, s.total, 'enorme', !s.total ? ['Livre', 'nada marcado para hoje']
    : [porCento(s), s.feitos === s.total ? 'tudo feito por hoje' : s.feitos + ' de ' + s.total + ' no seu dia']));

  // o que vem agora
  const box = $('inicio-dia'); box.innerHTML = '';
  const listas = MODULOS.map((m) => ({ m, itens: m.pendentes() })).filter((x) => x.itens.length);
  const pendentes = listas.reduce((t, x) => t + x.itens.length, 0);
  box.classList.toggle('escondido', !pendentes);
  let vagas = MAX_NO_INICIO, resto = null; // resto = primeiro módulo com itens que não couberam
  listas.forEach(({ m, itens }) => {
    if (itens.length > vagas && !resto) resto = m;
    if (vagas <= 0) return;
    const ul = el('ul', 'cor-' + m.id); itens.slice(0, vagas).forEach((li) => ul.appendChild(li)); vagas -= itens.length;
    box.appendChild(ul);
  });
  if (pendentes > MAX_NO_INICIO) {
    const b = el('button', 'link ver-mais', 'Ver mais ' + (pendentes - MAX_NO_INICIO)); b.type = 'button';
    b.onclick = () => irPara(resto.tela); box.appendChild(b);
  }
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
    const col = colunaDia('div', dia, s.feitos, s.total, s.total ? s.feitos + ' de ' + s.total : 'nada planejado'); col.setAttribute('role', 'img');
    box.appendChild(col);
  }
}

// uma linha por módulo: marca, resumo e quanto do dia dele já foi
function desenharAreas() {
  const box = $('inicio-areas'); box.innerHTML = '';
  MODULOS.forEach((m) => {
    const b = el('button', 'area cor-' + m.id); b.type = 'button';
    b.innerHTML = '<svg class="logo" aria-hidden="true"><use href="#i-' + m.icone + '"/></svg><span class="item-txt"><b>' + m.marca + '</b></span>';
    b.querySelector('.item-txt').appendChild(el('small', '', m.resumo()));
    b.appendChild(el('span', 'area-pct', porCentoDoModulo(m)));
    b.insertAdjacentHTML('beforeend', '<svg class="ic-seta" aria-hidden="true"><use href="#i-seta"/></svg>');
    b.onclick = () => irPara(m.tela); box.appendChild(b);
  });
}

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
  desenharSeloNivel(); desenharDia(); desenharAreas(); desenharSemana();
}
