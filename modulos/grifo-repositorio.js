/* Repositório, no G_rifo: notas, citações, links e ideias, com fontes, coleções, pastas, tags e busca.
 *
 * É o app G_rifo (apps-fgf/grifo, 0.5.0) dentro do Gênese: mesmas telas, mesmas colunas e o mesmo texto em Markdown (modulos/grifo-texto.js).
 * O app G_rifo continua à parte e nunca é alterado daqui. "Trazer do app G_rifo" só lê a planilha ou o backup dele e copia.
 * A meta "Relacionar grifos" é uma meta comum da aba Metas (fonte 'grifo.grifos').
 *
 * Tudo fica dentro de `repositorio`, para os nomes não se misturarem com os dos outros arquivos. Quem apresenta o módulo é modulos/grifo.js.
 */
'use strict';

const repositorio = (function () {
  const FONTE_GRIFOS = 'grifo.grifos'; // gravada nas metas: não mudar

  // coleção e pasta abertas: valem enquanto o app está aberto
  const lembrar = (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) { /* sem armazenamento */ } };
  const lembrado = (k) => { try { return sessionStorage.getItem(k) || ''; } catch (e) { return ''; } };
  let colecaoAtual = lembrado('guia-rp-colecao');
  let pastaAtual = lembrado('guia-rp-pasta');
  function abrirColecao(id) { colecaoAtual = id; pastaAtual = ''; lembrar('guia-rp-colecao', id); irPara('colecao'); }
  function abrirPastaTela(id) { pastaAtual = id; lembrar('guia-rp-pasta', id); irPara('pasta'); }

  // ---------- Ícones de coleções e pastas (traço fino, como os ícones de projetos) ----------
  const ICONES = {
    pasta: '<path d="M3.5 6.5a1 1 0 0 1 1-1h4.8l2 2.2h8.2a1 1 0 0 1 1 1V18a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1z"/>',
    livro: '<path d="M12 6.5C10 5 7.2 4.5 3.5 4.8v13.6c3.7-.3 6.5.2 8.5 1.6 2-1.4 4.8-1.9 8.5-1.6V4.8C16.8 4.5 14 5 12 6.5zM12 6.5V20"/>',
    estudos: '<path d="M2.5 9.5 12 5l9.5 4.5L12 14zM6.5 11.5V16c1.5 1.6 3.4 2.4 5.5 2.4s4-.8 5.5-2.4v-4.5M21.5 9.5v5"/>',
    trabalho: '<rect x="3.5" y="7.5" width="17" height="12" rx="1.8"/><path d="M9 7.5V5.8A1.3 1.3 0 0 1 10.3 4.5h3.4A1.3 1.3 0 0 1 15 5.8v1.7M3.5 12.5h17"/>',
    ideia: '<path d="M9 17.5h6M10 20.5h4M12 3.5a6 6 0 0 0-3.5 10.9c.4.3.5.7.5 1.1v.5h6v-.5c0-.4.1-.8.5-1.1A6 6 0 0 0 12 3.5z"/>',
    coracao: '<path d="M12 19.5s-7.5-4.4-7.5-10A4 4 0 0 1 12 7.3a4 4 0 0 1 7.5 2.2c0 5.6-7.5 10-7.5 10z"/>',
    estrela: '<path d="m12 4 2.4 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6z"/>',
    codigo: '<path d="m8.5 7.5-4.5 4.5 4.5 4.5M15.5 7.5l4.5 4.5-4.5 4.5M13.5 5.5l-3 13"/>',
    ciencia: '<ellipse cx="12" cy="12" rx="8.5" ry="3.4"/><ellipse cx="12" cy="12" rx="8.5" ry="3.4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="8.5" ry="3.4" transform="rotate(120 12 12)"/>',
    globo: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.3 2.4 3.4 5.2 3.4 8.5S14.3 18.1 12 20.5c-2.3-2.4-3.4-5.2-3.4-8.5S9.7 5.9 12 3.5z"/>',
    musica: '<path d="M9 17.5V6l10-2v11.5"/><circle cx="6.8" cy="17.5" r="2.3"/><circle cx="16.8" cy="15.5" r="2.3"/>',
    camera: '<path d="M4.5 8h3l1.5-2.5h6L16.5 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.4"/>',
    foguete: '<path d="M14 4.5c3-.8 5.3-.6 5.5-.5.1.2.3 2.5-.5 5.5-1 3.5-4 6.2-7 7.5l-3-3c1.3-3 4-6 7.5-7z"/><circle cx="15" cy="9" r="1.5"/><path d="M9 13.5 6 14l-2 2.5 3.5.5M10.5 15l-.5 3 2.5-2-.5-3.5M5 19l2-2"/>',
    alvo: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
    caneta: '<path d="M15.5 4.5 19.5 8.5 9 19H5v-4z"/><path d="m13.5 6.5 4 4"/>',
    cafe: '<path d="M4.5 9.5h12v5a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5zM16.5 11h1.3a2.2 2.2 0 0 1 0 4.4h-1.6M8 3.5c-.6 1 .6 1.5 0 2.5M11.5 3.5c-.6 1 .6 1.5 0 2.5"/>',
    casa: '<path d="M3.5 10.8 12 3.8l8.5 7V20a1 1 0 0 1-1 1H15v-6.2H9V21H4.5a1 1 0 0 1-1-1z"/>',
    viagem: '<path d="M10.5 13.5 4 12l-1-1.5 2-.5 5 1 4-5c1-1.2 3.5-2 4.5-1.5.5 1-.3 3.5-1.5 4.5l-5 4 1 5-.5 2-1.5-1z"/>',
    conversa: '<path d="M4.5 5.5h15a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-9l-4.5 3.5v-3.5h-1.5a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1z"/>',
    grafico: '<path d="M4 20.5h16M6.5 17v-5M11 17V7M15.5 17v-7.5M20 17V4.5"/>',
    ferramenta: '<path d="M14.5 4a4.5 4.5 0 0 0-4.2 6.1L4 16.4 7.6 20l6.3-6.3A4.5 4.5 0 0 0 20 9.5l-2.8 2.8-2.9-.6-.6-2.9L16.5 6a4.5 4.5 0 0 0-2-2z"/>',
    planta: '<path d="M12 20.5V11M12 11c0-4 2.5-6.5 7-6.5 0 4.5-2.5 7-7 6.5zM12 14c0-3-2-5-5.5-5 0 3.5 2 5.5 5.5 5z"/>',
    arte: '<path d="M12 3.5a8.5 8.5 0 0 0 0 17c1.2 0 1.8-.8 1.8-1.7 0-1.4-1.3-1.6-1.3-2.8 0-1 .8-1.6 1.8-1.6h2.2a4 4 0 0 0 4-4c0-3.8-3.8-6.9-8.5-6.9z"/><circle cx="7.8" cy="11" r="1.1"/><circle cx="10.5" cy="7.5" r="1.1"/><circle cx="15" cy="8" r="1.1"/>',
    calendario: '<rect x="3.5" y="5.5" width="17" height="15" rx="1.8"/><path d="M3.5 10h17M8 3.5v4M16 3.5v4"/>',
    pessoas: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3 19.5c.5-3.2 2.8-5 6-5s5.5 1.8 6 5M16 5.6a3 3 0 0 1 0 5.8M17.5 14.7c2 .5 3.2 2.1 3.5 4.8"/>',
    saude: '<path d="M3.5 12h4l2-4.5 3.5 9 2-4.5h5.5"/>',
  };
  const NOMES_ICONE = { pasta: 'Pasta', livro: 'Livro', estudos: 'Estudos', trabalho: 'Trabalho', ideia: 'Ideia', coracao: 'Coração', estrela: 'Estrela', codigo: 'Código',
    ciencia: 'Ciência', globo: 'Mundo', musica: 'Música', camera: 'Fotos', foguete: 'Projeto', alvo: 'Metas', caneta: 'Escrita', cafe: 'Café', casa: 'Casa',
    viagem: 'Viagem', conversa: 'Conversa', grafico: 'Números', ferramenta: 'Ferramentas', planta: 'Natureza', arte: 'Arte', calendario: 'Agenda', pessoas: 'Pessoas', saude: 'Saúde' };
  const svgIcone = (nome) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONES[nome] || ICONES.pasta) + '</svg>';
  // ícone das coleções prontas, para quem já tinha a coleção antes de existir a coluna icone
  const ICONE_BASE = { 'col-estudos': 'estudos', 'col-trabalho': 'trabalho', 'col-leituras': 'livro', 'col-ideias': 'ideia', 'col-pessoal': 'coracao' };
  const iconeColecao = (c) => (c && ICONES[c.icone] ? c.icone : (c && ICONE_BASE[c.id]) || 'pasta');
  const iconePasta = (p) => (p && ICONES[p.icone] ? p.icone : 'pasta');
  // grade para escolher o ícone (devolve o valor escolhido por ler())
  function escolherIcone(form, atual) {
    let valor = ICONES[atual] ? atual : 'pasta';
    form.appendChild(el('div', 'rp-rotulo-campo', 'Ícone'));
    const grade = el('div', 'rp-grade-icones'); grade.setAttribute('role', 'radiogroup'); grade.setAttribute('aria-label', 'Ícone');
    Object.keys(ICONES).forEach((k) => {
      const b = el('button'); b.type = 'button'; b.innerHTML = svgIcone(k); b.title = NOMES_ICONE[k]; b.setAttribute('aria-label', NOMES_ICONE[k]);
      b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(k === valor));
      b.onclick = () => { valor = k; grade.querySelectorAll('button').forEach((x) => x.setAttribute('aria-checked', String(x === b))); };
      grade.appendChild(b);
    });
    form.appendChild(grade);
    return () => valor;
  }

  // ---------- Cadastros: fontes, coleções e pastas ----------
  const TIPOS_FONTE = [['livro', 'Livro'], ['artigo', 'Artigo'], ['video', 'Vídeo'], ['podcast', 'Podcast'], ['curso', 'Curso'], ['site', 'Site'], ['outro', 'Outro']];
  const nomeTipoFonte = (t) => (TIPOS_FONTE.find((x) => x[0] === t) || ['', 'Outro'])[1];
  const nomeFonte = (f) => f.titulo || 'Fonte';
  const detalheFonte = (f) => [f.autor, nomeTipoFonte(f.tipo)].filter(Boolean).join(' · ');

  // coleções que já vêm prontas (ids fixos: dois aparelhos criando ao mesmo tempo não duplicam)
  const COLECOES_BASE = ['Estudos', 'Trabalho', 'Leituras', 'Ideias', 'Pessoal'];
  const idBase = (prefixo, nome) => prefixo + semAcento(nome).replace(/[^a-z0-9]+/g, '-');
  function semearColecoes() {
    if (pref('base_colecoes', '')) return;
    const existe = {}; estado.colecoes.forEach((c) => { existe[c.id] = 1; });
    emLoteDe(() => {
      COLECOES_BASE.forEach((nome) => { const id = idBase('col-', nome); if (!existe[id]) registrar('Colecoes', { id, nome, registrado_em: DATA_BASE, icone: '' }); });
      definirPref('base_colecoes', '1');
    });
  }

  const usoDe = (campoId, id) => estado.grifos.filter((g) => g[campoId] === id).length;
  const ordenarNome = (a, b, f) => f(a).localeCompare(f(b), 'pt-BR');
  const primeiraMaiuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);

  const CADASTROS = {
    fontes: {
      tabela: 'Fontes', novo: 'Nova fonte', lista: 'Fontes', item: 'fonte', uso: 'fonte_id',
      legenda: 'Fonte é de onde veio o grifo: um livro, artigo, vídeo, podcast ou curso. Renomear ou apagar não muda os grifos que já usaram ela.',
      nome: nomeFonte, detalhe: detalheFonte, grupo: (f) => nomeTipoFonte(f.tipo),
      ordem: (a, b) => (TIPOS_FONTE.findIndex((x) => x[0] === a.tipo) - TIPOS_FONTE.findIndex((x) => x[0] === b.tipo)) || ordenarNome(a, b, nomeFonte),
      montar(f, i) {
        const tipo = campo(f, 'Tipo', 'select', { opcoes: TIPOS_FONTE }, i.tipo || 'livro');
        const tit = campo(f, 'Título', 'input', { maxlength: 120, placeholder: 'ex.: Hábitos Atômicos', required: '', autocomplete: 'off' }, i.titulo);
        const aut = campo(f, 'Autor (opcional)', 'input', { maxlength: 80, placeholder: 'ex.: James Clear', autocomplete: 'off' }, i.autor);
        const lk = campo(f, 'Link (opcional)', 'input', { type: 'url', inputmode: 'url', maxlength: 500, placeholder: 'https://…', autocomplete: 'off' }, i.link);
        return () => {
          const v = { tipo: tipo.value, titulo: tit.value.trim().replace(/\s+/g, ' '), autor: aut.value.trim().replace(/\s+/g, ' '), link: arrumarLink(lk.value) };
          if (!v.titulo) { tit.focus(); return 'Dê um título à fonte'; }
          if (lk.value.trim() && !v.link) { lk.focus(); return 'Esse link não parece um endereço da internet'; }
          return v;
        };
      },
    },
    colecoes: {
      tabela: 'Colecoes', novo: 'Nova coleção', lista: 'Coleções', item: 'coleção', uso: 'colecao_id',
      legenda: 'Coleções separam os assuntos. Renomear ou apagar uma coleção não muda os grifos que já usaram ela.',
      nome: (c) => c.nome, icone: iconeColecao,
      detalhe: (c) => { const n = estado.pastas.filter((p) => p.colecao_id === c.id).length; return n ? n + (n === 1 ? ' pasta' : ' pastas') : ''; },
      ordem: (a, b) => ordenarNome(a, b, (c) => c.nome),
      // apagar a coleção apaga as pastas dela (os grifos continuam, com o nome gravado)
      aoApagar: (c) => estado.pastas.filter((p) => p.colecao_id === c.id).forEach((p) => remover('Pastas', p.id)),
      avisoApagar: (c) => { const n = estado.pastas.filter((p) => p.colecao_id === c.id).length; return n ? ' As ' + n + ' pasta(s) dela também serão apagadas.' : ''; },
      montar(f, i) {
        const nm = campo(f, 'Nome', 'input', { maxlength: 40, placeholder: 'ex.: Filosofia', required: '', autocomplete: 'off' }, i.nome);
        const ic = escolherIcone(f, iconeColecao(i.id ? i : null));
        return () => {
          const v = { nome: nm.value.trim().replace(/\s+/g, ' '), icone: ic() };
          if (!v.nome) { nm.focus(); return 'Dê um nome à coleção'; }
          if (estado.colecoes.some((c) => c.id !== i.id && semAcento(c.nome) === semAcento(v.nome))) { nm.focus(); return 'Essa coleção já existe'; }
          return v;
        };
      },
    },
  };
  // pasta: criada e editada dentro da tela da coleção
  const CAD_PASTA = {
    tabela: 'Pastas', novo: 'Nova pasta', item: 'pasta', uso: 'pasta_id', nome: (p) => p.nome,
    montar(f, i) {
      const nm = campo(f, 'Nome', 'input', { maxlength: 40, placeholder: 'ex.: Capítulo 1', required: '', autocomplete: 'off' }, i.nome);
      const col = campo(f, 'Coleção', 'select', { opcoes: estado.colecoes.slice().sort(CADASTROS.colecoes.ordem).map((c) => [c.id, c.nome]) }, i.colecao_id || colecaoAtual);
      const ic = escolherIcone(f, iconePasta(i));
      return () => {
        const v = { nome: nm.value.trim().replace(/\s+/g, ' '), colecao_id: col.value, icone: ic() };
        if (!v.nome) { nm.focus(); return 'Dê um nome à pasta'; }
        if (!v.colecao_id) { col.focus(); return 'Escolha a coleção'; }
        if (estado.pastas.some((p) => p.id !== i.id && p.colecao_id === v.colecao_id && semAcento(p.nome) === semAcento(v.nome))) { nm.focus(); return 'Essa pasta já existe nesta coleção'; }
        return v;
      };
    },
    // mudou a pasta de coleção: os grifos dela vão junto
    depoisDeSalvar(p) {
      const c = colecaoPorId(p.colecao_id);
      const mudar = estado.grifos.filter((g) => g.pasta_id === p.id && (g.colecao_id !== p.colecao_id || g.pasta !== p.nome))
        .map((g) => Object.assign({}, g, { colecao_id: p.colecao_id, colecao: c ? c.nome : g.colecao, pasta: p.nome, registrado_em: new Date().toISOString() }));
      substituirVarios('Grifos', mudar);
      if (secao === 'pasta' || secao === 'colecao') colecaoAtual = p.colecao_id;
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
          if (!confirm('Apagar ' + def.item + ' "' + def.nome(item) + '"?' + (n ? ' ' + n + ' grifo(s) usam esta ' + def.item + ' e continuam com o nome gravado.' : '') + (def.avisoApagar ? def.avisoApagar(item) : ''))) return;
          if (def.aoApagar) emLoteDe(() => def.aoApagar(item));
          remover(def.tabela, item.id); fecharFolha();
          if (secao === 'pasta' && def === CAD_PASTA) irPara('colecao'); else if ((secao === 'colecao' || secao === 'pasta') && def.tabela === 'Colecoes') irPara('grifos');
          salvou(primeiraMaiuscula(def.item) + ' apagada');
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
        if (def.depoisDeSalvar) def.depoisDeSalvar(novo);
        fecharFolha();
        if (secao === 'colecao' || secao === 'pasta') irPara(secao); // atualiza título e ícone
        salvou(editar ? 'Alteração salva' : primeiraMaiuscula(def.item) + ' cadastrada');
      };
      c.appendChild(f);
    });
  }
  ['fontes', 'colecoes'].forEach((k) => { $('rp-' + k + '-novo').onclick = () => abrirCadastro(CADASTROS[k]); });

  function desenharCadastro() {
    const def = CADASTROS[secao];
    const itens = listaDe(def.tabela).slice().sort(def.ordem);
    $('rp-' + secao + '-rotulo').textContent = def.lista + (itens.length ? ' (' + itens.length + ')' : '');
    $('rp-' + secao + '-legenda').textContent = def.legenda;
    const ul = $('rp-' + secao + '-lista'); ul.innerHTML = '';
    if (!itens.length) ul.appendChild(el('li', 'vazio', 'Nada cadastrado ainda.'));
    let g0 = null;
    itens.forEach((i) => {
      if (def.grupo && def.grupo(i) !== g0) { g0 = def.grupo(i); ul.appendChild(el('li', 'titulo-grupo', g0)); }
      const li = el('li', 'item-clica');
      if (def.icone) { const ic = el('span', 'rp-ic-tipo'); ic.innerHTML = svgIcone(def.icone(i)); li.appendChild(ic); li.classList.add('rp-com-ic'); }
      const t = el('div', 'item-txt'); t.appendChild(el('span', 'ml', def.nome(i)));
      const d = def.detalhe(i); if (d) t.appendChild(el('small', '', d));
      const n = usoDe(def.uso, i.id);
      li.appendChild(t); li.appendChild(el('span', 'marca-escolha', (n ? n + (n === 1 ? ' grifo ' : ' grifos ') : '') + '›'));
      li.onclick = () => abrirCadastro(def, i);
      ul.appendChild(li);
    });
  }

  // ---------- Grifos (notas, citações, links e ideias) ----------
  // [valor, nome, plural, ícone, rótulo do texto, exemplo do texto]
  const TIPOS = [
    ['nota', 'Nota', 'Notas', 'nota', 'Texto', 'O que você quer guardar?'],
    ['citacao', 'Citação', 'Citações', 'citacao', 'Trecho grifado', 'Copie aqui o trecho que chamou sua atenção'],
    ['link', 'Link', 'Links', 'link', 'Por que guardar (opcional)', 'ex.: ler com calma no fim de semana'],
    ['ideia', 'Ideia', 'Ideias', 'ideia', 'Ideia', 'Escreva a ideia antes que ela fuja'],
  ];
  const tipoDe = (t) => TIPOS.find((x) => x[0] === t) || TIPOS[0];
  const ehFavorito = (g) => String(g.favorito) === '1';
  const fontePorId = (id) => estado.fontes.find((f) => f.id === id);
  const colecaoPorId = (id) => estado.colecoes.find((c) => c.id === id);
  const nomeFonteDe = (g) => { const f = fontePorId(g.fonte_id); return f ? nomeFonte(f) : g.fonte || ''; };
  const nomeColecaoDe = (g) => { const c = colecaoPorId(g.colecao_id); return c ? c.nome : g.colecao || ''; };
  const pastaPorId = (id) => (id ? estado.pastas.find((p) => p.id === id) : null);
  const nomePastaDe = (g) => { const p = pastaPorId(g.pasta_id); return p ? p.nome : g.pasta_id ? g.pasta || '' : ''; };
  // "Estudos › Capítulo 1"
  const ondeEsta = (g) => [nomeColecaoDe(g), nomePastaDe(g)].filter(Boolean).join(' › ');
  const pastasDe = (colecaoId) => estado.pastas.filter((p) => p.colecao_id === colecaoId).sort((a, b) => ordenarNome(a, b, (p) => p.nome));
  const tagsDe = (g) => String(g.tags || '').split(',').map((t) => t.trim()).filter(Boolean);
  // "#Leitura, foco;  hábitos" -> "leitura, foco, hábitos"
  function arrumarTags(txt) {
    const vistas = {}; const r = [];
    String(txt || '').split(/[,;#\n]+/).forEach((t) => {
      const x = t.trim().replace(/\s+/g, ' ').toLowerCase().slice(0, 30);
      if (x && !vistas[x]) { vistas[x] = 1; r.push(x); }
    });
    return r.join(', ');
  }
  // campo de tags em "chips": o espaço (ou vírgula, ou Enter) fecha a tag.
  // Tags antigas com espaço no meio continuam valendo. Guarda como "foco, hábitos".
  function campoTags(form, valor) {
    const l = el('div', 'rp-campo-tags'); l.appendChild(el('span', '', 'Tags (opcional)')); // div, não label: o toque no rótulo não pode acionar o ×
    const caixa = el('div', 'rp-caixa-tags'); l.appendChild(caixa);
    const entrada = el('input'); caixa.appendChild(entrada);
    Object.assign(entrada, { type: 'text', maxLength: 30, autocomplete: 'off', spellcheck: false });
    entrada.setAttribute('autocapitalize', 'none'); entrada.setAttribute('autocorrect', 'off');
    entrada.setAttribute('enterkeyhint', 'done'); entrada.setAttribute('aria-label', 'Nova tag');
    form.appendChild(l);
    const sugest = el('div', 'rp-tags rp-sugestoes-tags'); form.appendChild(sugest);
    let lista = tagsDe({ tags: arrumarTags(valor) });
    const usadas = todasAsTags().map(([t]) => t);
    const limpa = (t) => String(t || '').replace(/[#,;\s]+/g, '').toLowerCase().slice(0, 30);
    function incluir(t) { t = limpa(t); if (t && lista.indexOf(t) < 0) lista.push(t); }
    function desenhar() {
      // tira só os chips: o campo de digitação fica no lugar (não perde o foco nem fecha o teclado)
      Array.from(caixa.querySelectorAll('.rp-chip-tag')).forEach((c) => c.remove());
      lista.forEach((t, i) => {
        const c = el('span', 'rp-chip-tag', '#' + t);
        const x = el('button', '', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Tirar a tag ' + t);
        x.onclick = (e) => { e.preventDefault(); lista.splice(i, 1); desenhar(); entrada.focus(); };
        c.appendChild(x); caixa.insertBefore(c, entrada);
      });
      entrada.placeholder = lista.length ? '' : 'ex.: foco hábitos';
      // sugestões: as mais usadas que ainda não estão; filtra pelo que está sendo digitado
      sugest.innerHTML = '';
      const dig = semAcento(limpa(entrada.value));
      usadas.filter((t) => lista.indexOf(t) < 0 && (!dig || semAcento(t).indexOf(dig) === 0)).slice(0, 12).forEach((t) => {
        const b = el('button', '', '#' + t); b.type = 'button';
        b.onclick = () => { incluir(t); entrada.value = ''; desenhar(); };
        sugest.appendChild(b);
      });
      sugest.classList.toggle('escondido', !sugest.children.length);
    }
    function fechar() { if (limpa(entrada.value)) { incluir(entrada.value); entrada.value = ''; desenhar(); } }
    entrada.addEventListener('input', () => {
      const v = entrada.value;
      if (/[\s,;#]/.test(v.slice(1))) {
        const partes = v.split(/[\s,;#]+/); const resto = /[\s,;#]$/.test(v) ? '' : partes.pop();
        partes.forEach(incluir); entrada.value = resto; desenhar();
      } else desenhar(); // só atualiza as sugestões
    });
    entrada.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); fechar(); }
      else if (e.key === 'Backspace' && !entrada.value && lista.length) { e.preventDefault(); lista.pop(); desenhar(); }
    });
    entrada.addEventListener('blur', () => setTimeout(fechar, 150));
    caixa.addEventListener('click', (e) => { if (e.target === caixa) entrada.focus(); });
    desenhar();
    return { valor: () => { fechar(); return lista.join(', '); } };
  }
  // aceita "site.com/x" e devolve "https://site.com/x"; só http e https
  function arrumarLink(txt) {
    let t = String(txt || '').trim();
    if (!t) return '';
    if (!/^[a-z][a-z0-9+.-]*:/i.test(t)) t = 'https://' + t;
    try { const u = new URL(t); return /^https?:$/.test(u.protocol) && u.hostname.indexOf('.') > 0 ? u.href : ''; } catch (e) { return ''; }
  }
  const dominio = (link) => { try { return new URL(link).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };
  function tituloDe(g) {
    if (g.titulo) return g.titulo;
    const t = plano(g.texto).split('\n')[0];
    if (t) return t.length > 90 ? t.slice(0, 88) + '…' : t;
    return g.link ? dominio(g.link) || g.link : 'Sem título';
  }
  // texto formatado (Markdown) -> texto simples, para títulos, prévias, busca e cópia
  const TR = window.GrifoTexto;
  const plano = (md) => (md ? TR.textoPlano(md) : '');
  const dataDe = (g) => String(g.criado_em || g.registrado_em || '');
  const ordemGrifo = (a, b) => (dataDe(a) < dataDe(b) ? 1 : dataDe(a) > dataDe(b) ? -1 : 0);
  const dataCurta = (isoTxt) => { const d = new Date(isoTxt); return isNaN(d) ? '' : d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }).replace(/ de /g, ' ').replace('.', ''); };
  const todasAsTags = () => {
    const n = {}; estado.grifos.forEach((g) => tagsDe(g).forEach((t) => { n[t] = (n[t] || 0) + 1; }));
    return Object.keys(n).sort((a, b) => n[b] - n[a] || a.localeCompare(b, 'pt-BR')).map((t) => [t, n[t]]);
  };

  // pre: { colecao_id, pasta_id } para um grifo novo já dentro de uma coleção/pasta
  function abrirGrifo(tipoInicial, item, pre) {
    const editar = !!item;
    item = item || Object.assign({}, pre || {});
    let tipo = item.tipo || tipoInicial || 'nota';
    abrirFolha(editar ? 'Editar grifo' : 'Novo grifo', (c) => {
      const f = el('form', 'formulario'); f.noValidate = true;
      const seg = segmentado(TIPOS.map((x) => [x[0], x[1]]), tipo, (v) => { tipo = v; ajustar(); });
      seg.classList.add('quatro'); f.appendChild(seg);
      const link = campo(f, 'Link', 'input', { type: 'url', inputmode: 'url', maxlength: 500, placeholder: 'https://…', autocomplete: 'off' }, item.link);
      const tit = campo(f, 'Título (opcional)', 'input', { maxlength: 120, autocomplete: 'off' }, item.titulo);
      const duas = el('div', 'duas'); f.appendChild(duas);
      const fonte = campo(duas, 'Fonte', 'select', {});
      const pagina = campo(duas, 'Página ou minuto', 'input', { maxlength: 20, placeholder: 'ex.: 42', autocomplete: 'off' }, item.pagina);
      const duasCol = el('div', 'duas'); f.appendChild(duasCol);
      const colecao = campo(duasCol, 'Coleção', 'select', {});
      const pasta = campo(duasCol, 'Pasta', 'select', {});
      const tags = campoTags(f, item.tags);
      const fav = el('label', 'linha-chave'); fav.appendChild(el('span', '', 'Favorito'));
      const chave = el('input', 'chave'); chave.type = 'checkbox'; chave.checked = ehFavorito(item); fav.appendChild(chave); f.appendChild(fav);
      const dica = el('div', 'muted pequeno dica-campo'); f.appendChild(dica);
      // o texto fica por último
      const rotTexto = el('div', 'rp-rotulo-campo', 'Texto'); f.appendChild(rotTexto);
      const editor = TR.montarEditor(item.texto || '', { rotulo: 'Texto', avisar });
      f.appendChild(editor.caixa);

      // fontes e coleções (mostra a apagada, se o grifo usava)
      function opcoes(sel, lista, nome, atualId, atualNome) {
        sel.innerHTML = '';
        sel.appendChild(Object.assign(el('option', '', '—'), { value: '' }));
        lista.forEach((x) => sel.appendChild(Object.assign(el('option', '', nome(x)), { value: x.id })));
        if (atualId && !lista.some((x) => x.id === atualId) && atualNome) sel.appendChild(Object.assign(el('option', '', atualNome + ' (apagada)'), { value: atualId }));
        sel.value = atualId || '';
      }
      opcoes(fonte, estado.fontes.slice().sort(CADASTROS.fontes.ordem), nomeFonte, item.fonte_id, item.fonte);
      opcoes(colecao, estado.colecoes.slice().sort(CADASTROS.colecoes.ordem), (x) => x.nome, item.colecao_id, item.colecao);
      // pastas da coleção escolhida
      function opcoesPasta() {
        const lista = pastasDe(colecao.value);
        const atual = pasta.value || (colecao.value === item.colecao_id ? item.pasta_id : '');
        opcoes(pasta, lista, (x) => x.nome, lista.some((x) => x.id === atual) ? atual : '', '');
        pasta.options[0].textContent = lista.length ? 'Sem pasta' : 'Sem pastas';
        pasta.disabled = !lista.length;
      }
      colecao.addEventListener('change', () => { pasta.value = ''; opcoesPasta(); });
      opcoesPasta();


      function ajustar() {
        const d = tipoDe(tipo);
        rotTexto.textContent = d[4]; editor.definirRotulo(d[4]);
        editor.definirDica(d[5]);
        link.closest('label').firstChild.textContent = tipo === 'link' ? 'Link' : 'Link (opcional)';
        link.closest('label').classList.toggle('escondido', tipo !== 'link' && !link.value);
        tit.placeholder = tipo === 'citacao' ? 'ex.: Sobre pequenos hábitos' : tipo === 'link' ? 'ex.: Artigo sobre memória' : '';
        pagina.closest('label').classList.toggle('escondido', tipo !== 'citacao' && !pagina.value);
        dica.textContent = !estado.fontes.length && (tipo === 'citacao' || tipo === 'link') ? 'Dica: cadastre livros, artigos e vídeos em Repositório › Fontes para escolher aqui.' : '';
      }
      ajustar();

      const botoes = el('div', 'form-botoes espaco-cima');
      if (editar) {
        const apagar = el('button', 'cinza perigo', 'Apagar'); apagar.type = 'button';
        apagar.onclick = () => {
          if (!confirm('Apagar o grifo "' + tituloDe(item) + '"?')) return;
          remover('Grifos', item.id); fecharFolha(); salvou('Grifo apagado');
        };
        botoes.appendChild(apagar);
      }
      const ok = el('button', 'primario', editar ? 'Salvar' : 'Grifar'); ok.type = 'submit'; botoes.appendChild(ok);
      f.appendChild(botoes);

      f.onsubmit = (e) => {
        e.preventDefault();
        const lk = arrumarLink(link.value);
        if (link.value.trim() && !lk) { avisar('Esse link não parece um endereço da internet'); link.focus(); return; }
        if (tipo === 'link' && !lk) { avisar('Cole o link'); link.focus(); return; }
        const txt = editor.ler().replace(/\s+$/, '');
        if (!plano(txt) && !tit.value.trim() && !lk) { avisar(tipo === 'citacao' ? 'Copie o trecho grifado' : 'Escreva alguma coisa'); editor.focar(); return; }
        if (txt.length > 10000) { avisar('Texto muito longo (máximo de 10 mil caracteres)'); editor.focar(); return; }
        const ft = fontePorId(fonte.value); const cl = colecaoPorId(colecao.value); const ps = pastaPorId(pasta.value);
        const agora = new Date().toISOString();
        const novo = {
          id: editar ? item.id : novoId(), tipo, titulo: tit.value.trim().replace(/\s+/g, ' '), texto: txt,
          fonte_id: fonte.value, fonte: ft ? nomeFonte(ft) : (fonte.value && fonte.value === item.fonte_id ? item.fonte : ''),
          pagina: tipo === 'citacao' || pagina.value.trim() ? pagina.value.trim() : '', link: lk,
          colecao_id: colecao.value, colecao: cl ? cl.nome : (colecao.value && colecao.value === item.colecao_id ? item.colecao : ''),
          tags: tags.valor(), favorito: chave.checked ? 1 : 0,
          criado_em: item.criado_em || agora, registrado_em: agora,
          pasta_id: ps && ps.colecao_id === colecao.value ? ps.id : '', pasta: ps && ps.colecao_id === colecao.value ? ps.nome : '',
        };
        if (editar) substituirVarios('Grifos', [novo]); else registrar('Grifos', novo);
        fecharFolha();
        salvou(editar ? 'Grifo salvo' : { nota: 'Nota salva', citacao: 'Citação grifada', link: 'Link guardado', ideia: 'Ideia anotada' }[tipo]);
      };
      c.appendChild(f);
      if (!editar) setTimeout(() => (tipo === 'link' ? link.focus() : editor.focar()), 80);
    });
  }
  $('rp-b-novo').onclick = () => abrirGrifo(['nota', 'citacao', 'link', 'ideia'].indexOf(filtroTipo) >= 0 ? filtroTipo : 'nota', null, filtroColecao && filtroColecao !== '-' ? { colecao_id: filtroColecao } : null);
  $('rp-c-novo').onclick = () => abrirGrifo('nota', null, { colecao_id: colecaoAtual });
  $('rp-p-novo').onclick = () => abrirGrifo('nota', null, { colecao_id: colecaoAtual, pasta_id: pastaAtual });
  $('rp-c-editar').onclick = () => { const c = colecaoPorId(colecaoAtual); if (c) abrirCadastro(CADASTROS.colecoes, c); };
  $('rp-p-editar').onclick = () => { const p = pastaPorId(pastaAtual); if (p) abrirCadastro(CAD_PASTA, p); };

  // texto pronto para colar em outro lugar
  function textoParaCopiar(g) {
    const linhas = [];
    if (g.titulo) linhas.push(g.titulo);
    if (g.texto) linhas.push(g.tipo === 'citacao' ? '"' + plano(g.texto) + '"' : plano(g.texto));
    const fonte = nomeFonteDe(g); const ft = fontePorId(g.fonte_id);
    if (fonte) linhas.push('— ' + [ft && ft.autor ? ft.autor : '', fonte, g.pagina ? 'p. ' + g.pagina : ''].filter(Boolean).join(', '));
    if (g.link) linhas.push(g.link);
    return linhas.join('\n\n');
  }
  async function copiar(txt) {
    try { await navigator.clipboard.writeText(txt); avisar('Copiado'); }
    catch (e) {
      const t = el('textarea'); t.value = txt; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select();
      try { document.execCommand('copy'); avisar('Copiado'); } catch (e2) { avisar('Não consegui copiar'); }
      t.remove();
    }
  }

  // leitura de um grifo (toque num item da lista)
  function abrirLeitura(g) {
    const d = tipoDe(g.tipo);
    abrirFolha('Grifo', (c) => {
      const box = el('div', 'rp-leitura');
      box.appendChild(el('div', 'rp-tipo-rot', d[1] + (ehFavorito(g) ? ' · ★ favorito' : '')));
      if (g.titulo) box.appendChild(el('h2', '', g.titulo));
      if (g.texto) {
        const corpo = el(g.tipo === 'citacao' ? 'blockquote' : 'div', 'rp-corpo corpo-rico');
        corpo.innerHTML = TR.paraHtml(g.texto); // paraHtml escapa tudo e só gera as tags do editor
        // tocar numa tarefa marca ou desmarca (e salva)
        corpo.addEventListener('click', (e) => {
          const li = e.target.closest('ul.tarefas > li'); if (!li) return;
          const novo = Object.assign({}, g, { texto: TR.alternarTarefa(g.texto, Number(li.dataset.n)), registrado_em: new Date().toISOString() });
          substituirVarios('Grifos', [novo]); g = novo;
          li.dataset.feito = li.dataset.feito === '1' ? '0' : '1';
          salvou(li.dataset.feito === '1' ? 'Tarefa feita' : 'Tarefa desmarcada');
        });
        box.appendChild(corpo);
      }
      const meta = el('div', 'rp-meta');
      const ft = fontePorId(g.fonte_id); const fonte = nomeFonteDe(g);
      if (fonte) meta.appendChild(el('span', '', 'Fonte: ' + [fonte, ft && ft.autor ? ft.autor : '', g.pagina ? 'p. ' + g.pagina : ''].filter(Boolean).join(' · ')));
      if (g.link) { const a = el('a', '', g.link); a.href = g.link; a.target = '_blank'; a.rel = 'noopener noreferrer'; meta.appendChild(a); }
      const col = ondeEsta(g); if (col) meta.appendChild(el('span', '', 'Coleção: ' + col));
      meta.appendChild(el('span', '', 'Grifado em ' + dataCurta(dataDe(g))));
      box.appendChild(meta);
      const tg = tagsDe(g);
      if (tg.length) {
        const t = el('div', 'rp-tags');
        tg.forEach((x) => { const b = el('button', '', '#' + x); b.type = 'button'; b.onclick = () => { limparFiltros(); filtroTag = x; irPara('grifos'); }; t.appendChild(b); });
        box.appendChild(t);
      }
      const botoes = el('div', 'form-botoes espaco-cima');
      const bf = el('button', 'cinza', ehFavorito(g) ? '★ Favorito' : '☆ Favoritar'); bf.type = 'button';
      bf.onclick = () => {
        const novo = Object.assign({}, g, { favorito: ehFavorito(g) ? 0 : 1, registrado_em: new Date().toISOString() });
        substituirVarios('Grifos', [novo]); fecharFolha(); salvou(ehFavorito(novo) ? 'Nos favoritos' : 'Fora dos favoritos');
      };
      const bc = el('button', 'cinza', 'Copiar'); bc.type = 'button'; bc.onclick = () => copiar(textoParaCopiar(g));
      const be = el('button', 'primario', 'Editar'); be.type = 'button'; be.onclick = () => { fecharFolha(); abrirGrifo(g.tipo, g); };
      [bf, bc, be].forEach((b) => botoes.appendChild(b));
      box.appendChild(botoes);
      c.appendChild(box);
    });
  }

  function itemGrifo(g) {
    const d = tipoDe(g.tipo);
    const li = el('li', 'item-clica rp-grifo');
    const ic = el('span', 'rp-ic-tipo'); ic.innerHTML = '<svg><use href="#i-rp-' + d[3] + '"/></svg>'; li.appendChild(ic);
    const t = el('div', 'item-txt');
    t.appendChild(destacar(el('span', 'ml' + (g.tipo === 'citacao' && !g.titulo ? ' citacao' : '')), tituloDe(g)));
    if (g.titulo && plano(g.texto)) t.appendChild(destacar(el('span', 'rp-resumo-txt'), trechoCom(plano(g.texto))));
    const det = [nomeFonteDe(g), g.tipo === 'link' && !nomeFonteDe(g) ? dominio(g.link) : '', ondeEsta(g), dataCurta(dataDe(g))].filter(Boolean).join(' · ');
    if (det) t.appendChild(el('small', '', det));
    const tg = tagsDe(g);
    if (tg.length) { const b = el('div', 'rp-tags'); tg.slice(0, 4).forEach((x) => b.appendChild(el('span', x === filtroTag || buscaAtual.tags.indexOf(x) >= 0 ? 'rp-tag-ativa' : '', '#' + x))); t.appendChild(b); }
    li.appendChild(t);
    if (ehFavorito(g)) li.appendChild(el('span', 'rp-estrela-mini', '★'));
    li.onclick = () => abrirLeitura(g);
    return li;
  }

  // ---------- Tela Repositório ----------
  // grifos por dia em que foram criados (editar não muda o dia); refaz só quando os dados mudam
  const diaDoGrifo = (g) => { const d = new Date(dataDe(g)); return isNaN(d) ? '' : iso(d); };
  const grifosDoDia = (dia) => estado.grifos.filter((g) => diaDoGrifo(g) === dia).length;
  // a meta de grifos que vale no dia: { m, e }. Se houver mais de uma, a diária
  const metaDeGrifos = (dia) => metasDoDia(dia, 'grifo').filter((x) => x.m.fonte === FONTE_GRIFOS).sort((a, b) => (a.m.periodo === 'dia' ? 0 : 1) - (b.m.periodo === 'dia' ? 0 : 1))[0];
  const qtdGrifos = (n) => plural(n, 'grifo', 'grifos');

  let relembrarPasso = 0;
  function desenharRelembrar() {
    // um grifo com texto, sorteado por dia (o mesmo o dia todo; "Outro" passa para o próximo)
    const comTexto = estado.grifos.filter((g) => plano(g.texto)).sort((a, b) => (a.id < b.id ? -1 : 1));
    const mostrar = comTexto.length >= 3; const rb = $('rp-relembrar');
    $('rp-rot-relembrar').classList.toggle('escondido', !mostrar); rb.classList.toggle('escondido', !mostrar);
    if (!mostrar) return;
    let h = 0; const sem = hoje(); for (let i = 0; i < sem.length; i++) h = (h * 31 + sem.charCodeAt(i)) >>> 0;
    const g = comTexto[(h + relembrarPasso) % comTexto.length];
    rb.innerHTML = '';
    const topo = el('div', 'rp-relembrar-topo'); topo.appendChild(el('b', '', g.titulo || tipoDe(g.tipo)[1]));
    const outro = el('button', 'link', 'Outro'); outro.type = 'button';
    outro.onclick = (e) => { e.stopPropagation(); relembrarPasso++; desenharRelembrar(); };
    topo.appendChild(outro); rb.appendChild(topo);
    const corpo = el('div', 'rp-corpo corpo-rico' + (g.tipo === 'citacao' ? ' citacao' : '')); corpo.innerHTML = TR.paraHtml(g.texto); rb.appendChild(corpo);
    rb.appendChild(el('small', '', [nomeFonteDe(g), dataCurta(dataDe(g))].filter(Boolean).join(' · ')));
    rb.onclick = () => abrirLeitura(g);
  }
  function desenharRepositorio() {
    const h = hoje(); const n = grifosDoDia(h); const x = metaDeGrifos(h); const alvo = x ? x.e.alvo : 0;
    buscaAtual = { termos: [], tags: [] };
    const topo = $('rp-anel'); topo.innerHTML = '';
    topo.appendChild(anel([{ valor: alvo ? n : 0 }], alvo || 1, 'grande', [String(n), alvo ? 'de ' + qtdGrifos(alvo) + ' hoje' : n === 1 ? 'grifo hoje' : 'grifos hoje']));
    const sem = $('rp-semana'); sem.innerHTML = '';
    for (let i = 6; i >= 0; i--) {
      const d = somaDias(h, -i), q = grifosDoDia(d), md = metaDeGrifos(d); const a = md ? md.e.alvo : 0;
      const col = colunaDia('div', d, q, a, qtdGrifos(q) + (a ? ' de ' + a : ', sem meta')); col.setAttribute('role', 'img'); sem.appendChild(col);
    }
    const meta = $('rp-meta'); meta.innerHTML = '';
    const atual = metasAtuais().find((m) => m.fonte === FONTE_GRIFOS);
    if (x) {
      meta.appendChild(el('span', '', x.e.periodo ? (x.e.periodo.cumprido ? 'Meta ' + periodoDe(x.m).deste + ' cumprida' : periodoDe(x.m).botao + ': ' + deQuanto(x.m, x.e.periodo.feito, x.e.periodo.alvo))
        : x.e.pronta ? 'Meta do dia cumprida' : (x.e.alvo - x.e.feito === 1 ? 'Falta ' : 'Faltam ') + qtdGrifos(x.e.alvo - x.e.feito) + ' para a meta'));
    }
    const b = el('button', atual ? 'link' : 'primario largo', atual ? 'Mudar a meta' : 'Definir minha meta'); b.type = 'button';
    b.onclick = () => (atual ? abrirMeta(atual) : abrirMeta(null, FONTE_GRIFOS)); meta.appendChild(b);

    const nums = $('rp-nums'); nums.innerHTML = '';
    const semana = Date.now() - 7 * 86400000;
    [['Grifos', estado.grifos.length], ['Na semana', estado.grifos.filter((g) => Date.parse(dataDe(g)) >= semana).length], ['Favoritos', estado.grifos.filter(ehFavorito).length]]
      .forEach(([rot, q]) => { const d = el('div'); d.appendChild(el('b', '', textoNumero(q))); d.appendChild(el('small', 'muted', rot)); nums.appendChild(d); });

    desenharRelembrar();
    const ult = estado.grifos.slice().sort(ordemGrifo).slice(0, 5);
    $('rp-vazio').classList.toggle('escondido', !!ult.length);
    $('rp-com-grifos').classList.toggle('escondido', !ult.length);
    const ul = $('rp-ultimos'); ul.innerHTML = ''; ult.forEach((g) => ul.appendChild(itemGrifo(g)));
    $('rp-qtd-colecoes').textContent = estado.colecoes.length || ''; $('rp-qtd-fontes').textContent = estado.fontes.length || '';
  }
  $('rp-ir-busca').onclick = () => { limparFiltros(); irPara('grifos'); $('rp-b-busca').focus(); }; // foco no mesmo toque: é o que abre o teclado no iPhone
  $('rp-ver-todos').onclick = () => { limparFiltros(); irPara('grifos'); };
  $('rp-trazer').onclick = $('rp-trazer-vazio').onclick = () => abrirTrazer();

  // ---------- Tela Todos os grifos: busca e filtros ----------
  let busca = '';
  let filtroTipo = '';      // '' | nota | citacao | link | ideia | fav
  let filtroColecao = '';   // '' | id | '-' (sem coleção)
  let filtroTag = '';
  function limparFiltros() { busca = ''; filtroTipo = ''; filtroColecao = ''; filtroTag = ''; $('rp-b-busca').value = ''; }
  let buscaTimer;
  $('rp-b-busca').addEventListener('input', () => { clearTimeout(buscaTimer); buscaTimer = setTimeout(() => { busca = $('rp-b-busca').value; desenhar(); }, 120); });
  $('rp-b-colecao').onchange = () => { filtroColecao = $('rp-b-colecao').value; desenhar(); };
  $('rp-b-tag').onchange = () => { filtroTag = $('rp-b-tag').value; desenhar(); };

  // lê a busca: palavras soltas, "frases entre aspas" e #tags. Tudo sem acento e em minúsculas.
  let buscaAtual = { termos: [], tags: [] };
  function lerBusca(txt) {
    const r = { termos: [], tags: [] };
    String(txt || '').replace(/"([^"]*)"?|(\S+)/g, (m, frase, palavra) => {
      if (frase !== undefined) { const f = semAcento(frase).trim().replace(/\s+/g, ' '); if (f) r.termos.push(f); }
      else if (palavra.charAt(0) === '#' && palavra.length > 1) r.tags.push(palavra.slice(1).toLowerCase());
      else r.termos.push(semAcento(palavra));
      return m;
    });
    return r;
  }
  // pinta (marca-texto) as palavras buscadas dentro de um texto simples
  function destacar(caixa, txt) {
    txt = String(txt || '');
    const termos = buscaAtual.termos;
    const chars = Array.from(txt);
    const norm = chars.map((c) => semAcento(c));
    if (!termos.length || norm.some((c) => c.length !== 1)) { caixa.textContent = txt; return caixa; }
    const n = norm.join('');
    const marcado = new Array(chars.length).fill(false);
    termos.forEach((t) => { let i = n.indexOf(t); while (t && i >= 0) { for (let k = i; k < i + t.length; k++) marcado[k] = true; i = n.indexOf(t, i + t.length); } });
    let i = 0;
    while (i < chars.length) {
      let j = i; while (j < chars.length && marcado[j] === marcado[i]) j++;
      const pedaco = chars.slice(i, j).join('');
      caixa.appendChild(marcado[i] ? el('mark', '', pedaco) : document.createTextNode(pedaco));
      i = j;
    }
    return caixa;
  }
  // prévia do texto: se a palavra buscada está mais para o fim, começa um pouco antes dela
  function trechoCom(txt) {
    const termos = buscaAtual.termos;
    if (!termos.length) return txt;
    const n = semAcento(txt);
    const pos = Math.min.apply(null, termos.map((t) => { const i = n.indexOf(t); return i < 0 ? Infinity : i; }));
    if (!isFinite(pos) || pos < 80 || n.length !== txt.length) return txt;
    const ini = txt.lastIndexOf(' ', pos - 30);
    return '…' + txt.slice(ini > 0 ? ini + 1 : pos - 30);
  }
  $('rp-b-limpar').onclick = () => { limparFiltros(); desenhar(); };

  // cada palavra da busca precisa aparecer em algum lugar do grifo (sem diferenciar acentos e maiúsculas)
  function textoDeBusca(g) {
    const ft = fontePorId(g.fonte_id);
    return semAcento([g.titulo, plano(g.texto), nomeFonteDe(g), ft ? ft.autor : '', g.link, nomeColecaoDe(g), nomePastaDe(g), g.tags, tipoDe(g.tipo)[1]].join(' '));
  }
  function filtrados() {
    buscaAtual = lerBusca(busca);
    const termos = buscaAtual.termos;
    return estado.grifos.filter((g) => {
      // #tag na busca: a tag do grifo precisa começar com o que foi digitado
      if (buscaAtual.tags.length && !buscaAtual.tags.every((x) => tagsDe(g).some((t) => t.indexOf(x) === 0 || semAcento(t).indexOf(semAcento(x)) === 0))) return false;
      if (filtroTipo === 'fav' ? !ehFavorito(g) : filtroTipo && g.tipo !== filtroTipo) return false;
      if (filtroColecao === '-' ? g.colecao_id && colecaoPorId(g.colecao_id) : filtroColecao && g.colecao_id !== filtroColecao) return false;
      if (filtroTag && tagsDe(g).indexOf(filtroTag) < 0) return false;
      if (termos.length) { const t = textoDeBusca(g); if (!termos.every((x) => t.indexOf(x) >= 0)) return false; }
      return true;
    }).sort(ordemGrifo);
  }

  function desenharGrifos() {
    if ($('rp-b-busca').value !== busca) $('rp-b-busca').value = busca;
    // tipos
    const tb = $('rp-b-tipos'); tb.innerHTML = '';
    [['', 'Todos']].concat(TIPOS.map((x) => [x[0], x[2]]), [['fav', '★ Favoritos']]).forEach(([v, txt]) => {
      const b = el('button', '', txt); b.type = 'button'; b.setAttribute('aria-pressed', String(filtroTipo === v));
      b.onclick = () => { filtroTipo = v; desenhar(); };
      tb.appendChild(b);
    });
    // coleções
    const sel = $('rp-b-colecao'); sel.innerHTML = '';
    sel.appendChild(Object.assign(el('option', '', 'Todas as coleções'), { value: '' }));
    estado.colecoes.slice().sort(CADASTROS.colecoes.ordem).forEach((c) => sel.appendChild(Object.assign(el('option', '', c.nome), { value: c.id })));
    sel.appendChild(Object.assign(el('option', '', 'Sem coleção'), { value: '-' }));
    if (filtroColecao && filtroColecao !== '-' && !colecaoPorId(filtroColecao)) filtroColecao = '';
    sel.value = filtroColecao;
    // tags (as mais usadas primeiro)
    const tagsTodas = todasAsTags();
    if (filtroTag && !tagsTodas.some(([t]) => t === filtroTag)) filtroTag = '';
    const st = $('rp-b-tag'); st.innerHTML = '';
    st.appendChild(Object.assign(el('option', '', tagsTodas.length ? 'Todas as tags' : 'Sem tags'), { value: '' }));
    tagsTodas.forEach(([t, n]) => st.appendChild(Object.assign(el('option', '', '#' + t + ' (' + n + ')'), { value: t })));
    st.value = filtroTag; st.disabled = !tagsTodas.length;
    const algumFiltro = !!(busca.trim() || filtroTipo || filtroColecao || filtroTag);
    desenharGradeColecoes(!algumFiltro && estado.colecoes.length > 0);
    $('rp-b-limpar').classList.toggle('escondido', !algumFiltro);

    const lista = filtrados();
    const MAX = 200;
    $('rp-b-contagem').textContent = !estado.grifos.length ? '' : lista.length === 1 ? '1 grifo' : lista.length + ' grifos' +
      (filtroTag ? ' com #' + filtroTag : '') + (lista.length > MAX ? ' (mostrando os ' + MAX + ' mais recentes)' : '');
    const box = $('rp-b-lista'); box.innerHTML = '';
    if (!lista.length) {
      box.appendChild(el('section', 'card vazio-card', !estado.grifos.length ? 'Seu acervo está vazio. Toque em Novo grifo para começar.' : 'Nada encontrado com esses filtros.'));
    }
    let m0 = null, ul = null;
    lista.slice(0, MAX).forEach((g) => {
      const m = dataDe(g).slice(0, 7);
      if (m !== m0) {
        m0 = m;
        const r = el('div', 'rotulo'); r.appendChild(el('span', '', /^\d{4}-\d{2}$/.test(m) ? nomeMes(m) : 'Sem data'));
        box.appendChild(r);
        const s = el('section', 'card card-lista'); ul = el('ul'); s.appendChild(ul); box.appendChild(s);
      }
      ul.appendChild(itemGrifo(g));
    });
    // nuvem de tags
    const tags = tagsTodas;
    $('rp-b-rot-tags').classList.toggle('escondido', !tags.length); $('rp-b-tags').classList.toggle('escondido', !tags.length);
    const nb = $('rp-b-tags'); nb.innerHTML = '';
    tags.slice(0, 40).forEach(([t, n]) => {
      const b = el('button', '', '#' + t + ' ' + n); b.type = 'button'; b.setAttribute('aria-pressed', String(filtroTag === t));
      b.onclick = () => { filtroTag = filtroTag === t ? '' : t; desenhar(); $('conteudo').scrollTop = 0; window.scrollTo(0, 0); };
      nb.appendChild(b);
    });
  }

  // ---------- Coleções e pastas (dentro de Todos os grifos) ----------
  // cartão de coleção ou pasta: ícone, nome e quantos grifos tem
  function cartaoPasta(icone, nome, detalhe, aoTocar) {
    const b = el('button', 'rp-cartao-pasta'); b.type = 'button';
    const ic = el('span', 'cp-ic'); ic.innerHTML = svgIcone(icone); b.appendChild(ic);
    b.appendChild(el('span', 'cp-nome', nome));
    b.appendChild(el('small', '', detalhe));
    b.onclick = aoTocar;
    return b;
  }
  function desenharGradeColecoes(mostrar) {
    const grade = $('rp-b-colecoes');
    $('rp-b-rot-colecoes').classList.toggle('escondido', !mostrar); grade.classList.toggle('escondido', !mostrar);
    if (!mostrar) return;
    grade.innerHTML = '';
    estado.colecoes.slice().sort(CADASTROS.colecoes.ordem).forEach((c) => {
      const n = estado.grifos.filter((g) => g.colecao_id === c.id).length; const np = pastasDe(c.id).length;
      grade.appendChild(cartaoPasta(iconeColecao(c), c.nome, qtdGrifos(n) + (np ? ' · ' + np + (np === 1 ? ' pasta' : ' pastas') : ''), () => abrirColecao(c.id)));
    });
    const nova = el('button', 'rp-cartao-pasta novo'); nova.type = 'button';
    const ic = el('span', 'cp-ic'); ic.innerHTML = '<svg><use href="#i-mais"/></svg>'; nova.appendChild(ic); nova.appendChild(el('span', 'cp-nome', 'Nova coleção'));
    nova.onclick = () => abrirCadastro(CADASTROS.colecoes);
    grade.appendChild(nova);
  }
  function listaDeGrifos(box, lista, vazio) {
    box.innerHTML = '';
    if (!lista.length) { box.appendChild(el('p', 'muted pequeno nada-hoje', vazio)); return; }
    const s = el('section', 'card card-lista'); const ul = el('ul'); s.appendChild(ul); box.appendChild(s);
    lista.slice().sort(ordemGrifo).forEach((g) => ul.appendChild(itemGrifo(g)));
  }
  function desenharColecao() {
    const c = colecaoPorId(colecaoAtual); if (!c) { irPara('grifos'); return; }
    $('titulo-secao').textContent = c.nome;
    buscaAtual = { termos: [], tags: [] };
    const pastas = pastasDe(c.id);
    const grade = $('rp-c-pastas'); grade.innerHTML = '';
    pastas.forEach((p) => grade.appendChild(cartaoPasta(iconePasta(p), p.nome, qtdGrifos(estado.grifos.filter((g) => g.pasta_id === p.id).length), () => abrirPastaTela(p.id))));
    const nova = el('button', 'rp-cartao-pasta novo'); nova.type = 'button';
    const ic = el('span', 'cp-ic'); ic.innerHTML = '<svg><use href="#i-mais"/></svg>'; nova.appendChild(ic); nova.appendChild(el('span', 'cp-nome', 'Nova pasta'));
    nova.onclick = () => abrirCadastro(CAD_PASTA);
    grade.appendChild(nova);
    const ids = {}; pastas.forEach((p) => { ids[p.id] = 1; });
    const soltos = estado.grifos.filter((g) => g.colecao_id === c.id && !ids[g.pasta_id]);
    $('rp-c-rot-lista').textContent = pastas.length ? 'Fora das pastas' : 'Grifos';
    listaDeGrifos($('rp-c-lista'), soltos, pastas.length ? 'Todos os grifos desta coleção estão nas pastas.' : 'Nenhum grifo nesta coleção ainda.');
  }
  function desenharPasta() {
    const p = pastaPorId(pastaAtual); if (!p) { irPara(colecaoPorId(colecaoAtual) ? 'colecao' : 'grifos'); return; }
    $('titulo-secao').textContent = p.nome;
    buscaAtual = { termos: [], tags: [] };
    const c = colecaoPorId(p.colecao_id);
    $('rp-p-caminho').textContent = (c ? c.nome : '') + ' › ' + p.nome;
    listaDeGrifos($('rp-p-lista'), estado.grifos.filter((g) => g.pasta_id === p.id), 'Nenhum grifo nesta pasta ainda.');
  }

  // ---------- Trazer os grifos do app G_rifo ----------
  /* Copia o que está no app G_rifo, que continua como está. Só lê:
   *   - a planilha "Grifo - dados", no mesmo Google Drive (o acesso do Gênese serve, porque os apps usam o mesmo ID de cliente); ou
   *   - o backup .json de quem usa o app G_rifo sem conta.
   * Os ids são os mesmos, então trazer de novo não repete: entra o que é novo e, no que existe nos dois, fica a versão mais recente.
   * Preferência grifo_trazido = data do registro mais novo que já veio. O que é mais antigo que ela e não está aqui foi apagado
   * no Gênese (ou chegou atrasado à planilha): só volta se a pessoa pedir. */
  const PLANILHA_GRIFO = 'Grifo - dados';
  const ABAS_GRIFO = ['Colecoes', 'Pastas', 'Fontes', 'Grifos'];
  const NOMES_TRAZER = { Grifos: ['grifo', 'grifos'], Fontes: ['fonte', 'fontes'], Colecoes: ['coleção', 'coleções'], Pastas: ['pasta', 'pastas'] };
  const DATA_BASE = '2026-01-01T00:00:00.000Z'; // coleções prontas: antigas de propósito, para a versão da pessoa sempre valer mais

  // arruma o que veio de fora: id em texto, só as colunas conhecidas e links só http(s)
  function arrumarItem(t, x) {
    const o = {}; TABELAS[t].forEach((c) => { o[c] = x[c] === undefined || x[c] === null ? '' : typeof x[c] === 'object' ? '' : x[c]; });
    o.id = String(o.id); (TEXTOS[t] || []).concat('registrado_em').forEach((c) => { o[c] = String(o[c]); });
    if (t === 'Grifos') { o.favorito = String(o.favorito) === '1' ? 1 : 0; o.criado_em = String(o.criado_em || o.registrado_em); if (!TIPOS.some((d) => d[0] === o.tipo)) o.tipo = 'nota'; }
    if (o.link) o.link = arrumarLink(o.link);
    return o;
  }
  function arrumarListas(dados) {
    const listas = {};
    ABAS_GRIFO.forEach((t) => { const porId = {}; (Array.isArray(dados[t]) ? dados[t] : []).forEach((x) => { if (x && typeof x === 'object' && x.id) porId[x.id] = arrumarItem(t, x); }); listas[t] = Object.values(porId); });
    // a pessoa já usou o app: coleção pronta que não está lá foi apagada por ela
    listas.jaUsou = (Array.isArray(dados.Preferencias) ? dados.Preferencias : []).some((p) => p && p.chave === 'base_colecoes');
    return listas;
  }
  // lê a planilha do app G_rifo. Só usa GET: nada é gravado nela. null = não existe neste Drive
  async function lerPlanilhaDoGrifo() {
    const q = "name='" + PLANILHA_GRIFO + "' and mimeType='application/vnd.google-apps.spreadsheet' and trashed=false";
    const r = await google(DRIVE + '?q=' + encodeURIComponent(q) + '&fields=files(id)&orderBy=createdTime&pageSize=1'); // a mesma escolha do app G_rifo
    if (!r.files || !r.files.length) return null;
    const url = SHEETS + '/' + r.files[0].id;
    const abas = (await google(url + '?fields=sheets.properties(title)')).sheets.map((s) => s.properties.title);
    const ler = ABAS_GRIFO.concat('Preferencias').filter((t) => abas.includes(t)); // planilha antiga pode não ter Pastas
    const v = ler.length ? await google(url + '/values:batchGet?valueRenderOption=UNFORMATTED_VALUE&' + ler.map((t) => 'ranges=' + faixa(t, '!A2:' + letraColuna(TABELAS[t].length))).join('&')) : { valueRanges: [] };
    const dados = {}; ler.forEach((t, i) => { dados[t] = (v.valueRanges[i].values || []).filter((l) => l[0]).map((l) => deLinha(t, l)); });
    return arrumarListas(dados);
  }
  function lerArquivoDoGrifo(txt) {
    let o; try { o = JSON.parse(txt); } catch (e) { return null; }
    return o && o.app === 'Grifo' && o.dados && typeof o.dados === 'object' ? arrumarListas(o.dados) : null;
  }
  // o que muda aqui: { Aba: { novos, trocar, antes } }. antes = já tinha vindo e não está mais aqui
  function compararComGrifo(listas) {
    const corte = pref('grifo_trazido', ''); const r = {};
    ABAS_GRIFO.forEach((t) => {
      const aqui = {}; listaDe(t).forEach((x) => { aqui[x.id] = x; });
      const fora = listas[t].filter((x) => !aqui[x.id]);
      r[t] = {
        novos: fora.filter((x) => !corte || x.registrado_em > corte), antes: fora.filter((x) => corte && x.registrado_em <= corte),
        trocar: listas[t].filter((x) => aqui[x.id] && x.registrado_em > String(aqui[x.id].registrado_em || '') && TABELAS[t].some((c) => c !== 'registrado_em' && String(x[c]) !== String(aqui[x.id][c] === undefined ? '' : aqui[x.id][c]))),
      };
    });
    return r;
  }
  const somaDe = (r, k) => ABAS_GRIFO.reduce((n, t) => n + r[t][k].length, 0);
  const contarAbas = (r, k) => ['Grifos', 'Fontes', 'Colecoes', 'Pastas'].filter((t) => r[t][k].length).map((t) => plural(r[t][k].length, NOMES_TRAZER[t][0], NOMES_TRAZER[t][1])).join(', ');
  // devolve false se não coube no aparelho (sem conta, nada é mudado)
  function gravarDoGrifo(listas, comAntes) {
    const r = compararComGrifo(listas); const copia = ehLocal() ? JSON.stringify(estado) : '';
    const maior = ABAS_GRIFO.reduce((m, t) => listas[t].reduce((a, x) => (x.registrado_em > a ? x.registrado_em : a), m), pref('grifo_trazido', ''));
    emLoteDe(() => {
      ABAS_GRIFO.forEach((t) => { substituirVarios(t, r[t].trocar); r[t].novos.concat(comAntes ? r[t].antes : []).forEach((x) => registrar(t, x)); });
      if (listas.jaUsou) {
        estado.colecoes.filter((c) => c.registrado_em === DATA_BASE && !listas.Colecoes.some((x) => x.id === c.id) && !usoDe('colecao_id', c.id) && !pastasDe(c.id).length)
          .forEach((c) => remover('Colecoes', c.id));
      }
      definirPref('base_colecoes', '1'); if (maior) definirPref('grifo_trazido', maior);
    });
    if (naoCoube && copia) { estado = JSON.parse(copia); salvarEstado(); return false; }
    return true;
  }

  function abrirTrazer() {
    abrirFolha('Trazer do app G_rifo', (c) => {
      c.appendChild(el('p', 'muted', 'Copia para cá os grifos, as fontes, as coleções e as pastas que estão no app G_rifo. Nada muda lá: o app e os dados dele continuam como estão.'));
      const box = el('div'); box.setAttribute('role', 'status'); c.appendChild(box);
      const aberta = () => c.contains(box);
      const dizer = (txt, erro) => { box.innerHTML = ''; box.appendChild(el('p', 'msg' + (erro ? ' erro' : ''), txt)); };

      function mostrarAchados(listas) {
        box.innerHTML = ''; ba.className = 'link espaco-cima'; ba.textContent = ehGoogle() ? ba.textContent : 'Escolher outro arquivo';
        const r = compararComGrifo(listas); const novos = somaDe(r, 'novos'), trocar = somaDe(r, 'trocar'), antes = somaDe(r, 'antes');
        const achados = el('div', 'acesso-atual'); achados.appendChild(el('small', 'muted', 'No app G_rifo')); box.appendChild(achados);
        achados.appendChild(el('b', '', ['Grifos', 'Fontes', 'Colecoes', 'Pastas'].filter((t) => listas[t].length).map((t) => plural(listas[t].length, NOMES_TRAZER[t][0], NOMES_TRAZER[t][1])).join(', ') || 'Nada registrado'));
        if (novos) box.appendChild(el('p', '', 'Entram aqui: ' + contarAbas(r, 'novos') + '.'));
        if (trocar) box.appendChild(el('p', '', 'Estão mais atualizados lá e trocam os daqui: ' + contarAbas(r, 'trocar') + '.'));
        if (!novos && !trocar) box.appendChild(el('p', '', antes ? 'Nada novo para trazer.' : 'Já está tudo aqui.'));
        let volta = null;
        if (antes) {
          const l = el('label', 'linha-chave'); l.appendChild(el('span', '', 'Trazer também o que já tinha vindo e não está mais aqui: ' + contarAbas(r, 'antes')));
          volta = el('input', 'chave'); volta.type = 'checkbox'; l.appendChild(volta); const f = el('div', 'formulario'); f.appendChild(l); box.appendChild(f);
        }
        const b = el('button', 'primario largo espaco-cima', 'Trazer para o Gênese'); b.type = 'button'; box.appendChild(b);
        const ligar = () => { b.disabled = !(novos || trocar || (volta && volta.checked)); }; ligar(); if (volta) volta.onchange = ligar;
        b.onclick = () => {
          const total = novos + trocar + (volta && volta.checked ? antes : 0);
          if (!gravarDoGrifo(listas, !!(volta && volta.checked))) { dizer('Não coube no espaço deste navegador. Nada foi trazido.', true); return; }
          fecharFolha(); irPara('repositorio'); salvou(plural(total, 'registro trazido', 'registros trazidos'));
        };
      }
      async function procurar() {
        dizer('Procurando a planilha "' + PLANILHA_GRIFO + '" no seu Google Drive…');
        try {
          // compara com o que está mesmo na planilha do Gênese: outro aparelho pode já ter trazido
          const emDia = await planilhaEmDia(); if (!aberta()) return;
          if (!emDia) { dizer('Não consegui conferir o seu Drive agora. Nada foi mudado. Feche esta janela, espere o app sincronizar e tente de novo.', true); return; }
          const listas = await lerPlanilhaDoGrifo(); if (!aberta()) return;
          if (!listas) { dizer('Não achei a planilha "' + PLANILHA_GRIFO + '" nesta conta Google. Confira se é a mesma conta do app G_rifo ou, se você usa ele sem conta, escolha o backup abaixo.', true); return; }
          mostrarAchados(listas);
        } catch (e) { console.error(e); if (aberta()) dizer('Não consegui ler a planilha do app G_rifo. Nada foi mudado. Tente de novo daqui a pouco.', true); }
      }
      if (ehGoogle()) { c.insertBefore(el('p', 'muted pequeno', 'Antes, abra o app G_rifo uma vez com internet, para a planilha dele ficar em dia.'), box); procurar(); }
      const arq = el('input'); arq.type = 'file'; arq.accept = '.json,application/json'; arq.hidden = true; c.appendChild(arq);
      const ba = el('button', ehGoogle() ? 'link espaco-cima' : 'primario largo espaco-cima', ehGoogle() ? 'Usar um backup do app G_rifo (.json)' : 'Escolher o backup do app G_rifo'); ba.type = 'button';
      ba.onclick = () => { arq.value = ''; arq.click(); }; c.appendChild(ba);
      if (!ehGoogle()) c.appendChild(el('p', 'muted pequeno', 'No app G_rifo, em Perfil, toque em "Fazer backup" e guarde o arquivo. Depois escolha ele aqui.'));
      arq.onchange = async () => {
        const f = arq.files[0]; if (!f) return;
        const listas = lerArquivoDoGrifo(await f.text());
        if (listas) mostrarAchados(listas); else dizer('Esse arquivo não é um backup do app G_rifo.', true);
      };
    });
  }

  // ---------- O Repositório no G_rifo ----------
  const TELAS = { repositorio: desenharRepositorio, grifos: desenharGrifos, fontes: desenharCadastro, colecoes: desenharCadastro, colecao: desenharColecao, pasta: desenharPasta };
  return {
    desenhar: (nome) => TELAS[nome](),
    telas: Object.keys(TELAS), // todas; no menu aparece só a primeira
    novo: () => abrirGrifo('nota'),
    dadosProntos: semearColecoes,
    resumo() {
      const x = metaDeGrifos(hoje()); const n = grifosDoDia(hoje());
      return x && x.e.alvo ? textoNumero(n) + ' de ' + qtdGrifos(x.e.alvo) : n ? qtdGrifos(n) + ' hoje' : estado.grifos.length ? qtdGrifos(estado.grifos.length) : '';
    },
    meta: {
      fonte: FONTE_GRIFOS, titulo: 'Relacionar grifos', tipo: 'quantidade', unidade: 'grifos', periodos: ['dia', 'semana', 'mes'],
      // conta no dia em que o grifo foi criado; editar depois não muda o dia nem o XP
      registros: () => estado.grifos.map((g) => ({ dia: diaDoGrifo(g), valor: 1, registrado_em: dataDe(g) })).filter((r) => r.dia),
      abrir(dia) { if (dia === hoje()) { abrirGrifo('nota'); return; } irPara('repositorio'); avisar('O grifo conta no dia em que é criado.'); },
      sugerir(box, nova, definir) {
        box.appendChild(el('p', 'muted pequeno dica-campo', 'Cada grifo novo no Repositório conta no dia em que é criado. Editar um grifo antigo não conta.'));
        if (nova) definir(2);
      },
    },
  };
})();
