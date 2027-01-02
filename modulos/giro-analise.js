/* G+iro: a tela Análise (6 meses, limites, categorias, previsão de saldo e patrimônio) e a busca em Lançamentos. Só lê, não grava nada.
 *
 * Os arquivos dividem as mesmas variáveis e são carregados em ordem pelo index.html. Regras em docs/giro.md.
 */
'use strict';

const MESES_ANALISE = 6, MESES_PREVISAO = 3, MESES_MEDIA = 3;
let mesAnalise = '';

// ---------- Previsão: o saldo das contas correntes no fim de cada mês, só com o que já está previsto ou é fixo ----------
// Vencido e não pago conta no mês de hoje. Gasto do dia a dia que ainda não foi lançado não entra.
function previsaoDeSaldo() {
  const h = hoje().slice(0, 7); const meses = []; for (let i = 0; i <= MESES_PREVISAO; i++) meses.push(somaMes(h, i));
  const mov = {}; meses.forEach((m) => { mov[m] = { entra: 0, sai: 0 }; });
  const por = (ym, tipo, v) => { const m = mov[ym < h ? h : ym]; if (m) m[tipo === 'receita' ? 'entra' : 'sai'] += v; };
  const tem = {}; estado.lancamentos.forEach((l) => { tem[l.id] = 1; if (!ehCartao(l) && previsto(l)) por(l.dia.slice(0, 7), l.tipo, Number(l.valor) || 0); });
  estado.cartoes.forEach((c) => {
    estado.faturas.filter((f) => f.cartao_id === c.id && f.status === 'fechada').forEach((f) => por(f.mes, 'despesa', Number(f.valor_fechado) || 0));
    for (let m = faturaAberta(c); m <= meses[MESES_PREVISAO]; m = somaMes(m, 1)) { const t = totalFatura(c.id, m); por(m, 'despesa', t.confirmado + t.previsto); }
  });
  // meses que as contas fixas ainda não criaram
  estado.fixas.forEach((f) => meses.forEach((m) => { if (!fixaNoMes(f, m) || tem[idFixa(f, m)]) return; const l = lancamentoDaFixa(f, m); por(ehCartao(l) ? l.fatura : m, l.tipo, l.valor); }));
  let s = estado.contas.filter((c) => !ehInvest(c)).reduce((t, c) => t + saldoConta(c), 0);
  return meses.map((m) => { s += mov[m].entra - mov[m].sai; return { mes: m, entra: mov[m].entra, sai: mov[m].sai, saldo: Math.round(100 * s) / 100 }; });
}

// ---------- Patrimônio: o que tem menos o que deve ----------
function patrimonio() {
  const soma = (inv) => estado.contas.filter((c) => ehInvest(c) === inv).reduce((t, c) => t + saldoConta(c), 0);
  // do cartão, tudo o que já foi comprado e ainda não foi pago, com as parcelas que faltam. Assinatura futura ainda não é dívida
  const cartoes = estado.cartoes.reduce((t, c) => {
    const ab = faturaAberta(c); const aberto = estado.lancamentos.filter((l) => ehCartao(l) && l.cartao_id === c.id && mesDe(l) >= ab && (!previsto(l) || !fixaDe(l)));
    return t + aberto.reduce((s, l) => s + (l.tipo === 'receita' ? -1 : 1) * (Number(l.valor) || 0), 0) + estado.faturas.filter((f) => f.cartao_id === c.id && f.status === 'fechada').reduce((s, f) => s + (Number(f.valor_fechado) || 0), 0);
  }, 0);
  const dividas = estado.financiamentos.reduce((t, f) => t + saldoDevedor(f), 0);
  const r = { contas: soma(false), investido: soma(true), cartoes, dividas }; r.total = Math.round(100 * (r.contas + r.investido - cartoes - dividas)) / 100; return r;
}
const rendimentoDoMes = (ym) => doMes(ym).filter((l) => l.natureza === 'ajuste' && ehInvest(contaPorId(l.conta_id))).reduce((t, l) => t + (l.tipo === 'receita' ? 1 : -1) * (Number(l.valor) || 0), 0);

// ---------- Tela ----------
const mil = (v) => (v >= 1000 ? (v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mil' : String(Math.round(v)));
function graficoDeMeses() {
  const h = hoje().slice(0, 7); const ult = mesAnalise > somaMes(h, -MESES_ANALISE) ? h : mesAnalise; const meses = [];
  for (let i = MESES_ANALISE - 1; i >= 0; i--) { const m = somaMes(ult, -i); const t = totais(doMes(m)); meses.push({ m, entra: t.receita, sai: t.despesa }); }
  const maior = Math.max(...meses.map((x) => Math.max(x.entra, x.sai))); const box = el('div', 'xp-barras meses');
  meses.forEach(({ m, entra, sai }) => {
    const col = el('button', 'xp-col' + (m === mesAnalise ? ' atual' : '')); col.type = 'button'; col.setAttribute('aria-pressed', String(m === mesAnalise));
    col.setAttribute('aria-label', nomeMes(m) + ': entrou ' + reais(entra) + ', gastou ' + reais(sai));
    const area = el('span', 'xp-area'); [['entra', entra], ['sai', sai]].forEach(([cls, v]) => { const i = el('i', cls); i.style.height = (maior && v > 0 ? Math.max(2, 100 * v / maior) : 0) + '%'; area.appendChild(i); });
    col.appendChild(area); col.appendChild(el('small', '', mesCurto(m).slice(0, 3))); col.appendChild(el('small', 'mes-gasto', sai ? mil(sai) : '–')); col.onclick = () => { mesAnalise = m; desenhar(); }; box.appendChild(col);
  });
  return box;
}
// cada categoria do mês com a média dos meses anteriores que têm gasto
function categoriasComMedia(ym) {
  const g = gastoPorCategoria(ym); const antes = []; for (let i = 1; i <= MESES_MEDIA; i++) { const x = gastoPorCategoria(somaMes(ym, -i)); if (x[LIMITE_TOTAL].feito) antes.push(x); }
  const ids = Object.keys(g).filter((k) => k !== LIMITE_TOTAL && g[k].feito); const nomes = {}; doMes(ym).forEach((l) => { if (l.categoria_id) nomes[l.categoria_id] = nomeCategoria(l); });
  return { meses: antes.length, lista: ids.map((id) => ({ nome: id ? nomes[id] : 'Sem categoria, parcelas e juros', v: g[id].feito, media: antes.length ? antes.reduce((t, x) => t + (x[id] ? x[id].feito : 0), 0) / antes.length : 0 })).sort((a, b) => b.v - a.v) };
}
function desenharAnalise() {
  const h = hoje().slice(0, 7); if (!mesAnalise) mesAnalise = h; const box = $('gi-a-corpo'); box.innerHTML = ''; const noMes = mesAnalise === h;
  if (!estado.lancamentos.length && !estado.contas.length) { box.appendChild(el('section', 'card vazio-card', 'Cadastre suas contas e faça o primeiro lançamento para ver a análise.')); return; }
  const sel = el('div', 'seletor-dia'), linha = el('div', 'seletor-linha'); sel.appendChild(linha);
  const passo = (t, n, nome) => { const b = el('button', 'cinza quadradinho', t); b.type = 'button'; b.setAttribute('aria-label', nome); b.onclick = () => { mesAnalise = somaMes(mesAnalise, n); desenhar(); }; return b; };
  const meio = el('div', 'dia-meio'); meio.appendChild(el('b', '', nomeMes(mesAnalise))); const prox = passo('›', 1, 'Próximo mês'); prox.disabled = noMes;
  linha.appendChild(passo('‹', -1, 'Mês anterior')); linha.appendChild(meio); linha.appendChild(prox); box.appendChild(sel);

  const t = totais(doMes(mesAnalise)); resumoDoMes(box.appendChild(el('section', 'resumo-mes')), t);
  box.appendChild(el('div', 'rotulo', 'Entradas e gastos, mês a mês')); box.appendChild(graficoDeMeses());
  const leg = el('div', 'legenda-meses'); leg.innerHTML = '<span><i class="entra"></i>entrou</span><span><i class="sai"></i>gastou, em reais</span>'; box.appendChild(leg);

  const lim = limitesDoMes(mesAnalise); const rot = el('div', 'rotulo', 'Limites de gasto'); const ed = el('button', 'link', lim.length ? 'Mudar' : 'Definir'); ed.type = 'button'; ed.onclick = abrirLimites; rot.appendChild(ed); box.appendChild(rot);
  if (lim.length) { const s = el('section'); lim.forEach((x) => s.appendChild(linhaLimite(x))); box.appendChild(s); }
  else box.appendChild(el('p', 'muted pequeno', 'Escolha quanto gastar, no máximo, em cada categoria. O app mostra quanto ainda resta no mês.'));

  const c = categoriasComMedia(mesAnalise);
  if (c.lista.length) {
    box.appendChild(el('div', 'rotulo', 'Onde foi o dinheiro')); const s = el('section'); const maior = c.lista[0].v; box.appendChild(s);
    c.lista.forEach((x) => {
      const l = el('div', 'cat-linha'); const topo = el('div', 'cat-topo'); topo.appendChild(el('span', '', x.nome)); topo.appendChild(el('b', '', reais(x.v) + ' · ' + Math.round(100 * x.v / (t.despesa || 1)) + '%')); l.appendChild(topo);
      const b = el('i', 'nv-barra'); const i = el('i'); i.style.width = (100 * x.v / maior) + '%'; b.appendChild(i); l.appendChild(b);
      if (c.meses) { const d = x.v - x.media; l.appendChild(el('small', 'muted', !x.media ? 'sem gasto nos meses anteriores' : 'média de ' + reais(x.media) + (d > 0 ? ' · ' + reais(d) + ' acima' : noMes ? '' : d < 0 ? ' · ' + reais(-d) + ' abaixo' : ''))); }
      s.appendChild(l);
    });
  }
  if (!noMes || !estado.contas.length) return;

  const prev = previsaoDeSaldo();
  grupo(box, 'Como o saldo deve ficar', prev.map((x, i) => linhaSaldo(i ? 'Fim de ' + nomeMes(x.mes).split(' ')[0].toLowerCase() : 'Fim deste mês', [x.entra ? '+ ' + reais(x.entra) : '', x.sai ? '− ' + reais(x.sai) : ''].filter(Boolean).join(' · ') || 'nada previsto', x.saldo)));
  box.appendChild(el('p', 'muted pequeno legenda', 'Parte do saldo das contas de hoje e conta o que já está previsto: contas a pagar e a receber, contas fixas, parcelas e faturas. Gasto do dia a dia que ainda não foi lançado não entra.'));
  const p = patrimonio(); const rend = rendimentoDoMes(h);
  grupo(box, 'Patrimônio', [linhaSaldo('Nas contas', '', p.contas), linhaSaldo('Investido', rend ? (rend > 0 ? 'rendeu ' : 'perdeu ') + reais(Math.abs(rend)) + ' neste mês' : '', p.investido)]
    .concat(p.cartoes ? [linhaSaldo('Cartões', 'faturas e parcelas que faltam', -p.cartoes)] : [], p.dividas ? [linhaSaldo('Empréstimos e financiamentos', '', -p.dividas)] : [], [linhaSaldo('Total', 'o que você tem menos o que deve', p.total)]));
}

// ---------- Busca em Lançamentos: todos os meses, pela descrição, categoria, conta, tag, mês ou valor ----------
const ACHADOS_MAX = 100;
function buscarLancamentos(q) {
  const palavras = semAcento(q).split(/\s+/).filter(Boolean);
  return estado.lancamentos.filter((l) => {
    const v = Number(l.valor) || 0; const txt = semAcento([nomeMes(mesDe(l)), l.descricao, nomeCategoria(l), nomeMeio(l), l.tags && '#' + tagsDe(l).join(' #'), l.obs, l.descricao_banco, reais(v), v.toFixed(2).replace('.', ',')].filter(Boolean).join(' '));
    return palavras.every((p) => txt.includes(p));
  }).sort(ordemLanc);
}
// devolve true se há busca: nela, a lista do mês sai da tela
function desenharBusca() {
  const q = $('gi-l-busca').value.trim(); $('gi-l-do-mes').classList.toggle('escondido', !!q); const box = $('gi-l-achados'); box.innerHTML = ''; if (!q) return false;
  const l = buscarLancamentos(q); const t = totais(l);
  if (!l.length) { box.appendChild(el('section', 'card vazio-card', 'Nada encontrado para "' + q + '".')); return true; }
  grupo(box, plural(l.length, 'lançamento', 'lançamentos') + [t.despesa ? 'gastou ' + reais(t.despesa) : '', t.receita ? 'entrou ' + reais(t.receita) : ''].filter(Boolean).map((x) => ' · ' + x).join(''), l.slice(0, ACHADOS_MAX).map((x) => {
    const li = itemLancamento(x, true); const s = li.querySelector('small'); if (s && x.dia.slice(0, 4) !== hoje().slice(0, 4)) s.textContent = s.textContent.replace(diaCurto(x.dia), diaCurto(x.dia) + '/' + x.dia.slice(2, 4)); return li;
  }));
  if (l.length > ACHADOS_MAX) box.appendChild(el('p', 'muted pequeno legenda', 'Aqui aparecem os ' + ACHADOS_MAX + ' mais recentes. Escreva mais uma palavra para achar os outros.'));
  return true;
}
$('gi-l-busca').oninput = desenharLancamentos;
