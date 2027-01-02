/* Importar de um backup (Perfil): junta o que está no arquivo aos dados de agora. Restaurar, que troca tudo, fica no app.js.
 *
 * Aceita o backup do Gênese (.json ou .csv), o do app G/inga e o do app G+iro (.json ou .csv; com Google, eles só fazem .csv) e o do app G_rifo.
 * 1. lerParaImportar(txt): abre o arquivo e passa tudo para as abas do Gênese (o do G/inga é convertido por deGinga).
 * 2. planoDeImportacao(listas): compara com o que há aqui, por id. Entra o que falta; no que existe nos dois, vale o alterado por último.
 * 3. aplicarImportacao(plano): grava. Nada que só existe aqui é apagado, menos as séries de um treino que o arquivo atualiza.
 * Regras em docs/dados.md. Os arquivos dividem as mesmas variáveis e são carregados em ordem pelo index.html.
 */
'use strict';

// linhas que pertencem a outra e são refeitas junto com ela: entram só com o "pai", para não misturar duas versões dele
const FILHOS = { TreinosExercicios: { campo: 'pai_id', pais: ['MeusTreinos', 'Treinos'] }, ProgramasTreinos: { campo: 'programa_id', pais: ['Programas'] } };

// ---------- 1. Ler o arquivo ----------
// separa um .csv por ";" (ou outro separador) em linhas de células; aspas protegem ; e quebra de linha
function lerCsv(txt, sep = ';') {
  const linhas = []; let linha = [], cel = '', aspas = false;
  for (let i = 0; i < txt.length; i++) {
    const c = txt[i];
    if (aspas) { if (c !== '"') cel += c; else if (txt[i + 1] === '"') { cel += '"'; i++; } else aspas = false; }
    else if (c === '"') aspas = true;
    else if (c === sep) { linha.push(cel); cel = ''; }
    else if (c === '\n') { linha.push(cel.replace(/\r$/, '')); linhas.push(linha); linha = []; cel = ''; }
    else cel += c;
  }
  if (cel || linha.length) { linha.push(cel); linhas.push(linha); }
  return linhas;
}
// .csv dos apps da família: "App - backup de data", depois, para cada aba, [Aba], os títulos e as linhas. Devolve { app, dados } ou null
function abrirCsv(txt) {
  const linhas = lerCsv(txt.replace(/^\uFEFF/, '')); const inicio = /^(.+) - backup de /.exec((linhas[0] || [''])[0]); if (!inicio) return null;
  const dados = {}; let aba = null, titulos = null;
  linhas.slice(1).forEach((l) => {
    const nome = l.length === 1 && /^\[(.+)\]$/.exec(l[0]);
    if (nome) { aba = dados[nome[1]] = []; titulos = null; } else if (!aba || (l.length === 1 && !l[0])) return;
    else if (!titulos) titulos = l;
    else { const x = {}; titulos.forEach((c, i) => { x[c] = l[i]; }); aba.push(x); }
  });
  return { app: inicio[1] === 'Gênese' ? 'Guia' : inicio[1], dados };
}
const valorNumero = (v) => { const n = Number(String(v === undefined || v === null ? '' : v).replace(',', '.')); return String(v === undefined || v === null ? '' : v).trim() === '' || !isFinite(n) ? '' : n; };
// só as colunas conhecidas, cada uma no seu tipo
function itemLimpo(t, x) {
  const o = {}; TABELAS[t].forEach((c) => { o[c] = x[c] === undefined || x[c] === null || typeof x[c] === 'object' ? '' : x[c]; });
  (NUMEROS[t] || []).forEach((c) => { o[c] = valorNumero(o[c]); });
  (TEXTOS[t] || []).concat('id', 'registrado_em').forEach((c) => { o[c] = String(o[c]); });
  return o;
}
// uma lista por aba do Gênese, sem id repetido (vale o último)
function listasLimpas(dados) {
  const grifos = repositorio.arrumar(dados); const listas = {};
  Object.keys(TABELAS).forEach((t) => {
    const porId = {}; (Array.isArray(dados[t]) ? dados[t] : []).forEach((x) => { if (x && typeof x === 'object' && x.id) porId[x.id] = itemLimpo(t, x); });
    listas[t] = grifos[t] || Object.values(porId);
  });
  return listas;
}

// devolve { listas, origem, fora: [textos] } ou { erro }
async function lerParaImportar(txt) {
  let o = null; try { o = JSON.parse(txt); } catch (e) { o = abrirCsv(txt); }
  const app = o && o.dados && typeof o.dados === 'object' ? o.app : '';
  const quando = o && Date.parse(o.criado_em); const origem = (nome) => 'Backup do ' + nome + (quando ? ' de ' + new Date(quando).toLocaleDateString('pt-BR') : '');
  if (app === 'Grifo') return { listas: listasLimpas(o.dados), origem: origem('app G_rifo'), fora: [] };
  if (app === 'Ginga' || app === 'ShapeUp') { const g = deGinga(o.dados); return { listas: listasLimpas(g.dados), origem: origem('app G/inga'), fora: g.fora }; }
  if (app === 'Giro') return { listas: listasLimpas(deGiro(o.dados)), origem: origem('app G+iro'), fora: [] };
  if (app === 'Guia' && !o.formato) return { listas: listasLimpas(o.dados), origem: 'Cópia .csv do Gênese', fora: [] };
  const b = await window.GuiaBackup.ler(txt, TABELAS); // confere se o arquivo chegou inteiro
  return b.erro ? { erro: b.erro } : { listas: listasLimpas(b.listas), origem: origem('Gênese'), fora: [] };
}

// ---------- Backup do app G+iro: as abas são as mesmas; as preferências de lá não valem aqui ----------
function deGiro(d) {
  const r = {}; ['Contas', 'Cartoes', 'Categorias', 'Lancamentos', 'Faturas', 'Financiamentos'].forEach((t) => { r[t] = d[t]; });
  return r;
}

// ---------- Backup do app G/inga: outras abas e outras colunas ----------
function deGinga(d) {
  const lista = (t) => (Array.isArray(d[t]) ? d[t] : []).filter((x) => x && typeof x === 'object' && x.id);
  const comDia = (t) => lista(t).filter((x) => ehDia(String(x.dia))); const n = valorNumero; const fora = [];
  const nosso = (t, x) => listaDe(t).some((y) => y.id === x.id);
  const idsDe = (l) => { const r = {}; l.forEach((x) => { r[x.id] = 1; }); return r; };
  const s = { Agua: [], Treinos: [], MeusTreinos: [], Exercicios: [], TreinosExercicios: [], Suplementos: [], SuplementosDia: [], EstoqueSuplementos: [], Alimentos: [], Refeicoes: [], Sono: [], Perfil: [] };

  // quem usou os dois apps no mesmo dia pode ter anotado a mesma coisa nos dois: no dia que já tem água registrada aqui, fica a daqui
  const idsAgua = idsDe(lista('Agua')); const diasAgua = {}; estado.agua.forEach((x) => { if (!idsAgua[x.id]) diasAgua[x.dia] = 1; });
  s.Agua = comDia('Agua').filter((x) => nosso('Agua', x) || !diasAgua[x.dia]);
  const aguaFora = comDia('Agua').length - s.Agua.length;
  if (aguaFora) fora.push(plural(aguaFora, 'registro de água', 'registros de água') + ' de dias que já têm água aqui');

  // treinos: o mesmo cuidado, pelo dia e pela atividade
  const atividade = (x) => (ATIVIDADES[x.atividade] ? x.atividade : x.tipo === 'musculacao' ? 'Musculação' : 'Outro');
  const idsTreino = idsDe(lista('Treinos')); const jaTem = {}; estado.treinos.forEach((x) => { if (!idsTreino[x.id]) jaTem[x.dia + x.atividade] = 1; });
  const salvos = {}; lista('Meus Treinos').forEach((m) => { salvos[m.id] = m.nome; });
  s.Treinos = comDia('Treinos').filter((x) => nosso('Treinos', x) || !jaTem[x.dia + atividade(x)]).map((x) => Object.assign({}, x, {
    nome: salvos[x.treino_id] || '', atividade: atividade(x), kcal_estimada: x.kcal_estimada === 'sim' ? 'sim' : 'nao', modelo_id: salvos[x.treino_id] ? x.treino_id : '', plano_id: '',
  }));
  const treinosFora = comDia('Treinos').length - s.Treinos.length;
  if (treinosFora) fora.push(plural(treinosFora, 'treino', 'treinos') + ' de dias que já têm essa atividade aqui');
  s.MeusTreinos = lista('Meus Treinos').map((x) => Object.assign({}, x, { atividade: atividade(x) }));

  const series = {};
  lista('Treino Exercicios').forEach((x) => { (series[x.treino_id] = series[x.treino_id] || []).push(x); });
  Object.values(series).forEach((l) => {
    let item = 0, antes = null; // linhas seguidas do mesmo exercício são um exercício só
    l.sort((a, b) => n(a.ordem) - n(b.ordem)).forEach((x) => {
      const chave = (x.exercicio_id || '') + '|' + x.exercicio; if (chave !== antes) { item++; antes = chave; }
      s.TreinosExercicios.push(Object.assign({}, x, { pai_id: x.treino_id, item, grupo: x.grupo || '', tipo_serie: x.tipo_serie === 'aquecimento' ? 'aquecimento' : 'trabalho' }));
    });
  });
  // o G/inga já vem com centenas de exercícios e vários suplementos prontos (id "base-"): desses, só os que a pessoa usou ou marcou
  const usados = {}; lista('Treino Exercicios').forEach((x) => { usados[x.exercicio_id] = 1; });
  const meu = (x, uso) => !/^base-/.test(x.id) || uso[x.id] || x.favorito === 'sim';
  const nomes = {};
  s.Exercicios = lista('Cad Exercicios').filter((x) => meu(x, usados)).map((x) => {
    // lá o nome pode se repetir, com outra variação, equipamento ou pegada; aqui, não
    let nome = x.nome; const repetido = () => nomes[semAcento(nome)];
    if (repetido() && x.variacao && !semAcento(nome).includes(semAcento(x.variacao))) nome += ', ' + x.variacao;
    [x.equipamento, x.pegada && 'pegada ' + x.pegada].forEach((d) => { if (d && repetido()) nome += ' (' + String(d).toLowerCase() + ')'; });
    nomes[semAcento(nome)] = 1; return Object.assign({}, x, { nome });
  });

  // suplementos: lá a dose é em unidades de tantos mg; aqui, direto em gramas, cápsulas, comprimidos ou doses
  const tomados = {}; lista('Suplementos Dia').concat(lista('Estoque Suplementos')).forEach((x) => { tomados[x.suplemento_id] = 1; });
  const medida = {}; // id: [unidade, quanto vale uma unidade do G/inga]
  s.Suplementos = lista('Cad Suplementos').filter((x) => meu(x, tomados)).map((x) => {
    const forma = String(x.forma), mg = n(x.mg_unidade); const emGramas = forma === 'Pó' && mg >= 10;
    medida[x.id] = [emGramas ? 'g' : /^Cápsula/.test(forma) ? 'cápsula' : forma === 'Comprimido' ? 'comprimido' : 'dose', emGramas ? mg / 1000 : 1];
    return { id: x.id, nome: x.nome, dose: arred((n(x.unidades_dose) || 1) * medida[x.id][1]), unidade: medida[x.id][0], avisar_dias: AVISAR_DIAS, registrado_em: x.registrado_em };
  });
  const doses = {}; // aqui é uma marcação por dia: soma as do mesmo dia
  comDia('Suplementos Dia').filter((x) => medida[x.suplemento_id]).forEach((x) => {
    const id = x.suplemento_id + '@' + x.dia; const r = doses[id] = doses[id] || { id, suplemento_id: x.suplemento_id, dia: x.dia, quantidade: 0, registrado_em: '' };
    const [un, vale] = medida[x.suplemento_id]; r.quantidade = arred(r.quantidade + (un === 'g' && n(x.mg) ? n(x.mg) / 1000 : (n(x.unidades) || 1) * vale)); if (String(x.registrado_em) > r.registrado_em) r.registrado_em = String(x.registrado_em);
  });
  s.SuplementosDia = Object.values(doses);
  s.EstoqueSuplementos = lista('Estoque Suplementos').filter((x) => medida[x.suplemento_id] && (x.unidade === 'g') === (medida[x.suplemento_id][0] === 'g'));

  // refeições: o mesmo cuidado da água, pelo dia. Dos alimentos prontos de lá, que são os mesmos daqui, só os que a pessoa mudou
  const idsComida = idsDe(lista('Refeicoes')); const comDiaAqui = {}; estado.refeicoes.forEach((x) => { if (!idsComida[x.id]) comDiaAqui[x.dia] = 1; });
  s.Refeicoes = comDia('Refeicoes').filter((x) => nosso('Refeicoes', x) || !comDiaAqui[x.dia]);
  const comidaFora = comDia('Refeicoes').length - s.Refeicoes.length;
  if (comidaFora) fora.push(plural(comidaFora, 'alimento comido', 'alimentos comidos') + ' em dias que já têm refeição aqui');
  s.Alimentos = lista('Cad Alimentos').map((x) => Object.assign({}, x, { porcao_g: n(x.porcao_g) || n((/^\s*(\d+(?:[.,]\d+)?)\s*(?:g|gr|gramas?|ml)\b/i.exec(x.porcao) || [])[1]) })).filter((x) => {
    if (!(x.porcao_g > 0)) return false; // versão antiga, sem dizer para quantos gramas são os valores
    const pronto = ALIMENTOS_PRONTOS.find((a) => a.id === x.id);
    return !pronto || x.nome !== pronto.nome || n(x.porcao_g) !== 100 || NUTRIENTES.some(([c]) => n(x[c]) !== n(pronto[c]) && !(c === 'acucar_add_g' && n(x[c]) === ''));
  });

  s.Sono = comDia('Sono').map((x) => Object.assign({}, x, { id: 'sono@' + x.dia, minutos: Math.round(n(x.horas) * 60) || '' }));

  // perfil: o G/inga guarda a idade, não o nascimento, e não tem nome nem massa muscular. Ele só preenche dias sem perfil aqui,
  // e cada linha leva o que já se sabia naquele dia, para a mais recente não perder esses campos
  const porDia = {}; lista('Perfil').filter((x) => !isNaN(Date.parse(x.registrado_em))).sort((a, b) => (a.registrado_em < b.registrado_em ? -1 : 1)).forEach((x) => { porDia[iso(new Date(x.registrado_em))] = x; });
  Object.keys(porDia).filter((dia) => !estado.perfil.some((p) => p.dia === dia)).forEach((dia) => {
    const sabido = perfisEmOrdem().filter((p) => p.dia < dia).pop() || {}; const novo = Object.assign({}, sabido);
    Object.entries(porDia[dia]).forEach(([c, v]) => { if (v !== '' && v !== null && v !== undefined) novo[c] = v; });
    s.Perfil.push(Object.assign(novo, { id: 'perfil@' + dia, dia }));
  });

  const sem = [[['Alcool'], 'registro de bebida alcoólica', 'registros de bebida alcoólica']]
    .map(([t, um, varios]) => { const q = lista(t[0]).length; return q ? plural(q, um, varios) : ''; }).filter(Boolean);
  if (sem.length) fora.push(sem.join(' e ') + ' (sem lugar no Gênese por enquanto)');
  return { dados: s, fora };
}

// ---------- 2. Comparar ----------
/* O mesmo exercício, alimento ou suplemento pode ter sido cadastrado aqui e no arquivo, com ids diferentes. Os registros do arquivo
 * passam a apontar para o daqui, e o cadastro não se repete. Suplemento em outra medida não é o mesmo. */
function unirCadastros(listas) {
  const de = (t, igual) => {
    const noArquivo = {}; listas[t].forEach((x) => { noArquivo[x.id] = 1; }); const troca = {};
    listas[t] = listas[t].filter((x) => {
      if (listaDe(t).some((y) => y.id === x.id)) return true;
      const meu = listaDe(t).find((y) => !noArquivo[y.id] && semAcento(y.nome).trim() === semAcento(x.nome).trim() && (!igual || igual(x, y)));
      if (meu) troca[x.id] = meu.id; return !meu;
    });
    return troca;
  };
  const ex = de('Exercicios'), ali = de('Alimentos'); const sup = de('Suplementos', (x, y) => x.unidade === y.unidade);
  listas.TreinosExercicios.forEach((x) => { x.exercicio_id = ex[x.exercicio_id] || x.exercicio_id; });
  listas.Refeicoes.forEach((x) => { x.alimento_id = ali[x.alimento_id] || x.alimento_id; });
  listas.SuplementosDia.forEach((x) => { const id = sup[x.suplemento_id]; if (id) { x.suplemento_id = id; x.id = id + '@' + x.dia; } });
  listas.Metas.forEach((m) => { Object.keys(sup).forEach((id) => { if (m.fonte === FONTE_SUPLEMENTO + '.' + id) m.fonte = FONTE_SUPLEMENTO + '.' + sup[id]; }); });
  // o estoque daqui continua sendo o daqui: duas contagens misturadas não dariam um número certo
  listas.EstoqueSuplementos = listas.EstoqueSuplementos.filter((x) => !sup[x.suplemento_id] || !estado.estoqueSup.some((y) => y.suplemento_id === sup[x.suplemento_id]))
    .map((x) => Object.assign({}, x, { suplemento_id: sup[x.suplemento_id] || x.suplemento_id }));
}
// { Aba: { novos, trocar } }. Muda "listas"
function planoDeImportacao(listas) {
  unirCadastros(listas); const plano = {};
  Object.keys(TABELAS).forEach((t) => {
    const aqui = {}; listaDe(t).forEach((x) => { aqui[x.id] = x; });
    plano[t] = { novos: listas[t].filter((x) => !aqui[x.id]), trocar: listas[t].filter((x) => aqui[x.id] && x.registrado_em > String(aqui[x.id].registrado_em || '')) };
  });
  // escolha já feita aqui continua valendo
  plano.Preferencias = { novos: plano.Preferencias.novos.filter((x) => !estado.prefs.some((p) => p.chave === x.chave)), trocar: [] };
  // meta em andamento para a mesma coisa: fica a daqui, para a tarefa não aparecer duas vezes
  plano.Metas.novos = plano.Metas.novos.filter((m) => m.fim || !m.fonte || !estado.metas.some((x) => !x.fim && x.fonte === m.fonte && x.periodo === m.periodo));
  Object.keys(FILHOS).forEach((t) => {
    const { campo: c, pais } = FILHOS[t]; const vem = {}; pais.forEach((p) => plano[p].novos.concat(plano[p].trocar).forEach((x) => { vem[x.id] = 1; }));
    plano[t] = { novos: listas[t].filter((x) => vem[x[c]]), trocar: [], sair: listaDe(t).filter((x) => vem[x[c]]) };
  });
  return plano;
}

// ---------- 3. Gravar ----------
// devolve false se não coube no aparelho (sem conta, nada é mudado)
function aplicarImportacao(plano) {
  const copia = ehLocal() ? JSON.stringify(estado) : '';
  emLoteDe(() => Object.keys(plano).forEach((t) => {
    (plano[t].sair || []).forEach((x) => remover(t, x.id));
    substituirVarios(t, plano[t].trocar); plano[t].novos.forEach((x) => registrar(t, x));
  }));
  if (naoCoube && copia) { estado = JSON.parse(copia); salvarEstado(); return false; }
  if (plano.Perfil.novos.length || plano.Perfil.trocar.length) avisarModulos(); // metas que dependem do peso e da idade
  dadosProntos();
  return true;
}

// ---------- Tela ----------
function abrirImportar() {
  abrirFolha('Importar de um backup', (c) => {
    c.appendChild(el('p', 'muted', 'Escolha um backup do Gênese, do app G/inga, do app G+iro ou do app G_rifo. O que está nele se junta ao que você já tem aqui, sem repetir. No que existe nos dois, fica o que foi alterado por último.'));
    c.appendChild(el('p', 'muted pequeno', 'O que você apagou depois de fazer esse backup volta. Para poder desistir, faça um backup de hoje antes.'));
    const box = el('div'); box.setAttribute('role', 'status'); c.appendChild(box);
    const aberta = () => c.contains(box);
    const dizer = (txt, erro) => { box.innerHTML = ''; box.appendChild(el('p', 'msg' + (erro ? ' erro' : ''), txt)); };
    const arq = el('input'); arq.type = 'file'; arq.accept = '.json,.csv,application/json,text/csv'; arq.hidden = true; c.appendChild(arq);
    const ba = el('button', 'primario largo espaco-cima', 'Escolher o arquivo'); ba.type = 'button'; ba.id = 'im-escolher';
    ba.onclick = () => { arq.value = ''; arq.click(); }; c.appendChild(ba);

    function mostrarPlano(a) {
      const plano = planoDeImportacao(a.listas); let total = 0;
      box.innerHTML = ''; ba.className = 'link espaco-cima'; ba.textContent = 'Escolher outro arquivo';
      box.appendChild(el('b', '', a.origem)); const ul = el('ul', 'lista'); ul.id = 'im-lista'; box.appendChild(ul);
      Object.keys(NOMES_ABA).forEach((t) => {
        const q = plano[t].novos.length, m = plano[t].trocar.length; if (!q && !m) return; total += q + m;
        const li = el('li'); const tx = el('div', 'item-txt'); tx.appendChild(el('span', 'ml', NOMES_ABA[t]));
        tx.appendChild(el('small', '', [q ? 'entram: ' + q : '', m ? 'atualizados: ' + m : ''].filter(Boolean).join(' · '))); li.appendChild(tx); ul.appendChild(li);
      });
      if (!total) box.appendChild(el('p', '', 'Nada novo para importar.'));
      if (a.fora.length) box.appendChild(el('p', 'muted pequeno', 'Ficam de fora: ' + a.fora.join('; ') + '.'));
      if (plano.Suplementos.novos.some((s) => !plano.Metas.novos.some((m) => m.fonte === fonteDoSup(s) && !m.fim))) box.appendChild(el('p', 'muted pequeno', 'Os suplementos entram como parados. Em Suplementação, toque no que você ainda toma e em "Voltar a tomar".'));
      const b = el('button', 'primario largo espaco-cima', 'Importar'); b.type = 'button'; b.id = 'im-importar'; b.disabled = !total; box.appendChild(b);
      b.onclick = () => {
        if (!aplicarImportacao(plano)) { dizer('Não coube no espaço deste navegador. Nada foi importado.', true); return; }
        fecharFolha(); desenhar(); salvou(plural(total, 'registro importado', 'registros importados'));
      };
    }
    arq.onchange = async () => {
      const f = arq.files[0]; if (!f) return;
      const txt = await f.text();
      // Google: compara com o que está mesmo na planilha, porque outro aparelho pode já ter importado
      if (ehGoogle()) { ba.disabled = true; dizer('Conferindo a planilha no Drive…'); }
      const emDia = await planilhaEmDia(); if (!aberta()) return;
      ba.disabled = false;
      if (!emDia) { dizer('Não consegui conferir a planilha no Drive. Nada foi mudado. Feche esta janela, espere o app sincronizar e tente de novo.', true); return; }
      const a = await lerParaImportar(txt); if (!aberta()) return;
      if (a.erro) dizer(a.erro, true); else mostrarPlano(a);
    };
  });
}
$('btn-importar').onclick = abrirImportar;
