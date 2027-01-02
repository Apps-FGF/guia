/* Marmitas (módulo G)omo): refeições prontas, com os alimentos de cada uma e quantas ainda há em casa.
 *
 * Marmitas é o cadastro; MarmitasItens, os alimentos de UMA marmita, em gramas; EstoqueMarmitas, o que a pessoa contou ou fez.
 * Não há saldo gravado: é a última contagem, mais as que fez, menos as que comeu depois (saldoDeEstoque, em gomo.js).
 * Comer grava uma linha só em Refeicoes, com o nome, os nutrientes somados e quantas marmitas foram (coluna marmitas). Por isso,
 * mudar a receita não muda o passado, e apagar ou corrigir a refeição acerta o estoque sozinho.
 * Para o resto da Nutrição, a marmita é um alimento com a medida caseira "marmita" (comoAlimento).
 *
 * Os arquivos dividem as mesmas variáveis e são carregados em ordem pelo index.html.
 */
'use strict';

const AVISAR_MARMITAS = 2; // padrão de "avisar quando restarem"
const qtdMarmitas = (n) => textoNumero(n) + (n > 1 ? ' marmitas' : ' marmita');
const itensDaMarmita = (id) => estado.marmitasItens.filter((x) => x.marmita_id === id).sort((a, b) => a.ordem - b.ordem);
// os nutrientes de um item: os do alimento hoje ou, se ele foi apagado, os de quando a marmita foi salva
function nutriDoItem(x) {
  const a = alimentoPorId(x.alimento_id), t = {};
  NUTRIENTES.forEach(([c]) => { t[c] = a ? porGrama(a, c) * x.gramas : Number(x[c]) || 0; }); return t;
}
function comoAlimento(m) {
  const itens = itensDaMarmita(m.id); const t = somaNutri(itens.map(nutriDoItem)); const g = arred(itens.reduce((s, x) => s + Number(x.gramas), 0));
  return Object.assign(t, { id: m.id, nome: m.nome, marmita: m, porcao_g: g, medida: 'marmita', medida_g: g });
}
const marmitaPorId = (id) => { const m = estado.marmitas.find((x) => x.id === id); return m && comoAlimento(m); };
const marmitasEmOrdem = () => estado.marmitas.slice().sort(porNome);

// ---------- Estoque ----------
const entradasDaMarmita = (m) => estado.estoqueMarmitas.filter((x) => x.marmita_id === m.id).sort((a, b) => (a.registrado_em < b.registrado_em ? -1 : 1));
const estoqueDaMarmita = (m) => saldoDeEstoque(entradasDaMarmita(m), estado.refeicoes.filter((x) => x.alimento_id === m.id).map((x) => ({ em: x.registrado_em, dia: x.dia, q: Number(x.marmitas) || 0 })));
const textoEstoque = (n) => (n === null ? 'sem controle de estoque' : n > 0 ? (n > 1 ? 'restam ' : 'resta ') + textoNumero(n) : 'acabou');
const marmitaBaixa = (m) => { const n = estoqueDaMarmita(m); return n !== null && n <= Number(m.avisar_em); };
// quem zerou e não repõe há um mês deixou de fazer aquela marmita: não insiste no aviso
const avisosDeMarmita = () => marmitasEmOrdem().filter((m) => marmitaBaixa(m) && estado.refeicoes.concat(entradasDaMarmita(m)).some((x) => (x.alimento_id === m.id || x.marmita_id === m.id) && iso(new Date(x.registrado_em)) > somaDias(hoje(), -30)))
  .map((m) => ({ texto: 'Marmita ' + m.nome + ': ' + textoEstoque(estoqueDaMarmita(m)), acao: ['Repor', () => abrirEstoqueMarmita(m)] }));
const entradaDeMarmita = (id, tipo, quantidade) => ({ id: novoId(), marmita_id: id, tipo, quantidade, registrado_em: new Date().toISOString() });
function abrirEstoqueMarmita(m) {
  const n = estoqueDaMarmita(m);
  const form = (c, rotulo, botao, cls, tipo) => {
    const f = el('form', 'formulario espaco-cima'); f.noValidate = true; const q = campo(f, rotulo, 'input', { inputmode: 'decimal', autocomplete: 'off', placeholder: 'ex.: 5' });
    const ok = el('button', cls + ' largo', botao); ok.type = 'submit'; f.appendChild(ok);
    f.onsubmit = (ev) => {
      ev.preventDefault(); const txt = q.value.trim(), v = lerQtd(txt);
      if (!(v > 0 && v <= 500) && !(tipo === 'definir' && /^0+$/.test(txt))) { avisar('Diga quantas marmitas, até 500'); q.focus(); return; }
      registrar('EstoqueMarmitas', entradaDeMarmita(m.id, tipo, v)); fecharFolha(); salvou(m.nome + ': ' + textoEstoque(estoqueDaMarmita(m)));
    }; c.appendChild(f);
  };
  abrirFolha('Estoque de ' + m.nome, (c) => {
    if (n === null) { c.appendChild(el('p', 'muted', 'Diga quantas você tem. O app desconta quando você registra que comeu.')); form(c, 'Quantas você tem agora', 'Controlar o estoque', 'primario', 'definir'); return; }
    const atual = el('div', 'acesso-atual'); atual.appendChild(el('small', 'muted', 'Agora')); atual.appendChild(el('b', '', textoEstoque(n).replace(/^./, (x) => x.toUpperCase()))); c.appendChild(atual);
    form(c, 'Fiz mais', 'Somar ao estoque', 'primario', 'adicionar');
    form(c, 'A conta não bate? Quantas tem agora', 'Corrigir', 'cinza', 'definir');
    grupo(c, 'Histórico', entradasDaMarmita(m).reverse().slice(0, 12).map((x) => {
      const li = el('li'); const t = el('div', 'item-txt'); t.appendChild(el('span', 'ml', (x.tipo === 'definir' ? 'Contagem: ' : '+') + qtdMarmitas(Number(x.quantidade)))); t.appendChild(el('small', '', diaCurto(iso(new Date(x.registrado_em))))); li.appendChild(t);
      const b = el('button', '', '✕'); b.type = 'button'; b.setAttribute('aria-label', 'Apagar este registro do estoque');
      b.onclick = () => { if (!confirm('Apagar este registro do estoque?')) return; remover('EstoqueMarmitas', x.id); fecharFolha(); salvou('Registro apagado'); }; li.appendChild(b); return li;
    }));
    const parar = el('button', 'link perigo centro-bloco', 'Parar de controlar o estoque'); parar.type = 'button';
    parar.onclick = () => { if (!confirm('Parar de controlar o estoque de ' + m.nome + '?')) return; emLoteDe(() => entradasDaMarmita(m).forEach((x) => remover('EstoqueMarmitas', x.id))); fecharFolha(); salvou('Estoque desligado'); };
    c.appendChild(parar);
  });
}
const comerMarmita = (m, dia) => abrirQuantidade({ alimento: comoAlimento(m), refeicao: refeicaoDaVez(dia), dia, escolherRefeicao: true });

// ---------- Cadastro ----------
// O que ainda não foi salvo fica em estado.rascunhoMarmita, como nos treinos: fechar a folha ou o app não apaga.
function abrirMarmita(m) {
  const id = m ? m.id : ''; const r = estado.rascunhoMarmita;
  if (r && r.id !== id) { if (!confirm('A marmita "' + (r.nome || 'sem nome') + '" está aberta e ainda não foi salva. Descartar e abrir esta?')) return; descartarRascunho('rascunhoMarmita'); }
  formularioMarmita(estado.rascunhoMarmita || { id, nome: m ? m.nome : '', rende: '', tem: '', avisar_em: m ? String(m.avisar_em) : String(AVISAR_MARMITAS), itens: m ? itensDaMarmita(id).map((x) => Object.assign({}, x, { gramas: String(x.gramas).replace('.', ',') })) : [] });
}
function formularioMarmita(d) {
  const m = d.id && estado.marmitas.find((x) => x.id === d.id); const mudou = () => guardarRascunho(d, 'rascunhoMarmita');
  abrirFolha(m ? 'Editar marmita' : 'Nova marmita', (c) => {
    const f = el('form', 'formulario'); f.noValidate = true; const ligar = (i, k) => { i.addEventListener('input', () => { d[k] = i.value; mudou(); somar(); }); return i; };
    const nome = ligar(campo(f, 'Marmita', 'input', { maxlength: 60, autocomplete: 'off', placeholder: 'ex.: Frango com batata-doce' }, d.nome), 'nome');
    f.appendChild(el('span', 'rot-campo', 'Alimentos')); const ul = el('ul', 'mm-itens'); f.appendChild(ul);
    d.itens.forEach((x, i) => {
      const li = el('li'); const t = el('div', 'item-txt'); t.appendChild(el('span', 'ml', x.alimento)); li.appendChild(t);
      const g = el('input'); g.inputMode = 'decimal'; g.autocomplete = 'off'; g.placeholder = '0'; g.value = x.gramas; g.setAttribute('aria-label', 'Gramas de ' + x.alimento); g.oninput = () => { x.gramas = g.value; mudou(); somar(); }; li.appendChild(g); li.appendChild(el('span', 'muted', 'g'));
      const b = el('button', '', '✕'); b.type = 'button'; b.setAttribute('aria-label', 'Tirar ' + x.alimento); b.onclick = () => { d.itens.splice(i, 1); mudou(); formularioMarmita(d); }; li.appendChild(b); ul.appendChild(li);
    });
    const mais = el('button', 'cinza largo', '+ Alimento'); mais.type = 'button'; mais.onclick = () => escolherParaMarmita(d); f.appendChild(mais);
    const rende = ligar(campo(f, 'Pesou tudo junto? Diga quantas marmitas deu', 'input', { inputmode: 'numeric', autocomplete: 'off', placeholder: 'deixe vazio se os gramas são de uma só' }, d.rende), 'rende');
    const pv = el('div', 'nt-nums'); pv.setAttribute('role', 'status'); const rot = el('p', 'muted pequeno dica-campo'); f.append(rot, pv);
    const quantas = () => { const n = Math.round(lerQtd(rende.value)); return rende.value.trim() === '' ? 1 : n >= 1 && n <= 100 ? n : 0; };
    const somar = () => {
      const n = quantas() || 1; const t = somaNutri(d.itens.map((x) => nutriDoItem(Object.assign({}, x, { gramas: lerQtd(x.gramas) / n }))));
      rot.textContent = 'Cada marmita, com ' + gr(d.itens.reduce((s, x) => s + lerQtd(x.gramas), 0) / n) + ':'; numerosNutri(pv, t, ['kcal', 'proteina_g', 'carbo_g', 'gordura_g', 'fibra_g', 'acucar_g']);
    };
    let tem = null; const duas = el('div', 'duas');
    if (!m) tem = ligar(campo(duas, 'Quantas você tem', 'input', { inputmode: 'decimal', autocomplete: 'off', placeholder: 'opcional' }, d.tem), 'tem');
    const aviso = ligar(campo(duas, 'Avisar quando restarem', 'input', { type: 'number', inputmode: 'numeric', min: 0, max: 50 }, d.avisar_em), 'avisar_em'); f.appendChild(duas);
    if (tem) rende.addEventListener('input', () => { if (!tem.dataset.meu) { tem.value = d.tem = quantas() > 1 ? String(quantas()) : ''; } }); if (tem) tem.addEventListener('input', () => { tem.dataset.meu = '1'; });
    somar();
    if (estado.rascunhoMarmita) { const b = el('button', 'link perigo centro-bloco', m ? 'Descartar alterações' : 'Descartar esta marmita'); b.type = 'button'; b.onclick = () => { if (!confirm('Descartar o que você mudou?')) return; descartarRascunho('rascunhoMarmita'); fecharFolha(); desenhar(); }; f.appendChild(b); }
    botoesForm(f, !!m, () => {
      if (!confirm('Apagar a marmita ' + m.nome + ' e o estoque dela? As refeições já registradas continuam.')) return;
      emLoteDe(() => { itensDaMarmita(m.id).forEach((x) => remover('MarmitasItens', x.id)); entradasDaMarmita(m).forEach((x) => remover('EstoqueMarmitas', x.id)); remover('Marmitas', m.id); });
      descartarRascunho('rascunhoMarmita'); fecharFolha(); salvou('Marmita apagada');
    });
    f.onsubmit = (ev) => {
      ev.preventDefault(); const n = nome.value.trim().replace(/\s+/g, ' '), q = quantas(), agora = new Date().toISOString(); const limite = aviso.value.trim() === '' ? AVISAR_MARMITAS : Math.round(Number(aviso.value));
      if (!n) { avisar('Dê um nome à marmita'); nome.focus(); return; }
      if (estado.marmitas.some((x) => x.id !== d.id && semAcento(x.nome) === semAcento(n))) { avisar('Já existe uma marmita com esse nome'); nome.focus(); return; }
      if (!d.itens.length) { avisar('Ponha pelo menos um alimento'); return; }
      if (!q) { avisar('Diga quantas marmitas deu, de 1 a 100'); rende.focus(); return; }
      const ruim = d.itens.findIndex((x) => !(lerQtd(x.gramas) > 0 && lerQtd(x.gramas) <= 50000)); if (ruim >= 0) { avisar('Coloque os gramas de ' + d.itens[ruim].alimento); ul.querySelectorAll('input')[ruim].focus(); return; }
      const estoque = tem ? lerQtd(tem.value) : 0; if (tem && tem.value.trim() && !(estoque > 0 && estoque <= 500)) { avisar('Diga quantas marmitas você tem, até 500'); tem.focus(); return; }
      if (!(limite >= 0 && limite <= 50)) { avisar('Coloque o aviso entre 0 e 50'); aviso.focus(); return; }
      const nova = { id: d.id || novoId(), nome: n, avisar_em: limite, registrado_em: agora };
      const itens = d.itens.map((x, i) => { const y = { id: novoId(), marmita_id: nova.id, ordem: i + 1, alimento_id: x.alimento_id, alimento: x.alimento, gramas: Math.max(0.1, umaCasa(lerQtd(x.gramas) / q)), registrado_em: agora }; const t = nutriDoItem(Object.assign({}, x, { gramas: y.gramas })); NUTRIENTES.forEach(([k]) => { y[k] = arred(t[k]); }); return y; });
      emLoteDe(() => {
        if (m) { itensDaMarmita(m.id).forEach((x) => remover('MarmitasItens', x.id)); substituirVarios('Marmitas', [nova]); } else registrar('Marmitas', nova);
        itens.forEach((x) => registrar('MarmitasItens', x)); if (estoque) registrar('EstoqueMarmitas', entradaDeMarmita(nova.id, 'definir', estoque));
      });
      descartarRascunho('rascunhoMarmita'); fecharFolha(); salvou(m ? 'Marmita salva' : 'Marmita criada');
    };
    c.appendChild(f);
  }, aoSairDoRascunho);
}
function escolherParaMarmita(d) {
  abrirFolha('Alimento da marmita', (c) => {
    const v = el('button', 'link', '‹ Voltar à marmita'); v.type = 'button'; v.onclick = () => formularioMarmita(d); c.appendChild(v);
    const por = (a) => { d.itens.push({ alimento_id: a.id, alimento: a.nome, gramas: '' }); guardarRascunho(d, 'rascunhoMarmita'); formularioMarmita(d); const l = document.querySelectorAll('.mm-itens input'); l[l.length - 1].focus(); };
    listaDeAlimentos(c, por);
  }, aoSairDoRascunho);
}

// ---------- Tela ----------
function desenharMarmitas() {
  const l = marmitasEmOrdem().map((m) => ({ m, n: estoqueDaMarmita(m) })); const total = arred(l.reduce((t, x) => t + (x.n || 0), 0));
  const cheio = l.reduce((t, { m }) => { const e = entradasDaMarmita(m); return t + (e.length ? saldoDeEstoque(e, estado.refeicoes.filter((x) => x.alimento_id === m.id && x.registrado_em < e[e.length - 1].registrado_em).map((x) => ({ em: x.registrado_em, dia: x.dia, q: Number(x.marmitas) || 0 }))) : 0); }, 0); // quantas havia depois da última reposição
  const topo = $('mm-anel'); topo.innerHTML = ''; if (l.some((x) => x.n !== null)) topo.appendChild(anel([{ valor: total }], cheio || 1, 'grande', [textoNumero(total), total === 1 ? 'pronta' : 'prontas']));
  $('mm-vazio').classList.toggle('escondido', !!l.length); desenharAvisos($('mm-avisos'), avisosDeMarmita());
  const box = $('mm-lista'); box.innerHTML = '';
  const r = estado.rascunhoMarmita; if (r) desenharAvisos(box, [{ texto: 'Marmita "' + (r.nome || 'sem nome') + '" ainda não foi salva', acao: ['Continuar', () => formularioMarmita(r)] }]);
  const lista = el('ul'); box.appendChild(lista);
  l.forEach(({ m, n }) => {
    const a = comoAlimento(m); const li = el('li', 'item-clica mm-linha' + (marmitaBaixa(m) ? ' estoque-baixo' : '')); li.onclick = () => abrirMarmita(m);
    const t = el('div', 'item-txt'); t.appendChild(el('span', 'ml', m.nome)); t.appendChild(el('small', '', textoEstoque(n).replace(/^./, (x) => x.toUpperCase()) + ' · ' + kcal(a.kcal) + ' · ' + gr(a.proteina_g) + ' de proteína')); li.appendChild(t);
    const b = (txt, rotulo, acao, cls) => { const x = el('button', cls, txt); x.type = 'button'; x.setAttribute('aria-label', rotulo); x.onclick = (ev) => { ev.stopPropagation(); acao(); }; li.appendChild(x); };
    b('Estoque', 'Estoque de ' + m.nome, () => abrirEstoqueMarmita(m), 'editar'); b('Comer', 'Registrar que comi ' + m.nome, () => comerMarmita(m, hoje()), 'cinza mm-comer'); lista.appendChild(li);
  });
}
