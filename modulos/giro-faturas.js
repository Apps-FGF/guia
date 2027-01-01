/* G+iro: a tela Faturas. Aberta, fechada (conferida com o banco) e paga.
 *
 * Os arquivos dividem as mesmas variáveis e são carregados em ordem pelo index.html.
 */
'use strict';

// ---------- Faturas do cartão ----------
// Aberta → (você confere com o app do banco) Fechada → (no vencimento, confirma o débito) Paga.
let faturaTela = null; // { cartao, mes }
function desenharFaturas() {
  const box = $('gi-f-corpo'); box.innerHTML = '';
  if (!estado.cartoes.length) {
    box.appendChild(el('section', 'card vazio-card', 'Nenhum cartão cadastrado.'));
    const b = el('button', 'primario largo com-icone', 'Cadastrar cartão'); b.type = 'button'; b.onclick = () => irPara('cad-cartao'); box.appendChild(b);
    return;
  }
  let c = faturaTela && cartaoPorId(faturaTela.cartao);
  if (!c) { c = cartoesOrdenados()[0]; faturaTela = { cartao: c.id, mes: faturaAberta(c) }; }
  const mes = faturaTela.mes;
  // escolher cartão
  if (estado.cartoes.length > 1) {
    const ch = el('div', 'escolhas tr-filtros');
    cartoesOrdenados().forEach((x) => {
      const b = el('button', '', nomeCartao(x)); b.type = 'button'; b.setAttribute('aria-pressed', String(x.id === c.id));
      b.onclick = () => { faturaTela = { cartao: x.id, mes: faturaAberta(x) }; desenhar(); };
      ch.appendChild(b);
    });
    box.appendChild(ch);
  }
  // mês
  const fora = el('div', 'seletor-dia'), sel = el('div', 'seletor-linha'); fora.appendChild(sel);
  const ant = el('button', 'cinza quadradinho', '‹'); ant.type = 'button'; ant.onclick = () => { faturaTela.mes = somaMes(mes, -1); desenhar(); };
  const prox = el('button', 'cinza quadradinho', '›'); prox.type = 'button'; prox.onclick = () => { faturaTela.mes = somaMes(mes, 1); desenhar(); };
  const meio = el('div', 'dia-meio'); meio.appendChild(el('b', '', 'Fatura de ' + nomeMes(mes).toLowerCase()));
  sel.appendChild(ant); sel.appendChild(meio); sel.appendChild(prox); box.appendChild(fora);

  const st = statusFatura(c.id, mes); const reg = faturaReg(c.id, mes); const tf = totalFatura(c.id, mes);
  const ab = faturaAberta(c);
  const card = el('section', 'card fatura-topo');
  const linha1 = el('div', 'fatura-status');
  linha1.appendChild(el('span', 'tag ' + st, st === 'aberta' ? (mes === ab ? 'em aberto' : mes > ab ? 'futura' : 'aberta') : st));
  linha1.appendChild(el('span', 'muted', nomeCartao(c)));
  card.appendChild(linha1);
  // anel: quanto da fatura já está confirmado; fechada ou paga, é ela inteira
  const total = st === 'aberta' ? Math.round(100 * (tf.confirmado + tf.previsto)) / 100 : (reg.valor_fechado || tf.confirmado);
  const centro = el('div', 'anel-centro'); const a = anel([{ valor: st === 'aberta' ? tf.confirmado : total }], total > 0 ? total : 1, 'grande', [reais(total), st === 'paga' ? 'paga' : 'vence ' + diaCurto(vencimentoFatura(c, mes))]);
  a.classList.add('valor-longo'); centro.appendChild(a); box.appendChild(centro);
  const det = [];
  if (tf.previsto) det.push(reais(tf.confirmado) + ' confirmados + ' + reais(tf.previsto) + ' previstos (' + tf.nPrev + ')');
  if (st !== 'aberta' && reg.valor_banco) det.push('no banco: ' + reais(reg.valor_banco));
  if (st === 'paga') { const ct = contaPorId(reg.conta_id); det.push('paga em ' + diaCurto(reg.pago_em) + ' · ' + reais(reg.valor_pago) + (ct ? ' · ' + nomeConta(ct) : '')); if (Number(reg.restante) > 0) det.push('em parte: ' + reais(reg.restante) + (reg.modo_restante === 'parcelado' ? ' parcelados nas próximas faturas' : ' na fatura de ' + mesCurto(somaMes(mes, 1)))); }
  if (det.length) card.appendChild(el('div', 'muted pequeno', det.join(' · ')));
  const bts = el('div', 'form-botoes espaco-cima');
  const botao = (txt, cls, fn) => { const b = el('button', cls, txt); b.type = 'button'; b.onclick = fn; bts.appendChild(b); };
  if (st === 'aberta') botao('Fechar fatura', 'primario', () => abrirFecharFatura(c, mes));
  if (st === 'fechada') { botao('Reabrir', 'cinza', () => { remover('Faturas', reg.id); salvou('Fatura reaberta'); }); botao('Confirmar pagamento', 'primario', () => abrirPagarFatura(c, mes)); }
  if (st === 'paga') botao('Desfazer pagamento', 'cinza', () => {
    const saldoItens = estado.lancamentos.filter((l) => l.natureza === 'saldo_fatura' && l.serie_id === reg.id);
    if (!confirm('Desfazer o pagamento desta fatura? O valor volta para o saldo da conta.' + (saldoItens.length ? ' O restante lançado nas próximas faturas (' + saldoItens.length + ') também é apagado.' : ''))) return;
    emLoteDe(() => {
      saldoItens.forEach((l) => remover('Lancamentos', l.id));
      substituirVarios('Faturas', [Object.assign({}, reg, { status: 'fechada', valor_pago: '', conta_id: '', pago_em: '', restante: '', modo_restante: '', registrado_em: new Date().toISOString() })]);
    });
    salvou('Pagamento desfeito');
  });
  card.appendChild(bts);
  box.appendChild(card);

  const impb = el('button', 'cinza largo com-icone espaco-cima', ''); impb.type = 'button';
  impb.innerHTML = '<svg><use href="#i-importar"/></svg>Importar fatura (PDF)';
  impb.onclick = () => { faturaTela = { cartao: c.id, mes }; if (imp && confirm('Há uma importação em revisão. Continuar nela? (Cancelar = escolher outro PDF)')) irPara('giro-importar'); else { imp = null; guardarImp(); escolherPdf(); } };
  box.appendChild(impb);

  const itens = itensFatura(c.id, mes).sort((a, b) => (previsto(a) === previsto(b) ? (a.dia < b.dia ? 1 : -1) : previsto(a) ? -1 : 1));
  box.appendChild(el('div', 'rotulo', 'Itens (' + itens.length + ')'));
  const s = el('section', 'card card-lista'); const ul = el('ul'); s.appendChild(ul); box.appendChild(s);
  if (!itens.length) ul.appendChild(el('li', 'vazio', 'Nenhuma compra nesta fatura.'));
  itens.forEach((l) => {
    const li = itemLancamento(l, true);
    if (previsto(l)) {
      const ok = el('button', 'cinza pequeno-btn', 'Veio'); ok.type = 'button'; ok.title = 'Confirmar que apareceu na fatura';
      ok.onclick = (e) => { e.stopPropagation(); substituirVarios('Lancamentos', [Object.assign({}, l, { status: 'confirmado', registrado_em: new Date().toISOString() })]); salvou('Parcela confirmada'); };
      li.appendChild(ok);
    }
    ul.appendChild(li);
  });
  box.appendChild(el('div', 'muted pequeno legenda', 'Lance as compras ao longo do mês. Quando o banco fechar a fatura, compare o total com o app do banco e toque em Fechar fatura. ' +
    'Itens previstos (parcelas futuras) precisam ser conferidos: toque em Veio quando aparecerem. No vencimento, confirme o débito na conta.'));
}

function abrirFecharFatura(c, mes) {
  const itens = itensFatura(c.id, mes);
  const prev = itens.filter(previsto);
  const tf = totalFatura(c.id, mes);
  abrirFolha('Fechar fatura de ' + mesCurto(mes), (box) => {
    box.appendChild(el('p', 'muted pequeno', 'Compare com o total que o app do banco mostra. Se faltar algo, lance antes de fechar.'));
    const f = el('form', 'formulario'); f.noValidate = true;
    const marcas = [];
    if (prev.length) {
      f.appendChild(el('div', 'sub-rotulo', 'Previstos: vieram nesta fatura?'));
      prev.forEach((l) => {
        const lb = el('label', 'marcar'); const ch = el('input'); ch.type = 'checkbox'; ch.checked = true;
        lb.appendChild(ch); lb.appendChild(document.createTextNode(' ' + (l.descricao || nomeCategoria(l)) + (l.parcelas > 1 ? ' ' + l.parcela + '/' + l.parcelas : '') + ' · ' + reais(l.valor)));
        f.appendChild(lb); marcas.push([ch, l]); ch.onchange = calc;
      });
      f.appendChild(el('div', 'muted pequeno', 'Os desmarcados passam para a próxima fatura, ainda previstos.'));
    }
    const totBox = el('div', 'fatura-total espaco-cima'); f.appendChild(totBox);
    let doPdf = null; try { doPdf = JSON.parse(sessionStorage.getItem('guia-giro-total-banco') || 'null'); } catch (e) { /* */ }
    const pdfOk = doPdf && doPdf.cartao === c.id && doPdf.mes === mes;
    const banco = campo(f, pdfOk ? 'Total da fatura (do PDF importado)' : 'Total no app do banco (opcional)', 'input', { inputmode: 'decimal', placeholder: '0,00', autocomplete: 'off' }, pdfOk ? valorParaCampo(doPdf.total) : undefined);
    const dif = el('div', 'muted pequeno'); f.appendChild(dif);
    function total() {
      let t = tf.confirmado;
      marcas.forEach(([ch, l]) => { if (ch.checked) t += (Number(l.valor) || 0) * (l.tipo === 'receita' ? -1 : 1); });
      return Math.round(t * 100) / 100;
    }
    function calc() {
      const t = total();
      totBox.innerHTML = ''; totBox.appendChild(el('small', 'muted', 'Total no Gênese')); totBox.appendChild(el('b', '', reais(t)));
      const vb = lerValor(banco.value);
      dif.className = 'muted pequeno';
      if (banco.value.trim() && vb >= 0) {
        const d = Math.round((vb - t) * 100) / 100;
        dif.textContent = d === 0 ? '✓ Bateu com o banco.' : d > 0 ? 'Faltam ' + reais(d) + ' no Gênese: procure o que não foi lançado.' : 'O Gênese tem ' + reais(-d) + ' a mais que o banco.';
        if (d !== 0) dif.className = 'pequeno alerta-dif';
      } else dif.textContent = '';
    }
    banco.addEventListener('input', calc); calc();
    const ok = el('button', 'primario largo espaco-cima', 'Fechar fatura'); ok.type = 'submit'; f.appendChild(ok);
    f.onsubmit = (e) => {
      e.preventDefault();
      const t = total(); const vb = banco.value.trim() ? lerValor(banco.value) : '';
      if (vb !== '' && vb !== t && !confirm('O total do Gênese (' + reais(t) + ') é diferente do banco (' + reais(vb) + '). Fechar mesmo assim?')) return;
      const agora = new Date().toISOString();
      const mudar = marcas.map(([ch, l]) => (ch.checked ? Object.assign({}, l, { status: 'confirmado', registrado_em: agora }) : Object.assign({}, l, { fatura: somaMes(mes, 1), registrado_em: agora })));
      if (mudar.length) substituirVarios('Lancamentos', mudar);
      registrar('Faturas', { id: idFatura(c.id, mes), cartao_id: c.id, mes, status: 'fechada', valor_fechado: t, valor_banco: vb, fechada_em: hoje(),
        valor_pago: '', conta_id: '', pago_em: '', registrado_em: agora });
      fecharFolha(); salvou('Fatura de ' + mesCurto(mes) + ' fechada: ' + reais(t));
    };
    box.appendChild(f);
  });
}

function abrirPagarFatura(c, mes) {
  const reg = faturaReg(c.id, mes);
  const total = Number(reg.valor_fechado) || 0;
  abrirFolha('Pagamento da fatura de ' + mesCurto(mes), (box) => {
    box.appendChild(el('p', 'muted pequeno', 'Confira no extrato se o débito aconteceu e em qual conta. Na conta, ele aparece como uma saída só: Fatura cartão •••• ' + c.final + '.'));
    const f = el('form', 'formulario'); f.noValidate = true;
    const valor = campo(f, 'Valor pago (R$)', 'input', { inputmode: 'decimal', autocomplete: 'off' }, valorParaCampo(total));
    const venc = vencimentoFatura(c, mes);
    const data = campo(f, 'Data do débito', 'input', { type: 'date' }, venc <= hoje() ? venc : hoje());
    const conta = campo(f, 'Conta do débito', 'select', {}); opcoesContas(conta, c.conta_id, 'Nenhuma conta cadastrada');
    const aviso = el('div', 'muted pequeno'); f.appendChild(aviso);
    // pagamento parcial: o que fica para as próximas faturas
    const parcial = el('div', 'pagamento-parcial'); f.appendChild(parcial);
    let modo = 'rotativo';
    let nParc = null, vParc = null;
    function restante() { const v = lerValor(valor.value); return v >= 0 ? Math.round((total - v) * 100) / 100 : 0; }
    function desenharParcial() {
      parcial.innerHTML = '';
      const r = restante();
      if (!(r > 0.004)) { nParc = vParc = null; return; }
      parcial.appendChild(el('div', 'sub-rotulo', 'Pagamento parcial: faltam ' + reais(r)));
      parcial.appendChild(segmentado([['rotativo', 'Próxima fatura'], ['parcelado', 'Parcelar']], modo, (v) => { modo = v; desenharParcial(); }));
      if (modo === 'rotativo') {
        parcial.appendChild(el('div', 'muted pequeno', reais(r) + ' entram na fatura de ' + mesCurto(somaMes(mes, 1)) + ' como "Saldo da fatura de ' + mesCurto(mes) + '". ' +
          'Os juros do rotativo vêm na próxima fatura: lance ou importe quando ela chegar.'));
      } else {
        const duas = el('div', 'duas'); parcial.appendChild(duas);
        const nAnt = nParc ? nParc.value : '3', vAnt = vParc ? vParc.value : '';
        nParc = campo(duas, 'Parcelas', 'input', { type: 'number', inputmode: 'numeric', min: 2, max: 24 }, nAnt);
        vParc = campo(duas, 'Valor de cada (R$)', 'input', { inputmode: 'decimal', autocomplete: 'off', placeholder: valorParaCampo(r / (Number(nAnt) || 3)) }, vAnt);
        const info = el('div', 'muted pequeno'); parcial.appendChild(info);
        const calc = () => {
          const n = Math.max(2, Math.round(Number(nParc.value) || 2)); const v = lerValor(vParc.value) > 0 ? lerValor(vParc.value) : r / n;
          const j = Math.round((v * n - r) * 100) / 100;
          vParc.placeholder = valorParaCampo(r / n);
          info.textContent = n + 'x de ' + reais(v) + ' a partir da fatura de ' + mesCurto(somaMes(mes, 1)) + ' (previstas, para conferir em cada fatura). ' +
            (j > 0 ? 'Juros e encargos: ' + reais(j) + ' no total, que contam como gasto.' : 'Sem juros.');
        };
        nParc.addEventListener('input', calc); vParc.addEventListener('input', calc); calc();
      }
    }
    function atualizar() {
      const ct = contaPorId(conta.value); const d = data.value || hoje();
      aviso.textContent = ct && ct.saldo_desde && d < ct.saldo_desde ? 'Esta data é antes do início do acompanhamento da conta (' + diaCurto(ct.saldo_desde) + '/' + ct.saldo_desde.slice(0, 4) + '): o pagamento fica no histórico e não muda o saldo.' : '';
      desenharParcial();
    }
    valor.addEventListener('input', atualizar); data.addEventListener('change', atualizar); conta.addEventListener('change', atualizar); atualizar();
    const ok = el('button', 'primario largo espaco-cima', 'Confirmar pagamento'); ok.type = 'submit'; f.appendChild(ok);
    f.onsubmit = (e) => {
      e.preventDefault();
      const v = lerValor(valor.value);
      if (!(v >= 0)) { avisar('Informe o valor pago'); valor.focus(); return; }
      if (v - total > 0.004 && !confirm('O valor pago (' + reais(v) + ') é maior que a fatura (' + reais(total) + '). Confirmar mesmo assim?')) return;
      const r = restante(); const agora = new Date().toISOString(); const pago = data.value || hoje();
      const itens = [];
      if (r > 0.004) {
        const base = { tipo: 'despesa', descricao: 'Saldo da fatura de ' + mesCurto(mes), categoria_id: '', categoria: 'Saldo de fatura', meio: 'cartao', conta_id: '',
          cartao_id: c.id, meio_nome: nomeCartao(c), obs: '', tags: '', pago_em: '', valor_previsto: '', compra_id: '', serie_id: reg.id, natureza: 'saldo_fatura',
          destino_id: '', financiamento_id: '', descricao_banco: '', registrado_em: agora, dia: pago };
        if (modo === 'parcelado') {
          const n = Math.max(2, Math.round(Number(nParc.value) || 2));
          const vp = lerValor(vParc.value) > 0 ? lerValor(vParc.value) : 0;
          const cent = Math.round(r * 100), b = Math.floor(cent / n);
          for (let i = 1; i <= n; i++) {
            const principal = (b + (i <= cent - b * n ? 1 : 0)) / 100;
            const vi = vp || principal;
            itens.push(Object.assign({}, base, { id: novoId(), descricao: 'Parcelamento da fatura de ' + mesCurto(mes), valor: vi, juros: Math.max(0, Math.round((vi - principal) * 100) / 100),
              fatura: somaMes(mes, i), status: 'previsto', parcela: i, parcelas: n }));
          }
        } else itens.push(Object.assign({}, base, { id: novoId(), valor: r, juros: 0, fatura: somaMes(mes, 1), status: 'confirmado', parcela: '', parcelas: '' }));
      }
      emLoteDe(() => {
        itens.forEach((x) => registrar('Lancamentos', x));
        substituirVarios('Faturas', [Object.assign({}, reg, { status: 'paga', valor_pago: v, conta_id: conta.value, pago_em: pago, restante: r > 0.004 ? r : '',
          modo_restante: r > 0.004 ? modo : '', registrado_em: agora })]);
      });
      fecharFolha(); salvou('Fatura paga: ' + reais(v) + (r > 0.004 ? (modo === 'parcelado' ? ' · restante parcelado' : ' · ' + reais(r) + ' para a próxima fatura') : ''));
    };
    box.appendChild(f);
  });
}
