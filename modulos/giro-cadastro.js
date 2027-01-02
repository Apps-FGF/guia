/* G+iro: valores em reais, tags, os cadastros (contas, cartões e categorias) e as contas que as telas usam (previstos, faturas e saldos).
 * Veio do app G+iro 0.6.1, que continua à parte: nada dele é lido nem alterado. Regras em docs/giro.md.
 *
 * Os arquivos dividem as mesmas variáveis e são carregados em ordem pelo index.html.
 */
'use strict';

// ---------- Valores ----------
const reais = (v) => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
// aceita "1.234,56", "1.234", "1234,56", "1234.56" e "R$ 12"
function lerValor(txt) {
  let t = String(txt || '').replace(/[R$\s]/g, '');
  if (/^-?\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, ''); // "5.000" é cinco mil
  if (t.indexOf(',') >= 0) t = t.replace(/\./g, '').replace(',', '.');
  const n = Number(t);
  return isFinite(n) ? Math.round(n * 100) / 100 : NaN;
}
const valorParaCampo = (v) => (v ? Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '');

// ---------- Tags ----------
// Guardadas como texto "mercado viagem-sp" (separadas por espaço). Digitar espaço, vírgula ou Enter vira tag.
function normTag(t) { return String(t || '').toLowerCase().replace(/^#+/, '').replace(/[,;\s#]+/g, '').slice(0, 30); }
function tagsDe(l) { return String((l && l.tags) || '').split(/[\s,;]+/).map(normTag).filter(Boolean).filter((t, i, a) => a.indexOf(t) === i); }
function tagsUsadas() {
  const n = {};
  estado.lancamentos.forEach((l) => tagsDe(l).forEach((t) => { n[t] = (n[t] || 0) + 1; }));
  return Object.keys(n).sort((a, b) => n[b] - n[a] || (a < b ? -1 : 1));
}
function campoTags(form, iniciais, antes, aoMudar) {
  const l = el('label', '', 'Tags (opcional)');
  const caixa = el('div', 'tags-campo');
  const inp = el('input'); inp.setAttribute('autocomplete', 'off'); inp.setAttribute('autocapitalize', 'none'); inp.setAttribute('enterkeyhint', 'done');
  inp.placeholder = 'ex.: viagem mercado (espaço separa)';
  l.appendChild(caixa); caixa.appendChild(inp);
  const sug = el('div', 'tags-sug');
  if (antes) form.insertBefore(l, antes); else form.appendChild(l);
  l.after(sug);
  let tags = [];
  function desenharTags() {
    caixa.querySelectorAll('.chip').forEach((x) => x.remove());
    tags.forEach((t) => {
      const ch = el('button', 'chip', '#' + t); ch.type = 'button'; ch.setAttribute('aria-label', 'Tirar a tag ' + t);
      ch.appendChild(el('span', 'chip-x', '×'));
      ch.onpointerdown = (e) => e.preventDefault();
      ch.onclick = (e) => { e.preventDefault(); tags = tags.filter((x) => x !== t); desenharTags(); };
      caixa.insertBefore(ch, inp);
    });
    inp.placeholder = tags.length ? '' : 'ex.: viagem mercado (espaço separa)';
    if (aoMudar) aoMudar(tags.join(' '));
    sug.innerHTML = '';
    const q = normTag(inp.value);
    const op = tagsUsadas().filter((t) => tags.indexOf(t) < 0 && (!q || t.indexOf(q) === 0)).slice(0, 8);
    op.forEach((t) => {
      const b = el('button', 'chip leve', '#' + t); b.type = 'button';
      b.onpointerdown = (e) => e.preventDefault();
      b.onclick = () => { inp.value = ''; add(t); inp.focus(); };
      sug.appendChild(b);
    });
  }
  function add(t) { t = normTag(t); if (t && tags.indexOf(t) < 0) tags.push(t); desenharTags(); }
  function consumir(final) {
    const v = inp.value; const partes = v.split(/[\s,;]+/);
    const resto = final ? '' : partes.pop();
    partes.forEach(add); inp.value = resto; desenharTags();
  }
  inp.addEventListener('input', () => { if (/[\s,;]/.test(inp.value)) consumir(false); else desenharTags(); });
  inp.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); consumir(true); }
    else if (e.key === 'Backspace' && !inp.value && tags.length) { tags.pop(); desenharTags(); }
  });
  inp.addEventListener('blur', () => consumir(true));
  caixa.onclick = (e) => { if (e.target === caixa) inp.focus(); };
  (Array.isArray(iniciais) ? iniciais : tagsDe({ tags: iniciais })).forEach(add);
  desenharTags();
  return { valor: () => { consumir(true); return tags.join(' '); }, label: l };
}

// ---------- Cadastros: contas, cartões e categorias ----------
const BANCOS = ['Banco do Brasil', 'Bradesco', 'BTG Pactual', 'C6 Bank', 'Caixa', 'Banco do Nordeste', 'Inter', 'Itaú', 'Mercado Pago',
  'Neon', 'Nubank', 'PagBank', 'PicPay', 'Santander', 'Sicoob', 'Sicredi', 'XP'];
const BANDEIRAS = ['Visa', 'Mastercard', 'Elo', 'American Express', 'Hipercard', 'Diners', 'Outra'];
const TIPOS_LANCAMENTO = [['despesa', 'Despesa'], ['receita', 'Receita']];
const MES_CURTO = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const mesCurto = (ym) => { const [a, m] = ym.split('-'); return MES_CURTO[Number(m) - 1] + '/' + a.slice(2); };
const ultimoDia = (ym) => { const [a, m] = ym.split('-').map(Number); return new Date(a, m, 0).getDate(); };
const diaNoMes = (ym, d) => ym + '-' + dd(Math.min(Number(d) || 1, ultimoDia(ym)));

const nomeConta = (c) => c.apelido || c.banco || 'Conta';
const detalheConta = (c) => [c.apelido ? c.banco : '', c.agencia ? 'ag. ' + c.agencia : '', c.conta ? 'c/c ' + c.conta : ''].filter(Boolean).join(' · ');
const nomeCartao = (c) => (c.apelido || c.bandeira || 'Cartão') + ' •••• ' + c.final;
const detalheCartao = (c) => {
  const ct = contaPorId(c.conta_id);
  return [c.apelido ? c.bandeira : '', c.vencimento ? 'vence dia ' + c.vencimento : '', ct ? 'débito em ' + nomeConta(ct) : ''].filter(Boolean).join(' · ');
};

// categorias que já vêm prontas (ids fixos: dois aparelhos criando ao mesmo tempo não duplicam)
const CATEGORIAS_BASE = {
  despesa: ['Alimentação', 'Moradia', 'Transporte', 'Saúde', 'Educação', 'Lazer', 'Compras', 'Contas e serviços', 'Impostos e taxas', 'Outras despesas'],
  receita: ['Salário', 'Renda extra', 'Investimentos', 'Reembolso', 'Outras receitas'],
};
function semearCategorias() {
  if (pref('giro_base_categorias', '')) return;
  const existe = {}; estado.categorias.forEach((c) => { existe[c.id] = 1; });
  const agora = new Date().toISOString();
  emLoteDe(() => {
    Object.keys(CATEGORIAS_BASE).forEach((tipo) => CATEGORIAS_BASE[tipo].forEach((nome) => {
      const id = 'cat-' + tipo + '-' + semAcento(nome).replace(/[^a-z0-9]+/g, '-');
      if (!existe[id]) registrar('Categorias', { id, nome, tipo, registrado_em: agora });
    }));
    definirPref('giro_base_categorias', '1');
  });
}

const usoDe = (campoId, id) => estado.lancamentos.filter((l) => l[campoId] === id).length;
const ordenarNome = (a, b, f) => f(a).localeCompare(f(b), 'pt-BR');
const contaPorId = (id) => estado.contas.find((c) => c.id === id);
const cartaoPorId = (id) => estado.cartoes.find((c) => c.id === id);
const categoriaPorId = (id) => estado.categorias.find((c) => c.id === id);
const ehInvest = (c) => !!c && c.tipo === 'investimento';
const contasOrdenadas = () => estado.contas.slice().sort((a, b) => (ehInvest(a) - ehInvest(b)) || ordenarNome(a, b, nomeConta));
const cartoesOrdenados = () => estado.cartoes.slice().sort((a, b) => ordenarNome(a, b, nomeCartao));
function opcoesContas(sel, atual, vazio, filtro) {
  sel.innerHTML = '';
  if (vazio !== null) sel.appendChild(Object.assign(el('option', '', vazio || '—'), { value: '' }));
  contasOrdenadas().filter(filtro || (() => true)).forEach((x) => sel.appendChild(Object.assign(el('option', '', nomeConta(x)), { value: x.id })));
  sel.value = Array.from(sel.options).some((o) => o.value === atual) ? atual : (sel.options[0] ? sel.options[0].value : '');
}

const CADASTROS = {
  'cad-conta': {
    tabela: 'Contas', novo: 'Nova conta', lista: 'Contas', item: 'conta', uso: 'conta_id',
    legenda: 'Cada conta tem uma data de corte: o saldo no início desse dia. A partir dela o app soma o que entrou e tira o que saiu, inclusive as faturas pagas. O que é mais antigo (ex.: faturas retroativas) fica no histórico sem mudar o saldo. O app não se conecta ao banco e não pede senha.',
    nome: nomeConta, detalhe: (c) => [ehInvest(c) ? 'investimento' : '', detalheConta(c), 'saldo ' + reais(saldoConta(c))].filter(Boolean).join(' · '),
    ordem: (a, b) => ordenarNome(a, b, nomeConta),
    montar(f, i) {
      const banco = campo(f, 'Banco', 'input', { list: 'lista-bancos', maxlength: 40, placeholder: 'ex.: Nubank', required: '', autocomplete: 'off' }, i.banco);
      const dl = el('datalist'); dl.id = 'lista-bancos'; BANCOS.forEach((b) => { const o = el('option'); o.value = b; dl.appendChild(o); }); f.appendChild(dl);
      const duas = el('div', 'duas'); f.appendChild(duas);
      const ag = campo(duas, 'Agência', 'input', { inputmode: 'numeric', maxlength: 10, placeholder: 'ex.: 0001', autocomplete: 'off' }, i.agencia);
      const cc = campo(duas, 'Conta', 'input', { maxlength: 20, placeholder: 'ex.: 12345-6', autocomplete: 'off' }, i.conta);
      const ap = campo(f, 'Apelido (opcional)', 'input', { maxlength: 30, placeholder: 'ex.: Conta salário', autocomplete: 'off' }, i.apelido);
      const tp = campo(f, 'Tipo', 'select', { opcoes: [['corrente', 'Conta corrente / pagamento'], ['investimento', 'Investimento (CDB, Tesouro, poupança…)']] }, i.tipo || 'corrente');
      const duas2 = el('div', 'duas'); f.appendChild(duas2);
      const si = campo(duas2, 'Saldo no início do dia (R$)', 'input', { inputmode: 'decimal', placeholder: '0,00', autocomplete: 'off' }, i.saldo_inicial ? valorParaCampo(i.saldo_inicial) : '');
      const sd = campo(duas2, 'Acompanhar a partir de', 'input', { type: 'date' }, i.saldo_desde || hoje());
      f.appendChild(el('div', 'muted pequeno dica-campo', 'Data de corte: informe o saldo do início desse dia (o fechamento do dia anterior, como aparece no app do banco). Só o que acontecer a partir dela mexe no saldo: lançamentos e faturas mais antigos ficam no histórico. Saldo negativo: use o sinal de menos.'));
      return () => {
        const neg = /^\s*-/.test(si.value);
        const sv = si.value.trim() ? lerValor(si.value.replace('-', '')) : 0;
        const v = { banco: banco.value.trim(), agencia: ag.value.trim(), conta: cc.value.trim(), apelido: ap.value.trim(),
          saldo_inicial: neg ? -sv : sv, saldo_desde: sd.value || hoje(), tipo: tp.value === 'investimento' ? 'investimento' : '' };
        if (!v.banco) { banco.focus(); return 'Informe o banco'; }
        if (isNaN(sv)) { si.focus(); return 'Saldo inicial inválido'; }
        return v;
      };
    },
  },
  'cad-cartao': {
    tabela: 'Cartoes', novo: 'Novo cartão', lista: 'Cartões', item: 'cartão', uso: 'cartao_id',
    legenda: 'Guarde só os 4 últimos dígitos. Nunca digite o número inteiro nem o código de segurança.',
    nome: nomeCartao, detalhe: detalheCartao, ordem: (a, b) => ordenarNome(a, b, nomeCartao),
    montar(f, i) {
      const duas = el('div', 'duas'); f.appendChild(duas);
      const fin = campo(duas, '4 últimos dígitos', 'input', { inputmode: 'numeric', maxlength: 4, pattern: '[0-9]*', placeholder: '1234', required: '', autocomplete: 'off' }, i.final);
      const ven = campo(duas, 'Dia de vencimento', 'input', { type: 'number', inputmode: 'numeric', min: 1, max: 31, placeholder: 'ex.: 10', required: '' }, i.vencimento);
      const ban = campo(f, 'Bandeira', 'select', { opcoes: [['', '—']].concat(BANDEIRAS), required: '' }, i.bandeira || '');
      const ct = campo(f, 'Conta onde a fatura é debitada', 'select', {}); opcoesContas(ct, i.conta_id, 'Nenhuma (pago à parte)');
      const ap = campo(f, 'Apelido (opcional)', 'input', { maxlength: 30, placeholder: 'ex.: Nubank roxinho', autocomplete: 'off' }, i.apelido);
      return () => {
        const v = { final: fin.value.trim(), vencimento: Math.round(Number(ven.value)), bandeira: ban.value, apelido: ap.value.trim(), conta_id: ct.value };
        if (!/^\d{4}$/.test(v.final)) { fin.focus(); return 'Digite os 4 últimos dígitos'; }
        if (!(v.vencimento >= 1 && v.vencimento <= 31)) { ven.focus(); return 'Dia de vencimento entre 1 e 31'; }
        if (!v.bandeira) { ban.focus(); return 'Escolha a bandeira'; }
        return v;
      };
    },
  },
  'cad-categoria': {
    tabela: 'Categorias', novo: 'Nova categoria', lista: 'Categorias', item: 'categoria', uso: 'categoria_id',
    legenda: 'Renomear ou apagar uma categoria não muda os lançamentos que já usaram ela.',
    nome: (c) => c.nome, detalhe: () => '', grupo: (c) => (c.tipo === 'receita' ? 'Receitas' : 'Despesas'),
    ordem: (a, b) => (a.tipo === b.tipo ? 0 : a.tipo === 'despesa' ? -1 : 1) || ordenarNome(a, b, (c) => c.nome),
    montar(f, i) {
      let tipo = i.tipo || 'despesa';
      f.appendChild(segmentado(TIPOS_LANCAMENTO, tipo, (v) => { tipo = v; }));
      const nm = campo(f, 'Nome', 'input', { maxlength: 30, placeholder: 'ex.: Pets', required: '', autocomplete: 'off' }, i.nome);
      return () => {
        const v = { nome: nm.value.trim().replace(/\s+/g, ' '), tipo };
        if (!v.nome) { nm.focus(); return 'Dê um nome à categoria'; }
        if (estado.categorias.some((c) => c.id !== i.id && c.tipo === tipo && semAcento(c.nome) === semAcento(v.nome))) { nm.focus(); return 'Essa categoria já existe'; }
        return v;
      };
    },
  },
};

function abrirCadastro(def, item) {
  const editar = !!item;
  abrirFolha(editar ? 'Editar ' + def.item : def.novo, (c) => {
    const f = el('form', 'formulario'); f.noValidate = true;
    const ler = def.montar(f, item || {});
    const botoes = el('div', 'form-botoes espaco-cima');
    if (editar) {
      const apagar = el('button', 'cinza perigo', 'Apagar'); apagar.type = 'button';
      apagar.onclick = () => {
        const n = usoDe(def.uso, item.id);
        if (!confirm('Apagar ' + def.item + ' "' + def.nome(item) + '"?' + (n ? ' ' + n + ' lançamento(s) usam ' + (def.item === 'cartão' ? 'este' : 'esta') + ' ' + def.item + ' e continuam com o nome gravado.' : '') + (def.avisoApagar || ''))) return;
        remover(def.tabela, item.id); if (def.apagou) def.apagou(item); fecharFolha(); salvou(def.item.charAt(0).toUpperCase() + def.item.slice(1) + ' apagad' + (def.item === 'cartão' ? 'o' : 'a'));
      };
      botoes.appendChild(apagar);
    }
    const ok = el('button', 'primario', editar ? 'Salvar' : 'Cadastrar'); ok.type = 'submit'; botoes.appendChild(ok);
    f.appendChild(botoes);
    f.onsubmit = (e) => {
      e.preventDefault();
      const v = ler();
      if (typeof v === 'string') { avisar(v); return; }
      const novo = Object.assign({ id: editar ? item.id : novoId() }, v, { registrado_em: new Date().toISOString() });
      if (editar) substituirVarios(def.tabela, [novo]); else registrar(def.tabela, novo);
      if (def.depois) def.depois(novo);
      fecharFolha(); salvou(editar ? 'Alteração salva' : def.item.charAt(0).toUpperCase() + def.item.slice(1) + ' cadastrad' + (def.item === 'cartão' ? 'o' : 'a'));
    };
    c.appendChild(f);
  });
}
$('gi-cad-novo').onclick = () => abrirCadastro(CADASTROS[secao]);

function desenharCadastro() {
  const def = CADASTROS[secao];
  const itens = listaDe(def.tabela).slice().sort(def.ordem);
  $('gi-cad-novo-txt').textContent = def.novo;
  $('gi-cad-rotulo-lista').textContent = def.lista + (itens.length ? ' (' + itens.length + ')' : '');
  $('gi-cad-legenda').textContent = def.legenda;
  const ul = $('gi-cad-lista'); ul.innerHTML = '';
  if (!itens.length) ul.appendChild(el('li', 'vazio', 'Nada cadastrado ainda.'));
  let g0 = null;
  itens.forEach((i) => {
    if (def.grupo && def.grupo(i) !== g0) { g0 = def.grupo(i); ul.appendChild(el('li', 'titulo-grupo', g0)); }
    const li = el('li', 'item-clica');
    const t = el('div', 'item-txt'); t.appendChild(el('span', 'ml', def.nome(i)));
    const d = def.detalhe(i); if (d) t.appendChild(el('small', '', d));
    const n = usoDe(def.uso, i.id);
    li.appendChild(t); li.appendChild(el('span', 'marca-escolha', (n ? n + ' lanç. ' : '') + '›'));
    li.onclick = () => abrirCadastro(def, i);
    ul.appendChild(li);
  });
}

// ---------- Regras: o que já aconteceu, o que está previsto, faturas e saldos ----------
// dinheiro que só muda de lugar, ou acerto do saldo: não é gasto nem ganho
const TEM_DESTINO = ['investimento', 'transferencia'], NAO_E_GASTO = TEM_DESTINO.concat('ajuste');
const ehCartao = (l) => l.meio === 'cartao';
const previsto = (l) => l.status === 'previsto';
// mês em que o lançamento pesa no bolso: no cartão, o mês da fatura; fora dele, o mês da data
const mesDe = (l) => (ehCartao(l) && l.fatura ? String(l.fatura) : String(l.dia).slice(0, 7));
const dataReal = (l) => l.pago_em || l.dia;
const nomeCategoria = (l) => { const c = categoriaPorId(l.categoria_id); return c ? c.nome : l.categoria || 'Sem categoria'; };
function nomeMeio(l) {
  if (TEM_DESTINO.includes(l.natureza)) { const a = contaPorId(l.conta_id), b = contaPorId(l.destino_id); return a && b ? nomeConta(a) + ' → ' + nomeConta(b) : l.meio_nome; }
  if (ehCartao(l)) { const c = cartaoPorId(l.cartao_id); return c ? nomeCartao(c) : l.meio_nome; }
  if (l.meio === 'conta') { const c = contaPorId(l.conta_id); return c ? nomeConta(c) : l.meio_nome; }
  return '';
}
const ordemLanc = (a, b) => (a.dia === b.dia ? (a.registrado_em < b.registrado_em ? 1 : -1) : a.dia < b.dia ? 1 : -1);
const doMes = (ym) => estado.lancamentos.filter((l) => mesDe(l) === ym);
// quanto do lançamento é gasto (ou ganho) do mês. Saldo de fatura (o que ficou de uma fatura paga em parte) já foi
// contado como gasto nas compras; só os juros dele são gasto novo. (Pagamento de fatura, natureza fatura, só aparece filtrando por conta: lá é saída.)
const valorGasto = (l) => (NAO_E_GASTO.includes(l.natureza) ? 0 : l.natureza === 'saldo_fatura' ? Number(l.juros) || 0 : Number(l.valor) || 0);
// totais: realizado (pago/confirmado) e previsto (a pagar/receber, parcelas a validar)
function totais(lista) {
  const t = { receita: 0, despesa: 0, receitaPrev: 0, despesaPrev: 0, investido: 0 };
  lista.forEach((l) => {
    if (l.natureza === 'investimento') { // aplicação ou resgate: não é gasto nem ganho, só muda de conta
      if (!previsto(l)) t.investido += (ehInvest(contaPorId(l.destino_id)) ? 1 : -1) * (Number(l.valor) || 0);
      return;
    }
    const k = (l.tipo === 'receita' ? 'receita' : 'despesa') + (previsto(l) ? 'Prev' : '');
    t[k] += valorGasto(l);
  });
  Object.keys(t).forEach((k) => { t[k] = Math.round(t[k] * 100) / 100; });
  t.saldo = Math.round((t.receita - t.despesa) * 100) / 100;
  t.saldoPrev = Math.round((t.receita + t.receitaPrev - t.despesa - t.despesaPrev) * 100) / 100;
  return t;
}

// Faturas: cada fatura é o mês do vencimento. Sem linha na aba Faturas = aberta.
const idFatura = (cartaoId, mes) => 'fat-' + cartaoId + '-' + mes;
const faturaReg = (cartaoId, mes) => estado.faturas.find((f) => f.id === idFatura(cartaoId, mes));
const statusFatura = (cartaoId, mes) => { const f = faturaReg(cartaoId, mes); return f ? f.status : 'aberta'; };
const vencimentoFatura = (cartao, mes) => diaNoMes(mes, cartao.vencimento);
// fatura em aberto = a seguinte à última fechada; sem nenhuma fechada, a próxima a vencer
function faturaAberta(cartao) {
  const fechadas = estado.faturas.filter((f) => f.cartao_id === cartao.id).map((f) => f.mes).sort();
  const ym = hoje().slice(0, 7);
  const pelaData = hoje() <= vencimentoFatura(cartao, ym) ? ym : somaMes(ym, 1);
  if (!fechadas.length) return pelaData;
  return somaMes(fechadas[fechadas.length - 1], 1);
}
const itensFatura = (cartaoId, mes) => estado.lancamentos.filter((l) => ehCartao(l) && l.cartao_id === cartaoId && mesDe(l) === mes);
function totalFatura(cartaoId, mes) {
  const t = { confirmado: 0, previsto: 0, n: 0, nPrev: 0 };
  itensFatura(cartaoId, mes).forEach((l) => {
    const v = (Number(l.valor) || 0) * (l.tipo === 'receita' ? -1 : 1); // estorno no cartão abate da fatura
    if (previsto(l)) { t.previsto += v; t.nPrev++; } else { t.confirmado += v; t.n++; }
  });
  t.confirmado = Math.round(t.confirmado * 100) / 100; t.previsto = Math.round(t.previsto * 100) / 100;
  return t;
}

// saldo de uma conta: saldo inicial + o que entrou − o que saiu (só o que já aconteceu, a partir do dia do saldo inicial)
function saldoConta(c) {
  const desde = c.saldo_desde || '';
  let s = Number(c.saldo_inicial) || 0;
  estado.lancamentos.forEach((l) => {
    if (l.conta_id !== c.id || ehCartao(l) || previsto(l) || dataReal(l) < desde) return;
    s += (l.tipo === 'receita' ? 1 : -1) * (Number(l.valor) || 0);
  });
  // investimento e transferência: o que saiu de outra conta e entrou nesta
  estado.lancamentos.forEach((l) => { if (TEM_DESTINO.includes(l.natureza) && l.destino_id === c.id && !previsto(l) && dataReal(l) >= desde) s += Number(l.valor) || 0; });
  estado.faturas.forEach((f) => { if (f.status === 'paga' && f.conta_id === c.id && (f.pago_em || '') >= desde) s -= Number(f.valor_pago) || 0; });
  return Math.round(s * 100) / 100;
}
