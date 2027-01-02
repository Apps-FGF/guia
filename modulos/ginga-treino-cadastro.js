/* Cadastros do Treino, no módulo G/inga: exercícios, treinos salvos e programas. O treino do dia está em ginga-treino.js.
 *
 * O programa é um modelo: diz qual treino cai em cada dia, por uma ou mais semanas. O Dia 1 é o do começo ou, se a pessoa quiser, segunda-feira.
 * Aplicar repete essas semanas pelo tempo escolhido e cria os treinos planejados, um por dia. Mudar o programa depois não mexe no que já foi aplicado: vale na próxima vez. Parar tira só o que ainda não foi feito, de hoje em diante.
 *
 * Os arquivos dividem as mesmas variáveis e são carregados em ordem pelo index.html.
 */
'use strict';

// os grupos do app G/inga, mais Pescoço. Os equipamentos são poucos de propósito: o que vai junto (banco, corda, tipo de barra) é o acessório
const GRUPOS_MUSCULARES = ['Peitoral', 'Dorsal', 'Ombro', 'Trapézio', 'Pescoço', 'Bíceps', 'Tríceps', 'Antebraço', 'Abdômen', 'Lombar', 'Quadríceps', 'Posteriores', 'Glúteos', 'Adutores', 'Abdutores', 'Panturrilhas', 'Corpo inteiro', 'Aeróbico', 'Mobilidade'];
const EQUIPAMENTOS = ['Peso do corpo', 'Halteres', 'Barra', 'Máquina', 'Polia / cabo', 'Smith', 'Barra fixa / paralelas', 'Kettlebell', 'Anilha', 'Caneleira', 'Elástico', 'TRX / argolas', 'Bola / Bosu', 'Aparelho de cardio', 'Trenó / pneu / corda naval', 'Outro'];
const ACESSORIOS = {
  'Peso do corpo': ['Banco', 'Banco romano', 'Step', 'Caixote'], Halteres: ['Banco', 'Banco inclinado', 'Banco Scott'], Smith: ['Banco', 'Banco inclinado', 'Caixote'],
  Barra: ['Barra reta', 'Barra W', 'Barra H', 'Barra hexagonal', 'Banco', 'Banco inclinado', 'Banco Scott'], 'Máquina': ['Articulada', 'Hack', 'Peck Deck', 'Graviton', 'Hammer'],
  'Polia / cabo': ['Corda', 'Barra reta', 'Barra W', 'Barra V', 'Triângulo', 'Puxador', 'Tornozeleira', 'Banco'], 'Barra fixa / paralelas': ['Barra fixa', 'Paralelas'],
  'TRX / argolas': ['TRX', 'Argolas'], 'Bola / Bosu': ['Bola', 'Bosu'], 'Aparelho de cardio': ['Esteira', 'Bicicleta', 'Elíptico', 'Remo', 'Escada'], 'Trenó / pneu / corda naval': ['Trenó', 'Pneu', 'Corda naval'],
};
// de cada grupo só vale uma. mostra(grupo, equipamento) diz quando ela faz sentido
const SEM_ABERTURA = ['Abdômen', 'Pescoço', 'Panturrilhas', 'Aeróbico', 'Mobilidade'], COM_INCLINACAO = ['', 'Peitoral', 'Dorsal', 'Ombro', 'Bíceps', 'Tríceps', 'Abdômen'], COM_PEGADA = ['', 'Peitoral', 'Dorsal', 'Ombro', 'Trapézio', 'Bíceps', 'Tríceps', 'Antebraço', 'Lombar', 'Posteriores', 'Corpo inteiro'];
const VARIACOES = [
  { opcoes: ['Reto', 'Inclinado', 'Declinado'], mostra: (g) => COM_INCLINACAO.includes(g) },
  { opcoes: ['Em pé', 'Sentado', 'Deitado', '4 apoios'], mostra: (g) => g !== 'Aeróbico' },
  { opcoes: ['Unilateral', 'Alternado'], mostra: (g) => g !== 'Aeróbico' },
  { opcoes: ['Aberta', 'Fechada'], mostra: (g) => !SEM_ABERTURA.includes(g) },
  { opcoes: ['Polia alta', 'Polia média', 'Polia baixa'], mostra: (g, e) => e === 'Polia / cabo' },
];
const NIVEIS_EXERCICIO = ['Iniciante', 'Intermediário', 'Avançado'];
const PEGADAS = ['Pronada', 'Supinada', 'Neutra', 'Mista'];
const DICAS_PEGADA = { Pronada: 'palma para baixo ou para a frente', Supinada: 'palma para cima ou para você', Neutra: 'palmas frente a frente', Mista: 'uma de cada' };
const MEDIDAS = [['', 'Repetições'], ['s', 'Tempo'], ['m', 'Distância']]; // como o exercício é medido
// nomes usados até a 1.20.0: o que já foi cadastrado continua valendo e aparece com o nome novo
const NOMES_ANTIGOS = { Peito: 'Peitoral', Costas: 'Dorsal', Ombros: 'Ombro', 'Posterior de coxa': 'Posteriores', Panturrilha: 'Panturrilhas', Polia: 'Polia / cabo' };
const nomeAtual = (v) => NOMES_ANTIGOS[v] || v || '';
const ehFavorito = (e) => e.favorito === 'sim';
const juntar = (l) => l.filter(Boolean).join(', '), separar = (txt) => String(txt || '').split(/\s*,\s*/).filter(Boolean);
/* Até a 1.27.0 o equipamento e o acessório eram um texto só ("Cross Over + Corda"). O que está gravado não muda: é lido assim, e só é regravado se a pessoa editar.
 * Serve também para os nomes do app G/inga. Devolve { equipamento, acessorio }; o que não reconhece fica como está. */
const EQUIPAMENTO_ANTIGO = [[/cross over|polia|^puxador|^triangulo/, 'Polia / cabo'], [/smith/, 'Smith'], [/maquina|hammer|peck deck|graviton/, 'Máquina'], [/halter/, 'Halteres'], [/barra fixa|paralelas/, 'Barra fixa / paralelas'], [/barra/, 'Barra'], [/kettlebell/, 'Kettlebell'],
  [/elastic/, 'Elástico'], [/trx|suspensao/, 'TRX / argolas'], [/caneleira/, 'Caneleira'], [/anilha/, 'Anilha'], [/bola|bosu|instavel|equilibrio/, 'Bola / Bosu'], [/banco scott/, 'Outro'], [/solo|banco|step|apoio|parede/, 'Peso do corpo']];
const ACESSORIO_ANTIGO = { 'barra hexagonal': 'Barra hexagonal', 'maquina articulada': 'Articulada', 'maquina hack': 'Hack', 'puxador simples': 'Puxador', 'puxador reto': 'Puxador', 'banco/caixa': 'Banco' };
function arrumarEquipamento(txt) {
  const t = nomeAtual(txt); if (!t || EQUIPAMENTOS.includes(t)) return { equipamento: t, acessorio: '' };
  const regra = EQUIPAMENTO_ANTIGO.find(([re]) => re.test(semAcento(t))); if (!regra) return { equipamento: t, acessorio: '' };
  const conhecidos = Object.values(ACESSORIOS).flat(), eh = (a, b) => semAcento(a) === semAcento(b);
  const partes = t.split(/\s*\+\s*/).filter((p) => !/^(cross over|polia \/ cabo|maquina|smith|halter(es)?|solo|trx \/ suspensao|elastico|faixa elastica|caneleira|anilhas?|kettlebell)$/.test(semAcento(p)))
    .map((p) => ACESSORIO_ANTIGO[semAcento(p)] || conhecidos.find((c) => eh(c, p)) || p);
  return { equipamento: regra[1], acessorio: juntar(partes.filter((p, i) => partes.indexOf(p) === i)) };
}
const equipamentoDe = (e) => (e.acessorio ? { equipamento: nomeAtual(e.equipamento), acessorio: e.acessorio } : arrumarEquipamento(e.equipamento));
const textoEquipamento = (e) => { const q = equipamentoDe(e); return q.equipamento + (q.acessorio ? ' (' + q.acessorio.toLowerCase().replace(/\b(w|h|v|trx)\b/g, (x) => x.toUpperCase()) + ')' : ''); };
const textoPegada = (e) => (e.pegada ? 'pegada ' + e.pegada.toLowerCase() : '');
// "Peitoral · Inclinado · pegada neutra · Halteres (banco)"
const detalheDoExercicio = (e) => [nomeAtual(e.grupo), e.variacao, textoPegada(e), textoEquipamento(e)].filter(Boolean).join(' · ');
// o mesmo nome pode se repetir, se algo que muda o exercício for diferente: Supino reto com halteres e no Smith são dois
const chaveDoExercicio = (e) => { const q = equipamentoDe(e); return [e.nome, q.equipamento, q.acessorio, e.variacao, e.pegada].map((x) => semAcento(x || '').trim()).join('|'); };
const exercicioIgual = (lista, e) => lista.find((x) => x.id !== e.id && chaveDoExercicio(x) === chaveDoExercicio(e));
// para listas em que só o nome não basta
const rotuloDoExercicio = (e) => { const d = nomeRepetido(estado.exercicios, e.nome, e.id) && [e.variacao, textoPegada(e), textoEquipamento(e)].filter(Boolean).join(', '); return e.nome + (d ? ' · ' + d : ''); };
const MAX_SEMANAS = 16;
const semanasDaDuracao = (d) => (d === 'mes' ? 4 : Math.min(MAX_SEMANAS, Math.max(1, Math.round(Number(d)) || 1))); // semana, mes ou a quantidade
const duracaoPorSemanas = (n) => (n === 1 ? 'semana' : n === 4 ? 'mes' : String(n));
const nomeDaDuracao = (n) => (n === 1 ? 'Semanal' : n === 4 ? 'Mensal' : n + ' semanas');
const DIAS_DA_SEMANA = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
const umaLinha = (i) => i.value.trim().replace(/\s+/g, ' ');
const nomeRepetido = (lista, nome, id) => lista.some((x) => x.id !== id && semAcento(x.nome) === semAcento(nome));
function linhaCadastro(nome, detalhe, abrir) {
  const li = el('li', 'item-clica'); const t = el('div', 'item-txt'); t.appendChild(el('span', 'ml', nome)); if (detalhe) t.appendChild(el('small', '', detalhe));
  li.appendChild(t); li.appendChild(el('span', 'marca-escolha', '›')); li.onclick = abrir; return li;
}

// ---------- Exercícios ----------
// botões de marcar. valor = lista do que está marcado. aoMudar recebe a lista nova
function botoesDeMarcar(onde, rotulo, opcoes, valor, aoMudar) {
  const box = el('div', 'ex-botoes'); onde.appendChild(box); box.appendChild(el('span', 'rot-campo', rotulo)); const bs = el('div', 'escolhas'); box.appendChild(bs); bs.setAttribute('role', 'group'); bs.setAttribute('aria-label', rotulo);
  const pintar = () => { bs.innerHTML = ''; opcoes.forEach((o) => {
    const [v, txt] = Array.isArray(o) ? o : [o, o]; const b = el('button', '', txt); b.type = 'button'; const tem = valor.includes(v); b.setAttribute('aria-pressed', String(tem));
    b.onclick = () => { valor = tem ? valor.filter((x) => x !== v) : valor.concat(v); pintar(); aoMudar(valor); }; bs.appendChild(b);
  }); }; pintar(); return box;
}
/* Os campos de um exercício: nome, grupo, equipamento e variação; o resto fica em "Mais detalhes". Só o nome é obrigatório.
 * Num exercício novo, grupo e equipamento vêm sugeridos pelo nome (ginga-sugestao.js) até a pessoa mexer neles.
 * ler() devolve os valores, ou null depois de avisar o que falta. */
function camposDoExercicio(f, v) {
  const q = equipamentoDe(v), lista = (l, atual) => ({ opcoes: [['', '—']].concat(l, atual && !l.includes(atual) ? [atual] : []) });
  const nome = campo(f, 'Nome do exercício', 'input', { maxlength: 80, autocomplete: 'off', placeholder: 'ex.: Supino reto' }, v.nome);
  const duas = el('div', 'duas'); f.appendChild(duas);
  const g = campo(duas, 'Grupo muscular', 'select', lista(GRUPOS_MUSCULARES, nomeAtual(v.grupo)), nomeAtual(v.grupo)), equipamento = campo(duas, 'Equipamento', 'select', lista(EQUIPAMENTOS, q.equipamento), q.equipamento);
  const sugerido = el('p', 'muted pequeno dica-campo escondido', 'Sugestão do app, pelo nome. Confira.'); f.appendChild(sugerido);

  // a variação é um texto só, com vírgulas: o que é botão fica marcado, e o resto aparece em "Outra"
  const semGenero = (t) => semAcento(t).trim().replace(/[oa]$/, ''), botoes = VARIACOES.flatMap((x) => x.opcoes); const marcadas = new Set(), outras = [];
  separar(v.variacao).forEach((t) => { const b = botoes.find((x) => semGenero(x) === semGenero(t)), grupo = b && VARIACOES.find((x) => x.opcoes.includes(b)); if (b && !grupo.opcoes.some((x) => marcadas.has(x))) marcadas.add(b); else outras.push(t); });
  const boxVar = el('div', 'ex-variacoes'); f.appendChild(boxVar);
  const outra = campo(f, 'Outra variação', 'input', { maxlength: 60, autocomplete: 'off', placeholder: 'ex.: Diamante' }, outras.join(', '));

  const mais = el('details', 'ex-mais'); f.appendChild(mais); mais.appendChild(el('summary', '', 'Mais detalhes'));
  const boxAc = el('div'); mais.appendChild(boxAc); let acessorios = separar(q.acessorio);
  const rotPegada = campo(mais, 'Pegada', 'select', { opcoes: [['', '—']].concat(PEGADAS.map((p) => [p, p + ' (' + DICAS_PEGADA[p] + ')'])) }, v.pegada || '');
  let mede = MEDIDAS.some(([m]) => m === v.mede) ? v.mede : ''; mais.appendChild(el('span', 'rot-campo', 'Como medir cada série')); const medir = segmentado(MEDIDAS, mede, (m) => { mede = m; }); medir.classList.add('tres'); mais.appendChild(medir);
  let secundarios = separar(v.secundarios); const boxSec = el('div'); mais.appendChild(boxSec);
  const nivel = campo(mais, 'Nível', 'select', lista(NIVEIS_EXERCICIO, v.nivel), v.nivel || '');
  const obs = campo(mais, 'Observação', 'input', { maxlength: 200, autocomplete: 'off', placeholder: 'dicas de execução, ajuste da máquina…' }, v.obs);
  mais.open = !!v.id && !!(q.acessorio || v.pegada || v.mede || v.secundarios || v.nivel || v.obs);
  const rot = el('label', 'linha-chave'); rot.appendChild(el('span', '', '★ Favorito')); const fav = el('input', 'chave'); fav.type = 'checkbox'; fav.checked = ehFavorito(v); rot.appendChild(fav); f.appendChild(rot);
  f.appendChild(el('p', 'muted pequeno dica-campo', 'Só o nome é obrigatório.'));

  // mostra só o que combina com o grupo e o equipamento. O que já está marcado continua à vista
  function adaptar() {
    const grupos = VARIACOES.filter((x) => x.mostra(g.value, equipamento.value) || x.opcoes.some((o) => marcadas.has(o)));
    boxVar.innerHTML = ''; botoesDeMarcar(boxVar, 'Variação', grupos.flatMap((x) => x.opcoes), [...marcadas], (l) => {
      const nova = l.find((o) => !marcadas.has(o)), rivais = nova ? VARIACOES.find((x) => x.opcoes.includes(nova)).opcoes : []; // inclinado tira o reto
      marcadas.clear(); l.filter((o) => o === nova || !rivais.includes(o)).forEach((o) => marcadas.add(o)); adaptar();
    });
    boxAc.innerHTML = ''; const ops = ACESSORIOS[equipamento.value] || [], todos = ops.concat(acessorios.filter((a) => !ops.includes(a))); if (todos.length) botoesDeMarcar(boxAc, 'Acessório', todos, acessorios, (l) => { acessorios = l; });
    boxSec.innerHTML = ''; botoesDeMarcar(boxSec, 'Músculos secundários', GRUPOS_MUSCULARES.slice(0, -3).filter((x) => x !== g.value), secundarios, (l) => { secundarios = l; });
    rotPegada.parentElement.classList.toggle('escondido', !COM_PEGADA.includes(g.value) && !rotPegada.value);
  }
  const livre = { g: !v.id && !g.value, e: !v.id && !equipamento.value };
  const sugerir = () => {
    if (!livre.g && !livre.e) return; const s = sugerirPeloNome(nome.value, v.id); if (livre.g) g.value = s.grupo; if (livre.e) equipamento.value = s.equipamento;
    sugerido.classList.toggle('escondido', !((livre.g && s.grupo) || (livre.e && s.equipamento))); adaptar();
  };
  nome.addEventListener('input', sugerir);
  g.addEventListener('change', () => { livre.g = false; secundarios = secundarios.filter((x) => x !== g.value); adaptar(); });
  equipamento.addEventListener('change', () => { livre.e = false; const ops = ACESSORIOS[equipamento.value] || []; acessorios = acessorios.filter((a) => ops.includes(a)); adaptar(); });
  adaptar(); sugerir();
  return { ler() {
    const n = umaLinha(nome); if (!n) { avisar('Dê um nome ao exercício'); nome.focus(); return null; }
    const novo = { nome: n, grupo: g.value, equipamento: equipamento.value, variacao: juntar(botoes.filter((b) => marcadas.has(b)).concat(separar(umaLinha(outra)))), nivel: nivel.value, pegada: rotPegada.value, obs: obs.value.trim(), favorito: fav.checked ? 'sim' : '', registrado_em: new Date().toISOString(),
      acessorio: juntar(acessorios), secundarios: juntar(secundarios), mede };
    if (exercicioIgual(estado.exercicios, Object.assign({ id: v.id }, novo))) { avisar('Você já tem um "' + n + '" igual a este. Mude o equipamento, a variação ou a pegada.', 5000); nome.focus(); return null; }
    return novo;
  } };
}
// filtros: todos, favoritos e os grupos que têm exercício. Devolve o que vale (um grupo que esvaziou volta para todos)
const FAVORITOS = '★ Favoritos';
const exerciciosFiltrados = (filtro) => estado.exercicios.filter((e) => !filtro || (filtro === FAVORITOS ? ehFavorito(e) : nomeAtual(e.grupo) === filtro));
function filtrosDeExercicio(box, filtro, aoMudar) {
  box.innerHTML = ''; const l = (estado.exercicios.some(ehFavorito) ? [FAVORITOS] : []).concat(GRUPOS_MUSCULARES.filter((g) => estado.exercicios.some((e) => nomeAtual(e.grupo) === g)));
  if (l.length < 2 && l[0] !== FAVORITOS) return '';
  const atual = l.includes(filtro) ? filtro : '';
  ['Todos'].concat(l).forEach((x) => { const v = x === 'Todos' ? '' : x; const b = el('button', '', x); b.type = 'button'; b.setAttribute('aria-pressed', String(v === atual)); b.onclick = () => aoMudar(v); box.appendChild(b); });
  return atual;
}
function abrirExercicio(e) {
  abrirFolha(e ? 'Editar exercício' : 'Novo exercício', (c) => {
    const f = el('form', 'formulario'); f.noValidate = true; const v = e || {}; const campos = camposDoExercicio(f, v);
    botoesForm(f, !!e, () => { if (!confirm('Apagar "' + e.nome + '" do cadastro? Ele continua nos treinos em que já está.')) return; remover('Exercicios', e.id); fecharFolha(); salvou('Exercício apagado'); });
    f.onsubmit = (ev) => {
      ev.preventDefault(); const lido = campos.ler(); if (!lido) return; const novo = Object.assign({}, v, { id: v.id || novoId() }, lido);
      if (e) substituirVarios('Exercicios', [novo]); else registrar('Exercicios', novo);
      fecharFolha(); salvou(e ? 'Exercício salvo' : 'Exercício criado');
    };
    c.appendChild(f);
    if (e) grupo(c, 'Últimas vezes', vezesDoExercicio(e.id).slice(0, 8).map((x) => { const li = el('li'); li.appendChild(el('span', '', diaCurto(x.dia))); li.appendChild(el('span', 'pf-valor', textoLinhas(x.linhas) || '—')); return li; }));
  });
}
let filtroExercicios = '';
function desenharExerciciosCad() {
  const box = $('tr-c-exercicios'); box.innerHTML = ''; const chips = el('div', 'escolhas tr-filtros'); box.appendChild(chips);
  filtroExercicios = filtrosDeExercicio(chips, filtroExercicios, (v) => { filtroExercicios = v; desenhar(); });
  const l = exerciciosFiltrados(filtroExercicios).sort(porNome); const grupoDe = (e) => { const g = nomeAtual(e.grupo); return GRUPOS_MUSCULARES.includes(g) ? g : ''; };
  const linha = (e) => {
    const li = linhaCadastro(e.nome, [e.variacao, textoPegada(e), textoEquipamento(e), e.nivel, e.obs].filter(Boolean).join(' · '), () => abrirExercicio(e));
    const b = el('button', 'tr-estrela', ehFavorito(e) ? '★' : '☆'); b.type = 'button'; b.setAttribute('aria-pressed', String(ehFavorito(e))); b.setAttribute('aria-label', 'Favorito: ' + e.nome);
    b.onclick = (ev) => { ev.stopPropagation(); substituirVarios('Exercicios', [Object.assign({}, e, { favorito: ehFavorito(e) ? '' : 'sim', registrado_em: new Date().toISOString() })]); salvou(ehFavorito(e) ? 'Tirado dos favoritos' : 'Nos favoritos'); };
    li.lastChild.replaceWith(b); return li;
  };
  GRUPOS_MUSCULARES.concat(['']).forEach((g) => grupo(box, g || 'Sem grupo', l.filter((e) => grupoDe(e) === g).map(linha)));
  if (!l.length) box.appendChild(el('p', 'muted pequeno nada-hoje', 'Nenhum exercício ainda. Você também pode criar um na hora, ao montar ou registrar um treino.'));
}

// ---------- Treinos salvos ----------
function abrirModelo(m, aoSalvar) {
  const id = m ? m.id : ''; let d = estado.rascunhoModelo;
  if (d && d.id !== id) {
    if (!confirm('O treino "' + (d.nome || 'sem nome') + '" está aberto e ainda não foi salvo. Descartar e abrir este?')) return;
    descartarRascunho('rascunhoModelo'); d = null;
  }
  const v = d || Object.assign({ id, nome: '', atividade: 'Musculação', minutos: '', obs: '' }, m, { itens: m ? exerciciosDe(m.id) : [] }); if (!d && v.minutos_max) v.minutos = v.minutos + ' a ' + v.minutos_max; const itens = v.itens;
  abrirFolha(m ? 'Editar treino salvo' : 'Novo treino', (c) => {
    const f = el('form', 'formulario'); f.noValidate = true; const descartar = botaoDescartar('rascunhoModelo', !!m);
    const mudou = () => { guardarRascunho(v, 'rascunhoModelo'); descartar.classList.remove('escondido'); }; const ligar = (i, k) => { i.addEventListener('input', () => { v[k] = i.value; mudou(); }); return i; };
    const nome = ligar(campo(f, 'Treino', 'input', { maxlength: 60, autocomplete: 'off', placeholder: 'ex.: Superiores completo' }, v.nome), 'nome');
    const duas = el('div', 'duas'); f.appendChild(duas);
    const ativ = ligar(campo(duas, 'Tipo', 'select', { opcoes: Object.keys(ATIVIDADES) }, v.atividade), 'atividade');
    const min = ligar(campo(duas, 'Duração (min)', 'input', { autocomplete: 'off', placeholder: 'ex.: 60 ou 30 a 45' }, v.minutos), 'minutos');
    const obs = ligar(campo(f, 'Observação (opcional)', 'input', { maxlength: 200, autocomplete: 'off' }, v.obs), 'obs');
    f.appendChild(el('span', 'rot-campo', 'Exercícios (opcional)')); const box = el('div', 'tr-editor'); f.appendChild(box); editorExercicios(box, itens, mudou, '', true);
    botoesForm(f, !!m, () => {
      const usos = new Set(estado.programasTreinos.filter((x) => x.treino_id === m.id).map((x) => x.programa_id)).size; const pend = planosPendentes(hoje()).filter((p) => p.modelo_id === m.id);
      if (!confirm('Apagar o treino "' + m.nome + '"?' + (usos || pend.length ? ' Ele também sai dos programas e dos próximos dias.' : '') + ' O que você já treinou continua.')) return;
      emLoteDe(() => { removerExerciciosDe(m.id); estado.programasTreinos.filter((x) => x.treino_id === m.id).forEach((x) => remover('ProgramasTreinos', x.id)); pend.forEach((p) => remover('TreinosPlanejados', p.id)); remover('MeusTreinos', m.id); });
      descartarRascunho('rascunhoModelo'); fecharFolha(); salvou('Treino apagado');
    });
    if (m) { const b = el('button', 'link centro-bloco', 'Duplicar este treino'); b.type = 'button'; b.onclick = () => duplicarModelo(m); f.appendChild(b); }
    f.appendChild(descartar);
    f.onsubmit = (ev) => {
      ev.preventDefault(); const n = umaLinha(nome); const txt = min.value.trim(), q = lerFaixa(txt) || {}, minutos = q.medida && q.medida !== 'min' ? 0 : q.repeticoes, ate = q.repeticoes_max || '';
      if (!n) { avisar('Dê um nome ao treino'); nome.focus(); return; }
      if (nomeRepetido(estado.meusTreinos, n, v.id)) { avisar('Já existe um treino com esse nome'); nome.focus(); return; }
      if (txt && !(minutos >= 1 && (ate || minutos) <= 600)) { avisar('Duração de 1 a 600 minutos, como 60 ou 30 a 45'); min.focus(); return; }
      const agora = new Date().toISOString(); const novo = { id: v.id || novoId(), nome: n, atividade: ativ.value, minutos: minutos || '', obs: obs.value.trim(), registrado_em: agora, minutos_max: ate };
      emLoteDe(() => {
        if (m) substituirVarios('MeusTreinos', [novo]); else registrar('MeusTreinos', novo);
        salvarExerciciosDe(novo.id, itens);
        if (m && m.nome !== n) substituirVarios('TreinosPlanejados', planosPendentes(hoje()).filter((p) => p.modelo_id === m.id).map((p) => Object.assign({}, p, { nome: n, registrado_em: agora })));
      });
      descartarRascunho('rascunhoModelo'); fecharFolha(); salvou(m ? 'Treino salvo' : 'Treino criado'); if (aoSalvar) aoSalvar(novo);
    };
    c.appendChild(f);
  }, aoSairDoRascunho);
}
// uma cópia para mudar só o que for diferente, como menos séries numa semana leve. Vale o que está salvo, não o que está aberto
const nomeLivre = (nome, lista) => { let n = nome; for (let i = 2; nomeRepetido(lista, n); i++) n = nome.slice(0, 56) + ' ' + i; return n; };
function duplicarModelo(m) {
  if (estado.rascunhoModelo) { avisar('Salve ou descarte as alterações antes de duplicar', 4000); return; }
  const novo = Object.assign({}, m, { id: novoId(), nome: nomeLivre(m.nome, estado.meusTreinos), registrado_em: new Date().toISOString() });
  emLoteDe(() => { registrar('MeusTreinos', novo); salvarExerciciosDe(novo.id, exerciciosDe(m.id)); }); salvou('Cópia criada'); abrirModelo(novo);
}
function desenharModelosCad() {
  $('tr-subir-ficha').textContent = fichaAberta ? 'Continuar a ficha' : 'Subir uma ficha';
  const box = $('tr-c-modelos'); box.innerHTML = ''; const r = estado.rascunhoModelo, dele = r && r.id ? modeloPorId(r.id) : null;
  if (r && r.id && !dele) descartarRascunho('rascunhoModelo'); // o treino foi apagado em outro aparelho
  else if (r) { const av = el('div'); desenharAvisos(av, [{ texto: 'Em andamento: ' + (r.nome || 'treino sem nome'), acao: ['Continuar', () => abrirModelo(dele)] }]); box.appendChild(av); }
  grupo(box, 'Treinos salvos', estado.meusTreinos.slice().sort(porNome).map((m) => linhaCadastro(m.nome, [m.atividade, textoMinutos(m), contarExercicios(m.id)].filter(Boolean).join(' · '), () => abrirModelo(m))));
  if (!estado.meusTreinos.length) box.appendChild(el('p', 'muted pequeno nada-hoje', 'Nenhum treino ainda. Junte os exercícios que você faz no mesmo dia e dê um nome, como "Superiores completo". Ou suba uma ficha pronta.'));
}

// ---------- Programas ----------
const duracaoDe = (p) => { const n = semanasDaDuracao(p.duracao); return { semanas: n, dias: n * 7, nome: nomeDaDuracao(n) }; };
const nomeDoDiaN = (n, contaDe) => (contaDe ? DIAS_DA_SEMANA[(n - 1) % 7] : 'Dia ' + n);
const treinosDoPrograma = (id) => estado.programasTreinos.filter((x) => x.programa_id === id && modeloPorId(x.treino_id)).sort((a, b) => a.dia_n - b.dia_n || a.ordem - b.ordem);
// até quando vai o que foi aplicado e ainda não foi feito: { programa_id, programa, ate } ou null
function programaEmAndamento(id) {
  const l = planosPendentes(hoje()).filter((p) => p.programa_id && (!id || p.programa_id === id)).sort((a, b) => (a.dia < b.dia ? -1 : 1)); if (!l.length) return null;
  const do1 = l.filter((p) => p.programa_id === l[0].programa_id); return { programa_id: l[0].programa_id, programa: l[0].programa, ate: do1[do1.length - 1].dia };
}
function abrirPrograma(p) {
  if (!estado.meusTreinos.length) {
    abrirFolha('Novo programa', (c) => {
      c.appendChild(el('p', 'muted', 'O programa coloca os seus treinos nos dias. Crie primeiro um treino, como "Superiores completo".'));
      const b = el('button', 'primario largo', 'Criar um treino'); b.type = 'button'; b.onclick = () => abrirModelo(null, () => abrirPrograma()); c.appendChild(b);
    });
    return;
  }
  const v = p || {}; let semanas = duracaoDe(v).semanas, contaDe = v.conta_de || ''; const dias = {};
  if (p) treinosDoPrograma(p.id).forEach((x) => { (dias[x.dia_n] || (dias[x.dia_n] = [])).push(x.treino_id); });
  const opcoes = [['', 'Descanso']].concat(estado.meusTreinos.slice().sort(porNome).map((m) => [m.id, m.nome]));
  abrirFolha(p ? 'Editar programa' : 'Novo programa', (c) => {
    const f = el('form', 'formulario'); f.noValidate = true;
    const nome = campo(f, 'Programa', 'input', { maxlength: 60, autocomplete: 'off', placeholder: 'ex.: Semana 1' }, v.nome);
    const qtd = campo(f, 'Semanas diferentes', 'select', { opcoes: Array.from({ length: MAX_SEMANAS }, (_, i) => [String(i + 1), i ? (i + 1) + ' semanas' : '1 semana, que se repete']) }, String(semanas));
    qtd.onchange = () => { semanas = Number(qtd.value); desenharDias(); };
    f.appendChild(segmentado([['', 'Dia 1, Dia 2…'], ['segunda', 'Segunda a domingo']], contaDe, (x) => { contaDe = x; explicar(); desenharDias(); }));
    const dica = el('p', 'muted pequeno dica-campo'); f.appendChild(dica); const explicar = () => { dica.textContent = (contaDe ? 'Cada treino fica no dia da semana que você escolher.' : 'O Dia 1 é o dia em que você começar.') + ' A data e por quantas semanas repetir, você escolhe ao aplicar.'; }; explicar();
    const box = el('div', 'tr-dias'); f.appendChild(box);
    let repetindo = 0; // o dia que está sendo copiado
    const iguais = (a, b) => (a || []).filter(Boolean).join() === (b || []).filter(Boolean).join();
    // os outros dias da mesma semana: marcar copia os treinos, desmarcar deixa em descanso
    function repetirEm(col, n, doDia) {
      const de = n - ((n - 1) % 7), outros = Array.from({ length: 7 }, (_, i) => de + i).filter((d) => d !== n); const nomeCurto = (d) => (contaDe ? DIAS_DA_SEMANA[(d - 1) % 7].slice(0, 3) : 'Dia ' + d);
      botoesDeMarcar(col, 'Repetir em', outros.map((d) => [d, nomeCurto(d)]), outros.filter((d) => iguais(dias[d], doDia)), (l) => { outros.forEach((d) => { if (l.includes(d)) dias[d] = doDia.slice(); else if (iguais(dias[d], doDia)) dias[d] = []; }); desenharDias(); });
    }
    function desenharDias() {
      box.innerHTML = '';
      for (let n = 1; n <= semanas * 7; n++) {
        if (semanas > 1 && n % 7 === 1) {
          const s = (n - 1) / 7; const r = el('div', 'rotulo', 'Semana ' + (s + 1)); box.appendChild(r);
          if (s) { const b = el('button', 'link', 'Copiar a anterior'); b.type = 'button'; b.onclick = () => { for (let i = 0; i < 7; i++) dias[n + i] = (dias[n + i - 7] || []).slice(); desenharDias(); }; r.appendChild(b); }
        }
        const l = el('div', 'tr-dia'); l.appendChild(el('span', '', nomeDoDiaN(n, contaDe))); const col = el('div'); l.appendChild(col); const doDia = (dias[n] || []).filter(Boolean);
        const escolha = (k) => {
          const s = el('select'); s.setAttribute('aria-label', nomeDoDiaN(n, contaDe) + (k ? ', treino ' + (k + 1) : '')); opcoes.forEach(([id, t]) => { const o = el('option', '', k && !id ? 'Nenhum' : t); o.value = id; s.appendChild(o); });
          s.value = doDia[k] || ''; s.onchange = () => { doDia[k] = s.value; dias[n] = doDia.filter(Boolean); desenharDias(); }; col.appendChild(s);
        };
        for (let k = 0; k < Math.max(1, doDia.length); k++) escolha(k);
        if (doDia.length === 1) { const b = el('button', 'link pequeno', '+ outro no mesmo dia'); b.type = 'button'; b.onclick = () => { b.remove(); escolha(1); }; col.appendChild(b); }
        if (doDia.length) { const b = el('button', 'link pequeno', repetindo === n ? 'Pronto' : 'Repetir em outros dias'); b.type = 'button'; b.onclick = () => { repetindo = repetindo === n ? 0 : n; desenharDias(); }; col.appendChild(b); if (repetindo === n) repetirEm(col, n, doDia); }
        box.appendChild(l);
      }
      if (semanas < MAX_SEMANAS) {
        const b = el('button', 'cinza largo espaco-cima', semanas > 1 ? 'Duplicar a semana ' + semanas : 'Duplicar a semana'); b.type = 'button'; box.appendChild(b);
        b.onclick = () => { const de = semanas * 7 - 6; for (let i = 0; i < 7; i++) dias[de + 7 + i] = (dias[de + i] || []).slice(); semanas++; qtd.value = String(semanas); desenharDias(); };
      }
    }
    desenharDias();
    const atual = p && programaEmAndamento(p.id);
    if (atual) {
      f.appendChild(el('p', 'previa-meta', 'Em andamento até ' + diaCurto(atual.ate) + '. O que você mudar aqui vale na próxima vez que aplicar.'));
      const b = el('button', 'link perigo', 'Parar o programa'); b.type = 'button'; b.onclick = () => pararPrograma(p); f.appendChild(b);
    }
    botoesForm(f, !!p, () => {
      if (!confirm('Apagar o programa "' + p.nome + '"?' + (atual ? ' Os próximos treinos dele saem das tarefas.' : '') + ' O que você já treinou continua.')) return;
      emLoteDe(() => { treinosDe(p.id).forEach((x) => remover('ProgramasTreinos', x.id)); tirarPendentes(p.id); remover('Programas', p.id); }); fecharFolha(); salvou('Programa apagado');
    });
    f.onsubmit = (ev) => {
      ev.preventDefault(); const n = umaLinha(nome); const max = semanas * 7;
      const l = Object.keys(dias).map(Number).filter((d) => d <= max).sort((a, b) => a - b).flatMap((d) => dias[d].filter(Boolean).map((t, i) => ({ dia_n: d, ordem: i + 1, treino_id: t })));
      if (!n) { avisar('Dê um nome ao programa'); nome.focus(); return; }
      if (nomeRepetido(estado.programas, n, v.id)) { avisar('Já existe um programa com esse nome'); nome.focus(); return; }
      if (!l.length) { avisar('Coloque um treino em pelo menos um dia'); return; }
      const agora = new Date().toISOString(); const novo = { id: v.id || novoId(), nome: n, duracao: duracaoPorSemanas(semanas), registrado_em: agora, ritmos: v.ritmos || '', conta_de: contaDe };
      emLoteDe(() => {
        if (p) substituirVarios('Programas', [novo]); else registrar('Programas', novo);
        treinosDe(novo.id).forEach((x) => remover('ProgramasTreinos', x.id)); l.forEach((x) => registrar('ProgramasTreinos', Object.assign({ id: novoId(), programa_id: novo.id, registrado_em: agora }, x)));
      });
      fecharFolha(); salvou(p ? 'Programa salvo' : 'Programa criado'); if (!p) aplicarPrograma(novo);
    };
    c.appendChild(f);
  });
}
const treinosDe = (programaId) => estado.programasTreinos.filter((x) => x.programa_id === programaId);
const tirarPendentes = (id) => planosPendentes(hoje()).filter((p) => p.programa_id === id).forEach((p) => remover('TreinosPlanejados', p.id));
function pararPrograma(p) {
  if (!confirm('Parar "' + p.nome + '"? Os próximos treinos dele saem das tarefas. O programa continua salvo.')) return;
  emLoteDe(() => tirarPendentes(p.id)); fecharFolha(); salvou('Programa parado');
}

/* Aplicar: as semanas do programa se repetem pelo tempo escolhido. Tocar num dia troca o treino só nele. Dia que já passou não vira tarefa: dá para entrar num programa já começado. */
function aplicarPrograma(p) {
  const dur = duracaoDe(p), treinos = treinosDoPrograma(p.id);
  if (!treinos.length) { avisar('Coloque um treino neste programa antes de aplicar'); abrirPrograma(p); return; }
  const ajustes = {}; // dia -> [id do treino]
  let conflito = 'trocar', semanas = Math.max(dur.semanas, p.ritmos ? Math.min(MAX_SEMANAS, String(p.ritmos).split(',').length) : 1), aberta = -1;
  abrirFolha('Aplicar ' + p.nome, (c) => {
    const f = el('form', 'formulario'); f.noValidate = true; const duas = el('div', 'duas'); f.appendChild(duas);
    const inicio = campo(duas, 'Começa em', 'input', { type: 'date' }, hoje());
    const qtd = campo(duas, 'Por quantas semanas', 'select', { opcoes: Array.from({ length: MAX_SEMANAS }, (_, i) => String(i + 1)) }, String(semanas));
    const fim = campo(f, 'Último dia', 'input', { type: 'date' });
    const boxConf = el('div', 'campo-extra'); f.appendChild(boxConf); const txtConf = el('p', 'muted pequeno sem-margem'); boxConf.appendChild(txtConf);
    boxConf.appendChild(segmentado([['trocar', 'Trocar por este'], ['somar', 'Ficar com os dois']], conflito, (x) => { conflito = x; }));
    const previa = el('p', 'previa-meta'); f.appendChild(previa);
    const lista = el('div'); f.appendChild(lista);

    const primeiro = () => (p.conta_de === 'segunda' ? segundaDe(inicio.value) : inicio.value); const ultimo = () => somaDias(primeiro(), semanas * 7 - 1);
    const valido = () => ehDia(inicio.value) && ehDia(fim.value) && fim.value >= hoje() && inicio.value <= fim.value && fim.value <= ultimo();
    // os treinos de um dia; n = dias desde o primeiro
    const doDia = (n) => { const dia = somaDias(primeiro(), n); return ajustes[dia] || treinos.filter((x) => x.dia_n === (n % dur.dias) + 1).map((x) => x.treino_id); };
    const todos = () => { const l = []; for (let n = 0; n < semanas * 7; n++) { const dia = somaDias(primeiro(), n); if (dia >= inicio.value && dia <= fim.value) doDia(n).forEach((id, i) => l.push({ dia, ordem: i + 1, treino_id: id })); } return l; };
    const jaFeito = (x) => estado.planejados.some((y) => y.dia === x.dia && y.modelo_id === x.treino_id && treinoDoPlano(y));
    const criar = () => todos().filter((x) => x.dia >= hoje() && !jaFeito(x)); const emConflito = () => planosPendentes(inicio.value > hoje() ? inicio.value : hoje(), fim.value);

    function mudarDia(box, n, dia) {
      box.innerHTML = ''; const atual = doDia(n); const e = el('div', 'formulario campo-extra'); box.appendChild(e); e.appendChild(el('b', '', nomeDia(dia)));
      const op = [['', 'Descanso']].concat(estado.meusTreinos.slice().sort(porNome).map((m) => [m.id, m.nome]));
      const ts = [0, 1].filter((k) => !k || atual.length > 1).map((k) => campo(e, k ? 'E também' : 'Treino', 'select', { opcoes: op }, atual[k] || ''));
      const ok = el('button', 'cinza largo', 'Pronto'); ok.type = 'button'; e.appendChild(ok);
      ok.onclick = () => { ajustes[dia] = ts.map((t) => t.value).filter(Boolean); desenharSemanas(); };
    }
    function desenharSemanas() {
      lista.innerHTML = ''; atualizar(); if (!ehDia(inicio.value)) return;
      for (let s = 0; s < semanas; s++) {
        const de = somaDias(primeiro(), s * 7); const box = el('div', 'tr-sem'); const topo = el('div', 'tr-sem-topo'); box.appendChild(topo);
        const t = el('div', '', 'Semana ' + (s + 1)); t.appendChild(el('small', '', diaCurto(de) + ' a ' + diaCurto(somaDias(de, 6)))); topo.appendChild(t);
        const det = el('details'); det.open = aberta === s; det.appendChild(el('summary', '', 'Ver e ajustar os dias')); det.ontoggle = () => { if (det.open) aberta = s; else if (aberta === s) aberta = -1; }; box.appendChild(det);
        for (let n = s * 7; n < s * 7 + 7; n++) {
          const dia = somaDias(primeiro(), n), fora = dia < inicio.value || dia > fim.value, x = doDia(n); const linha = el('div'); det.appendChild(linha);
          const b = el('button', 'tr-sem-dia' + (fora || dia < hoje() ? ' passou' : '')); b.type = 'button'; b.disabled = fora; linha.appendChild(b);
          b.appendChild(el('span', '', NOMES_DIA[dataDe(dia).getDay()].slice(0, 3) + ', ' + diaCurto(dia)));
          b.appendChild(el('span', '', fora ? '—' : x.length ? x.map((id) => (modeloPorId(id) || {}).nome).join(' + ') : 'Descanso'));
          b.onclick = () => mudarDia(linha, n, dia);
        }
        lista.appendChild(box);
      }
    }
    function atualizar() {
      const bom = valido(), n = bom ? emConflito().length : 0; boxConf.classList.toggle('escondido', !n);
      if (n) txtConf.textContent = 'Já ' + (n === 1 ? 'há 1 treino planejado' : 'há ' + n + ' treinos planejados') + ' nesse período.';
      const total = bom ? todos().length : 0, vao = bom ? criar().length : 0;
      previa.textContent = !bom ? 'Confira as datas.' : 'De ' + nomeDia(inicio.value).toLowerCase() + ' até ' + nomeDia(fim.value).toLowerCase() + ': ' + plural(vao, 'treino', 'treinos') + ' nas tarefas do dia.' + (total > vao ? ' ' + plural(total - vao, 'já passou ou já foi feito', 'já passaram ou já foram feitos') + ' e não ' + (total - vao === 1 ? 'entra.' : 'entram.') : '');
    }
    const refazer = () => { if (ehDia(inicio.value)) { fim.value = ultimo(); fim.max = ultimo(); } desenharSemanas(); };
    inicio.onchange = refazer; qtd.onchange = () => { semanas = Number(qtd.value); refazer(); }; fim.onchange = desenharSemanas; refazer();
    const ok = el('button', 'primario largo', 'Aplicar'); ok.type = 'submit'; f.appendChild(ok); let enviado = false;
    f.onsubmit = (ev) => {
      ev.preventDefault(); if (enviado) return;
      if (!valido()) { avisar('O último dia fica entre hoje e o fim das semanas', 4000); fim.focus(); return; }
      const l = criar(); if (!l.length) { avisar('Nenhum treino de hoje em diante nesse período'); return; }
      enviado = true; const aplicacao = novoId(), agora = new Date().toISOString();
      emLoteDe(() => {
        if (conflito === 'trocar') emConflito().forEach((x) => remover('TreinosPlanejados', x.id));
        l.forEach((x) => registrar('TreinosPlanejados', { id: aplicacao + '@' + x.dia + '@' + x.ordem, dia: x.dia, modelo_id: x.treino_id, nome: modeloPorId(x.treino_id).nome, programa_id: p.id, programa: p.nome, registrado_em: agora, ritmo: '' }));
      });
      fecharFolha(); salvou('Programa aplicado');
    };
    c.appendChild(f);
  });
}
function desenharProgramasCad() {
  const box = $('tr-c-programas'); box.innerHTML = '';
  grupo(box, 'Programas', estado.programas.slice().sort(porNome).map((p) => {
    const atual = programaEmAndamento(p.id); const n = treinosDoPrograma(p.id).length;
    const li = linhaCadastro(p.nome, duracaoDe(p).nome + ' · ' + plural(n, 'treino', 'treinos') + (atual ? ' · em andamento até ' + diaCurto(atual.ate) : ''), () => abrirPrograma(p));
    const b = el('button', 'editar', 'Aplicar'); b.type = 'button'; b.setAttribute('aria-label', 'Aplicar ' + p.nome); b.onclick = (ev) => { ev.stopPropagation(); aplicarPrograma(p); }; li.lastChild.replaceWith(b); return li;
  }));
  if (!estado.programas.length) box.appendChild(el('p', 'muted pequeno nada-hoje', 'Nenhum programa ainda. Coloque os seus treinos nos dias da semana e escolha quando começar: eles vão para as tarefas do dia.'));
}

// ---------- Exemplo, só se a pessoa pedir. Os ids são fixos: pedir em dois aparelhos não cria dois ----------
function criarExemplo() {
  const agora = new Date().toISOString(); const ex = [['supino', 'Supino inclinado', 'Peitoral', 'Halteres', 12], ['remada', 'Remada curvada', 'Dorsal', 'Barra', 20], ['agachamento', 'Agachamento livre', 'Quadríceps', 'Barra', 30]];
  emLoteDe(() => {
    ex.forEach(([id, nome, g, equipamento]) => registrar('Exercicios', { id: 'exemplo-' + id, nome, grupo: g, equipamento, variacao: '', nivel: '', pegada: '', obs: '', favorito: '', registrado_em: agora }));
    registrar('MeusTreinos', { id: 'exemplo-treino', nome: 'Corpo inteiro (exemplo)', atividade: 'Musculação', minutos: 45, obs: '', registrado_em: agora });
    salvarExerciciosDe('exemplo-treino', ex.map(([id, nome, g, , carga_kg]) => ({ exercicio_id: 'exemplo-' + id, exercicio: nome, grupo: g, linhas: [{ tipo: 'trabalho', series: 3, repeticoes: 10, carga_kg }] })));
    registrar('Programas', { id: 'exemplo-programa', nome: 'Semana 1 (exemplo)', duracao: 'semana', registrado_em: agora });
    [1, 3, 5].forEach((dia_n) => registrar('ProgramasTreinos', { id: 'exemplo-dia-' + dia_n, programa_id: 'exemplo-programa', dia_n, ordem: 1, treino_id: 'exemplo-treino', registrado_em: agora }));
  });
  salvou('Exemplo criado'); irPara('tr-programas');
}
$('tr-exemplo').onclick = criarExemplo;
$('tr-novo-exercicio').onclick = () => abrirExercicio();
$('tr-novo-modelo').onclick = () => abrirModelo();
$('tr-novo-programa').onclick = () => abrirPrograma();
const TELAS_TREINO = { treino: desenharTreino, 'tr-exercicios': desenharExerciciosCad, 'tr-modelos': desenharModelosCad, 'tr-programas': desenharProgramasCad };
