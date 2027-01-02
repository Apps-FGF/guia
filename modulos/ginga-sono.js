/* Sono, no módulo G/inga: uma noite por dia, com horas dormidas e nota.
 *
 * dia = o dia em que a pessoa acordou; id = sono@dia. Salvar de novo corrige a noite.
 * A meta de sono é uma meta comum da aba Metas (fonte 'ginga.sono', em minutos): aqui só se registra e se mostra.
 * Regra da meta e estudos: nucleo/fontes.js. O app G/inga, que continua à parte, não é lido nem alterado.
 *
 * Carregado antes de modulos/ginga.js, que apresenta o módulo. Os arquivos dividem as mesmas variáveis.
 */
'use strict';

const FONTE_SONO = 'ginga.sono'; // gravada nas metas: não mudar
const NOTAS_SONO = ['Muito ruim', 'Ruim', 'Regular', 'Boa', 'Muito boa']; // 1 a 5, a escala do Diário de Sono de Consenso
diaTela.sono = hoje();

const noiteDoDia = (dia) => estado.sono.find((x) => x.dia === dia) || null;
const nomeDaNoite = (dia) => 'Noite de ' + NOMES_DIA[dataDe(somaDias(dia, -1)).getDay()] + ' para ' + NOMES_DIA[dataDe(dia).getDay()];
// a meta de sono que vale no dia: { m, e }. Se houver mais de uma, a maior
const metaDeSono = (dia) => metasDoDia(dia, 'ginga').filter((x) => x.m.fonte === FONTE_SONO && !x.m.medida).sort((a, b) => b.e.alvo - a.e.alvo)[0];
// minutos entre dois horários (HH:MM), passando da meia-noite se preciso; 0 = falta um deles
function minutosEntre(de, ate) {
  if (!de || !ate) return 0;
  const min = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  return (min(ate) - min(de) + 1440) % 1440;
}

// ---------- Meta: o começo da faixa recomendada para a idade (regra e estudos em nucleo/fontes.js) ----------
// horas por noite [de, até]; sem a idade no Perfil, a faixa dos adultos
function faixaDeSono(dia) {
  const i = idadeEm(dia);
  return i === null ? [7, 9] : i < 14 ? [9, 11] : i < 18 ? [8, 10] : i < 65 ? [7, 9] : [7, 8];
}
const textoFaixa = (dia) => faixaDeSono(dia).join(' a ') + ' horas' + (idadeEm(dia) === null ? ' para adultos' : ' para a sua idade');
const metaDeSonoAtual = () => metasAtuais().find((m) => m.fonte === FONTE_SONO && !m.medida);
// preferência sono_meta: 'auto' = segue a faixa da idade; 'minha' = a pessoa escolheu o valor.
// Roda ao salvar o Perfil ou uma noite: cria a meta na primeira vez e a mantém na faixa, menos quando a pessoa escolheu outro valor
function acertarMetaDeSono() {
  if (idadeEm(hoje()) === null) return;
  const alvo = faixaDeSono(hoje())[0] * 60; const atual = metaDeSonoAtual(); const agora = new Date().toISOString();
  if (!atual) {
    if (pref('sono_meta', '') || estado.metas.some((m) => m.fonte === FONTE_SONO && !m.medida)) return; // a pessoa apagou ou encerrou: não volta sozinha
    salvarMeta({ id: novoId(), titulo: 'Dormir o suficiente', modulo: 'ginga', fonte: FONTE_SONO, tipo: 'tempo', periodo: 'dia', alvo, unidade: '', dias_semana: '', inicio: hoje(), fim: '', seguinte: '', registrado_em: agora });
    definirPref('sono_meta', 'auto');
  } else if (pref('sono_meta', '') === 'auto' && Number(atual.alvo) !== alvo) salvarMeta(Object.assign({}, atual, { alvo, registrado_em: agora }), atual);
}
// no cadastro da meta: mostra a faixa e deixa voltar a ela
function sugerirPelaIdade(box, nova, definir) {
  const rec = faixaDeSono(hoje())[0] * 60;
  box.appendChild(el('p', 'muted pequeno dica-campo', 'Recomendado: ' + textoFaixa(hoje()) + '. A meta é o começo da faixa, e você pode usar outro valor.'));
  let b = el('button', 'link', 'Usar ' + textoTempo(rec)); b.type = 'button'; b.onclick = () => definir(rec); box.appendChild(b);
  if (idadeEm(hoje()) === null) { b = el('button', 'link', 'Informar meu nascimento'); b.type = 'button'; b.onclick = abrirPerfil; box.appendChild(b); }
  if (nova) definir(rec);
  return (alvo) => { const v = Number(alvo) === rec ? 'auto' : 'minha'; if (pref('sono_meta', '') !== v) definirPref('sono_meta', v); };
}

// ---------- Registrar ----------
function abrirSono(dia) {
  const r = noiteDoDia(dia); const ini = (c) => (r && r[c] !== undefined && r[c] !== null ? r[c] : '');
  abrirFolha(nomeDaNoite(dia) + (dia === hoje() ? '' : ' · ' + diaCurto(dia)), (c) => {
    const f = el('form', 'formulario'); f.noValidate = true;
    const duas = (onde) => { const d = el('div', 'duas'); onde.appendChild(d); return d; };
    const inteiro = (max, ex) => ({ type: 'number', inputmode: 'numeric', min: 0, max, placeholder: ex });
    let d = duas(f);
    const deitou = campo(d, 'Fui dormir', 'input', { type: 'time' }, ini('deitou'));
    const acordou = campo(d, 'Acordei', 'input', { type: 'time' }, ini('acordou'));
    f.appendChild(el('span', 'rot-campo', 'Quanto dormi'));
    const total = camposAlvo(f, { tipo: 'tempo' }, Number(ini('minutos')));
    f.appendChild(el('p', 'muted pequeno dica-campo', 'O app calcula pelos horários. Se o seu relógio mostrou outro total, digite o dele.'));
    // os horários preenchem o total até a pessoa digitar o dela
    let digitado = Number(ini('minutos')) > 0 && Number(ini('minutos')) !== minutosEntre(ini('deitou'), ini('acordou'));
    total.campos.forEach((i) => { i.oninput = () => { digitado = total.ler() > 0; }; });
    [deitou, acordou].forEach((i) => { i.onchange = () => { const t = minutosEntre(deitou.value, acordou.value); if (!digitado && t) total.definir(t); }; });

    let nota = Number(ini('nota')) || 0;
    f.appendChild(el('span', 'rot-campo', 'Como foi a noite (opcional)'));
    const esc = el('div', 'escolhas');
    NOTAS_SONO.forEach((n, k) => {
      const b = el('button', '', n); b.type = 'button'; b.setAttribute('aria-pressed', String(nota === k + 1));
      b.onclick = () => { nota = nota === k + 1 ? 0 : k + 1; esc.querySelectorAll('button').forEach((x, j) => x.setAttribute('aria-pressed', String(nota === j + 1))); }; esc.appendChild(b);
    });
    f.appendChild(esc);

    const mais = el('details', 'registros'); mais.appendChild(el('summary', '', 'Mais detalhes')); mais.open = [ini('despertares'), ini('nota_relogio'), ini('obs')].some((v) => v !== '');
    const dentro = el('div', 'formulario espaco-cima'); mais.appendChild(dentro); f.appendChild(mais);
    d = duas(dentro);
    const vezes = campo(d, 'Vezes que acordei', 'input', inteiro(50, 'ex.: 2'), ini('despertares'));
    const relogio = campo(d, 'Nota do relógio', 'input', inteiro(100, '0 a 100'), ini('nota_relogio'));
    const obs = campo(dentro, 'Observação', 'input', { maxlength: 200, placeholder: 'ex.: café tarde, calor, barulho', autocomplete: 'off' }, ini('obs'));

    botoesForm(f, !!r, () => { if (!confirm('Apagar o registro desta noite?')) return; remover('Sono', r.id); fecharFolha(); salvou('Noite apagada'); });
    if (!r) f.querySelector('.form-botoes .primario').textContent = 'Salvar';
    f.onsubmit = (ev) => {
      ev.preventDefault(); const minutos = total.ler();
      const recusar = (i, t) => { avisar(t, 4000); mais.open = mais.open || mais.contains(i); i.focus(); };
      const fora = (i, max) => i.value.trim() !== '' && !(Number(i.value) >= 0 && Number(i.value) <= max);
      if (!minutos && !nota) return recusar(deitou, 'Coloque os horários, quanto dormiu ou como foi a noite');
      if (minutos >= 1440) return recusar(total.foco, 'O total precisa ser menor que 24 horas');
      if (fora(vezes, 50)) return recusar(vezes, 'Vezes que acordou: de 0 a 50');
      if (fora(relogio, 100)) return recusar(relogio, 'Nota do relógio: de 0 a 100');
      if (minutos > 960 && !confirm('Você dormiu ' + textoTempo(minutos) + ' nesta noite? Confira se os horários estão certos.')) return undefined;
      const num = (i) => (i.value.trim() === '' ? '' : Math.round(Number(i.value)));
      const novo = { id: 'sono@' + dia, dia, deitou: deitou.value, acordou: acordou.value, minutos: minutos || '', nota: nota || '', despertares: num(vezes), nota_relogio: num(relogio), obs: obs.value.trim(), registrado_em: new Date().toISOString() };
      if (noiteDoDia(dia)) substituirVarios('Sono', [novo]); else registrar('Sono', novo);
      acertarMetaDeSono(); fecharFolha(); salvou('Noite salva'); return undefined;
    };
    c.appendChild(f);
  });
}

// ---------- Tela Sono ----------
function linhaNoite(r) {
  const li = el('li', 'item-clica'); const t = el('div', 'item-txt');
  t.appendChild(el('span', 'ml', r.deitou && r.acordou ? r.deitou + ' às ' + r.acordou : r.minutos ? textoTempo(r.minutos) : 'Sem as horas'));
  const det = [r.nota ? 'noite ' + NOTAS_SONO[r.nota - 1].toLowerCase() : '', r.despertares === '' ? '' : r.despertares ? 'acordou ' + plural(r.despertares, 'vez', 'vezes') : 'não acordou no meio',
    r.nota_relogio === '' ? '' : 'relógio ' + r.nota_relogio, r.obs].filter(Boolean).join(' · ');
  if (det) t.appendChild(el('small', '', det));
  li.appendChild(t); li.appendChild(el('span', 'marca-escolha', '›')); li.onclick = () => abrirSono(r.dia); return li;
}
function desenharSono() {
  const h = hoje(); if (diaTela.sono > h) diaTela.sono = h;
  const dia = diaTela.sono; desenharSeletorDia('sono', h);
  const r = noiteDoDia(dia), x = metaDeSono(dia), atual = metaDeSonoAtual(); const min = r ? Number(r.minutos) : 0;

  const topo = $('sn-anel'); topo.innerHTML = '';
  topo.appendChild(anel([{ valor: min && x ? min : 0 }], x ? x.e.alvo : 1, 'grande', [min ? textoTempo(min) : '—', x ? 'de ' + textoTempo(x.e.alvo) : 'sem meta']));

  const sem = $('sn-semana'); sem.innerHTML = ''; const horas = [], notas = [];
  for (let i = 6; i >= 0; i--) {
    const d = somaDias(h, -i), n = noiteDoDia(d), md = metaDeSono(d); const v = n ? Number(n.minutos) : 0;
    if (v) horas.push(v); if (n && n.nota) notas.push(Number(n.nota));
    const col = colunaDia('button', d, v, md ? md.e.alvo : 0, (v ? textoTempo(v) : 'sem registro') + (md ? ' de ' + textoTempo(md.e.alvo) : ', sem meta'));
    col.type = 'button'; col.setAttribute('aria-pressed', String(d === dia));
    col.onclick = () => { diaTela.sono = d; desenhar(); }; sem.appendChild(col);
  }
  const media = (l) => l.reduce((a, b) => a + b, 0) / l.length;
  $('sn-media').textContent = [horas.length ? 'Média de ' + textoTempo(Math.round(media(horas))) + ' por noite' : '', notas.length ? 'nota ' + textoNumero(Math.round(media(notas) * 10) / 10) + ' de 5' : ''].filter(Boolean).join(' · ');

  const meta = $('sn-meta'); meta.innerHTML = ''; const [, ate] = faixaDeSono(dia);
  if (min && x) meta.appendChild(el('span', '', !x.e.pronta ? 'Faltaram ' + textoTempo(x.e.alvo - min) + ' para a meta' : min > ate * 60 ? 'Meta cumprida, acima da faixa recomendada' : 'Meta da noite cumprida'));
  meta.appendChild(el('span', 'muted pequeno', 'Recomendado: ' + textoFaixa(dia)));
  if (dia === h) {
    const b = el('button', 'link', atual ? 'Mudar a meta' : 'Definir minha meta'); b.type = 'button';
    b.onclick = () => (atual ? abrirMeta(x ? x.m : atual) : abrirMeta(null, FONTE_SONO)); meta.appendChild(b);
  }

  const box = $('sn-noite'); box.innerHTML = '';
  if (r) grupo(box, nomeDaNoite(dia), [linhaNoite(r)]);
  else { const b = el('button', 'primario largo', 'Registrar a noite'); b.type = 'button'; b.onclick = () => abrirSono(dia); box.appendChild(b); box.appendChild(el('p', 'muted pequeno centro-txt', nomeDaNoite(dia))); }
}

const metaPossivelDeSono = () => ({
  fonte: FONTE_SONO, titulo: 'Dormir o suficiente', tipo: 'tempo', unidade: '', periodos: ['dia'], faixa: [240, 720], definitivo: true,
  medidas: [{ id: '', nome: 'Tempo dormido' }, { id: 'nota', nome: 'Nota da noite, de 1 a 5', faixa: [1, 5] }], tela: 'sono',
  origem: (m) => (m.medida ? '' : pref('sono_meta', '') === 'auto' ? 'Pela faixa da sua idade' : 'Valor escolhido por você'),
  registros: () => estado.sono.map((r) => ({ dia: r.dia, valor: Number(r.minutos) || 0, registrado_em: r.registrado_em, outros: { nota: r.nota } })),
  abrir: abrirSono, sugerir: sugerirPelaIdade,
});
