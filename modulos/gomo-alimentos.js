/* Alimentos da Nutrição (módulo G)omo): a tabela que já vem pronta e o cadastro da pessoa.
 *
 * A tabela pronta fica só aqui, não vai para a planilha. Editar um alimento dela grava uma cópia na aba Alimentos com o
 * mesmo id, e é a cópia que vale; apagar a cópia volta ao original. Os ids são os mesmos do app G/inga, para o backup de lá encaixar.
 * Valores por 100 g do alimento como está no nome (cozido, cru, grelhado):
 *  - Calorias, proteína, carboidrato, gordura e fibra: TACO, 4ª edição, NEPA/Unicamp, 2011.
 *  - Açúcar, que a TACO não mede, e os leites: USDA FoodData Central, SR Legacy, ajustado ao carboidrato da TACO.
 *  - Açúcar adicionado: null quando varia por marca (pães). O mel conta inteiro.
 * É a mesma tabela do app G/inga (base.js, no repo ginga).
 *
 * Os arquivos dividem as mesmas variáveis e são carregados em ordem pelo index.html.
 */
'use strict';

const GRUPOS_ALIMENTO = ['Cereais e pães', 'Feijões e leguminosas', 'Tubérculos', 'Carnes e ovos', 'Peixes', 'Leite e derivados', 'Frutas', 'Verduras e legumes', 'Gorduras e oleaginosas', 'Bebidas', 'Outros'];
// o que se soma numa refeição: [coluna, nome, unidade]
const NUTRIENTES = [['kcal', 'Calorias', 'kcal'], ['proteina_g', 'Proteína', 'g'], ['carbo_g', 'Carboidrato', 'g'], ['gordura_g', 'Gordura', 'g'], ['fibra_g', 'Fibra', 'g'], ['acucar_g', 'Açúcar', 'g'], ['acucar_add_g', 'Açúcar adicionado', 'g']];
// [nome, grupo, kcal, proteína, carboidrato, açúcar, gordura, fibra, açúcar adicionado, 1 = tudo do USDA]
const TABELA_ALIMENTOS = [
  ["Arroz branco, cozido", "Cereais e pães", 128, 2.5, 28.1, 0.0, 0.2, 1.6, 0, 0],
  ["Arroz integral, cozido", "Cereais e pães", 124, 2.6, 25.8, 0.2, 1.0, 2.7, 0, 0],
  ["Aveia em flocos", "Cereais e pães", 394, 13.9, 66.6, 1.0, 8.5, 9.1, 0, 0],
  ["Pão francês", "Cereais e pães", 300, 8.0, 58.6, 5.2, 3.1, 2.3, null, 0],
  ["Pão de forma integral", "Cereais e pães", 253, 9.4, 49.9, 5.1, 3.7, 6.9, null, 0],
  ["Macarrão (massa seca, crua)", "Cereais e pães", 371, 10.0, 77.9, 2.8, 1.3, 2.9, 0, 0],
  ["Cuscuz de milho, cozido", "Cereais e pães", 113, 2.2, 25.3, 0.2, 0.7, 2.1, 0, 0],
  ["Feijão carioca, cozido", "Feijões e leguminosas", 76, 4.8, 13.6, 0.2, 0.5, 8.5, 0, 0],
  ["Feijão preto, cozido", "Feijões e leguminosas", 77, 4.5, 14.0, 0.2, 0.5, 8.4, 0, 0],
  ["Lentilha, cozida", "Feijões e leguminosas", 93, 6.3, 16.3, 1.5, 0.5, 7.9, 0, 0],
  ["Batata-doce, cozida", "Tubérculos", 77, 0.6, 18.4, 6.0, 0.1, 2.2, 0, 0],
  ["Batata inglesa, cozida", "Tubérculos", 52, 1.2, 11.9, 0.5, 0.0, 1.3, 0, 0],
  ["Mandioca (aipim), cozida", "Tubérculos", 125, 0.6, 30.1, 1.3, 0.3, 1.6, 0, 0],
  ["Frango, peito sem pele, grelhado", "Carnes e ovos", 159, 32.0, 0.0, 0.0, 2.5, 0.0, 0, 0],
  ["Frango, peito sem pele, cru", "Carnes e ovos", 119, 21.5, 0.0, 0.0, 3.0, 0.0, 0, 0],
  ["Frango, coxa sem pele, cozida", "Carnes e ovos", 167, 26.9, 0.0, 0.0, 5.8, 0.0, 0, 0],
  ["Carne bovina, patinho, grelhado", "Carnes e ovos", 219, 35.9, 0.0, 0.0, 7.3, 0.0, 0, 0],
  ["Carne bovina, patinho, cru", "Carnes e ovos", 133, 21.7, 0.0, 0.0, 4.5, 0.0, 0, 0],
  ["Carne bovina, contrafilé sem gordura, grelhado", "Carnes e ovos", 194, 35.9, 0.0, 0.0, 4.5, 0.0, 0, 0],
  ["Carne bovina, acém moído, cozido", "Carnes e ovos", 212, 26.7, 0.0, 0.0, 10.9, 0.0, 0, 0],
  ["Carne bovina, alcatra (miolo), grelhada", "Carnes e ovos", 241, 31.9, 0.0, 0.0, 11.6, 0.0, 0, 0],
  ["Ovo de galinha, cozido", "Carnes e ovos", 146, 13.3, 0.6, 0.6, 9.5, 0.0, 0, 0],
  ["Ovo de galinha, cru", "Carnes e ovos", 143, 13.0, 1.6, 0.8, 8.9, 0.0, 0, 0],
  ["Salmão sem pele, grelhado", "Peixes", 243, 26.1, 0.0, 0.0, 14.5, 0.0, 0, 0],
  ["Atum em conserva (óleo)", "Peixes", 166, 26.2, 0.0, 0.0, 6.0, 0.0, 0, 0],
  ["Sardinha, assada", "Peixes", 164, 32.2, 0.0, 0.0, 3.0, 0.0, 0, 0],
  ["Leite de vaca integral", "Leite e derivados", 61, 3.2, 4.8, 4.8, 3.3, 0.0, 0, 1],
  ["Iogurte natural", "Leite e derivados", 51, 4.1, 1.9, 1.9, 3.0, 0.0, 0, 0],
  ["Queijo minas frescal", "Leite e derivados", 264, 17.4, 3.2, 1.5, 20.2, 0.0, 0, 0],
  ["Queijo muçarela", "Leite e derivados", 330, 22.6, 3.0, 1.4, 25.2, 0.0, 0, 0],
  ["Banana-prata", "Frutas", 98, 1.3, 26.0, 13.9, 0.1, 2.0, 0, 0],
  ["Banana-nanica", "Frutas", 92, 1.4, 23.8, 12.8, 0.1, 1.9, 0, 0],
  ["Maçã Fuji, com casca", "Frutas", 56, 0.3, 15.2, 11.4, 0.0, 1.3, 0, 0],
  ["Laranja-pera", "Frutas", 37, 1.0, 8.9, 7.1, 0.1, 0.8, 0, 0],
  ["Mamão formosa", "Frutas", 45, 0.8, 11.6, 8.4, 0.1, 1.8, 0, 0],
  ["Mamão papaia", "Frutas", 40, 0.5, 10.4, 7.5, 0.1, 1.0, 0, 0],
  ["Manga Tommy", "Frutas", 51, 0.9, 12.8, 11.6, 0.2, 2.1, 0, 0],
  ["Morango", "Frutas", 30, 0.9, 6.8, 4.3, 0.3, 1.7, 0, 0],
  ["Uva Itália", "Frutas", 53, 0.7, 13.6, 11.6, 0.2, 0.9, 0, 0],
  ["Melancia", "Frutas", 33, 0.9, 8.1, 6.7, 0.0, 0.1, 0, 0],
  ["Abacaxi", "Frutas", 48, 0.9, 12.3, 9.3, 0.1, 1.0, 0, 0],
  ["Abacate", "Frutas", 96, 1.2, 6.0, 0.5, 8.4, 6.3, 0, 0],
  ["Goiaba vermelha, com casca", "Frutas", 54, 1.1, 13.0, 8.1, 0.4, 6.2, 0, 0],
  ["Kiwi", "Frutas", 51, 1.3, 11.5, 7.1, 0.6, 2.7, 0, 0],
  ["Brócolis, cozido", "Verduras e legumes", 25, 2.1, 4.4, 0.8, 0.5, 3.4, 0, 0],
  ["Tomate", "Verduras e legumes", 15, 1.1, 3.1, 2.1, 0.2, 1.2, 0, 0],
  ["Cenoura, crua", "Verduras e legumes", 34, 1.3, 7.7, 3.8, 0.2, 3.2, 0, 0],
  ["Alface crespa", "Verduras e legumes", 11, 1.3, 1.7, 0.5, 0.2, 1.8, 0, 0],
  ["Azeite de oliva extravirgem", "Gorduras e oleaginosas", 884, 0.0, 0.0, 0.0, 100.0, 0.0, 0, 0],
  ["Amendoim, cru", "Gorduras e oleaginosas", 544, 27.2, 20.3, 5.9, 43.9, 8.0, 0, 0],
  ["Castanha-do-pará", "Gorduras e oleaginosas", 643, 14.5, 15.1, 3.0, 63.5, 7.9, 0, 0],
  ["Mel", "Outros", 309, 0.0, 84.0, 83.7, 0.0, 0.0, 83.7, 0],
  ["Leite de vaca desnatado", "Leite e derivados", 34, 3.4, 5.0, 5.1, 0.1, 0.0, 0, 1],
  ["Leite de vaca semidesnatado", "Leite e derivados", 42, 3.4, 5.0, 5.2, 1.0, 0.0, 0, 1],
  ["Café coado, sem açúcar", "Bebidas", 9, 0.7, 1.5, 0.0, 0.1, 0.0, 0, 0],
  ["Açúcar refinado", "Outros", 387, 0.3, 99.5, 99.5, 0.0, 0.0, 99.5, 0],
];
const semValor = (v) => v === '' || v === undefined || v === null;
const ALIMENTOS_PRONTOS = TABELA_ALIMENTOS.map((a) => ({
  id: 'base-ali-' + semAcento(a[0]).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), nome: a[0], grupo: a[1], porcao_g: 100, kcal: a[2], proteina_g: a[3], carbo_g: a[4],
  acucar_g: a[5], gordura_g: a[6], fibra_g: a[7], acucar_add_g: a[8] === null ? '' : a[8], medida: '', medida_g: '', favorito: '', fonte: a[9] ? 'USDA FoodData Central' : 'TACO/Unicamp, 4ª ed. Açúcar: USDA', registrado_em: '',
}));
const ehPronto = (id) => ALIMENTOS_PRONTOS.some((a) => a.id === id);
// da pessoa: cadastrado por ela ou mudado. Favoritar um pronto grava uma cópia igual, que não conta como mudança
const mudouOPronto = (a) => { const p = ALIMENTOS_PRONTOS.find((x) => x.id === a.id); return !p || ['nome', 'grupo', 'porcao_g', 'medida', 'medida_g'].concat(NUTRIENTES.map((x) => x[0])).some((c) => String(semValor(a[c]) ? '' : a[c]) !== String(p[c])); };
const ehMeuAlimento = (a) => estado.alimentos.includes(a) && mudouOPronto(a);

// ---------- Consultas ----------
// os da pessoa e os prontos que ela não mudou
function todosOsAlimentos() {
  const meus = {}; estado.alimentos.forEach((a) => { meus[a.id] = 1; });
  return estado.alimentos.concat(ALIMENTOS_PRONTOS.filter((a) => !meus[a.id])).sort(porNome);
}
const alimentoPorId = (id) => estado.alimentos.find((a) => a.id === id) || ALIMENTOS_PRONTOS.find((a) => a.id === id);
const porGrama = (a, c) => (Number(a.porcao_g) > 0 ? (Number(a[c]) || 0) / Number(a.porcao_g) : 0);
const resumoAlimento = (a) => textoNumero(Math.round(porGrama(a, 'kcal') * 100)) + ' kcal · ' + textoNumero(umaCasa(porGrama(a, 'proteina_g') * 100)) + ' g de proteína em 100 g';
// cada palavra da busca pode estar em qualquer parte do nome: "frango grelh" acha "Frango, peito sem pele, grelhado"
const achaAlimento = (a, busca) => { const n = semAcento(a.nome); return semAcento(busca).split(/[\s,]+/).every((p) => n.includes(p)); };

// ---------- Cadastro ----------
// aoSalvar(alimento): quando vem do registro de uma refeição, continua de lá
function abrirAlimento(a, aoSalvar, nomeInicial) {
  const editar = !!a; const copia = editar && estado.alimentos.some((x) => x.id === a.id), podeApagar = copia && mudouOPronto(a);
  const ini = (c) => (!a || semValor(a[c]) ? '' : String(a[c]).replace('.', ','));
  abrirFolha(editar ? 'Editar alimento' : 'Novo alimento', (c) => {
    const f = el('form', 'formulario'); f.noValidate = true; const i = {};
    const num = (onde, rotulo, k, ex, valor) => { i[k] = campo(onde, rotulo, 'input', { inputmode: 'decimal', autocomplete: 'off', placeholder: ex || '' }, valor === undefined ? ini(k) : valor); };
    const duas = () => { const d = el('div', 'duas'); f.appendChild(d); return d; };
    i.nome = campo(f, 'Alimento', 'input', { maxlength: 80, autocomplete: 'off', placeholder: 'ex.: Iogurte grego da marca X' }, editar ? a.nome : nomeInicial || '');
    i.grupo = campo(f, 'Grupo', 'select', { opcoes: GRUPOS_ALIMENTO }, editar && GRUPOS_ALIMENTO.includes(a.grupo) ? a.grupo : 'Outros');
    num(f, 'Os valores do rótulo são para quantos gramas', 'porcao_g', 'ex.: 100', editar ? undefined : '100');
    f.appendChild(el('p', 'muted pequeno dica-campo', 'Copie os números da embalagem para essa quantidade. Em bebidas, use os ml.'));
    let d = duas(); num(d, 'Calorias (kcal)', 'kcal'); num(d, 'Proteína (g)', 'proteina_g');
    d = duas(); num(d, 'Carboidrato (g)', 'carbo_g'); num(d, 'Gordura (g)', 'gordura_g');
    d = duas(); num(d, 'Fibra (g)', 'fibra_g'); num(d, 'Açúcar (g)', 'acucar_g');
    num(f, 'Açúcar adicionado (g), se o rótulo disser', 'acucar_add_g', 'opcional');
    d = duas(); i.medida = campo(d, 'Medida caseira', 'input', { maxlength: 24, autocomplete: 'off', placeholder: 'ex.: unidade, fatia' }, editar ? a.medida : ''); num(d, 'Quantos gramas ela tem', 'medida_g', 'ex.: 50');
    f.appendChild(el('p', 'muted pequeno dica-campo', 'Com a medida, você registra "2 unidades" em vez de pesar.'));
    i.fonte = campo(f, 'De onde vieram os valores', 'input', { maxlength: 80, autocomplete: 'off', placeholder: 'opcional, ex.: rótulo' }, editar ? a.fonte : '');
    if (editar) f.appendChild(el('p', 'muted pequeno', 'O que você já registrou continua com os valores da época.'));
    botoesForm(f, podeApagar, () => {
      if (!confirm(ehPronto(a.id) ? 'Desfazer as suas mudanças em ' + a.nome + '? Ele volta aos valores da tabela.' : 'Apagar ' + a.nome + '? As refeições já registradas continuam.')) return;
      const pronto = ALIMENTOS_PRONTOS.find((x) => x.id === a.id);
      if (pronto && ehFavorito(a)) substituirVarios('Alimentos', [Object.assign({}, pronto, { favorito: 'sim', registrado_em: new Date().toISOString() })]); else remover('Alimentos', a.id);
      fecharFolha(); salvou(ehPronto(a.id) ? 'Valores da tabela de volta' : 'Alimento apagado');
    });
    if (podeApagar && ehPronto(a.id)) f.querySelector('.form-botoes .perigo').textContent = 'Desfazer';
    if (editar && !podeApagar) f.querySelector('.form-botoes .primario').textContent = 'Salvar';
    f.onsubmit = (ev) => {
      ev.preventDefault(); const n = { id: editar ? a.id : novoId(), nome: i.nome.value.trim().replace(/\s+/g, ' '), grupo: i.grupo.value, medida: i.medida.value.trim().replace(/\s+/g, ' '), fonte: i.fonte.value.trim(), favorito: editar && a.favorito ? a.favorito : '', registrado_em: new Date().toISOString() };
      const recusar = (k, t) => { avisar(t, 4000); i[k].focus(); };
      if (!n.nome) return recusar('nome', 'Dê um nome ao alimento');
      if (todosOsAlimentos().some((x) => x.id !== n.id && semAcento(x.nome) === semAcento(n.nome))) return recusar('nome', 'Já existe um alimento com esse nome');
      for (const k of ['porcao_g', 'medida_g'].concat(NUTRIENTES.map((x) => x[0]))) {
        const t = semMilhar(i[k].value.trim()); const v = Number(String(t).replace(',', '.'));
        if (t !== '' && !(isFinite(v) && v >= 0 && v <= 10000)) return recusar(k, 'Confira este número');
        n[k] = t === '' ? '' : arred(v);
      }
      if (!(n.porcao_g > 0)) return recusar('porcao_g', 'Diga para quantos gramas são os valores');
      if (n.kcal === '') return recusar('kcal', 'Coloque as calorias');
      const massa = ['proteina_g', 'carbo_g', 'gordura_g'].find((k) => n[k] > n.porcao_g); if (massa) return recusar(massa, 'Não pode passar dos ' + textoNumero(n.porcao_g) + ' g da porção');
      if (n.acucar_add_g !== '' && n.acucar_g !== '' && n.acucar_add_g > n.acucar_g) return recusar('acucar_add_g', 'O adicionado faz parte do açúcar: não pode ser maior');
      if (n.medida && !(n.medida_g > 0)) return recusar('medida_g', 'Diga quantos gramas tem 1 ' + n.medida);
      if (n.medida_g > 0 && !n.medida) return recusar('medida', 'Dê um nome à medida, como "unidade"');
      if (!(n.medida_g > 0)) n.medida_g = '';
      if (copia) substituirVarios('Alimentos', [n]); else registrar('Alimentos', n);
      fecharFolha(); salvou('Alimento salvo'); if (aoSalvar) aoSalvar(n); return undefined;
    };
    c.appendChild(f);
  });
}

// ---------- Categorias, favoritos e busca ----------
const FILTRO_MEUS = 'Meus alimentos', FILTRO_MARMITAS = 'Marmitas';
const categoriaDe = (a) => (GRUPOS_ALIMENTO.includes(a.grupo) ? a.grupo : 'Outros');
function favoritarAlimento(a) {
  const nova = Object.assign({}, a, { favorito: ehFavorito(a) ? '' : 'sim', registrado_em: new Date().toISOString() });
  if (!estado.alimentos.includes(a)) registrar('Alimentos', nova);
  else if (!nova.favorito && !mudouOPronto(a)) remover('Alimentos', a.id); // a cópia só existia pela estrela
  else substituirVarios('Alimentos', [nova]);
  salvou(ehFavorito(a) ? 'Tirado dos favoritos' : 'Nos favoritos');
}
function linhaAlimento(a, abrir, redesenhar) {
  const li = linhaCadastro(a.nome, resumoAlimento(a) + (a.medida ? ' · 1 ' + a.medida + ' = ' + textoNumero(a.medida_g) + ' g' : ''), abrir); if (!redesenhar) return li;
  const b = el('button', 'tr-estrela', ehFavorito(a) ? '★' : '☆'); b.type = 'button'; b.setAttribute('aria-pressed', String(ehFavorito(a))); b.setAttribute('aria-label', 'Favorito: ' + a.nome);
  b.onclick = (ev) => { ev.stopPropagation(); favoritarAlimento(a); redesenhar(); }; li.lastChild.replaceWith(b); return li;
}
/* Busca, botões de categoria e a lista, na tela Alimentos, ao montar a refeição e na marmita.
 * o = { guarda: { busca, filtro } para continuar de onde parou, antes(busca) -> [[título, [li]]] no alto de "Todos", marmitas(busca) -> [li], vazio(busca) -> elemento } */
function listaDeAlimentos(c, aoTocar, o = {}) {
  const g = o.guarda || { busca: '', filtro: '' };
  const cx = el('div', 'rp-busca'); cx.innerHTML = '<svg aria-hidden="true"><use href="#i-rp-busca"/></svg>';
  const q = el('input'); q.type = 'search'; q.placeholder = 'Buscar alimento'; q.autocomplete = 'off'; q.setAttribute('aria-label', 'Buscar alimento'); q.value = g.busca; cx.appendChild(q); c.appendChild(cx);
  const chips = el('div', 'escolhas tr-filtros nt-filtros'); const box = el('div'); c.append(chips, box);
  const listar = () => {
    const todos = todosOsAlimentos(), marmitas = o.marmitas ? o.marmitas('') : [];
    const nomes = [''].concat(todos.some(ehFavorito) ? [FAVORITOS] : [], marmitas.length ? [FILTRO_MARMITAS] : [], todos.some(ehMeuAlimento) ? [FILTRO_MEUS] : [], GRUPOS_ALIMENTO.filter((x) => todos.some((a) => categoriaDe(a) === x)));
    if (!nomes.includes(g.filtro)) g.filtro = '';
    const rolagem = chips.scrollLeft; chips.innerHTML = '';
    nomes.forEach((v) => { const b = el('button', '', v || 'Todos'); b.type = 'button'; b.setAttribute('aria-pressed', String(v === g.filtro)); b.onclick = () => { g.filtro = v; listar(); }; chips.appendChild(b); }); chips.scrollLeft = rolagem;
    const l = todos.filter((a) => achaAlimento(a, g.busca) && (!g.filtro || (g.filtro === FAVORITOS ? ehFavorito(a) : g.filtro === FILTRO_MEUS ? ehMeuAlimento(a) : categoriaDe(a) === g.filtro)));
    const linha = (a) => linhaAlimento(a, () => aoTocar(a), listar);
    const grupos = (o.marmitas && (!g.filtro || g.filtro === FILTRO_MARMITAS) ? [[FILTRO_MARMITAS, o.marmitas(g.busca)]] : []).concat(!g.filtro && o.antes ? o.antes(g.busca) : [], g.filtro === FILTRO_MARMITAS ? [] : GRUPOS_ALIMENTO.map((x) => [x, l.filter((a) => categoriaDe(a) === x).map(linha)])).filter((x) => x[1].length);
    box.innerHTML = ''; grupos.forEach(([t, x]) => grupo(box, t, x));
    if (!grupos.length) box.appendChild(o.vazio && !g.filtro ? o.vazio(g.busca) : el('p', 'muted pequeno nada-hoje', 'Nenhum alimento com esse nome' + (g.filtro ? ' em ' + g.filtro : '') + '.'));
  };
  q.oninput = () => { g.busca = q.value.trim(); listar(); }; listar();
}

const filtroDaTela = { busca: '', filtro: '' }; // continua ao voltar do cadastro
function desenharAlimentos() { const box = $('nt-alimentos'); box.innerHTML = ''; listaDeAlimentos(box, (a) => abrirAlimento(a), { guarda: filtroDaTela }); }
$('nt-novo-alimento').onclick = () => abrirAlimento();
