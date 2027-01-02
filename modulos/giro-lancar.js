/* G+iro: os formulários de lançamento. Despesa e receita, compra no cartão com parcelas, investimento, empréstimos e o atalho do iPhone.
 *
 * Os arquivos dividem as mesmas variáveis e são carregados em ordem pelo index.html.
 */
'use strict';

// ---------- Lançar despesa ou receita (conta, dinheiro, pix…) ----------
function abrirLancamento(tipoInicial, item, pre) {
  if (item && ehCartao(item)) { abrirCompraCartao(item.cartao_id, item); return; }
  if (item && item.natureza === 'investimento') { abrirInvestimento(item); return; }
  if (item && item.natureza === 'transferencia') { abrirTransferencia(item); return; }
  if (item && item.natureza === 'ajuste') { abrirAjusteFeito(item); return; }
  const editar = !!item;
  item = item || pre || {};
  let tipo = item.tipo || tipoInicial || 'despesa';
  let aPagar = editar ? previsto(item) : false;
  abrirFolha(editar ? 'Editar lançamento' : (tipo === 'receita' ? 'Nova receita' : 'Nova despesa'), (c) => {
    const f = el('form', 'formulario'); f.noValidate = true;
    f.appendChild(segmentado(TIPOS_LANCAMENTO, tipo, (v) => { tipo = v; montar(); }));
    const sit = el('div'); f.appendChild(sit);
    const valor = campo(f, 'Valor (R$)', 'input', { inputmode: 'decimal', placeholder: '0,00', autocomplete: 'off', required: '' }, valorParaCampo(item.valor));
    const duas = el('div', 'duas'); f.appendChild(duas);
    const dia = campo(duas, 'Data', 'input', { type: 'date', required: '' }, item.dia || hoje());
    const cat = campo(duas, 'Categoria', 'select', {});
    const desc = campo(f, 'Descrição', 'input', { maxlength: 60, placeholder: 'ex.: Conta de luz', autocomplete: 'off' }, item.descricao);
    const conta = campo(f, 'Conta', 'select', {});
    const repetir = campo(f, 'Repetir nos próximos meses', 'select', { opcoes: [['0', 'Não repetir'], ['fixa', 'Todo mês, sem data para acabar']].concat([2, 3, 4, 6, 12].map((n) => [String(n - 1), 'Por ' + n + ' meses (este e mais ' + (n - 1) + ')'])) });
    const tg = campoTags(f, item.tags);
    if (item.obs) f.appendChild(el('div', 'muted pequeno obs-antiga', 'Observação antiga: ' + item.obs));
    const dica = el('div', 'muted pequeno dica-campo'); f.appendChild(dica);

    function montar() {
      sit.innerHTML = '';
      sit.appendChild(segmentado(tipo === 'receita' ? [['0', 'Já recebida'], ['1', 'A receber']] : [['0', 'Já paga'], ['1', 'A pagar']], aPagar ? '1' : '0', (v) => { aPagar = v === '1'; montar(); }));
      valor.previousSibling.textContent = aPagar ? 'Valor previsto (R$)' : 'Valor (R$)';
      dia.previousSibling.textContent = aPagar ? 'Vencimento' : 'Data';
      conta.previousSibling.textContent = aPagar ? (tipo === 'receita' ? 'Conta onde vai cair (se souber)' : 'Conta do débito (se souber)') : (tipo === 'receita' ? 'Conta onde caiu' : 'Conta de onde saiu');
      repetir.closest('label').classList.toggle('escondido', editar || !aPagar);
      const catAtual = cat.value || item.categoria_id || '';
      cat.innerHTML = '';
      const cats = estado.categorias.filter((x) => x.tipo === tipo).sort((a, b) => ordenarNome(a, b, (x) => x.nome));
      cat.appendChild(Object.assign(el('option', '', '—'), { value: '' }));
      cats.forEach((x) => cat.appendChild(Object.assign(el('option', '', x.nome), { value: x.id })));
      const antiga = editar && item.categoria_id === catAtual && item.tipo === tipo && !cats.some((x) => x.id === catAtual) && catAtual;
      if (antiga) cat.appendChild(Object.assign(el('option', '', (item.categoria || 'Categoria') + ' (apagada)'), { value: catAtual }));
      cat.value = cats.some((x) => x.id === catAtual) || antiga ? catAtual : '';
      opcoesContas(conta, conta.value || item.conta_id || (aPagar ? '' : pref('giro_ultima_conta', '')), aPagar ? 'Ainda não sei' : 'Dinheiro / nenhuma conta');
      dica.textContent = aPagar ? 'Quando debitar (ou cair), toque no lançamento e em Confirmar para ajustar o valor e a conta. Só então ele mexe no saldo.'
        : !estado.contas.length ? 'Dica: cadastre suas contas em Resumo › Organizar para acompanhar o saldo.' : '';
    }
    montar();

    const botoes = el('div', 'form-botoes espaco-cima');
    if (editar) {
      const apagar = el('button', 'cinza perigo', 'Apagar'); apagar.type = 'button';
      apagar.onclick = () => {
        if (apagarMesDaFixa(item)) return;
        const futuros = item.serie_id ? estado.lancamentos.filter((x) => x.serie_id === item.serie_id && x.id !== item.id && previsto(x) && x.dia > item.dia) : [];
        if (futuros.length && confirm('Apagar também os ' + futuros.length + ' próximos meses previstos desta despesa? (Cancelar = apagar só este)')) {
          emLoteDe(() => futuros.forEach((x) => remover('Lancamentos', x.id)));
        } else if (!futuros.length && !confirm('Apagar este lançamento de ' + reais(item.valor) + '?')) return;
        remover('Lancamentos', item.id); fecharFolha(); salvou('Lançamento apagado');
      };
      botoes.appendChild(apagar);
      if (previsto(item)) {
        const conf = el('button', 'cinza', 'Confirmar'); conf.type = 'button';
        conf.onclick = () => abrirConfirmar(item);
        botoes.appendChild(conf);
      }
    }
    const ok = el('button', 'primario', editar ? 'Salvar' : 'Lançar'); ok.type = 'submit'; botoes.appendChild(ok);
    f.appendChild(botoes);

    f.onsubmit = (e) => {
      e.preventDefault();
      const v = lerValor(valor.value);
      if (!(v > 0)) { avisar('Informe um valor maior que zero'); valor.focus(); return; }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dia.value)) { avisar('Informe a data'); dia.focus(); return; }
      const ct = categoriaPorId(cat.value);
      const base = {
        tipo, descricao: desc.value.trim(), valor: v,
        categoria_id: cat.value, categoria: ct ? ct.nome : (cat.value === item.categoria_id ? item.categoria : ''),
        meio: conta.value ? 'conta' : '', conta_id: conta.value, cartao_id: '', obs: item.obs || '', tags: tg.valor(),
        status: aPagar ? 'previsto' : 'pago', pago_em: aPagar ? '' : (editar && item.pago_em ? item.pago_em : dia.value),
        valor_previsto: aPagar ? v : (item.valor_previsto || ''), fatura: '', compra_id: '', parcela: '', parcelas: '',
        serie_id: item.serie_id || '', registrado_em: new Date().toISOString(),
      };
      if (!aPagar && base.pago_em !== dia.value) base.pago_em = dia.value;
      const novo = Object.assign({}, editar ? item : {}, { id: editar ? item.id : novoId(), dia: dia.value }, base);
      novo.meio_nome = nomeMeio(novo) || '';
      if (!aPagar && conta.value) definirPref('giro_ultima_conta', conta.value);
      if (!editar && aPagar && repetir.value === 'fixa') {
        if (!novo.descricao && !ct) { avisar('Dê um nome, como Internet'); desc.focus(); return; }
        if (dia.value.slice(0, 7) < hoje().slice(0, 7)) { avisar('O vencimento é deste mês em diante'); dia.focus(); return; }
        registrar('Fixas', { id: novoId(), tipo, descricao: novo.descricao || ct.nome, valor: v, categoria_id: novo.categoria_id, categoria: novo.categoria, dia_mes: Number(dia.value.slice(8, 10)), a_cada: 1, meio: novo.meio, conta_id: novo.conta_id, cartao_id: '',
          tags: novo.tags, inicio: dia.value.slice(0, 7), fim: '', pular: '', registrado_em: novo.registrado_em });
        criarPrevistosDasFixas(); fecharFolha(); salvou('Conta fixa criada'); return;
      }
      const extras = Number(repetir.value) || 0; const mes = novo.dia.slice(0, 7), estourados = limitesEstourados(mes);
      if (editar) substituirVarios('Lancamentos', [novo]);
      else if (extras) {
        novo.serie_id = novoId();
        emLoteDe(() => {
          registrar('Lancamentos', novo);
          for (let i = 1; i <= extras; i++) {
            const ym = somaMes(dia.value.slice(0, 7), i);
            registrar('Lancamentos', Object.assign({}, novo, { id: novoId(), dia: diaNoMes(ym, dia.value.slice(8, 10)) }));
          }
        });
      } else registrar('Lancamentos', novo);
      if (secao === 'lancamentos') mesTela = novo.dia.slice(0, 7);
      fecharFolha();
      salvou((tipo === 'receita' ? 'Receita ' : 'Despesa ') + reais(v) + (editar ? ' salva' : aPagar ? ' prevista' + (extras ? ' por ' + (extras + 1) + ' meses' : '') : ' lançada'));
      if (!aPagar && tipo === 'despesa') avisarLimite(estourados, mes);
    };
    c.appendChild(f);
    if (!editar) setTimeout(() => valor.focus(), 80);
  });
}

// confirmar um previsto: o valor certo, a data e a conta em que debitou (ou caiu). A partir daí entra no saldo.
function abrirConfirmar(l) {
  const rec = l.tipo === 'receita';
  abrirFolha(rec ? 'Confirmar recebimento' : 'Confirmar pagamento', (c) => {
    c.appendChild(el('p', 'muted pequeno', (l.descricao || nomeCategoria(l)) + ' · previsto ' + reais(l.valor_previsto || l.valor) + ' para ' + diaCurto(l.dia) + '.'));
    const f = el('form', 'formulario'); f.noValidate = true;
    const valor = campo(f, rec ? 'Valor recebido (R$)' : 'Valor debitado (R$)', 'input', { inputmode: 'decimal', autocomplete: 'off' }, valorParaCampo(l.valor));
    const data = campo(f, rec ? 'Data em que caiu' : 'Data do débito', 'input', { type: 'date' }, l.dia <= hoje() ? l.dia : hoje());
    const conta = campo(f, rec ? 'Conta onde caiu' : 'Conta do débito', 'select', {});
    opcoesContas(conta, l.conta_id || pref('giro_ultima_conta', ''), 'Dinheiro / nenhuma conta');
    const ok = el('button', 'primario largo espaco-cima', 'Confirmar'); ok.type = 'submit'; f.appendChild(ok);
    f.onsubmit = (e) => {
      e.preventDefault();
      const v = lerValor(valor.value);
      if (!(v > 0)) { avisar('Informe o valor'); valor.focus(); return; }
      const novo = Object.assign({}, l, { valor: v, valor_previsto: l.valor_previsto || l.valor, pago_em: data.value || hoje(), status: 'pago',
        meio: conta.value ? 'conta' : '', conta_id: conta.value, registrado_em: new Date().toISOString() });
      novo.meio_nome = nomeMeio(novo) || '';
      if (conta.value) definirPref('giro_ultima_conta', conta.value);
      substituirVarios('Lancamentos', [novo]);
      fecharFolha(); salvou((rec ? 'Recebimento' : 'Pagamento') + ' de ' + reais(v) + ' confirmado');
    };
    c.appendChild(f);
  });
}

// ---------- Compra no cartão (com parcelas) ----------
// Parcela "3 de 4" na fatura escolhida: as parcelas 1 e 2 vão para as duas faturas anteriores (já confirmadas)
// e a 4 para a fatura seguinte, como prevista (para conferir quando a fatura fechar).
function opcoesFatura(sel, cartao, atual) {
  sel.innerHTML = '';
  if (!cartao) { sel.appendChild(Object.assign(el('option', '', 'Escolha o cartão'), { value: '' })); return; }
  const ab = faturaAberta(cartao);
  const meses = []; for (let i = -6; i <= 3; i++) meses.push(somaMes(ab, i));
  if (atual && meses.indexOf(atual) < 0) {
    // fatura antiga (ex.: PDF importado): mostra os meses em volta dela também
    for (let x = somaMes(atual < ab ? atual : somaMes(ab, 3), atual < ab ? -2 : 1); x <= somaMes(atual > ab ? atual : somaMes(ab, -6), 2) && meses.length < 40; x = somaMes(x, 1)) if (meses.indexOf(x) < 0) meses.push(x);
  }
  meses.sort().forEach((m) => {
    const st = statusFatura(cartao.id, m);
    const txt = mesCurto(m) + ' · vence ' + diaCurto(vencimentoFatura(cartao, m)) + (m === ab ? ' · em aberto' : st === 'fechada' ? ' · fechada' : st === 'paga' ? ' · paga' : '');
    sel.appendChild(Object.assign(el('option', '', txt), { value: m }));
  });
  sel.value = atual && meses.indexOf(atual) >= 0 ? atual : ab;
}

function abrirCompraCartao(cartaoId, item, pre) {
  const editar = !!item;
  item = item || pre || {};
  if (!estado.cartoes.length) { avisar('Cadastre um cartão primeiro'); irPara('cad-cartao'); return; }
  let tipo = item.tipo || 'despesa';
  let comoTotal = false;
  abrirFolha(editar ? 'Editar compra no cartão' : 'Compra no cartão', (c) => {
    const f = el('form', 'formulario'); f.noValidate = true;
    const cart = campo(f, 'Cartão', 'select', { opcoes: cartoesOrdenados().map((x) => [x.id, nomeCartao(x)]) },
      item.cartao_id || cartaoId || pref('giro_ultimo_cartao', '') || cartoesOrdenados()[0].id);
    if (!cartaoPorId(cart.value)) cart.value = cartoesOrdenados()[0].id;
    const duas = el('div', 'duas'); f.appendChild(duas);
    const dia = campo(duas, 'Data da compra', 'input', { type: 'date', required: '' }, item.dia || hoje());
    const cat = campo(duas, 'Categoria', 'select', {});
    const desc = campo(f, 'Descrição', 'input', { maxlength: 60, placeholder: 'ex.: Farmácia', autocomplete: 'off' }, item.descricao);
    // parcela atual / total
    const parc = el('div', 'duas'); f.appendChild(parc);
    const pAt = campo(parc, 'Parcela atual', 'input', { type: 'number', inputmode: 'numeric', min: 1, max: 48 }, item.parcela || 1);
    const pTot = campo(parc, 'Total de parcelas', 'input', { type: 'number', inputmode: 'numeric', min: 1, max: 48 }, item.parcelas || 1);
    const segValor = el('div'); f.appendChild(segValor);
    const valor = campo(f, 'Valor da parcela (R$)', 'input', { inputmode: 'decimal', placeholder: '0,00', autocomplete: 'off', required: '' }, valorParaCampo(item.valor));
    const fat = campo(f, 'Fatura desta parcela', 'select', {});
    const tg = campoTags(f, item.tags);
    const obs = tg.label;
    if (item.obs) f.appendChild(el('div', 'muted pequeno obs-antiga', 'Observação antiga: ' + item.obs));
    const resumoBox = el('div', 'resumo-parcelas'); f.appendChild(resumoBox);
    let est = null;
    if (editar) {
      const lbl = el('label', 'marcar'); est = el('input'); est.type = 'checkbox'; est.checked = !previsto(item);
      lbl.appendChild(est); lbl.appendChild(document.createTextNode(' Já apareceu na fatura (confirmada)')); f.insertBefore(lbl, obs.closest('label'));
      [pAt, pTot].forEach((x) => { x.disabled = true; });
    }
    const tipoBox = el('label', 'marcar'); const estorno = el('input'); estorno.type = 'checkbox'; estorno.checked = tipo === 'receita';
    tipoBox.appendChild(estorno); tipoBox.appendChild(document.createTextNode(' É estorno ou crédito (abate da fatura)')); f.insertBefore(tipoBox, obs.closest('label'));
    estorno.onchange = () => { tipo = estorno.checked ? 'receita' : 'despesa'; montarCats(); atualizar(); };

    function montarCats() {
      const catAtual = cat.value || item.categoria_id || '';
      cat.innerHTML = '';
      const cats = estado.categorias.filter((x) => x.tipo === tipo).sort((a, b) => ordenarNome(a, b, (x) => x.nome));
      cat.appendChild(Object.assign(el('option', '', '—'), { value: '' }));
      cats.forEach((x) => cat.appendChild(Object.assign(el('option', '', x.nome), { value: x.id })));
      cat.value = cats.some((x) => x.id === catAtual) ? catAtual : '';
    }
    montarCats();
    opcoesFatura(fat, cartaoPorId(cart.value), item.fatura || '');
    cart.onchange = () => { opcoesFatura(fat, cartaoPorId(cart.value), ''); atualizar(); };

    const nAt = () => Math.max(1, Math.round(Number(pAt.value) || 1));
    const nTot = () => Math.max(nAt(), Math.round(Number(pTot.value) || 1));
    function valores() {
      const v = lerValor(valor.value); const n = nTot();
      if (!(v > 0)) return null;
      if (!comoTotal || editar) return Array(n).fill(v);
      const cent = Math.round(v * 100); const b = Math.floor(cent / n);
      return Array.from({ length: n }, (x, i) => (b + (i < cent - b * n ? 1 : 0)) / 100); // os centavos que sobram vão nas primeiras
    }
    function atualizar() {
      const n = nTot();
      segValor.innerHTML = '';
      if (n > 1 && !editar) segValor.appendChild(segmentado([['p', 'Valor da parcela'], ['t', 'Valor total']], comoTotal ? 't' : 'p', (v) => { comoTotal = v === 't'; atualizar(); }));
      valor.previousSibling.textContent = n > 1 && comoTotal && !editar ? 'Valor total da compra (R$)' : 'Valor da parcela (R$)';
      resumoBox.innerHTML = '';
      const vs = valores(); const F = fat.value;
      if (editar || n < 2 || !vs || !F) return;
      const k = nAt();
      const linhas = [];
      for (let i = 1; i <= n; i++) {
        const m = somaMes(F, i - k);
        linhas.push([i + '/' + n, mesCurto(m), reais(vs[i - 1]), i > k ? 'prevista' : i === k ? 'esta fatura' : 'já confirmada']);
      }
      const t = el('table', 'tabela'); const tb = el('tbody');
      linhas.forEach((r) => { const tr = el('tr'); r.forEach((x, j) => tr.appendChild(el('td', j === 2 ? 'num' : j === 3 ? 'muted' : '', x))); tb.appendChild(tr); });
      t.appendChild(tb);
      resumoBox.appendChild(el('div', 'sub-rotulo', 'Como fica'));
      resumoBox.appendChild(t);
      resumoBox.appendChild(el('div', 'muted pequeno', 'Parcelas anteriores entram nas faturas passadas. As próximas ficam previstas até você conferir a fatura.'));
    }
    [pAt, pTot, valor].forEach((x) => x.addEventListener('input', atualizar));
    fat.addEventListener('change', atualizar);
    atualizar();

    const botoes = el('div', 'form-botoes espaco-cima');
    if (editar) {
      const apagar = el('button', 'cinza perigo', 'Apagar'); apagar.type = 'button';
      apagar.onclick = () => {
        if (apagarMesDaFixa(item)) return;
        const irmas = item.compra_id ? estado.lancamentos.filter((x) => x.compra_id === item.compra_id && x.id !== item.id) : [];
        if (irmas.length && confirm('Apagar a compra inteira (' + (irmas.length + 1) + ' parcelas)? Cancelar = escolher apagar só esta parcela.')) {
          emLoteDe(() => irmas.forEach((x) => remover('Lancamentos', x.id)));
        } else if (!confirm('Apagar ' + (item.parcelas > 1 ? 'só a parcela ' + item.parcela + '/' + item.parcelas : 'esta compra') + ' de ' + reais(item.valor) + '?')) return;
        remover('Lancamentos', item.id); fecharFolha(); salvou('Compra apagada');
      };
      botoes.appendChild(apagar);
    }
    const ok = el('button', 'primario', editar ? 'Salvar' : 'Lançar'); ok.type = 'submit'; botoes.appendChild(ok);
    f.appendChild(botoes);

    f.onsubmit = (e) => {
      e.preventDefault();
      const vs = valores();
      if (!vs) { avisar('Informe um valor maior que zero'); valor.focus(); return; }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dia.value)) { avisar('Informe a data da compra'); dia.focus(); return; }
      if (!fat.value) { avisar('Escolha a fatura'); return; }
      const cartao = cartaoPorId(cart.value);
      const ct = categoriaPorId(cat.value);
      const agora = new Date().toISOString();
      const comum = {
        dia: dia.value, tipo, descricao: desc.value.trim(), categoria_id: cat.value, categoria: ct ? ct.nome : (cat.value === item.categoria_id ? item.categoria : ''),
        meio: 'cartao', conta_id: '', cartao_id: cartao.id, meio_nome: nomeCartao(cartao), obs: item.obs || '', tags: tg.valor(), pago_em: '', valor_previsto: '', serie_id: '', registrado_em: agora,
      };
      definirPref('giro_ultimo_cartao', cartao.id);
      if (editar) {
        const novo = Object.assign({}, item, comum, { valor: vs[0], fatura: fat.value, status: est.checked ? 'confirmado' : 'previsto' });
        // descrição, categoria e cartão valem para todas as parcelas da compra
        const irmas = item.compra_id ? estado.lancamentos.filter((x) => x.compra_id === item.compra_id && x.id !== item.id)
          .map((x) => Object.assign({}, x, { descricao: comum.descricao, categoria_id: comum.categoria_id, categoria: comum.categoria, cartao_id: comum.cartao_id, meio_nome: comum.meio_nome, tags: comum.tags, tipo, registrado_em: agora })) : [];
        substituirVarios('Lancamentos', [novo].concat(irmas));
        fecharFolha(); salvou('Compra salva'); return;
      }
      const n = nTot(), k = nAt(), compra = novoId(), fatura = fat.value, estourados = limitesEstourados(fatura);
      emLoteDe(() => {
        for (let i = 1; i <= n; i++) {
          registrar('Lancamentos', Object.assign({}, comum, {
            id: novoId(), valor: vs[i - 1], fatura: somaMes(fat.value, i - k), status: i > k ? 'previsto' : 'confirmado',
            compra_id: n > 1 ? compra : '', parcela: n > 1 ? i : '', parcelas: n > 1 ? n : '',
          }));
        }
      });
      fecharFolha();
      salvou('Compra de ' + reais(vs.reduce((a, b) => a + b, 0)) + (n > 1 ? ' em ' + n + 'x' : '') + ' lançada');
      if (tipo === 'despesa') avisarLimite(estourados, fatura);
    };
    c.appendChild(f);
    if (!editar) setTimeout(() => valor.focus(), 80);
  });
}

// ---------- Novo lançamento: escolher o tipo ----------
const TIPOS_DE_LANCAMENTO = [
  ['debito', 'menos', 'Despesa', 'Débito, pix, boleto ou dinheiro, já paga ou a pagar.'],
  ['receita', 'mais', 'Receita', 'Salário, reembolso ou outra entrada, já recebida ou a receber.'],
  ['cartao', 'cartao', 'Cartão de crédito', 'Compra à vista ou parcelada, na fatura do cartão.'],
  ['transferencia', 'troca', 'Transferência', 'De uma conta sua para outra. Não conta como gasto.'],
  ['investimento', 'invest', 'Investimento', 'Sai da conta e entra na sua conta de investimento.'],
  ['financiamento', 'financ', 'Empréstimos e financiamentos', 'Parcelas de empréstimo, financiamento ou consórcio, com o saldo devedor.'],
];
function abrirNovoLancamento() {
  abrirFolha('Novo lançamento', (c) => {
    const box = el('div', 'lista-modulos escolha-despesa');
    TIPOS_DE_LANCAMENTO.forEach(([id, ic, nome, desc]) => {
      const b = el('button', 'modulo'); b.type = 'button';
      b.innerHTML = '<svg><use href="#i-' + ic + '"/></svg>';
      const t = el('div', 'mod-txt'); t.appendChild(el('b', '', nome)); t.appendChild(el('small', '', desc)); b.appendChild(t);
      b.appendChild(el('span', 'marca-escolha', '›'));
      b.onclick = () => {
        fecharFolha();
        if (id === 'debito') abrirLancamento('despesa');
          else if (id === 'receita') abrirLancamento('receita');
        else if (id === 'cartao') abrirCompraCartao();
        else if (id === 'transferencia') abrirTransferencia();
        else if (id === 'investimento') abrirInvestimento();
        else abrirFinanciamentos();
      };
      box.appendChild(b);
    });
    c.appendChild(box);
  });
}

// ---------- Investimento: aplicação (conta → investimento) ou resgate (investimento → conta) ----------
function abrirInvestimento(item, noDia) {
  const editar = !!item;
  item = item || {};
  const invs = estado.contas.filter(ehInvest), corr = estado.contas.filter((x) => !ehInvest(x));
  if (!invs.length || !corr.length) {
    abrirFolha('Investimento', (c) => {
      c.appendChild(el('p', 'muted', !invs.length ? 'Cadastre primeiro a conta de investimento (em Contas, escolha o tipo Investimento). O saldo dela mostra quanto você tem investido.'
        : 'Cadastre primeiro a conta corrente de onde sai o dinheiro.'));
      const b = el('button', 'primario largo', 'Cadastrar conta'); b.type = 'button';
      b.onclick = () => { fecharFolha(); irPara('cad-conta'); abrirCadastro(CADASTROS['cad-conta']); };
      c.appendChild(b);
    });
    return;
  }
  let resgate = editar ? ehInvest(contaPorId(item.conta_id)) : false;
  abrirFolha(editar ? 'Editar investimento' : 'Investimento', (c) => {
    const f = el('form', 'formulario'); f.noValidate = true;
    f.appendChild(segmentado([['0', 'Aplicar'], ['1', 'Resgatar']], resgate ? '1' : '0', (v) => { resgate = v === '1'; montar(); }));
    const valor = campo(f, 'Valor (R$)', 'input', { inputmode: 'decimal', placeholder: '0,00', autocomplete: 'off' }, valorParaCampo(item.valor));
    const dia = campo(f, 'Data', 'input', { type: 'date' }, item.dia || noDia || hoje());
    const de = campo(f, 'Sai de', 'select', {});
    const para = campo(f, 'Entra em', 'select', {});
    const desc = campo(f, 'Descrição (opcional)', 'input', { maxlength: 60, placeholder: 'ex.: CDB 110%', autocomplete: 'off' }, item.descricao);
    function montar() {
      opcoesContas(de, item.conta_id || pref(resgate ? 'giro_ultimo_invest' : 'giro_ultima_conta', ''), null, (x) => ehInvest(x) === resgate);
      opcoesContas(para, item.destino_id || pref(resgate ? 'giro_ultima_conta' : 'giro_ultimo_invest', ''), null, (x) => ehInvest(x) !== resgate);
    }
    montar();
    const botoes = el('div', 'form-botoes espaco-cima');
    if (editar) {
      const ap = el('button', 'cinza perigo', 'Apagar'); ap.type = 'button';
      ap.onclick = () => { if (!confirm('Apagar este investimento de ' + reais(item.valor) + '?')) return; remover('Lancamentos', item.id); fecharFolha(); salvou('Investimento apagado'); };
      botoes.appendChild(ap);
    }
    const ok = el('button', 'primario', editar ? 'Salvar' : (resgate ? 'Resgatar' : 'Aplicar')); ok.type = 'submit'; botoes.appendChild(ok);
    f.appendChild(botoes);
    f.onsubmit = (e) => {
      e.preventDefault();
      const v = lerValor(valor.value);
      if (!(v > 0)) { avisar('Informe o valor'); valor.focus(); return; }
      if (!de.value || !para.value || de.value === para.value) { avisar('Escolha as duas contas'); return; }
      const novo = Object.assign({}, item, {
        id: editar ? item.id : novoId(), dia: dia.value || hoje(), tipo: 'despesa', descricao: desc.value.trim(), valor: v,
        categoria_id: '', categoria: resgate ? 'Resgate' : 'Investimento', meio: 'conta', conta_id: de.value, cartao_id: '', obs: '',
        status: 'pago', pago_em: dia.value || hoje(), valor_previsto: '', fatura: '', compra_id: '', parcela: '', parcelas: '', serie_id: '',
        natureza: 'investimento', destino_id: para.value, financiamento_id: '', registrado_em: new Date().toISOString(),
      });
      novo.meio_nome = nomeConta(contaPorId(de.value)) + ' → ' + nomeConta(contaPorId(para.value));
      definirPref(resgate ? 'giro_ultimo_invest' : 'giro_ultima_conta', de.value);
      definirPref(resgate ? 'giro_ultima_conta' : 'giro_ultimo_invest', para.value);
      if (editar) substituirVarios('Lancamentos', [novo]); else registrar('Lancamentos', novo);
      fecharFolha(); salvou((resgate ? 'Resgate de ' : 'Aplicação de ') + reais(v));
    };
    c.appendChild(f);
    if (!editar) setTimeout(() => valor.focus(), 80);
  });
}

// ---------- Empréstimos e financiamentos ----------
const TIPOS_FIN = ['Financiamento', 'Empréstimo', 'Consórcio', 'Outro'];
const finPorId = (id) => estado.financiamentos.find((x) => x.id === id);
const parcelasFin = (fin) => estado.lancamentos.filter((l) => l.financiamento_id === fin.id).sort((a, b) => (Number(a.parcela) || 0) - (Number(b.parcela) || 0));
function saldoDevedor(fin) {
  let s = Number(fin.saldo_inicial) || 0;
  parcelasFin(fin).forEach((l) => { if (!previsto(l) && (Number(l.parcela) || 0) >= (Number(fin.parcela_inicial) || 1)) s -= Number(l.valor) || 0; });
  return Math.max(0, Math.round(s * 100) / 100);
}
const proximaParcela = (fin) => parcelasFin(fin).find(previsto);
const nomeFin = (fin) => fin.nome || fin.tipo || 'Financiamento';

function abrirFinanciamentos() {
  abrirFolha('Empréstimos e financiamentos', (c) => {
    const lista = estado.financiamentos.slice().sort((a, b) => ordenarNome(a, b, nomeFin));
    if (lista.length) {
      c.appendChild(el('div', 'sub-rotulo', 'Escolha para validar uma parcela'));
      const ul = el('ul');
      lista.forEach((fin) => {
        const px = proximaParcela(fin);
        const li = el('li', 'item-clica'); const t = el('div', 'item-txt');
        t.appendChild(el('span', 'ml', nomeFin(fin)));
        t.appendChild(el('small', '', 'saldo devedor ' + reais(saldoDevedor(fin)) + (px ? ' · próxima ' + px.parcela + '/' + px.parcelas + ' em ' + diaCurto(px.dia) : ' · quitado')));
        li.appendChild(t); li.appendChild(el('span', 'marca-escolha', '›'));
        li.onclick = () => abrirFinanciamento(fin);
        ul.appendChild(li);
      });
      c.appendChild(ul);
    } else c.appendChild(el('p', 'muted pequeno', 'Cadastre o empréstimo ou financiamento uma vez: o app lança as parcelas que já foram pagas e as próximas, para você validar no vencimento.'));
    const b = el('button', 'primario largo com-icone espaco-cima', ''); b.type = 'button';
    b.innerHTML = '<svg><use href="#i-mais"/></svg>Novo empréstimo ou financiamento';
    b.onclick = () => abrirFormFinanciamento();
    c.appendChild(b);
  });
}

function abrirFormFinanciamento(fin) {
  const editar = !!fin;
  fin = fin || {};
  abrirFolha(editar ? 'Editar ' + nomeFin(fin).toLowerCase() : 'Novo empréstimo ou financiamento', (c) => {
    const f = el('form', 'formulario'); f.noValidate = true;
    const nome = campo(f, 'Nome', 'input', { maxlength: 40, placeholder: 'ex.: Financiamento do carro', autocomplete: 'off' }, fin.nome);
    const duas = el('div', 'duas'); f.appendChild(duas);
    const tipo = campo(duas, 'Tipo', 'select', { opcoes: TIPOS_FIN }, fin.tipo || 'Financiamento');
    const credor = campo(duas, 'Banco ou empresa', 'input', { list: 'lista-bancos-fin', maxlength: 40, autocomplete: 'off' }, fin.credor);
    const dl = el('datalist'); dl.id = 'lista-bancos-fin'; BANCOS.forEach((x) => { const o = el('option'); o.value = x; dl.appendChild(o); }); f.appendChild(dl);
    const saldo = campo(f, 'Saldo devedor hoje (R$)', 'input', { inputmode: 'decimal', placeholder: '0,00', autocomplete: 'off' }, editar ? valorParaCampo(saldoDevedor(fin)) : '');
    f.appendChild(el('div', 'muted pequeno dica-campo', 'O valor que falta pagar, como aparece no app do banco. As parcelas que você validar daqui para frente são descontadas dele.'));
    let pAt, pTot, valor, venc, primeira;
    if (!editar) {
      const d2 = el('div', 'duas'); f.appendChild(d2);
      pAt = campo(d2, 'Próxima parcela a pagar', 'input', { type: 'number', inputmode: 'numeric', min: 1, max: 600, placeholder: 'ex.: 6' }, 1);
      pTot = campo(d2, 'Total de parcelas', 'input', { type: 'number', inputmode: 'numeric', min: 1, max: 600, placeholder: 'ex.: 10' }, '');
      const d3 = el('div', 'duas'); f.appendChild(d3);
      valor = campo(d3, 'Valor da parcela (R$)', 'input', { inputmode: 'decimal', placeholder: '0,00', autocomplete: 'off' });
      venc = campo(d3, 'Dia de vencimento', 'input', { type: 'number', inputmode: 'numeric', min: 1, max: 31, placeholder: 'ex.: 5' });
      primeira = campo(f, 'Vencimento da próxima parcela', 'input', { type: 'date' });
      venc.addEventListener('input', () => {
        const d = Math.round(Number(venc.value)); if (!(d >= 1 && d <= 31)) return;
        const ym = hoje().slice(0, 7); const v = diaNoMes(ym, d);
        primeira.value = v >= hoje() ? v : diaNoMes(somaMes(ym, 1), d);
      });
    }
    const conta = campo(f, 'Conta do débito', 'select', {}); opcoesContas(conta, fin.conta_id || pref('giro_ultima_conta', ''), 'Ainda não sei', (x) => !ehInvest(x));
    const resumoBox = el('div', 'muted pequeno'); f.appendChild(resumoBox);
    if (!editar) {
      const atualizar = () => {
        const k = Math.round(Number(pAt.value)) || 1, n = Math.round(Number(pTot.value)) || 0;
        resumoBox.textContent = n >= k ? (k > 1 ? 'As parcelas 1 a ' + (k - 1) + ' entram como já pagas (histórico, sem mexer no saldo devedor). ' : '') +
          'As parcelas ' + k + ' a ' + n + ' ficam a pagar, uma por mês, para você validar no vencimento.' : '';
      };
      [pAt, pTot].forEach((x) => x.addEventListener('input', atualizar));
    }
    const botoes = el('div', 'form-botoes espaco-cima');
    if (editar) {
      const ap = el('button', 'cinza perigo', 'Apagar'); ap.type = 'button';
      ap.onclick = () => {
        if (!confirm('Apagar ' + nomeFin(fin) + ' e todas as suas parcelas?')) return;
        emLoteDe(() => parcelasFin(fin).forEach((l) => remover('Lancamentos', l.id)));
        remover('Financiamentos', fin.id); fecharFolha(); salvou('Apagado');
      };
      botoes.appendChild(ap);
    }
    const ok = el('button', 'primario', editar ? 'Salvar' : 'Cadastrar'); ok.type = 'submit'; botoes.appendChild(ok);
    f.appendChild(botoes);
    f.onsubmit = (e) => {
      e.preventDefault();
      const sd = lerValor(saldo.value);
      if (!(sd >= 0) || !saldo.value.trim()) { avisar('Informe o saldo devedor'); saldo.focus(); return; }
      const agora = new Date().toISOString();
      if (editar) {
        // corrigir o saldo devedor: passa a contar a partir de hoje, a partir da próxima parcela a pagar
        const px = proximaParcela(fin);
        const novo = Object.assign({}, fin, { nome: nome.value.trim(), tipo: tipo.value, credor: credor.value.trim(), conta_id: conta.value, registrado_em: agora });
        if (sd !== saldoDevedor(fin)) Object.assign(novo, { saldo_inicial: sd, saldo_desde: hoje(), parcela_inicial: px ? Number(px.parcela) : (Number(fin.parcelas) || 0) + 1 });
        substituirVarios('Financiamentos', [novo]);
        // parcelas ainda a pagar passam a usar a conta escolhida
        const prev = parcelasFin(fin).filter(previsto).map((l) => Object.assign({}, l, { conta_id: conta.value, meio: conta.value ? 'conta' : '', descricao: novo.nome || l.descricao, registrado_em: agora }));
        prev.forEach((l) => { l.meio_nome = nomeMeio(l) || ''; });
        if (prev.length) substituirVarios('Lancamentos', prev);
        fecharFolha(); salvou('Alteração salva'); return;
      }
      const k = Math.round(Number(pAt.value)) || 1, n = Math.round(Number(pTot.value)) || 0;
      const vp = lerValor(valor.value), dv = Math.round(Number(venc.value));
      if (!(n >= k)) { avisar('O total de parcelas deve ser maior ou igual à próxima'); pTot.focus(); return; }
      if (!(vp > 0)) { avisar('Informe o valor da parcela'); valor.focus(); return; }
      if (!(dv >= 1 && dv <= 31)) { avisar('Dia de vencimento entre 1 e 31'); venc.focus(); return; }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(primeira.value)) { avisar('Informe o vencimento da próxima parcela'); primeira.focus(); return; }
      const novo = { id: novoId(), nome: nome.value.trim() || tipo.value, tipo: tipo.value, credor: credor.value.trim(), saldo_inicial: sd, saldo_desde: hoje(),
        parcela_inicial: k, parcelas: n, valor_parcela: vp, vencimento: dv, conta_id: conta.value, registrado_em: agora };
      if (conta.value) definirPref('giro_ultima_conta', conta.value);
      emLoteDe(() => {
        registrar('Financiamentos', novo);
        const ym0 = primeira.value.slice(0, 7);
        for (let i = 1; i <= n; i++) {
          const dia = i === k ? primeira.value : diaNoMes(somaMes(ym0, i - k), dv);
          const l = { id: novoId(), dia, tipo: 'despesa', descricao: novo.nome, valor: vp, categoria_id: '', categoria: 'Empréstimos e financiamentos',
            meio: i < k ? '' : (conta.value ? 'conta' : ''), conta_id: i < k ? '' : conta.value, cartao_id: '', obs: i < k ? 'já paga antes do cadastro' : '',
            status: i < k ? 'pago' : 'previsto', pago_em: i < k ? dia : '', valor_previsto: i < k ? '' : vp, fatura: '', compra_id: '', parcela: i, parcelas: n, serie_id: '',
            natureza: 'financiamento', destino_id: '', financiamento_id: novo.id, registrado_em: agora };
          l.meio_nome = nomeMeio(l) || '';
          registrar('Lancamentos', l);
        }
      });
      fecharFolha(); salvou(novo.nome + ' cadastrado');
    };
    c.appendChild(f);
  });
}

function abrirFinanciamento(fin) {
  abrirFolha(nomeFin(fin), (c) => {
    const topo = el('div', 'fatura-total'); topo.appendChild(el('small', 'muted', 'Saldo devedor')); topo.appendChild(el('b', '', reais(saldoDevedor(fin))));
    c.appendChild(topo);
    const pagas = parcelasFin(fin).filter((l) => !previsto(l)).length;
    c.appendChild(el('p', 'muted pequeno', [fin.tipo, fin.credor, pagas + ' de ' + fin.parcelas + ' parcelas pagas', 'vence dia ' + fin.vencimento].filter(Boolean).join(' · ')));
    const ed = el('button', 'cinza largo', 'Editar ou corrigir o saldo devedor'); ed.type = 'button'; ed.onclick = () => abrirFormFinanciamento(fin); c.appendChild(ed);
    const ul = el('ul', 'espaco-cima');
    const ps = parcelasFin(fin);
    ps.filter(previsto).concat(ps.filter((l) => !previsto(l)).reverse()).forEach((l) => {
      const li = itemLancamento(l, true);
      if (previsto(l)) {
        const b = el('button', 'cinza pequeno-btn', 'Validar'); b.type = 'button';
        b.onclick = (e) => { e.stopPropagation(); abrirConfirmar(l); };
        li.appendChild(b);
      }
      ul.appendChild(li);
    });
    c.appendChild(ul);
    c.appendChild(el('div', 'muted pequeno legenda', 'Toque em Validar quando a parcela debitar. Dá para mudar o valor (ex.: uma entrada diferente) e a conta. Só as parcelas validadas descontam do saldo devedor e da conta.'));
  });
}

// ---------- Atalho do iPhone: o endereço traz o lançamento pronto ----------
// ?lancar=despesa|receita|cartao&valor=35,90&cat=Alimentação&desc=Mercado&conta=Nubank&cartao=4321
// O app guarda os dados (sobrevivem à entrada no Google), limpa o endereço e abre o formulário preenchido.
function guardarAtalho() {
  const q = new URLSearchParams(location.search);
  if (!q.has('lancar') && !q.has('valor')) return;
  const d = {}; ['lancar', 'valor', 'cat', 'desc', 'conta', 'cartao', 'tags'].forEach((k) => { if (q.get(k)) d[k] = String(q.get(k)).slice(0, 80); });
  try { sessionStorage.setItem('guia-giro-atalho', JSON.stringify(d)); } catch (e) { /* */ }
  history.replaceState(null, '', base() + location.hash);
}
function abrirAtalhoPendente() {
  let d = null;
  try { d = JSON.parse(sessionStorage.getItem('guia-giro-atalho') || 'null'); sessionStorage.removeItem('guia-giro-atalho'); } catch (e) { /* */ }
  if (!d) return;
  const tipo = d.lancar === 'receita' ? 'receita' : 'despesa';
  const parecido = (a, b) => { const x = semAcento(a).trim(), y = semAcento(b).trim(); return !!x && !!y && (x === y || x.indexOf(y) === 0 || y.indexOf(x) === 0); };
  const cat = d.cat ? estado.categorias.find((c) => c.tipo === tipo && semAcento(c.nome) === semAcento(d.cat)) || estado.categorias.find((c) => c.tipo === tipo && parecido(c.nome, d.cat)) : null;
  const v = lerValor(d.valor);
  const pre = { tipo, valor: v > 0 ? v : '', descricao: d.desc || (d.cat && !cat ? d.cat : ''), categoria_id: cat ? cat.id : '', tags: d.tags ? tagsDe({ tags: d.tags }).join(' ') : '' };
  if (d.conta) { const ct = estado.contas.find((c) => parecido(nomeConta(c), d.conta) || parecido(c.banco, d.conta)); if (ct) pre.conta_id = ct.id; }
  if (d.lancar === 'cartao' || d.cartao) {
    const k = d.cartao ? estado.cartoes.find((c) => c.final === d.cartao || parecido(nomeCartao(c), d.cartao) || parecido(c.apelido, d.cartao)) : null;
    setTimeout(() => abrirCompraCartao(k ? k.id : '', null, pre), 150);
  } else setTimeout(() => abrirLancamento(tipo, null, pre), 150);
}

// pagamentos de fatura de uma conta num mês, como linhas da lista (não são lançamentos guardados)
function pagamentosDeFatura(contaId, ym) {
  return estado.faturas.filter((f) => f.status === 'paga' && f.conta_id === contaId && String(f.pago_em || '').slice(0, 7) === ym).map((f) => {
    const c = cartaoPorId(f.cartao_id);
    return { id: 'pg-' + f.id, virtual: f, dia: f.pago_em, tipo: 'despesa', natureza: 'fatura', status: 'pago', valor: Number(f.valor_pago) || 0, conta_id: contaId,
      descricao: 'Fatura cartão ' + (c ? '•••• ' + c.final : ''), categoria: 'Fatura de ' + mesCurto(f.mes) + (Number(f.restante) > 0 ? ' (paga em parte)' : ''), meio: 'conta', tags: '' };
  });
}
function itemLancamento(l, comData) {
  const li = el('li', 'item-clica');
  const t = el('div', 'item-txt');
  const nome = t.appendChild(el('span', 'ml', l.descricao || nomeCategoria(l)));
  if (l.parcelas > 1) nome.appendChild(el('span', 'parcela', ' ' + l.parcela + '/' + l.parcelas));
  if (previsto(l)) nome.appendChild(el('span', 'tag', ehCartao(l) ? 'prevista' : l.tipo === 'receita' ? 'a receber' : 'a pagar'));
  const det = [comData || previsto(l) ? diaCurto(l.dia) : '', l.descricao ? nomeCategoria(l) : '', nomeMeio(l) + (ehCartao(l) && l.fatura ? ' (fatura ' + mesCurto(l.fatura) + ')' : '')].filter(Boolean).join(' · ');
  if (det) t.appendChild(el('small', '', det));
  const tl = tagsDe(l);
  if (tl.length) { const tb = el('small', 'tags-item'); tl.forEach((x) => tb.appendChild(el('span', 'tag-item', '#' + x))); t.appendChild(tb); }
  li.appendChild(t);
  // entre contas da pessoa, só há entrada ou saída quando se olha uma conta
  const daConta = secao === 'lancamentos' && contaFiltro; const entra = TEM_DESTINO.includes(l.natureza) ? daConta && l.destino_id === contaFiltro : l.tipo === 'receita'; const neutro = TEM_DESTINO.includes(l.natureza) && !daConta;
  li.appendChild(el('span', 'valor ' + (entra ? 'receita' : 'despesa') + (previsto(l) || neutro ? ' prev' : ''), (neutro ? '' : entra ? '+ ' : '− ') + reais(l.valor)));
  li.onclick = () => { if (l.virtual) { faturaTela = { cartao: l.virtual.cartao_id, mes: l.virtual.mes }; irPara('faturas'); } else abrirLancamento(l.tipo, l); };
  return li;
}

function resumoDoMes(box, t) {
  box.innerHTML = '';
  const cel = (rot, v, cls, prev) => {
    const d = el('div', 'rm ' + cls); d.appendChild(el('small', '', rot)); d.appendChild(el('b', '', reais(v)));
    if (prev) d.appendChild(el('small', 'rm-prev', prev));
    box.appendChild(d);
  };
  cel('Receitas', t.receita, 'receita', t.receitaPrev ? '+ ' + reais(t.receitaPrev) + ' a receber' : '');
  cel('Despesas', t.despesa, 'despesa', t.despesaPrev ? '+ ' + reais(t.despesaPrev) + ' a pagar' : '');
  if (t.investido) cel('Investido no mês', t.investido, 'investido', '');
  cel('Saldo do mês', t.saldo, t.saldo < 0 ? 'negativo' : 'saldo', t.saldoPrev !== t.saldo ? 'previsto no fim do mês: ' + reais(t.saldoPrev) : '');
}
guardarAtalho(); // antes da entrada no Google, que troca o endereço
