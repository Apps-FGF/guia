/* G+iro: importar a fatura do cartão em PDF. O arquivo é lido no aparelho, com o pdf.js (vendor/pdfjs), e nada é enviado para fora.
 * Um leitor por banco (Inter e Bradesco) e um genérico, para linhas com data e valor. Nada é salvo antes da revisão.
 * lerFatura devolve { banco, final, vencimento, total, itens: [{ d, m, y, descricao, valor, credito, pagamento, parcela, parcelas, final }] }.
 *
 * Os arquivos dividem as mesmas variáveis e são carregados em ordem pelo index.html.
 */
'use strict';

// ---------- Leitura do PDF ----------
const GiroPdf = (function () {
  const MES_PDF = { jan: 1, fev: 2, mar: 3, abr: 4, mai: 5, jun: 6, jul: 7, ago: 8, set: 9, out: 10, nov: 11, dez: 12 };
  // valor numa célula: "1.669,19", "R$ 62,66", "+ R$ 594,75", "126,23 -", "-R$ 10,00"
  const RE_VALOR = /^([+-])?\s*(?:R\$\s*)?([+-])?\s*(\d{1,3}(?:\.\d{3})*,\s*\d\s*\d)\s*(-)?$/;

  function lerNumero(txt) { return Number(String(txt).replace(/\s/g, '').replace(/\./g, '').replace(',', '.')); }
  function valorDe(cel) {
    const m = RE_VALOR.exec(String(cel || '').trim());
    if (!m) return null;
    const sinal = m[1] || m[2] || (m[4] ? '-' : '');
    return { valor: lerNumero(m[3]), sinal };
  }

  // Junta os pedaços de texto do pdf.js em linhas (mesma altura) e células (espaço grande entre pedaços).
  // paginas: [[{ s, x, y, w }]] (x, y = posição do pedaço; w = largura)
  function montarLinhas(paginas) {
    const linhas = [];
    paginas.forEach((itens) => {
      const vis = itens.filter((i) => String(i.s).trim()).slice().sort((a, b) => b.y - a.y || a.x - b.x);
      const grupos = [];
      vis.forEach((i) => {
        const g = grupos.find((x) => Math.abs(x.y - i.y) <= 2);
        if (g) g.itens.push(i); else grupos.push({ y: i.y, itens: [i] });
      });
      grupos.sort((a, b) => b.y - a.y).forEach((g) => {
        const its = g.itens.sort((a, b) => a.x - b.x);
        const cels = []; let fim = null;
        its.forEach((i) => {
          const gap = fim === null ? 99 : i.x - fim;
          if (fim === null || gap > 5) cels.push(String(i.s).trim());
          else cels[cels.length - 1] += (gap < 0.3 ? '' : ' ') + String(i.s).trim();
          fim = Math.max(fim === null ? -1e9 : fim, i.x + (i.w || 0));
        });
        linhas.push(cels.map((c) => c.replace(/\s+/g, ' ')));
      });
    });
    return linhas;
  }

  function parcelaDe(txt) {
    let m = /\(?\s*parcela\s+(\d{1,2})\s+de\s+(\d{1,2})\s*\)?/i.exec(txt);
    if (m) return { parcela: +m[1], parcelas: +m[2], resto: txt.replace(m[0], '').trim() };
    m = /\s(\d{2})\/(\d{2})$/.exec(txt);
    if (m && +m[1] >= 1 && +m[1] <= +m[2] && +m[2] > 1) return { parcela: +m[1], parcelas: +m[2], resto: txt.slice(0, m.index).trim() };
    return null;
  }
  const ehPagamento = (desc) => /\bPAGTO\b|PAGAMENTO|PGTO/i.test(desc);
  const dataBr = (txt) => { const m = /(\d{2})\/(\d{2})\/(\d{4})/.exec(txt || ''); return m ? m[3] + '-' + m[2] + '-' + m[1] : ''; };

  // ---------- Inter ----------
  function lerInter(linhas) {
    const r = { banco: 'Inter', final: '', vencimento: '', total: null, itens: [] };
    let final = '';
    linhas.forEach((cels) => {
      const txt = cels.join(' ');
      const mc = /\d{4}\*{4}(\d{4})/.exec(txt);
      if (mc && !r.final) { r.final = mc[1]; final = mc[1]; if (!r.vencimento) r.vencimento = dataBr(txt); }
      if (/^CART[ÃA]O\s/i.test(cels[0] || '') && mc) final = mc[1];
      if (/^Total CART[ÃA]O/i.test(txt)) {
        const mv = /R\$\s*([\d.]+,\d{2})\s*$/.exec(txt);
        if (mv) r.total = Math.round(((r.total || 0) + lerNumero(mv[1])) * 100) / 100;
        return;
      }
      const md = /^(\d{1,2}) de ([a-zç]{3})\.? (\d{4})$/i.exec(cels[0] || '');
      if (!md || !MES_PDF[md[2].toLowerCase()]) return;
      const v = valorDe(cels[cels.length - 1]);
      if (!v) return;
      let desc = (cels[1] || '').trim();
      const p = parcelaDe(desc);
      if (p) desc = p.resto;
      const credito = v.sinal === '+' || v.sinal === '-';
      r.itens.push({ d: +md[1], m: MES_PDF[md[2].toLowerCase()], y: +md[3], descricao: desc, valor: v.valor, credito,
        pagamento: credito && ehPagamento(desc), parcela: p ? p.parcela : 0, parcelas: p ? p.parcelas : 0, final });
    });
    return r;
  }

  // ---------- Bradesco ----------
  function lerBradesco(linhas) {
    const r = { banco: 'Bradesco', final: '', vencimento: '', total: null, itens: [] };
    let final = '';
    linhas.forEach((cels, idx) => {
      const txt = cels.join(' ');
      const mc = /(?:N[úu]mero do Cart[ãa]o|Cart[ãa]o)\s+\d{4}\s+X{4}\s+X{4}\s+(\d{4})/i.exec(txt);
      if (mc) { final = mc[1]; if (!r.final) r.final = mc[1]; }
      if (!r.vencimento && /vencimento/i.test(txt)) {
        r.vencimento = dataBr(txt) || dataBr((linhas[idx + 1] || []).join(' '));
      }
      if (/Total da fatura em real/i.test(txt)) {
        const i = cels.findIndex((c) => /Total da fatura em real/i.test(c));
        const v = cels.slice(i + 1).map(valorDe).find(Boolean);
        if (v) r.total = v.valor;
        return;
      }
      if (!/^\d{2}\/\d{2}$/.test(cels[0] || '')) return;
      const ai = cels.findIndex((c, i) => i >= 2 && valorDe(c));
      if (ai < 0) return;
      let desc = cels[1] || '';
      let p = null;
      if (/^\d{2}\/\d{2}$/.test(cels[2] || '') && ai > 2) { const a = cels[2].split('/'); if (+a[0] >= 1 && +a[0] <= +a[1] && +a[1] > 1) p = { parcela: +a[0], parcelas: +a[1] }; }
      if (!p) { const pp = parcelaDe(desc); if (pp) { p = pp; desc = pp.resto; } }
      const v = valorDe(cels[ai]);
      const [d, m] = cels[0].split('/').map(Number);
      const credito = v.sinal === '-';
      r.itens.push({ d, m, y: null, descricao: desc.trim(), valor: v.valor, credito,
        pagamento: credito && ehPagamento(desc), parcela: p ? p.parcela : 0, parcelas: p ? p.parcelas : 0, final });
    });
    return r;
  }

  // ---------- Genérico: linha que começa com data (dd/mm ou dd/mm/aaaa) e tem um valor ----------
  function lerGenerico(linhas) {
    const r = { banco: '', final: '', vencimento: '', total: null, itens: [] };
    linhas.forEach((cels) => {
      const txt = cels.join(' ');
      if (!r.final) { const mc = /(?:\d{4}|X{4}|\*{4})[\s.*X]+(\d{4})\b/.exec(txt); if (mc && /cart/i.test(txt)) r.final = mc[1]; }
      if (!r.vencimento && /vencimento/i.test(txt)) r.vencimento = dataBr(txt);
      if (r.total === null && /total (da|desta) fatura/i.test(txt)) { const v = cels.map(valorDe).filter(Boolean).pop(); if (v) r.total = v.valor; }
      const md = /^(\d{2})\/(\d{2})(?:\/(\d{2,4}))?$/.exec(cels[0] || '');
      if (!md || cels.length < 3) return;
      const v = valorDe(cels[cels.length - 1]) || cels.slice(2).map(valorDe).find(Boolean);
      if (!v) return;
      let desc = cels[1];
      const p = parcelaDe(desc); if (p) desc = p.resto;
      const y = md[3] ? (md[3].length === 2 ? 2000 + +md[3] : +md[3]) : null;
      const credito = v.sinal === '-' || v.sinal === '+';
      r.itens.push({ d: +md[1], m: +md[2], y, descricao: desc.trim(), valor: v.valor, credito,
        pagamento: credito && ehPagamento(desc), parcela: p ? p.parcela : 0, parcelas: p ? p.parcelas : 0, final: '' });
    });
    return r;
  }

  function lerFatura(linhas) {
    const tudo = linhas.map((c) => c.join(' ')).join('\n');
    let r;
    if (/banco ?inter|bancointer|inter\.co\b/i.test(tudo)) r = lerInter(linhas);
    else if (/bradesco/i.test(tudo)) r = lerBradesco(linhas);
    else r = lerGenerico(linhas);
    if (!r.itens.length && r.banco) { const g = lerGenerico(linhas); if (g.itens.length) r = Object.assign(g, { banco: r.banco + ' (leitura genérica)' }); }
    return r;
  }

  // Lê um arquivo PDF (ArrayBuffer) com o pdf.js e devolve as linhas.
  let pdfjs = null;
  async function carregarPdfjs() {
    if (pdfjs) return pdfjs;
    const base = new URL('vendor/pdfjs/', document.baseURI);
    pdfjs = await import(new URL('pdf.min.mjs', base).href);
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdf.worker.min.mjs', base).href;
    return pdfjs;
  }
  async function linhasDoPdf(buffer, senha) {
    const lib = await carregarPdfjs();
    const tarefa = lib.getDocument({ data: new Uint8Array(buffer), password: senha || undefined, isEvalSupported: false });
    const doc = await tarefa.promise;
    const paginas = [];
    for (let n = 1; n <= doc.numPages; n++) {
      const pg = await doc.getPage(n);
      const tc = await pg.getTextContent();
      paginas.push(tc.items.filter((i) => typeof i.str === 'string').map((i) => ({ s: i.str, x: i.transform[4], y: i.transform[5], w: i.width })));
    }
    try { await tarefa.destroy(); } catch (e) { /* */ }
    return montarLinhas(paginas);
  }

  return { lerFatura, linhasDoPdf };
})();

// ---------- Importar fatura em PDF ----------
// O PDF é lido aqui no aparelho (importar.js + pdf.js). Nada é salvo antes de você revisar e tocar em Validar e salvar.
// Cada item vem com uma ação: novo (lança), confirmar (um previsto que já estava no app: confirma com o valor do PDF),
// pular (já está no app) ou pagamento (pagamento da fatura anterior: não entra, ele é registrado na tela Faturas).
const CHAVE_IMP = 'guia-giro-importacao';
let imp = null;
try { imp = JSON.parse(sessionStorage.getItem(CHAVE_IMP) || 'null'); } catch (e) { imp = null; }
const guardarImp = () => { try { if (imp) sessionStorage.setItem(CHAVE_IMP, JSON.stringify(imp)); else sessionStorage.removeItem(CHAVE_IMP); } catch (e) { /* */ } };
const normDesc = (t) => semAcento(t).replace(/[^a-z ]+/g, ' ').replace(/\s+/g, ' ').trim();
function diaDoItem(it, fatura) {
  const [fa, fm] = fatura.split('-').map(Number);
  const y = it.y || (it.m > fm ? fa - 1 : fa);
  return y + '-' + dd(it.m) + '-' + dd(it.d);
}
const diasDeDistancia = (a, b) => Math.abs((new Date(a + 'T12:00:00') - new Date(b + 'T12:00:00')) / 864e5);
function parecidos(a, b) {
  const x = normDesc(a), y = normDesc(b);
  if (!x || !y) return false;
  if (x === y || x.indexOf(y) === 0 || y.indexOf(x) === 0) return true;
  const px = x.split(' ').filter((w) => w.length >= 3), py = y.split(' ').filter((w) => w.length >= 3);
  return px.some((w) => py.indexOf(w) >= 0);
}
// categoria que você já usou para a mesma descrição do banco
function categoriaSugerida(it) {
  const n = normDesc(it.descricao_banco);
  if (!n) return '';
  const tipo = it.credito ? 'receita' : 'despesa';
  const l = estado.lancamentos.filter((x) => x.categoria_id && x.tipo === tipo && (normDesc(x.descricao_banco) === n || normDesc(x.descricao) === n))
    .sort((a, b) => (a.registrado_em < b.registrado_em ? 1 : -1))[0];
  return l ? l.categoria_id : '';
}
// procura no app um lançamento do mesmo cartão que seja o mesmo item do PDF
function marcarDuplicados() {
  const usados = {};
  const cand = estado.lancamentos.filter((l) => l.cartao_id === imp.cartao_id && ehCartao(l));
  imp.itens.forEach((it) => {
    it.match_id = '';
    if (it.pagamento) { it.acao = 'pagamento'; return; }
    const dia = diaDoItem(it, imp.fatura);
    let melhor = null, nota = 0;
    cand.forEach((l) => {
      if (usados[l.id] || (l.tipo === 'receita') !== !!it.credito) return;
      const mesmoValor = Math.abs((Number(l.valor) || 0) - it.valor) < 0.005;
      const dist = diasDeDistancia(l.dia, dia);
      const desc = parecidos(l.descricao_banco || l.descricao, it.descricao_banco) || parecidos(l.descricao, it.descricao);
      let s = 0;
      if (it.parcelas > 1 && Number(l.parcelas) === it.parcelas && Number(l.parcela) === it.parcela && dist <= 5) s = 3 + (mesmoValor ? 1 : 0) + (desc ? 0.5 : 0);
      else if (mesmoValor && dist <= 3 && !(it.parcelas > 1 && Number(l.parcelas) > 1 && Number(l.parcela) !== it.parcela)) s = 2 + (desc ? 1 : 0) - dist * 0.1;
      else if (mesmoValor && l.fatura === imp.fatura && desc) s = 1.5;
      if (s > nota) { nota = s; melhor = l; }
    });
    if (melhor) { usados[melhor.id] = 1; it.match_id = melhor.id; }
    if (!it.acaoManual) it.acao = melhor ? (previsto(melhor) ? 'confirmar' : 'pular') : 'novo';
  });
}
// fatura sem data de vencimento no PDF: a primeira que vence depois da compra mais recente
function adivinharFatura(itens, cartao) {
  const com = itens.filter((it) => !it.pagamento);
  if (!com.length) return faturaAberta(cartao);
  let ult;
  if (com.every((it) => it.y)) ult = com.map((it) => it.y + '-' + dd(it.m) + '-' + dd(it.d)).sort().pop();
  else {
    // sem ano: a compra mais recente (dezembro antes de janeiro) cai no último ano que já passou
    const doAno = (it) => (it.m - 1) * 31 + it.d;
    const v = com.map(doAno); const vira = Math.max(...v) - Math.min(...v) > 180;
    const mais = com.slice().sort((a, b) => (doAno(a) + (vira && doAno(a) < 180 ? 400 : 0)) - (doAno(b) + (vira && doAno(b) < 180 ? 400 : 0))).pop();
    const h = hoje(); let y = Number(h.slice(0, 4));
    if (dd(mais.m) + '-' + dd(mais.d) > h.slice(5)) y--;
    ult = y + '-' + dd(mais.m) + '-' + dd(mais.d);
  }
  let m = ult.slice(0, 7);
  for (let i = 0; i < 3 && vencimentoFatura(cartao, m) <= ult; i++) m = somaMes(m, 1);
  return m;
}
function prepararImportacao(r, nome) {
  const porFinal = r.final ? estado.cartoes.find((c) => c.final === r.final) : null;
  const cartao = porFinal || cartaoPorId(pref('giro_ultimo_cartao', '')) || cartoesOrdenados()[0];
  imp = {
    arquivo: nome, banco: r.banco, final: r.final, total: r.total, vencimento: r.vencimento, cartaoAchado: !!porFinal,
    cartao_id: cartao.id, fatura: r.vencimento ? r.vencimento.slice(0, 7) : adivinharFatura(r.itens, cartao), faturaAdivinhada: !r.vencimento, aberto: -1,
    itens: r.itens.map((it, i) => Object.assign({}, it, {
      n: i, descricao_banco: it.descricao, incluir: true, acao: 'novo', acaoManual: false, tags: '', categoria_id: '',
    })),
  };
  imp.itens.forEach((it) => { it.categoria_id = categoriaSugerida(it); });
  marcarDuplicados(); guardarImp();
}

function escolherPdf() {
  if (!estado.cartoes.length) { avisar('Cadastre o cartão primeiro'); irPara('cad-cartao'); return; }
  const inp = $('gi-i-arquivo'); inp.value = ''; inp.click();
}
$('gi-i-arquivo').onchange = async () => {
  const f = $('gi-i-arquivo').files[0];
  if (!f) return;
  avisar('Lendo ' + f.name + '…');
  try {
    const buf = await f.arrayBuffer();
    let linhas = null, senha = '';
    for (let t = 0; t < 3 && !linhas; t++) {
      try { linhas = await GiroPdf.linhasDoPdf(buf.slice(0), senha); } catch (e) {
        if (e && e.name === 'PasswordException') {
          senha = prompt(t ? 'Senha errada. Digite a senha do PDF:' : 'Este PDF tem senha (muitos bancos usam parte do CPF). Digite a senha:') || '';
          if (!senha) return;
        } else throw e;
      }
    }
    if (!linhas) { avisar('Não consegui abrir o PDF'); return; }
    const r = GiroPdf.lerFatura(linhas);
    if (!r.itens.length) { avisar('Não achei lançamentos neste PDF. Ele é a fatura do cartão?'); return; }
    prepararImportacao(r, f.name);
    irPara('giro-importar');
  } catch (e) {
    console.error(e); avisar('Não consegui ler o PDF (' + ((e && e.message) || 'erro') + ')');
  }
};

const ROT_ACAO = { novo: 'novo', confirmar: 'confirma previsto', pular: 'já está no app', pagamento: 'pagamento' };
function somaItens(lista) { return Math.round(lista.reduce((t, it) => t + (it.credito ? -it.valor : it.valor), 0) * 100) / 100; }

function desenharImportar() {
  const box = $('gi-i-corpo'); box.innerHTML = '';
  if (!imp || !cartaoPorId(imp.cartao_id)) {
    imp = null; guardarImp();
    box.appendChild(el('section', 'card vazio-card', 'Escolha o PDF da fatura do cartão. Ele é lido aqui no aparelho; nada é enviado para fora.'));
    const b = el('button', 'primario largo com-icone', 'Escolher PDF da fatura'); b.type = 'button'; b.onclick = escolherPdf; box.appendChild(b);
    return;
  }
  const cartao = cartaoPorId(imp.cartao_id);
  // topo: arquivo, cartão e fatura
  const topo = el('section', 'card');
  topo.appendChild(el('div', 'muted pequeno', (imp.banco || 'Banco não reconhecido') + ' · ' + imp.arquivo + (imp.final ? ' · final ' + imp.final : '')));
  if (!imp.banco) topo.appendChild(el('div', 'pequeno alerta-dif', 'Não conheço o modelo desta fatura: li as linhas com data e valor. Confira com atenção.'));
  const f = el('div', 'formulario');
  const cart = campo(f, 'Cartão', 'select', { opcoes: cartoesOrdenados().map((x) => [x.id, nomeCartao(x)]) }, imp.cartao_id);
  const fat = campo(f, 'Fatura', 'select', {});
  opcoesFatura(fat, cartao, imp.fatura);
  if (imp.faturaAdivinhada) f.appendChild(el('div', 'pequeno alerta-dif', 'O PDF não mostra o vencimento: escolhi a fatura pela data das compras. Confira se é a certa.'));
  if (imp.final && !imp.cartaoAchado) f.appendChild(el('div', 'pequeno alerta-dif', 'Nenhum cartão cadastrado com final ' + imp.final + '. Escolha o cartão certo acima.'));
  cart.onchange = () => { imp.cartao_id = cart.value; imp.fatura = imp.vencimento ? imp.vencimento.slice(0, 7) : adivinharFatura(imp.itens, cartaoPorId(cart.value)); marcarDuplicados(); guardarImp(); desenharImportar(); };
  fat.onchange = () => { imp.fatura = fat.value; imp.faturaAdivinhada = false; marcarDuplicados(); guardarImp(); desenharImportar(); };
  topo.appendChild(f);
  // conferência: soma do PDF x total do PDF
  const doPdf = imp.itens.filter((it) => !it.pagamento);
  const soma = somaItens(doPdf);
  const conf = el('div', 'fatura-total'); conf.appendChild(el('small', 'muted', 'Total da fatura no PDF')); conf.appendChild(el('b', '', imp.total !== null && imp.total !== undefined ? reais(imp.total) : reais(soma)));
  topo.appendChild(conf);
  if (imp.total !== null && imp.total !== undefined) {
    const d = Math.round((imp.total - soma) * 100) / 100;
    topo.appendChild(el('div', d === 0 ? 'muted pequeno' : 'pequeno alerta-dif', d === 0 ? '✓ A soma dos ' + doPdf.length + ' itens lidos bate com o total do PDF.'
      : 'A soma dos itens lidos (' + reais(soma) + ') não bate com o total do PDF: diferença de ' + reais(Math.abs(d)) + '. Pode faltar algum item.'));
  }
  const conta = { novo: 0, confirmar: 0, pular: 0, pagamento: 0 };
  imp.itens.forEach((it) => { if (it.incluir || it.acao === 'pagamento') conta[it.acao]++; });
  const res = [conta.novo + ' novos', conta.confirmar ? conta.confirmar + ' confirmam previstos' : '', conta.pular ? conta.pular + ' já estavam no app (não entram)' : '', conta.pagamento ? conta.pagamento + ' pagamento da fatura anterior (não entra)' : ''].filter(Boolean);
  topo.appendChild(el('div', 'muted pequeno', res.join(' · ')));
  box.appendChild(topo);

  // tag para todos os novos
  const lote = el('section', 'card');
  const fl = el('div', 'formulario');
  const tgTodos = campoTags(fl, '');
  tgTodos.label.firstChild.textContent = 'Tags para todos os itens que vão entrar';
  const aplicar = el('button', 'cinza largo', 'Aplicar tags'); aplicar.type = 'button';
  aplicar.onclick = () => {
    const t = tgTodos.valor(); if (!t) { avisar('Digite uma tag'); return; }
    imp.itens.forEach((it) => { if (it.incluir && (it.acao === 'novo' || it.acao === 'confirmar')) it.tags = tagsDe({ tags: it.tags + ' ' + t }).join(' '); });
    guardarImp(); desenharImportar(); avisar('Tags aplicadas');
  };
  fl.appendChild(aplicar); lote.appendChild(fl); box.appendChild(lote);

  box.appendChild(el('div', 'rotulo', 'Itens da fatura (' + imp.itens.length + ') · toque para editar'));
  const s = el('section', 'card card-lista'); const ul = el('ul'); s.appendChild(ul); box.appendChild(s);
  imp.itens.forEach((it) => ul.appendChild(linhaImport(it)));

  const vao = imp.itens.filter((it) => it.incluir && (it.acao === 'novo' || it.acao === 'confirmar'));
  const bts = el('div', 'form-botoes espaco-cima barra-import');
  const canc = el('button', 'cinza', 'Descartar'); canc.type = 'button';
  canc.onclick = () => { if (!confirm('Descartar esta importação? Nada foi salvo.')) return; imp = null; guardarImp(); irPara('faturas'); };
  const ok = el('button', 'primario', 'Validar e salvar (' + vao.length + ')'); ok.type = 'button'; ok.disabled = !vao.length;
  ok.onclick = salvarImportacao;
  bts.appendChild(canc); bts.appendChild(ok); box.appendChild(bts);
  box.appendChild(el('div', 'muted pequeno legenda', 'Os itens marcados como "já está no app" não entram de novo. Se não for duplicado, toque no item e escolha "Lançar como novo". ' +
    'Compras parceladas (ex.: 2/6) entram como no lançamento manual: as parcelas anteriores nas faturas passadas e as próximas previstas. Depois de salvar, feche a fatura conferindo o total.'));
}

function linhaImport(it) {
  const li = el('li', 'imp-item' + (it.incluir && it.acao !== 'pular' && it.acao !== 'pagamento' ? '' : ' imp-fora'));
  const topo = el('div', 'imp-linha');
  const ch = el('input'); ch.type = 'checkbox'; ch.className = 'imp-check';
  ch.checked = it.incluir && (it.acao === 'novo' || it.acao === 'confirmar'); ch.disabled = it.acao === 'pagamento';
  ch.setAttribute('aria-label', 'Incluir ' + it.descricao);
  ch.onclick = (e) => e.stopPropagation();
  ch.onchange = () => {
    if (ch.checked && it.acao === 'pular') { it.acao = 'novo'; it.acaoManual = true; }
    it.incluir = ch.checked; guardarImp(); desenharImportar();
  };
  topo.appendChild(ch);
  const t = el('div', 'item-txt');
  const nome = t.appendChild(el('span', 'ml', it.descricao || it.descricao_banco));
  if (it.parcelas > 1) nome.appendChild(el('span', 'parcela', ' ' + it.parcela + '/' + it.parcelas));
  nome.appendChild(el('span', 'tag imp-' + it.acao, ROT_ACAO[it.acao]));
  const ct = categoriaPorId(it.categoria_id);
  t.appendChild(el('small', '', [diaCurto(diaDoItem(it, imp.fatura)), ct ? ct.nome : 'sem categoria'].join(' · ')));
  const tl = tagsDe(it);
  if (tl.length) { const tb = el('small', 'tags-item'); tl.forEach((x) => tb.appendChild(el('span', 'tag-item', '#' + x))); t.appendChild(tb); }
  const m = it.match_id && estado.lancamentos.find((x) => x.id === it.match_id);
  if (m && it.acao !== 'novo') t.appendChild(el('small', 'imp-match', 'No app: ' + (m.descricao || nomeCategoria(m)) + (m.parcelas > 1 ? ' ' + m.parcela + '/' + m.parcelas : '') + ' · ' + diaCurto(m.dia) + ' · ' + reais(m.valor) + (previsto(m) ? ' (previsto)' : '')));
  topo.appendChild(t);
  topo.appendChild(el('span', 'valor ' + (it.credito ? 'receita' : 'despesa'), (it.credito ? '+ ' : '− ') + reais(it.valor)));
  topo.onclick = () => { imp.aberto = imp.aberto === it.n ? -1 : it.n; guardarImp(); desenharImportar(); };
  li.appendChild(topo);
  if (imp.aberto === it.n) li.appendChild(editorImport(it));
  return li;
}

function editorImport(it) {
  const f = el('div', 'formulario imp-editor');
  if (it.acao === 'pagamento') {
    f.appendChild(el('div', 'muted pequeno', 'Pagamento da fatura anterior. Ele não entra como lançamento: o pagamento é confirmado na tela Faturas.'));
    return f;
  }
  if (it.match_id) {
    const op = [['pular', 'Já está no app: não lançar'], ['novo', 'Não é o mesmo: lançar como novo']];
    const m = estado.lancamentos.find((x) => x.id === it.match_id);
    if (m && previsto(m)) op.unshift(['confirmar', 'Confirmar o previsto com os dados do PDF']);
    const ac = campo(f, 'O que fazer', 'select', { opcoes: op }, it.acao);
    ac.onchange = () => { it.acao = ac.value; it.acaoManual = true; it.incluir = true; guardarImp(); desenharImportar(); };
  }
  const desc = campo(f, 'Descrição', 'input', { maxlength: 60, autocomplete: 'off' }, it.descricao);
  desc.oninput = () => { it.descricao = desc.value; guardarImp(); };
  if (it.descricao !== it.descricao_banco) f.appendChild(el('div', 'muted pequeno', 'No PDF: ' + it.descricao_banco));
  const duas = el('div', 'duas'); f.appendChild(duas);
  const valor = campo(duas, 'Valor (R$)', 'input', { inputmode: 'decimal', autocomplete: 'off' }, valorParaCampo(it.valor));
  valor.oninput = () => { const v = lerValor(valor.value); if (v > 0) { it.valor = v; guardarImp(); } };
  const cat = campo(duas, 'Categoria', 'select', {});
  const tipo = it.credito ? 'receita' : 'despesa';
  cat.appendChild(Object.assign(el('option', '', '—'), { value: '' }));
  estado.categorias.filter((x) => x.tipo === tipo).sort((a, b) => ordenarNome(a, b, (x) => x.nome))
    .forEach((x) => cat.appendChild(Object.assign(el('option', '', x.nome), { value: x.id })));
  cat.value = it.categoria_id || '';
  cat.onchange = () => { it.categoria_id = cat.value; guardarImp(); };
  campoTags(f, it.tags, null, (t) => { it.tags = t; guardarImp(); });
  const lb = el('label', 'marcar'); const est = el('input'); est.type = 'checkbox'; est.checked = !!it.credito;
  lb.appendChild(est); lb.appendChild(document.createTextNode(' É estorno ou crédito (abate da fatura)')); f.appendChild(lb);
  est.onchange = () => { it.credito = est.checked; it.categoria_id = ''; guardarImp(); desenharImportar(); };
  const pronto = el('button', 'cinza largo', 'Pronto'); pronto.type = 'button';
  pronto.onclick = () => { imp.aberto = -1; guardarImp(); desenharImportar(); };
  f.appendChild(pronto);
  return f;
}

function salvarImportacao() {
  const cartao = cartaoPorId(imp.cartao_id); const F = imp.fatura;
  const vao = imp.itens.filter((it) => it.incluir && (it.acao === 'novo' || it.acao === 'confirmar'));
  const nNovo = vao.filter((it) => it.acao === 'novo').length, nConf = vao.length - nNovo;
  if (!confirm('Salvar na fatura de ' + mesCurto(F) + ' do ' + nomeCartao(cartao) + ': ' + nNovo + ' novos' + (nConf ? ' e ' + nConf + ' previstos confirmados' : '') + '?')) return;
  const agora = new Date().toISOString();
  const trocas = [];
  let nParc = 0;
  emLoteDe(() => {
    vao.forEach((it) => {
      const ct = categoriaPorId(it.categoria_id);
      const tipo = it.credito ? 'receita' : 'despesa';
      const campos = { tipo, descricao: (it.descricao || '').trim() || it.descricao_banco, descricao_banco: it.descricao_banco, categoria_id: it.categoria_id,
        categoria: ct ? ct.nome : '', tags: it.tags || '', registrado_em: agora };
      const m = it.acao === 'confirmar' && estado.lancamentos.find((x) => x.id === it.match_id);
      if (m) { trocas.push(Object.assign({}, m, campos, { status: 'confirmado', valor: it.valor, fatura: F })); return; }
      const n = it.parcelas > 1 ? it.parcelas : 1, k = it.parcelas > 1 ? it.parcela : 1, compra = n > 1 ? novoId() : '';
      for (let i = 1; i <= n; i++) {
        registrar('Lancamentos', Object.assign({
          id: novoId(), dia: diaDoItem(it, F), meio: 'cartao', conta_id: '', cartao_id: cartao.id, meio_nome: nomeCartao(cartao), obs: '',
          pago_em: '', valor_previsto: '', serie_id: '', natureza: '', destino_id: '', financiamento_id: '',
        }, campos, { valor: it.valor, fatura: somaMes(F, i - k), status: i > k ? 'previsto' : 'confirmado', compra_id: compra, parcela: n > 1 ? i : '', parcelas: n > 1 ? n : '' }));
        if (i !== k) nParc++;
      }
    });
    if (trocas.length) substituirVarios('Lancamentos', trocas);
  });
  try { if (imp.total !== null && imp.total !== undefined) sessionStorage.setItem('guia-giro-total-banco', JSON.stringify({ cartao: cartao.id, mes: F, total: imp.total })); } catch (e) { /* */ }
  definirPref('giro_ultimo_cartao', cartao.id);
  imp = null; guardarImp();
  faturaTela = { cartao: cartao.id, mes: F };
  irPara('faturas');
  salvou(vao.length + ' itens da fatura salvos' + (nParc ? ' (+' + nParc + ' parcelas em outras faturas)' : '') + '. Agora feche a fatura.');
}
