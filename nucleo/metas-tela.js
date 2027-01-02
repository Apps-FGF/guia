/* Metas: a aba Metas, o cadastro e a linha de cada meta num dia, que a Agenda também usa.
 * As metas possíveis vêm dos módulos (campo metas em MODULOS); aqui não há nada próprio de um módulo.
 * As contas estão em nucleo/metas.js. Os arquivos dividem as mesmas variáveis e são carregados em ordem pelo index.html.
 */
'use strict';

const textoTempo = (min) => { const h = Math.floor(min / 60), m = Math.round(min % 60); return h ? h + 'h' + (m ? dd(m) : '') : m + ' min'; };
const textoNumero = (n) => Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
const valorMeta = (m, v) => (m.tipo === 'tempo' ? textoTempo(v) : m.unidade === 'R$' ? 'R$ ' + textoNumero(v) : textoNumero(v) + (m.unidade ? ' ' + (Number(v) === 1 ? (m.unidade === 'vezes' ? 'vez' : m.unidade.replace(/s$/, '')) : m.unidade) : ''));
const deQuanto = (m, feito, alvo) => (m.tipo === 'tempo' ? textoTempo(feito) : textoNumero(feito)) + (ehLimite(m) ? ' de até ' : ' de ') + valorMeta(m, alvo);
// "1.000" = mil, como se escreve aqui
const semMilhar = (s) => (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(String(s).trim()) ? String(s).replace(/\./g, '') : s);
const lerNumero = (s) => { const n = Number(String(s).trim().replace(',', '.')); return isFinite(n) && n > 0 ? arred(n) : 0; };

// nomes dos grupos escolhidos; um que foi apagado (um livro) fica de fora
const nomesDosGrupos = (f, grupos) => (f && f.filtro ? f.filtro.opcoes() : []).filter(([v]) => grupos.includes(String(v))).map(([, n]) => n).join(', ');
function descreverMeta(m) {
  const dias = String(m.dias_semana || '').split(',').filter(Boolean);
  const quais = !dias.length || dias.length === 7 ? 'todos os dias' : SEMANA.filter(([v]) => dias.includes(v)).map(([, n]) => n).join(', ');
  const f = fontesDeMeta()[m.fonte], grupos = gruposDe(m); const so = grupos.length ? nomesDosGrupos(f, grupos) : '';
  return [f && f.descrever ? f.descrever(m) : m.tipo === 'feito' ? 'Fazer no dia' : (ehLimite(m) ? 'No máximo ' : '') + valorMeta(m, m.alvo) + ' ' + periodoDe(m).por, so && 'só ' + so, ehLimite(m) && periodoDe(m).longo ? '' : quais].filter(Boolean).join(' · ');
}

// ---------- A meta num dia ----------
function linhaMeta(m, e, dia, extra) {
  const h = hoje(); let t = '';
  const per = periodoDe(m);
  if (e.limite) {
    const q = per.longo ? e.periodo : e, passou = per.longo ? e.periodo.passou : e.falhou;
    t = (per.longo ? per.nome + ' ' : '') + deQuanto(m, q.feito, q.alvo) + (passou ? ' · passou do limite' : e.pronta ? ' · dentro do limite' : '');
  } else if (per.longo) {
    const quanto = deQuanto(m, e.periodo.feito, e.periodo.alvo); const s = per.nome + ' ' + quanto;
    if (e.periodo.cumprido) t = per.cumprido + ' · ' + quanto;
    else if (e.falhou) t = per.perdido + ' · ' + quanto;
    else if (dia > h) t = 'previsto ' + valorMeta(m, e.alvo) + ' · ' + s;
    else if (dia < h) t = (e.pronta ? valorMeta(m, e.feito) : deQuanto(m, e.feito, e.alvo) + ', o resto foi para os outros dias');
    else t = (e.pronta ? 'parte de hoje feita' : 'hoje ' + deQuanto(m, e.feito, e.alvo)) + ' · ' + s;
  } else if (m.tipo !== 'feito') t = deQuanto(m, e.feito, e.alvo);
  if (e.falhou && !per.longo && !e.limite) t = ['não cumprida', t].filter(Boolean).join(' · ');
  const f = fontesDeMeta()[m.fonte];
  const li = itemLinha({
    titulo: m.titulo, detalhe: [extra, t, f.detalhe ? f.detalhe() : ''].filter(Boolean).join(' · '), feito: e.pronta, atrasado: e.falhou,
    marcar: () => registrarMeta(m, dia, true), abrir: () => registrarMeta(m, dia),
  });
  li.classList.add('da-meta'); li.dataset.modulo = moduloDaMeta(m);
  const parte = e.pronta || e.limite || !e.alvo ? 0 : Math.min(1, e.feito / e.alvo);
  if (parte) { const b = li.querySelector('.marcar'); b.classList.add('parcial'); b.style.setProperty('--parte', Math.round(parte * 360) + 'deg'); }
  if (!f.marcar) li.querySelector('.marcar').setAttribute('aria-label', 'Registrar em ' + m.titulo);
  return li;
}
// quem registra é o módulo: marca direto, se ele souber, ou abre a tela dele no dia
function registrarMeta(m, dia, marcar) {
  if (dia > hoje()) { avisar('Registre no dia em que fizer.'); return; }
  const f = fontesDeMeta()[m.fonte]; (marcar && f.marcar || f.abrir)(dia);
}
// diárias de ontem (ainda dá tempo de marcar) e a semana ou o mês que acabou de fechar sem chegar ao alvo
function linhasMetasPerdidas() {
  const l = [];
  for (let i = 7; i >= 1; i--) {
    const dia = somaDias(hoje(), -i);
    metasDoDia(dia).forEach(({ m, e }) => { if (e.falhou && (i === 1 || (m.periodo === 'semana' && segundaDe(dia) === somaDias(segundaDe(hoje()), -7)) || (m.periodo === 'mes' && fimDoMes(dia) < hoje()))) l.push(linhaMeta(m, e, dia, nomeDia(dia))); });
  }
  return l;
}

// ---------- Cadastro ----------
function camposAlvo(box, m, valor) {
  if (m.tipo === 'tempo') {
    const duas = el('div', 'duas'); box.appendChild(duas); const a = { type: 'number', inputmode: 'numeric', min: 0, placeholder: '0' };
    const h = campo(duas, 'Horas', 'input', a, valor ? Math.floor(valor / 60) || '' : ''); const min = campo(duas, 'Minutos', 'input', a, valor ? valor % 60 || '' : '');
    return { ler: () => Math.max(0, Math.round((Number(h.value) || 0) * 60 + (Number(min.value) || 0))), foco: h, campos: [h, min], definir: (v) => { h.value = Math.floor(v / 60); min.value = v % 60; } };
  }
  const q = campo(box, 'Quantidade' + (m.unidade ? ' (' + m.unidade + ')' : ''), 'input', { inputmode: 'decimal', placeholder: '0', autocomplete: 'off' }, valor ? String(valor).replace('.', ',') : '');
  return { ler: () => lerNumero(semMilhar(q.value)), foco: q, campos: [q], definir: (v) => { q.value = String(v).replace('.', ','); } };
}
// o que dá para virar meta, por módulo. O que já tem meta diz qual é, para a pessoa não cadastrar de novo
function escolherMeta() {
  const fontes = Object.values(fontesDeMeta());
  abrirFolha('Nova meta', (c) => {
    c.appendChild(el('p', 'muted', 'Escolha o que acompanhar. O app confere sozinho, pelos registros de cada módulo.'));
    MODULOS.forEach((mod) => {
      const l = fontes.filter((f) => f.modulo === mod && !f.oculta); if (!l.length) return;
      c.appendChild(el('div', 'rotulo', mod.nome)); const ul = el('ul');
      l.forEach((f) => {
        const tem = metasAtuais().filter((m) => m.fonte === f.fonte);
        const li = el('li', 'item-clica'); const t = el('div', 'item-txt'); t.appendChild(el('span', 'ml', f.titulo));
        t.appendChild(el('small', '', tem.length ? (tem.length === 1 ? 'Já definida: ' + descreverMeta(tem[0]) : 'Você já tem ' + tem.length + ' metas aqui')
          : f.tipo === 'feito' ? 'fazer no dia' : medidasDe(f).map((x) => (x.id ? x.nome.toLowerCase() : x.tipo === 'tempo' ? 'tempo' : x.unidade || x.nome.toLowerCase())).join(', ') + ' por ' + f.periodos.map((p) => PERIODOS[p].botao.toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' ou $1')));
        li.appendChild(t); li.appendChild(el('span', 'marca-escolha', '›'));
        li.onclick = f.criar || (() => (!tem.length ? abrirMeta(null, f.fonte) : f.unica ? abrirMeta(tem[0]) : metasDaFonte(f, tem))); ul.appendChild(li);
      });
      c.appendChild(ul);
    });
  });
}
// já há meta aqui: mudar uma delas ou criar outra, diferente
function metasDaFonte(f, tem) {
  abrirFolha(f.titulo, (c) => {
    const ul = el('ul'); c.appendChild(ul);
    tem.forEach((m) => {
      const li = el('li', 'item-clica'); const t = el('div', 'item-txt'); t.appendChild(el('span', 'ml', m.titulo)); t.appendChild(el('small', '', descreverMeta(m)));
      li.appendChild(t); li.appendChild(el('span', 'marca-escolha', '›')); li.onclick = () => abrirMeta(m); ul.appendChild(li);
    });
    const b = el('button', 'cinza largo espaco-cima', 'Criar outra'); b.type = 'button'; b.onclick = () => abrirMeta(null, f.fonte); c.appendChild(b);
  });
}
function abrirMeta(item, fonte) {
  const editar = !!item; const fo = fontesDeMeta()[editar ? item.fonte : fonte]; if (!fo) return;
  if (editar && fo.editar) { fo.editar(item); return; }
  const medidas = medidasDe(fo); let med = medidas.find((x) => x.id === (editar ? item.medida || '' : '')) || medidas[0];
  if (editar) med = Object.assign({}, med, { tipo: item.tipo, unidade: item.unidade });
  const sentidos = fo.sentidos || ['min']; let sentido = editar ? item.sentido || '' : sentidos[0] === 'max' ? 'max' : '';
  let periodo = editar ? item.periodo : med.tipo === 'feito' ? 'dia' : med.periodos[0];
  let dias = editar && item.dias_semana ? String(item.dias_semana).split(',').filter(Boolean) : SEMANA.map(([v]) => v);
  let grupos = editar ? gruposDe(item) : []; const opcoes = fo.filtro ? fo.filtro.opcoes() : [];
  const semDias = () => sentido === 'max' && PERIODOS[periodo].longo; // "até R$ 500 por semana": todos os dias contam
  abrirFolha(editar ? 'Editar meta' : 'Nova meta', (c) => {
    const f = el('form', 'formulario'); f.noValidate = true;
    const tituloPadrao = () => fo.titulo + (grupos.length ? ': ' + nomesDosGrupos(fo, grupos) : '');
    const titulo = campo(f, 'Meta', 'input', { maxlength: 80, autocomplete: 'off' }, editar ? item.titulo : fo.titulo); let digitado = editar; titulo.oninput = () => { digitado = true; };
    let salvarSugestao = null, rotAlvo = null, alvo = null;
    // o que se conta e o período não mudam depois: os dias que já passaram perderiam o sentido
    if (editar) { if (med.id || grupos.length) f.appendChild(el('p', 'muted pequeno dica-campo', descreverMeta(item))); } else if (medidas.length > 1) {
      const s = campo(f, 'O que contar', 'select', { opcoes: medidas.map((x) => [x.id, x.nome]) }, med.id); s.onchange = () => { med = medidas.find((x) => x.id === s.value); montar(); };
    }
    if (!editar && sentidos.length > 1) f.appendChild(segmentado([['', 'Chegar a'], ['max', 'No máximo']], sentido, (v) => { sentido = v; prever(); }));
    const boxPer = el('div', 'formulario'), antesDoAlvo = el('div', 'formulario'), boxAlvo = el('div', 'formulario'); f.append(boxPer, antesDoAlvo, boxAlvo);
    function montar() {
      boxPer.innerHTML = ''; antesDoAlvo.innerHTML = ''; boxAlvo.innerHTML = ''; salvarSugestao = null; rotAlvo = alvo = null;
      if (!editar && !med.periodos.includes(periodo)) periodo = med.periodos[0];
      if (!editar && med.tipo !== 'feito' && med.periodos.length > 1) {
        boxPer.appendChild(el('span', 'rot-campo', 'Conta por'));
        const seg = segmentado(med.periodos.map((p) => [p, PERIODOS[p].botao]), periodo, (v) => { periodo = v; prever(); });
        if (med.periodos.length > 2) seg.classList.add('tres'); boxPer.appendChild(seg);
      }
      if (med.tipo !== 'feito') {
        rotAlvo = el('span', 'rot-campo'); boxAlvo.appendChild(rotAlvo); alvo = camposAlvo(boxAlvo, med, editar ? Number(item.alvo) : 0); alvo.campos.forEach((i) => { i.oninput = () => prever(); });
        if (fo.sugerir && !med.id) salvarSugestao = fo.sugerir(antesDoAlvo, !editar, (v) => { alvo.definir(v); prever(); });
      }
      [boxPer, antesDoAlvo, boxAlvo].forEach((b) => b.classList.toggle('escondido', !b.children.length)); prever();
    }
    // só alguns tipos: nada marcado = conta tudo
    if (!editar && opcoes.length) {
      const det = el('details', 'registros'); const sum = el('summary'); det.appendChild(sum); const esc = el('div', 'escolhas espaco-cima'); det.appendChild(esc); f.appendChild(det);
      const dizer = () => { sum.textContent = fo.filtro.nome + ': ' + (nomesDosGrupos(fo, grupos) || 'todos'); }; dizer();
      opcoes.forEach(([v, n]) => {
        const k = String(v); const b = el('button', '', n); b.type = 'button'; b.setAttribute('aria-pressed', 'false');
        b.onclick = () => { grupos = grupos.includes(k) ? grupos.filter((x) => x !== k) : grupos.concat(k); b.setAttribute('aria-pressed', String(grupos.includes(k))); dizer(); if (!digitado) titulo.value = tituloPadrao().slice(0, 80); }; esc.appendChild(b);
      });
    }
    const boxDias = el('div', 'formulario'); f.appendChild(boxDias); boxDias.appendChild(el('span', 'rot-campo', 'Em quais dias'));
    const esc = el('div', 'escolhas dias-semana');
    SEMANA.forEach(([v, n]) => {
      const b = el('button', '', n); b.type = 'button'; b.setAttribute('aria-pressed', String(dias.includes(v)));
      b.onclick = () => { dias = dias.includes(v) ? dias.filter((d) => d !== v) : dias.concat(v); b.setAttribute('aria-pressed', String(dias.includes(v))); prever(); }; esc.appendChild(b);
    });
    boxDias.appendChild(esc);
    const previa = el('p', 'previa-meta'); previa.setAttribute('role', 'status'); f.appendChild(previa);
    const rascunho = () => ({ tipo: med.tipo, periodo, unidade: med.unidade, sentido, alvo: alvo ? alvo.ler() : 1 });
    function prever() {
      const r = rascunho(); const per = PERIODOS[periodo]; if (rotAlvo) rotAlvo.textContent = (sentido === 'max' ? 'No máximo quanto ' : 'Quanto ') + per.por; boxDias.classList.toggle('escondido', semDias());
      if (!r.alvo || !dias.length) { previa.textContent = 'O app confere pelos registros do módulo. Você não precisa marcar nada aqui.'; return; }
      // criada no meio do período, a primeira vez é proporcional
      const esta = Object.assign({ inicio: editar ? item.inicio : hoje(), dias_semana: semDias() ? '' : dias.join(',') }, r); const de = per.de(hoje());
      const alvoAgora = per.longo ? alvoDoPeriodo(esta, de) : r.alvo; const todo = periodo === 'mes' ? 'o mês' : 'a semana';
      previa.textContent = (sentido === 'max' ? 'Cumprida quando ' + (per.longo ? todo : 'o dia') + ' termina sem passar de ' + valorMeta(r, r.alvo) + '. Sem nenhum registro, não conta.'
        : r.tipo === 'feito' ? 'Conta em cada dia escolhido.'
          : !per.longo ? 'Cumprida com ' + valorMeta(r, r.alvo) + ' em cada dia escolhido.'
            : 'Cumprida com ' + valorMeta(r, r.alvo) + ' ' + per.por + (med.id === 'dias' ? '.' : ', cerca de ' + valorMeta(r, dividir(r, r.alvo, diasEscolhidosEntre(esta, de, per.ate(de)))) + ' por dia escolhido. O que faltar num dia vai para os seguintes, ' + per.ultimo + '.'))
        + (alvoAgora < r.alvo ? ' Como ' + todo + ' já começou, ' + per.neste + ' valem ' + valorMeta(r, alvoAgora) + '.' : '');
    }
    montar();
    if (editar) {
      f.appendChild(el('p', 'muted pequeno', 'Mudar o alvo ou os dias vale ' + (PERIODOS[periodo].deste || 'de hoje') + ' em diante. O que já passou fica como estava. Para contar outra coisa, crie outra meta.'));
      const enc = el('button', 'link', 'Encerrar a meta e guardar o histórico'); enc.type = 'button';
      enc.onclick = () => { if (!confirm('Encerrar a meta "' + item.titulo + '"? O histórico continua guardado.')) return; encerrarMeta(item); fecharFolha(); salvou('Meta encerrada'); };
      f.appendChild(enc);
    }
    botoesForm(f, editar, () => {
      if (!confirm('Apagar a meta "' + item.titulo + '"? O XP que você já ganhou continua.')) return;
      remover('Metas', item.id); fecharFolha(); salvou('Meta apagada');
    });
    f.onsubmit = (ev) => {
      ev.preventDefault(); const t = titulo.value.trim().replace(/\s+/g, ' '); const r = rascunho(); const recusar = (txt) => { avisar(txt, 4000); if (alvo) alvo.foco.focus(); };
      if (!t) { avisar('Dê um nome à meta'); titulo.focus(); return; }
      if (!r.alvo) { recusar('Coloque o alvo da meta'); return; }
      if (med.faixa && (r.alvo < med.faixa[0] || r.alvo > med.faixa[1])) { recusar('Coloque um alvo entre ' + valorMeta(r, med.faixa[0]) + ' e ' + valorMeta(r, med.faixa[1])); return; }
      const todos = semDias() || dias.length === 7; if (!todos && !dias.length) { avisar('Escolha pelo menos um dia da semana'); return; }
      const cabem = { semana: todos ? 7 : dias.length, mes: todos ? 28 : dias.length * 4 }[periodo] || 1;
      if (med.id === 'dias' && r.alvo > cabem) { recusar('Com esses dias, cabem até ' + cabem); return; }
      if (med.tipo === 'tempo' && r.alvo > 1440 * cabem) { recusar('Esse tempo não cabe nos dias escolhidos'); return; }
      const nova = {
        id: editar ? item.id : novoId(), titulo: t, modulo: fo.modulo.id, fonte: fo.fonte, tipo: r.tipo, periodo, alvo: r.alvo, unidade: r.unidade,
        dias_semana: todos ? '' : dias.slice().sort().join(','), inicio: editar ? item.inicio : hoje(), fim: '', seguinte: '', registrado_em: new Date().toISOString(),
        medida: editar ? item.medida || '' : med.id, filtro: editar ? item.filtro || '' : opcoes.map(([v]) => String(v)).filter((v) => grupos.includes(v)).join('|'), sentido,
      };
      const igual = metasAtuais().find((m) => m.id !== nova.id && mesmaMeta(m, nova));
      if (igual && !editar) { avisar('Você já tem esta meta: ' + descreverMeta(igual) + '. Mude o alvo nela.', 5000); return; }
      if (salvarSugestao) salvarSugestao(r.alvo);
      salvarMeta(nova, item); fecharFolha(); salvou(editar ? 'Meta salva' : 'Meta criada');
    };
    c.appendChild(f);
  });
}

// ---------- Aba Metas ----------
// o = { titulo, descricao, parte, texto, passou, abrir, botao: [texto, função] }
function cartaoDeMeta(o) {
  const c = el('section', 'card meta-card' + (o.passou ? ' passou' : ''));
  const topo = el('button', 'meta-topo'); topo.type = 'button'; topo.setAttribute('aria-label', 'Abrir a meta ' + o.titulo); topo.onclick = o.abrir;
  const t = el('span', 'item-txt'); t.appendChild(el('b', '', o.titulo)); o.descricao.filter(Boolean).forEach((x) => t.appendChild(el('small', '', x))); topo.appendChild(t); topo.appendChild(el('span', 'seta', '›')); c.appendChild(topo);
  const b = el('div', 'nv-barra'); const i = el('i'); i.style.width = Math.min(100, 100 * o.parte).toFixed(1) + '%'; b.appendChild(i); c.appendChild(b);
  const pe = el('div', 'meta-pe'); pe.appendChild(el('span', 'muted pequeno', o.texto));
  const r = el('button', 'link', o.botao[0]); r.type = 'button'; r.onclick = o.botao[1]; pe.appendChild(r); c.appendChild(pe); return c;
}
function cartaoMeta(m) {
  const h = hoje(); const e = metaNoDia(m, h); const per = periodoDe(m); const de = per.de(h); const f = fontesDeMeta()[m.fonte];
  const feito = somaEntre(m, de, per.ate(h)); const alvo = per.longo ? alvoDoPeriodo(m, de) : alvoDoDia(m, h);
  const cumprida = !ehLimite(m) && feito >= alvo, passou = ehLimite(m) && feito > alvo;
  let txt = m.tipo === 'feito' ? (cumprida ? 'Feito hoje' : 'Falta fazer hoje') : (per.longo ? per.botao : 'Hoje') + ': ' + deQuanto(m, feito, alvo) + (cumprida ? (m.periodo === 'mes' ? ' · cumprido' : ' · cumprida') : passou ? ' · passou do limite' : '');
  if (!per.longo && !cumprida && !diaEscolhido(m, h)) txt = 'Hoje não é dia desta meta';
  else if (per.longo && !ehLimite(m) && !cumprida && e && e.alvo && m.medida !== 'dias') txt += ' · hoje ' + deQuanto(m, e.feito, e.alvo);
  const tela = f.tela || f.modulo.tela;
  return cartaoDeMeta({ titulo: m.titulo, descricao: [descreverMeta(m), f.origem ? f.origem(m) : ''], parte: alvo ? feito / alvo : 0, texto: alvo ? txt : 'Falta dado no Perfil para calcular', passou: passou && !!alvo, abrir: () => abrirMeta(m),
    botao: f.marcar && e ? [e.pronta ? 'Desmarcar' : 'Marcar', () => f.marcar(h)] : ['Abrir ' + SECOES[tela][0], () => irPara(tela)] });
}
/* A meta que o módulo já traz pronta, sem cadastro (campo metaDoDia, em MODULOS): fazer o que ele pôs em cada dia, com tarefas(dia).
 * É o treino do programa e a conta que vence. { feitos, total, falta } entre dois dias; falta = os de hoje que ainda não foram feitos. */
function doDiaEntre(mod, de, ate) {
  const l = diasEntre(de, ate).flatMap((d) => mod.tarefas(d).map((x) => ({ d, x })));
  return { feitos: l.filter(({ x }) => x.feito).length, total: l.length, falta: l.filter(({ d, x }) => d === hoje() && !x.feito).map(({ x }) => x.titulo) };
}
function cartaoDoDia(mod) {
  const o = mod.metaDoDia, per = PERIODOS[o.periodo], h = hoje(); const r = doDiaEntre(mod, per.de(h), per.ate(h)); if (!r.total) return null;
  return cartaoDeMeta({ titulo: o.titulo(), descricao: [o.descricao()], parte: r.feitos / r.total, texto: per.botao + ': ' + r.feitos + ' de ' + r.total + (r.feitos === r.total ? (o.periodo === 'mes' ? ' · cumprido' : ' · cumprida') : r.falta.length ? ' · hoje: ' + r.falta.join(', ') : ''),
    abrir: () => irPara(o.abre || o.tela), botao: ['Abrir ' + SECOES[o.tela][0], () => irPara(o.tela)] });
}
function desenharMetas() {
  const box = $('m-lista'); box.innerHTML = ''; const lista = metasAtuais();
  const possiveis = Object.keys(fontesDeMeta()).length;
  $('m-nova').classList.toggle('escondido', !possiveis);
  MODULOS.forEach((mod) => {
    const l = lista.filter((m) => temFonte(m) && moduloDaMeta(m) === mod.id).map(cartaoMeta); const doDia = mod.metaDoDia && cartaoDoDia(mod); if (doDia) l.unshift(doDia); if (!l.length) return;
    box.appendChild(el('div', 'rotulo', mod.nome)); l.forEach((x) => box.appendChild(x));
  });
  $('m-vazio').classList.toggle('escondido', !!box.children.length);
  $('m-vazio-txt').textContent = 'Crie uma meta por dia, semana ou mês. O app confere pelos registros de cada módulo e refaz a conta conforme você avança.';
  const fim = estado.metas.filter((m) => m.fim && !m.seguinte).sort((a, b) => (a.fim < b.fim ? 1 : -1));
  $('m-encerradas').classList.toggle('escondido', !fim.length); const ul = $('m-fim'); ul.innerHTML = '';
  fim.forEach((m) => {
    const li = el('li'); const t = el('div', 'item-txt'); t.appendChild(el('span', 'ml', m.titulo)); t.appendChild(el('small', '', descreverMeta(m) + ' · até ' + diaCurto(m.fim))); li.appendChild(t);
    const b = el('button', 'editar', 'Apagar'); b.type = 'button'; b.setAttribute('aria-label', 'Apagar a meta ' + m.titulo);
    b.onclick = () => { if (confirm('Apagar a meta "' + m.titulo + '"? O XP que você já ganhou continua.')) { remover('Metas', m.id); salvou('Meta apagada'); } }; li.appendChild(b); ul.appendChild(li);
  });
}
$('m-nova').onclick = escolherMeta;
