/* Módulo G•uia: tarefas, lembretes e despertador.
 *
 * Os arquivos dividem as mesmas variáveis e são carregados em ordem pelo index.html:
 * nucleo/backup.js, nucleo/dados.js, nucleo/drive.js, nucleo/telas.js, nucleo/inicio.js, modulos/guia.js, app.js.
 */
'use strict';

// ---------- Lembretes e tarefas ----------
// Lembrete: acontece uma vez (data e hora opcionais). Concluir = gravar feito_em.
// Tarefa: se repete (diária, semanal em dias da semana, mensal num dia do mês). Concluir vale só para aquele dia
//   e vira uma linha em Conclusoes (id = tarefa_id@dia). Ocorrência que passa do dia sem conclusão = "não cumprida".
const HORA_PADRAO = '08:00';
// dia aberto em cada tela (seletor ‹ data ›, como no G/inga). Aqui vale passado e futuro.
const diaTela = { tarefas: hoje(), lembretes: hoje() };
const DIAS_NAO_CUMPRIDAS = 7; // quantos dias para trás a tela de tarefas mostra tarefas não cumpridas
const DIAS_PROXIMOS = 7;      // quantos dias para frente a tela de tarefas mostra as tarefas
const SEMANA = [['0', 'dom'], ['1', 'seg'], ['2', 'ter'], ['3', 'qua'], ['4', 'qui'], ['5', 'sex'], ['6', 'sáb']];
const FREQUENCIAS = [['unica', 'Uma vez'], ['diaria', 'Diária'], ['semanal', 'Semanal'], ['mensal', 'Mensal']];
const PRIORIDADES = [['urgente', 'Urgente'], ['alta', 'Alta'], ['media', 'Média'], ['baixa', 'Baixa']];
const PESO = { urgente: 0, alta: 1, media: 2, baixa: 3 };
const prioridadeDe = (t) => (PESO[t.prioridade] !== undefined ? t.prioridade : 'media');
const porPrioridade = (a, b) => PESO[prioridadeDe(a)] - PESO[prioridadeDe(b)];

// ---------- Despertador no iPhone (app Atalhos) ----------
// Um app web não cria alarme no Relógio. O caminho é um atalho "Guia Despertador" do app Atalhos.
// O app abre o link shortcuts://run-shortcut mandando "HH:MM\ntítulo"; o atalho separa as linhas,
// transforma a primeira em horário (Obter Datas da Entrada) e cria o alarme com a segunda como rótulo.
// Instalação em um toque: link do iCloud do atalho pronto em config.js (atalhoDespertador).
// O alarme do Relógio não tem data: toca na próxima vez que der aquele horário.
const ATALHO = 'Guia Despertador';
const ehIphone = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
// texto enviado: "HH:MM" + quebra de linha + título (o atalho separa por linhas)
const linkAtalho = (hora, titulo) => 'shortcuts://run-shortcut?name=' + encodeURIComponent(ATALHO) + '&input=text&text=' + encodeURIComponent(hora + '\n' + String(titulo || 'Gênese').replace(/\s+/g, ' ').trim());
function criarAlarme(l) {
  if (!ehHora(l.hora)) { avisar('Coloque uma hora no lembrete para criar o alarme'); return; }
  if (!ehIphone()) { avisar('O despertador funciona só no iPhone (pelo app Atalhos)'); return; }
  location.href = linkAtalho(l.hora, l.titulo);
}
function testarAlarme() {
  if (!ehIphone()) { avisar('O teste funciona só no iPhone'); return; }
  const d = new Date(Date.now() + 2 * 60000);
  location.href = linkAtalho(dd(d.getHours()) + ':' + dd(d.getMinutes()), 'Teste do Gênese');
}
const LINK_ATALHO = cfg.atalhoDespertador || ''; // link do iCloud do atalho pronto
function passosAtalho(passos) {
  const ol = el('ol', 'passos');
  passos.forEach(([t, d], i) => {
    const li = el('li', 'passo');
    li.appendChild(el('span', 'passo-n', String(i + 1)));
    const tx = el('div'); tx.appendChild(Object.assign(el('div', 'passo-t'), { innerHTML: t })); if (d) tx.appendChild(Object.assign(el('p'), { innerHTML: d }));
    li.appendChild(tx); ol.appendChild(li);
  });
  return ol;
}
const PASSOS_A_MAO = [
  ['Abra o app <b>Atalhos</b> e toque no <b>+</b>', 'Fica no canto de cima, à direita.'],
  ['Dê o nome <b>' + ATALHO + '</b>', 'Toque em “Novo Atalho”, lá em cima, depois em <b>Renomear</b>. Escreva exatamente assim.'],
  ['Ação <b>Dividir Texto</b>', 'Busque <b>dividir</b>. Ela já vem com <b>Entrada do Atalho</b> e <b>Novas Linhas</b>. Não mude nada.'],
  ['Ação <b>Obter Item da Lista</b>', 'Busque <b>item da lista</b>. Deixe <b>Primeiro Item</b>. É a hora.'],
  ['Ação <b>Obter Datas da Entrada</b>', 'Busque <b>datas</b>. Ela pega o <b>Item da Lista</b> de cima e transforma em horário.'],
  ['Outra ação <b>Obter Item da Lista</b>', 'Toque na lista em azul e escolha <b>Texto Dividido</b>. Troque <b>Primeiro Item</b> por <b>Último Item</b>. É o título.'],
  ['Ação <b>Criar Alarme</b>', 'Busque <b>alarme</b>. Toque no horário em azul › <b>Selecionar Variável</b> › bloco <b>Datas</b>. Toque na setinha da ação e, em <b>Rótulo</b>, escolha o último <b>Item da Lista</b>.'],
  ['Toque em <b>OK</b> e teste', 'Volte ao Gênese e toque em <b>Testar o atalho</b>.'],
];
function abrirAjudaDespertador() {
  abrirFolha('Despertador no iPhone', (c) => {
    const box = el('div', 'ajuda');
    box.appendChild(Object.assign(el('p'), { innerHTML: 'O Gênese cria o alarme no app <b>Relógio</b>, com o título do lembrete, usando um atalho do app <b>Atalhos</b>. Você instala o atalho <b>uma vez só</b>.' }));
    const testar = () => { const t = el('button', 'cinza largo', 'Testar o atalho'); t.type = 'button'; t.onclick = testarAlarme; return t; };
    if (LINK_ATALHO) {
      box.appendChild(passosAtalho([
        ['Instale o atalho', 'Toque no botão abaixo. O app Atalhos abre: toque em <b>Adicionar Atalho</b>.'],
        ['Volte ao Gênese e teste', 'O teste cria um alarme “Teste do Gênese” para daqui a 2 minutos. Na primeira vez, toque em <b>Abrir</b> e em <b>Permitir</b>.'],
      ]));
      const inst = el('a', 'botao-link primario largo', 'Instalar o atalho'); inst.href = LINK_ATALHO; inst.target = '_blank'; inst.rel = 'noopener';
      box.appendChild(inst); box.appendChild(testar());
      const det = el('details', 'registros espaco-cima'); det.appendChild(el('summary', '', 'Prefere montar à mão?'));
      det.appendChild(passosAtalho(PASSOS_A_MAO)); box.appendChild(det);
    } else {
      box.appendChild(passosAtalho(PASSOS_A_MAO));
      box.appendChild(testar());
    }
    box.appendChild(Object.assign(el('p', 'muted pequeno espaco-cima'), { innerHTML: 'Se o teste der erro, confira o nome do atalho (<b>' + ATALHO + '</b>, com espaço e maiúsculas).' }));
    box.appendChild(el('p', 'muted pequeno', 'O alarme do Relógio não guarda data: toca na próxima vez que der aquele horário. Por isso o Gênese cria o alarme sozinho só para lembretes de hoje ou de amanhã. Para os outros, toque no relógio ao lado do lembrete no dia (ou na véspera).'));
    c.appendChild(box);
  });
}
const dataDe = (s) => { const [a, m, d] = String(s).split('-').map(Number); return new Date(a, m - 1, d); };
const somaDias = (s, n) => { const d = dataDe(s); d.setDate(d.getDate() + n); return iso(d); };
const ehDia = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''));
const ehHora = (s) => /^\d{2}:\d{2}$/.test(String(s || ''));
const ordenarTitulo = (a, b) => String(a.titulo).localeCompare(String(b.titulo), 'pt-BR');
function nomeDia(dia) {
  const h = hoje();
  if (dia === h) return 'Hoje';
  if (dia === somaDias(h, 1)) return 'Amanhã';
  if (dia === somaDias(h, -1)) return 'Ontem';
  const n = NOMES_DIA[dataDe(dia).getDay()];
  return n.charAt(0).toUpperCase() + n.slice(1) + ', ' + diaCurto(dia) + (dia.slice(0, 4) !== h.slice(0, 4) ? '/' + dia.slice(0, 4) : '');
}

function tarefaNoDia(t, dia) {
  if (t.ativa === 'nao') return false;
  if (t.frequencia === 'unica') return t.data === dia;
  if (ehDia(t.inicio) && dia < t.inicio) return false;
  const d = dataDe(dia);
  if (t.frequencia === 'diaria') return true;
  if (t.frequencia === 'semanal') return String(t.dias_semana).split(',').includes(String(d.getDay()));
  if (t.frequencia === 'mensal') {
    const ultimo = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); // dia 31 em mês de 30 cai no último dia
    return d.getDate() === Math.min(Number(t.dia_mes) || 1, ultimo);
  }
  return false;
}
function descreverTarefa(t) {
  let f = 'Todo dia';
  if (t.frequencia === 'semanal') {
    const dias = String(t.dias_semana).split(',').filter(Boolean);
    f = dias.length === 7 ? 'Todo dia' : 'Toda semana: ' + SEMANA.filter(([v]) => dias.includes(v)).map(([, n]) => n).join(', ');
  } else if (t.frequencia === 'mensal') f = 'Todo mês, dia ' + t.dia_mes;
  else if (t.frequencia === 'unica') f = ehDia(t.data) ? 'Uma vez: ' + nomeDia(t.data) : 'Uma vez';
  const p = PRIORIDADES.find(([v]) => v === prioridadeDe(t))[1];
  return [p, f, t.hora, t.ativa === 'nao' ? 'pausada' : ''].filter(Boolean).join(' · ');
}
const conclusaoDe = (t, dia) => estado.conclusoes.find((c) => c.tarefa_id === t.id && c.dia === dia);

function marcarTarefa(t, dia) {
  const c = conclusaoDe(t, dia);
  if (c) { remover('Conclusoes', c.id); salvou('Desmarcada'); return; }
  registrar('Conclusoes', { id: t.id + '@' + dia, tarefa_id: t.id, dia, registrado_em: new Date().toISOString() });
  salvou('Feito!');
}
function marcarLembrete(l) {
  const feito = l.feito_em ? '' : new Date().toISOString();
  substituirVarios('Lembretes', [Object.assign({}, l, { feito_em: feito, registrado_em: new Date().toISOString() })]);
  salvou(feito ? 'Feito!' : 'Desmarcado');
}

// botões do formulário (Apagar + Salvar) e envio
function botoesForm(f, editar, aoApagar) {
  const botoes = el('div', 'form-botoes espaco-cima');
  if (editar) {
    const apagar = el('button', 'cinza perigo', 'Apagar'); apagar.type = 'button'; apagar.onclick = aoApagar;
    botoes.appendChild(apagar);
  }
  const ok = el('button', 'primario', editar ? 'Salvar' : 'Criar'); ok.type = 'submit'; botoes.appendChild(ok);
  f.appendChild(botoes);
}

function abrirLembrete(item) {
  const editar = !!item;
  item = item || {};
  abrirFolha(editar ? 'Editar lembrete' : 'Novo lembrete', (c) => {
    const f = el('form', 'formulario'); f.noValidate = true;
    const titulo = campo(f, 'O que lembrar', 'input', { maxlength: 80, placeholder: 'ex.: Levar o carro na revisão', required: '', autocomplete: 'off' }, item.titulo);
    const duas = el('div', 'duas'); f.appendChild(duas);
    const dia = campo(duas, 'Data (opcional)', 'input', { type: 'date' }, editar ? item.dia : diaTela.lembretes);
    const hora = campo(duas, 'Hora (opcional)', 'input', { type: 'time' }, editar ? item.hora : HORA_PADRAO);
    const obs = campo(f, 'Observação (opcional)', 'input', { maxlength: 160, autocomplete: 'off' }, item.obs);
    f.appendChild(el('div', 'muted pequeno dica-campo', 'Sem data, o lembrete fica no grupo "Sem data".'));
    const lDesp = el('label', 'linha-chave'); lDesp.appendChild(el('span', '', 'Despertador no iPhone'));
    const desp = el('input', 'chave'); desp.type = 'checkbox'; desp.checked = item.despertador === 'sim';
    lDesp.appendChild(desp); f.appendChild(lDesp);
    const ajuda = el('button', 'link pequeno dica-campo', 'Como configurar o despertador (uma vez só)'); ajuda.type = 'button';
    ajuda.onclick = abrirAjudaDespertador; f.appendChild(ajuda);
    botoesForm(f, editar, () => {
      if (!confirm('Apagar o lembrete "' + item.titulo + '"?')) return;
      remover('Lembretes', item.id); fecharFolha(); salvou('Lembrete apagado');
    });
    f.onsubmit = (e) => {
      e.preventDefault();
      const t = titulo.value.trim().replace(/\s+/g, ' ');
      if (!t) { avisar('Escreva o que lembrar'); titulo.focus(); return; }
      const d = ehDia(dia.value) ? dia.value : '';
      const novo = {
        id: editar ? item.id : novoId(), titulo: t, dia: d, hora: d && ehHora(hora.value) ? hora.value : '',
        obs: obs.value.trim(), feito_em: item.feito_em || '', registrado_em: new Date().toISOString(),
        despertador: desp.checked ? 'sim' : 'nao',
      };
      if (desp.checked && !novo.hora) { avisar('Para o despertador, coloque data e hora'); hora.focus(); return; }
      if (editar) substituirVarios('Lembretes', [novo]); else registrar('Lembretes', novo);
      fecharFolha(); salvou(editar ? 'Lembrete salvo' : 'Lembrete criado');
      // alarme novo ou com hora/data trocada, para hoje ou amanhã: já abre o Atalhos
      const mudou = !editar || item.despertador !== 'sim' || item.hora !== novo.hora || item.dia !== novo.dia || item.titulo !== novo.titulo;
      if (desp.checked && mudou && (novo.dia === hoje() || novo.dia === somaDias(hoje(), 1)) && ehIphone()) setTimeout(() => criarAlarme(novo), 300);
    };
    c.appendChild(f);
    if (!editar) setTimeout(() => titulo.focus(), 80);
  });
}

function abrirTarefa(item) {
  const editar = !!item;
  item = item || {};
  let freq = item.frequencia || (diaTela.tarefas !== hoje() ? 'unica' : 'diaria');
  let dias = item.dias_semana ? String(item.dias_semana).split(',').filter(Boolean) : [String(new Date().getDay())];
  abrirFolha(editar ? 'Editar tarefa' : 'Nova tarefa', (c) => {
    const f = el('form', 'formulario'); f.noValidate = true;
    const titulo = campo(f, 'Tarefa', 'input', { maxlength: 80, placeholder: 'ex.: Regar as plantas', required: '', autocomplete: 'off' }, item.titulo);
    let prio = prioridadeDe(item);
    f.appendChild(el('span', 'rot-campo', 'Prioridade'));
    const segP = segmentado(PRIORIDADES, prio, (v) => { prio = v; });
    segP.classList.add('quatro', 'prioridades'); f.appendChild(segP);
    f.appendChild(el('span', 'rot-campo', 'Repete'));
    const seg = segmentado(FREQUENCIAS, freq, (v) => { freq = v; mostrarFreq(); });
    seg.classList.add('quatro'); f.appendChild(seg);
    // uma vez: o dia (vem com o dia que está aberto na tela)
    const boxUnica = el('div', 'campo-extra');
    const dataUnica = campo(boxUnica, 'Dia', 'input', { type: 'date' }, ehDia(item.data) ? item.data : diaTela.tarefas);
    boxUnica.appendChild(el('div', 'muted pequeno dica-campo', 'Dá para marcar como feita antes do dia, se você adiantar.'));
    f.appendChild(boxUnica);
    // semanal: um ou mais dias da semana
    const boxSemana = el('div', 'campo-extra');
    boxSemana.appendChild(el('span', 'rot-campo', 'Em quais dias'));
    const esc = el('div', 'escolhas dias-semana');
    SEMANA.forEach(([v, n]) => {
      const b = el('button', '', n); b.type = 'button'; b.setAttribute('aria-pressed', String(dias.includes(v)));
      b.onclick = () => {
        dias = dias.includes(v) ? dias.filter((x) => x !== v) : dias.concat(v);
        b.setAttribute('aria-pressed', String(dias.includes(v)));
      };
      esc.appendChild(b);
    });
    boxSemana.appendChild(esc); f.appendChild(boxSemana);
    // mensal: dia do mês
    const boxMes = el('div', 'campo-extra');
    const diaMes = campo(boxMes, 'Dia do mês', 'input', { type: 'number', inputmode: 'numeric', min: 1, max: 31, placeholder: 'ex.: 10' }, item.dia_mes || new Date().getDate());
    boxMes.appendChild(el('div', 'muted pequeno dica-campo', 'Nos meses sem esse dia (ex.: 31), a tarefa aparece no último dia do mês.'));
    f.appendChild(boxMes);
    function mostrarFreq() {
      boxUnica.classList.toggle('escondido', freq !== 'unica');
      boxSemana.classList.toggle('escondido', freq !== 'semanal');
      boxMes.classList.toggle('escondido', freq !== 'mensal');
    }
    mostrarFreq();
    const hora = campo(f, 'Hora (opcional)', 'input', { type: 'time' }, editar ? item.hora : HORA_PADRAO);
    const obs = campo(f, 'Observação (opcional)', 'input', { maxlength: 160, autocomplete: 'off' }, item.obs);
    let pausa = null;
    if (editar) {
      const l = el('label', 'linha-chave'); l.appendChild(el('span', '', 'Pausada'));
      pausa = el('input', 'chave'); pausa.type = 'checkbox'; pausa.checked = item.ativa === 'nao';
      l.appendChild(pausa); f.appendChild(l);
    }
    botoesForm(f, editar, () => {
      if (!confirm('Apagar a tarefa "' + item.titulo + '"? O histórico do que foi feito também sai.')) return;
      emLoteDe(() => {
        estado.conclusoes.filter((x) => x.tarefa_id === item.id).forEach((x) => remover('Conclusoes', x.id));
        remover('Tarefas', item.id);
      });
      fecharFolha(); salvou('Tarefa apagada');
    });
    f.onsubmit = (e) => {
      e.preventDefault();
      const t = titulo.value.trim().replace(/\s+/g, ' ');
      if (!t) { avisar('Dê um nome à tarefa'); titulo.focus(); return; }
      const dm = Math.round(Number(diaMes.value));
      if (freq === 'semanal' && !dias.length) { avisar('Escolha pelo menos um dia da semana'); return; }
      if (freq === 'unica' && !ehDia(dataUnica.value)) { avisar('Escolha o dia da tarefa'); dataUnica.focus(); return; }
      if (freq === 'mensal' && !(dm >= 1 && dm <= 31)) { avisar('Dia do mês entre 1 e 31'); diaMes.focus(); return; }
      const novo = {
        id: editar ? item.id : novoId(), titulo: t, frequencia: freq,
        dias_semana: freq === 'semanal' ? dias.slice().sort().join(',') : '', dia_mes: freq === 'mensal' ? dm : '',
        hora: ehHora(hora.value) ? hora.value : '', obs: obs.value.trim(),
        // criada olhando um dia passado: passa a contar desde aquele dia
        inicio: editar && ehDia(item.inicio) ? item.inicio : (diaTela.tarefas < hoje() ? diaTela.tarefas : hoje()), ativa: pausa && pausa.checked ? 'nao' : 'sim',
        registrado_em: new Date().toISOString(), prioridade: prio, data: freq === 'unica' ? dataUnica.value : '',
      };
      if (editar) substituirVarios('Tarefas', [novo]); else registrar('Tarefas', novo);
      fecharFolha(); salvou(editar ? 'Tarefa salva' : 'Tarefa criada');
    };
    c.appendChild(f);
    if (!editar) setTimeout(() => titulo.focus(), 80);
  });
}
$('t-nova').onclick = () => abrirTarefa();

// uma linha da lista: círculo para marcar + texto (toque abre para editar) + hora
// o = { titulo, detalhe, hora, feito, atrasado, marcar(), abrir() }
function itemLinha(o) {
  const li = el('li', 'item' + (o.feito ? ' feito' : '') + (o.atrasado ? ' atrasado' : ''));
  const b = el('button', 'marcar'); b.type = 'button';
  b.setAttribute('aria-label', (o.feito ? 'Desmarcar ' : 'Marcar como feito: ') + o.titulo);
  b.innerHTML = '<svg><use href="#i-ok"/></svg>';
  b.onclick = (e) => { e.stopPropagation(); o.marcar(); };
  li.appendChild(b);
  const t = el('div', 'item-txt'); t.appendChild(el('span', 'ml', o.titulo));
  if (o.detalhe) t.appendChild(el('small', '', o.detalhe));
  li.appendChild(t);
  if (o.prioridade && o.prioridade !== 'media') li.appendChild(el('span', 'prio prio-' + o.prioridade, PRIORIDADES.find(([v]) => v === o.prioridade)[1]));
  if (o.hora) li.appendChild(el('span', 'quando', o.hora));
  if (o.alarme) {
    const a = el('button', 'alarme'); a.type = 'button'; a.setAttribute('aria-label', 'Criar alarme no Relógio');
    a.innerHTML = '<svg><use href="#i-alarme"/></svg>';
    a.onclick = (e) => { e.stopPropagation(); o.alarme(); };
    li.appendChild(a);
  }
  li.onclick = o.abrir;
  return li;
}
const linhaTarefa = (t, dia, extra) => itemLinha({
  titulo: t.titulo, hora: t.hora, feito: !!conclusaoDe(t, dia), prioridade: prioridadeDe(t),
  detalhe: [extra, t.obs].filter(Boolean).join(' · '),
  atrasado: String(extra || '').startsWith('não cumprida') || (dia === hoje() && !conclusaoDe(t, dia) && t.hora && t.hora < horaAgora()),
  marcar: () => marcarTarefa(t, dia), abrir: () => abrirTarefa(t),
});
const linhaLembrete = (l, extra) => itemLinha({
  titulo: l.titulo, hora: l.hora, feito: !!l.feito_em,
  alarme: l.despertador === 'sim' && !l.feito_em && ehHora(l.hora) ? () => criarAlarme(l) : null,
  detalhe: [extra, l.obs].filter(Boolean).join(' · '),
  atrasado: !l.feito_em && ehDia(l.dia) && (l.dia < hoje() || (l.dia === hoje() && l.hora && l.hora < horaAgora())),
  marcar: () => marcarLembrete(l), abrir: () => abrirLembrete(l),
});
const horaAgora = () => { const d = new Date(); return dd(d.getHours()) + ':' + dd(d.getMinutes()); };
const porHora = (a, b) => (a.hora || '99') < (b.hora || '99') ? -1 : (a.hora || '99') > (b.hora || '99') ? 1 : 0;

function grupo(box, titulo, linhas) {
  if (!linhas.length) return;
  box.appendChild(el('div', 'rotulo', titulo));
  const card = el('section', 'card card-lista'); const ul = el('ul');
  linhas.forEach((l) => ul.appendChild(l));
  card.appendChild(ul); box.appendChild(card);
}

// ---------- Seletor de dia (‹ data ›), como no G/inga, mas também para o futuro (menos quando vem "ate") ----------
function desenharSeletorDia(qual, ate) {
  const box = document.querySelector('[data-dia-de="' + qual + '"]');
  box.innerHTML = '';
  const d = diaTela[qual];
  const ant = el('button', 'cinza quadradinho', '‹'); ant.type = 'button'; ant.setAttribute('aria-label', 'Dia anterior');
  ant.onclick = () => { diaTela[qual] = somaDias(d, -1); desenhar(); };
  const prox = el('button', 'cinza quadradinho', '›'); prox.type = 'button'; prox.setAttribute('aria-label', 'Próximo dia');
  prox.disabled = !!ate && d >= ate;
  prox.onclick = () => { diaTela[qual] = somaDias(d, 1); desenhar(); };
  const meio = el('label', 'dia-meio');
  const n = NOMES_DIA[dataDe(d).getDay()];
  const rel = d === hoje() ? 'Hoje' : d === somaDias(hoje(), -1) ? 'Ontem' : d === somaDias(hoje(), 1) ? 'Amanhã' : n.charAt(0).toUpperCase() + n.slice(1);
  meio.appendChild(el('b', '', rel + ', ' + dataDe(d).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '') + (d.slice(0, 4) !== hoje().slice(0, 4) ? ' de ' + d.slice(0, 4) : '')));
  const inp = el('input'); inp.type = 'date'; inp.value = d; inp.className = 'dia-escondido'; inp.setAttribute('aria-label', 'Escolher dia');
  if (ate) inp.max = ate;
  inp.addEventListener('change', () => { if (inp.value) { diaTela[qual] = ate && inp.value > ate ? ate : inp.value; desenhar(); } });
  meio.appendChild(inp);
  const linha = el('div', 'seletor-linha'); linha.appendChild(ant); linha.appendChild(meio); linha.appendChild(prox); box.appendChild(linha);
  if (d !== hoje()) {
    const volta = el('button', 'link centro-bloco voltar-hoje', 'Voltar para hoje'); volta.type = 'button';
    volta.onclick = () => { diaTela[qual] = hoje(); desenhar(); };
    box.appendChild(volta);
  }
}

// ---------- Tarefas do dia ----------
// pendentes primeiro; entre elas, da mais urgente para a menos, e depois pela hora
const ordemTarefa = (a, b) => (a.feito !== b.feito ? (a.feito ? 1 : -1) : porPrioridade(a.t, b.t) || porHora(a.t, b.t) || ordenarTitulo(a.t, b.t));
const tarefasDoDia = (dia) => estado.tarefas.filter((t) => tarefaNoDia(t, dia)).map((t) => ({ t, feito: !!conclusaoDe(t, dia) })).sort(ordemTarefa);
function anelDoDia(id, feitos, total) {
  const box = $(id); box.innerHTML = '';
  if (total) box.appendChild(anel([{ valor: feitos }], total, 'grande', [feitos + ' de ' + total, feitos === 1 ? 'feito' : 'feitos']));
}
let perdidasAbertas = false; // a lista de não cumpridas fica fechada até a pessoa tocar
function grupoPerdidas(box, linhas, nomes) {
  if (!linhas.length) return;
  const det = el('details', 'perdidas'); det.open = perdidasAbertas;
  const s = el('summary'); s.appendChild(el('b', '', String(linhas.length))); s.appendChild(el('span', '', (nomes || ['não cumprida nos últimos dias', 'não cumpridas nos últimos dias'])[linhas.length === 1 ? 0 : 1]));
  s.insertAdjacentHTML('beforeend', '<svg class="ic-seta" aria-hidden="true"><use href="#i-seta"/></svg>');
  const ul = el('ul'); linhas.forEach((l) => ul.appendChild(l));
  det.appendChild(s); det.appendChild(ul); det.ontoggle = () => { perdidasAbertas = det.open; };
  box.appendChild(det);
}
// tarefas que os outros módulos colocam no dia (campo tarefas, em MODULOS), como o treino do programa. Quem marca é o módulo
const tarefasDosModulos = (dia) => MODULOS.flatMap((m) => (m.tarefas ? m.tarefas(dia) : []));
function linhaDoModulo(x, dia, extra) {
  const perdida = dia < hoje() && !x.feito;
  const li = itemLinha({ titulo: x.titulo, detalhe: [perdida ? 'não cumprida' : '', extra, x.detalhe].filter(Boolean).join(' · '), feito: x.feito, atrasado: perdida, marcar: x.marcar, abrir: x.abrir });
  li.querySelector('.marcar').setAttribute('aria-label', 'Abrir ' + x.titulo); return li;
}
function desenharTarefasDoDia() {
  desenharSeletorDia('tarefas');
  const h = hoje();
  const box = $('h-listas'); box.innerHTML = '';
  const tarefas = estado.tarefas;
  const temAlgo = tarefas.some((t) => t.ativa !== 'nao');
  const d = diaTela.tarefas;
  const doDia = tarefasDoDia(d), metasDia = metasQueContam(d), dosModulos = tarefasDosModulos(d);
  anelDoDia('h-anel', doDia.concat(dosModulos).filter((x) => x.feito).length + metasDia.filter((x) => x.e.pronta).length, doDia.length + dosModulos.length + metasDia.length);

  if (d !== h) {
    // outro dia: as tarefas daquele dia. No passado, o que ficou sem marcar é "não cumprida";
    // no futuro, marcar = adiantar.
    const linhas = dosModulos.map((x) => linhaDoModulo(x, d)).concat(doDia.map(({ t, feito }) => linhaTarefa(t, d, d < h && !feito ? 'não cumprida' : '')));
    const metas = linhasMetas(d); grupo(box, 'Tarefas das metas', metas);
    if (linhas.length) grupo(box, d < h ? 'Tarefas do dia' : 'Tarefas do dia (marque para adiantar)', linhas);
    else if (!metas.length) { box.appendChild(el('div', 'rotulo', 'Tarefas do dia')); box.appendChild(el('p', 'muted pequeno nada-hoje', 'Nenhuma tarefa neste dia.')); }
    $('h-vazio').classList.add('escondido');
    return;
  }

  // Não cumpridas: tarefas dos últimos dias que passaram sem conclusão (mais antigas primeiro)
  const perdidas = [];
  for (let i = DIAS_NAO_CUMPRIDAS; i >= 1; i--) {
    const dia = somaDias(h, -i);
    tarefasDosModulos(dia).filter((x) => !x.feito).forEach((x) => perdidas.push(linhaDoModulo(x, dia, nomeDia(dia))));
    tarefasDoDia(dia).filter((x) => !x.feito).forEach(({ t }) => perdidas.push(linhaTarefa(t, dia, 'não cumprida · ' + nomeDia(dia))));
  }
  const deHoje = dosModulos.map((x) => linhaDoModulo(x, h)).concat(tarefasDoDia(h).map(({ t }) => linhaTarefa(t, h)));

  // Próximas: as que não são diárias, nos próximos dias (as diárias ficariam repetidas em todo dia)
  const futuras = [];
  for (let i = 1; i <= DIAS_PROXIMOS; i++) {
    const dia = somaDias(h, i);
    const naoDiarias = tarefasDoDia(dia).filter((x) => x.t.frequencia !== 'diaria');
    const outras = tarefasDosModulos(dia);
    if (naoDiarias.length || outras.length) { futuras.push(el('li', 'titulo-grupo', nomeDia(dia))); outras.forEach((x) => futuras.push(linhaDoModulo(x, dia))); naoDiarias.forEach(({ t }) => futuras.push(linhaTarefa(t, dia))); }
  }

  const metas = linhasMetas(h);
  grupoPerdidas(box, perdidas.concat(linhasMetasPerdidas()));
  grupo(box, 'Tarefas das metas', metas);
  if (deHoje.length) grupo(box, 'Hoje', deHoje);
  else if (temAlgo) { box.appendChild(el('div', 'rotulo', 'Hoje')); box.appendChild(el('p', 'muted pequeno nada-hoje', 'Nenhuma tarefa para hoje.')); }
  grupo(box, 'Próximas', futuras);
  $('h-vazio').classList.toggle('escondido', !!temAlgo || !!box.children.length);
}

// ---------- Lembretes ----------
function desenharLembretes() {
  desenharSeletorDia('lembretes');
  const h = hoje();
  const box = $('l-listas'); box.innerHTML = '';
  const d = diaTela.lembretes;
  const doDia = (dia) => estado.lembretes.filter((l) => l.dia === dia).sort((a, b) => (!!a.feito_em !== !!b.feito_em ? (a.feito_em ? 1 : -1) : porHora(a, b)));
  const noDia = doDia(d); anelDoDia('l-anel', noDia.filter((l) => l.feito_em).length, noDia.length);
  if (d !== h) {
    const linhas = doDia(d).map((l) => linhaLembrete(l));
    if (linhas.length) grupo(box, 'Lembretes do dia', linhas);
    else { box.appendChild(el('div', 'rotulo', 'Lembretes do dia')); box.appendChild(el('p', 'muted pequeno nada-hoje', 'Nenhum lembrete neste dia.')); }
    $('l-vazio').classList.add('escondido');
    return;
  }
  const pend = estado.lembretes.filter((l) => !l.feito_em);
  const porDiaHora = (a, b) => (a.dia !== b.dia ? (a.dia < b.dia ? -1 : 1) : porHora(a, b));
  const atrasados = pend.filter((l) => ehDia(l.dia) && l.dia < h).sort(porDiaHora).map((l) => linhaLembrete(l, nomeDia(l.dia)));
  // hoje: pendentes por hora; os concluídos hoje ficam riscados no fim
  const deHoje = doDia(h).map((l) => linhaLembrete(l));
  const proximos = []; let d0 = null;
  pend.filter((l) => ehDia(l.dia) && l.dia > h).sort(porDiaHora).forEach((l) => {
    if (l.dia !== d0) { d0 = l.dia; proximos.push(el('li', 'titulo-grupo', nomeDia(l.dia))); }
    proximos.push(linhaLembrete(l));
  });
  const semData = pend.filter((l) => !ehDia(l.dia)).sort(ordenarTitulo).map((l) => linhaLembrete(l));
  grupo(box, 'Atrasados', atrasados);
  grupo(box, 'Hoje', deHoje);
  grupo(box, 'Próximos', proximos);
  grupo(box, 'Sem data', semData);
  $('l-vazio').classList.toggle('escondido', !!box.children.length);
}

// ---------- Tela de tarefas ----------
function desenharTarefas() {
  const ul = $('t-lista'); ul.innerHTML = '';
  const lista = estado.tarefas.slice().sort((a, b) => ((a.ativa === 'nao') - (b.ativa === 'nao')) || porPrioridade(a, b) || ordenarTitulo(a, b));
  $('t-rotulo').textContent = 'Suas tarefas' + (lista.length ? ' (' + lista.length + ')' : '');
  if (!lista.length) ul.appendChild(el('li', 'vazio', 'Nenhuma tarefa ainda. Crie uma para o que se repete.'));
  lista.forEach((t) => {
    const li = el('li', 'item-clica' + (t.ativa === 'nao' ? ' pausada' : ''));
    const tx = el('div', 'item-txt'); tx.appendChild(el('span', 'ml', t.titulo)); tx.appendChild(el('small', '', descreverTarefa(t)));
    li.appendChild(tx); li.appendChild(el('span', 'marca-escolha', '›'));
    li.onclick = () => abrirTarefa(t);
    ul.appendChild(li);
  });
}

// ---------- Lembretes concluídos ----------
function desenharConcluidos() {
  const ul = $('c-lista'); ul.innerHTML = '';
  const lista = estado.lembretes.filter((l) => l.feito_em).sort((a, b) => (a.feito_em < b.feito_em ? 1 : -1)).slice(0, 50);
  if (!lista.length) ul.appendChild(el('li', 'vazio', 'Nenhum lembrete concluído ainda.'));
  lista.forEach((l) => ul.appendChild(linhaLembrete(l, 'feito em ' + new Date(l.feito_em).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }))));
}

// ---------- O G•uia no Início do Gênese ----------
const lembretesDoDia = (dia) => estado.lembretes.filter((l) => l.dia === dia);
const plural = (n, um, muitos) => n + ' ' + (n === 1 ? um : muitos);
MODULOS.push({
  id: 'guia', nome: 'G•uia', icone: 'logo', tela: 'tarefas',
  marca: '<span class="wordmark">G<span class="simbolo">•</span>uia</span>',
  progresso(dia) {
    const t = tarefasDoDia(dia), l = lembretesDoDia(dia);
    return { feitos: t.filter((x) => x.feito).length + l.filter((x) => x.feito_em).length, total: t.length + l.length };
  },
  resumo() {
    const ativas = estado.tarefas.filter((t) => t.ativa !== 'nao').length, lemb = estado.lembretes.filter((l) => !l.feito_em).length;
    if (!ativas && !lemb) return 'Tarefas e lembretes do seu dia';
    return plural(ativas, 'tarefa ativa', 'tarefas ativas') + ' · ' + plural(lemb, 'lembrete pendente', 'lembretes pendentes');
  },
  telas: [
    { id: 'tarefas', nome: 'Tarefas', icone: 'tarefa', criar: ['Nova tarefa', () => abrirTarefa()] },
    { id: 'lembretes', nome: 'Lembretes', icone: 'lembrete', criar: ['Novo lembrete', () => abrirLembrete()] },
    { id: 'agenda', nome: 'Agenda', icone: 'calendario', criar: ['Adicionar na agenda', () => criarNaAgenda()] },
    { id: 'evolucao', nome: 'Evolução', icone: 'evolucao' },
  ],
});
