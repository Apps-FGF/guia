/* Treino, no módulo G/inga: o treino do dia. Os cadastros (exercícios, treinos salvos e programas) estão em ginga-treino-cadastro.js.
 *
 *   Exercício -> faz parte de um treino salvo (MeusTreinos) -> que entra nos dias de um programa (Programas + ProgramasTreinos).
 *   Aplicar um programa a partir de um dia cria uma linha por treino em TreinosPlanejados: é ela que vira tarefa do dia.
 *   O que a pessoa fez fica em Treinos. Com plano_id, ele cumpre aquele planejado; apagar o treino devolve a tarefa.
 *   TreinosExercicios guarda as séries dos dois: pai_id = treino salvo ou treino feito. Cada linha é um bloco de séries iguais.
 * Três jeitos de registrar, no mesmo formulário: só o básico, com exercícios, ou validando o que já estava previsto.
 * Ordem do formulário: se usou relógio, os campos daquela escolha e, por último, os exercícios.
 * O que está sendo preenchido fica num rascunho, só neste aparelho, até salvar ou descartar (ver "Rascunhos").
 *
 * O app G/inga, que continua à parte, não é lido nem alterado. Os arquivos dividem as mesmas variáveis.
 */
'use strict';

const FONTE_TREINO = 'ginga.treino'; // gravada nas metas: não mudar
const TREINO_OMS = 150; // minutos por semana (regra e estudos em nucleo/fontes.js)
diaTela.treino = hoje();

const treinosDoDia = (dia) => estado.treinos.filter((t) => t.dia === dia).sort((a, b) => ((a.hora || '') + a.registrado_em < (b.hora || '') + b.registrado_em ? -1 : 1));
const minutosNoDia = (dia) => treinosDoDia(dia).reduce((s, t) => s + Number(t.minutos), 0);
const nomeDoTreino = (t) => t.nome || t.atividade;
const modeloPorId = (id) => (id ? estado.meusTreinos.find((m) => m.id === id) : null);
const exercicioPorId = (id) => (id ? estado.exercicios.find((e) => e.id === id) : null);
const nomeDoExercicio = (g) => (exercicioPorId(g.exercicio_id) || {}).nome || g.exercicio;

// ---------- Planejados: a tarefa que o programa cria ----------
const treinoDoPlano = (p) => estado.treinos.find((t) => t.plano_id === p.id);
const planejadosDoDia = (dia) => estado.planejados.filter((p) => p.dia === dia).sort((a, b) => (a.id < b.id ? -1 : 1));
const planosPendentes = (de, ate) => estado.planejados.filter((p) => p.dia >= de && (!ate || p.dia <= ate) && !treinoDoPlano(p));
const detalheDoPlano = (p) => [p.programa, contarExercicios(p.modelo_id)].filter(Boolean).join(' · ');
// para a tela Tarefas do G•uia (campo tarefas, em MODULOS)
const tarefasDeTreino = (dia) => planejadosDoDia(dia).map((p) => {
  const t = treinoDoPlano(p); const abrir = () => (t ? abrirTreino({ treino: t }) : abrirPlano(p));
  return { titulo: p.nome, detalhe: detalheDoPlano(p), feito: !!t, marcar: abrir, abrir };
});

// ---------- Exercícios de um treino: [{ exercicio_id, exercicio, grupo, linhas: [{ tipo, series, repeticoes, carga_kg }] }] ----------
function exerciciosDe(paiId) {
  const itens = [];
  estado.treinosEx.filter((x) => x.pai_id === paiId).sort((a, b) => a.ordem - b.ordem).forEach((x) => {
    const l = { tipo: x.tipo_serie, series: x.series, repeticoes: x.repeticoes, carga_kg: x.carga_kg }; const u = itens[itens.length - 1];
    if (u && u.item === x.item) u.linhas.push(l); else itens.push({ item: x.item, exercicio_id: x.exercicio_id, exercicio: x.exercicio, grupo: x.grupo, linhas: [l] });
  });
  return itens;
}
const removerExerciciosDe = (paiId) => estado.treinosEx.filter((x) => x.pai_id === paiId).forEach((x) => remover('TreinosExercicios', x.id));
function salvarExerciciosDe(paiId, itens) {
  removerExerciciosDe(paiId); const agora = new Date().toISOString(); let ordem = 0;
  itens.forEach((g, i) => g.linhas.forEach((l) => registrar('TreinosExercicios', {
    id: novoId(), pai_id: paiId, item: i + 1, ordem: ++ordem, exercicio_id: g.exercicio_id || '', exercicio: nomeDoExercicio(g), grupo: g.grupo || '',
    tipo_serie: l.tipo, series: l.series, repeticoes: l.repeticoes, carga_kg: l.carga_kg, registrado_em: agora,
  })));
}
const contarExercicios = (paiId) => { const n = paiId ? exerciciosDe(paiId).length : 0; return n ? plural(n, 'exercício', 'exercícios') : ''; };
const copiaLinhas = (linhas) => linhas.map((l) => Object.assign({}, l));
const linhaNova = (tipo, base) => Object.assign(tipo === 'aquecimento' ? { series: 1, repeticoes: 15, carga_kg: '' } : { series: 3, repeticoes: 10, carga_kg: '' }, base, { tipo });
// "aquecimento 1×15 (20 kg) + 3×10 (40 kg)"
const textoLinhas = (linhas) => linhas.map((l) => [l.tipo === 'aquecimento' ? 'aquecimento' : '',
  l.series && l.repeticoes ? l.series + '×' + l.repeticoes : l.series ? plural(l.series, 'série', 'séries') : l.repeticoes ? l.repeticoes + ' rep.' : '',
  l.carga_kg ? '(' + textoNumero(l.carga_kg) + ' kg)' : ''].filter(Boolean).join(' ')).filter(Boolean).join(' + ');
// as vezes em que a pessoa fez o exercício, da mais recente para a mais antiga: [{ dia, linhas }]
function vezesDoExercicio(id, menos) {
  const pais = {}; estado.treinosEx.forEach((x) => { if (x.exercicio_id === id) pais[x.pai_id] = 1; });
  return estado.treinos.filter((t) => pais[t.id] && t.id !== menos).sort((a, b) => (a.dia + a.registrado_em < b.dia + b.registrado_em ? 1 : -1))
    .map((t) => ({ dia: t.dia, linhas: exerciciosDe(t.id).find((g) => g.exercicio_id === id).linhas }));
}

/* Editor dos exercícios, usado no treino do dia e no treino salvo. Mexe direto em "itens" e chama mudou() a cada alteração.
 * Item com "previsto" (veio de um treino salvo) aparece fechado, para validar: ok = feito; aberto = mostrando os campos. */
function editorExercicios(box, itens, mudou, menos) {
  const igual = (g) => JSON.stringify(g.linhas) === JSON.stringify(g.previsto);
  const num = (onde, l, c, rotulo, max) => {
    const i = campo(onde, rotulo, 'input', { inputmode: c === 'carga_kg' ? 'decimal' : 'numeric', autocomplete: 'off', placeholder: '—' }, l[c] ? String(l[c]).replace('.', ',') : '');
    i.oninput = () => { const v = lerNumero(semMilhar(i.value)); l[c] = v ? Math.min(max, c === 'carga_kg' ? v : Math.round(v)) : ''; mudou(); };
  };
  const link = (txt, fn) => { const b = el('button', 'link', txt); b.type = 'button'; b.onclick = fn; return b; };
  function cartao(g, k) {
    const li = el('li', 'tr-ex' + (g.ok ? ' ok' : '')); const topo = el('div', 'tr-ex-topo'); const nome = nomeDoExercicio(g);
    const refazer = () => { mudou(); const novo = cartao(g, k); li.replaceWith(novo); atualizar(); return novo; };
    if (g.previsto) {
      const b = el('button', 'marcar'); b.type = 'button'; b.setAttribute('aria-pressed', String(!!g.ok)); b.setAttribute('aria-label', 'Fiz ' + nome);
      b.innerHTML = '<svg><use href="#i-ok"/></svg>'; b.onclick = () => { g.ok = !g.ok; g.aberto = false; refazer(); }; topo.appendChild(b);
    }
    else topo.appendChild(el('span', 'tr-ex-num', String(k + 1)));
    const t = el('div', 'item-txt'); t.appendChild(el('span', 'ml', nome));
    const sobre = detalheDoExercicio(exercicioPorId(g.exercicio_id) || g); if (sobre) t.appendChild(el('small', '', sobre));
    if (g.previsto) t.appendChild(el('small', '', 'Previsto: ' + (textoLinhas(g.previsto) || 'sem séries definidas')));
    if (g.previsto && g.ok && !g.aberto) t.appendChild(el('small', 'tr-feito', igual(g) ? 'Feito como previsto' : 'Feito: ' + (textoLinhas(g.linhas) || 'sem séries')));
    const u = g.exercicio_id && !g.ok && vezesDoExercicio(g.exercicio_id, menos)[0];
    if (u && textoLinhas(u.linhas)) t.appendChild(el('small', '', 'Última vez (' + diaCurto(u.dia) + '): ' + textoLinhas(u.linhas)));
    topo.appendChild(t);
    const ac = el('div', 'acoes');
    if (g.previsto) ac.appendChild(Object.assign(el('button', 'editar', g.aberto ? 'Pronto' : 'Mudar'), { type: 'button', onclick: () => { g.aberto = !g.aberto; if (g.aberto) g.ok = true; refazer(); } }));
    else {
      const sobe = el('button', '', '↑'); sobe.type = 'button'; sobe.disabled = !k; sobe.setAttribute('aria-label', 'Subir ' + nome); sobe.onclick = () => { itens.splice(k - 1, 0, itens.splice(k, 1)[0]); mudou(); desenharEditor(); }; ac.appendChild(sobe);
      const x = el('button', '', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Tirar ' + nome); x.onclick = () => { itens.splice(k, 1); mudou(); desenharEditor(); }; ac.appendChild(x);
    }
    topo.appendChild(ac); li.appendChild(topo);
    if (!g.previsto || g.aberto) {
      // cada bloco de séries na própria caixa: aquecimento ou trabalho
      g.linhas.forEach((l, j) => {
        const caixa = el('div', 'tr-bloco ' + l.tipo); const cab = el('div', 'tr-bloco-topo'); const tipos = el('div', 'tr-tipo'); cab.appendChild(tipos);
        [['aquecimento', 'Aquecimento'], ['trabalho', 'Trabalho']].forEach(([v, txt]) => {
          const b = el('button', '', txt); b.type = 'button'; b.setAttribute('aria-pressed', String(l.tipo === v)); b.onclick = () => { l.tipo = v; refazer(); }; tipos.appendChild(b);
        });
        if (g.linhas.length > 1) { const x = el('button', 'link', 'Tirar'); x.type = 'button'; x.setAttribute('aria-label', 'Tirar estas séries'); x.onclick = () => { g.linhas.splice(j, 1); refazer(); }; cab.appendChild(x); }
        const n = el('div', 'tr-nums'); num(n, l, 'series', 'Séries', 50); num(n, l, 'repeticoes', 'Repetições', 1000); num(n, l, 'carga_kg', 'Carga (kg)', 2000);
        caixa.appendChild(cab); caixa.appendChild(n); li.appendChild(caixa);
      });
      const mais = el('div', 'tr-mais');
      // o aquecimento novo entra depois dos outros aquecimentos, antes do trabalho
      mais.appendChild(link('+ Aquecimento', () => { let q = 0; while (q < g.linhas.length && g.linhas[q].tipo === 'aquecimento') q++; g.linhas.splice(q, 0, linhaNova('aquecimento')); refazer(); }));
      mais.appendChild(link('+ Trabalho', () => { g.linhas.push(linhaNova('trabalho', g.linhas.filter((l) => l.tipo === 'trabalho').pop())); refazer(); }));
      li.appendChild(mais);
    }
    return li;
  }
  box.innerHTML = '';
  const tudo = el('button', 'cinza largo', 'Fiz tudo como previsto'); tudo.type = 'button'; box.appendChild(tudo);
  tudo.onclick = () => { itens.forEach((g) => { if (g.previsto && !g.ok) g.ok = true; g.aberto = false; }); mudou(); desenharEditor(); };
  const ul = el('ul', 'tr-caixas'); box.appendChild(ul);
  const atualizar = () => tudo.classList.toggle('escondido', !itens.some((g) => g.previsto && !g.ok));
  function desenharEditor() { ul.innerHTML = ''; itens.forEach((g, k) => ul.appendChild(cartao(g, k))); ul.classList.toggle('escondido', !itens.length); chamada.textContent = itens.length ? 'Adicionar mais exercícios' : 'Adicionar exercício'; atualizar(); }

  // adicionar: busca no cadastro, com filtro de favoritos e de grupo. Se não achar, cria ali mesmo
  const det = el('details', 'tr-adicionar'); const chamada = el('summary'); det.appendChild(chamada); box.appendChild(det);
  const busca = el('input'); busca.placeholder = 'Buscar ou escrever um novo'; busca.maxLength = 80; busca.autocomplete = 'off'; busca.setAttribute('aria-label', 'Buscar exercício'); det.appendChild(busca);
  const chips = el('div', 'escolhas tr-filtros'); det.appendChild(chips); let filtro = '';
  const achados = el('ul'); det.appendChild(achados);
  const incluir = (e) => {
    const u = vezesDoExercicio(e.id, menos)[0];
    itens.push({ exercicio_id: e.id, exercicio: e.nome, grupo: e.grupo, linhas: u ? copiaLinhas(u.linhas) : [linhaNova('trabalho')] });
    busca.value = ''; filtro = ''; det.open = false; mudou(); desenharEditor();
  };
  // as mesmas opções do cadastro, todas opcionais, sem sair do treino
  function criarAqui(nome) {
    det.classList.add('criando'); achados.innerHTML = ''; chips.innerHTML = ''; const li = el('li', 'tr-criar formulario'); achados.appendChild(li); const c = camposDoExercicio(li, { nome });
    const ok = el('button', 'primario largo', 'Criar e adicionar'); ok.type = 'button'; li.appendChild(ok);
    ok.onclick = () => { const v = c.ler(); if (!v) return; const e = Object.assign({ id: novoId() }, v); registrar('Exercicios', e); incluir(e); };
    li.appendChild(link('Voltar à lista', procurar));
  }
  function procurar() {
    det.classList.remove('criando'); achados.innerHTML = ''; const q = semAcento(umaLinha(busca));
    filtro = filtrosDeExercicio(chips, filtro, (v) => { filtro = v; procurar(); });
    const l = exerciciosFiltrados(filtro).filter((e) => q.split(' ').every((x) => semAcento(e.nome + ' ' + detalheDoExercicio(e)).includes(x))).sort(porNome);
    const linha = (txt, det2, fn) => { const li = el('li', 'item-clica'); const t = el('div', 'item-txt'); t.appendChild(el('span', 'ml', txt)); if (det2) t.appendChild(el('small', '', det2)); li.appendChild(t); li.appendChild(el('span', 'marca-escolha', '+')); li.onclick = fn; achados.appendChild(li); };
    if (q && !estado.exercicios.some((e) => semAcento(e.nome) === q)) { const nome = umaLinha(busca); linha('Criar "' + nome + '"', 'entra no seu cadastro de exercícios', () => criarAqui(nome)); }
    l.slice(0, 30).forEach((e) => linha((ehFavorito(e) ? '★ ' : '') + e.nome, detalheDoExercicio(e), () => incluir(e)));
    if (!achados.children.length) achados.appendChild(el('li', 'vazio', estado.exercicios.length ? 'Nada encontrado.' : 'Nenhum exercício cadastrado. Escreva o nome para criar.'));
  }
  busca.oninput = procurar; det.ontoggle = () => { if (det.open) { procurar(); busca.focus(); } };
  det.onkeydown = (ev) => { if (ev.key === 'Enter' && ev.target.tagName === 'INPUT') ev.preventDefault(); }; // não envia o treino
  desenharEditor();
}

/* ---------- Rascunhos: o que está aberto e ainda não foi salvo ----------
 * rascunhoTreino = treino novo; rascunhoEdicao = mudança num treino já feito; rascunhoModelo = treino salvo (ginga-treino-cadastro.js).
 * Sair da tela, fechar a folha ou fechar o app não apaga: só salvar ou descartar. */
let rascunhoTimer = null;
function guardarRascunho(d, chave) { estado[chave] = d; clearTimeout(rascunhoTimer); rascunhoTimer = setTimeout(firmarRascunho, 400); }
function firmarRascunho() { if (!rascunhoTimer) return; clearTimeout(rascunhoTimer); rascunhoTimer = null; salvarEstado(); }
function descartarRascunho(chave) { firmarRascunho(); if (estado[chave]) { delete estado[chave]; salvarEstado(); } }
function aoSairDoRascunho() { firmarRascunho(); desenhar(); } // mostra o "Continuar" na tela
document.addEventListener('visibilitychange', () => { if (document.hidden) firmarRascunho(); });
window.addEventListener('pagehide', firmarRascunho);
// o botão que fica abaixo do formulário; aparece quando há algo para descartar
function botaoDescartar(chave, editando) {
  const b = el('button', 'link perigo centro-bloco' + (estado[chave] ? '' : ' escondido'), editando ? 'Descartar alterações' : 'Descartar este treino'); b.type = 'button';
  b.onclick = () => { if (!confirm(editando ? 'Descartar o que você mudou neste treino?' : 'Descartar o que você já preencheu neste treino?')) return; descartarRascunho(chave); fecharFolha(); desenhar(); };
  return b;
}
function continuarRascunho() {
  const d = estado.rascunhoTreino; const plano = d.plano_id && estado.planejados.find((p) => p.id === d.plano_id);
  // o planejado saiu do dia, ou já foi feito em outro aparelho: o que foi digitado continua, como treino avulso
  if (d.plano_id && (!plano || treinoDoPlano(plano))) d.plano_id = '';
  formularioTreino(d, { plano: d.plano_id ? plano : null });
}
// o treino com mudanças não salvas; se ele foi apagado em outro aparelho, não há o que continuar
function edicaoEmAndamento() {
  const r = estado.rascunhoEdicao; if (!r) return null;
  const t = estado.treinos.find((x) => x.id === r.treino_id); if (!t) descartarRascunho('rascunhoEdicao'); return t || null;
}

// ---------- Registrar ----------
const doModelo = (m) => ({
  nome: m.nome, atividade: m.atividade, minutos: m.minutos, modelo_id: m.id,
  itens: exerciciosDe(m.id).map((g) => ({ exercicio_id: g.exercicio_id, exercicio: g.exercicio, grupo: g.grupo, linhas: g.linhas, previsto: copiaLinhas(g.linhas) })),
});
/* o = { treino } para editar | { plano } para validar um planejado | { dia } para um novo */
function abrirTreino(o) {
  const planoId = o.plano ? o.plano.id : '', r = o.treino ? edicaoEmAndamento() && estado.rascunhoEdicao : estado.rascunhoTreino;
  if (r) {
    if (o.treino && r.treino_id === o.treino.id) { formularioTreino(r, o); return; }
    if (!o.treino && r.plano_id === planoId) { continuarRascunho(); return; }
    if (!confirm('O treino "' + (r.nome || r.atividade) + '" está aberto e ainda não foi salvo. Descartar e abrir este?')) return;
    descartarRascunho(o.treino ? 'rascunhoEdicao' : 'rascunhoTreino');
  }
  // kcal = relogio | estimar (sem relógio) | vazio, até a pessoa responder pela primeira vez
  const d = { dia: o.dia || hoje(), nome: '', atividade: 'Musculação', minutos: '', esforco: '', distancia_km: '', hora: '', local: '', fc_media: '', obs: '', kcal: pref('treino_kcal', ''), kcal_por: pref('treino_kcal_por', 'tempo+exercicios'), kcal_ativas: '', kcal_totais: '', modelo_id: '', plano_id: planoId, itens: [] };
  if (o.treino) {
    Object.keys(d).forEach((k) => { if (TABELAS.Treinos.includes(k)) d[k] = o.treino[k] === undefined ? '' : o.treino[k]; }); d.treino_id = o.treino.id;
    d.kcal = o.treino.kcal_estimada === 'sim' ? 'estimar' : 'relogio'; d.itens = exerciciosDe(o.treino.id);
  } else if (o.plano) {
    const m = modeloPorId(o.plano.modelo_id); Object.assign(d, m ? doModelo(m) : {}, { nome: o.plano.nome, dia: o.plano.dia > hoje() ? hoje() : o.plano.dia });
  }
  formularioTreino(d, o);
}
function formularioTreino(d, o) {
  const t = o.treino || null, p = o.plano || null, chave = t ? 'rascunhoEdicao' : 'rascunhoTreino'; let pronto = false;
  d.kcal_por = d.kcal_por || 'tempo+exercicios'; // treino ou rascunho de antes da 1.21.0
  abrirFolha(t ? 'Editar treino' : p ? p.nome : 'Registrar treino', (c) => {
    const f = el('form', 'formulario'); f.noValidate = true; c.appendChild(f); const descartar = botaoDescartar(chave, !!t);
    const marcarMudanca = () => { guardarRascunho(d, chave); descartar.classList.remove('escondido'); };
    const mudou = () => { if (!pronto) return; marcarMudanca(); recalcular(); };
    const ligar = (i, k, numero) => { i.addEventListener('input', () => { d[k] = numero ? lerNumero(semMilhar(i.value)) || '' : i.value; mudou(); }); return i; };
    const redesenhar = () => { const topo = c.scrollTop; marcarMudanca(); formularioTreino(d, o); c.scrollTop = topo; };
    const mostra = (v) => (v ? String(v).replace('.', ',') : '');
    const relogio = d.kcal === 'relogio';

    // 1. com ou sem relógio: é o que decide os campos
    f.appendChild(el('span', 'rot-campo', 'Você usou relógio neste treino?'));
    f.appendChild(segmentado([['relogio', 'Com relógio'], ['estimar', 'Sem relógio']], d.kcal, (v) => { if (v === d.kcal) return; d.kcal = v; redesenhar(); }));
    if (!d.kcal) { f.appendChild(el('p', 'muted pequeno dica-campo', 'Com relógio, você copia os números dele. Sem relógio, o app calcula as calorias.')); if (p) acoesDoPlano(c, p); return; }

    // 2. os campos da escolha
    if (!t && !p && estado.meusTreinos.length) {
      const s = campo(f, 'Usar um treino salvo (opcional)', 'select', { opcoes: [['', 'Não, vou preencher']].concat(estado.meusTreinos.slice().sort(porNome).map((m) => [m.id, m.nome])) }, d.modelo_id);
      s.onchange = () => {
        if (d.itens.length && !confirm('Trocar os exercícios que já estão neste treino?')) { s.value = d.modelo_id; return; }
        const m = modeloPorId(s.value); Object.assign(d, m ? doModelo(m) : { nome: '', modelo_id: '', itens: [] }); redesenhar();
      };
    }
    if (!p) {
      const a = campo(f, 'Tipo de treino', 'select', { opcoes: Object.keys(ATIVIDADES) }, d.atividade);
      a.onchange = () => { d.atividade = a.value; if (!atividadeDe(d.atividade).distancia) d.distancia_km = ''; redesenhar(); };
    }
    const duas = el('div', 'duas'); f.appendChild(duas);
    const min = ligar(campo(duas, 'Duração (min)', 'input', { inputmode: 'numeric', autocomplete: 'off' }, d.minutos), 'minutos', true);
    const dia = ligar(campo(duas, 'Dia', 'input', { type: 'date', max: hoje() }, d.dia), 'dia');
    const peloTempo = el('button', 'link dica-campo'); peloTempo.type = 'button'; peloTempo.onclick = () => { d.minutos = minutosPelasSeries(feitos()); min.value = d.minutos; mudou(); }; f.appendChild(peloTempo);

    let ativas = null, totais = null, fc = null, km = null;
    const nums = el('div', 'duas'); f.appendChild(nums); const numero = (rotulo, k, ex, modo) => ligar(campo(nums, rotulo, 'input', { inputmode: modo || 'numeric', autocomplete: 'off', placeholder: ex }, mostra(d[k])), k, true);
    if (relogio) { ativas = numero('Calorias ativas', 'kcal_ativas', 'opcional'); totais = numero('Calorias totais', 'kcal_totais', 'opcional'); }
    if (relogio || d.fc_media) fc = numero('Batimento médio', 'fc_media', 'opcional');
    if (atividadeDe(d.atividade).distancia) km = numero('Distância (km)', 'distancia_km', 'ex.: 5,2', 'decimal');
    if (!nums.children.length) nums.remove();

    const rotEsforco = el('span', 'rot-campo'); f.appendChild(rotEsforco); const esc = el('div', 'tr-esforco');
    const pintar = () => { rotEsforco.textContent = 'Esforço: ' + (d.esforco ? d.esforco + ', ' + nomeDoEsforco(d.esforco).toLowerCase() : 'de 1 a 10 (opcional)'); esc.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', String(i + 1 <= d.esforco))); };
    for (let i = 1; i <= 10; i++) { const b = el('button', '', String(i)); b.type = 'button'; b.setAttribute('aria-label', 'Esforço ' + i + ', ' + nomeDoEsforco(i).toLowerCase()); b.onclick = () => { d.esforco = d.esforco === i ? '' : i; pintar(); mudou(); }; esc.appendChild(b); }
    f.appendChild(esc); pintar();

    const dicaPor = el('p', 'muted pequeno dica-campo');
    if (!relogio) {
      f.appendChild(el('span', 'rot-campo', 'Calcular as calorias por'));
      const por = el('div', 'segmentado tr-por'); f.appendChild(por); f.appendChild(dicaPor); const usa = { tempo: porTempo(d.kcal_por), exercicios: porExercicios(d.kcal_por) };
      [['tempo', 'Tempo'], ['exercicios', 'Exercícios']].forEach(([v, txt]) => {
        const b = el('button'); b.type = 'button'; const ver = () => { b.textContent = (usa[v] ? '✓ ' : '') + txt; b.setAttribute('aria-pressed', String(usa[v])); }; ver();
        b.onclick = () => {
          if (usa[v] && !usa[v === 'tempo' ? 'exercicios' : 'tempo']) { avisar('Deixe pelo menos um marcado'); return; }
          usa[v] = !usa[v]; d.kcal_por = ['tempo', 'exercicios'].filter((x) => usa[x]).join('+'); ver(); mudou();
        };
        por.appendChild(b);
      });
    }

    const mais = el('details', 'registros'); mais.appendChild(el('summary', '', 'Hora, local e observação')); mais.open = !!(d.hora || d.local || d.obs);
    const dentro = el('div', 'formulario espaco-cima'); mais.appendChild(dentro); f.appendChild(mais); const d2 = el('div', 'duas'); dentro.appendChild(d2);
    ligar(campo(d2, 'Hora', 'input', { type: 'time' }, d.hora), 'hora');
    ligar(campo(d2, 'Local', 'input', { maxlength: 60, autocomplete: 'off', placeholder: 'ex.: academia' }, d.local), 'local');
    ligar(campo(dentro, 'Observação', 'input', { maxlength: 200, autocomplete: 'off' }, d.obs), 'obs');

    // 3. por último, os exercícios
    f.appendChild(el('span', 'rot-campo', d.itens.some((g) => g.previsto) ? 'Confira cada exercício' : 'Exercícios (opcional)'));
    const boxEx = el('div', 'tr-editor'); f.appendChild(boxEx);

    // guardar o que foi feito como treino salvo, ou atualizar o que já existe
    const modelo = modeloPorId(d.modelo_id); const rotGuardar = el('label', 'linha-chave'); const txtGuardar = el('span', '', modelo ? 'Usar estes valores em "' + modelo.nome + '" daqui para a frente' : 'Salvar este treino para repetir'); rotGuardar.appendChild(txtGuardar);
    const guardarModelo = el('input', 'chave'); guardarModelo.type = 'checkbox'; rotGuardar.appendChild(guardarModelo); f.appendChild(rotGuardar);
    const boxNome = el('div', 'formulario escondido'); const nomeModelo = campo(boxNome, 'Nome do treino', 'input', { maxlength: 60, autocomplete: 'off', placeholder: 'ex.: Superiores completo' }); f.appendChild(boxNome);
    guardarModelo.onchange = () => boxNome.classList.toggle('escondido', !guardarModelo.checked || !!modelo);
    const resumo = el('div', 'previa-meta'); resumo.setAttribute('role', 'status'); f.appendChild(resumo);

    const feitos = () => d.itens.filter((g) => !g.previsto || g.ok);
    const linhasIguais = (a, b) => JSON.stringify(a.map((g) => [g.exercicio_id, g.linhas])) === JSON.stringify(b.map((g) => [g.exercicio_id, g.linhas]));
    // só pelos exercícios, a duração pode ficar em branco: vale o tempo das séries
    const soExercicios = () => !relogio && !porTempo(d.kcal_por); const duracao = () => Math.round(Number(d.minutos)) || (soExercicios() ? minutosPelasSeries(feitos()) : 0);
    function recalcular() {
      const l = feitos(); const pelasSeries = !d.minutos && l.length ? minutosPelasSeries(l) : 0;
      min.placeholder = soExercicios() ? (pelasSeries ? pelasSeries + ', pelas séries' : 'opcional') : 'ex.: 60';
      peloTempo.classList.toggle('escondido', !pelasSeries || soExercicios()); peloTempo.textContent = 'Usar ' + pelasSeries + ' min, estimados pelas séries';
      dicaPor.textContent = soExercicios() ? 'Conta só o tempo das séries: 3 segundos por repetição e 90 de descanso.'
        : porExercicios(d.kcal_por) ? 'Conta a duração uma vez só: o tempo das séries pelos exercícios e o resto pelo tipo de treino.' : 'Conta a duração inteira pelo tipo de treino e pelo esforço.';
      resumo.innerHTML = '';
      if (!relogio) {
        const e = estimarCalorias(Object.assign({}, d, { itens: l, por: d.kcal_por }));
        if (e.falta) resumo.appendChild(el('div', '', { peso: 'Com o seu peso no Perfil, o app calcula as calorias.', minutos: 'Coloque a duração e o app calcula as calorias.', exercicios: 'Adicione os exercícios e o app calcula as calorias.' }[e.falta]));
        else {
          resumo.appendChild(el('b', '', 'Cerca de ' + textoNumero(e.ativas) + ' kcal ativas'));
          resumo.appendChild(el('div', 'muted pequeno', textoNumero(e.totais) + ' no total, contando o que você gastaria parado. ' + e.como + ' (' + textoNumero(e.met) + ' MET).' + (e.basal ? '' : ' Com sexo, nascimento e altura no Perfil, a conta fica mais precisa.')));
        }
      }
      // a água que os treinos do dia somam, já com este
      const mAgua = ehDia(d.dia) && metaDeAgua(d.dia); const outros = estado.treinos.filter((x) => !t || x.id !== t.id);
      const agua = mAgua && duracao() ? adicionalDeAgua(d.dia, mAgua.m, outros.concat({ dia: d.dia, atividade: d.atividade, minutos: duracao() })) : 0;
      if (agua) resumo.appendChild(el('div', '', 'Água: meta recomendada ' + (d.dia === hoje() ? 'de hoje' : 'do dia') + ' com mais ' + ml(agua) + (outros.some((x) => x.dia === d.dia) ? ', somando os treinos do dia' : '') + '.'));
      resumo.classList.toggle('escondido', !resumo.children.length);
      // só oferece guardar quando há o que guardar
      const mudouModelo = modelo && l.length && !linhasIguais(d.itens.map((g) => (g.previsto && !g.ok ? { exercicio_id: g.exercicio_id, linhas: g.previsto } : g)), exerciciosDe(modelo.id));
      const oferecer = !t && (modelo ? mudouModelo : l.length > 0); rotGuardar.classList.toggle('escondido', !oferecer);
      if (!oferecer) { guardarModelo.checked = false; boxNome.classList.add('escondido'); }
    }
    editorExercicios(boxEx, d.itens, mudou, t ? t.id : ''); recalcular(); pronto = true;

    botoesForm(f, !!t, () => {
      if (!confirm('Apagar o treino "' + nomeDoTreino(t) + '"?' + (t.plano_id && estado.planejados.some((x) => x.id === t.plano_id) ? ' Ele volta a aparecer como pendente no dia.' : ''))) return;
      emLoteDe(() => { removerExerciciosDe(t.id); remover('Treinos', t.id); }); descartarRascunho(chave); fecharFolha(); salvou('Treino apagado');
    });
    f.querySelector('.form-botoes .primario').textContent = 'Salvar treino'; f.appendChild(descartar);
    if (p) acoesDoPlano(c, p);

    f.onsubmit = (ev) => {
      ev.preventDefault(); const recusar = (i, txt) => { avisar(txt, 4000); mais.open = mais.open || mais.contains(i); i.focus(); };
      const minutos = duracao(); const faltam = d.itens.length - feitos().length;
      if (soExercicios() && !feitos().length) return recusar(boxEx.querySelector('summary'), 'Adicione um exercício ou calcule pelo tempo');
      if (!(minutos >= 1 && minutos <= 600)) return recusar(min, 'Coloque a duração, de 1 a 600 minutos');
      if (!ehDia(d.dia) || d.dia > hoje()) return recusar(dia, 'Escolha um dia até hoje');
      if (km && km.value.trim() && !(d.distancia_km > 0 && d.distancia_km <= 1000)) return recusar(km, 'Confira a distância em km');
      if (relogio) {
        const ruim = [[ativas, 'kcal_ativas'], [totais, 'kcal_totais']].find(([i, k]) => i.value.trim() && !(d[k] > 0 && d[k] <= 20000)); if (ruim) return recusar(ruim[0], 'Confira as calorias');
        if (d.kcal_ativas && d.kcal_totais && Number(d.kcal_ativas) > Number(d.kcal_totais)) return recusar(ativas, 'As calorias ativas não podem passar das totais');
      }
      if (fc && fc.value.trim() && !(d.fc_media >= 30 && d.fc_media <= 250)) return recusar(fc, 'Batimento médio: de 30 a 250');
      const nomeNovo = nomeModelo.value.trim().replace(/\s+/g, ' ');
      if (guardarModelo.checked && !modelo && !nomeNovo) return recusar(nomeModelo, 'Dê um nome ao treino salvo');
      if (guardarModelo.checked && !modelo && estado.meusTreinos.some((m) => semAcento(m.nome) === semAcento(nomeNovo))) return recusar(nomeModelo, 'Já existe um treino salvo com esse nome');
      if (faltam && !confirm((faltam === 1 ? '1 exercício ainda não foi marcado como feito.' : faltam + ' exercícios ainda não foram marcados como feitos.') + ' Salvar o treino sem ' + (faltam === 1 ? 'ele?' : 'eles?'))) return undefined;
      const e = relogio ? {} : estimarCalorias(Object.assign({}, d, { minutos, itens: feitos(), por: d.kcal_por })); const agora = new Date().toISOString();
      const novo = {
        // id do planejado: validar o mesmo treino em dois aparelhos não conta duas vezes
        id: t ? t.id : p ? 'treino@' + p.id : novoId(), dia: d.dia, nome: d.nome, atividade: d.atividade, minutos, esforco: d.esforco || '',
        kcal_ativas: (relogio ? Math.round(d.kcal_ativas) : e.ativas) || '', kcal_totais: (relogio ? Math.round(d.kcal_totais) : e.totais) || '', kcal_estimada: relogio ? 'nao' : 'sim',
        distancia_km: d.distancia_km || '', hora: d.hora, local: d.local.trim(), fc_media: d.fc_media ? Math.round(d.fc_media) : '', obs: d.obs.trim(), modelo_id: d.modelo_id, plano_id: d.plano_id, registrado_em: agora, kcal_por: relogio ? '' : d.kcal_por,
      };
      if (guardarModelo.checked && !modelo) { novo.nome = nomeNovo; novo.modelo_id = novoId(); }
      const plano = novo.plano_id && estado.planejados.find((x) => x.id === novo.plano_id);
      emLoteDe(() => {
        if (estado.treinos.some((x) => x.id === novo.id)) substituirVarios('Treinos', [novo]); else registrar('Treinos', novo);
        salvarExerciciosDe(novo.id, feitos());
        if (plano && plano.dia !== novo.dia) substituirVarios('TreinosPlanejados', [Object.assign({}, plano, { dia: novo.dia, registrado_em: agora })]); // feito em outro dia: a tarefa vai junto
        if (guardarModelo.checked && modelo) salvarExerciciosDe(modelo.id, d.itens.map((g) => (g.previsto && !g.ok ? Object.assign({}, g, { linhas: g.previsto }) : g))); // o que não foi feito hoje continua no treino
        else if (guardarModelo.checked) { registrar('MeusTreinos', { id: novo.modelo_id, nome: nomeNovo, atividade: novo.atividade, minutos, obs: '', registrado_em: agora }); salvarExerciciosDe(novo.modelo_id, feitos()); }
        if (!t && pref('treino_kcal', '') !== d.kcal) definirPref('treino_kcal', d.kcal);
        if (!t && !relogio && pref('treino_kcal_por', '') !== d.kcal_por) definirPref('treino_kcal_por', d.kcal_por);
      });
      descartarRascunho(chave); fecharFolha(); salvou('Treino salvo'); return undefined;
    };
  }, aoSairDoRascunho);
}

// ---------- Um treino planejado ----------
function acoesDoPlano(c, p) {
  const det = el('details', 'registros'); det.appendChild(el('summary', '', 'Não vou fazer neste dia')); c.appendChild(det);
  const box = el('div', 'formulario espaco-cima'); det.appendChild(box);
  const dia = campo(box, 'Passar para', 'input', { type: 'date', min: hoje() }, p.dia >= hoje() ? somaDias(p.dia, 1) : hoje());
  const ok = el('button', 'cinza largo', 'Mudar o dia'); ok.type = 'button'; box.appendChild(ok);
  const soltar = () => { if (estado.rascunhoTreino && estado.rascunhoTreino.plano_id === p.id) descartarRascunho('rascunhoTreino'); };
  ok.onclick = () => {
    if (!ehDia(dia.value) || dia.value < hoje()) { avisar('Escolha um dia de hoje em diante'); return; }
    substituirVarios('TreinosPlanejados', [Object.assign({}, p, { dia: dia.value, registrado_em: new Date().toISOString() })]); soltar(); fecharFolha(); salvou('Treino passou para ' + nomeDia(dia.value).toLowerCase());
  };
  const tirar = el('button', 'link perigo centro-bloco', 'Tirar do programa só desta vez'); tirar.type = 'button'; box.appendChild(tirar);
  tirar.onclick = () => { if (!confirm('Tirar "' + p.nome + '" deste dia? O programa e os outros dias não mudam.')) return; remover('TreinosPlanejados', p.id); soltar(); fecharFolha(); salvou('Treino tirado do dia'); };
}
// hoje e dias passados: valida. Dia que ainda não chegou: mostra o que está previsto e deixa adiantar
function abrirPlano(p) {
  if (p.dia <= hoje()) { abrirTreino({ plano: p }); return; }
  abrirFolha(p.nome + ' · ' + nomeDia(p.dia), (c) => {
    if (p.programa) c.appendChild(el('p', 'muted pequeno', 'Programa ' + p.programa));
    grupo(c, 'Previsto', exerciciosDe(p.modelo_id).map((g) => { const li = el('li'); const t = el('div', 'item-txt'); t.appendChild(el('span', 'ml', nomeDoExercicio(g))); t.appendChild(el('small', '', textoLinhas(g.linhas))); li.appendChild(t); return li; }));
    const b = el('button', 'primario largo espaco-cima', 'Fazer hoje'); b.type = 'button'; b.onclick = () => abrirTreino({ plano: p }); c.appendChild(b);
    acoesDoPlano(c, p);
  });
}

// ---------- Meta ----------
function sugerirPelaOms(box, nova, definir) {
  box.appendChild(el('p', 'muted pequeno dica-campo', 'A OMS indica pelo menos 150 minutos por semana de atividade moderada. Você pode usar outro valor.'));
  if (nova) definir(TREINO_OMS);
}
const metaPossivelDeTreino = () => ({
  fonte: FONTE_TREINO, titulo: 'Treinar', tipo: 'tempo', unidade: '', periodos: ['semana', 'dia', 'mes'],
  registros: () => estado.treinos.map((t) => ({ dia: t.dia, valor: t.minutos, registrado_em: t.registrado_em })),
  sugerir: sugerirPelaOms,
  // com treino planejado e ainda não feito no dia, a meta leva a ele
  abrir: (dia) => { const p = planejadosDoDia(dia).find((x) => !treinoDoPlano(x)); if (p) abrirPlano(p); else abrirTreino({ dia }); },
});
// a meta que vale no dia, a da semana primeiro: { m, alvo, feito } do período inteiro
function metaDeTreino(dia) {
  const m = estado.metas.filter((x) => x.fonte === FONTE_TREINO && metaAtiva(x, dia) && (periodoDe(x).longo || diaEscolhido(x, dia))).sort((a, b) => ['semana', 'mes', 'dia'].indexOf(a.periodo) - ['semana', 'mes', 'dia'].indexOf(b.periodo))[0];
  if (!m) return null;
  const per = periodoDe(m), de = per.de(dia); return { m, per, alvo: per.longo ? alvoDoPeriodo(m, de) : Number(m.alvo), feito: somaEntre(m, de, per.ate(dia)) };
}

// ---------- XP: treino planejado e feito. O avulso conta pela meta de tempo ----------
evolucao.modulo('ginga', {
  fatos: () => estado.treinos.filter((t) => t.plano_id).map((t) => ({ tipo: 'treino.planejado', ref: t.plano_id, dia: t.dia, marcado: t.registrado_em, motivo: nomeDoTreino(t), atrasada: iso(new Date(t.registrado_em)) > somaDias(t.dia, 1) })),
  existe: (tipo, ref) => estado.planejados.some((p) => p.id === ref), // apagou o treino, e a tarefa continua lá
});

// ---------- Tela Treino ----------
function linhaTreino(t) {
  const li = el('li', 'item-clica'); const x = el('div', 'item-txt'); x.appendChild(el('span', 'ml', nomeDoTreino(t)));
  x.appendChild(el('small', '', [t.nome && t.atividade !== t.nome ? t.atividade : '', textoTempo(Number(t.minutos)), t.kcal_ativas ? textoNumero(t.kcal_ativas) + ' kcal' : '', t.distancia_km ? textoNumero(t.distancia_km) + ' km' : '', t.esforco ? 'esforço ' + t.esforco : '', contarExercicios(t.id)].filter(Boolean).join(' · ')));
  li.appendChild(x); li.appendChild(el('span', 'marca-escolha', '›')); li.onclick = () => abrirTreino({ treino: t }); return li;
}
const diaDeTreino = (dia) => { const p = planejadosDoDia(dia), feitos = p.filter(treinoDoPlano).length; const avulsos = treinosDoDia(dia).filter((t) => !p.some((x) => x.id === t.plano_id)).length; return { feitos: feitos + avulsos, total: p.length + avulsos }; };
function desenharTreino() {
  const h = hoje(), dia = diaTela.treino; desenharSeletorDia('treino');
  const planos = planejadosDoDia(dia), treinos = treinosDoDia(dia), x = metaDeTreino(dia), n = diaDeTreino(dia), min = minutosNoDia(dia);
  const topo = $('tr-anel'); topo.innerHTML = '';
  topo.appendChild(x ? anel([{ valor: x.feito }], x.alvo, 'grande', [textoTempo(x.feito), 'de ' + textoTempo(x.alvo) + (x.per.longo ? (x.m.periodo === 'mes' ? ' no mês' : ' na semana') : '')])
    : n.total ? anel([{ valor: n.feitos }], n.total, 'grande', [n.feitos + ' de ' + n.total, n.total === 1 ? 'treino' : 'treinos']) : anel([{ valor: 0 }], 1, 'grande', ['—', 'sem treino']));

  const sem = $('tr-semana'); sem.innerHTML = '';
  for (let i = 6; i >= 0; i--) {
    const d = somaDias(h, -i), v = diaDeTreino(d); const col = colunaDia('button', d, v.feitos, v.total, v.total ? v.feitos + ' de ' + plural(v.total, 'treino', 'treinos') + ', ' + textoTempo(minutosNoDia(d)) : 'sem treino');
    col.type = 'button'; col.setAttribute('aria-pressed', String(d === dia)); col.onclick = () => { diaTela.treino = d; desenhar(); }; sem.appendChild(col);
  }
  const de = segundaDe(dia), daSemana = estado.treinos.filter((t) => t.dia >= de && t.dia <= somaDias(de, 6)); const soma = (k) => daSemana.reduce((s, t) => s + (Number(t[k]) || 0), 0);
  $('tr-resumo').textContent = daSemana.length ? 'Na semana: ' + [plural(daSemana.length, 'treino', 'treinos'), textoTempo(soma('minutos')), soma('kcal_ativas') ? textoNumero(soma('kcal_ativas')) + ' kcal' : ''].filter(Boolean).join(' · ') : '';

  const meta = $('tr-meta'); meta.innerHTML = ''; const e = x && metaNoDia(x.m, dia), agua = metaDeAgua(dia) ? adicionalDeAgua(dia, metaDeAgua(dia).m) : 0;
  if (x && x.per.longo && x.feito >= x.alvo) meta.appendChild(el('span', '', 'Meta ' + x.per.deste + ' cumprida'));
  else if (e && dia === h) meta.appendChild(el('span', '', e.pronta ? 'Parte de hoje feita' : 'Hoje: ' + deQuanto(x.m, e.feito, e.alvo)));
  if (agua) meta.appendChild(el('span', 'muted pequeno', '+' + ml(agua) + ' na meta de água ' + (dia === h ? 'de hoje' : 'deste dia')));
  if (dia === h) { const b = el('button', 'link', x ? 'Mudar a meta' : 'Definir minha meta'); b.type = 'button'; b.onclick = () => (x ? abrirMeta(x.m) : abrirMeta(null, FONTE_TREINO)); meta.appendChild(b); }

  const box = $('tr-lista'); box.innerHTML = ''; const r = estado.rascunhoTreino, ed = edicaoEmAndamento();
  const abertos = [r && { texto: 'Em andamento: ' + (r.nome || r.atividade), acao: ['Continuar', continuarRascunho] }, ed && { texto: 'Edição não salva: ' + nomeDoTreino(ed) + ', ' + diaCurto(ed.dia), acao: ['Continuar', () => abrirTreino({ treino: ed })] }].filter(Boolean);
  if (abertos.length) { const av = el('div'); desenharAvisos(av, abertos); box.appendChild(av); }
  grupo(box, 'Planejado', planos.filter((p) => !treinoDoPlano(p)).map((p) => itemLinha({
    titulo: p.nome, detalhe: [dia < h ? 'não cumprido' : '', detalheDoPlano(p)].filter(Boolean).join(' · '), feito: false, atrasado: dia < h, marcar: () => abrirPlano(p), abrir: () => abrirPlano(p),
  })));
  grupo(box, 'Feito', treinos.map(linhaTreino));
  if (dia > h) { if (!planos.length) box.appendChild(el('p', 'muted pequeno centro-txt', 'Nenhum treino planejado para este dia.')); }
  else { const b = el('button', (planos.some((p) => !treinoDoPlano(p)) || treinos.length ? 'cinza' : 'primario') + ' largo espaco-cima', planos.length || treinos.length ? 'Registrar outro treino' : 'Registrar treino'); b.type = 'button'; b.onclick = () => abrirTreino({ dia }); box.appendChild(b); }

  const atual = programaEmAndamento();
  $('tr-qtd-programas').textContent = atual ? atual.programa + ', até ' + diaCurto(atual.ate) : estado.programas.length || '';
  $('tr-qtd-modelos').textContent = estado.meusTreinos.length || ''; $('tr-qtd-exercicios').textContent = estado.exercicios.length || '';
  $('tr-exemplo').classList.toggle('escondido', !!(estado.exercicios.length || estado.meusTreinos.length || estado.programas.length));
}
