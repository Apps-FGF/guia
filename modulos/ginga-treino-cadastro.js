/* Cadastros do Treino, no módulo G/inga: exercícios, treinos salvos e programas. O treino do dia está em ginga-treino.js.
 *
 * O programa é um modelo: diz qual treino cai em cada dia, contado do começo (Dia 1, Dia 2…), por 1 ou 4 semanas.
 * Aplicar cria os treinos planejados, um por dia, a partir da data escolhida. Mudar o programa depois não mexe no que
 * já foi aplicado: vale na próxima vez. Parar tira só o que ainda não foi feito, de hoje em diante.
 *
 * Os arquivos dividem as mesmas variáveis e são carregados em ordem pelo index.html.
 */
'use strict';

const GRUPOS_MUSCULARES = ['Peito', 'Costas', 'Ombros', 'Bíceps', 'Tríceps', 'Antebraço', 'Abdômen', 'Quadríceps', 'Posterior de coxa', 'Glúteos', 'Panturrilha', 'Corpo inteiro', 'Aeróbico', 'Mobilidade'];
const EQUIPAMENTOS = ['Barra', 'Halteres', 'Máquina', 'Polia', 'Peso do corpo', 'Kettlebell', 'Elástico', 'Outro'];
const DURACOES = { semana: { dias: 7, nome: 'Semanal', maximo: 12 }, mes: { dias: 28, nome: 'Mensal', maximo: 3 } }; // maximo = vezes seguidas
const umaLinha = (i) => i.value.trim().replace(/\s+/g, ' ');
const nomeRepetido = (lista, nome, id) => lista.some((x) => x.id !== id && semAcento(x.nome) === semAcento(nome));
function linhaCadastro(nome, detalhe, abrir) {
  const li = el('li', 'item-clica'); const t = el('div', 'item-txt'); t.appendChild(el('span', 'ml', nome)); if (detalhe) t.appendChild(el('small', '', detalhe));
  li.appendChild(t); li.appendChild(el('span', 'marca-escolha', '›')); li.onclick = abrir; return li;
}

// ---------- Exercícios ----------
function abrirExercicio(e) {
  abrirFolha(e ? 'Editar exercício' : 'Novo exercício', (c) => {
    const f = el('form', 'formulario'); f.noValidate = true; const v = e || {}; const lista = (l, atual) => ({ opcoes: [['', '—']].concat(l, atual && !l.includes(atual) ? [atual] : []) });
    const nome = campo(f, 'Exercício', 'input', { maxlength: 60, autocomplete: 'off', placeholder: 'ex.: Supino inclinado' }, v.nome);
    const duas = el('div', 'duas'); f.appendChild(duas);
    const grupoM = campo(duas, 'Grupo muscular', 'select', lista(GRUPOS_MUSCULARES, v.grupo), v.grupo || ''); const equip = campo(duas, 'Equipamento', 'select', lista(EQUIPAMENTOS, v.equipamento), v.equipamento || '');
    f.appendChild(el('p', 'muted pequeno dica-campo', 'O grupo e o equipamento são opcionais e deixam a estimativa de calorias mais precisa.'));
    const obs = campo(f, 'Observação (opcional)', 'input', { maxlength: 200, autocomplete: 'off', placeholder: 'ex.: banco a 30 graus' }, v.obs);
    botoesForm(f, !!e, () => { if (!confirm('Apagar "' + e.nome + '" do cadastro? Ele continua nos treinos em que já está.')) return; remover('Exercicios', e.id); fecharFolha(); salvou('Exercício apagado'); });
    f.onsubmit = (ev) => {
      ev.preventDefault(); const n = umaLinha(nome);
      if (!n) { avisar('Dê um nome ao exercício'); nome.focus(); return; }
      if (nomeRepetido(estado.exercicios, n, v.id)) { avisar('Já existe um exercício com esse nome'); nome.focus(); return; }
      const novo = { id: v.id || novoId(), nome: n, grupo: grupoM.value, equipamento: equip.value, obs: obs.value.trim(), registrado_em: new Date().toISOString() };
      if (e) substituirVarios('Exercicios', [novo]); else registrar('Exercicios', novo);
      fecharFolha(); salvou(e ? 'Exercício salvo' : 'Exercício criado');
    };
    c.appendChild(f);
    if (e) grupo(c, 'Últimas vezes', vezesDoExercicio(e.id).slice(0, 8).map((x) => { const li = el('li'); li.appendChild(el('span', '', diaCurto(x.dia))); li.appendChild(el('span', 'pf-valor', textoLinhas(x.linhas) || '—')); return li; }));
  });
}
function desenharExerciciosCad() {
  const box = $('tr-c-exercicios'); box.innerHTML = ''; const l = estado.exercicios.slice().sort(porNome);
  GRUPOS_MUSCULARES.concat(['']).forEach((g) => grupo(box, g || 'Sem grupo', l.filter((e) => (GRUPOS_MUSCULARES.includes(e.grupo) ? e.grupo : '') === g).map((e) => linhaCadastro(e.nome, [e.equipamento, e.obs].filter(Boolean).join(' · '), () => abrirExercicio(e)))));
  if (!l.length) box.appendChild(el('p', 'muted pequeno nada-hoje', 'Nenhum exercício ainda. Você também pode criar um na hora, ao montar ou registrar um treino.'));
}

// ---------- Treinos salvos ----------
function abrirModelo(m, aoSalvar) {
  const v = m || {}; const itens = m ? exerciciosDe(m.id) : [];
  abrirFolha(m ? 'Editar treino salvo' : 'Novo treino', (c) => {
    const f = el('form', 'formulario'); f.noValidate = true;
    const nome = campo(f, 'Treino', 'input', { maxlength: 60, autocomplete: 'off', placeholder: 'ex.: Superiores completo' }, v.nome);
    const duas = el('div', 'duas'); f.appendChild(duas);
    const ativ = campo(duas, 'Tipo', 'select', { opcoes: Object.keys(ATIVIDADES) }, v.atividade || 'Musculação');
    const min = campo(duas, 'Duração (min)', 'input', { inputmode: 'numeric', autocomplete: 'off', placeholder: 'opcional' }, v.minutos);
    f.appendChild(el('span', 'rot-campo', 'Exercícios (opcional)')); const box = el('div', 'tr-editor'); f.appendChild(box); editorExercicios(box, itens, () => {});
    const obs = campo(f, 'Observação (opcional)', 'input', { maxlength: 200, autocomplete: 'off' }, v.obs);
    botoesForm(f, !!m, () => {
      const usos = new Set(estado.programasTreinos.filter((x) => x.treino_id === m.id).map((x) => x.programa_id)).size; const pend = planosPendentes(hoje()).filter((p) => p.modelo_id === m.id);
      if (!confirm('Apagar o treino "' + m.nome + '"?' + (usos || pend.length ? ' Ele também sai dos programas e dos próximos dias.' : '') + ' O que você já treinou continua.')) return;
      emLoteDe(() => { removerExerciciosDe(m.id); estado.programasTreinos.filter((x) => x.treino_id === m.id).forEach((x) => remover('ProgramasTreinos', x.id)); pend.forEach((p) => remover('TreinosPlanejados', p.id)); remover('MeusTreinos', m.id); });
      fecharFolha(); salvou('Treino apagado');
    });
    f.onsubmit = (ev) => {
      ev.preventDefault(); const n = umaLinha(nome); const txt = min.value.trim(), minutos = Math.round(lerNumero(txt));
      if (!n) { avisar('Dê um nome ao treino'); nome.focus(); return; }
      if (nomeRepetido(estado.meusTreinos, n, v.id)) { avisar('Já existe um treino com esse nome'); nome.focus(); return; }
      if (txt && !(minutos >= 1 && minutos <= 600)) { avisar('Duração de 1 a 600 minutos'); min.focus(); return; }
      const agora = new Date().toISOString(); const novo = { id: v.id || novoId(), nome: n, atividade: ativ.value, minutos: minutos || '', obs: obs.value.trim(), registrado_em: agora };
      emLoteDe(() => {
        if (m) substituirVarios('MeusTreinos', [novo]); else registrar('MeusTreinos', novo);
        salvarExerciciosDe(novo.id, itens);
        if (m && m.nome !== n) substituirVarios('TreinosPlanejados', planosPendentes(hoje()).filter((p) => p.modelo_id === m.id).map((p) => Object.assign({}, p, { nome: n, registrado_em: agora })));
      });
      fecharFolha(); salvou(m ? 'Treino salvo' : 'Treino criado'); if (aoSalvar) aoSalvar(novo);
    };
    c.appendChild(f);
  });
}
function desenharModelosCad() {
  const box = $('tr-c-modelos'); box.innerHTML = '';
  grupo(box, 'Treinos salvos', estado.meusTreinos.slice().sort(porNome).map((m) => linhaCadastro(m.nome, [m.atividade, m.minutos ? textoTempo(m.minutos) : '', contarExercicios(m.id)].filter(Boolean).join(' · '), () => abrirModelo(m))));
  if (!estado.meusTreinos.length) box.appendChild(el('p', 'muted pequeno nada-hoje', 'Nenhum treino ainda. Junte os exercícios que você faz no mesmo dia e dê um nome, como "Superiores completo".'));
}

// ---------- Programas ----------
const duracaoDe = (p) => DURACOES[p.duracao] || DURACOES.semana;
const treinosDoPrograma = (id) => estado.programasTreinos.filter((x) => x.programa_id === id && modeloPorId(x.treino_id)).sort((a, b) => a.dia_n - b.dia_n || a.ordem - b.ordem);
// até quando vai o que foi aplicado e ainda não foi feito: { programa_id, programa, ate } ou null
function programaEmAndamento(id) {
  const l = planosPendentes(hoje()).filter((p) => p.programa_id && (!id || p.programa_id === id)).sort((a, b) => (a.dia < b.dia ? -1 : 1)); if (!l.length) return null;
  const do1 = l.filter((p) => p.programa_id === l[0].programa_id); return { programa_id: l[0].programa_id, programa: l[0].programa, ate: do1[do1.length - 1].dia };
}
function abrirPrograma(p) {
  if (!estado.meusTreinos.length) {
    abrirFolha('Novo programa', (c) => {
      c.appendChild(el('p', 'muted', 'O programa coloca os seus treinos nos dias. Crie primeiro um treino, como "Superiores completo".'));
      const b = el('button', 'primario largo', 'Criar um treino'); b.type = 'button'; b.onclick = () => abrirModelo(null, () => abrirPrograma()); c.appendChild(b);
    });
    return;
  }
  const v = p || {}; let duracao = v.duracao || 'semana'; const dias = {};
  if (p) treinosDoPrograma(p.id).forEach((x) => { (dias[x.dia_n] || (dias[x.dia_n] = [])).push(x.treino_id); });
  const opcoes = [['', 'Descanso']].concat(estado.meusTreinos.slice().sort(porNome).map((m) => [m.id, m.nome]));
  abrirFolha(p ? 'Editar programa' : 'Novo programa', (c) => {
    const f = el('form', 'formulario'); f.noValidate = true;
    const nome = campo(f, 'Programa', 'input', { maxlength: 60, autocomplete: 'off', placeholder: 'ex.: Semana 1' }, v.nome);
    f.appendChild(segmentado([['semana', 'Semanal (7 dias)'], ['mes', 'Mensal (4 semanas)']], duracao, (x) => { duracao = x; desenharDias(); }));
    f.appendChild(el('p', 'muted pequeno dica-campo', 'O Dia 1 é o dia em que você começar. A data você escolhe ao aplicar.'));
    const box = el('div', 'tr-dias'); f.appendChild(box);
    function desenharDias() {
      box.innerHTML = '';
      for (let n = 1; n <= DURACOES[duracao].dias; n++) {
        if (duracao === 'mes' && n % 7 === 1) {
          const s = (n - 1) / 7; const r = el('div', 'rotulo', 'Semana ' + (s + 1)); box.appendChild(r);
          if (s) { const b = el('button', 'link', 'Copiar a anterior'); b.type = 'button'; b.onclick = () => { for (let i = 0; i < 7; i++) dias[n + i] = (dias[n + i - 7] || []).slice(); desenharDias(); }; r.appendChild(b); }
        }
        const l = el('div', 'tr-dia'); l.appendChild(el('span', '', 'Dia ' + n)); const col = el('div'); l.appendChild(col); const doDia = (dias[n] || []).filter(Boolean);
        const escolha = (k) => {
          const s = el('select'); s.setAttribute('aria-label', 'Dia ' + n + (k ? ', treino ' + (k + 1) : '')); opcoes.forEach(([id, t]) => { const o = el('option', '', k && !id ? 'Nenhum' : t); o.value = id; s.appendChild(o); });
          s.value = doDia[k] || ''; s.onchange = () => { doDia[k] = s.value; dias[n] = doDia.filter(Boolean); desenharDias(); }; col.appendChild(s);
        };
        for (let k = 0; k < Math.max(1, doDia.length); k++) escolha(k);
        if (doDia.length === 1) { const b = el('button', 'link pequeno', '+ outro no mesmo dia'); b.type = 'button'; b.onclick = () => { b.remove(); escolha(1); }; col.appendChild(b); }
        box.appendChild(l);
      }
    }
    desenharDias();
    const atual = p && programaEmAndamento(p.id);
    if (atual) {
      f.appendChild(el('p', 'previa-meta', 'Em andamento até ' + diaCurto(atual.ate) + '. O que você mudar aqui vale na próxima vez que aplicar.'));
      const b = el('button', 'link perigo', 'Parar o programa'); b.type = 'button'; b.onclick = () => pararPrograma(p); f.appendChild(b);
    }
    botoesForm(f, !!p, () => {
      if (!confirm('Apagar o programa "' + p.nome + '"?' + (atual ? ' Os próximos treinos dele saem das tarefas.' : '') + ' O que você já treinou continua.')) return;
      emLoteDe(() => { treinosDe(p.id).forEach((x) => remover('ProgramasTreinos', x.id)); tirarPendentes(p.id); remover('Programas', p.id); }); fecharFolha(); salvou('Programa apagado');
    });
    f.onsubmit = (ev) => {
      ev.preventDefault(); const n = umaLinha(nome); const max = DURACOES[duracao].dias;
      const l = Object.keys(dias).map(Number).filter((d) => d <= max).sort((a, b) => a - b).flatMap((d) => dias[d].filter(Boolean).map((t, i) => ({ dia_n: d, ordem: i + 1, treino_id: t })));
      if (!n) { avisar('Dê um nome ao programa'); nome.focus(); return; }
      if (nomeRepetido(estado.programas, n, v.id)) { avisar('Já existe um programa com esse nome'); nome.focus(); return; }
      if (!l.length) { avisar('Coloque um treino em pelo menos um dia'); return; }
      const agora = new Date().toISOString(); const novo = { id: v.id || novoId(), nome: n, duracao, registrado_em: agora };
      emLoteDe(() => {
        if (p) substituirVarios('Programas', [novo]); else registrar('Programas', novo);
        treinosDe(novo.id).forEach((x) => remover('ProgramasTreinos', x.id)); l.forEach((x) => registrar('ProgramasTreinos', Object.assign({ id: novoId(), programa_id: novo.id, registrado_em: agora }, x)));
      });
      fecharFolha(); salvou(p ? 'Programa salvo' : 'Programa criado'); if (!p) aplicarPrograma(novo);
    };
    c.appendChild(f);
  });
}
const treinosDe = (programaId) => estado.programasTreinos.filter((x) => x.programa_id === programaId);
const tirarPendentes = (id) => planosPendentes(hoje()).filter((p) => p.programa_id === id).forEach((p) => remover('TreinosPlanejados', p.id));
function pararPrograma(p) {
  if (!confirm('Parar "' + p.nome + '"? Os próximos treinos dele saem das tarefas. O programa continua salvo.')) return;
  emLoteDe(() => tirarPendentes(p.id)); fecharFolha(); salvou('Programa parado');
}

function aplicarPrograma(p) {
  const dur = duracaoDe(p), treinos = treinosDoPrograma(p.id);
  if (!treinos.length) { avisar('Coloque um treino neste programa antes de aplicar'); abrirPrograma(p); return; }
  let conflito = 'trocar';
  abrirFolha('Aplicar ' + p.nome, (c) => {
    const f = el('form', 'formulario'); f.noValidate = true; const duas = el('div', 'duas'); f.appendChild(duas);
    const inicio = campo(duas, 'Começa em', 'input', { type: 'date', min: hoje() }, hoje());
    const vezes = campo(duas, 'Vezes seguidas', 'select', { opcoes: Array.from({ length: dur.maximo }, (_, i) => [String(i + 1), String(i + 1)]) }, '1');
    const boxConf = el('div', 'campo-extra'); f.appendChild(boxConf); const txtConf = el('p', 'muted pequeno sem-margem'); boxConf.appendChild(txtConf);
    boxConf.appendChild(segmentado([['trocar', 'Trocar por este'], ['somar', 'Ficar com os dois']], conflito, (x) => { conflito = x; }));
    const previa = el('div'); f.appendChild(previa);
    const valido = () => ehDia(inicio.value) && inicio.value >= hoje();
    const fim = () => somaDias(inicio.value, dur.dias * Number(vezes.value) - 1); const emConflito = () => planosPendentes(inicio.value, fim());
    const atualizar = () => {
      previa.innerHTML = ''; boxConf.classList.add('escondido'); if (!valido()) return;
      const n = emConflito().length; boxConf.classList.toggle('escondido', !n); txtConf.textContent = 'Já ' + (n === 1 ? 'há 1 treino planejado' : 'há ' + n + ' treinos planejados') + ' nesse período.';
      previa.appendChild(el('p', 'previa-meta', 'De ' + nomeDia(inicio.value).toLowerCase() + ' até ' + nomeDia(fim()).toLowerCase() + ': ' + plural(treinos.length * Number(vezes.value), 'treino', 'treinos') + ' nas tarefas do dia.'));
      grupo(previa, dur === DURACOES.mes ? 'Primeira semana' : 'Como fica', treinos.filter((x) => x.dia_n <= 7).map((x) => { const d = somaDias(inicio.value, x.dia_n - 1); const li = el('li'); li.appendChild(el('span', 'muted', NOMES_DIA[dataDe(d).getDay()].slice(0, 3) + ', ' + diaCurto(d))); li.appendChild(el('span', 'pf-valor', modeloPorId(x.treino_id).nome)); return li; }));
    };
    inicio.onchange = atualizar; vezes.onchange = atualizar; atualizar();
    const ok = el('button', 'primario largo', 'Aplicar'); ok.type = 'submit'; f.appendChild(ok); let enviado = false;
    f.onsubmit = (ev) => {
      ev.preventDefault(); if (enviado) return;
      if (!valido()) { avisar('Escolha um dia de hoje em diante'); inicio.focus(); return; }
      enviado = true; const aplicacao = novoId(), agora = new Date().toISOString();
      emLoteDe(() => {
        if (conflito === 'trocar') emConflito().forEach((x) => remover('TreinosPlanejados', x.id));
        for (let r = 0; r < Number(vezes.value); r++) treinos.forEach((x) => {
          const dia = somaDias(inicio.value, r * dur.dias + x.dia_n - 1);
          registrar('TreinosPlanejados', { id: aplicacao + '@' + dia + '@' + x.ordem, dia, modelo_id: x.treino_id, nome: modeloPorId(x.treino_id).nome, programa_id: p.id, programa: p.nome, registrado_em: agora });
        });
      });
      fecharFolha(); salvou('Programa aplicado');
    };
    c.appendChild(f);
  });
}
function desenharProgramasCad() {
  const box = $('tr-c-programas'); box.innerHTML = '';
  grupo(box, 'Programas', estado.programas.slice().sort(porNome).map((p) => {
    const atual = programaEmAndamento(p.id); const n = treinosDoPrograma(p.id).length;
    const li = linhaCadastro(p.nome, duracaoDe(p).nome + ' · ' + plural(n, 'treino', 'treinos') + (atual ? ' · em andamento até ' + diaCurto(atual.ate) : ''), () => abrirPrograma(p));
    const b = el('button', 'editar', 'Aplicar'); b.type = 'button'; b.setAttribute('aria-label', 'Aplicar ' + p.nome); b.onclick = (ev) => { ev.stopPropagation(); aplicarPrograma(p); }; li.lastChild.replaceWith(b); return li;
  }));
  if (!estado.programas.length) box.appendChild(el('p', 'muted pequeno nada-hoje', 'Nenhum programa ainda. Coloque os seus treinos nos dias de uma semana ou de um mês e escolha quando começar: eles vão para as tarefas do dia.'));
}

// ---------- Exemplo, só se a pessoa pedir. Os ids são fixos: pedir em dois aparelhos não cria dois ----------
function criarExemplo() {
  const agora = new Date().toISOString(); const ex = [['supino', 'Supino inclinado', 'Peito', 'Halteres', 12], ['remada', 'Remada curvada', 'Costas', 'Barra', 20], ['agachamento', 'Agachamento livre', 'Quadríceps', 'Barra', 30]];
  emLoteDe(() => {
    ex.forEach(([id, nome, g, equipamento]) => registrar('Exercicios', { id: 'exemplo-' + id, nome, grupo: g, equipamento, obs: '', registrado_em: agora }));
    registrar('MeusTreinos', { id: 'exemplo-treino', nome: 'Corpo inteiro (exemplo)', atividade: 'Musculação', minutos: 45, obs: '', registrado_em: agora });
    salvarExerciciosDe('exemplo-treino', ex.map(([id, nome, g, , carga_kg]) => ({ exercicio_id: 'exemplo-' + id, exercicio: nome, grupo: g, linhas: [{ tipo: 'trabalho', series: 3, repeticoes: 10, carga_kg }] })));
    registrar('Programas', { id: 'exemplo-programa', nome: 'Semana 1 (exemplo)', duracao: 'semana', registrado_em: agora });
    [1, 3, 5].forEach((dia_n) => registrar('ProgramasTreinos', { id: 'exemplo-dia-' + dia_n, programa_id: 'exemplo-programa', dia_n, ordem: 1, treino_id: 'exemplo-treino', registrado_em: agora }));
  });
  salvou('Exemplo criado'); irPara('tr-programas');
}
$('tr-exemplo').onclick = criarExemplo;
$('tr-novo-exercicio').onclick = () => abrirExercicio();
$('tr-novo-modelo').onclick = () => abrirModelo();
$('tr-novo-programa').onclick = () => abrirPrograma();
const TELAS_TREINO = { treino: desenharTreino, 'tr-exercicios': desenharExerciciosCad, 'tr-modelos': desenharModelosCad, 'tr-programas': desenharProgramasCad };
