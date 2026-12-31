/* O que o G•uia conta para a evolução: tarefas e lembretes feitos. As regras de XP ficam em nucleo/evolucao.js.
 *
 * Os arquivos dividem as mesmas variáveis e são carregados em ordem pelo index.html.
 */
'use strict';

evolucao.modulo('guia', {
  fatos() {
    const diaLocal = (t) => (t ? iso(new Date(t)) : '');
    const tarefas = {}; estado.tarefas.forEach((t) => { tarefas[t.id] = t; });
    const lista = []; const unicas = {};
    estado.conclusoes.slice().sort((a, b) => (String(a.registrado_em) < String(b.registrado_em) ? -1 : 1)).forEach((c) => {
      const t = tarefas[c.tarefa_id]; if (!t) return;
      const marcado = diaLocal(c.registrado_em) || c.dia;
      const unica = t.frequencia === 'unica';
      lista.push({
        tipo: 'tarefa.concluida', variante: PESO[prioridadeDe(t)] <= PESO.alta ? 'prioritaria' : 'comum',
        ref: c.id, marcado: c.registrado_em, motivo: t.titulo,
        // "uma vez" adiantada vale no dia em que foi feita; a que se repete espera o dia dela
        dia: unica && marcado < c.dia ? marcado : c.dia,
        atrasada: marcado > somaDias(c.dia, 1), // até o dia seguinte ainda vale
        jaPontuou: unica && !!unicas[t.id],     // mudar a data e marcar de novo não pontua outra vez
      });
      unicas[t.id] = 1;
    });
    estado.lembretes.filter((l) => l.feito_em).forEach((l) => lista.push({
      tipo: 'lembrete.concluido', ref: l.id, dia: diaLocal(l.feito_em), marcado: l.feito_em, motivo: l.titulo,
    }));
    return lista;
  },
  existe: (tipo, ref) => (tipo === 'tarefa.concluida'
    ? estado.tarefas.some((t) => t.id === ref.split('@')[0])
    : estado.lembretes.some((l) => l.id === ref)),
});

// ---------- Faixa de nível no Início ----------
const numero = (n) => Number(n).toLocaleString('pt-BR');
const dataCompleta = (d) => d.split('-').reverse().join('/');
const contagemComecou = () => hoje() >= evolucao.INICIO;
function barraNivel(r) {
  const b = el('div', 'nv-barra'); b.setAttribute('role', 'img'); b.setAttribute('aria-label', Math.floor(r.parte * 100) + '% do caminho até o próximo nível');
  const i = el('i'); i.style.width = (r.parte * 100).toFixed(1) + '%'; b.appendChild(i); return b;
}
const textoFalta = (r) => (!contagemComecou() ? 'A contagem começa em ' + dataCompleta(evolucao.INICIO)
  : r.proximo ? 'Faltam ' + numero(r.falta) + ' XP para ' + r.proximo : 'Você chegou ao último nível');
function desenharFaixaNivel() {
  const box = $('inicio-nivel'); box.innerHTML = '';
  const r = evolucao.resumo();
  const b = el('button', 'card nv-faixa'); b.type = 'button';
  b.appendChild(el('span', 'nv-selo', String(r.nivel)));
  const t = el('span', 'nv-txt');
  const linha = el('span', 'nv-linha'); linha.appendChild(el('b', '', r.nome)); linha.appendChild(el('span', '', numero(r.xp) + ' XP')); t.appendChild(linha);
  t.appendChild(barraNivel(r)); t.appendChild(el('small', '', textoFalta(r)));
  b.appendChild(t); b.appendChild(el('span', 'seta', '›'));
  b.setAttribute('aria-label', 'Nível ' + r.nivel + ', ' + r.nome + ', ' + numero(r.xp) + ' XP. ' + textoFalta(r) + '. Abrir a Evolução');
  b.onclick = () => irPara('evolucao'); box.appendChild(b);
}

// ---------- Tela Evolução ----------
const TIPOS_XP = { 'tarefa.concluida': 'Tarefa', 'lembrete.concluido': 'Lembrete', 'meta.dia': 'Meta do dia', 'meta.semana': 'Meta da semana' };
const DIAS_HISTORICO = 14; // quantos dias com registro aparecem de cada vez
let diasHistorico = DIAS_HISTORICO;

function abrirOrigem(r) {
  if (r.modulo === 'metas') {
    const m = estado.metas.find((x) => x.id === r.ref.split('@')[0]);
    if (!m) avisar('Essa meta foi apagada. O XP continua valendo.'); else if (m.fim) avisar('Essa meta foi encerrada ou mudou depois. O XP continua valendo.'); else abrirMeta(m);
    return;
  }
  const item = r.tipo === 'tarefa.concluida' ? estado.tarefas.find((t) => t.id === r.ref.split('@')[0]) : estado.lembretes.find((l) => l.id === r.ref);
  if (!item) { avisar('Esse item foi apagado. O XP continua valendo.'); return; }
  if (r.tipo === 'tarefa.concluida') abrirTarefa(item); else abrirLembrete(item);
}
function linhaXp(r) {
  const vale = evolucao.vale(r);
  const li = el('li', 'item-clica' + (vale ? '' : ' desfeito'));
  const t = el('div', 'item-txt'); t.appendChild(el('span', 'ml', r.motivo));
  t.appendChild(el('small', '', [TIPOS_XP[r.tipo] || r.tipo, vale ? r.nota : 'desfeito'].filter(Boolean).join(' · ')));
  li.appendChild(t); li.appendChild(el('span', 'xp-valor', vale && r.xp ? '+' + r.xp : '0'));
  li.onclick = () => abrirOrigem(r);
  return li;
}
function desenharEvolucao() {
  const r = evolucao.resumo(); const h = hoje();
  const topo = $('e-nivel'); topo.innerHTML = '';
  const cab = el('div', 'nv-cab'); cab.appendChild(el('span', 'nv-selo grande', String(r.nivel)));
  const t = el('div'); t.appendChild(el('small', 'muted', 'Nível ' + r.nivel)); t.appendChild(el('h2', '', r.nome));
  if (r.desde) t.appendChild(el('small', 'muted', 'desde ' + dataCompleta(r.desde)));
  cab.appendChild(t); topo.appendChild(cab); topo.appendChild(barraNivel(r));
  topo.appendChild(el('p', 'muted pequeno nv-falta', numero(r.xp) + (r.ate ? ' de ' + numero(r.ate) : '') + ' XP · ' + textoFalta(r)));
  const nums = el('div', 'nv-nums');
  const segunda = somaDias(h, -((dataDe(h).getDay() + 6) % 7));
  [['Hoje', evolucao.ganhoEntre(h, h)], ['Nesta semana', evolucao.ganhoEntre(segunda, h)]].forEach(([n, v]) => {
    const c = el('div'); c.appendChild(el('b', '', numero(v) + ' XP')); c.appendChild(el('small', 'muted', n)); nums.appendChild(c);
  });
  topo.appendChild(nums);

  const niveis = $('e-niveis'); niveis.innerHTML = '';
  evolucao.niveis().forEach((n) => {
    const li = el('li', n.alcancado ? '' : 'futuro'); li.appendChild(el('span', 'nv-selo', String(n.n)));
    const x = el('div', 'item-txt'); x.appendChild(el('span', 'ml', n.nome)); if (n.dia) x.appendChild(el('small', '', 'alcançado em ' + dataCompleta(n.dia)));
    li.appendChild(x); li.appendChild(el('span', 'muted pequeno', numero(n.xp) + ' XP')); niveis.appendChild(li);
  });

  const box = $('e-historico'); box.innerHTML = '';
  const hist = evolucao.historico(); const porDia = {}; const dias = [];
  hist.forEach((x) => { if (!porDia[x.dia]) { porDia[x.dia] = []; dias.push(x.dia); } porDia[x.dia].push(x); });
  if (!dias.length) {
    box.appendChild(el('div', 'rotulo', 'Histórico de XP'));
    box.appendChild(el('p', 'muted pequeno nada-hoje', contagemComecou() ? 'Marque uma tarefa, um lembrete ou uma meta para ganhar o primeiro XP.' : 'O que você marcar a partir de ' + dataCompleta(evolucao.INICIO) + ' aparece aqui.'));
  }
  dias.slice(0, diasHistorico).forEach((d) => grupo(box, nomeDia(d) + ' · ' + evolucao.ganhoEntre(d, d) + ' XP', porDia[d].map(linhaXp)));
  if (dias.length > diasHistorico) {
    const b = el('button', 'link centro-bloco', 'Ver dias anteriores'); b.type = 'button';
    b.onclick = () => { diasHistorico += DIAS_HISTORICO; desenharEvolucao(); }; box.appendChild(b);
  }
}

// ---------- Subiu de nível ----------
function festejarNivel(n) {
  const nome = evolucao.niveis()[n - 1].nome;
  abrirFolha('Novo nível', (c) => {
    const b = el('div', 'nv-festa'); b.appendChild(el('span', 'nv-selo grande', String(n)));
    b.appendChild(el('h2', '', nome)); b.appendChild(el('p', 'muted', textoFalta(evolucao.resumo()) + '.'));
    const ok = el('button', 'primario largo', 'Continuar'); ok.type = 'button'; ok.onclick = fecharFolha; b.appendChild(ok);
    c.appendChild(b);
  });
}
