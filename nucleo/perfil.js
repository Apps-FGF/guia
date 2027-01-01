/* Perfil da pessoa: dados do corpo e do treino, com histórico por data, e a parte de cima da tela Perfil.
 *
 * Cada linha da aba Perfil é uma foto completa dos dados num dia (id = perfil@dia). Salvar de novo no mesmo dia
 * corrige a linha do dia; em outro dia, cria uma nova. As linhas antigas não aparecem na tela: servem para avaliar a
 * evolução do peso, das massas e do IMC (imcDe(linha) calcula o de qualquer data; por isso ele não é gravado).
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
  massa_gorda_kg: ['Massa gorda', emKg], massa_muscular_kg: ['Massa muscular esquelética', emKg],
};
// só nos registros antigos: até a 1.9.0 o app pedia a massa magra. É outra medida (inclui água, ossos e órgãos), então não vira massa muscular
const CAMPOS_ANTIGOS = { massa_magra_kg: ['Massa magra', emKg] };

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
// IMC de uma linha do Perfil, com uma casa e sem arredondar para cima, para o número e a faixa sempre combinarem
function imcDe(p) {
  const peso = Number(p && p.peso_kg), m = Number(p && p.altura_cm) / 100;
  return peso > 0 && m > 0 ? Math.floor(10 * peso / (m * m) + 1e-9) / 10 : 0;
}
// faixas: [IMC a partir do qual vale, nome, intervalo]. Regra e fontes em nucleo/fontes.js
const FAIXAS_IMC = [[0, 'Baixo peso', 'menos de 18,5'], [18.5, 'Peso adequado', '18,5 a 24,9'], [25, 'Sobrepeso', '25 a 29,9'],
  [30, 'Obesidade grau 1', '30 a 34,9'], [35, 'Obesidade grau 2', '35 a 39,9'], [40, 'Obesidade grau 3', '40 ou mais']];
const FAIXAS_IMC_60 = [[0, 'Baixo peso', 'até 22'], [22.1, 'Peso adequado', '22,1 a 26,9'], [27, 'Sobrepeso', '27 ou mais']];
// idade null (sem nascimento): vale a tabela dos adultos. Menos de 20 anos: as faixas são outras, por idade e sexo
function faixaDoImc(imc, idade) {
  if (!imc || (idade !== null && idade < 20)) return null;
  const [, nome, intervalo] = (idade >= 60 ? FAIXAS_IMC_60 : FAIXAS_IMC).filter((f) => imc >= f[0]).pop();
  return { nome, intervalo };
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
    i.massa_gorda_kg = campo(f, 'Massa gorda (kg)', 'input', dec('opcional'), numero(ini('massa_gorda_kg')));
    i.massa_muscular_kg = campo(f, 'Massa muscular esquelética (kg)', 'input', dec('opcional'), numero(ini('massa_muscular_kg')));
    f.appendChild(el('p', 'muted pequeno dica-campo', 'Copie as massas da sua avaliação física ou bioimpedância. O app não calcula uma pela outra.'));
    const massas = ['massa_gorda_kg', 'massa_muscular_kg'];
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
      // só confere as massas quando uma delas muda: depois de atualizar apenas o peso, elas continuam sendo as da última avaliação
      if (n.peso_kg && massas.some((k) => String(n[k]) !== String(ini(k)))) {
        const k = massas.find((x) => n[x] >= n.peso_kg); if (k) return recusar(k, 'A massa precisa ser menor que o peso');
        if (Number(n.massa_gorda_kg) + Number(n.massa_muscular_kg) > n.peso_kg) return recusar('massa_muscular_kg', 'As duas massas somadas não podem passar do peso');
      }
      if (!Object.keys(n).some((k) => n[k])) return recusar('nome', 'Preencha pelo menos um campo');
      if (Object.keys(n).every((k) => String(n[k]) === String(ini(k)))) { fecharFolha(); avisar('Nada mudou'); return undefined; }
      const dia = hoje(); const doDia = estado.perfil.find((x) => x.id === 'perfil@' + dia);
      const antigos = {}; Object.keys(CAMPOS_ANTIGOS).forEach((k) => { antigos[k] = (doDia && doDia[k]) || ''; }); // corrigir o dia não apaga a massa magra dele
      const item = Object.assign({ id: 'perfil@' + dia, dia }, n, antigos, { registrado_em: new Date().toISOString() });
      if (doDia) substituirVarios('Perfil', [item]); else registrar('Perfil', item);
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
function linhaImc(p) {
  const imc = imcDe(p); if (!imc) return linhaPerfil('IMC', '', 'preencha o peso e a altura');
  const f = faixaDoImc(imc, idadeEm(hoje()));
  return linhaPerfil('IMC', textoNumero(imc), f ? f.nome + ' (' + f.intervalo + ')' : 'as faixas do app são para 20 anos ou mais');
}
function desenharDadosPerfil() {
  const p = perfilAtual(); const ul = $('pf-dados'); ul.innerHTML = '';
  $('pf-vazio').classList.toggle('escondido', !!p); ul.classList.toggle('escondido', !p);
  $('pf-editar').textContent = p ? 'Atualizar meus dados' : 'Preencher meus dados';
  if (p) {
    Object.keys(CAMPOS_PERFIL).forEach((k) => {
      const [nome, mostrarValor] = CAMPOS_PERFIL[k]; const v = p[k] ? mostrarValor(p[k]) : '';
      if (k === 'nascimento') { ul.appendChild(linhaPerfil('Idade', v ? idadeEm(hoje()) + ' anos' : '', v && 'nascimento em ' + v)); return; }
      ul.appendChild(linhaPerfil(nome, v, v && /^massa/.test(k) ? medidaEm(k) : ''));
      if (k === 'altura_cm') ul.appendChild(linhaImc(p));
    });
  }
}
$('pf-editar').onclick = abrirPerfil;
