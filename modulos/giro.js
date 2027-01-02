/* Módulo G+iro: finanças. Aqui ficam a apresentação do módulo, o Resumo e os Lançamentos do mês. O resto está em:
 * giro-cadastro.js (contas, cartões, categorias e as contas), giro-lancar.js (formulários), giro-planejar.js (contas fixas, limites, transferência e ajuste),
 * giro-analise.js (Análise e busca), giro-faturas.js e giro-importar.js (PDF).
 *
 * No dia, o que conta é o que tem vencimento: a despesa prevista e a fatura fechada viram meta do dia até serem confirmadas.
 * Gasto comum não conta, nem a favor nem contra. O app G+iro continua à parte; os dados dele só entram por um backup, no Perfil.
 * Regras em docs/giro.md. Os arquivos dividem as mesmas variáveis e são carregados em ordem pelo index.html.
 */
'use strict';

// ---------- O que vence num dia ----------
// valor_previsto só existe em quem nasceu previsto: é ele que separa a conta a pagar do gasto comum
const contaAPagar = (l) => !ehCartao(l) && l.tipo !== 'receita' && l.natureza !== 'investimento' && (previsto(l) || !!l.valor_previsto);
const contasAPagarDoDia = (dia) => estado.lancamentos.filter((l) => l.dia === dia && contaAPagar(l)).sort((a, b) => (a.id < b.id ? -1 : 1));
// só as fechadas: a fatura aberta ainda pode mudar e aparece no Resumo, para conferir
const faturasDoDia = (dia) => estado.faturas.map((f) => ({ f, c: cartaoPorId(f.cartao_id) })).filter(({ f, c }) => c && Number(f.valor_fechado) > 0 && vencimentoFatura(c, f.mes) === dia);
const nomeLancamento = (l) => (l.descricao || nomeCategoria(l)) + (l.parcelas > 1 ? ' ' + l.parcela + '/' + l.parcelas : '');
const abrirFatura = (c, mes) => { faturaTela = { cartao: c.id, mes }; irPara('faturas'); };
// o que vence no dia: vai para Metas e para a Agenda (campo tarefas, em MODULOS)
const tarefasDoGiro = (dia) => contasAPagarDoDia(dia).map((l) => {
  const abrir = () => (previsto(l) ? abrirConfirmar(l) : abrirLancamento(l.tipo, l));
  return { titulo: 'Pagar ' + nomeLancamento(l), detalhe: reais(l.valor), feito: !previsto(l), marcar: abrir, abrir };
}).concat(faturasDoDia(dia).map(({ f, c }) => {
  const paga = f.status === 'paga'; const abrir = () => (paga ? abrirFatura(c, f.mes) : abrirPagarFatura(c, f.mes));
  return { titulo: 'Pagar fatura ' + nomeCartao(c), detalhe: reais(paga ? f.valor_pago : f.valor_fechado), feito: paga, marcar: abrir, abrir };
}));

// para a Agenda: o que tem data e não é tarefa, como o dinheiro que vai entrar e a fatura aberta que vence no dia
const agendaDoGiro = (dia) => estado.lancamentos.filter((l) => l.dia === dia && !ehCartao(l) && l.tipo === 'receita' && previsto(l)).map((l) => ({ titulo: 'Receber ' + nomeLancamento(l), hora: '', detalhe: reais(l.valor), abrir: () => abrirConfirmar(l) }))
  .concat(estado.cartoes.filter((c) => { const ab = faturaAberta(c); return vencimentoFatura(c, ab) === dia && itensFatura(c.id, ab).length; }).map((c) => {
    const ab = faturaAberta(c), t = totalFatura(c.id, ab); return { titulo: 'Conferir fatura ' + nomeCartao(c), hora: '', detalhe: reais(t.confirmado + t.previsto), abrir: () => abrirFatura(c, ab) };
  }));

// ---------- XP: conta paga e fatura paga, uma vez cada, até o dia seguinte ao vencimento ----------
evolucao.modulo('giro', {
  fatos() {
    const diaLocal = (t) => iso(new Date(t));
    const fato = (ref, vence, pago, marcado, motivo) => ({ tipo: 'conta.paga', ref, dia: pago && pago < vence ? pago : vence, marcado, motivo, atrasada: diaLocal(marcado) > somaDias(vence, 1) });
    return estado.lancamentos.filter((l) => contaAPagar(l) && !previsto(l)).map((l) => fato(l.id, l.dia, l.pago_em, l.registrado_em, nomeLancamento(l)))
      .concat(estado.faturas.filter((f) => f.status === 'paga' && Number(f.valor_fechado) > 0 && cartaoPorId(f.cartao_id)).map((f) => { const c = cartaoPorId(f.cartao_id); return fato(f.id, vencimentoFatura(c, f.mes), f.pago_em, f.registrado_em, 'Fatura ' + nomeCartao(c)); }));
  },
  existe: (tipo, ref) => estado.lancamentos.some((l) => l.id === ref) || estado.faturas.some((f) => f.id === ref),
});

// ---------- Resumo ----------
const DIAS_A_VENCER = 10;
// o que está a pagar, a receber e para conferir, vencido ou nos próximos dias: [{ dia, li }]
function pendentesDoGiro() {
  const lim = somaDias(hoje(), DIAS_A_VENCER); const l = [];
  const fatura = (c, mes, tag, valor, extra) => {
    const dia = vencimentoFatura(c, mes); const li = el('li', 'item-clica'); const t = el('div', 'item-txt');
    t.appendChild(el('span', 'ml', 'Fatura ' + nomeCartao(c))).appendChild(el('span', 'tag', tag));
    t.appendChild(el('small', '', mesCurto(mes) + ' · vence ' + diaCurto(dia) + extra)); li.appendChild(t);
    li.appendChild(el('span', 'valor prev', '− ' + reais(valor))); li.onclick = () => abrirFatura(c, mes);
    if (dia < hoje()) li.classList.add('atrasado'); l.push({ dia, li });
  };
  estado.cartoes.forEach((c) => {
    estado.faturas.filter((f) => f.cartao_id === c.id && f.status === 'fechada').forEach((f) => fatura(c, f.mes, 'a pagar', f.valor_fechado, ''));
    const ab = faturaAberta(c); const tf = totalFatura(c.id, ab);
    if (vencimentoFatura(c, ab) <= lim && tf.n + tf.nPrev) fatura(c, ab, 'conferir', tf.confirmado + tf.previsto, ' · feche quando o banco fechar');
  });
  estado.lancamentos.filter((x) => !ehCartao(x) && previsto(x) && x.dia <= lim).forEach((x) => {
    const li = itemLancamento(x, true); if (x.dia < hoje()) li.classList.add('atrasado');
    li.onclick = () => abrirConfirmar(x); l.push({ dia: x.dia, li });
  });
  return l.sort((a, b) => (a.dia < b.dia ? -1 : a.dia > b.dia ? 1 : 0));
}
// gasto de verdade num dia: o que saiu e as compras no cartão, pela data. Parcela conta só na compra inteira, no dia dela
function gastoNoDia(dia) {
  return estado.lancamentos.filter((l) => l.tipo !== 'receita' && (!l.natureza || l.natureza === 'financiamento') && (l.compra_id ? l.dia === dia : !previsto(l) && dataReal(l) === dia)).reduce((t, l) => t + (Number(l.valor) || 0), 0);
}
function graficoDeGastos() {
  const box = el('div', 'xp-barras gastos'); const dias = [];
  for (let i = 6; i >= 0; i--) { const d = somaDias(hoje(), -i); dias.push({ d, v: gastoNoDia(d) }); }
  const maior = Math.max(...dias.map((x) => x.v));
  dias.forEach(({ d, v }) => {
    const nome = d === hoje() ? 'hoje' : NOMES_DIA[dataDe(d).getDay()].slice(0, 3);
    const col = el('div', 'xp-col' + (d === hoje() ? ' atual' : '')); col.setAttribute('role', 'img'); col.setAttribute('aria-label', nome + ': ' + reais(v));
    const area = el('div', 'xp-area'); const barra = el('i'); barra.style.height = (v > 0 ? Math.max(3, 75 * v / maior) : 0) + '%';
    if (v) area.appendChild(el('span', '', Math.round(v).toLocaleString('pt-BR')));
    area.appendChild(barra); col.appendChild(area); col.appendChild(el('small', '', nome)); box.appendChild(col);
  });
  return box;
}
function linhaSaldo(nome, detalhe, valor, abrir) {
  const li = el('li', abrir ? 'item-clica' : 'total-linha'); const t = el('div', 'item-txt'); t.appendChild(el('span', 'ml', nome));
  if (detalhe) t.appendChild(el('small', '', detalhe));
  li.appendChild(t); li.appendChild(el('span', 'valor' + (valor < 0 ? ' negativo' : ''), reais(valor))); if (abrir) li.onclick = abrir; return li;
}
function desenharResumoGiro() {
  const t = totais(doMes(hoje().slice(0, 7))); const mes = MESES[Number(hoje().slice(5, 7)) - 1]; const vazio = !estado.lancamentos.length;
  const topo = $('gi-anel'); topo.innerHTML = '';
  // sem nada recebido não há de que tirar a porcentagem: vai o valor gasto
  const a = anel([{ valor: t.despesa }], t.receita || (t.despesa || 1), 'grande', t.receita > 0 ? [Math.round(100 * t.despesa / t.receita) + '%', 'do que entrou foi gasto'] : [reais(t.despesa), 'gastos em ' + mes]);
  if (!(t.receita > 0)) a.classList.add('valor-longo'); topo.appendChild(a);
  const g = $('gi-7'); g.innerHTML = ''; g.appendChild(graficoDeGastos());

  $('gi-vazio').classList.toggle('escondido', !vazio || !!estado.contas.length); $('gi-com-dados').classList.toggle('escondido', vazio && !estado.contas.length && !estado.cartoes.length);
  const box = $('gi-listas'); box.innerHTML = '';
  const pend = pendentesDoGiro(); grupo(box, 'A pagar, a receber e conferir', pend.map((x) => x.li));
  if (pend.length) box.appendChild(el('p', 'muted pequeno legenda', 'Toque num item para confirmar o valor e a conta quando debitar ou cair.'));

  const contas = contasOrdenadas().map((c) => linhaSaldo(nomeConta(c), ehInvest(c) ? 'investimento' : '', saldoConta(c), () => { $('gi-l-busca').value = ''; contaFiltro = c.id; mesTela = hoje().slice(0, 7); irPara('lancamentos'); }));
  const soma = (inv) => Math.round(100 * estado.contas.filter((c) => ehInvest(c) === inv).reduce((s, c) => s + saldoConta(c), 0)) / 100; const nInv = estado.contas.filter(ehInvest).length;
  if (nInv && nInv < contas.length) contas.push(linhaSaldo('Nas contas', '', soma(false)), linhaSaldo('Investido', '', soma(true)));
  else if (contas.length > 1) contas.push(linhaSaldo('Total', '', soma(!!nInv)));
  const lim = limitesDoMes(hoje().slice(0, 7)).slice(0, 3);
  if (lim.length) {
    const r = el('div', 'rotulo', 'Limites de gasto'); const b = el('button', 'link', 'Ver todos'); b.type = 'button'; b.onclick = () => { mesAnalise = ''; irPara('giro-analise'); }; r.appendChild(b); box.appendChild(r);
    const s = el('section'); lim.forEach((x) => s.appendChild(linhaLimite(x))); box.appendChild(s);
  }
  grupo(box, 'Saldo nas contas', contas);
  grupo(box, 'Cartões', cartoesOrdenados().map((c) => {
    const ab = faturaAberta(c); const tf = totalFatura(c.id, ab);
    return linhaSaldo(nomeCartao(c), 'Fatura ' + mesCurto(ab) + ' em aberto · vence ' + diaCurto(vencimentoFatura(c, ab)) + (tf.previsto ? ' · ' + reais(tf.previsto) + ' previstos' : ''), tf.confirmado, () => abrirFatura(c, ab));
  }));
  grupo(box, 'Empréstimos e financiamentos', estado.financiamentos.slice().sort((x, y) => ordenarNome(x, y, nomeFin)).map((fin) => {
    const px = proximaParcela(fin);
    return linhaSaldo(nomeFin(fin), px ? 'próxima ' + px.parcela + '/' + px.parcelas + ' · ' + reais(px.valor) + ' em ' + diaCurto(px.dia) : 'quitado', saldoDevedor(fin), () => abrirFinanciamento(fin));
  }));
  $('gi-rot-mes').textContent = nomeMes(hoje().slice(0, 7)); resumoDoMes($('gi-mes'), t);
  const ult = estado.lancamentos.filter((l) => !previsto(l) && !(l.natureza === 'financiamento' && !l.valor_previsto)).sort((x, y) => (x.registrado_em < y.registrado_em ? 1 : -1))
    .filter((l, i, todos) => !l.compra_id || todos.findIndex((x) => x.compra_id === l.compra_id) === i).slice(0, 5);
  const bu = $('gi-ultimos'); bu.innerHTML = ''; grupo(bu, 'Últimos lançamentos', ult.map((l) => itemLancamento(l, true)));
  [['contas', 'contas'], ['cartoes', 'cartoes'], ['categorias', 'categorias'], ['fixas', 'fixas'], ['financ', 'financiamentos']].forEach(([id, lista]) => { $('gi-qtd-' + id).textContent = estado[lista].length || ''; });
}
$('gi-financ').onclick = abrirFinanciamentos;
$('gi-limites').onclick = abrirLimites;

// ---------- Tela de lançamentos (por mês) ----------
let mesTela = hoje().slice(0, 7);
let filtroTipo = '';
let contaFiltro = '';
let tagFiltro = '';
$('gi-l-mes-ant').onclick = () => { mesTela = somaMes(mesTela, -1); desenhar(); };
$('gi-l-mes-prox').onclick = () => { mesTela = somaMes(mesTela, 1); desenhar(); };
document.querySelectorAll('#gi-l-filtro button').forEach((b) => {
  b.onclick = () => { filtroTipo = b.dataset.f; document.querySelectorAll('#gi-l-filtro button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); desenhar(); };
});

function desenharLancamentos() {
  if (desenharBusca()) return;
  $('gi-l-mes').textContent = nomeMes(mesTela);
  const cf = contaPorId(contaFiltro); if (!cf) contaFiltro = '';
  const fb = $('gi-l-conta-filtro'); fb.innerHTML = ''; fb.classList.toggle('escondido', !cf);
  if (cf) {
    fb.appendChild(el('span', '', 'Só ' + nomeConta(cf) + ' · saldo ' + reais(saldoConta(cf))));
    const x = el('button', 'link', 'Ver tudo'); x.type = 'button'; x.onclick = () => { contaFiltro = ''; desenhar(); };
    const aj = el('button', 'link', ehInvest(cf) ? 'Atualizar valor' : 'Ajustar saldo'); aj.type = 'button'; aj.onclick = () => abrirAjuste(cf); fb.appendChild(aj); fb.appendChild(x);
  }
  const doMC = doMes(mesTela).filter((l) => !contaFiltro || (!ehCartao(l) && (l.conta_id === contaFiltro || l.destino_id === contaFiltro)));
  // na conta, a fatura paga aparece como uma saída só: "Fatura cartão ••••"
  if (contaFiltro) pagamentosDeFatura(contaFiltro, mesTela).forEach((x) => doMC.push(x));
  // tags do mês: tocar numa filtra a lista e o resumo
  const nTag = {};
  doMC.forEach((l) => tagsDe(l).forEach((t) => { nTag[t] = (nTag[t] || 0) + 1; }));
  const tagsMes = Object.keys(nTag).sort((a, b) => nTag[b] - nTag[a] || (a < b ? -1 : 1));
  if (tagFiltro && !nTag[tagFiltro]) tagFiltro = '';
  const tb = $('gi-l-tags'); tb.innerHTML = ''; tb.classList.toggle('escondido', !tagsMes.length);
  tagsMes.forEach((t) => {
    const b = el('button', '', '#' + t); b.type = 'button'; b.setAttribute('aria-pressed', String(t === tagFiltro));
    b.onclick = () => { tagFiltro = tagFiltro === t ? '' : t; desenhar(); };
    tb.appendChild(b);
  });
  const doM = doMC.filter((l) => !tagFiltro || tagsDe(l).indexOf(tagFiltro) >= 0);
  resumoDoMes($('gi-l-resumo'), totais(doM));
  const lista = doM.filter((l) => !filtroTipo || (l.tipo === filtroTipo && !NAO_E_GASTO.includes(l.natureza))).sort(ordemLanc);
  const box = $('gi-l-lista'); box.innerHTML = '';
  if (!lista.length) box.appendChild(el('section', 'card vazio-card', filtroTipo ? 'Nenhuma ' + filtroTipo + (tagFiltro ? ' com #' + tagFiltro : '') + ' neste mês.' : 'Nenhum lançamento' + (tagFiltro ? ' com #' + tagFiltro : '') + ' neste mês.'));
  let d0 = null, ul = null;
  lista.forEach((l) => {
    if (l.dia !== d0) {
      d0 = l.dia;
      const dt = new Date(l.dia + 'T12:00:00');
      const r = el('div', 'rotulo'); r.appendChild(el('span', '', diaCurto(l.dia) + ' · ' + NOMES_DIA[dt.getDay()]));
      const doDia = totais(lista.filter((x) => x.dia === l.dia));
      const sd = doDia.receita + doDia.receitaPrev - doDia.despesa - doDia.despesaPrev;
      r.appendChild(el('span', 'rot-extra', filtroTipo === 'receita' ? reais(doDia.receita + doDia.receitaPrev) : filtroTipo === 'despesa' ? reais(doDia.despesa + doDia.despesaPrev) : 'saldo ' + reais(sd)));
      box.appendChild(r);
      const s = el('section', 'card card-lista'); ul = el('ul'); s.appendChild(ul); box.appendChild(s);
    }
    ul.appendChild(itemLancamento(l, false));
  });
  // despesas por categoria no mês (pagas e previstas)
  const desp = doM.filter((l) => l.tipo !== 'receita');
  const porCat = {};
  desp.forEach((l) => { const v = valorGasto(l); if (!v) return; const n = l.natureza === 'saldo_fatura' ? 'Juros e encargos do cartão' : nomeCategoria(l); porCat[n] = (porCat[n] || 0) + v; });
  const cats = Object.keys(porCat).sort((a, b) => porCat[b] - porCat[a]);
  const mostrarCats = cats.length > 0 && filtroTipo !== 'receita';
  $('gi-l-rot-cat').classList.toggle('escondido', !mostrarCats);
  $('gi-l-cats').classList.toggle('escondido', !mostrarCats);
  barrasDeGasto($('gi-l-cats'), cats, porCat, cats.reduce((t, k) => t + porCat[k], 0));
  // despesas por tag (um lançamento com 2 tags conta nas duas; % sobre o total de despesas do mês)
  const porTag = {};
  desp.forEach((l) => tagsDe(l).forEach((t) => { porTag['#' + t] = (porTag['#' + t] || 0) + valorGasto(l); }));
  const tgs = Object.keys(porTag).sort((a, b) => porTag[b] - porTag[a]);
  const mostrarTags = tgs.length > 0 && filtroTipo !== 'receita' && !tagFiltro;
  $('gi-l-rot-tag').classList.toggle('escondido', !mostrarTags);
  $('gi-l-tagsum').classList.toggle('escondido', !mostrarTags);
  barrasDeGasto($('gi-l-tagsum'), tgs, porTag, desp.reduce((t, l) => t + valorGasto(l), 0));
}
function barrasDeGasto(cb, chaves, por, total) {
  cb.innerHTML = '';
  chaves.forEach((k) => {
    const linha = el('div', 'cat-linha');
    const topo = el('div', 'cat-topo'); topo.appendChild(el('span', '', k));
    topo.appendChild(el('b', '', reais(por[k]) + ' · ' + Math.round((por[k] / (total || 1)) * 100) + '%'));
    linha.appendChild(topo);
    const barra = el('i', 'nv-barra'); const enche = el('i'); enche.style.width = ((por[k] / por[chaves[0]]) * 100) + '%'; barra.appendChild(enche);
    linha.appendChild(barra); cb.appendChild(linha);
  });
}

// ---------- Apresentação do módulo ----------
const TELAS_GIRO = { financas: desenharResumoGiro, lancamentos: desenharLancamentos, faturas: desenharFaturas, 'giro-analise': () => desenharAnalise(), 'cad-fixa': desenharCadastro, 'giro-importar': desenharImportar, 'cad-conta': desenharCadastro, 'cad-cartao': desenharCadastro, 'cad-categoria': desenharCadastro };

// aplicação soma e resgate não desconta: a meta é de guardar, e o resgate aparece no saldo
const META_INVESTIR = {
  fonte: 'giro.investir', titulo: 'Investir', tipo: 'quantidade', unidade: 'R$', periodos: ['mes', 'semana'],
  registros: () => estado.lancamentos.filter((l) => l.natureza === 'investimento' && !previsto(l) && ehInvest(contaPorId(l.destino_id))).map((l) => ({ dia: dataReal(l), valor: l.valor, registrado_em: l.registrado_em })),
  abrir: (dia) => abrirInvestimento(null, dia),
};
function resumoDoGiro() {
  const h = hoje(); let vencidas = 0, perto = 0;
  const conta = (dia) => { if (dia < h) vencidas++; else if (dia <= somaDias(h, 7)) perto++; };
  estado.lancamentos.forEach((l) => { if (contaAPagar(l) && previsto(l)) conta(l.dia); });
  estado.faturas.forEach((f) => { const c = f.status === 'fechada' && Number(f.valor_fechado) > 0 && cartaoPorId(f.cartao_id); if (c) conta(vencimentoFatura(c, f.mes)); });
  if (vencidas || perto) return [vencidas ? plural(vencidas, 'conta vencida', 'contas vencidas') : '', perto ? perto + ' a pagar em 7 dias' : ''].filter(Boolean).join(' · ');
  return estado.lancamentos.length ? 'Nenhuma conta a pagar em 7 dias' : 'Suas contas, cartões e gastos';
}

MODULOS.push({
  id: 'giro', nome: 'G+iro', icone: 'giro', tela: 'financas',
  marca: '<span class="wordmark">G<span class="simbolo barra">+</span>iro</span>',
  progresso(dia) { const m = metasQueContam(dia, 'giro'), t = tarefasDoGiro(dia); return { feitos: m.filter((x) => x.e.pronta).length + t.filter((x) => x.feito).length, total: m.length + t.length }; },
  parte(dia) {
    const m = metasQueContam(dia, 'giro').length, t = tarefasDoGiro(dia); if (!m && !t.length) return null;
    return ((m ? parteDasMetas(dia, 'giro') * m : 0) + t.filter((x) => x.feito).length) / (m + t.length);
  },
  resumo: resumoDoGiro,
  tarefas: tarefasDoGiro,
  metaDoDia: { titulo: () => 'Pagar as contas em dia', descricao: () => 'As contas e faturas que vencem no mês', periodo: 'mes', tela: 'financas' },
  agenda: { nome: 'Finanças', itens: agendaDoGiro },
  metas: [META_INVESTIR],
  telas: [
    { id: 'financas', nome: 'Resumo', icone: 'painel', criar: ['Novo lançamento', abrirNovoLancamento] },
    { id: 'lancamentos', nome: 'Lançamentos', icone: 'lanc', criar: ['Novo lançamento', abrirNovoLancamento] },
    { id: 'faturas', nome: 'Faturas', icone: 'cartao', criar: ['Nova compra no cartão', () => abrirCompraCartao(faturaTela ? faturaTela.cartao : '')] },
    { id: 'giro-analise', nome: 'Análise', icone: 'evolucao', criar: ['Novo lançamento', abrirNovoLancamento] },
  ],
  dadosProntos() { semearCategorias(); criarPrevistosDasFixas(); abrirAtalhoPendente(); },
});
