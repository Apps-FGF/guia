/* Módulo G/inga: saúde. Aqui, a Hidratação e a apresentação do módulo; a Nutrição está em modulos/ginga-nutricao.js.
 * Treino e Sono entram depois, cada um como mais uma tela.
 *
 * Os registros são do Gênese (aba Agua). O app G/inga, que continua à parte, não é lido nem alterado.
 * A meta de água é uma meta comum da aba Metas (fonte 'ginga.agua'): aqui só se registra e se mostra.
 *
 * Os arquivos dividem as mesmas variáveis e são carregados em ordem pelo index.html.
 */
'use strict';

const FONTE_AGUA = 'ginga.agua'; // gravada nas metas: não mudar
const QUANTIDADES = [20, 50, 100, 200, 500, 1000]; // ml, os mesmos botões do app G/inga
const ML_POR_KG = 35; // meta sugerida, a recomendada do app G/inga
diaTela.hidratacao = hoje();

const ml = (v) => textoNumero(v) + ' ml';
const aguaDoDia = (dia) => estado.agua.filter((r) => r.dia === dia).sort((a, b) => (a.registrado_em < b.registrado_em ? 1 : -1));
const totalAgua = (dia) => aguaDoDia(dia).reduce((t, r) => t + Number(r.quantidade_ml), 0);
// a meta de água que vale no dia: { m, e }. Se houver mais de uma, a maior
const metaDeAgua = (dia) => metasDoDia(dia, 'ginga').filter((x) => x.m.fonte === FONTE_AGUA).sort((a, b) => b.e.alvo - a.e.alvo)[0];

// ---------- Registrar ----------
function registrarAgua(valor, dia) {
  const q = Math.round(Number(valor));
  if (!(q > 0 && q <= 5000)) { avisar('Digite uma quantidade entre 1 e 5.000 ml'); return false; }
  registrar('Agua', { id: novoId(), dia, quantidade_ml: q, registrado_em: new Date().toISOString() });
  fecharFolha(); salvou('+' + ml(q)); return true;
}
function botoesAgua(dia) {
  const box = el('div', 'botoes');
  QUANTIDADES.forEach((q) => { const b = el('button', 'cinza', '+' + ml(q)); b.type = 'button'; b.onclick = () => registrarAgua(q, dia); box.appendChild(b); });
  return box;
}
function abrirAgua(dia) {
  abrirFolha('Registrar água' + (dia === hoje() ? '' : ' · ' + diaCurto(dia)), (c) => {
    c.appendChild(botoesAgua(dia));
    const f = el('form', 'formulario espaco-cima'); f.noValidate = true;
    const q = campo(f, 'Outra quantidade (ml)', 'input', { type: 'number', inputmode: 'numeric', min: 1, max: 5000, placeholder: 'ex.: 350' });
    const ok = el('button', 'primario largo', 'Adicionar'); ok.type = 'submit'; f.appendChild(ok);
    f.onsubmit = (ev) => { ev.preventDefault(); if (!registrarAgua(q.value, dia)) q.focus(); };
    c.appendChild(f);
  });
}

// ---------- Meta: sugestão pelo peso, dentro do cadastro de metas ----------
function sugerirPeloPeso(box, nova, definir) {
  const peso = campo(box, 'Seu peso (kg), para sugerir a quantidade', 'input', { inputmode: 'decimal', placeholder: 'ex.: 80', autocomplete: 'off' }, pref('peso_kg', '').replace('.', ','));
  box.appendChild(el('p', 'muted pequeno dica-campo', 'A sugestão é de ' + ML_POR_KG + ' ml por quilo, como no app G/inga. Você pode mudar a quantidade.'));
  const ler = () => { const p = lerNumero(peso.value); return p >= 20 && p <= 400 ? p : 0; };
  const sugerir = () => { if (ler()) definir(Math.round(ler() * ML_POR_KG)); };
  peso.oninput = sugerir;
  if (nova) sugerir();
  return () => { if (ler() && String(ler()) !== pref('peso_kg', '')) definirPref('peso_kg', ler()); };
}

// ---------- Tela Hidratação ----------
function desenharHidratacao() {
  const h = hoje(); if (diaTela.hidratacao > h) diaTela.hidratacao = h;
  const dia = diaTela.hidratacao; desenharSeletorDia('hidratacao', h);
  const lista = aguaDoDia(dia), total = totalAgua(dia), x = metaDeAgua(dia);

  const topo = $('ag-anel'); topo.innerHTML = '';
  topo.appendChild(anel([{ valor: total && x ? total : 0 }], x ? x.e.alvo : 1, 'grande', [ml(total), x ? 'de ' + ml(x.e.alvo) : 'sem meta']));

  const meta = $('ag-meta'); meta.innerHTML = '';
  const atual = metasAtuais().find((m) => m.fonte === FONTE_AGUA);
  if (x) meta.appendChild(el('span', 'muted', x.e.pronta ? 'Meta do dia cumprida' : (dia === h ? 'Faltam ' : 'Faltaram ') + ml(x.e.alvo - total)));
  if (dia === h) {
    const b = el('button', atual ? 'link' : 'primario largo', atual ? 'Mudar a meta' : 'Definir minha meta'); b.type = 'button';
    b.onclick = () => (atual ? abrirMeta(x ? x.m : atual) : abrirMeta(null, FONTE_AGUA)); meta.appendChild(b);
  }

  const botoes = $('ag-botoes'); botoes.innerHTML = ''; botoes.appendChild(botoesAgua(dia));

  const box = $('ag-lista'); box.innerHTML = '';
  grupo(box, 'Registros do dia', lista.map((r) => {
    const quando = new Date(r.registrado_em); const li = el('li');
    const t = el('div', 'item-txt'); t.appendChild(el('span', 'ml', ml(r.quantidade_ml)));
    t.appendChild(el('small', '', iso(quando) === r.dia ? dd(quando.getHours()) + ':' + dd(quando.getMinutes()) : 'registrado em ' + diaCurto(iso(quando)))); li.appendChild(t);
    const b = el('button', '', '✕'); b.type = 'button'; b.setAttribute('aria-label', 'Apagar ' + ml(r.quantidade_ml));
    b.onclick = () => { if (confirm('Apagar o registro de ' + ml(r.quantidade_ml) + '?')) { remover('Agua', r.id); salvou('Registro apagado'); } };
    li.appendChild(b); return li;
  }));

  const sem = $('ag-semana'); sem.innerHTML = '';
  for (let i = 6; i >= 0; i--) {
    const d = somaDias(h, -i), t = totalAgua(d), md = metaDeAgua(d);
    const col = colunaDia('button', d, t, md ? md.e.alvo : 0, ml(t) + (md ? ' de ' + ml(md.e.alvo) : ', sem meta'));
    col.type = 'button'; col.setAttribute('aria-pressed', String(d === dia));
    col.onclick = () => { diaTela.hidratacao = d; desenhar(); }; sem.appendChild(col);
  }
}

// ---------- O G/inga no Gênese ----------
MODULOS.push({
  id: 'ginga', nome: 'G/inga', icone: 'ginga', tela: 'hidratacao',
  marca: '<span class="wordmark">G<span class="simbolo barra">/</span>inga</span>',
  progresso(dia) { const m = metasQueContam(dia, 'ginga'); return { feitos: m.filter((x) => x.e.pronta).length, total: m.length }; },
  // média das metas do dia: a água conta pela parte já bebida
  parte() { const l = metasQueContam(hoje(), 'ginga'); return l.length ? l.reduce((t, { e }) => t + Math.min(1, e.feito / e.alvo), 0) / l.length : null; },
  avisos: avisosDeEstoque,
  pendentes: () => linhasMetasPendentes('ginga'),
  resumo() {
    const t = totalAgua(hoje()), x = metaDeAgua(hoje());
    const agua = x ? textoNumero(t) + ' de ' + ml(x.e.alvo) + ' de água' : t ? ml(t) + ' de água hoje' : '';
    const sups = supsDoDia(hoje()); const tomados = sups.filter((s) => s.feito).length;
    return [agua, sups.length ? tomados + ' de ' + sups.length + (sups.length === 1 ? ' suplemento' : ' suplementos') : ''].filter(Boolean).join(' · ') || 'Hidratação e suplementos do seu dia';
  },
  get metas() { return [{
    fonte: FONTE_AGUA, titulo: 'Beber água', tipo: 'quantidade', unidade: 'ml', periodos: ['dia'], faixa: [500, 10000],
    registros: () => estado.agua.map((r) => ({ dia: r.dia, valor: r.quantidade_ml, registrado_em: r.registrado_em })),
    abrir: abrirAgua, sugerir: sugerirPeloPeso,
  }].concat(metasDeSuplemento()); },
  telas: [{ id: 'hidratacao', nome: 'Hidratação', icone: 'agua', criar: ['Registrar água', () => abrirAgua(diaTela.hidratacao)] },
    { id: 'nutricao', nome: 'Nutrição', icone: 'suplemento', criar: ['Novo suplemento', () => abrirSuplemento()] }],
  acoes: [['Água', () => abrirAgua(hoje())], ['Suplemento', () => abrirSuplemento()]],
});
