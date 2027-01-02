/* Nutrição (módulo G)omo): as refeições do dia, o que elas somam e as metas de proteína e fibra.
 *
 * Cada linha da aba Refeicoes é um alimento comido numa refeição, com os nutrientes já calculados: mudar o cadastro depois
 * não muda o passado. Refeição não tem cadastro: é só o nome, na linha. Alimentos e busca: modulos/gomo-alimentos.js.
 * As metas são metas comuns, nunca tarefas da pessoa. A pessoa cria as de METAS_LIVRES (calorias, açúcar…). Proteína e fibra nascem sozinhas no primeiro alimento
 * registrado e acompanham o Perfil, menos quando a pessoa escolheu outro valor. Regras e estudos: nucleo/fontes.js.
 * O app G/inga, que continua à parte, não é lido nem alterado.
 *
 * Os arquivos dividem as mesmas variáveis e são carregados em ordem pelo index.html.
 */
'use strict';

const REFEICOES = ['Café da manhã', 'Lanche da manhã', 'Almoço', 'Lanche da tarde', 'Pré-treino', 'Pós-treino', 'Jantar', 'Ceia']; // a ordem é a da tela
const PROTEINA_POR_KG = 1.6;
const ATIVIDADE_DO_DIA = 1.2; // gasto parado × 1,2 = o dia fora do treino, como no app G/inga
diaTela.nutricao = hoje();

const umaCasa = (n) => Math.round(Number(n) * 10 + 1e-6) / 10;
const gr = (n) => textoNumero(n >= 100 ? Math.round(n) : umaCasa(n)) + ' g';
const kcal = (n) => textoNumero(Math.round(n)) + ' kcal';
const comidoNoDia = (dia) => estado.refeicoes.filter((x) => x.dia === dia);
const somaNutri = (linhas) => { const t = { n: linhas.length }; NUTRIENTES.forEach(([c]) => { t[c] = arred(linhas.reduce((s, x) => s + (Number(x[c]) || 0), 0)); }); return t; };
const ordemRefeicao = (n) => { const i = REFEICOES.indexOf(n); return i < 0 ? REFEICOES.length : i; };
// refeições de um dia, na ordem da tela: [[nome, linhas]]
function refeicoesDoDia(dia) {
  const r = new Map(); comidoNoDia(dia).sort((a, b) => (a.registrado_em < b.registrado_em ? -1 : 1)).forEach((x) => { if (!r.has(x.refeicao)) r.set(x.refeicao, []); r.get(x.refeicao).push(x); });
  return [...r].sort((a, b) => ordemRefeicao(a[0]) - ordemRefeicao(b[0]));
}
// gasto estimado do dia, ou 0 se faltar dado no Perfil (basalNoDia: ginga-calorias.js)
const caloriasDeTreino = (dia) => estado.treinos.filter((t) => t.dia === dia).reduce((s, t) => s + (Number(t.kcal_ativas) || 0), 0);
function gastoDoDia(dia) { const b = basalNoDia(dia); return b ? Math.round(b * ATIVIDADE_DO_DIA + caloriasDeTreino(dia)) : 0; }

// ---------- Metas ----------
const proteinaPorKg = () => { const n = Number(pref('proteina_gkg', '')); return n >= 0.5 && n <= 4 ? n : PROTEINA_POR_KG; };
const fibraRecomendada = () => { const p = perfilAtual(), idade = idadeEm(hoje()); if (!p || !p.sexo) return 25; return p.sexo === 'Feminino' ? (idade > 50 ? 21 : 25) : (idade > 50 ? 30 : 38); };
/* recomendada() = o alvo pela regra (0 = falta o peso). pref = 'auto' (segue a regra) | 'minha' (a pessoa escolheu) */
const METAS_NUTRI = [
  { fonte: 'gomo.proteina', titulo: 'Proteína', campo: 'proteina_g', pref: 'proteina_meta', faixa: [10, 500], recomendada: () => Math.round(pesoNoDia(hoje()) * proteinaPorKg()) }, // fonte: gravada nas metas, não mudar
  { fonte: 'gomo.fibra', titulo: 'Fibra', campo: 'fibra_g', pref: 'fibra_meta', faixa: [5, 100], recomendada: fibraRecomendada },
];
const metaNutriAtual = (d) => metasAtuais().find((m) => m.fonte === d.fonte);
const metaNutriNoDia = (d, dia) => metasDoDia(dia, 'gomo').find((x) => x.m.fonte === d.fonte);
function acertarMetasDeNutricao() {
  if (!estado.refeicoes.length) return; // quem não usa a Nutrição não ganha metas dela
  METAS_NUTRI.forEach((d) => {
    const alvo = d.recomendada(); if (!alvo) return;
    const atual = metaNutriAtual(d), modo = pref(d.pref, ''), agora = new Date().toISOString();
    if (!atual) {
      if (modo || estado.metas.some((m) => m.fonte === d.fonte)) return; // a pessoa apagou ou encerrou: não volta sozinha
      salvarMeta({ id: novoId(), titulo: d.titulo, modulo: 'gomo', fonte: d.fonte, tipo: 'quantidade', periodo: 'dia', alvo, unidade: 'g', dias_semana: '', inicio: hoje(), fim: '', seguinte: '', registrado_em: agora });
      definirPref(d.pref, 'auto');
    } else if (modo === 'auto' && Number(atual.alvo) !== alvo) salvarMeta(Object.assign({}, atual, { alvo, registrado_em: agora }), atual);
  });
}
// no cadastro da meta: mostra a conta, com os gramas por quilo ajustáveis na proteína
function sugerirNutri(d, box, nova, definir) {
  const proteina = d.campo === 'proteina_g', peso = pesoNoDia(hoje()); let porKg = null;
  const regra = () => (proteina ? Math.round(peso * (lerNumero(porKg.value) || 0)) : d.recomendada());
  const fixar = (v) => { if (pref(d.pref, '') !== v) definirPref(d.pref, v); };
  if (proteina && !peso) {
    box.appendChild(el('p', 'muted pequeno dica-campo', 'Com o seu peso no Perfil, o app calcula a meta.'));
    const b = el('button', 'link', 'Preencher meu perfil'); b.type = 'button'; b.onclick = abrirPerfil; box.appendChild(b); return () => fixar('minha');
  }
  if (proteina) {
    porKg = campo(box, 'Gramas por quilo do seu peso', 'input', { inputmode: 'decimal', autocomplete: 'off' }, textoNumero(proteinaPorKg()));
    porKg.oninput = () => { if (regra()) definir(regra()); };
    box.appendChild(el('p', 'muted pequeno dica-campo', 'O padrão é 1,6 g por quilo, para quem treina. Com ' + textoNumero(peso) + ' kg, dá ' + Math.round(peso * PROTEINA_POR_KG) + ' g. Se o peso mudar, a meta acompanha. Você também pode digitar outro valor, e aí ela não muda sozinha.'));
  } else {
    box.appendChild(el('p', 'muted pequeno dica-campo', 'Recomendada para você: ' + regra() + ' g por dia, pela idade e pelo sexo do Perfil.'));
    const b = el('button', 'link', 'Usar a recomendada'); b.type = 'button'; b.onclick = () => definir(regra()); box.appendChild(b);
  }
  if (nova) definir(regra());
  return (alvo) => {
    const segue = Number(alvo) === regra(); fixar(segue ? 'auto' : 'minha');
    if (proteina && segue && lerNumero(porKg.value) !== proteinaPorKg()) definirPref('proteina_gkg', lerNumero(porKg.value));
  };
}
const metasDeNutricao = () => METAS_NUTRI.map((d) => ({
  fonte: d.fonte, titulo: d.titulo, tipo: 'quantidade', unidade: 'g', periodos: ['dia'], faixa: d.faixa, unica: true, tela: 'nutricao',
  origem: () => (pref(d.pref, '') !== 'auto' ? '' : d.campo === 'proteina_g' ? 'Calculada pelo seu peso' : 'Calculada pela sua idade e sexo'),
  registros: () => estado.refeicoes.filter((x) => Number(x[d.campo]) > 0).map((x) => ({ dia: x.dia, valor: Number(x[d.campo]), registrado_em: x.registrado_em })),
  sugerir: (box, nova, definir) => sugerirNutri(d, box, nova, definir),
  abrir: abrirNutricaoNoDia,
}));
const abrirNutricaoNoDia = (dia) => { irPara('nutricao'); diaTela.nutricao = dia; desenhar(); };

/* Metas que só existem se a pessoa criar: não passar de um valor ou chegar a ele. Só por dia: numa semana com dias sem registro,
 * o total ficaria abaixo do limite sem dizer nada. Registro com 0 também conta, porque prova que o dia foi anotado. */
const METAS_LIVRES = [
  { fonte: 'gomo.acucar', titulo: 'Açúcar adicionado', campo: 'acucar_add_g', unidade: 'g', sentidos: ['max'], faixa: [1, 500], sugerir: sugerirAcucar, porRefeicao: true },
  { fonte: 'gomo.carboidrato', titulo: 'Carboidrato', campo: 'carbo_g', unidade: 'g', sentidos: ['max', 'min'], faixa: [5, 1500], porRefeicao: true },
  { fonte: 'gomo.gordura', titulo: 'Gordura', campo: 'gordura_g', unidade: 'g', sentidos: ['max', 'min'], faixa: [5, 500], porRefeicao: true },
];
const nomesDeRefeicao = () => REFEICOES.concat([...new Set(estado.refeicoes.map((x) => x.refeicao))].filter((n) => !REFEICOES.includes(n)));
const metasLivresDeNutricao = () => METAS_LIVRES.map((d) => Object.assign({
  fonte: d.fonte, titulo: d.titulo, tipo: 'quantidade', unidade: d.unidade, periodos: ['dia'], faixa: d.faixa, sentidos: d.sentidos, tela: 'nutricao',
  registros: () => estado.refeicoes.map((x) => ({ dia: x.dia, valor: Number(x[d.campo]) || 0, registrado_em: x.registrado_em, grupo: x.refeicao })), abrir: abrirNutricaoNoDia,
}, d.sugerir ? { sugerir: d.sugerir } : {}, d.porRefeicao ? { filtro: { nome: 'Refeições', opcoes: () => nomesDeRefeicao().map((n) => [n, n]) } } : {}));

/* Meta de calorias: uma por vez, em três tipos. Cada um é uma fonte, e trocar de tipo continua a meta (seguinte), sem mexer no passado:
 *   gomo.calorias          alvo = o valor que a pessoa escolheu (no máximo ou chegar a)
 *   gomo.calorias.media    no máximo o gasto médio, com a média de calorias dos treinos dos últimos 28 dias
 *   gomo.calorias.deficit  alvo = o déficit; o máximo de cada dia é o gasto dele (com os treinos registrados) menos o déficit
 * Nos dois últimos o máximo é calculado dia a dia (alvoNoDia, em nucleo/metas.js). Regras em nucleo/fontes.js. */
const CALORIAS_MINIMAS = 800, DEFICIT = [50, 1000], DIAS_DA_MEDIA = 28;
function gastoMedio(dia) {
  const b = basalNoDia(dia); if (!b) return 0;
  const antes = estado.treinos.filter((t) => t.dia < dia); let n = 0, soma = 0;
  if (antes.length) {
    const primeiro = antes.reduce((m, t) => (t.dia < m ? t.dia : m), dia); // quem começou há pouco não divide por 28; com menos de uma semana, divide por 7
    for (let d = somaDias(dia, -1); n < DIAS_DA_MEDIA && d >= primeiro; d = somaDias(d, -1)) { soma += caloriasDeTreino(d); n++; }
  }
  return Math.round((b * ATIVIDADE_DO_DIA + soma / Math.max(7, n)) / 10) * 10;
}
const TIPOS_DE_CALORIAS = {
  'gomo.calorias': { botao: 'Meu valor' },
  'gomo.calorias.media': { botao: 'Gasto médio', alvoNoDia: (m, dia) => gastoMedio(dia), descrever: () => 'No máximo o seu gasto médio' },
  'gomo.calorias.deficit': { botao: 'Déficit', alvoNoDia: (m, dia) => { const g = gastoDoDia(dia); return g ? Math.max(CALORIAS_MINIMAS, g - Number(m.alvo)) : 0; }, descrever: (m) => 'Déficit de ' + kcal(m.alvo) + ' por dia' },
};
const metaDeCaloriasAtual = () => metasAtuais().find((m) => TIPOS_DE_CALORIAS[m.fonte]);
const metasDeCalorias = () => Object.keys(TIPOS_DE_CALORIAS).map((fonte, i) => Object.assign({
  fonte, titulo: 'Calorias', tipo: 'quantidade', unidade: 'kcal', periodos: ['dia'], sentidos: ['max', 'min'], tela: 'nutricao', oculta: i > 0, unica: true,
  registros: () => estado.refeicoes.map((x) => ({ dia: x.dia, valor: Number(x.kcal) || 0, registrado_em: x.registrado_em })), abrir: abrirNutricaoNoDia,
  origem: () => (i === 1 ? 'Calculada pelo Perfil e pelos treinos dos últimos ' + DIAS_DA_MEDIA + ' dias' : i === 2 ? 'O máximo sobe nos dias de treino' : ''),
  criar: () => abrirMetaDeCalorias(metaDeCaloriasAtual()), editar: (m) => abrirMetaDeCalorias(m),
}, TIPOS_DE_CALORIAS[fonte].alvoNoDia ? { alvoNoDia: TIPOS_DE_CALORIAS[fonte].alvoNoDia, descrever: TIPOS_DE_CALORIAS[fonte].descrever } : {}));
function abrirMetaDeCalorias(atual) {
  let fonte = atual ? atual.fonte : 'gomo.calorias', sentido = atual ? atual.sentido || '' : 'max'; let dias = atual && atual.dias_semana ? String(atual.dias_semana).split(',') : SEMANA.map(([v]) => v);
  const valor = { 'gomo.calorias': fonte === 'gomo.calorias' && atual ? textoNumero(atual.alvo) : '', 'gomo.calorias.deficit': fonte === 'gomo.calorias.deficit' ? textoNumero(atual.alvo) : '' };
  const h = hoje(), basal = Math.round(basalNoDia(h)), gasto = gastoDoDia(h), treino = Math.round(caloriasDeTreino(h));
  abrirFolha(atual ? 'Meta de calorias' : 'Nova meta de calorias', (c) => {
    const f = el('form', 'formulario'); f.noValidate = true;
    const tipos = segmentado(Object.entries(TIPOS_DE_CALORIAS).map(([v, t]) => [v, t.botao]), fonte, (v) => { fonte = v; montar(); }); tipos.classList.add('tres'); f.appendChild(tipos);
    const box = el('div', 'formulario'); f.appendChild(box); let q = null; const previa = el('p', 'previa-meta'); previa.setAttribute('role', 'status');
    const prever = () => {
      const v = q ? lerQtd(q.value) : 0; if (q) valor[fonte] = q.value; let t = '';
      if (fonte === 'gomo.calorias') t = !v ? 'Coloque quantas calorias por dia.' : sentido === 'max' ? 'Cumprida quando o dia termina sem passar de ' + kcal(v) + '.' : 'Cumprida quando você chega a ' + kcal(v) + ' no dia.';
      else if (!basal) t = 'Falta preencher o Perfil.';
      else if (fonte === 'gomo.calorias.media') t = 'Hoje, no máximo ' + kcal(gastoMedio(h)) + '. O valor acompanha o seu peso e os seus treinos.';
      else if (!v) t = 'Coloque de quanto é o déficit.';
      else {
        const max = Math.max(CALORIAS_MINIMAS, gasto - v), sem = Math.round(basal * ATIVIDADE_DO_DIA) - v;
        t = 'Hoje: gasto de ' + kcal(gasto) + (treino ? ', com ' + kcal(treino) + ' de treino' : '') + ', menos ' + kcal(v) + ' = no máximo ' + kcal(max) + '. Cada treino registrado aumenta o máximo do dia.'
          + (sem < CALORIAS_MINIMAS ? ' O app não deixa o máximo ficar abaixo de ' + kcal(CALORIAS_MINIMAS) + '.' : '') + (sem < basal ? ' Num dia sem treino, fica abaixo do seu gasto em repouso (' + kcal(basal) + '): vale combinar com um nutricionista.' : '');
      }
      previa.textContent = t;
    };
    function montar() {
      box.innerHTML = ''; q = null;
      const num = (rotulo, ex) => { q = campo(box, rotulo, 'input', { inputmode: 'numeric', autocomplete: 'off', placeholder: ex }, valor[fonte]); q.oninput = prever; };
      if (fonte === 'gomo.calorias') {
        box.appendChild(segmentado([['', 'Chegar a'], ['max', 'No máximo']], sentido, (v) => { sentido = v; prever(); })); num('Calorias por dia (kcal)', 'ex.: 2.000');
        if (basal) box.appendChild(el('p', 'muted pequeno dica-campo', 'Para comparar: seu gasto médio estimado é de ' + kcal(gastoMedio(h)) + ' por dia.'));
      } else if (!basal) {
        box.appendChild(el('p', 'muted', 'Esta meta usa o seu gasto, que depende de peso, altura, nascimento e sexo.')); const b = el('button', 'link', 'Preencher meu perfil'); b.type = 'button'; b.onclick = abrirPerfil; box.appendChild(b);
      } else if (fonte === 'gomo.calorias.media') box.appendChild(el('p', 'muted pequeno dica-campo', 'É o gasto do seu dia mais a média de calorias dos treinos dos últimos ' + DIAS_DA_MEDIA + ' dias. O máximo é quase o mesmo todo dia, com ou sem treino.'));
      else num('Déficit por dia (kcal)', 'ex.: 300');
      prever();
    }
    f.appendChild(el('span', 'rot-campo', 'Em quais dias')); const esc = el('div', 'escolhas dias-semana'); f.appendChild(esc);
    SEMANA.forEach(([v, n]) => { const b = el('button', '', n); b.type = 'button'; b.setAttribute('aria-pressed', String(dias.includes(v))); b.onclick = () => { dias = dias.includes(v) ? dias.filter((d) => d !== v) : dias.concat(v); b.setAttribute('aria-pressed', String(dias.includes(v))); }; esc.appendChild(b); });
    f.appendChild(previa); montar();
    if (atual) {
      f.appendChild(el('p', 'muted pequeno', 'A mudança vale de hoje em diante. O que já passou fica como estava.'));
      const enc = el('button', 'link', 'Encerrar a meta e guardar o histórico'); enc.type = 'button'; enc.onclick = () => { if (!confirm('Encerrar a meta de calorias? O histórico continua guardado.')) return; encerrarMeta(atual); fecharFolha(); salvou('Meta encerrada'); }; f.appendChild(enc);
    }
    botoesForm(f, !!atual, () => { if (!confirm('Apagar a meta de calorias? O XP que você já ganhou continua.')) return; remover('Metas', atual.id); fecharFolha(); salvou('Meta apagada'); });
    f.onsubmit = (ev) => {
      ev.preventDefault(); const v = q ? lerQtd(q.value) : gastoMedio(h); const recusar = (t) => { avisar(t, 4000); if (q) q.focus(); };
      if (fonte !== 'gomo.calorias' && !basal) { avisar('Preencha o Perfil primeiro'); return; }
      if (fonte === 'gomo.calorias' && !(v >= CALORIAS_MINIMAS && v <= 10000)) { recusar('Coloque entre ' + kcal(CALORIAS_MINIMAS) + ' e ' + kcal(10000)); return; }
      if (fonte === 'gomo.calorias.deficit' && !(v >= DEFICIT[0] && v <= DEFICIT[1])) { recusar('Coloque um déficit entre ' + DEFICIT[0] + ' e ' + kcal(DEFICIT[1])); return; }
      if (!dias.length) { avisar('Escolha pelo menos um dia da semana'); return; }
      salvarMeta({ id: atual ? atual.id : novoId(), titulo: atual ? atual.titulo : 'Calorias', modulo: 'gomo', fonte, tipo: 'quantidade', periodo: 'dia', alvo: Math.round(v), unidade: 'kcal', dias_semana: dias.length === 7 ? '' : dias.slice().sort().join(','),
        inicio: atual ? atual.inicio : h, fim: '', seguinte: '', registrado_em: new Date().toISOString(), medida: '', filtro: '', sentido: fonte === 'gomo.calorias' ? sentido : 'max' }, atual);
      fecharFolha(); salvou(atual ? 'Meta salva' : 'Meta criada');
    };
    c.appendChild(f);
  });
}
// gasto de um dia sem treino, para servir de referência
const gastoSemTreino = () => Math.round(basalNoDia(hoje()) * ATIVIDADE_DO_DIA);
function sugerirAcucar(box, nova, definir) {
  const g = Math.round(gastoSemTreino() * 0.1 / 4); // 10% das calorias; 1 g de açúcar tem 4 kcal
  box.appendChild(el('p', 'muted pequeno dica-campo', (g ? 'A OMS recomenda menos de 10% das calorias do dia. Pelo seu gasto estimado, dá cerca de ' + g + ' g. ' : '') + 'Alimento sem essa informação conta como zero.'));
  if (g && nova) definir(g);
}

// ---------- Registrar ----------
function gravarComida(linhas, trocar) {
  emLoteDe(() => { if (trocar) substituirVarios('Refeicoes', linhas); else linhas.forEach((x) => registrar('Refeicoes', x)); acertarMetasDeNutricao(); });
}
// a refeição mais provável pela hora; num dia passado, a primeira que ainda falta
function refeicaoDaVez(dia) {
  const feitas = refeicoesDoDia(dia).map((r) => r[0]);
  if (dia !== hoje()) return ['Café da manhã', 'Almoço', 'Jantar'].find((n) => !feitas.includes(n)) || 'Ceia';
  const h = new Date().getHours(); return h < 5 ? 'Ceia' : h < 10 ? 'Café da manhã' : h < 12 ? 'Lanche da manhã' : h < 15 ? 'Almoço' : h < 18 ? 'Lanche da tarde' : h < 22 ? 'Jantar' : 'Ceia';
}
// a última vez que esta refeição foi registrada antes do dia, para repetir
function refeicaoAnterior(nome, dia) {
  const l = estado.refeicoes.filter((x) => x.refeicao === nome && x.dia < dia); if (!l.length) return null;
  const d = l.reduce((m, x) => (x.dia > m ? x.dia : m), ''); return { dia: d, linhas: l.filter((x) => x.dia === d).sort((a, b) => (a.registrado_em < b.registrado_em ? -1 : 1)) };
}
function repetirRefeicao(nome, dia, antes) {
  const t = Date.now(); // um milésimo entre as linhas mantém a ordem
  gravarComida(antes.linhas.map((x, i) => Object.assign({}, x, { id: novoId(), dia, registrado_em: new Date(t + i).toISOString() })));
  fecharFolha(); salvou(nome + ': ' + plural(antes.linhas.length, 'alimento', 'alimentos'));
}
// escolher o alimento. Sem nome, a refeição é a da hora e dá para trocar
function abrirComida(nome, dia) {
  let refeicao = nome || refeicaoDaVez(dia);
  abrirFolha('Registrar alimento' + (dia === hoje() ? '' : ' · ' + diaCurto(dia)), (c) => {
    const f = el('div', 'formulario'); c.appendChild(f);
    const outras = [...new Set(estado.refeicoes.map((x) => x.refeicao))].filter((n) => !REFEICOES.includes(n)); if (!REFEICOES.includes(refeicao) && !outras.includes(refeicao)) outras.push(refeicao);
    const sel = campo(f, 'Refeição', 'select', { opcoes: REFEICOES.concat(outras, [['+', 'Outra…']]) }, refeicao);
    const outra = campo(f, 'Nome da refeição', 'input', { maxlength: 30, autocomplete: 'off', placeholder: 'ex.: Lanche da noite' }); outra.parentNode.classList.add('escondido');
    const rep = el('div'); c.appendChild(rep);
    const verRepetir = () => {
      rep.innerHTML = ''; const a = sel.value !== '+' && !comidoNoDia(dia).some((x) => x.refeicao === refeicao) && refeicaoAnterior(refeicao, dia); if (!a) return;
      const b = el('button', 'cinza nt-repetir'); b.type = 'button'; b.appendChild(el('b', '', 'Repetir de ' + (a.dia === somaDias(hoje(), -1) ? 'ontem' : diaCurto(a.dia)) + ' · ' + kcal(somaNutri(a.linhas).kcal)));
      b.appendChild(el('small', '', a.linhas.map((x) => x.alimento.split(',')[0]).join(', '))); b.onclick = () => repetirRefeicao(refeicao, dia, a); rep.appendChild(b);
    };
    sel.onchange = () => { const nova = sel.value === '+'; outra.parentNode.classList.toggle('escondido', !nova); if (nova) outra.focus(); else refeicao = sel.value; verRepetir(); };
    verRepetir();
    const escolher = (a) => {
      if (sel.value === '+') { refeicao = outra.value.trim().replace(/\s+/g, ' '); if (!refeicao) { avisar('Dê um nome à refeição'); outra.focus(); return; } }
      abrirQuantidade({ alimento: a, refeicao, dia });
    };
    const ultimo = {}; estado.refeicoes.forEach((x) => { if (!(ultimo[x.alimento_id] > x.registrado_em)) ultimo[x.alimento_id] = x.registrado_em; });
    listaDeAlimentos(c, escolher, {
      marmitas: (busca) => marmitasEmOrdem().filter((m) => achaAlimento(m, busca)).map((m) => { const a = comoAlimento(m); return linhaCadastro(m.nome, textoEstoque(estoqueDaMarmita(m)) + ' · ' + kcal(a.kcal) + ' · ' + gr(a.proteina_g) + ' de proteína', () => escolher(a)); }),
      antes: (busca) => [['Usados há pouco', todosOsAlimentos().filter((a) => ultimo[a.id] && achaAlimento(a, busca)).sort((a, b) => (ultimo[a.id] < ultimo[b.id] ? 1 : -1)).slice(0, 8).map((a) => linhaAlimento(a, () => escolher(a)))]],
      vazio: (busca) => {
        const box = el('div', 'nt-sem'); box.appendChild(el('p', 'muted', 'Não achei "' + busca + '". Cadastre com os números do rótulo:'));
        const b = el('button', 'primario largo', 'Cadastrar ' + busca); b.type = 'button'; b.onclick = () => abrirAlimento(null, escolher, busca.charAt(0).toUpperCase() + busca.slice(1)); box.appendChild(b); return box;
      },
    });
  });
}
/* Quanto comeu. o = { alimento, refeicao, dia } para registrar ou { linha } para mudar.
 * Ao mudar, os valores por grama são os da época, não os do cadastro. */
function abrirQuantidade(o) {
  const x = o.linha, a = x ? alimentoPorId(x.alimento_id) || marmitaPorId(x.alimento_id) : o.alimento; let nome = x ? x.alimento : a.nome, refeicao = x ? x.refeicao : o.refeicao, dia = x ? x.dia : o.dia;
  const pg = {}; NUTRIENTES.forEach(([c]) => { pg[c] = x ? (Number(x.gramas) > 0 ? (Number(x[c]) || 0) / Number(x.gramas) : 0) : porGrama(a, c); });
  const semAdicionado = semValor(x ? x.acucar_add_g : a.acucar_add_g);
  const antes = x || estado.refeicoes.filter((r) => r.alimento_id === a.id).sort((p, q) => (p.registrado_em < q.registrado_em ? 1 : -1))[0]; // sugere a última quantidade
  const med = a && Number(a.medida_g) > 0 ? a : null; let emMedida = !!med && (!antes || Math.abs(Number(antes.gramas) / med.medida_g * 2 % 1) < 1e-6);
  const gramas0 = antes ? Number(antes.gramas) : med ? Number(med.medida_g) : 0;
  const noCampo = (g) => (g ? String(emMedida ? arred(g / med.medida_g) : g).replace('.', ',') : '');
  abrirFolha(refeicao + (dia === hoje() ? '' : ' · ' + diaCurto(dia)), (c) => {
    const f = el('form', 'formulario'); f.noValidate = true; f.appendChild(el('b', 'nt-nome', nome));
    const ler = () => { const n = lerNumero(semMilhar(q.value)); return umaCasa(emMedida ? n * med.medida_g : n); };
    if (o.escolherRefeicao) { const s = campo(f, 'Refeição', 'select', { opcoes: nomesDeRefeicao() }, refeicao); s.onchange = () => { refeicao = s.value; $('folha-titulo').textContent = refeicao; }; }
    if (med) f.appendChild(segmentado([['m', med.medida.charAt(0).toUpperCase() + med.medida.slice(1) + ' (' + textoNumero(med.medida_g) + ' g)'], ['g', 'Gramas']], emMedida ? 'm' : 'g', (v) => { const g = ler(); emMedida = v === 'm'; q.value = noCampo(g); rotular(); botoes(); }));
    const q = campo(f, 'Quantidade', 'input', { inputmode: 'decimal', autocomplete: 'off', placeholder: '0' }, noCampo(gramas0)); const rotulo = q.parentNode.firstChild;
    const rotular = () => { rotulo.textContent = emMedida ? 'Quantas (' + med.medida + ')' : 'Quantidade (g)'; };
    const soma = el('div', 'botoes'); f.appendChild(soma);
    const botoes = () => {
      soma.innerHTML = '';
      (emMedida ? [0.5, 1, 2] : [5, 10, 30, 50, 100]).forEach((n) => { const b = el('button', 'cinza', '+' + textoNumero(n) + (emMedida ? '' : ' g')); b.type = 'button'; b.onclick = () => { q.value = String(arred(lerNumero(semMilhar(q.value)) + n)).replace('.', ','); prever(); }; soma.appendChild(b); });
      const z = el('button', 'cinza', 'Zerar'); z.type = 'button'; z.onclick = () => { q.value = ''; prever(); }; soma.appendChild(z);
    };
    const pv = el('div', 'nt-nums'); pv.setAttribute('role', 'status'); f.appendChild(pv);
    const prever = () => { const g = ler(); const t = {}; NUTRIENTES.forEach(([k]) => { t[k] = pg[k] * g; }); numerosNutri(pv, t, ['kcal', 'proteina_g', 'carbo_g', 'gordura_g', 'fibra_g', 'acucar_g']); };
    q.oninput = prever; rotular(); botoes(); prever();
    const bs = el('div', 'form-botoes'); const ok = el('button', 'primario', x ? 'Salvar' : 'Adicionar'); ok.type = 'submit';
    if (x) { const ap = el('button', 'cinza perigo', 'Apagar'); ap.type = 'button'; ap.onclick = () => { if (!confirm('Tirar ' + nome + ' desta refeição?')) return; remover('Refeicoes', x.id); fecharFolha(); salvou('Alimento tirado'); }; bs.appendChild(ap); }
    else { const mais = el('button', 'cinza', 'Adicionar e pôr outro'); mais.type = 'button'; mais.onclick = () => { if (gravar()) abrirComida(refeicao, dia); }; bs.appendChild(mais); }
    bs.appendChild(ok); f.appendChild(bs);
    const gravar = () => {
      const g = ler(); if (!(g > 0 && g <= 5000)) { avisar('Coloque a quantidade, até 5.000 g'); q.focus(); return false; }
      const n = { id: x ? x.id : novoId(), dia, refeicao, alimento_id: x ? x.alimento_id : a.id, alimento: nome, gramas: g, registrado_em: x ? x.registrado_em : new Date().toISOString() };
      NUTRIENTES.forEach(([k]) => { n[k] = arred(pg[k] * g); }); if (semAdicionado) n.acucar_add_g = '';
      // quantas marmitas: é o que sai do estoque. Ao mudar a quantidade, vale a receita da época
      n.marmitas = x ? (Number(x.marmitas) ? arred(x.marmitas * g / x.gramas) : '') : a.marmita ? arred(g / a.medida_g) : '';
      gravarComida([n], !!x); fecharFolha(); salvou(x ? 'Quantidade alterada' : nome.split(',')[0] + ', ' + (a.marmita ? qtdMarmitas(n.marmitas) + (estoqueDaMarmita(a.marmita) === null ? '' : ' · ' + textoEstoque(estoqueDaMarmita(a.marmita))) : gr(g))); return true;
    };
    f.onsubmit = (ev) => { ev.preventDefault(); gravar(); };
    c.appendChild(f);
  });
}

// ---------- Tela ----------
function numerosNutri(box, t, quais) {
  box.innerHTML = '';
  quais.forEach((k) => { const [, nome, un] = NUTRIENTES.find((x) => x[0] === k); const d = el('div'); d.appendChild(el('b', '', un === 'kcal' ? kcal(t[k]) : gr(t[k]))); d.appendChild(el('small', '', nome)); box.appendChild(d); });
}
function linhaDeMeta(d, dia, t) {
  const x = metaNutriNoDia(d, dia), atual = metaNutriAtual(d);
  const b = el('button', 'nt-meta'); b.type = 'button'; b.setAttribute('aria-label', (atual ? 'Mudar a meta de ' : 'Criar a meta de ') + d.titulo.toLowerCase());
  const topo = el('span', 'nt-meta-topo'); topo.appendChild(el('b', '', d.titulo)); topo.appendChild(el('small', '', x ? (x.e.pronta ? '✓ ' : '') + textoNumero(umaCasa(t[d.campo])) + ' de ' + gr(x.e.alvo) : gr(t[d.campo]) + (atual ? '' : ' · criar meta'))); b.appendChild(topo);
  if (x) { const barra = el('span', 'nv-barra'); const i = el('i'); i.style.width = Math.min(100, 100 * t[d.campo] / x.e.alvo).toFixed(1) + '%'; barra.appendChild(i); b.appendChild(barra); }
  b.onclick = () => abrirMeta(atual || null, d.fonte); return b;
}
function linhaDeMetaLivre(m, e) {
  const passou = e.limite && e.falhou;
  const b = el('button', 'nt-meta' + (passou ? ' passou' : '')); b.type = 'button'; b.setAttribute('aria-label', 'Mudar a meta ' + m.titulo); b.onclick = () => abrirMeta(metasAtuais().find((x) => mesmaMeta(x, m)) || m);
  const topo = el('span', 'nt-meta-topo'); topo.appendChild(el('b', '', m.titulo)); topo.appendChild(el('small', '', (e.pronta ? '✓ ' : '') + deQuanto(m, umaCasa(e.feito), e.alvo) + (passou ? ' · passou' : ''))); b.appendChild(topo);
  const barra = el('span', 'nv-barra'); const i = el('i'); i.style.width = Math.min(100, 100 * e.feito / e.alvo).toFixed(1) + '%'; barra.appendChild(i); b.appendChild(barra); return b;
}
function escolherMetaDeNutricao() {
  abrirFolha('Meta de nutrição', (c) => {
    const ul = el('ul'); c.appendChild(ul);
    ul.appendChild(linhaCadastro('Calorias', 'um valor seu, o gasto médio ou um déficit', () => abrirMetaDeCalorias(metaDeCaloriasAtual())));
    METAS_LIVRES.forEach((d) => ul.appendChild(linhaCadastro(d.titulo, d.sentidos.length > 1 ? 'no máximo ou chegar a, por dia' : 'no máximo, por dia', () => {
      const tem = metasAtuais().filter((m) => m.fonte === d.fonte); if (tem.length) metasDaFonte(fontesDeMeta()[d.fonte], tem); else abrirMeta(null, d.fonte);
    })));
  });
}
function desenharNutricao() {
  const h = hoje(); if (diaTela.nutricao > h) diaTela.nutricao = h;
  const dia = diaTela.nutricao; desenharSeletorDia('nutricao', h);
  const t = somaNutri(comidoNoDia(dia)), gasto = gastoDoDia(dia);
  const topo = $('nt-anel'); topo.innerHTML = '';
  topo.appendChild(anel([{ valor: gasto ? t.kcal : 0 }], gasto || 1, 'grande', [textoNumero(Math.round(t.kcal)), gasto ? 'de ' + kcal(gasto) : 'kcal']));

  const sem = $('nt-semana'); sem.innerHTML = '';
  for (let i = 6; i >= 0; i--) {
    const d = somaDias(h, -i), s = somaNutri(comidoNoDia(d)), g = s.n ? gastoDoDia(d) || s.kcal : 0; // dia sem registro fica tracejado, não é falha
    const col = colunaDia('button', d, s.kcal, g, s.n ? kcal(s.kcal) : 'nada registrado'); col.type = 'button'; col.setAttribute('aria-pressed', String(d === dia));
    col.onclick = () => { diaTela.nutricao = d; desenhar(); }; sem.appendChild(col);
  }

  const saldo = $('nt-saldo'); saldo.innerHTML = '';
  if (!gasto) {
    saldo.appendChild(el('span', 'muted pequeno', 'Com peso, altura, nascimento e sexo no Perfil, o app estima o seu gasto do dia.'));
    const b = el('button', 'link', 'Preencher meu perfil'); b.type = 'button'; b.onclick = abrirPerfil; saldo.appendChild(b);
  } else {
    const treino = Math.round(caloriasDeTreino(dia)), dif = Math.round(t.kcal - gasto);
    if (t.n) saldo.appendChild(el('span', '', !dif ? 'Igual ao gasto estimado' : kcal(Math.abs(dif)) + (dif < 0 ? ' abaixo' : ' acima') + ' do gasto estimado' + (dia === h ? ', até agora' : '')));
    saldo.appendChild(el('span', 'muted pequeno', 'Gasto estimado do dia: ' + kcal(gasto) + (treino ? ', com ' + kcal(treino) + ' de treino' : '')));
  }

  const ms = $('nt-metas'); ms.innerHTML = ''; METAS_NUTRI.forEach((d) => ms.appendChild(linhaDeMeta(d, dia, t)));
  metasDoDia(dia, 'gomo').filter((x) => TIPOS_DE_CALORIAS[x.m.fonte] || METAS_LIVRES.some((d) => d.fonte === x.m.fonte)).sort((a, b) => ordenarTitulo(a.m, b.m)).forEach((x) => ms.appendChild(linhaDeMetaLivre(x.m, x.e)));
  const criar = el('button', 'link', 'Criar outra meta'); criar.type = 'button'; criar.onclick = escolherMetaDeNutricao; ms.appendChild(criar);
  const nums = $('nt-nums'); numerosNutri(nums, t, ['carbo_g', 'gordura_g', 'acucar_g']);
  if (t.acucar_add_g) nums.lastChild.appendChild(el('small', '', gr(t.acucar_add_g) + ' adicionado'));

  const box = $('nt-refeicoes'); box.innerHTML = ''; const refs = refeicoesDoDia(dia);
  refs.forEach(([nome, linhas]) => {
    const s = somaNutri(linhas);
    grupo(box, nome, linhas.map((x) => linhaCadastro(x.alimento, (Number(x.marmitas) ? qtdMarmitas(Number(x.marmitas)) : gr(x.gramas)) + ' · ' + kcal(x.kcal) + ' · ' + gr(x.proteina_g) + ' de proteína', () => abrirQuantidade({ linha: x }))));
    box.lastChild.previousSibling.appendChild(el('span', 'rot-extra', kcal(s.kcal) + ' · ' + gr(s.proteina_g) + ' prot.'));
    const b = el('button', 'link nt-mais', '+ Alimento'); b.type = 'button'; b.setAttribute('aria-label', 'Adicionar alimento em ' + nome); b.onclick = () => abrirComida(nome, dia); box.lastChild.appendChild(b);
  });
  $('nt-rot-novas').textContent = refs.length ? 'Outra refeição' : dia === h ? 'O que você comeu hoje?' : 'O que você comeu neste dia?';
  const novas = $('nt-novas'); novas.innerHTML = '';
  REFEICOES.filter((n) => !refs.some((r) => r[0] === n)).forEach((n) => { const b = el('button', '', '+ ' + n); b.type = 'button'; b.onclick = () => abrirComida(n, dia); novas.appendChild(b); });
}
$('nt-ir-alimentos').onclick = () => irPara('alimentos');
