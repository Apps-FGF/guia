/* Reuniões, no G*alera: encontros de qualquer natureza (date, happy hour, piquenique, culto, aniversário...).
 * Cada uma é uma linha da aba Reunioes. As que se repetem também: os dias são calculados na hora por reuniaoNoDia.
 * Elas aparecem na Agenda do G•uia pelo campo agenda de MODULOS (modulos/galera.js).
 * Não são tarefas: não têm o que marcar, não entram na porcentagem do dia nem valem XP.
 *
 * Os arquivos dividem as mesmas variáveis e são carregados em ordem pelo index.html.
 */
'use strict';

const TIPOS_REUNIAO = ['Date', 'Happy hour', 'Piquenique', 'Evento', 'Aniversário', 'Reunião religiosa', 'Família', 'Trabalho'];
const REPETICOES = [['', 'Não repete'], ['semanal', 'Toda semana'], ['quinzenal', 'A cada 15 dias'], ['mensal', 'Todo mês'], ['anual', 'Todo ano']];
diaTela.reunioes = hoje(); // dia que já vem preenchido numa reunião nova

// ---------- Contas ----------
const diasPulados = (r) => String(r.pular || '').split(',').filter(Boolean);
function reuniaoNoDia(r, dia) {
  if (!ehDia(r.dia) || dia < r.dia) return false;
  if (!r.repete) return dia === r.dia;
  if ((ehDia(r.repete_ate) && dia > r.repete_ate) || diasPulados(r).includes(dia)) return false;
  const de = dataDe(r.dia), d = dataDe(dia);
  if (r.repete === 'semanal' || r.repete === 'quinzenal') return Math.round((d - de) / 86400000) % (r.repete === 'semanal' ? 7 : 14) === 0;
  // dia 31 em mês curto (e 29 de fevereiro) cai no último dia do mês
  const ultimo = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  return d.getDate() === Math.min(de.getDate(), ultimo) && (r.repete === 'mensal' || d.getMonth() === de.getMonth());
}
const reunioesDoDia = (dia) => estado.reunioes.filter((r) => reuniaoNoDia(r, dia)).sort((a, b) => porHora(a, b) || ordenarTitulo(a, b));
// a vez mais perto de hoje, para a frente (passo 1) ou para trás (passo -1), ou ''
function vezDaReuniao(r, passo) {
  const h = hoje();
  if (!r.repete) return (passo > 0 ? r.dia > h : r.dia < h) ? r.dia : '';
  let d = somaDias(h, passo);
  if (passo > 0 && d < r.dia) d = r.dia;
  if (passo < 0 && ehDia(r.repete_ate) && d > r.repete_ate) d = r.repete_ate;
  for (let i = 0; i < 1500 && d >= r.dia; i++, d = somaDias(d, passo)) { // 1500 dias: cobre um aniversário com um ano pulado
    if (passo > 0 && ehDia(r.repete_ate) && d > r.repete_ate) return '';
    if (reuniaoNoDia(r, d)) return d;
  }
  return '';
}
const fimVira = (r) => ehHora(r.hora_fim) && ehHora(r.hora) && r.hora_fim <= r.hora; // termina no dia seguinte
const jaPassou = (r, dia) => dia < hoje() || (dia === hoje() && !fimVira(r) && (ehHora(r.hora_fim) ? r.hora_fim <= horaAgora() : ehHora(r.hora) && somaHora(r.hora) <= horaAgora()));
const somaHora = (h) => (h >= '23:00' ? '24:00' : dd(Number(h.slice(0, 2)) + 1) + h.slice(2)); // sem hora de término, conta uma hora
const detalheReuniao = (r, extra) => [extra, r.tipo === r.titulo ? '' : r.tipo, r.hora_fim ? 'até ' + r.hora_fim : '', r.local, r.pessoas ? 'com ' + r.pessoas : ''].filter(Boolean).join(' · ');

// ---------- Cadastro ----------
function abrirReuniao(item, dia) {
  const editar = !!item; item = item || {};
  // os tipos que a pessoa já escreveu entram na lista
  const tipos = TIPOS_REUNIAO.slice();
  estado.reunioes.forEach((r) => { if (r.tipo && !tipos.some((t) => semAcento(t) === semAcento(r.tipo))) tipos.push(r.tipo); });
  let tipo = item.tipo || ''; let outro = false;
  abrirFolha(editar ? 'Editar reunião' : 'Nova reunião', (c) => {
    const f = el('form', 'formulario'); f.noValidate = true;
    const titulo = campo(f, 'O que é', 'input', { maxlength: 80, placeholder: 'ex.: Piquenique no parque', autocomplete: 'off' }, item.titulo);
    f.appendChild(el('span', 'rot-campo', 'Tipo (opcional)'));
    const esc = el('div', 'escolhas'); f.appendChild(esc);
    const boxOutro = el('div', 'campo-extra'); const nomeTipo = campo(boxOutro, 'Qual tipo', 'input', { maxlength: 30, placeholder: 'ex.: Show', autocomplete: 'off' });
    f.appendChild(boxOutro);
    const botoes = tipos.concat('Outro').map((t, i) => {
      const b = el('button', '', t); b.type = 'button'; const ehOutro = i === tipos.length;
      b.onclick = () => { if (ehOutro) { outro = !outro; tipo = ''; } else { outro = false; tipo = tipo === t ? '' : t; } mostrar(); if (outro) nomeTipo.focus(); };
      esc.appendChild(b); return b;
    });
    const diaI = campo(f, 'Dia', 'input', { type: 'date' }, item.dia || dia || diaTela.reunioes);
    const duas = el('div', 'duas'); f.appendChild(duas);
    const hora = campo(duas, 'Começa (opcional)', 'input', { type: 'time' }, item.hora);
    const fim = campo(duas, 'Termina (opcional)', 'input', { type: 'time' }, item.hora_fim);
    const local = campo(f, 'Onde (opcional)', 'input', { maxlength: 100, autocomplete: 'off' }, item.local);
    const pessoas = campo(f, 'Com quem (opcional)', 'input', { maxlength: 120, autocomplete: 'off' }, item.pessoas);
    const repete = campo(f, 'Repete', 'select', { opcoes: REPETICOES }, item.repete || '');
    const boxAte = el('div', 'campo-extra'); const ate = campo(boxAte, 'Até quando (opcional)', 'input', { type: 'date' }, item.repete_ate);
    f.appendChild(boxAte);
    const obs = campo(f, 'Observação (opcional)', 'input', { maxlength: 160, autocomplete: 'off' }, item.obs);
    if (editar && item.repete) f.appendChild(el('div', 'muted pequeno dica-campo', 'O dia acima é o da primeira vez. O que você mudar vale para todas as vezes.'));
    function mostrar() {
      botoes.forEach((b, i) => b.setAttribute('aria-pressed', String(i === tipos.length ? outro : tipos[i] === tipo)));
      boxOutro.classList.toggle('escondido', !outro); boxAte.classList.toggle('escondido', !repete.value);
    }
    repete.onchange = mostrar; mostrar();
    if (editar && item.repete && dia) {
      const tirar = el('button', 'cinza largo', 'Cancelar só ' + nomeDia(dia).toLowerCase()); tirar.type = 'button';
      tirar.onclick = () => {
        if (!confirm('Cancelar "' + item.titulo + '" só em ' + diaCurto(dia) + '? As outras vezes continuam.')) return;
        substituirVarios('Reunioes', [Object.assign({}, item, { pular: diasPulados(item).concat(dia).join(','), registrado_em: new Date().toISOString() })]);
        fecharFolha(); salvou('Cancelada neste dia');
      };
      f.appendChild(tirar);
    }
    botoesForm(f, editar, () => {
      if (!confirm('Apagar "' + item.titulo + '"?' + (item.repete ? ' Todas as vezes saem, também as que já passaram.' : ''))) return;
      remover('Reunioes', item.id); fecharFolha(); salvou('Reunião apagada');
    });
    f.onsubmit = (e) => {
      e.preventDefault();
      const limpo = (i) => i.value.trim().replace(/\s+/g, ' ');
      const t = limpo(titulo), tp = outro ? limpo(nomeTipo) : tipo;
      if (!t && !tp) { avisar('Escreva o que é ou escolha um tipo'); titulo.focus(); return; }
      if (!ehDia(diaI.value)) { avisar('Escolha o dia'); diaI.focus(); return; }
      if (fim.value && !hora.value) { avisar('Coloque também a hora em que começa'); hora.focus(); return; }
      if (repete.value && ate.value && ate.value < diaI.value) { avisar('O fim da repetição é antes do primeiro dia'); ate.focus(); return; }
      const novo = {
        id: editar ? item.id : novoId(), titulo: t || tp, tipo: tp, dia: diaI.value, hora: ehHora(hora.value) ? hora.value : '', hora_fim: ehHora(fim.value) ? fim.value : '',
        local: limpo(local), pessoas: limpo(pessoas), obs: limpo(obs), repete: repete.value, repete_ate: repete.value ? ate.value : '',
        pular: repete.value ? item.pular || '' : '', registrado_em: new Date().toISOString(),
      };
      if (editar) substituirVarios('Reunioes', [novo]); else registrar('Reunioes', novo);
      fecharFolha(); salvou(editar ? 'Reunião salva' : 'Reunião marcada');
    };
    c.appendChild(f);
    if (!editar) setTimeout(() => titulo.focus(), 80);
  });
}

// ---------- Tela Reuniões ----------
const linhaReuniao = (r, dia, extra) => linhaCompromisso({
  titulo: r.titulo, hora: r.hora, passou: jaPassou(r, dia), abrir: () => abrirReuniao(r, dia),
  detalhe: [detalheReuniao(r, extra), r.obs].filter(Boolean).join(' · '),
});
const textoRepete = (r) => (r.repete ? REPETICOES.find(([v]) => v === r.repete)[1].toLowerCase() : '');
let anterioresAbertas = false;
function desenharReunioes() {
  const h = hoje(); const tem = !!estado.reunioes.length;
  $('re-vazio').classList.toggle('escondido', tem); $('re-7').classList.toggle('escondido', !tem);
  const topo = $('re-anel'); topo.innerHTML = ''; const sem = $('re-semana'); sem.innerHTML = ''; const box = $('re-listas'); box.innerHTML = '';
  if (!tem) return;
  // o anel mostra quantas das reuniões desta semana já aconteceram
  const seg = segundaDe(h); let total = 0, foram = 0;
  for (let i = 0; i < 7; i++) { const d = somaDias(seg, i); reunioesDoDia(d).forEach((r) => { total++; if (jaPassou(r, d)) foram++; }); }
  topo.appendChild(anel([{ valor: foram }], total || 1, 'grande', total ? [foram + ' de ' + total, 'nesta semana'] : ['Livre', 'nesta semana']));
  for (let i = 0; i < 7; i++) {
    const d = somaDias(h, i); const n = reunioesDoDia(d).length;
    const col = colunaDia('button', d, n, n, n ? plural(n, 'reunião', 'reuniões') : 'nenhuma reunião. Marcar uma'); col.type = 'button';
    col.onclick = () => { const l = reunioesDoDia(d); if (l.length === 1) abrirReuniao(l[0], d); else if (!l.length) abrirReuniao(null, d); else { irPara('agenda'); diaTela.agenda = d; desenhar(); } };
    sem.appendChild(col);
  }
  const deHoje = reunioesDoDia(h);
  if (deHoje.length) grupo(box, 'Hoje', deHoje.map((r) => linhaReuniao(r, h, textoRepete(r))));
  // das que se repetem, só a próxima vez (ou a última que passou)
  const vezes = (passo) => estado.reunioes.map((r) => ({ r, d: vezDaReuniao(r, passo) })).filter((x) => x.d)
    .sort((a, b) => (a.d !== b.d ? (a.d < b.d ? -passo : passo) : porHora(a.r, b.r)));
  const prox = []; let d0 = '';
  vezes(1).forEach(({ r, d }) => { if (d !== d0) { d0 = d; prox.push(el('li', 'titulo-grupo', nomeDia(d))); } prox.push(linhaReuniao(r, d, textoRepete(r))); });
  grupo(box, 'Próximas', prox);
  if (!deHoje.length && !prox.length) box.appendChild(el('p', 'muted pequeno nada-hoje centro-txt', 'Nada marcado. Toque no + para marcar a próxima.'));
  const antes = vezes(-1).slice(0, 50);
  if (antes.length) {
    const det = el('details', 'registros'); det.open = anterioresAbertas; det.ontoggle = () => { anterioresAbertas = det.open; };
    det.appendChild(el('summary', '', 'Anteriores (' + antes.length + ')'));
    const ul = el('ul'); antes.forEach(({ r, d }) => ul.appendChild(linhaReuniao(r, d, nomeDia(d)))); det.appendChild(ul); box.appendChild(det);
  }
}
function resumoReunioes() {
  const h = hoje(); const falta = reunioesDoDia(h).filter((r) => !jaPassou(r, h));
  const p = falta.length ? { r: falta[0], d: h } : estado.reunioes.map((r) => ({ r, d: vezDaReuniao(r, 1) })).filter((x) => x.d).sort((a, b) => (a.d !== b.d ? (a.d < b.d ? -1 : 1) : porHora(a.r, b.r)))[0];
  return p ? nomeDia(p.d) + (p.r.hora ? ', ' + p.r.hora : '') + ' · ' + p.r.titulo : 'Nenhuma reunião marcada';
}
