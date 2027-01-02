/* Módulo G/inga: saúde. Aqui, a Hidratação e a apresentação do módulo; o Sono está em modulos/ginga-sono.js
 * e o Treino, em ginga-treino.js, ginga-treino-cadastro.js e ginga-calorias.js. A suplementação saiu daqui na 1.13.0: é do módulo G)omo (modulos/gomo.js).
 *
 * Os registros são do Gênese (aba Agua). O app G/inga, que continua à parte, não é lido nem alterado.
 * A meta de água é uma meta comum da aba Metas (fonte 'ginga.agua'): aqui só se registra e se mostra.
 *
 * Os arquivos dividem as mesmas variáveis e são carregados em ordem pelo index.html.
 */
'use strict';

const FONTE_AGUA = 'ginga.agua'; // gravada nas metas: não mudar
const QUANTIDADES = [20, 50, 100, 200, 500, 1000]; // ml, os mesmos botões do app G/inga
const ML_POR_KG = 35; // meta recomendada
const ML_POR_KG_MINIMA = 30; // meta mínima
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

// ---------- Meta: calculada pelo peso do Perfil (regra e estudos em nucleo/fontes.js) ----------
// A meta gravada é peso × 35. O adicional dos treinos do dia é somado na hora, só enquanto ela segue a recomendada: valor escolhido pela pessoa não muda.
const adicionalDeAgua = (dia, m, treinos) => (Number(m.alvo) === Math.round(pesoNoDia(dia) * ML_POR_KG) ? aguaPelosTreinos(dia, treinos) : 0); // ginga-calorias.js
const minimaDeAgua = (dia) => Math.round(pesoNoDia(dia) * ML_POR_KG_MINIMA); // 0 = sem peso
const recomendadaDeAgua = () => Math.round(pesoNoDia(hoje()) * ML_POR_KG);
const metaDeAguaAtual = () => metasAtuais().find((m) => m.fonte === FONTE_AGUA);
// preferência agua_meta: 'auto' = segue a recomendada; 'minha' = a pessoa escolheu o valor.
// Meta criada antes da 1.8.0 não tem a preferência: é 'auto' se o valor é o que o peso de então sugeria
function metaDeAguaSegueARegra(m) {
  const p = pref('agua_meta', ''); return p ? p === 'auto' : Number(m.alvo) === Math.round(Number(pref('peso_kg', '')) * ML_POR_KG);
}
// o peso mudou: cria a meta na primeira vez e depois a mantém na recomendada, menos quando a pessoa escolheu outro valor
function acertarMetaDeAgua() {
  const alvo = recomendadaDeAgua(); if (!alvo) return;
  const atual = metaDeAguaAtual(); const agora = new Date().toISOString();
  if (!atual) {
    if (pref('agua_meta', '') || estado.metas.some((m) => m.fonte === FONTE_AGUA)) return; // a pessoa apagou ou encerrou: não volta sozinha
    salvarMeta({ id: novoId(), titulo: 'Beber água', modulo: 'ginga', fonte: FONTE_AGUA, tipo: 'quantidade', periodo: 'dia', alvo, unidade: 'ml', dias_semana: '', inicio: hoje(), fim: '', seguinte: '', registrado_em: agora });
    definirPref('agua_meta', 'auto');
  } else if (metaDeAguaSegueARegra(atual)) {
    if (Number(atual.alvo) !== alvo) salvarMeta(Object.assign({}, atual, { alvo, registrado_em: agora }), atual);
    if (pref('agua_meta', '') !== 'auto') definirPref('agua_meta', 'auto');
  }
}
// no cadastro da meta: mostra a conta e deixa voltar à recomendada
function sugerirPeloPeso(box, nova, definir) {
  const rec = recomendadaDeAgua();
  if (!rec) {
    box.appendChild(el('p', 'muted pequeno dica-campo', 'Com o seu peso no Perfil, o app calcula a meta recomendada.'));
    const b = el('button', 'link', 'Preencher meu perfil'); b.type = 'button'; b.onclick = abrirPerfil; box.appendChild(b);
  } else {
    box.appendChild(el('p', 'muted pequeno dica-campo', 'Recomendada: ' + textoNumero(pesoNoDia(hoje())) + ' kg × ' + ML_POR_KG + ' ml = ' + ml(rec) + ', mais um adicional nos dias de treino. Mínima: ' + ml(minimaDeAgua(hoje())) + '. Você pode usar outro valor, e aí ele não muda com os treinos.'));
    const b = el('button', 'link', 'Usar a recomendada'); b.type = 'button'; b.onclick = () => definir(rec); box.appendChild(b);
    if (nova) definir(rec);
  }
  return (alvo) => { const v = rec && Number(alvo) === rec ? 'auto' : 'minha'; if (pref('agua_meta', '') !== v) definirPref('agua_meta', v); };
}

// ---------- Tela Hidratação ----------
function desenharHidratacao() {
  const h = hoje(); if (diaTela.hidratacao > h) diaTela.hidratacao = h;
  const dia = diaTela.hidratacao; desenharSeletorDia('hidratacao', h);
  const lista = aguaDoDia(dia), total = totalAgua(dia), x = metaDeAgua(dia);

  const topo = $('ag-anel'); topo.innerHTML = '';
  topo.appendChild(anel([{ valor: total && x ? total : 0 }], x ? x.e.alvo : 1, 'grande', [ml(total), x ? 'de ' + ml(x.e.alvo) : 'sem meta']));

  const meta = $('ag-meta'); meta.innerHTML = '';
  const atual = metaDeAguaAtual(); const minima = minimaDeAgua(dia);
  const falta = dia === h ? 'Faltam ' : 'Faltaram ';
  if (x) {
    const abaixo = minima && minima < x.e.alvo && total < minima;
    meta.appendChild(el('span', '', x.e.pronta ? 'Meta do dia cumprida' : abaixo ? falta + ml(minima - total) + ' para a mínima' : falta + ml(x.e.alvo - total) + ' para a meta'));
  }
  if (minima) {
    // no dia de hoje, "recomendada" só quando a meta segue a regra
    const nome = x && dia === h && Number(x.m.alvo) === recomendadaDeAgua() ? 'Recomendada ' : 'Meta ';
    meta.appendChild(el('span', 'muted pequeno', (total >= minima ? '✓ ' : '') + 'Mínima ' + ml(minima) + (x ? ' · ' + (x.e.pronta ? '✓ ' : '') + nome + ml(x.e.alvo) : '')));
  }
  const extra = x ? adicionalDeAgua(dia, x.m) : 0; if (extra) meta.appendChild(el('span', 'muted pequeno', 'Inclui ' + ml(extra) + ' pelo treino ' + (dia === h ? 'de hoje' : 'do dia')));
  if (dia === h) {
    const b = el('button', atual ? 'link' : 'primario largo', atual ? 'Mudar a meta' : minima ? 'Definir minha meta' : 'Informar meu peso'); b.type = 'button';
    b.onclick = () => (!atual && !minima ? abrirPerfil() : atual ? abrirMeta(x ? x.m : atual) : abrirMeta(null, FONTE_AGUA)); meta.appendChild(b);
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
  // as metas do dia e os treinos do programa
  progresso(dia) { const m = metasQueContam(dia, 'ginga'), t = tarefasDeTreino(dia); return { feitos: m.filter((x) => x.e.pronta).length + t.filter((x) => x.feito).length, total: m.length + t.length }; },
  // média do dia: a água conta pela parte já bebida
  parte(dia) { const m = metasQueContam(dia, 'ginga').length, t = tarefasDeTreino(dia); return m + t.length ? ((parteDasMetas(dia, 'ginga') || 0) * m + t.filter((x) => x.feito).length) / (m + t.length) : null; },
  legenda: 'Treino', tarefas: tarefasDeTreino, metaDoDia: META_DO_PROGRAMA, avisos: avisosDeTreino,
  resumo() {
    const t = totalAgua(hoje()), x = metaDeAgua(hoje());
    const agua = x ? textoNumero(t) + ' de ' + ml(x.e.alvo) + ' de água' : t ? ml(t) + ' de água hoje' : '';
    const noite = noiteDoDia(hoje()); const sono = noite && noite.minutos ? textoTempo(noite.minutos) + ' de sono' : '';
    const falta = planejadosDoDia(hoje()).find((p) => !treinoDoPlano(p)), min = minutosNoDia(hoje()); const treino = falta ? 'treino: ' + falta.nome : min ? textoTempo(min) + ' de treino' : '';
    return [agua, sono, treino].filter(Boolean).join(' · ') || 'Água, sono e treino do seu dia';
  },
  get metas() { return [{
    fonte: FONTE_AGUA, titulo: 'Beber água', tipo: 'quantidade', unidade: 'ml', periodos: ['dia'], faixa: [500, 10500],
    registros: () => estado.agua.map((r) => ({ dia: r.dia, valor: r.quantidade_ml, registrado_em: r.registrado_em })),
    unica: true, origem: (m) => (metaDeAguaSegueARegra(m) ? 'Calculada pelo seu peso: ' + textoNumero(pesoNoDia(hoje())) + ' kg × ' + ML_POR_KG + ' ml' : 'Valor escolhido por você'),
    abrir: abrirAgua, sugerir: sugerirPeloPeso, adicional: (dia, m) => adicionalDeAgua(dia, m),
  }, metaPossivelDeSono(), metaPossivelDeTreino()]; },
  telas: [{ id: 'hidratacao', nome: 'Hidratação', icone: 'agua', criar: ['Registrar água', () => abrirAgua(diaTela.hidratacao)] },
    { id: 'sono', nome: 'Sono', icone: 'sono', criar: ['Registrar a noite', () => abrirSono(diaTela.sono)] },
    { id: 'treino', nome: 'Treino', icone: 'treino', criar: ['Registrar treino', () => abrirTreino({ dia: diaTela.treino > hoje() ? hoje() : diaTela.treino })] }],
  perfilMudou() { acertarMetaDeAgua(); acertarMetaDeSono(); },
});
