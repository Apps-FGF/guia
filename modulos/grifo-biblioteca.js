/* Biblioteca, no G_rifo: os livros da pessoa, a marcação da leitura e as metas de páginas.
 *
 * A pessoa diz em que página parou; quantas páginas ela leu é conta (leiturasDe), nunca gravada. Assim, corrigir ou
 * apagar uma marcação, ou marcar um dia que passou, acerta os outros dias sozinho.
 * Livro lido = chegou à última página. Quem já tinha lido antes entra com pagina_inicial, que não conta como leitura.
 * As metas são metas comuns da aba Metas (fonte 'grifo.paginas'), por dia, semana ou mês: somam as páginas de todos os livros.
 *
 * Os arquivos dividem as mesmas variáveis e são carregados em ordem pelo index.html.
 */
'use strict';

const FONTE_PAGINAS = 'grifo.paginas'; // gravada nas metas: não mudar
const PAGINAS_MAX = 20000;
const SOMAR_PAGINAS = [5, 10, 20, 50]; // atalhos ao marcar a leitura
diaTela.biblioteca = hoje();

const pags = (n) => textoNumero(n) + (Number(n) === 1 ? ' página' : ' páginas');
const lerPagina = (i) => { const n = Math.round(Number(i.value)); return i.value.trim() !== '' && n >= 0 ? n : NaN; };

// ---------- Contas ----------
/* Marcações de um livro em ordem, cada uma com antes (página em que estava) e lidas (páginas dela).
 * "recomeco" volta para a página 0, para ler de novo. */
function leiturasDe(l) {
  let pos = Number(l.pagina_inicial) || 0;
  return estado.leituras.filter((x) => x.livro_id === l.id)
    .sort((a, b) => a.dia.localeCompare(b.dia) || String(a.registrado_em).localeCompare(String(b.registrado_em)))
    .map((r) => {
      const antes = pos; pos = r.tipo === 'recomeco' ? 0 : Math.max(pos, Number(r.pagina));
      return { r, antes, depois: pos, lidas: Math.max(0, pos - antes) };
    });
}
// páginas de todos os livros num formato de registro de meta; refaz só quando os dados mudam
let indiceLeituras = { versao: -1 };
function leituras() {
  if (indiceLeituras.versao !== versaoEstado) {
    const lista = estado.livros.flatMap((l) => leiturasDe(l).filter((x) => x.lidas).map((x) => ({ dia: x.r.dia, valor: x.lidas, registrado_em: x.r.registrado_em, grupo: l.id })));
    const porDia = {}; lista.forEach((x) => { porDia[x.dia] = (porDia[x.dia] || 0) + x.valor; });
    indiceLeituras = { versao: versaoEstado, lista, porDia };
  }
  return indiceLeituras;
}
const paginasDoDia = (dia) => leituras().porDia[dia] || 0;
/* Como está o livro: { pagina, lido, em, ultima, situacao }
 * situacao = lendo | quero | parado | lido; em = dia em que terminou (vazio se já entrou lido) */
function situacaoDoLivro(l) {
  const marcas = leiturasDe(l); const ult = marcas[marcas.length - 1]; const pagina = ult ? ult.depois : Number(l.pagina_inicial) || 0;
  const lido = pagina >= Number(l.paginas); const fim = lido && marcas.find((x, i) => x.depois >= Number(l.paginas) && marcas.slice(i).every((y) => y.r.tipo !== 'recomeco'));
  return { pagina, lido, em: fim ? fim.r.dia : '', ultima: ult ? ult.r.dia + ult.r.registrado_em : l.registrado_em, situacao: lido ? 'lido' : l.situacao };
}
const livrosPor = (situacao) => estado.livros.map((l) => ({ l, s: situacaoDoLivro(l) })).filter((x) => x.s.situacao === situacao)
  .sort((a, b) => (situacao === 'quero' ? ordenarTitulo(a.l, b.l) : a.s.ultima < b.s.ultima ? 1 : -1));
const metasDeLeitura = (dia) => metasDoDia(dia, 'grifo').filter((x) => x.m.fonte === FONTE_PAGINAS);
// a meta do anel, de páginas em todos os livros: a do dia; sem ela, a parte de hoje da semana ou do mês. Duas do mesmo período: a maior
const ORDEM_PERIODO = { dia: 0, semana: 1, mes: 2 };
const metaDoAnel = (dia) => metasDeLeitura(dia).filter((x) => x.e.alvo > 0 && !x.m.medida && !x.m.filtro)
  .sort((a, b) => ORDEM_PERIODO[a.m.periodo] - ORDEM_PERIODO[b.m.periodo] || b.e.alvo - a.e.alvo)[0];

const mudarLivro = (l, campos) => substituirVarios('Livros', [Object.assign({}, l, campos, { registrado_em: new Date().toISOString() })]);

// ---------- Marcar a leitura ----------
// até onde dá para marcar num dia: depois de onde estava e antes da marcação seguinte
function limitesNoDia(l, dia) {
  const marcas = leiturasDe(l); const antes = marcas.filter((x) => x.r.dia <= dia).pop(); const depois = marcas.find((x) => x.r.dia > dia);
  return { de: antes ? antes.depois : Number(l.pagina_inicial) || 0, ate: depois && depois.r.tipo !== 'recomeco' ? Number(depois.r.pagina) : Number(l.paginas), seguinte: depois && depois.r.tipo !== 'recomeco' ? depois.r.dia : '' };
}
function abrirMarcacao(l, dia) {
  const { de, ate, seguinte } = limitesNoDia(l, dia); const quando = dia === hoje() ? '' : ' · ' + diaCurto(dia);
  if (de >= ate) { avisar(seguinte ? 'A leitura de ' + diaCurto(seguinte) + ' já cobre estas páginas. Apague aquela para mudar.' : 'Este livro já estava terminado neste dia', 4500); return; }
  abrirFolha('Marcar leitura' + quando, (c) => {
    c.appendChild(el('b', 'bi-titulo', l.titulo));
    c.appendChild(el('p', 'muted', de ? 'Você estava na página ' + textoNumero(de) + ' de ' + textoNumero(l.paginas) + '.' : 'O livro tem ' + pags(l.paginas) + '.'));
    const f = el('form', 'formulario'); f.noValidate = true;
    const p = campo(f, 'Em que página você parou?', 'input', { type: 'number', inputmode: 'numeric', min: de + 1, max: ate, placeholder: 'ex.: ' + Math.min(ate, de + 20) });
    const esc = el('div', 'escolhas'); const previa = el('p', 'previa-meta'); previa.setAttribute('role', 'status');
    const prever = () => { const n = lerPagina(p); previa.textContent = n > de && n <= ate ? pags(n - de) + (n >= Number(l.paginas) ? '. Você terminou o livro!' : '') : 'O app conta as páginas a partir de onde você estava.'; };
    const por = (n) => { p.value = Math.min(ate, n); prever(); };
    SOMAR_PAGINAS.filter((n) => de + n < ate).forEach((n) => { const b = el('button', '', '+' + n); b.type = 'button'; b.setAttribute('aria-label', 'Li mais ' + n + ' páginas'); b.onclick = () => por((lerPagina(p) > de ? lerPagina(p) : de) + n); esc.appendChild(b); });
    if (!seguinte) { const b = el('button', '', 'Terminei o livro'); b.type = 'button'; b.onclick = () => por(ate); esc.appendChild(b); }
    p.oninput = prever; prever(); f.appendChild(esc); f.appendChild(previa);
    const ok = el('button', 'primario largo', 'Salvar'); ok.type = 'submit'; f.appendChild(ok);
    f.onsubmit = (ev) => {
      ev.preventDefault(); const n = lerPagina(p);
      if (!(n > de && n <= ate)) { avisar(n > ate && seguinte ? 'Em ' + diaCurto(seguinte) + ' você estava na página ' + textoNumero(ate) + '. Coloque até ela.' : 'Coloque uma página de ' + textoNumero(de + 1) + ' a ' + textoNumero(ate), 4000); p.focus(); return; }
      emLoteDe(() => {
        registrar('Leituras', { id: novoId(), livro_id: l.id, dia, tipo: 'leitura', pagina: n, registrado_em: new Date().toISOString() });
        if (l.situacao !== 'lendo') mudarLivro(l, { situacao: 'lendo' });
      });
      fecharFolha(); salvou(n >= Number(l.paginas) ? 'Livro terminado!' : '+' + pags(n - de));
    };
    c.appendChild(f);
  });
}
// vindo da meta: um livro em leitura abre direto; com mais de um, a pessoa escolhe
function marcarLeitura(dia) {
  const lendo = livrosPor('lendo'); const lista = lendo.length ? lendo : livrosPor('quero').concat(livrosPor('parado'));
  if (!lista.length) { abrirLivro(); return; }
  if (lendo.length === 1) { abrirMarcacao(lendo[0].l, dia); return; }
  abrirFolha('Qual livro você leu?', (c) => {
    const ul = el('ul'); lista.forEach(({ l, s }) => ul.appendChild(linhaLivro(l, s, () => abrirMarcacao(l, dia)))); c.appendChild(ul);
  });
}

// ---------- Cadastro ----------
function abrirLivro(l) {
  const editar = !!l; const marcas = editar ? leiturasDe(l) : []; const ja = Number(editar && l.pagina_inicial) || 0;
  let sit = 'lendo';
  abrirFolha(editar ? 'Editar livro' : 'Novo livro', (c) => {
    const f = el('form', 'formulario'); f.noValidate = true;
    const titulo = campo(f, 'Livro', 'input', { maxlength: 120, placeholder: 'ex.: Dom Casmurro', autocomplete: 'off' }, editar ? l.titulo : '');
    const autor = campo(f, 'Autor (opcional)', 'input', { maxlength: 80, placeholder: 'ex.: Machado de Assis', autocomplete: 'off' }, editar ? l.autor : '');
    const num = { type: 'number', inputmode: 'numeric', min: 1, max: PAGINAS_MAX };
    const paginas = campo(f, 'Quantas páginas tem', 'input', Object.assign({ placeholder: 'ex.: 256' }, num), editar ? l.paginas : '');
    const onde = el('div', 'formulario'); let pagina = null;
    if (!editar) {
      f.appendChild(el('span', 'rot-campo', 'Como está'));
      const seg = segmentado([['quero', 'Quero ler'], ['lendo', 'Lendo'], ['lido', 'Já li']], sit, (v) => { sit = v; onde.classList.toggle('escondido', sit !== 'lendo'); }); seg.classList.add('tres'); f.appendChild(seg);
    }
    if (!marcas.length) { // depois da primeira marcação, o ponto de partida não muda mais
      pagina = campo(onde, 'Em que página você já está (opcional)', 'input', Object.assign({ placeholder: '0' }, num, { min: 0 }), ja || '');
      onde.appendChild(el('p', 'muted pequeno dica-campo', 'O que você leu antes de cadastrar não conta nas metas.')); f.appendChild(onde);
    }
    botoesForm(f, editar, () => {
      if (!confirm('Apagar "' + l.titulo + '"' + (marcas.length ? ' e a leitura dele? As páginas saem das suas metas e do XP. Para guardar o que leu, use "Parar de ler".' : '?'))) return;
      emLoteDe(() => { marcas.forEach((x) => remover('Leituras', x.r.id)); remover('Livros', l.id); }); fecharFolha(); salvou('Livro apagado');
    });
    f.onsubmit = (ev) => {
      ev.preventDefault(); const limpo = (i) => i.value.trim().replace(/\s+/g, ' '); const t = limpo(titulo), a = limpo(autor), n = lerPagina(paginas);
      const maior = Math.max(0, ...marcas.map((x) => x.depois));
      if (!t) { avisar('Coloque o nome do livro'); titulo.focus(); return; }
      if (estado.livros.some((x) => (!editar || x.id !== l.id) && semAcento(x.titulo) === semAcento(t) && semAcento(x.autor) === semAcento(a))) { avisar('Este livro já está na Biblioteca'); titulo.focus(); return; }
      if (!(n >= 1 && n <= PAGINAS_MAX)) { avisar('Coloque quantas páginas o livro tem'); paginas.focus(); return; }
      if (n < maior) { avisar('Você já marcou a página ' + textoNumero(maior) + ' deste livro', 4000); paginas.focus(); return; }
      let inicial = ja;
      if (!editar && sit !== 'lendo') inicial = sit === 'lido' ? n : 0;
      else if (pagina) inicial = pagina.value.trim() === '' ? 0 : lerPagina(pagina);
      // livro que entrou como "Já li" continua lido se a pessoa só corrigir o total de páginas
      if (editar && pagina && ja === Number(l.paginas) && inicial === ja) inicial = n;
      if (!(inicial >= 0 && inicial <= n)) { avisar('A página em que você está vai de 0 a ' + textoNumero(n)); pagina.focus(); return; }
      const novo = { titulo: t, autor: a, paginas: n, pagina_inicial: inicial };
      if (editar) mudarLivro(l, novo);
      else registrar('Livros', Object.assign({ id: novoId() }, novo, { situacao: sit === 'quero' ? 'quero' : 'lendo', registrado_em: new Date().toISOString() }));
      fecharFolha(); salvou(editar ? 'Livro salvo' : 'Livro cadastrado');
    };
    c.appendChild(f);
    if (!editar) setTimeout(() => titulo.focus(), 80);
  });
}

// ---------- O livro aberto ----------
const dataDoLivro = (dia) => diaCurto(dia) + (dia.slice(0, 4) !== hoje().slice(0, 4) ? '/' + dia.slice(0, 4) : '');
function barraDoLivro(l, pagina) { const b = el('span', 'nv-barra'); const i = el('i'); i.style.width = Math.min(100, 100 * pagina / l.paginas).toFixed(1) + '%'; b.appendChild(i); return b; }
function verLivro(l) {
  const s = situacaoDoLivro(l); const dia = diaTela.biblioteca; const marcas = leiturasDe(l);
  abrirFolha('Livro', (c) => {
    const topo = el('div', 'acesso-atual bi-livro');
    topo.appendChild(el('b', '', l.titulo)); if (l.autor) topo.appendChild(el('small', 'muted', l.autor));
    topo.appendChild(barraDoLivro(l, s.pagina));
    topo.appendChild(el('small', 'muted', s.lido ? pags(l.paginas) + (s.em ? ' · terminado em ' + dataDoLivro(s.em) : ' · lido') : 'Página ' + textoNumero(s.pagina) + ' de ' + textoNumero(l.paginas) + ' · ' + (l.paginas - s.pagina === 1 ? 'falta ' : 'faltam ') + textoNumero(l.paginas - s.pagina)));
    c.appendChild(topo);
    const botao = (cls, txt, fn) => { const b = el('button', cls, txt); b.type = 'button'; b.onclick = fn; c.appendChild(b); };
    const mudar = (situacao, txt) => () => { mudarLivro(l, { situacao }); fecharFolha(); salvou(txt); };
    if (!s.lido) botao('primario largo espaco-cima', 'Marcar leitura' + (dia === hoje() ? '' : ' de ' + diaCurto(dia)), () => abrirMarcacao(l, dia));
    botao('cinza largo espaco-cima', 'Editar livro', () => abrirLivro(l));
    if (s.situacao === 'lendo') botao('link centro-bloco espaco-cima', 'Parar de ler e guardar onde estou', mudar('parado', 'Livro parado'));
    if (s.situacao === 'parado') botao('link centro-bloco espaco-cima', 'Voltar a ler', mudar('lendo', 'Livro de volta'));
    if (s.situacao === 'quero') botao('link centro-bloco espaco-cima', 'Comecei a ler', mudar('lendo', 'Boa leitura!'));
    if (s.lido) botao('link centro-bloco espaco-cima', 'Ler de novo', () => {
      if (!confirm('Ler "' + l.titulo + '" de novo, do começo? O que você já leu continua contado.')) return;
      emLoteDe(() => { registrar('Leituras', { id: novoId(), livro_id: l.id, dia: hoje(), tipo: 'recomeco', pagina: 0, registrado_em: new Date().toISOString() }); mudarLivro(l, { situacao: 'lendo' }); });
      fecharFolha(); salvou('Boa leitura!');
    });
    grupo(c, 'Leitura', marcas.slice().reverse().map((x) => {
      const recomeco = x.r.tipo === 'recomeco'; const li = el('li'); const t = el('div', 'item-txt');
      t.appendChild(el('span', 'ml', recomeco ? 'Começou de novo' : pags(x.lidas))); t.appendChild(el('small', '', nomeDia(x.r.dia) + (recomeco ? '' : ' · até a página ' + textoNumero(x.r.pagina)))); li.appendChild(t);
      const b = el('button', '', '✕'); b.type = 'button'; b.setAttribute('aria-label', 'Apagar esta marcação');
      b.onclick = () => {
        const seguinte = marcas.slice(marcas.indexOf(x) + 1).some((y) => y.r.tipo !== 'recomeco');
        if (!confirm('Apagar esta marcação?' + (seguinte && !recomeco ? ' As páginas dela passam para a marcação seguinte.' : ''))) return;
        remover('Leituras', x.r.id); fecharFolha(); salvou('Marcação apagada');
      };
      li.appendChild(b); return li;
    }));
  });
}

// ---------- Tela Biblioteca ----------
function linhaLivro(l, s, abrir) {
  const li = el('li', 'item-clica bi-linha' + (s.situacao === 'parado' ? ' pausada' : '')); const t = el('div', 'item-txt');
  t.appendChild(el('span', 'ml', l.titulo));
  const onde = s.lido ? (s.em ? 'terminado em ' + dataDoLivro(s.em) : 'lido') : s.pagina || s.situacao !== 'quero' ? textoNumero(s.pagina) + ' de ' + pags(l.paginas) : pags(l.paginas);
  t.appendChild(el('small', '', [l.autor, onde].filter(Boolean).join(' · ')));
  if (s.situacao === 'lendo') t.appendChild(barraDoLivro(l, s.pagina));
  li.appendChild(t); li.onclick = abrir; return li;
}
let lidosAbertos = false; // a lista de lidos fica fechada até a pessoa tocar
function desenharBiblioteca() {
  const h = hoje(); if (diaTela.biblioteca > h) diaTela.biblioteca = h;
  const dia = diaTela.biblioteca; desenharSeletorDia('biblioteca', h);
  const lidas = paginasDoDia(dia), metas = metasDeLeitura(dia), x = metaDoAnel(dia);

  const topo = $('bi-anel'); topo.innerHTML = '';
  topo.appendChild(anel([{ valor: x ? lidas : 0 }], x ? x.e.alvo : 1, 'grande', [textoNumero(lidas), x ? 'de ' + pags(x.e.alvo) : lidas === 1 ? 'página' : 'páginas']));

  const sem = $('bi-semana'); sem.innerHTML = '';
  for (let i = 6; i >= 0; i--) {
    const d = somaDias(h, -i), t = paginasDoDia(d), md = metaDoAnel(d); const alvo = md ? md.e.alvo : 0;
    const col = colunaDia('button', d, t, alvo, pags(t) + (md ? ' de ' + textoNumero(alvo) : ', sem meta'));
    col.type = 'button'; col.setAttribute('aria-pressed', String(d === dia));
    col.onclick = () => { diaTela.biblioteca = d; desenhar(); }; sem.appendChild(col);
  }

  // como está cada meta de páginas neste dia
  const meta = $('bi-meta'); meta.innerHTML = '';
  metas.slice().sort((a, b) => ORDEM_PERIODO[a.m.periodo] - ORDEM_PERIODO[b.m.periodo]).forEach(({ m, e }) => {
    const per = periodoDe(m); const q = per.longo ? e.periodo : e;
    meta.appendChild(el('span', '', (per.longo ? per.botao : 'Dia') + ': ' + deQuanto(m, q.feito, q.alvo) + (q.feito >= q.alvo ? ' ✓' : '')));
  });
  if (dia === h) {
    const tem = metasAtuais().some((m) => m.fonte === FONTE_PAGINAS); const b = el('button', 'link', tem ? 'Ver e mudar as metas' : 'Criar meta de páginas'); b.type = 'button';
    b.onclick = () => (tem ? irPara('metas') : abrirMeta(null, FONTE_PAGINAS)); meta.appendChild(b);
  }

  $('bi-vazio').classList.toggle('escondido', !!estado.livros.length);
  const box = $('bi-lista'); box.innerHTML = '';
  grupo(box, 'Lendo', livrosPor('lendo').map(({ l, s }) => {
    const li = linhaLivro(l, s, () => verLivro(l)); const b = el('button', 'editar', 'Marcar'); b.type = 'button'; b.setAttribute('aria-label', 'Marcar leitura de ' + l.titulo);
    b.onclick = (ev) => { ev.stopPropagation(); abrirMarcacao(l, dia); }; li.appendChild(b); return li;
  }));
  const linhas = (situacao) => livrosPor(situacao).map(({ l, s }) => { const li = linhaLivro(l, s, () => verLivro(l)); li.appendChild(el('span', 'marca-escolha', '›')); return li; });
  grupo(box, 'Quero ler', linhas('quero')); grupo(box, 'Parados', linhas('parado'));
  const lidos = linhas('lido');
  if (lidos.length) {
    const det = el('details', 'registros'); det.open = lidosAbertos; det.ontoggle = () => { lidosAbertos = det.open; };
    det.appendChild(el('summary', '', plural(lidos.length, 'livro lido', 'livros lidos'))); const ul = el('ul'); lidos.forEach((li) => ul.appendChild(li)); det.appendChild(ul); box.appendChild(det);
  }
}

// ---------- O que a Biblioteca entrega ao G_rifo (modulos/grifo.js) ----------
function resumoDaBiblioteca() {
  const n = paginasDoDia(hoje()), x = metaDoAnel(hoje()), lendo = livrosPor('lendo').length;
  return [x ? textoNumero(n) + ' de ' + pags(x.e.alvo) : n ? pags(n) + ' hoje' : '', lendo ? 'lendo ' + plural(lendo, 'livro', 'livros') : ''].filter(Boolean).join(' · ');
}
const metaPossivelDePaginas = () => ({
  fonte: FONTE_PAGINAS, titulo: 'Ler', tipo: 'quantidade', unidade: 'páginas', periodos: ['dia', 'semana', 'mes'], faixa: [1, 100000],
  medidas: [{ id: '', nome: 'Páginas' }, { id: 'dias', nome: 'Dias com leitura' }], filtro: { nome: 'Livros', opcoes: () => estado.livros.slice().sort(ordenarTitulo).map((l) => [l.id, l.titulo]) }, tela: 'biblioteca',
  registros: () => leituras().lista, abrir: marcarLeitura,
});
const TELAS_BIBLIOTECA = [{ id: 'biblioteca', nome: 'Biblioteca', icone: 'livro', criar: ['Novo livro', () => abrirLivro()] }];
