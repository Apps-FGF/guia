/* Início do Gênese: a abertura do app. Junta o dia de todos os módulos.
 *
 * O Início não conhece nenhum módulo por dentro. Cada módulo se apresenta em MODULOS (veja modulos/guia.js) com:
 *   id, nome, marca (HTML do nome), icone, area, tela (primeira tela do módulo)
 *   progresso(dia) -> { feitos, total }   o que foi planejado e feito num dia
 *   pendentes()    -> [li, ...]           o que falta hoje, do mais importante para o menos
 *   resumo()       -> texto curto para o cartão do módulo
 *   metas          -> metas possíveis com os registros do módulo (opcional; veja nucleo/metas.js)
 *   acoes          -> [[texto, função]]   atalhos para criar algo
 * A cor do módulo vem da classe "cor-<id>" no styles.css.
 *
 * #inicio-nivel é preenchido por desenharFaixaNivel (modulos/guia-evolucao.js).
 */
'use strict';

const MAX_NO_INICIO = 5; // quantos itens pendentes o Início mostra

function primeiroNome() {
  const u = usuarioLocal();
  return ((u ? u.nome : conta && conta.nome) || '').trim().split(' ')[0];
}
function saudacao() {
  const h = new Date().getHours(); const n = primeiroNome();
  return (h < 5 ? 'Boa noite' : h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite') + (n ? ', ' + n : '');
}

// anel do dia: cada módulo ocupa a sua parte, na sua cor
function anelDoDia(partes, total) {
  const R = 34, volta = 2 * Math.PI * R;
  const feitos = partes.reduce((s, p) => s + p.feitos, 0);
  let antes = 0, arcos = '';
  partes.forEach((p) => {
    if (!p.feitos) return;
    const tam = volta * p.feitos / total;
    arcos += '<circle class="cor-' + p.id + '" cx="40" cy="40" r="' + R + '" stroke="var(--accent)" stroke-dasharray="' + tam.toFixed(2) + ' ' + (volta - tam).toFixed(2) + '" stroke-dashoffset="' + (-antes).toFixed(2) + '"/>';
    antes += tam;
  });
  const box = el('div', 'anel');
  box.innerHTML = '<svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="' + R + '" stroke="#ffffff1a"/>' + arcos + '</svg>';
  const n = el('div', 'anel-n'); n.appendChild(el('b', '', String(feitos))); n.appendChild(el('small', '', 'de ' + total)); box.appendChild(n);
  return box;
}

function desenharDia() {
  const box = $('inicio-dia'); box.innerHTML = '';
  const partes = MODULOS.map((m) => Object.assign({ id: m.id }, m.progresso(hoje())));
  const total = partes.reduce((s, p) => s + p.total, 0);
  const falta = total - partes.reduce((s, p) => s + p.feitos, 0);
  const listas = MODULOS.map((m) => ({ m, itens: m.pendentes() })).filter((x) => x.itens.length);
  const pendentes = listas.reduce((s, x) => s + x.itens.length, 0);

  const topo = el('div', 'dia-topo');
  if (total) topo.appendChild(anelDoDia(partes, total));
  const t = el('div', 'dia-txt'); topo.appendChild(t);
  t.appendChild(el('h2', '', !total ? (pendentes ? 'Dia livre, com pendências' : 'Seu dia está livre') : !falta ? 'Tudo feito por hoje' : falta === total ? 'Seu dia começa aqui' : 'Você está avançando'));
  t.appendChild(el('p', 'muted', !total ? (pendentes ? 'Nada marcado para hoje, mas há lembretes atrasados.' : 'Nada marcado para hoje. Aproveite, ou planeje algo.')
    : !falta ? 'Aproveite o resto do dia.' : falta === 1 ? 'Falta 1 coisa para hoje.' : 'Faltam ' + falta + ' coisas para hoje.'));
  box.appendChild(topo);

  let vagas = MAX_NO_INICIO;
  listas.forEach(({ m, itens }) => {
    if (vagas <= 0) return;
    const ul = el('ul', 'cor-' + m.id); itens.slice(0, vagas).forEach((li) => ul.appendChild(li)); vagas -= itens.length;
    box.appendChild(ul);
  });
  if (pendentes > MAX_NO_INICIO) {
    const b = el('button', 'link ver-mais', 'Ver mais ' + (pendentes - MAX_NO_INICIO)); b.type = 'button';
    b.onclick = () => irPara(listas[listas.length - 1].m.tela); box.appendChild(b);
  }
}

// últimos 7 dias: quanto do planejado foi feito em cada um. Dia sem nada planejado fica só marcado, não é falha.
function desenharSemana() {
  const box = $('inicio-semana'); box.innerHTML = '';
  for (let i = 6; i >= 0; i--) {
    const dia = somaDias(hoje(), -i);
    const s = MODULOS.map((m) => m.progresso(dia)).reduce((a, p) => ({ feitos: a.feitos + p.feitos, total: a.total + p.total }), { feitos: 0, total: 0 });
    const nome = NOMES_DIA[dataDe(dia).getDay()];
    const col = el('div', 'sem-dia' + (i === 0 ? ' hoje' : '') + (s.total ? '' : ' livre')); col.setAttribute('role', 'img');
    col.setAttribute('aria-label', (i === 0 ? 'Hoje' : nome) + ': ' + (s.total ? s.feitos + ' de ' + s.total : 'nada planejado'));
    const barra = el('div', 'sem-barra'); const cheio = el('i'); cheio.style.height = (s.total ? Math.round(100 * s.feitos / s.total) : 0) + '%';
    barra.appendChild(cheio); col.appendChild(barra); col.appendChild(el('span', '', i === 0 ? 'hoje' : nome.slice(0, 3)));
    box.appendChild(col);
  }
}

function desenharAreas() {
  const box = $('inicio-areas'); box.innerHTML = '';
  MODULOS.forEach((m) => {
    const c = el('section', 'card area cor-' + m.id);
    const abrir = el('button', 'area-topo'); abrir.type = 'button'; abrir.setAttribute('aria-label', 'Abrir o ' + m.nome);
    abrir.innerHTML = '<span class="area-ic"><svg><use href="#i-' + m.icone + '"/></svg></span><span class="item-txt"><b>' + m.marca + '</b></span><span class="seta">›</span>';
    abrir.querySelector('.item-txt').appendChild(el('small', '', m.resumo()));
    abrir.onclick = () => irPara(m.tela);
    c.appendChild(abrir);
    const acoes = el('div', 'area-acoes');
    m.acoes.forEach(([txt, fn]) => {
      const b = el('button', 'cinza com-icone'); b.type = 'button'; b.innerHTML = '<svg><use href="#i-mais"/></svg>'; b.appendChild(el('span', '', txt)); b.onclick = fn;
      acoes.appendChild(b);
    });
    c.appendChild(acoes); box.appendChild(c);
  });
}

function desenharInicio() {
  $('titulo-secao').textContent = saudacao();
  desenharFaixaNivel(); desenharDia(); desenharSemana(); desenharAreas();
}
