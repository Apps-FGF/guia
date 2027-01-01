/* Perfil da pessoa: dados do corpo e do treino, com histórico por data, e a parte de cima da tela Perfil.
 *
 * Cada linha da aba Perfil é uma foto completa dos dados num dia (id = perfil@dia). Salvar de novo no mesmo dia
 * corrige a linha do dia; em outro dia, cria uma nova. Assim a evolução fica registrada.
 * Quem usa estes dados pergunta por perfilAtual(), idadeEm(dia) e pesoNoDia(dia). Um módulo que precisa reagir a uma
 * mudança (ex.: refazer uma meta) declara perfilMudou() em MODULOS.
 *
 * Os arquivos dividem as mesmas variáveis e são carregados em ordem pelo index.html.
 */
'use strict';

const TEMPOS_TREINO = ['Não treino', 'Menos de 6 meses', '6 meses a 1 ano', '1 a 3 anos', '3 a 5 anos', 'Mais de 5 anos'];
const CONDICIONAMENTOS = ['Sedentário', 'Iniciante', 'Intermediário', 'Avançado', 'Atleta'];
const PESO_ACEITO = [20, 300]; // kg
const emKg = (v) => textoNumero(v) + ' kg';
const dataCompleta = (dia) => String(dia).split('-').reverse().join('/');
// campo: [nome, como mostrar o valor]. A ordem é a da tela
const CAMPOS_PERFIL = {
  nome: ['Nome', String], apelido: ['Apelido', String], sexo: ['Sexo', String], nascimento: ['Nascimento', dataCompleta],
  peso_kg: ['Peso', emKg], altura_cm: ['Altura', (v) => textoNumero(v) + ' cm'], tempo_treino: ['Tempo de treino', String], condicionamento: ['Condicionamento', String],
  massa_gorda_kg: ['Massa gorda', emKg], massa_magra_kg: ['Massa magra', emKg],
};

// ---------- Consultas ----------
const perfisEmOrdem = () => estado.perfil.slice().sort((a, b) => (a.dia < b.dia ? -1 : 1));
const perfilAtual = () => perfisEmOrdem().pop() || null;
// peso que valia no dia. Até a 1.6.0 ele era só uma preferência: serve enquanto não há peso no Perfil
function pesoNoDia(dia) {
  const com = perfisEmOrdem().filter((p) => Number(p.peso_kg) > 0);
  if (!com.length) { const p = Number(pref('peso_kg', '')); return p >= PESO_ACEITO[0] && p <= PESO_ACEITO[1] ? p : 0; }
  const ate = com.filter((p) => p.dia <= dia).pop();
  return ate ? Number(ate.peso_kg) : 0;
}
function idadeEm(dia) {
  const p = perfilAtual(); if (!p || !ehDia(p.nascimento)) return null;
  return Number(dia.slice(0, 4)) - Number(p.nascimento.slice(0, 4)) - (dia.slice(5) < p.nascimento.slice(5) ? 1 : 0);
}
// como o Início chama a pessoa
function comoChamar() {
  const p = perfilAtual(); if (p && p.apelido) return String(p.apelido);
  const u = usuarioLocal();
  return ((p && p.nome) || (u ? u.nome : conta && conta.nome) || '').trim().split(' ')[0];
}
const avisarModulos = () => MODULOS.forEach((m) => { if (m.perfilMudou) m.perfilMudou(); });

// ---------- Cadastro ----------
function abrirPerfil() {
  const p = perfilAtual() || {}; const u = usuarioLocal();
  const ini = (c) => (p[c] === undefined || p[c] === null ? '' : p[c]); const numero = (v) => (v ? String(v).replace('.', ',') : '');
  abrirFolha('Meus dados', (c) => {
    const f = el('form', 'formulario'); f.noValidate = true; const i = {};
    const duas = () => { const d = el('div', 'duas'); f.appendChild(d); return d; };
    const lista = (o) => ({ opcoes: [['', '—']].concat(o) }); const dec = (ex) => ({ inputmode: 'decimal', autocomplete: 'off', placeholder: ex });
    i.nome = campo(f, 'Nome', 'input', { maxlength: 60, autocomplete: 'name' }, ini('nome') || (u ? u.nome : (conta && conta.nome) || ''));
    i.apelido = campo(f, 'Apelido (como o app chama você)', 'input', { maxlength: 24, autocomplete: 'off' }, ini('apelido'));
    let d = duas();
    i.sexo = campo(d, 'Sexo', 'select', lista(['Feminino', 'Masculino']), ini('sexo'));
    i.nascimento = campo(d, 'Nascimento', 'input', { type: 'date', max: hoje() }, ini('nascimento'));
    d = duas();
    i.peso_kg = campo(d, 'Peso (kg)', 'input', dec('ex.: 78,5'), numero(ini('peso_kg') || pesoNoDia(hoje())));
    i.altura_cm = campo(d, 'Altura (cm)', 'input', dec('ex.: 175'), numero(ini('altura_cm')));
    d = duas();
    i.tempo_treino = campo(d, 'Tempo de treino', 'select', lista(TEMPOS_TREINO), ini('tempo_treino'));
    i.condicionamento = campo(d, 'Condicionamento', 'select', lista(CONDICIONAMENTOS), ini('condicionamento'));
    d = duas();
    i.massa_gorda_kg = campo(d, 'Massa gorda (kg)', 'input', dec('opcional'), numero(ini('massa_gorda_kg')));
    i.massa_magra_kg = campo(d, 'Massa magra (kg)', 'input', dec('opcional'), numero(ini('massa_magra_kg')));
    f.appendChild(el('p', 'muted pequeno dica-campo', 'Preencha uma das massas e o app calcula a outra pelo peso. Se a sua avaliação trouxe as duas, digite as duas.'));
    // a outra massa = peso menos a digitada, enquanto a pessoa não digitar as duas
    const tocada = {};
    const completar = (de, para) => { if (tocada[para]) return; const r = arred(lerNumero(i.peso_kg.value) - lerNumero(i[de].value)); i[para].value = lerNumero(i[de].value) && r > 0 ? numero(r) : ''; };
    const refazer = () => { if (tocada.massa_gorda_kg) completar('massa_gorda_kg', 'massa_magra_kg'); else if (tocada.massa_magra_kg) completar('massa_magra_kg', 'massa_gorda_kg'); };
    ['massa_gorda_kg', 'massa_magra_kg'].forEach((k) => { i[k].oninput = () => { tocada[k] = true; refazer(); }; });
    i.peso_kg.oninput = refazer;
    const ok = el('button', 'primario largo', 'Salvar'); ok.type = 'submit'; f.appendChild(ok);
    f.onsubmit = (ev) => {
      ev.preventDefault(); const n = {};
      const recusar = (k, t) => { avisar(t, 4000); i[k].focus(); };
      Object.keys(CAMPOS_PERFIL).forEach((k) => { n[k] = /_(kg|cm)$/.test(k) ? lerNumero(i[k].value) || '' : i[k].value.trim().replace(/\s+/g, ' '); });
      const ilegivel = Object.keys(n).find((k) => n[k] === '' && i[k].value.trim());
      if (ilegivel) return recusar(ilegivel, 'Confira este campo: ' + CAMPOS_PERFIL[ilegivel][0].toLowerCase());
      if (n.nascimento && (n.nascimento > hoje() || n.nascimento < somaDias(hoje(), -366 * 120))) return recusar('nascimento', 'Confira a data de nascimento');
      if (n.peso_kg && (n.peso_kg < PESO_ACEITO[0] || n.peso_kg > PESO_ACEITO[1])) return recusar('peso_kg', 'Coloque o peso em quilos, entre 20 e 300');
      if (n.altura_cm && (n.altura_cm < 80 || n.altura_cm > 250)) return recusar('altura_cm', 'Coloque a altura em centímetros (ex.: 175)');
      if ((tocada.massa_gorda_kg || tocada.massa_magra_kg) && (n.massa_gorda_kg || n.massa_magra_kg)) {
        if (!n.peso_kg) return recusar('peso_kg', 'Coloque também o peso');
        const k = ['massa_gorda_kg', 'massa_magra_kg'].find((x) => n[x] >= n.peso_kg); if (k) return recusar(k, 'A massa precisa ser menor que o peso');
        if (n.massa_gorda_kg && n.massa_magra_kg && Math.abs(n.massa_gorda_kg + n.massa_magra_kg - n.peso_kg) > 1) return recusar('massa_gorda_kg', 'As duas massas somadas precisam dar o peso');
      }
      if (!Object.keys(n).some((k) => n[k])) return recusar('nome', 'Preencha pelo menos um campo');
      if (Object.keys(n).every((k) => String(n[k]) === String(ini(k)))) { fecharFolha(); avisar('Nada mudou'); return undefined; }
      const dia = hoje(); const item = Object.assign({ id: 'perfil@' + dia, dia }, n, { registrado_em: new Date().toISOString() });
      if (estado.perfil.some((x) => x.id === item.id)) substituirVarios('Perfil', [item]); else registrar('Perfil', item);
      avisarModulos(); fecharFolha(); salvou('Perfil salvo'); return undefined;
    };
    c.appendChild(f);
  });
}

// ---------- Tela ----------
function linhaPerfil(nome, valor, detalhe) {
  const li = el('li'); const t = el('div', 'item-txt'); t.appendChild(el('span', '', nome)); if (detalhe) t.appendChild(el('small', '', detalhe));
  li.appendChild(t); li.appendChild(el('span', 'pf-valor' + (valor ? '' : ' muted'), valor || '—')); return li;
}
// desde quando a massa é a mesma: depois de só atualizar o peso, ela continua sendo a da última avaliação
function medidaEm(k) {
  const ps = perfisEmOrdem(); let i = ps.length - 1;
  while (i > 0 && String(ps[i - 1][k]) === String(ps[i][k])) i--;
  return i < ps.length - 1 ? 'medida em ' + dataCompleta(ps[i].dia) : '';
}
function mudancas(p, antes) {
  return Object.keys(CAMPOS_PERFIL).filter((k) => String(p[k] || '') !== String((antes && antes[k]) || '')).map((k) => {
    const [nome, mostrarValor] = CAMPOS_PERFIL[k]; const v = (x) => (x ? mostrarValor(x) : 'vazio');
    if (!antes || !antes[k]) return nome + ': ' + v(p[k]);
    const dif = /_(kg|cm)$/.test(k) && p[k] ? arred(p[k] - antes[k]) : 0;
    return nome + ': ' + v(antes[k]) + ' para ' + v(p[k]) + (dif ? ' (' + (dif > 0 ? '+' : '−') + textoNumero(Math.abs(dif)) + ')' : '');
  });
}
let historicoInteiro = false;
function desenharDadosPerfil() {
  const p = perfilAtual(); const ul = $('pf-dados'); ul.innerHTML = '';
  $('pf-vazio').classList.toggle('escondido', !!p); ul.classList.toggle('escondido', !p);
  $('pf-editar').textContent = p ? 'Atualizar meus dados' : 'Preencher meus dados';
  if (p) {
    Object.keys(CAMPOS_PERFIL).forEach((k) => {
      const [nome, mostrarValor] = CAMPOS_PERFIL[k]; const v = p[k] ? mostrarValor(p[k]) : '';
      if (k === 'nascimento') { ul.appendChild(linhaPerfil('Idade', v ? idadeEm(hoje()) + ' anos' : '', v && 'nascimento em ' + v)); return; }
      ul.appendChild(linhaPerfil(nome, v, v && /^massa/.test(k) ? medidaEm(k) : ''));
    });
  }
  const ps = perfisEmOrdem(); const h = $('pf-historico'); h.innerHTML = ''; $('pf-hist-box').classList.toggle('escondido', !ps.length);
  ps.map((x, i) => [x, ps[i - 1]]).reverse().slice(0, historicoInteiro ? undefined : 5).forEach(([x, antes]) => {
    const li = el('li'); const t = el('div', 'item-txt'); t.appendChild(el('span', 'ml', dataCompleta(x.dia)));
    const l = mudancas(x, antes); (l.length ? l : ['Sem mudanças']).forEach((m) => t.appendChild(el('small', '', m))); li.appendChild(t);
    const b = el('button', '', '✕'); b.type = 'button'; b.setAttribute('aria-label', 'Apagar o registro de ' + dataCompleta(x.dia));
    b.onclick = () => { if (!confirm('Apagar os dados registrados em ' + dataCompleta(x.dia) + '?')) return; remover('Perfil', x.id); avisarModulos(); salvou('Registro apagado'); };
    li.appendChild(b); h.appendChild(li);
  });
  $('pf-mais').classList.toggle('escondido', ps.length <= 5); $('pf-mais').textContent = historicoInteiro ? 'Mostrar menos' : 'Ver tudo (' + ps.length + ')';
}
$('pf-editar').onclick = abrirPerfil;
$('pf-mais').onclick = () => { historicoInteiro = !historicoInteiro; desenharDadosPerfil(); };
