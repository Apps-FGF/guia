/* Ficha padrão do Treino, no módulo G/inga: uma planilha que vira exercícios e treinos salvos. O programa é montado depois, no app.
 *
 * 1. lerFicha(abas): acha a aba pelos títulos das colunas e devolve as linhas como texto.
 * 2. conferirFicha(linhas): { erros, exercicios, treinos }. Erro tem a linha e a coluna, e é corrigido na tela.
 * 3. A pessoa valida: cada exercício fica com um do cadastro ou entra como novo; cada treino, com o daqui, atualizado ou outro.
 * 4. gravarFicha(): só aqui algo é salvo. Depois abre o programa, com os treinos já nos dias (ginga-treino-cadastro.js).
 * O formato está em docs/treino.md, e o modelo em modelos/. Os arquivos dividem as mesmas variáveis.
 */
'use strict';

// campo: [título no modelo, outros títulos aceitos (sem acento)]. Semana e Dia eram das fichas da 1.24.0: só separam os treinos, sem virar programa.
// Grupo muscular, Nível, Pegada e Favorito também saíram do modelo, mas continuam sendo lidos se a ficha tiver
const COLUNAS_FICHA = {
  semana: ['Semana'], dia: ['Dia', 'dia da semana'], treino: ['Treino', 'nome do treino'], exercicio: ['Exercício', 'nome do exercicio'], series: ['Séries', 'serie'],
  repeticoes: ['Repetições ou tempo', 'repeticoes', 'reps', 'tempo'], carga: ['Carga (kg)', 'carga', 'peso'], descanso: ['Descanso'], aquecimento: ['Séries de aquecimento', 'aquecimento'],
  grupo: ['Grupo muscular', 'grupo'], equipamento: ['Equipamento'], variacao: ['Variação', 'variacao / posicao', 'posicao', 'variacao/posicao'], nivel: ['Nível'], pegada: ['Pegada'], obs: ['Observação', 'observacoes', 'obs'], favorito: ['Favorito'],
};
const DO_CADASTRO = ['grupo', 'equipamento', 'variacao', 'nivel', 'pegada'], QUE_SEPARAM = ['equipamento', 'variacao', 'pegada']; // estes fazem de dois nomes iguais dois exercícios
const LISTAS_FICHA = { grupo: GRUPOS_MUSCULARES, equipamento: EQUIPAMENTOS, nivel: NIVEIS_EXERCICIO, pegada: PEGADAS };
const chaveNome = (s) => semAcento(s).replace(/[^a-z0-9]+/g, ' ').trim();

// ---------- 1. Ler ----------
// a linha de títulos é a primeira que tem Treino e Exercício. Devolve { linhas: [{ n, campo: texto }] } ou { erro }
function lerFicha(abas) {
  const porTitulo = {}; Object.keys(COLUNAS_FICHA).forEach((c) => COLUNAS_FICHA[c].forEach((t) => { porTitulo[chaveNome(t)] = c; }));
  let achou = false;
  for (const a of abas.filter((x) => chaveNome(x.nome) !== 'exemplo')) {
    const i = a.linhas.slice(0, 30).findIndex((l) => { const t = l.map((x) => porTitulo[chaveNome(x)]); return t.includes('treino') && t.includes('exercicio'); }); if (i < 0) continue;
    achou = true; const colunas = a.linhas[i].map((x) => porTitulo[chaveNome(x)]); const linhas = [];
    a.linhas.slice(i + 1).forEach((l, k) => {
      const x = { n: i + k + 2 }; let tem = false;
      colunas.forEach((c, j) => { if (!c || x[c]) return; x[c] = typeof l[j] === 'number' ? String(l[j]).replace('.', ',') : String(l[j] === undefined ? '' : l[j]).trim().replace(/\s+/g, ' '); if (x[c]) tem = true; });
      Object.keys(COLUNAS_FICHA).forEach((c) => { x[c] = x[c] || ''; }); if (tem) linhas.push(x);
    });
    if (linhas.length > 1000) return { erro: 'A ficha passa de 1.000 linhas.' };
    if (linhas.length) return { linhas };
  }
  return { erro: achou ? 'A ficha está vazia. Preencha a aba Ficha do modelo e suba de novo.' : 'Não achei as colunas Treino e Exercício. Use o modelo do app.' };
}

// ---------- 2. Conferir ----------
const daLista = (l, txt) => { const q = chaveNome(nomeAtual(txt)); return l.find((x) => chaveNome(x) === q) || l.find((x) => q.length > 3 && chaveNome(x).replace(/s$/, '') === q.replace(/s$/, '')) || ''; };
const VIROU_DATA = 'A planilha transformou isto em data.';
const pareceData = (t) => /^\d{5}(,\d+)?$/.test(t) || /^\d{1,2}\/(\d{1,2}|[a-z]{3})(\/\d{2,4})?$/i.test(t);
// o equipamento da ficha pode ser o nome de hoje ou um antigo, como "Cross Over + Corda"
const equipamentoDaFicha = (txt) => { const v = daLista(EQUIPAMENTOS, txt); if (v) return { equipamento: v, acessorio: '' }; const q = arrumarEquipamento(txt); return EQUIPAMENTOS.includes(q.equipamento) ? q : null; };
// nada diferente entre os dois; em branco combina com qualquer um
const combina = (a, b) => QUE_SEPARAM.concat('acessorio').every((c) => { const x = c === 'equipamento' || c === 'acessorio' ? equipamentoDe(a)[c] : a[c], y = c === 'equipamento' || c === 'acessorio' ? equipamentoDe(b)[c] : b[c]; return !x || !y || chaveNome(x) === chaveNome(y); });
// ficha com a coluna Dia (1.24.0): 1 = segunda. Com semanas, os dias ficam para a pessoa
const diaDaFicha = (onde) => { const [semana, dia] = onde.split('|'); return semana || !dia || dia.length < 3 ? 0 : DIAS_DA_SEMANA.findIndex((d) => semAcento(d).startsWith(dia.slice(0, 3))) + 1; };
function conferirFicha(ficha) {
  const erros = [], exercicios = {}, blocos = []; let antes = {};
  const erro = (x, c, texto) => { if (!erros.some((e) => e.x === x && e.campo === c)) erros.push({ x, campo: c, texto }); };
  ficha.linhas.forEach((x) => {
    // Treino em branco vale o da linha de cima
    const onde = [x.semana || antes.semana, x.dia || antes.dia].map(chaveNome).join('|'), treino = x.treino || antes.treino || '';
    if (!treino) erro(x, 'treino', 'Falta o nome do treino.'); else if (treino.length > 60) erro(x, 'treino', 'O nome passa de 60 letras.');
    antes = { semana: x.semana || antes.semana, dia: x.dia || antes.dia, treino };
    let b = blocos.find((y) => y.chave === chaveNome(treino) && y.onde === onde); if (!b) { b = { chave: chaveNome(treino), nome: treino, onde, itens: [], minutos: '', minutos_max: '', obs: '' }; blocos.push(b); }

    const ruim = (c, v, dica) => { if (v === null) erro(x, c, (pareceData(x[c]) ? VIROU_DATA + ' ' : '') + dica); return v; };
    const rep = x.repeticoes ? ruim('repeticoes', lerFaixa(x.repeticoes), 'Escreva como 10, 8 a 10, 30 a 45 s, 20 m ou 30 min.') : { repeticoes: '', repeticoes_max: '', medida: '' };
    if (!x.exercicio) {
      // sem exercício: um treino só de tempo, como o cardio, ou só a repetição de um treino que já está em outra linha
      if (rep && x.repeticoes) { if (rep.medida === 's' || rep.medida === 'm' || (rep.repeticoes_max || rep.repeticoes) > 600) erro(x, 'repeticoes', 'Sem exercício, escreva a duração em minutos, como 30 min.'); else Object.assign(b, { minutos: rep.repeticoes, minutos_max: rep.repeticoes_max }); }
      else if (x.series || x.carga) erro(x, 'exercicio', 'Falta o nome do exercício.');
      if (x.obs) b.obs = x.obs.slice(0, 200); return;
    }
    if (x.exercicio.length > 80) erro(x, 'exercicio', 'O nome passa de 80 letras.');
    const inteiro = (c, max) => { if (!x[c]) return ''; const n = /^\d+$/.test(x[c]) ? Number(x[c]) : 0; return n >= 1 && n <= max ? n : null; };
    const series = ruim('series', inteiro('series', 50), 'Escreva só o número de séries, como 3.'), aquece = x.aquecimento === '0' ? '' : ruim('aquecimento', inteiro('aquecimento', 20), 'Escreva só o número de séries, como 2.');
    const carga = ruim('carga', lerCarga(x.carga), 'Escreva como 40 ou 30 cada lado.'), descanso = ruim('descanso', lerDescanso(x.descanso), 'Escreva como 90 s ou 2 a 3 min.');
    const lido = {}; DO_CADASTRO.forEach((c) => {
      if (!x[c]) return; if (c === 'equipamento') { const q = equipamentoDaFicha(x[c]); if (q) Object.assign(lido, q); else erro(x, c, 'Escolha uma opção da lista.'); return; }
      const v = LISTAS_FICHA[c] ? daLista(LISTAS_FICHA[c], x[c]) : x[c].slice(0, 60); if (v) lido[c] = v; else erro(x, c, 'Escolha uma opção da lista.');
    });
    // o mesmo nome em outra linha é o mesmo exercício, a não ser que equipamento, variação ou pegada sejam diferentes
    const base = chaveNome(x.exercicio); let e = Object.values(exercicios).find((y) => y.base === base && combina(y, lido));
    if (!e) { const k = Object.values(exercicios).some((y) => y.base === base) ? [base].concat(QUE_SEPARAM.map((c) => chaveNome(lido[c] || ''))).join('|') : base; e = exercicios[k] = { chave: k, base, nome: x.exercicio, obs: '', favorito: '' }; }
    const k = e.chave; Object.keys(lido).forEach((c) => { if (!e[c]) e[c] = lido[c]; });
    if (x.obs && !e.obs) e.obs = x.obs.slice(0, 200); if (/^(s|sim|x|★)$/i.test(x.favorito)) e.favorito = 'sim';
    if (series === null || aquece === null || !rep || !carga || descanso === null) return;
    const linhas = []; if (aquece) linhas.push({ tipo: 'aquecimento', series: aquece, repeticoes: '', repeticoes_max: '', medida: '', carga_kg: '', lado: '' });
    linhas.push(Object.assign({ tipo: 'trabalho', series }, rep, carga)); b.itens.push({ chave: k, descanso, obs: x.obs.slice(0, 200), linhas });
  });

  // numa ficha com dias, o treino que se repete é um só, se for igual. Diferente, vira outro, com número no nome
  const treinos = []; const conteudo = (b) => JSON.stringify([b.itens, b.minutos, b.minutos_max]); const vazio = (b) => !b.itens.length && !b.minutos;
  blocos.filter((b) => !vazio(b)).forEach((b) => {
    const iguais = treinos.filter((t) => t.chave === b.chave); const t = iguais.find((y) => conteudo(y) === conteudo(b)); const dia = diaDaFicha(b.onde); if (t) { if (dia && !t.dias.includes(dia)) t.dias.push(dia); return; }
    let nome = b.nome; for (let n = 2; treinos.some((y) => chaveNome(y.nome) === chaveNome(nome)); n++) nome = b.nome + ' ' + n;
    treinos.push(Object.assign({}, b, { nome, dias: dia ? [dia] : [] }));
  });
  blocos.filter((b) => vazio(b) && !treinos.some((y) => y.chave === b.chave)).forEach((b) => {
    const x = ficha.linhas.find((y) => chaveNome(y.treino) === b.chave); if (x && !erros.length) erro(x, 'exercicio', 'Escreva os exercícios ou, se for cardio, a duração em Repetições ou tempo.');
  });
  return { erros, exercicios: Object.values(exercicios), treinos };
}

// ---------- 3. Validar ----------
/* Parecidos: quantas palavras os nomes têm em comum. Palavras que mudam o exercício (sentado, inclinado, cabo…) não podem ser diferentes,
 * e valem também as do cadastro (equipamento, variação). Um toque em "São todos os mesmos" não junta dois exercícios da ficha em um. */
const SEM_PESO = ['de', 'da', 'do', 'na', 'no', 'com', 'em', 'a', 'o', 'e', 'ou', 'para', 'os', 'as'];
const IGUAIS_FICHA = { polia: 'cabo', halter: 'halteres', articulada: 'maquina', hack: 'hack', sentada: 'sentado', inclinada: 'inclinado', reta: 'reto', declinada: 'declinado', alternado: 'alternada', agachamento: 'agachamento' };
const DECISIVAS = [['cabo', 'maquina', 'halteres', 'barra', 'smith', 'hack', 'elastico', 'kettlebell'], ['sentado', 'pe', 'deitado'], ['inclinado', 'reto', 'declinado'], ['lateral', 'frontal', 'posterior'], ['unilateral', 'bilateral'], ['alto', 'baixo'], ['flexora', 'extensora'], ['martelo', 'alternada', 'direta', 'inversa']];
const palavrasDe = (s) => [...new Set(chaveNome(s).split(' ').filter((p) => p && !SEM_PESO.includes(p)).map((p) => IGUAIS_FICHA[p] || p))];
function parecidoCom(x) {
  const a = palavrasDe(x.nome); let melhor = null, nota = 0;
  estado.exercicios.filter((e) => combina(x, e)).forEach((e) => {
    const q = equipamentoDe(e), b = palavrasDe(e.nome), tudo = palavrasDe([e.nome, e.variacao, q.equipamento, q.acessorio, e.pegada].join(' '));
    if (DECISIVAS.some((g) => { const da = a.filter((p) => g.includes(p)), no = b.filter((p) => g.includes(p)), y = no.length ? no : tudo.filter((p) => g.includes(p)); return da.length && y.length && !da.some((p) => y.includes(p)); })) return;
    const comum = a.filter((p) => b.includes(p)).length, extra = a.filter((p) => !b.includes(p) && tudo.includes(p)).length; if (!comum) return;
    const n = 2 * (comum + extra) / (a.length + b.length + extra); if (n > nota) { nota = n; melhor = e; }
  });
  return nota >= 0.6 ? melhor : null;
}
const nomesLembrados = () => { try { return JSON.parse(pref('ficha_nomes', '{}')) || {}; } catch (e) { return {}; } };
// escolha de cada exercício: id do cadastro | 'novo' | '' (parecido, esperando a pessoa)
function prepararExercicios(l) {
  const lembrados = nomesLembrados(), usados = new Set(); const usar = (x, e) => { x.escolha = e.id; usados.add(e.id); };
  l.forEach((x) => {
    x.escolha = x.sugestao = ''; const s = sugerirPeloNome(x.nome); x.sugeridos = []; // o que o app completou, para a pessoa conferir
    if (!x.grupo && s.grupo) { x.grupo = s.grupo; x.sugeridos.push('grupo'); } if (!x.equipamento && s.equipamento) x.equipamentoSugerido = s.equipamento;
  });
  // primeiro o que é igual em tudo; depois, o mesmo nome sem nada diferente. Cada um do cadastro serve a um só da ficha
  const mesmoNome = (x) => estado.exercicios.filter((e) => chaveNome(e.nome) === x.base && !usados.has(e.id) && combina(x, e));
  l.forEach((x) => { const e = mesmoNome(x).find((y) => QUE_SEPARAM.every((c) => chaveNome(c === 'equipamento' ? equipamentoDe(y)[c] : y[c] || '') === chaveNome(x[c] || ''))); if (e) usar(x, e); });
  l.filter((x) => !x.escolha).forEach((x) => {
    const iguais = mesmoNome(x), antes = exercicioPorId(lembrados[x.chave]); if (antes && combina(x, antes)) { usar(x, antes); return; } if (iguais.length === 1) { usar(x, iguais[0]); return; }
    const par = iguais[0] || parecidoCom(x); x.sugestao = par ? par.id : ''; x.escolha = par ? '' : 'novo';
  });
  l.forEach((x) => { if (x.equipamentoSugerido) { x.equipamento = x.equipamentoSugerido; x.sugeridos.push('equipamento'); } });
}
// cardio: o tipo sai do nome ou da observação; a pessoa pode trocar
function tipoDoTreino(t) {
  if (t.itens.length) return 'Musculação'; const txt = ' ' + chaveNome(t.nome + ' ' + t.obs) + ' ';
  const a = Object.keys(ATIVIDADES).map((k) => [k, txt.indexOf(' ' + chaveNome(k).split(' ')[0] + ' ')]).filter((x) => x[1] >= 0 && x[0] !== 'Outro').sort((x, y) => x[1] - y[1])[0]; return a ? a[0] : 'Outro';
}

let fichaAberta = null; // o que está sendo validado: { ficha, lida }. Fechar a folha não perde, enquanto o app estiver aberto
async function subirFicha(arquivo) {
  let ficha; avisar('Lendo a ficha…');
  try { ficha = lerFicha(await lerPlanilha(arquivo)); } catch (e) { avisar(e.message && e.message.length > 12 && e.name === 'Error' ? e.message : 'Não consegui abrir esse arquivo. Salve como .xlsx ou .csv.', 6000); return; }
  if (ficha.erro) { avisar(ficha.erro, 6000); return; }
  fichaAberta = { ficha, lida: null }; continuarFicha();
}
function continuarFicha() {
  const a = fichaAberta; if (!a.lida) { const r = conferirFicha(a.ficha); if (r.erros.length) { telaErros(r.erros); return; } prepararExercicios(r.exercicios); r.treinos.forEach((t) => { t.atividade = tipoDoTreino(t); t.como = ''; }); a.lida = r; }
  telaValidar();
}
function telaErros(erros) {
  abrirFolha('Corrigir a ficha', (c) => {
    c.appendChild(el('p', 'muted pequeno', plural(erros.length, 'ponto precisa', 'pontos precisam') + ' de ajuste. Corrija aqui mesmo: a planilha não muda.'));
    const f = el('form', 'formulario'); f.noValidate = true; const l = erros.slice(0, 40);
    l.forEach((e) => {
      const box = el('div', 'fi-item'); f.appendChild(box); box.appendChild(el('b', '', 'Linha ' + e.x.n + (e.x.exercicio || e.x.treino ? ' · ' + (e.x.exercicio || e.x.treino) : ''))); box.appendChild(el('small', '', e.texto + (e.x[e.campo] ? ' Está escrito "' + e.x[e.campo] + '".' : '')));
      const op = LISTAS_FICHA[e.campo]; const i = op ? campo(box, COLUNAS_FICHA[e.campo][0], 'select', { opcoes: [['', '—']].concat(op) }, '') : campo(box, COLUNAS_FICHA[e.campo][0], 'input', { autocomplete: 'off' }, pareceData(e.x[e.campo]) ? '' : e.x[e.campo]);
      e.ler = () => { e.x[e.campo] = umaLinha(i); };
    });
    if (erros.length > l.length) f.appendChild(el('p', 'muted pequeno', 'E mais ' + (erros.length - l.length) + ', que aparecem em seguida.'));
    const ok = el('button', 'primario largo', 'Conferir de novo'); ok.type = 'submit'; f.appendChild(ok); f.onsubmit = (ev) => { ev.preventDefault(); l.forEach((e) => e.ler()); continuarFicha(); };
    f.appendChild(descartarFicha()); c.appendChild(f);
  }, desenhar);
}
function descartarFicha() {
  const b = el('button', 'link perigo centro-bloco', 'Descartar esta ficha'); b.type = 'button';
  b.onclick = () => { if (!confirm('Descartar esta ficha? Nada dela foi salvo.')) return; fichaAberta = null; fecharFolha(); }; return b;
}
function telaValidar() {
  const a = fichaAberta, r = a.lida;
  // um exercício pode ter sido apagado, ou um treino criado, desde que a folha fechou
  r.exercicios.forEach((x) => { if (x.escolha && x.escolha !== 'novo' && !exercicioPorId(x.escolha)) x.escolha = 'novo'; if (!exercicioPorId(x.sugestao)) x.sugestao = ''; if (!x.escolha && !x.sugestao) x.escolha = 'novo'; });
  abrirFolha('Conferir a ficha', (c) => {
    const f = el('form', 'formulario'); f.noValidate = true; c.appendChild(f);
    f.appendChild(el('p', 'muted pequeno sem-margem', plural(r.treinos.length, 'treino', 'treinos') + ' e ' + plural(r.exercicios.length, 'exercício', 'exercícios') + ' na ficha. Nada é salvo antes do botão no fim.'));
    const boxEx = el('div'), boxTr = el('div'); f.appendChild(boxEx); f.appendChild(boxTr); const ok = el('button', 'primario largo', 'Salvar os treinos'); ok.type = 'submit';
    const cadastro = estado.exercicios.slice().sort(porNome).map((e) => [e.id, rotuloDoExercicio(e)]);
    const linhaEx = (x) => {
      const li = el('li', 'fi-item'); li.appendChild(el('span', 'ml', x.nome)); const sug = exercicioPorId(x.sugestao);
      if (!x.escolha) {
        li.appendChild(el('small', '', 'Parece com ' + sug.nome + (detalheDoExercicio(sug) ? ' (' + detalheDoExercicio(sug) + ')' : '')));
        const bs = el('div', 'fi-botoes'); li.appendChild(bs); const bt = (txt, v) => { const b = el('button', 'cinza', txt); b.type = 'button'; b.onclick = () => { x.escolha = v; desenharEx(); }; bs.appendChild(b); }; bt('É o mesmo', sug.id); bt('É outro, adicionar', 'novo'); return li;
      }
      if (x.escolha === 'novo') {
        const d = [x.variacao, textoPegada(x), x.acessorio].filter(Boolean).join(' · '); if (d) li.appendChild(el('small', '', d)); const duas = el('div', 'duas'); li.appendChild(duas);
        [['grupo', 'Grupo muscular', GRUPOS_MUSCULARES], ['equipamento', 'Equipamento', EQUIPAMENTOS]].forEach(([c, t, ops]) => { const s = campo(duas, t, 'select', { opcoes: [['', '—']].concat(ops) }, x[c] || ''); s.onchange = () => { x[c] = s.value; if (c === 'equipamento') x.acessorio = ''; }; });
      }
      if (cadastro.length) { const s = el('select'); s.setAttribute('aria-label', 'No cadastro: ' + x.nome); [['novo', 'Adicionar como novo']].concat(cadastro).forEach(([v, t]) => { const o = el('option', '', v === 'novo' ? t : 'Usar ' + t); o.value = v; s.appendChild(o); }); s.value = x.escolha; s.onchange = () => { x.escolha = s.value; desenharEx(); }; li.appendChild(s); }
      return li;
    };
    const abertas = new Set(r.exercicios.some((x) => x.escolha === 'novo' && !x.grupo) ? ['Exercícios novos'] : []); // aberta quando falta algum grupo
    function desenharEx() {
      boxEx.innerHTML = ''; const falta = r.exercicios.filter((x) => !x.escolha);
      if (falta.length) {
        grupo(boxEx, 'Exercícios para conferir (' + falta.length + ')', falta.map(linhaEx));
        if (falta.length > 1) { const b = el('button', 'cinza largo espaco-cima', 'São todos os mesmos'); b.type = 'button'; b.onclick = () => { falta.forEach((x) => { if (!r.exercicios.some((y) => y.escolha === x.sugestao)) x.escolha = x.sugestao; }); desenharEx(); }; boxEx.appendChild(b); }
      }
      const dobra = (titulo, l, dica) => { if (!l.length) return; const d = el('details', 'registros'); d.open = abertas.has(titulo); d.ontoggle = () => { if (d.open) abertas.add(titulo); else abertas.delete(titulo); }; d.appendChild(el('summary', '', titulo + ' (' + l.length + ')')); if (dica) d.appendChild(el('p', 'muted pequeno dica-campo', dica)); const ul = el('ul'); l.forEach((x) => ul.appendChild(linhaEx(x))); d.appendChild(ul); boxEx.appendChild(d); };
      const novos = r.exercicios.filter((x) => x.escolha === 'novo'); dobra('Exercícios novos', novos, novos.some((x) => x.sugeridos.length) ? 'O app completou o grupo e o equipamento pelo nome. Confira.' : ''); dobra('Já no seu cadastro', r.exercicios.filter((x) => x.escolha && x.escolha !== 'novo'));
      ok.textContent = falta.length ? 'Falta conferir ' + plural(falta.length, 'exercício', 'exercícios') : 'Salvar os treinos';
    }
    function desenharTr() {
      boxTr.innerHTML = '';
      grupo(boxTr, 'Treinos', r.treinos.map((t) => {
        const li = el('li', 'fi-item'); const daqui = estado.meusTreinos.find((m) => semAcento(m.nome) === semAcento(t.nome)); li.appendChild(el('span', 'ml', t.nome));
        li.appendChild(el('small', '', t.itens.length ? plural(t.itens.length, 'exercício', 'exercícios') : textoMinutos(t)));
        if (daqui) { li.appendChild(el('small', '', 'Você já tem um treino com esse nome.')); t.como = t.como || 'atualizar'; const s = campo(li, 'O que fazer', 'select', { opcoes: [['atualizar', 'Atualizar o daqui com a ficha'], ['usar', 'Usar o daqui, sem mudar'], ['outro', 'Criar outro']] }, t.como); s.onchange = () => { t.como = s.value; }; } else t.como = '';
        if (!t.itens.length) { const s = campo(li, 'Tipo', 'select', { opcoes: Object.keys(ATIVIDADES) }, t.atividade); s.onchange = () => { t.atividade = s.value; }; }
        return li;
      }));
    }
    desenharEx(); desenharTr(); f.appendChild(ok);
    f.appendChild(descartarFicha());
    f.onsubmit = (ev) => {
      ev.preventDefault();
      if (r.exercicios.some((x) => !x.escolha)) { avisar('Confira os exercícios parecidos'); $('folha-corpo').scrollTop = 0; return; }
      const treinos = gravarFicha(r); fichaAberta = null; fecharFolha(); salvou('Treinos salvos'); programaDaFicha(treinos);
    };
  }, desenhar);
}

// ---------- 4. Gravar: devolve os treinos da ficha, [{ id, dias }] ----------
// se a ficha mede o exercício por tempo ou distância, o cadastro também
function medidaNaFicha(r, chave) { const l = r.treinos.flatMap((t) => t.itens).filter((g) => g.chave === chave).flatMap((g) => linhasDeTrabalho(g.linhas)), m = l.length ? l[0].medida : ''; return m === 'min' ? 's' : m || ''; }
function gravarFicha(r) {
  const agora = new Date().toISOString(); const ids = {}, salvos = [], lembrados = nomesLembrados(); let lembrar = false;
  emLoteDe(() => {
    r.exercicios.forEach((x) => {
      const ja = x.escolha === 'novo' && exercicioIgual(estado.exercicios, x); // ficou igual a um do cadastro: é ele
      if (ja) ids[x.chave] = ja.id;
      else if (x.escolha === 'novo') { ids[x.chave] = novoId(); registrar('Exercicios', { id: ids[x.chave], nome: x.nome, grupo: x.grupo || '', equipamento: x.equipamento || '', obs: x.obs, registrado_em: agora, variacao: x.variacao || '', nivel: x.nivel || '', pegada: x.pegada || '', favorito: x.favorito, acessorio: x.acessorio || '', secundarios: '', mede: medidaNaFicha(r, x.chave) }); }
      else ids[x.chave] = x.escolha;
      const igual = chaveNome((exercicioPorId(ids[x.chave]) || {}).nome) === x.chave; if (!igual && lembrados[x.chave] !== ids[x.chave]) { lembrados[x.chave] = ids[x.chave]; lembrar = true; }
    });
    if (lembrar) definirPref('ficha_nomes', JSON.stringify(lembrados));
    r.treinos.forEach((t) => {
      const daqui = t.como && t.como !== 'outro' ? estado.meusTreinos.find((m) => semAcento(m.nome) === semAcento(t.nome)) : null; const id = daqui ? daqui.id : novoId(); salvos.push({ id, dias: t.dias });
      if (t.como !== 'usar' || !daqui) {
        const m = { id, nome: daqui ? daqui.nome : nomeLivre(t.nome, estado.meusTreinos), atividade: t.atividade, minutos: t.minutos || (daqui && daqui.minutos) || '', obs: t.obs || (daqui && daqui.obs) || '', registrado_em: agora, minutos_max: t.minutos ? t.minutos_max : (daqui && daqui.minutos_max) || '' };
        if (daqui) substituirVarios('MeusTreinos', [m]); else registrar('MeusTreinos', m);
        salvarExerciciosDe(id, t.itens.map((g) => { const e = exercicioPorId(ids[g.chave]); return { exercicio_id: e.id, exercicio: e.nome, grupo: e.grupo, descanso: g.descanso, obs: g.obs, linhas: g.linhas }; }));
      }
    });
  });
  return salvos;
}
// os treinos estão no cadastro; falta pôr nos dias: abre o programa já preenchido. Ficha que só atualizou treinos de um programa ativo não pergunta
function programaDaFicha(treinos) {
  const ativos = new Set(planosPendentes(hoje()).filter((p) => p.programa_id).map((p) => p.modelo_id)); if (treinos.every((t) => ativos.has(t.id))) return;
  irPara('tr-programas'); abrirPrograma(null, programaSugerido(treinos));
}

// ---------- Modelo ----------
async function baixarModelo() {
  try {
    const r = await fetch('modelos/ficha-treinos.xlsx'); if (!r.ok) throw new Error('rede');
    if (await compartilharArquivo(await r.blob(), 'Ficha de treinos.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'Ficha de treinos')) avisar('Modelo pronto');
  } catch (e) { avisar('Não consegui baixar o modelo. Confira a internet.'); }
}
$('tr-baixar-ficha').onclick = baixarModelo;
$('tr-subir-ficha').onclick = () => { if (fichaAberta) { continuarFicha(); return; } $('tr-arq-ficha').value = ''; $('tr-arq-ficha').click(); };
$('tr-arq-ficha').onchange = () => { const a = $('tr-arq-ficha').files[0]; if (a) subirFicha(a); };
