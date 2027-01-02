/* G+iro: o que ajuda a planejar. Contas fixas (repetem sem fim), limites por categoria, transferência entre contas e ajuste de saldo.
 *
 * Os arquivos dividem as mesmas variáveis e são carregados em ordem pelo index.html. Regras em docs/giro.md.
 */
'use strict';

// ---------- Contas fixas ----------
// Cada conta fixa cria os lançamentos previstos dela, do mês de hoje até MESES_FIXOS adiante, com id "fixa-<conta fixa>-<mês>".
// O id sai do mês, por isso criar de novo, ou em outro aparelho, não repete. Dali em diante é um previsto como os outros.
const MESES_FIXOS = 2;
const A_CADA = [['1', 'Todo mês'], ['2', 'A cada 2 meses'], ['3', 'A cada 3 meses'], ['6', 'A cada 6 meses'], ['12', 'Uma vez por ano']];
const FOLGA_FECHAMENTO = 7; // dias entre o fechamento e o vencimento do cartão, em geral
const idFixa = (f, ym) => 'fixa-' + f.id + '-' + ym;
const fixaDe = (l) => (/^fixa-.+-\d{4}-\d{2}$/.test(l.id) ? estado.fixas.find((f) => f.id === l.id.slice(5, -8)) : null);
const distanciaMeses = (a, b) => (Number(b.slice(0, 4)) - Number(a.slice(0, 4))) * 12 + Number(b.slice(5, 7)) - Number(a.slice(5, 7));
const aCada = (f) => Number(f.a_cada) || 1;
const mesesPulados = (f) => String(f.pular || '').split(',').filter(Boolean);
function fixaNoMes(f, ym) {
  return ym >= f.inicio && (!f.fim || ym <= f.fim) && distanciaMeses(f.inicio, ym) % aCada(f) === 0 && !mesesPulados(f).includes(ym);
}
// no cartão, a cobrança perto do vencimento cai na fatura seguinte; e nunca numa fatura já fechada
function faturaDaFixa(c, dia) {
  const ym = dia.slice(0, 7); const limite = somaDias(vencimentoFatura(c, ym), -FOLGA_FECHAMENTO);
  const m = dia <= limite ? ym : somaMes(ym, 1); const ab = faturaAberta(c); return m < ab ? ab : m;
}
function lancamentoDaFixa(f, ym) {
  const c = f.meio === 'cartao' ? cartaoPorId(f.cartao_id) : null; const dia = diaNoMes(ym, f.dia_mes); const ct = categoriaPorId(f.categoria_id);
  const l = { id: idFixa(f, ym), dia, tipo: f.tipo, descricao: f.descricao, valor: Number(f.valor), categoria_id: f.categoria_id, categoria: ct ? ct.nome : f.categoria,
    meio: c ? 'cartao' : f.conta_id ? 'conta' : '', conta_id: c ? '' : f.conta_id, cartao_id: c ? c.id : '', obs: '', registrado_em: new Date().toISOString(), status: 'previsto', pago_em: '',
    valor_previsto: c ? '' : Number(f.valor), fatura: c ? faturaDaFixa(c, dia) : '', compra_id: '', parcela: '', parcelas: '', serie_id: '', natureza: '', destino_id: '', financiamento_id: '', tags: f.tags || '', descricao_banco: '', juros: '' };
  l.meio_nome = nomeMeio(l) || ''; return l;
}
function criarPrevistosDasFixas() {
  const tem = {}; estado.lancamentos.forEach((l) => { tem[l.id] = 1; }); const ate = somaMes(hoje().slice(0, 7), MESES_FIXOS); const novos = [];
  estado.fixas.forEach((f) => { if (f.inicio) for (let ym = f.inicio; ym <= ate; ym = somaMes(ym, 1)) if (fixaNoMes(f, ym) && !tem[idFixa(f, ym)]) novos.push(lancamentoDaFixa(f, ym)); });
  if (novos.length) emLoteDe(() => novos.forEach((l) => registrar('Lancamentos', l)));
}
// os que ainda não venceram; o que está vencido ou pago não muda quando a conta fixa muda
const futurosDaFixa = (id) => estado.lancamentos.filter((l) => previsto(l) && l.dia >= hoje() && l.id.indexOf('fixa-' + id + '-') === 0);
function refazerFixa(id) {
  emLoteDe(() => futurosDaFixa(id).forEach((l) => remover('Lancamentos', l.id)));
  criarPrevistosDasFixas();
}
// apagar o lançamento de um mês: sem anotar o mês em "pular", ele voltaria sozinho. Devolve false se não é de uma conta fixa
function apagarMesDaFixa(l) {
  const f = previsto(l) && fixaDe(l); if (!f) return false;
  if (!confirm('Tirar "' + nomeLancamento(l) + '" só deste mês? Para parar de vez, apague em Resumo › Contas fixas.')) return true;
  emLoteDe(() => {
    substituirVarios('Fixas', [Object.assign({}, f, { pular: mesesPulados(f).concat(l.id.slice(-7)).join(','), registrado_em: new Date().toISOString() })]);
    remover('Lancamentos', l.id);
  });
  fecharFolha(); salvou('Tirado deste mês'); return true;
}
const porMes = (f) => (Number(f.valor) || 0) / aCada(f);
const fixaAtiva = (f) => !f.fim || f.fim >= hoje().slice(0, 7);
function textoFixas() {
  const soma = (tipo) => estado.fixas.filter((f) => f.tipo === tipo && fixaAtiva(f)).reduce((t, f) => t + porMes(f), 0);
  const d = soma('despesa'), r = soma('receita');
  return [d ? reais(d) + ' por mês em despesas fixas' : '', r ? reais(r) + ' por mês em receitas fixas' : ''].filter(Boolean).join(' e ');
}
CADASTROS['cad-fixa'] = {
  tabela: 'Fixas', novo: 'Nova conta fixa', lista: 'Contas fixas', item: 'conta fixa',
  get legenda() {
    const t = textoFixas();
    return (t ? t + '. O que não é mensal entra dividido pelos meses. ' : '') + 'Aluguel, internet, assinaturas, salário: o que se repete sem data para acabar. O app deixa os próximos meses previstos, e você confirma o valor quando debitar ou cair.';
  },
  nome: (f) => f.descricao, grupo: (f) => (f.tipo === 'receita' ? 'Receitas' : 'Despesas'),
  detalhe: (f) => [reais(f.valor), (aCada(f) === 1 ? 'todo dia ' + f.dia_mes : A_CADA.find(([v]) => Number(v) === aCada(f))[1].toLowerCase() + ', dia ' + f.dia_mes),
    f.meio === 'cartao' ? (cartaoPorId(f.cartao_id) ? nomeCartao(cartaoPorId(f.cartao_id)) : '') : contaPorId(f.conta_id) ? nomeConta(contaPorId(f.conta_id)) : '',
    f.fim ? (fixaAtiva(f) ? 'até ' : 'terminou em ') + mesCurto(f.fim) : ''].filter(Boolean).join(' · '),
  ordem: (a, b) => (a.tipo === b.tipo ? 0 : a.tipo === 'despesa' ? -1 : 1) || Number(a.dia_mes) - Number(b.dia_mes) || ordenarNome(a, b, (f) => f.descricao),
  avisoApagar: ' Os próximos meses previstos saem junto. O que já foi pago continua no histórico.',
  depois: (f) => refazerFixa(f.id),
  apagou: (f) => emLoteDe(() => futurosDaFixa(f.id).forEach((l) => remover('Lancamentos', l.id))),
  montar(f, i) {
    const editar = !!i.id; let tipo = i.tipo || 'despesa';
    f.appendChild(segmentado(TIPOS_LANCAMENTO, tipo, (v) => { tipo = v; opcoes(); }));
    const desc = campo(f, 'Descrição', 'input', { maxlength: 60, placeholder: 'ex.: Internet', autocomplete: 'off' }, i.descricao);
    const duas = el('div', 'duas'); f.appendChild(duas);
    const valor = campo(duas, 'Valor (R$)', 'input', { inputmode: 'decimal', placeholder: '0,00', autocomplete: 'off' }, valorParaCampo(i.valor));
    const cada = campo(duas, 'Repete', 'select', { opcoes: A_CADA }, String(i.a_cada || 1));
    const duas2 = el('div', 'duas'); f.appendChild(duas2);
    const dia = editar ? campo(duas2, 'Dia do mês', 'input', { type: 'number', inputmode: 'numeric', min: 1, max: 31 }, i.dia_mes)
      : campo(duas2, 'Próximo vencimento', 'input', { type: 'date' }, i.proximo || hoje());
    const cat = campo(duas2, 'Categoria', 'select', {});
    const onde = campo(f, 'Conta ou cartão', 'select', {});
    const fim = campo(f, 'Último mês (opcional)', 'input', { type: 'month' }, i.fim || '');
    const tg = campoTags(f, i.tags);
    if (editar) f.appendChild(el('div', 'muted pequeno dica-campo', 'A mudança vale para os próximos vencimentos. O que já venceu ou foi pago fica como está.'));
    function opcoes() {
      const c0 = cat.value || i.categoria_id || '', o0 = onde.value || (i.meio === 'cartao' ? 'cartao:' + i.cartao_id : i.conta_id ? 'conta:' + i.conta_id : '');
      const encher = (sel, l, v) => { sel.innerHTML = ''; l.forEach(([id, n]) => sel.appendChild(Object.assign(el('option', '', n), { value: id }))); sel.value = l.some((x) => x[0] === v) ? v : ''; };
      encher(cat, [['', '—']].concat(estado.categorias.filter((x) => x.tipo === tipo).sort((a, b) => ordenarNome(a, b, (x) => x.nome)).map((x) => [x.id, x.nome])), c0);
      encher(onde, [['', 'Ainda não sei']].concat(contasOrdenadas().filter((x) => !ehInvest(x)).map((x) => ['conta:' + x.id, nomeConta(x)]), tipo === 'receita' ? [] : cartoesOrdenados().map((x) => ['cartao:' + x.id, nomeCartao(x)])), o0);
    }
    opcoes();
    return () => {
      const v = lerValor(valor.value); const ct = categoriaPorId(cat.value); const [meio, idMeio] = onde.value.split(':');
      if (!desc.value.trim()) { desc.focus(); return 'Dê um nome, como Internet'; }
      if (!(v > 0)) { valor.focus(); return 'Informe um valor maior que zero'; }
      const d = editar ? Math.round(Number(dia.value)) : Number(dia.value.slice(8, 10));
      if (!(d >= 1 && d <= 31)) { dia.focus(); return editar ? 'Dia do mês entre 1 e 31' : 'Informe o próximo vencimento'; }
      if (!editar && dia.value.slice(0, 7) < hoje().slice(0, 7)) { dia.focus(); return 'O próximo vencimento é deste mês em diante'; }
      const inicio = editar ? i.inicio : dia.value.slice(0, 7);
      if (fim.value && !/^\d{4}-\d{2}$/.test(fim.value)) { fim.focus(); return 'Escreva o último mês como 2027-12'; }
      if (fim.value && fim.value < inicio) { fim.focus(); return 'O último mês é antes do primeiro'; }
      return { tipo, descricao: desc.value.trim(), valor: v, categoria_id: cat.value, categoria: ct ? ct.nome : '', dia_mes: d, a_cada: Number(cada.value), meio: meio || '',
        conta_id: meio === 'conta' ? idMeio : '', cartao_id: meio === 'cartao' ? idMeio : '', tags: tg.valor(), inicio, fim: fim.value, pular: i.pular || '' };
    };
  },
};

// ---------- Limites por categoria ----------
// Uma linha por mudança: vale do mês "inicio" em diante, até a próxima. Valor 0 = sem limite. categoria_id "total" = tudo o que é gasto no mês
const LIMITE_TOTAL = 'total';
function limiteDe(cat, ym) {
  const l = estado.orcamentos.filter((o) => o.categoria_id === cat && o.inicio <= ym).sort((a, b) => (a.inicio < b.inicio ? 1 : -1))[0];
  return l ? Number(l.valor) || 0 : 0;
}
// gasto do mês por categoria: { id: { feito, previsto } }, com o total em LIMITE_TOTAL. Sem categoria fica em ''
function gastoPorCategoria(ym) {
  const r = { [LIMITE_TOTAL]: { feito: 0, previsto: 0 } };
  doMes(ym).forEach((l) => {
    const v = l.tipo === 'receita' ? 0 : valorGasto(l); if (!v) return; const k = previsto(l) ? 'previsto' : 'feito';
    [l.categoria_id || '', LIMITE_TOTAL].forEach((c) => { (r[c] || (r[c] = { feito: 0, previsto: 0 }))[k] += v; });
  });
  return r;
}
// [{ id, nome, limite, feito, previsto }] do mês, do mais apertado para o mais folgado, com o total na frente
function limitesDoMes(ym) {
  const g = gastoPorCategoria(ym); const cats = estado.categorias.filter((c) => c.tipo === 'despesa');
  const linha = (id, nome) => Object.assign({ id, nome, limite: limiteDe(id, ym) }, g[id] || { feito: 0, previsto: 0 });
  const l = cats.map((c) => linha(c.id, c.nome)).filter((x) => x.limite).sort((a, b) => b.feito / b.limite - a.feito / a.limite);
  const t = linha(LIMITE_TOTAL, 'Todos os gastos'); return (t.limite ? [t] : []).concat(l);
}
function linhaLimite(x) {
  const passou = x.feito > x.limite; const vaiPassar = !passou && x.feito + x.previsto > x.limite; const li = el('div', 'cat-linha limite' + (passou ? ' passou' : ''));
  const topo = el('div', 'cat-topo'); topo.appendChild(el('span', '', x.nome)); topo.appendChild(el('b', '', reais(x.feito) + ' de ' + reais(x.limite))); li.appendChild(topo);
  const b = el('i', 'nv-barra'); const pct = (v) => Math.min(100, 100 * v / x.limite).toFixed(1) + '%';
  const i = el('i'); i.style.width = pct(x.feito); b.appendChild(i);
  if (x.previsto && !passou) { const p = el('i', 'prev'); p.style.width = pct(Math.min(x.previsto, x.limite - x.feito)); b.appendChild(p); }
  li.appendChild(b);
  li.appendChild(el('small', 'muted', (passou ? 'passou ' + reais(x.feito - x.limite) : 'restam ' + reais(x.limite - x.feito)) + (x.previsto ? ' · ' + reais(x.previsto) + ' previstos' + (vaiPassar ? ', vai passar' : '') : '')));
  return li;
}
function abrirLimites() {
  const ym = hoje().slice(0, 7); const antes = [1, 2, 3].map((n) => gastoPorCategoria(somaMes(ym, -n))).filter((g) => g[LIMITE_TOTAL].feito);
  const cats = estado.categorias.filter((c) => c.tipo === 'despesa').sort((a, b) => ordenarNome(a, b, (c) => c.nome));
  abrirFolha('Limites de gasto', (c) => {
    c.appendChild(el('p', 'muted pequeno', 'Quanto você quer gastar, no máximo, por mês. Deixe vazio onde não quer limite. Vale de ' + nomeMes(ym).split(' ')[0].toLowerCase() + ' em diante.'));
    const f = el('form', 'formulario'); f.noValidate = true;
    const campos = [[LIMITE_TOTAL, 'Todos os gastos']].concat(cats.map((x) => [x.id, x.nome])).map(([id, nome]) => {
      const atual = limiteDe(id, ym); const i = campo(f, nome + ' (R$)', 'input', { inputmode: 'decimal', placeholder: 'sem limite', autocomplete: 'off' }, valorParaCampo(atual));
      const media = antes.length ? antes.reduce((t, g) => t + (g[id] ? g[id].feito : 0), 0) / antes.length : 0;
      if (media) i.after(el('small', 'muted media-limite', 'média de ' + reais(media) + (antes.length > 1 ? ' nos últimos ' + antes.length + ' meses' : ' no último mês')));
      return { id, atual, i };
    });
    const ok = el('button', 'primario largo espaco-cima', 'Salvar'); ok.type = 'submit'; f.appendChild(ok);
    f.onsubmit = (e) => {
      e.preventDefault(); const agora = new Date().toISOString(); const novos = [];
      for (const x of campos) {
        const v = x.i.value.trim() ? lerValor(x.i.value) : 0; if (!(v >= 0)) { avisar('Confira este valor'); x.i.focus(); return; }
        if (v !== x.atual) novos.push({ id: x.id + '@' + ym, categoria_id: x.id, valor: v, inicio: ym, registrado_em: agora });
      }
      const tem = (o) => estado.orcamentos.some((y) => y.id === o.id);
      if (novos.length) emLoteDe(() => { substituirVarios('Orcamentos', novos.filter(tem)); novos.filter((o) => !tem(o)).forEach((o) => registrar('Orcamentos', o)); });
      fecharFolha(); salvou(novos.length ? 'Limites salvos' : 'Nada mudou');
    };
    c.appendChild(f);
  });
}
// depois de lançar uma despesa: avisa se foi ela que fez a categoria (ou o total) passar do limite
function avisarLimite(antes, ym) {
  const x = limitesDoMes(ym).filter((l) => l.feito > l.limite && !antes.includes(l.id)).pop();
  if (x) avisar((x.id === LIMITE_TOTAL ? 'O mês' : x.nome) + ' passou do limite em ' + reais(x.feito - x.limite), 4500);
}
const limitesEstourados = (ym) => limitesDoMes(ym).filter((l) => l.feito > l.limite).map((l) => l.id);

// ---------- Transferência entre contas ----------
function abrirTransferencia(item) {
  const editar = !!item; item = item || {}; const normal = (x) => !ehInvest(x);
  if (!editar && estado.contas.filter(normal).length < 2) { avisar('Cadastre as duas contas primeiro'); irPara('cad-conta'); return; }
  abrirFolha(editar ? 'Editar transferência' : 'Transferência', (c) => {
    const f = el('form', 'formulario'); f.noValidate = true;
    const valor = campo(f, 'Valor (R$)', 'input', { inputmode: 'decimal', placeholder: '0,00', autocomplete: 'off' }, valorParaCampo(item.valor));
    const dia = campo(f, 'Data', 'input', { type: 'date' }, item.dia || hoje());
    const de = campo(f, 'Sai de', 'select', {}), para = campo(f, 'Entra em', 'select', {});
    opcoesContas(de, item.conta_id || pref('giro_ultima_conta', ''), null, normal);
    const destinos = () => opcoesContas(para, para.value || item.destino_id || '', null, (x) => normal(x) && x.id !== de.value); destinos(); de.onchange = destinos;
    const desc = campo(f, 'Descrição (opcional)', 'input', { maxlength: 60, autocomplete: 'off' }, item.descricao);
    botoesForm(f, editar, () => { if (!confirm('Apagar esta transferência de ' + reais(item.valor) + '?')) return; remover('Lancamentos', item.id); fecharFolha(); salvou('Transferência apagada'); });
    if (!editar) f.querySelector('.primario').textContent = 'Transferir';
    f.onsubmit = (e) => {
      e.preventDefault(); const v = lerValor(valor.value);
      if (!(v > 0)) { avisar('Informe o valor'); valor.focus(); return; }
      if (!ehDia(dia.value)) { avisar('Informe a data'); dia.focus(); return; }
      if (!de.value || !para.value || de.value === para.value) { avisar('Escolha as duas contas'); return; }
      gravarMovimento(item, { dia: dia.value, tipo: 'despesa', descricao: desc.value.trim(), valor: v, categoria: 'Transferência', conta_id: de.value, destino_id: para.value, natureza: 'transferencia' });
      fecharFolha(); salvou('Transferência de ' + reais(v));
    };
    c.appendChild(f); if (!editar) setTimeout(() => valor.focus(), 80);
  });
}
function gravarMovimento(item, dados) {
  const novo = Object.assign({ id: item.id || novoId() }, { categoria_id: '', meio: 'conta', cartao_id: '', obs: '', status: 'pago', pago_em: dados.dia, valor_previsto: '', fatura: '', compra_id: '', parcela: '', parcelas: '',
    serie_id: '', destino_id: '', financiamento_id: '', tags: '', descricao_banco: '', juros: '', registrado_em: new Date().toISOString() }, dados);
  novo.meio_nome = nomeMeio(novo) || '';
  if (item.id) substituirVarios('Lancamentos', [novo]); else registrar('Lancamentos', novo);
}

// ---------- Ajuste de saldo: a pessoa diz quanto o banco mostra, e a diferença entra sem contar como gasto nem ganho ----------
// Na conta de investimento, é o rendimento (ou a perda).
function abrirAjuste(conta) {
  const inv = ehInvest(conta); const atual = saldoConta(conta);
  abrirFolha(inv ? 'Atualizar investimento' : 'Ajustar saldo', (c) => {
    c.appendChild(el('p', 'muted pequeno', nomeConta(conta) + ' está com ' + reais(atual) + ' no Gênese. ' + (inv ? 'Coloque quanto o banco mostra hoje: a diferença entra como rendimento.' : 'Coloque quanto o banco mostra agora: a diferença corrige o saldo e não conta como gasto nem como receita.')));
    const f = el('form', 'formulario'); f.noValidate = true;
    const valor = campo(f, 'Saldo no banco (R$)', 'input', { inputmode: 'text', placeholder: '0,00', autocomplete: 'off' });
    const dif = el('div', 'muted pequeno'); dif.setAttribute('role', 'status'); f.appendChild(dif);
    const ler = () => { const t = valor.value.trim(); const v = t ? lerValor(t.replace(/^[-−]/, '')) : NaN; return /^[-−]/.test(t) ? -v : v; };
    const diferenca = () => Math.round(100 * (ler() - atual)) / 100;
    valor.oninput = () => { const d = diferenca(); dif.textContent = isNaN(d) ? '' : !d ? 'Já está igual.' : (inv ? (d > 0 ? 'Rendeu ' : 'Perdeu ') : 'Diferença: ' + (d > 0 ? '+ ' : '− ')) + reais(Math.abs(d)) + '.'; };
    const ok = el('button', 'primario largo espaco-cima', 'Salvar'); ok.type = 'submit'; f.appendChild(ok);
    f.onsubmit = (e) => {
      e.preventDefault(); const d = diferenca(); if (isNaN(d)) { avisar('Informe o saldo'); valor.focus(); return; }
      if (d) gravarMovimento({}, { dia: hoje(), tipo: d > 0 ? 'receita' : 'despesa', descricao: '', valor: Math.abs(d), categoria: inv ? 'Rendimento' : 'Ajuste de saldo', conta_id: conta.id, natureza: 'ajuste' });
      fecharFolha(); salvou(d ? 'Saldo atualizado' : 'O saldo já estava certo');
    };
    c.appendChild(f); setTimeout(() => valor.focus(), 80);
  });
}
function abrirAjusteFeito(l) {
  abrirFolha(nomeCategoria(l) === 'Sem categoria' ? 'Ajuste de saldo' : nomeCategoria(l), (c) => {
    const topo = el('div', 'fatura-total'); topo.appendChild(el('small', 'muted', [nomeMeio(l), diaCurto(l.dia)].filter(Boolean).join(' · '))); topo.appendChild(el('b', '', (l.tipo === 'receita' ? '+ ' : '− ') + reais(l.valor))); c.appendChild(topo);
    c.appendChild(el('p', 'muted pequeno', 'Não conta como gasto nem como receita. Para corrigir, apague e ajuste o saldo de novo.'));
    const b = el('button', 'cinza perigo largo', 'Apagar'); b.type = 'button'; b.onclick = () => { if (!confirm('Apagar este ajuste? O saldo volta ao que era.')) return; remover('Lancamentos', l.id); fecharFolha(); salvou('Ajuste apagado'); }; c.appendChild(b);
  });
}
