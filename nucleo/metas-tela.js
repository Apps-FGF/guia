/* Metas: a aba Metas, o cadastro e a linha que aparece entre as tarefas do dia.
 * As metas possíveis vêm dos módulos (campo metas em MODULOS); aqui não há nada próprio de um módulo.
 * As contas estão em nucleo/metas.js. Os arquivos dividem as mesmas variáveis e são carregados em ordem pelo index.html.
 */
'use strict';

const textoTempo = (min) => { const h = Math.floor(min / 60), m = Math.round(min % 60); return h ? h + 'h' + (m ? dd(m) : '') : m + ' min'; };
const textoNumero = (n) => Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
const valorMeta = (m, v) => (m.tipo === 'tempo' ? textoTempo(v) : m.unidade === 'R$' ? 'R$ ' + textoNumero(v) : textoNumero(v) + (m.unidade ? ' ' + (Number(v) === 1 ? m.unidade.replace(/s$/, '') : m.unidade) : ''));
const deQuanto = (m, feito, alvo) => (m.tipo === 'tempo' ? textoTempo(feito) : textoNumero(feito)) + ' de ' + valorMeta(m, alvo);
// "1.000" = mil, como se escreve aqui
const semMilhar = (s) => (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(String(s).trim()) ? String(s).replace(/\./g, '') : s);
const lerNumero = (s) => { const n = Number(String(s).trim().replace(',', '.')); return isFinite(n) && n > 0 ? arred(n) : 0; };

function descreverMeta(m) {
  const dias = String(m.dias_semana || '').split(',').filter(Boolean);
  const quais = !dias.length || dias.length === 7 ? 'todos os dias' : SEMANA.filter(([v]) => dias.includes(v)).map(([, n]) => n).join(', ');
  return (m.tipo === 'feito' ? 'Fazer no dia' : valorMeta(m, m.alvo) + ' ' + periodoDe(m).por) + ' · ' + quais;
}

// ---------- A tarefa que a meta gera ----------
function linhaMeta(m, e, dia, extra) {
  const h = hoje(); let t = '';
  const per = periodoDe(m);
  if (per.longo) {
    const quanto = deQuanto(m, e.periodo.feito, e.periodo.alvo); const s = per.nome + ' ' + quanto;
    if (e.periodo.cumprido) t = per.cumprido + ' · ' + quanto;
    else if (e.falhou) t = per.perdido + ' · ' + quanto;
    else if (dia > h) t = 'previsto ' + valorMeta(m, e.alvo) + ' · ' + s;
    else if (dia < h) t = (e.pronta ? valorMeta(m, e.feito) : deQuanto(m, e.feito, e.alvo) + ', o resto foi para os outros dias');
    else t = (e.pronta ? 'parte de hoje feita' : 'hoje ' + deQuanto(m, e.feito, e.alvo)) + ' · ' + s;
  } else if (m.tipo !== 'feito') t = deQuanto(m, e.feito, e.alvo);
  if (e.falhou && !per.longo) t = ['não cumprida', t].filter(Boolean).join(' · ');
  const f = fontesDeMeta()[m.fonte];
  const li = itemLinha({
    titulo: m.titulo, detalhe: [extra, t, f.detalhe ? f.detalhe() : ''].filter(Boolean).join(' · '), feito: e.pronta, atrasado: e.falhou,
    marcar: () => registrarMeta(m, dia, true), abrir: () => registrarMeta(m, dia),
  });
  li.classList.add('da-meta');
  const parte = e.pronta || !e.alvo ? 0 : Math.min(1, e.feito / e.alvo);
  if (parte) { const b = li.querySelector('.marcar'); b.classList.add('parcial'); b.style.setProperty('--parte', Math.round(parte * 360) + 'deg'); }
  if (!f.marcar) li.querySelector('.marcar').setAttribute('aria-label', 'Registrar em ' + m.titulo);
  return li;
}
// quem registra é o módulo: marca direto, se ele souber, ou abre a tela dele no dia
function registrarMeta(m, dia, marcar) {
  if (dia > hoje()) { avisar('Registre no dia em que fizer.'); return; }
  const f = fontesDeMeta()[m.fonte]; (marcar && f.marcar || f.abrir)(dia);
}
const linhasMetas = (dia) => metasDoDia(dia).map(({ m, e }) => linhaMeta(m, e, dia));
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
// lista do que dá para virar meta, por módulo
function escolherMeta() {
  const fontes = Object.values(fontesDeMeta());
  abrirFolha('Nova meta', (c) => {
    c.appendChild(el('p', 'muted', 'Escolha o que acompanhar. O app cria as tarefas do dia sozinho.'));
    MODULOS.forEach((mod) => {
      const l = fontes.filter((f) => f.modulo === mod && !f.oculta); if (!l.length) return;
      c.appendChild(el('div', 'rotulo', mod.nome)); const ul = el('ul');
      l.forEach((f) => {
        const li = el('li', 'item-clica'); const t = el('div', 'item-txt'); t.appendChild(el('span', 'ml', f.titulo));
        t.appendChild(el('small', '', f.tipo === 'feito' ? 'fazer no dia' : (f.tipo === 'tempo' ? 'tempo' : f.unidade || 'quantidade') + ' por ' + f.periodos.map((p) => PERIODOS[p].botao.toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' ou $1')));
        li.appendChild(t); li.appendChild(el('span', 'marca-escolha', '›')); li.onclick = f.criar || (() => abrirMeta(null, f.fonte)); ul.appendChild(li);
      });
      c.appendChild(ul);
    });
  });
}
function abrirMeta(item, fonte) {
  const editar = !!item; const fo = fontesDeMeta()[editar ? item.fonte : fonte]; if (!fo) return;
  if (editar && fo.editar) { fo.editar(); return; }
  const tipo = editar ? item.tipo : fo.tipo, unidade = editar ? item.unidade : fo.unidade || '';
  let periodo = editar ? item.periodo : tipo === 'feito' ? 'dia' : fo.periodos[0];
  let dias = editar && item.dias_semana ? String(item.dias_semana).split(',').filter(Boolean) : SEMANA.map(([v]) => v);
  abrirFolha(editar ? 'Editar meta' : 'Nova meta', (c) => {
    const f = el('form', 'formulario'); f.noValidate = true;
    const titulo = campo(f, 'Meta', 'input', { maxlength: 80, autocomplete: 'off' }, editar ? item.titulo : fo.titulo);
    let rotAlvo = null, alvo = null;
    // o período não muda depois: os dias que já passaram perderiam o sentido
    if (!editar && tipo !== 'feito' && fo.periodos.length > 1) {
      f.appendChild(el('span', 'rot-campo', 'Conta por'));
      const seg = segmentado(fo.periodos.map((p) => [p, PERIODOS[p].botao]), periodo, (v) => { periodo = v; prever(); });
      if (fo.periodos.length > 2) seg.classList.add('tres'); f.appendChild(seg);
    }
    let salvarSugestao = null; const antesDoAlvo = el('div', 'formulario'); if (fo.sugerir) f.appendChild(antesDoAlvo);
    if (tipo !== 'feito') { rotAlvo = el('span', 'rot-campo'); f.appendChild(rotAlvo); alvo = camposAlvo(f, { tipo, unidade }, editar ? Number(item.alvo) : 0); alvo.campos.forEach((i) => { i.oninput = () => prever(); }); }
    f.appendChild(el('span', 'rot-campo', 'Em quais dias'));
    const esc = el('div', 'escolhas dias-semana');
    SEMANA.forEach(([v, n]) => {
      const b = el('button', '', n); b.type = 'button'; b.setAttribute('aria-pressed', String(dias.includes(v)));
      b.onclick = () => { dias = dias.includes(v) ? dias.filter((d) => d !== v) : dias.concat(v); b.setAttribute('aria-pressed', String(dias.includes(v))); prever(); }; esc.appendChild(b);
    });
    f.appendChild(esc);
    const previa = el('p', 'previa-meta'); previa.setAttribute('role', 'status'); f.appendChild(previa);
    const rascunho = () => ({ tipo, periodo, unidade, alvo: alvo ? alvo.ler() : 1 });
    function prever() {
      const r = rascunho(); const per = PERIODOS[periodo]; if (rotAlvo) rotAlvo.textContent = 'Quanto ' + per.por;
      if (!r.alvo || !dias.length) { previa.textContent = 'O app cria as tarefas do dia a partir desta meta.'; return; }
      // criada no meio do período, a primeira vez é proporcional
      const esta = Object.assign({ inicio: editar ? item.inicio : hoje(), dias_semana: dias.join(',') }, r); const de = per.de(hoje());
      const alvoAgora = per.longo ? alvoDoPeriodo(esta, de) : r.alvo;
      previa.textContent = !per.longo ? 'O app cria uma tarefa' + (tipo === 'feito' ? '' : ' de ' + valorMeta(r, r.alvo)) + ' em cada dia escolhido.'
        : 'O app cria tarefas de cerca de ' + valorMeta(r, dividir(r, r.alvo, diasEscolhidosEntre(esta, de, per.ate(de)))) + ' em cada dia escolhido. O que faltar num dia vai para os seguintes, ' + per.ultimo + '. A meta é cumprida com ' + valorMeta(r, r.alvo) + ' ' + per.por + '.'
          + (alvoAgora < r.alvo ? ' Como ' + (periodo === 'mes' ? 'o mês' : 'a semana') + ' já começou, ' + per.neste + ' valem ' + valorMeta(r, alvoAgora) + '.' : '');
    }
    if (fo.sugerir) salvarSugestao = fo.sugerir(antesDoAlvo, !editar, (v) => { alvo.definir(v); prever(); });
    prever();
    if (editar) {
      f.appendChild(el('p', 'muted pequeno', 'Mudar o alvo ou os dias vale ' + (PERIODOS[periodo].deste || 'de hoje') + ' em diante. O que já passou fica como estava.'));
      const enc = el('button', 'link', 'Encerrar a meta e guardar o histórico'); enc.type = 'button';
      enc.onclick = () => { if (!confirm('Encerrar a meta "' + item.titulo + '"? Ela para de criar tarefas, e o histórico continua guardado.')) return; encerrarMeta(item); fecharFolha(); salvou('Meta encerrada'); };
      f.appendChild(enc);
    }
    botoesForm(f, editar, () => {
      if (!confirm('Apagar a meta "' + item.titulo + '"? O XP que você já ganhou continua.')) return;
      remover('Metas', item.id); fecharFolha(); salvou('Meta apagada');
    });
    f.onsubmit = (ev) => {
      ev.preventDefault(); const t = titulo.value.trim().replace(/\s+/g, ' '); const r = rascunho();
      if (!t) { avisar('Dê um nome à meta'); titulo.focus(); return; }
      if (!r.alvo) { avisar('Coloque o alvo da meta'); alvo.foco.focus(); return; }
      if (fo.faixa && (r.alvo < fo.faixa[0] || r.alvo > fo.faixa[1])) { avisar('Coloque um alvo entre ' + valorMeta(r, fo.faixa[0]) + ' e ' + valorMeta(r, fo.faixa[1])); alvo.foco.focus(); return; }
      if (!dias.length) { avisar('Escolha pelo menos um dia da semana'); return; }
      if (tipo === 'tempo' && r.alvo > 1440 * ({ semana: dias.length, mes: dias.length * 4 }[periodo] || 1)) { avisar('Esse tempo não cabe nos dias escolhidos'); alvo.foco.focus(); return; }
      if (salvarSugestao) salvarSugestao(r.alvo);
      salvarMeta({
        id: editar ? item.id : novoId(), titulo: t, modulo: fo.modulo.id, fonte: fo.fonte, tipo, periodo, alvo: r.alvo, unidade,
        dias_semana: dias.length === 7 ? '' : dias.slice().sort().join(','), inicio: editar ? item.inicio : hoje(), fim: '', seguinte: '', registrado_em: new Date().toISOString(),
      }, item);
      fecharFolha(); salvou(editar ? 'Meta salva' : 'Meta criada');
    };
    c.appendChild(f);
  });
}

// ---------- Aba Metas ----------
function cartaoMeta(m) {
  const h = hoje(); const e = metaNoDia(m, h); const per = periodoDe(m); const de = per.de(h);
  const feito = somaEntre(m, de, per.ate(h)); const alvo = per.longo ? alvoDoPeriodo(m, de) : alvoDoDia(m, h);
  const c = el('section', 'card meta-card');
  const topo = el('button', 'meta-topo'); topo.type = 'button'; topo.setAttribute('aria-label', 'Editar a meta ' + m.titulo); topo.onclick = () => abrirMeta(m);
  const t = el('span', 'item-txt'); t.appendChild(el('b', '', m.titulo)); t.appendChild(el('small', '', descreverMeta(m))); topo.appendChild(t); topo.appendChild(el('span', 'seta', '›')); c.appendChild(topo);
  const b = el('div', 'nv-barra'); const i = el('i'); i.style.width = Math.min(100, 100 * feito / alvo).toFixed(1) + '%'; b.appendChild(i); c.appendChild(b);
  const pe = el('div', 'meta-pe'); const cumprida = feito >= alvo;
  let txt = m.tipo === 'feito' ? (cumprida ? 'Feito hoje' : 'Falta fazer hoje') : (per.longo ? per.botao : 'Hoje') + ': ' + deQuanto(m, feito, alvo) + (cumprida ? (m.periodo === 'mes' ? ' · cumprido' : ' · cumprida') : '');
  if (!per.longo && !cumprida && !diaEscolhido(m, h)) txt = 'Hoje não é dia desta meta';
  else if (per.longo && !cumprida && e && e.alvo) txt += ' · hoje ' + deQuanto(m, e.feito, e.alvo);
  pe.appendChild(el('span', 'muted pequeno', txt));
  const r = el('button', 'cinza', 'Registrar'); r.type = 'button'; r.setAttribute('aria-label', 'Registrar: ' + m.titulo); r.onclick = () => registrarMeta(m, h);
  pe.appendChild(r); c.appendChild(pe); return c;
}
function desenharMetas() {
  const box = $('m-lista'); box.innerHTML = ''; const lista = metasAtuais();
  const possiveis = Object.keys(fontesDeMeta()).length;
  $('m-nova').classList.toggle('escondido', !possiveis);
  $('m-vazio').classList.toggle('escondido', !!lista.length);
  $('m-vazio-txt').textContent = possiveis ? 'Crie uma meta por dia, semana ou mês. O app cria as tarefas do dia e refaz a conta conforme você avança.'
    : 'Cada módulo que entrar no Gênese traz as metas dele. Você escolhe a meta aqui, e o app cria as tarefas do dia e confere pelos registros do módulo.';
  MODULOS.forEach((mod) => {
    const l = lista.filter((m) => temFonte(m) && moduloDaMeta(m) === mod.id); if (!l.length) return;
    box.appendChild(el('div', 'rotulo', mod.nome)); l.forEach((m) => box.appendChild(cartaoMeta(m)));
  });
  const fim = estado.metas.filter((m) => m.fim && !m.seguinte).sort((a, b) => (a.fim < b.fim ? 1 : -1));
  $('m-encerradas').classList.toggle('escondido', !fim.length); const ul = $('m-fim'); ul.innerHTML = '';
  fim.forEach((m) => {
    const li = el('li'); const t = el('div', 'item-txt'); t.appendChild(el('span', 'ml', m.titulo)); t.appendChild(el('small', '', descreverMeta(m) + ' · até ' + diaCurto(m.fim))); li.appendChild(t);
    const b = el('button', 'editar', 'Apagar'); b.type = 'button'; b.setAttribute('aria-label', 'Apagar a meta ' + m.titulo);
    b.onclick = () => { if (confirm('Apagar a meta "' + m.titulo + '"? O XP que você já ganhou continua.')) { remover('Metas', m.id); salvou('Meta apagada'); } }; li.appendChild(b); ul.appendChild(li);
  });
}
$('m-nova').onclick = escolherMeta;
