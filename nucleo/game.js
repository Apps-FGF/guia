/* Game: os resultados da pessoa no jogo do Gênese. É uma aba do Painel (nucleo/painel.js) e junta todos os módulos.
 * Nível, XP e histórico saem de nucleo/evolucao.js, que tem as regras. As medalhas ainda não têm regra: a tela só guarda o lugar delas.
 * Até a 1.26.0 era a tela Evolução, no G•uia. Os arquivos dividem as mesmas variáveis e são carregados em ordem pelo index.html.
 */
'use strict';

// ---------- Nível no topo do Início ----------
const numero = (n) => Number(n).toLocaleString('pt-BR');
const contagemComecou = () => hoje() >= evolucao.INICIO;
const textoFalta = (r) => (!contagemComecou() ? 'A contagem começa em ' + dataCompleta(evolucao.INICIO)
  : r.proximo ? 'Faltam ' + numero(r.falta) + ' XP para ' + r.proximo : 'Você chegou ao último nível');
const anelNivel = (r, cls, texto) => anel([{ valor: r.parte }], 1, cls, [String(r.nivel), texto]);
function desenharSeloNivel() {
  const box = $('topo-acao'); box.innerHTML = '';
  const r = evolucao.resumo();
  const b = el('button', 'selo-nivel'); b.type = 'button'; b.appendChild(anelNivel(r, 'selo'));
  b.setAttribute('aria-label', 'Nível ' + r.nivel + ', ' + r.nome + ', ' + numero(r.xp) + ' XP. ' + textoFalta(r) + '. Abrir o Game');
  b.onclick = abrirGame; box.appendChild(b);
}

// ---------- Aba Game ----------
const TIPOS_XP = { 'tarefa.concluida': 'Tarefa', 'lembrete.concluido': 'Lembrete', 'treino.planejado': 'Treino do programa', 'conta.paga': 'Conta paga', 'meta.dia': 'Meta do dia', 'meta.semana': 'Meta da semana', 'meta.mes': 'Meta do mês' };
const DIAS_HISTORICO = 14; // quantos dias com registro aparecem de cada vez
let diasHistorico = DIAS_HISTORICO;

function abrirOrigem(r) {
  if (r.modulo === 'metas') {
    const m = estado.metas.find((x) => x.id === r.ref.split('@')[0]);
    if (!m) avisar('Essa meta foi apagada. O XP continua valendo.'); else if (m.fim) avisar('Essa meta foi encerrada ou mudou depois. O XP continua valendo.'); else abrirMeta(m);
    return;
  }
  if (r.tipo === 'treino.planejado') {
    const dia = r.ref.startsWith('dia@') && r.ref.slice(4); const t = estado.treinos.find((x) => (dia ? x.dia === dia && !x.plano_id : x.plano_id === r.ref)); // dia@: o treino feito no lugar do adiado
    if (t) abrirTreino({ treino: t }); else avisar(evolucao.vale(r) ? 'Esse treino foi apagado. O XP continua valendo.' : 'Esse treino foi apagado.');
    return;
  }
  if (r.tipo === 'conta.paga') {
    const l = estado.lancamentos.find((x) => x.id === r.ref), f = estado.faturas.find((x) => x.id === r.ref), c = f && cartaoPorId(f.cartao_id);
    if (l) abrirLancamento(l.tipo, l); else if (c) abrirFatura(c, f.mes); else avisar('Essa conta foi apagada. O XP continua valendo.');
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
function desenharGame() {
  const r = evolucao.resumo(); const h = hoje(), de = inicioDoPainel();
  const topo = $('e-nivel'); topo.innerHTML = '';
  const cab = el('div', 'anel-centro'); cab.appendChild(anelNivel(r, 'grande', r.nome)); topo.appendChild(cab);
  topo.appendChild(el('p', 'muted pequeno nv-falta', numero(r.xp) + (r.ate ? ' de ' + numero(r.ate) : '') + ' XP · ' + textoFalta(r) + (r.desde ? ' · desde ' + dataCompleta(r.desde) : '')));
  const nums = el('div', 'nv-nums');
  [['Hoje', evolucao.ganhoEntre(h, h)], [periodoPainel === 'semana' ? 'Nesta semana' : 'Em ' + SEMANAS_NO_PAINEL + ' semanas', evolucao.ganhoEntre(de, h)]].forEach(([n, v]) => {
    const c = el('div'); c.appendChild(el('b', '', numero(v) + ' XP')); c.appendChild(el('small', 'muted', n)); nums.appendChild(c);
  });
  topo.appendChild(nums); if (contagemComecou()) topo.appendChild(graficoXp(de));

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
    b.onclick = () => { diasHistorico += DIAS_HISTORICO; desenharGame(); }; box.appendChild(b);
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
