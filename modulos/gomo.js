/* Módulo G)omo: nutrição. Aqui, a suplementação, o estoque dela e a apresentação do módulo; as refeições estão em
 * modulos/gomo-nutricao.js e os alimentos, em modulos/gomo-alimentos.js; e as marmitas, em modulos/gomo-marmitas.js.
 *
 * Até a 1.12.0 a suplementação ficava no G/inga. Nada do que já estava gravado foi reescrito: as abas são as mesmas,
 * e as metas continuam com a fonte 'ginga.suplemento.<id>'. Quem diz que elas são do Gomo é a fonte (moduloDaMeta).
 *
 * Cada suplemento tem uma meta diária própria (fonte 'ginga.suplemento.<id>'), criada junto com ele: é ela que aparece
 * no dia, guarda em quais dias tomar e vale XP. Parar de tomar = encerrar a meta; o histórico fica.
 * Estoque: não há saldo gravado. Ele é a soma do que a pessoa informou menos as doses marcadas depois (estoqueDe).
 * O app G/inga, que continua à parte, não é lido nem alterado.
 *
 * Os arquivos dividem as mesmas variáveis e são carregados em ordem pelo index.html.
 */
'use strict';

const FONTE_SUPLEMENTO = 'ginga.suplemento'; // começo da fonte gravada nas metas: não mudar, mesmo com o módulo sendo o Gomo
const UNIDADES_SUP = [['g', 'gramas (g)'], ['ml', 'mililitros (ml)'], ['cápsula', 'cápsulas'], ['comprimido', 'comprimidos'], ['gota', 'gotas'], ['dose', 'doses']];
const AVISAR_DIAS = 7; // padrão de "avisar quando faltar para"
const PREVISAO_MAX = 365; // até onde a conta de quanto dura o estoque olha
diaTela.suplementacao = hoje();

const qtdSup = (s, n) => textoNumero(n) + ' ' + s.unidade + (['g', 'ml'].includes(s.unidade) || n <= 1 ? '' : 's');
const fonteDoSup = (s) => FONTE_SUPLEMENTO + '.' + s.id;
const supDaFonte = (fonte) => estado.suplementos.find((s) => fonteDoSup(s) === fonte);
const metaDoSup = (s) => estado.metas.find((m) => m.fonte === fonteDoSup(s) && !m.fim); // sem meta em andamento = parou de tomar
const lerQtd = (s) => lerNumero(semMilhar(s));
const porNome = (a, b) => String(a.nome).localeCompare(String(b.nome), 'pt-BR');
const supsAtivos = () => estado.suplementos.filter(metaDoSup).sort(porNome);
const doseDoDia = (s, dia) => estado.suplementosDia.find((x) => x.suplemento_id === s.id && x.dia === dia);
// "Creatina" vira "Tomar creatina"; siglas ficam como estão ("Tomar BCAA")
const tituloDoSup = (nome) => 'Tomar ' + (/^.[A-Z0-9]/.test(nome) ? nome : nome.charAt(0).toLowerCase() + nome.slice(1));

// ---------- Estoque ----------
const entradasDe = (s) => estado.estoqueSup.filter((x) => x.suplemento_id === s.id).sort((a, b) => (a.registrado_em < b.registrado_em ? -1 : 1));
/* Quanto resta, ou null se a pessoa não controla o estoque deste suplemento.
 * Começa na última contagem ("definir") e segue, em ordem, as compras e as doses marcadas depois dela.
 * Dose de um dia anterior à contagem não desconta: ela já não estava no pote quando a pessoa contou. */
function estoqueDe(s) {
  return saldoDeEstoque(entradasDe(s), estado.suplementosDia.filter((x) => x.suplemento_id === s.id).map((x) => ({ em: x.registrado_em, dia: x.dia, q: Number(x.quantidade) })));
}
// a conta, que as marmitas também usam. entradas em ordem: [{ tipo, quantidade, registrado_em }]; saidas = [{ em, dia, q }]
function saldoDeEstoque(entradas, saidas) {
  if (!entradas.length) return null;
  const ini = Math.max(0, entradas.map((x) => x.tipo).lastIndexOf('definir')); const base = entradas[ini]; const diaBase = iso(new Date(base.registrado_em));
  return entradas.slice(ini + 1).map((x) => ({ em: x.registrado_em, q: Number(x.quantidade) })).concat(saidas.filter((x) => x.em > base.registrado_em && x.dia >= diaBase).map((x) => ({ em: x.em, q: -x.q })))
    .sort((a, b) => (a.em < b.em ? -1 : 1)).reduce((n, x) => Math.max(0, arred(n + x.q)), Number(base.quantidade));
}
/* Situação do estoque: { resta, ate, baixo, texto }. ate = último dia coberto pelas doses que restam.
 * "Baixo" conta os dias a partir da próxima dose, só para quem ainda toma. */
function situacaoEstoque(s) {
  const resta = estoqueDe(s); if (resta === null) return null;
  const m = metaDoSup(s); const r = { resta, ate: '', baixo: false, texto: resta > 0 ? 'restam ' + qtdSup(s, resta) : 'acabou' };
  if (!m) return r;
  let doses = Math.floor(resta / Number(s.dose) + 1e-6), dias = 0;
  let d = doseDoDia(s, hoje()) ? somaDias(hoje(), 1) : hoje();
  for (; dias < PREVISAO_MAX; dias++, d = somaDias(d, 1)) {
    if (!diaEscolhido(m, d)) continue;
    if (!doses) break;
    doses--; r.ate = d;
  }
  r.baixo = dias < PREVISAO_MAX && dias <= Number(s.avisar_dias);
  if (resta > 0) r.texto += !r.ate ? ', menos de uma dose' : dias < PREVISAO_MAX ? ', até ' + diaCurto(r.ate) : ', para mais de um ano';
  return r;
}
// avisos do módulo no Início e no topo da Suplementação
const avisosDeEstoque = () => supsAtivos().map((s) => ({ s, e: situacaoEstoque(s) })).filter((x) => x.e && x.e.baixo)
  .map(({ s, e }) => ({ texto: s.nome + (e.resta > 0 ? ' está acabando: ' : ': ') + e.texto, acao: ['Repor', () => abrirEstoque(s)] }));

const novaEntrada = (s, tipo, quantidade) => ({ id: novoId(), suplemento_id: s.id, tipo, quantidade, registrado_em: new Date().toISOString() });
function abrirEstoque(s) {
  const e = situacaoEstoque(s); const un = UNIDADES_SUP.find(([v]) => v === s.unidade)[1];
  const gravar = (campoQ, tipo) => {
    const txt = campoQ.value.trim(); const q = lerQtd(txt);
    if (!(q > 0 && q <= 100000) && !(tipo === 'definir' && e && /^0+$/.test(txt))) { avisar('Digite a quantidade'); campoQ.focus(); return; }
    registrar('EstoqueSuplementos', novaEntrada(s, tipo, q));
    fecharFolha(); salvou(s.nome + ': ' + situacaoEstoque(s).texto);
  };
  const form = (c, rotulo, exemplo, botao, cls, tipo) => {
    const f = el('form', 'formulario espaco-cima'); f.noValidate = true;
    const q = campo(f, rotulo, 'input', { inputmode: 'decimal', placeholder: exemplo, autocomplete: 'off' });
    const ok = el('button', cls + ' largo', botao); ok.type = 'submit'; f.appendChild(ok);
    f.onsubmit = (ev) => { ev.preventDefault(); gravar(q, tipo); }; c.appendChild(f);
  };
  abrirFolha('Estoque de ' + s.nome, (c) => {
    if (!e) {
      c.appendChild(el('p', 'muted', 'Diga quanto você tem. O app desconta cada dose marcada (' + qtdSup(s, s.dose) + ') e avisa quando estiver acabando.'));
      form(c, 'Quanto você tem agora, em ' + un, 'ex.: 300', 'Controlar o estoque', 'primario', 'definir'); return;
    }
    const atual = el('div', 'acesso-atual'); atual.appendChild(el('small', 'muted', 'Agora')); atual.appendChild(el('b', '', e.texto.charAt(0).toUpperCase() + e.texto.slice(1))); c.appendChild(atual);
    form(c, 'Comprei mais, em ' + un, 'ex.: 300', 'Somar ao estoque', 'primario', 'adicionar');
    form(c, 'A conta não bate? Quanto tem agora, em ' + un, textoNumero(e.resta).replace(/\./g, ''), 'Corrigir', 'cinza', 'definir');
    const entradas = entradasDe(s).reverse();
    grupo(c, 'Histórico', entradas.slice(0, 12).map((x) => {
      const li = el('li'); const t = el('div', 'item-txt');
      t.appendChild(el('span', 'ml', (x.tipo === 'definir' ? 'Contagem: ' : '+') + qtdSup(s, Number(x.quantidade)))); t.appendChild(el('small', '', diaCurto(iso(new Date(x.registrado_em))))); li.appendChild(t);
      const b = el('button', '', '✕'); b.type = 'button'; b.setAttribute('aria-label', 'Apagar este registro do estoque');
      b.onclick = () => { if (!confirm('Apagar este registro do estoque?')) return; remover('EstoqueSuplementos', x.id); fecharFolha(); salvou('Registro apagado'); };
      li.appendChild(b); return li;
    }));
    const parar = el('button', 'link perigo centro-bloco', 'Parar de controlar o estoque'); parar.type = 'button';
    parar.onclick = () => {
      if (!confirm('Parar de controlar o estoque de ' + s.nome + '? As doses marcadas continuam.')) return;
      emLoteDe(() => entradas.forEach((x) => remover('EstoqueSuplementos', x.id))); fecharFolha(); salvou('Estoque desligado');
    };
    c.appendChild(parar);
  });
}

// ---------- Tomar ----------
function marcarSuplemento(s, dia) {
  const ja = doseDoDia(s, dia);
  if (ja) { remover('SuplementosDia', ja.id); salvou('Desmarcado'); return; }
  // id = suplemento@dia: marcar em dois aparelhos não conta nem desconta duas vezes
  registrar('SuplementosDia', { id: s.id + '@' + dia, suplemento_id: s.id, dia, quantidade: Number(s.dose), registrado_em: new Date().toISOString() });
  const resta = estoqueDe(s);
  salvou('Feito!' + (resta === null ? '' : resta > 0 ? ' Restam ' + qtdSup(s, resta) : ' O estoque acabou'));
}

// ---------- Cadastro ----------
const novaMetaDoSup = (s, dias_semana) => ({
  id: novoId(), titulo: tituloDoSup(s.nome), modulo: 'gomo', fonte: fonteDoSup(s), tipo: 'feito', periodo: 'dia', alvo: 1, unidade: '',
  dias_semana, inicio: hoje(), fim: '', seguinte: '', registrado_em: new Date().toISOString(),
});
function abrirSuplemento(s) {
  const editar = !!s; const meta = editar ? metaDoSup(s) : null;
  const ultima = meta || (editar && estado.metas.filter((m) => m.fonte === fonteDoSup(s)).sort((a, b) => (a.inicio < b.inicio ? 1 : -1))[0]);
  const emUso = editar && (entradasDe(s).length || estado.suplementosDia.some((x) => x.suplemento_id === s.id));
  let dias = ultima && ultima.dias_semana ? String(ultima.dias_semana).split(',') : SEMANA.map(([v]) => v);
  abrirFolha(editar ? 'Editar suplemento' : 'Novo suplemento', (c) => {
    const f = el('form', 'formulario'); f.noValidate = true;
    const nome = campo(f, 'Suplemento', 'input', { maxlength: 60, placeholder: 'ex.: Creatina', autocomplete: 'off' }, editar ? s.nome : '');
    const duas = el('div', 'duas'); f.appendChild(duas);
    const dose = campo(duas, 'Quanto por dia', 'input', { inputmode: 'decimal', placeholder: 'ex.: 5', autocomplete: 'off' }, editar ? String(s.dose).replace('.', ',') : '');
    const unidade = campo(duas, 'Medida', 'select', { opcoes: UNIDADES_SUP }, editar ? s.unidade : 'g');
    if (emUso) { unidade.disabled = true; f.appendChild(el('p', 'muted pequeno dica-campo', 'A medida não muda depois do primeiro registro, para não bagunçar o estoque.')); }
    const esc = el('div', 'escolhas dias-semana');
    SEMANA.forEach(([v, n]) => {
      const b = el('button', '', n); b.type = 'button'; b.setAttribute('aria-pressed', String(dias.includes(v)));
      b.onclick = () => { dias = dias.includes(v) ? dias.filter((d) => d !== v) : dias.concat(v); b.setAttribute('aria-pressed', String(dias.includes(v))); }; esc.appendChild(b);
    });
    if (!editar || meta) { f.appendChild(el('span', 'rot-campo', 'Em quais dias')); f.appendChild(esc); } // parado: os dias valem quando voltar
    const tem = editar ? null : campo(f, 'Quanto você tem em estoque (opcional)', 'input', { inputmode: 'decimal', placeholder: 'ex.: 300, na mesma medida', autocomplete: 'off' });
    const avisarEm = campo(f, 'Avisar quando só der para quantos dias', 'input', { type: 'number', inputmode: 'numeric', min: 0, max: 90 }, editar ? s.avisar_dias : AVISAR_DIAS);
    if (!editar) f.appendChild(el('p', 'previa-meta', 'Tomar vira uma meta em cada dia escolhido. Ao marcar, o app desconta a dose do estoque.'));
    if (editar) {
      const b = el('button', 'link', meta ? 'Parar de tomar e guardar o histórico' : 'Voltar a tomar'); b.type = 'button';
      b.onclick = () => {
        if (meta) { if (!confirm('Parar de tomar ' + s.nome + '? A meta termina, e o histórico continua guardado.')) return; encerrarMeta(meta); } else retomarSuplemento(s, ultima);
        fecharFolha(); salvou(meta ? 'Suplemento parado' : 'Suplemento de volta');
      };
      f.appendChild(b);
    }
    botoesForm(f, editar, () => {
      if (!confirm('Apagar ' + s.nome + ', as doses e o estoque? O XP que você já ganhou continua.')) return;
      emLoteDe(() => {
        estado.suplementosDia.filter((x) => x.suplemento_id === s.id).forEach((x) => remover('SuplementosDia', x.id));
        entradasDe(s).forEach((x) => remover('EstoqueSuplementos', x.id));
        estado.metas.filter((m) => m.fonte === fonteDoSup(s)).forEach((m) => remover('Metas', m.id));
        remover('Suplementos', s.id);
      });
      fecharFolha(); salvou('Suplemento apagado');
    });
    f.onsubmit = (ev) => {
      ev.preventDefault(); const n = nome.value.trim().replace(/\s+/g, ' '); const q = lerQtd(dose.value); const estoque = tem ? lerQtd(tem.value) : 0;
      const limite = avisarEm.value.trim() === '' ? AVISAR_DIAS : Math.round(Number(avisarEm.value));
      if (!n) { avisar('Dê um nome ao suplemento'); nome.focus(); return; }
      if (estado.suplementos.some((x) => (!editar || x.id !== s.id) && semAcento(x.nome) === semAcento(n))) { avisar('Já existe um suplemento com esse nome'); nome.focus(); return; }
      if (!(q > 0 && q <= 10000)) { avisar('Coloque quanto você toma por dia'); dose.focus(); return; }
      if (!dias.length) { avisar('Escolha pelo menos um dia da semana'); return; }
      if (tem && tem.value.trim() && !(estoque > 0 && estoque <= 100000)) { avisar('Coloque o estoque em números'); tem.focus(); return; }
      if (!(limite >= 0 && limite <= 90)) { avisar('Coloque o aviso entre 0 e 90 dias'); avisarEm.focus(); return; }
      const novo = { id: editar ? s.id : novoId(), nome: n, dose: q, unidade: unidade.value, avisar_dias: limite, registrado_em: new Date().toISOString() };
      const escolhidos = dias.length === 7 ? '' : dias.slice().sort().join(',');
      emLoteDe(() => {
        if (editar) substituirVarios('Suplementos', [novo]); else registrar('Suplementos', novo);
        if (!editar) registrar('Metas', novaMetaDoSup(novo, escolhidos));
        else if (ultima && !meta) substituirVarios('Metas', [Object.assign({}, ultima, { titulo: tituloDoSup(n) })]);
        if (estoque) registrar('EstoqueSuplementos', novaEntrada(novo, 'definir', estoque));
      });
      if (meta) salvarMeta(Object.assign({}, meta, { titulo: tituloDoSup(n), dias_semana: escolhidos, registrado_em: novo.registrado_em }), meta);
      fecharFolha(); salvou(editar ? 'Suplemento salvo' : 'Suplemento criado');
    };
    c.appendChild(f);
  });
}
// parou e voltou no mesmo dia: reabre a mesma meta, para o dia não contar duas vezes
function retomarSuplemento(s, ultima) {
  if (ultima && ultima.fim >= hoje()) { substituirVarios('Metas', [Object.assign({}, ultima, { fim: '', registrado_em: new Date().toISOString() })]); return; }
  const nova = novaMetaDoSup(s, ultima ? ultima.dias_semana : '');
  emLoteDe(() => { if (ultima) substituirVarios('Metas', [Object.assign({}, ultima, { seguinte: nova.id, registrado_em: nova.registrado_em })]); registrar('Metas', nova); });
}

// ---------- Tela Suplementação ----------
// suplementos que contam num dia: [{ s, feito }], pela meta que valia nele
const supsDoDia = (dia) => metasDoDia(dia, 'gomo').map(({ m, e }) => ({ s: supDaFonte(m.fonte), feito: e.pronta })).filter((x) => x.s);
function linhaSuplemento(s, dia, feito) {
  const e = situacaoEstoque(s);
  const li = itemLinha({ titulo: s.nome, detalhe: qtdSup(s, s.dose) + (e ? ' · ' + e.texto : ''), feito, marcar: () => marcarSuplemento(s, dia), abrir: () => abrirSuplemento(s) });
  if (e && e.baixo) li.classList.add('estoque-baixo');
  const b = el('button', 'editar', 'Estoque'); b.type = 'button'; b.setAttribute('aria-label', 'Estoque de ' + s.nome);
  b.onclick = (ev) => { ev.stopPropagation(); abrirEstoque(s); }; li.appendChild(b);
  return li;
}
function desenharSuplementacao() {
  const h = hoje(); if (diaTela.suplementacao > h) diaTela.suplementacao = h;
  const dia = diaTela.suplementacao; desenharSeletorDia('suplementacao', h);
  const doDia = supsDoDia(dia); anelDoDia('nu-anel', doDia.filter((x) => x.feito).length, doDia.length);
  $('nu-vazio').classList.toggle('escondido', !!estado.suplementos.length);
  desenharAvisos($('nu-avisos'), dia === h ? avisosDeEstoque() : []);

  const box = $('nu-lista'); box.innerHTML = '';
  grupo(box, 'Suplementos', doDia.map((x) => linhaSuplemento(x.s, dia, x.feito)));
  const fora = supsAtivos().filter((s) => metaDoSup(s).inicio <= dia && !doDia.some((x) => x.s === s));
  grupo(box, 'Não é dia de tomar', fora.map((s) => linhaSuplemento(s, dia, !!doseDoDia(s, dia))));
  if (estado.suplementos.length && !doDia.length && !fora.length) box.appendChild(el('p', 'muted pequeno nada-hoje', 'Nenhum suplemento neste dia.'));
  if (dia === h) grupo(box, 'Parados', estado.suplementos.filter((s) => !metaDoSup(s)).sort(porNome).map((s) => {
    const li = el('li', 'item-clica pausada'); const t = el('div', 'item-txt'); t.appendChild(el('span', 'ml', s.nome)); t.appendChild(el('small', '', qtdSup(s, s.dose)));
    li.appendChild(t); li.appendChild(el('span', 'marca-escolha', '›')); li.onclick = () => abrirSuplemento(s); return li;
  }));

  $('nu-7').classList.toggle('escondido', !estado.suplementos.length);
  const sem = $('nu-semana'); sem.innerHTML = '';
  for (let i = 6; i >= 0; i--) {
    const d = somaDias(h, -i), l = supsDoDia(d), n = l.filter((x) => x.feito).length;
    const col = colunaDia('button', d, n, l.length, l.length ? n + ' de ' + l.length : 'nada para tomar');
    col.type = 'button'; col.setAttribute('aria-pressed', String(d === dia));
    col.onclick = () => { diaTela.suplementacao = d; desenhar(); }; sem.appendChild(col);
  }
}

// metas para o cadastro: um item para criar suplemento e, escondida, a fonte de cada um que já existe
const metasDeSuplemento = () => [{
  fonte: FONTE_SUPLEMENTO, titulo: 'Tomar suplemento', tipo: 'feito', unidade: '', periodos: ['dia'], registros: () => [], abrir: () => irPara('suplementacao'), criar: () => abrirSuplemento(),
}].concat(estado.suplementos.map((s) => ({
  fonte: fonteDoSup(s), titulo: tituloDoSup(s.nome), tipo: 'feito', unidade: '', periodos: ['dia'], oculta: true,
  registros: () => estado.suplementosDia.filter((x) => x.suplemento_id === s.id).map((x) => ({ dia: x.dia, valor: 1, registrado_em: x.registrado_em })),
  detalhe: () => qtdSup(s, s.dose), marcar: (dia) => marcarSuplemento(s, dia), editar: () => abrirSuplemento(s),
  abrir: (dia) => { irPara('suplementacao'); diaTela.suplementacao = dia; desenhar(); },
})));

// ---------- O G)omo no Gênese ----------
MODULOS.push({
  id: 'gomo', nome: 'G)omo', icone: 'gomo', tela: 'suplementacao',
  marca: '<span class="wordmark">G<span class="simbolo barra">)</span>omo</span>',
  progresso(dia) { const m = metasQueContam(dia, 'gomo'); return { feitos: m.filter((x) => x.e.pronta).length, total: m.length }; },
  // média do dia: a proteína e a fibra contam pela parte já comida
  parte: (dia) => parteDasMetas(dia, 'gomo'),
  avisos: () => avisosDeEstoque().concat(avisosDeMarmita()),
  perfilMudou() { acertarMetasDeNutricao(); },
  resumo() {
    const sups = supsDoDia(hoje()); const tomados = sups.filter((s) => s.feito).length;
    const comido = somaNutri(comidoNoDia(hoje())); const comida = comido.n ? kcal(comido.kcal) + ' e ' + gr(comido.proteina_g) + ' de proteína' : '';
    return [comida, sups.length ? tomados + ' de ' + plural(sups.length, 'suplemento', 'suplementos') : ''].filter(Boolean).join(' · ') || 'Refeições e suplementos do seu dia';
  },
  get metas() { return metasDeNutricao().concat(metasDeCalorias(), metasLivresDeNutricao(), metasDeSuplemento()); },
  telas: [{ id: 'suplementacao', nome: 'Suplementação', icone: 'suplemento', criar: ['Novo suplemento', () => abrirSuplemento()] },
    { id: 'nutricao', nome: 'Nutrição', icone: 'nutricao', criar: ['Registrar alimento', () => abrirComida('', diaTela.nutricao)] },
    { id: 'marmitas', nome: 'Marmitas', icone: 'marmita', criar: ['Nova marmita', () => abrirMarmita()] }],
});
