/* Metas: contas e regras, sem tela (as telas estão em nucleo/metas-tela.js).
 *
 * Meta não é tarefa: tarefa é o que a pessoa cria na tela Tarefas; meta é um resultado, conferido pelos registros.
 * A parte de cada dia não é gravada: metaNoDia(meta, dia) calcula na hora.
 *   Diária:  todo dia escolhido tem o alvo inteiro. Cumpre quem chega ao alvo no dia.
 *   Semanal: o que falta para o alvo é dividido pelos dias escolhidos que ainda restam, de segunda a domingo.
 *            Fez menos (ou nada) num dia? O resto vai para os seguintes. Só cumpre quem chega ao alvo na semana.
 *   Mensal:  a mesma conta da semanal, do dia 1 ao último dia do mês.
 *   No máximo (sentido = max): não passar do alvo. Só é decidida quando o período fecha, e só se houve registro nele.
 * O app não pede registro nenhum aqui: o progresso vem dos registros dos módulos. Cada módulo diz, em MODULOS,
 * quais metas são possíveis com o que ele já registra:
 *   metas: [{
 *     fonte: 'ginga.treino',         nome fixo, gravado na meta (não mudar depois)
 *     titulo: 'Treino',
 *     tipo: 'tempo',                 tempo (em minutos) | quantidade | feito (sim ou não)
 *     unidade: '',                   só para quantidade: 'g', 'grifos'
 *     periodos: ['semana', 'dia'],   dia | semana | mes; o primeiro é o sugerido
 *     registros: () => [{ dia, valor, registrado_em, grupo, outros }],   o dia soma todos; em "feito", valor 1. grupo e outros: só para filtro e medidas
 *     medidas: [{ id: '', nome: 'Tempo' }, { id: 'vezes', nome: 'Treinos', unidade: 'treinos' }, { id: 'dias' }, { id: 'kcal', nome, tipo, unidade, periodos, faixa }],
 *                                    o que dá para contar (opcional). '' = valor; vezes = 1 por registro; dias = 1 por dia; as outras vêm de outros[id]
 *     filtro: { nome: 'Tipo de treino', opcoes: () => [[valor, nome]] },   conta só os registros com esse grupo (opcional)
 *     sentidos: ['min', 'max'],      chegar ao alvo ou não passar dele; sem o campo, só min
 *     unica: true,                   só existe uma: em Nova meta, abre a que já está valendo (a que nasce sozinha, como a água)
 *     origem: (m) => 'Pelo seu peso',   de onde saiu o alvo, no cartão da aba Metas (opcional)
 *     tela: 'sono',                  tela que o cartão abre (sem ela, a primeira do módulo)
 *     abrir: (dia) => {},            abre o registro do módulo naquele dia
 *     faixa: [500, 10000],           menor e maior alvo aceitos (opcional)
 *     sugerir: (form, nova, definir) => salvar   campos a mais no cadastro que sugerem o alvo (opcional);
 *                                    definir(valor) preenche o alvo; salvar(alvo) roda ao gravar a meta
 *     adicional: (dia, m) => 0,      quanto o alvo sobe naquele dia, como a água nos dias de treino (só na diária, opcional; não muda o XP)
 *     alvoNoDia: (m, dia) => n,      o alvo de cada dia, calculado, no lugar do gravado, como o do déficit de calorias; 0 = falta dado, e a meta não conta (só na diária, opcional)
 *     descrever: (m) => 'Déficit de 300 kcal por dia',   no lugar do texto comum (opcional)
 *     definitivo: true,              um registro fecha o dia: abaixo do alvo, já não dá para completar, como o sono (opcional)
 *     marcar: (dia) => {},           a linha do dia se marca com um toque, sem abrir o registro (opcional)
 *     detalhe: () => '5 g',          texto pequeno na linha do dia (opcional)
 *     criar, editar: (m) => {},      o módulo usa o cadastro dele no lugar do comum (opcional)
 *     oculta: true,                  não aparece em Nova meta (opcional)
 *   }]
 * Mudar o alvo ou os dias não mexe no passado: a meta antiga termina (fim) e outra continua dela (seguinte).
 *
 * Os arquivos dividem as mesmas variáveis e são carregados em ordem pelo index.html.
 */
'use strict';

const segundaDe = (dia) => somaDias(dia, -((dataDe(dia).getDay() + 6) % 7));
const fimDoMes = (dia) => { const d = dataDe(dia); return iso(new Date(d.getFullYear(), d.getMonth() + 1, 0)); };
/* Períodos de uma meta. de/ate = primeiro e último dia do período em que um dia está.
 * Semana e mês são "longos": o alvo é do período inteiro e vira uma parte por dia. Os textos são os das telas. */
const PERIODOS = {
  dia: { de: (d) => d, ate: (d) => d, botao: 'Dia', por: 'por dia' },
  semana: { longo: true, de: segundaDe, ate: (d) => somaDias(segundaDe(d), 6), botao: 'Semana', por: 'por semana', nome: 'semana', neste: 'nesta semana', deste: 'desta semana', cumprido: 'semana cumprida', perdido: 'semana não cumprida', ultimo: 'até domingo' },
  mes: { longo: true, de: (d) => d.slice(0, 8) + '01', ate: fimDoMes, botao: 'Mês', por: 'por mês', nome: 'mês', neste: 'neste mês', deste: 'deste mês', cumprido: 'mês cumprido', perdido: 'mês não cumprido', ultimo: 'até o fim do mês' },
};
const periodoDe = (m) => PERIODOS[m.periodo] || PERIODOS.dia;
const arred = (n) => Math.round(n * 100) / 100;
const metaAtiva = (m, dia) => m.inicio <= dia && (!m.fim || dia <= m.fim);
const diaEscolhido = (m, dia) => !m.dias_semana || String(m.dias_semana).split(',').includes(String(dataDe(dia).getDay()));

// todas as metas possíveis hoje: { fonte: { ...o que o módulo declarou, modulo } }
function fontesDeMeta() {
  const f = {}; MODULOS.forEach((mod) => (mod.metas || []).forEach((x) => { f[x.fonte] = Object.assign({ modulo: mod }, x); })); return f;
}
// De qual módulo é a meta. Vale quem declara a fonte hoje, não o que foi gravado: assim um assunto muda de módulo
// (os suplementos foram do G/inga para o G)omo) sem reescrever a planilha, e os backups antigos continuam servindo.
const moduloDaMeta = (m) => { const f = fontesDeMeta()[m.fonte]; return f ? f.modulo.id : m.modulo; };
// ---------- O que a meta conta ----------
const MEDIDAS_PRONTAS = { vezes: { nome: 'Vezes', tipo: 'quantidade', unidade: 'vezes' }, dias: { nome: 'Dias', tipo: 'quantidade', unidade: 'dias', periodos: ['semana', 'mes'] } };
// as medidas de uma fonte, já completas: a primeira (id vazio) é a da própria fonte
const medidasDe = (f) => (f.medidas || [{ id: '' }]).map((x) => Object.assign({ tipo: x.id ? 'quantidade' : f.tipo, unidade: x.id ? '' : f.unidade || '', periodos: f.periodos, nome: f.titulo }, x.id ? {} : { faixa: f.faixa }, MEDIDAS_PRONTAS[x.id], x));
const gruposDe = (m) => String(m.filtro || '').split('|').filter(Boolean);
const ehLimite = (m) => m.sentido === 'max';
// duas metas que contam a mesma coisa, no mesmo período
const mesmaMeta = (a, b) => a.fonte === b.fonte && a.periodo === b.periodo && ['medida', 'filtro', 'sentido'].every((c) => (a[c] || '') === (b[c] || ''));
// registros de cada meta por dia; refaz só quando os dados mudam
let indiceMetas = { versao: -1, mapa: {} };
function registrosDaMeta(m) {
  if (indiceMetas.versao !== versaoEstado) indiceMetas = { versao: versaoEstado, mapa: {} };
  const chave = [m.fonte, m.medida || '', m.filtro || ''].join('#');
  if (!indiceMetas.mapa[chave]) {
    const mapa = {}; const f = fontesDeMeta()[m.fonte], grupos = gruposDe(m);
    let l = f ? f.registros() : []; if (grupos.length) l = l.filter((r) => grupos.includes(String(r.grupo)));
    if (m.medida === 'vezes') l = l.map((r) => Object.assign({}, r, { valor: 1 }));
    else if (m.medida === 'dias') { const visto = {}; l = l.slice().sort((a, b) => (String(a.registrado_em) < String(b.registrado_em) ? -1 : 1)).filter((r) => !visto[r.dia] && (visto[r.dia] = 1)).map((r) => Object.assign({}, r, { valor: 1 })); }
    else if (m.medida) l = l.map((r) => Object.assign({}, r, { valor: Number((r.outros || {})[m.medida]) || 0 })).filter((r) => r.valor);
    l.forEach((r) => { (mapa[r.dia] || (mapa[r.dia] = [])).push(r); });
    indiceMetas.mapa[chave] = mapa;
  }
  return indiceMetas.mapa[chave];
}
// meta de um módulo que não está no app: fica guardada, sem aparecer no dia
const temFonte = (m) => !!fontesDeMeta()[m.fonte];
const somaRegistros = (m, dia) => (metaAtiva(m, dia) ? arred((registrosDaMeta(m)[dia] || []).reduce((s, r) => s + (Number(r.valor) || 0), 0)) : 0);
function somaEntre(m, de, ate) { let s = 0; for (let d = de; d <= ate; d = somaDias(d, 1)) s += somaRegistros(m, d); return arred(s); }

// tempo: minutos inteiros. Quantidade: inteira se o alvo for inteiro (não existe meio grifo)
const dividir = (m, total, dias) => (total <= 0 || !dias ? 0 : m.tipo === 'tempo' ? Math.max(1, Math.round(total / dias))
  : Number.isInteger(Number(m.alvo)) ? Math.ceil(arred(total / dias)) : Math.max(0.1, Math.round(10 * total / dias) / 10));
const diasEscolhidosEntre = (m, de, ate) => { let n = 0; for (let d = de; d <= ate; d = somaDias(d, 1)) if (diaEscolhido(m, d)) n++; return n; };
// parte do período que a meta pegou: criada na quinta, a primeira semana é proporcional aos dias que restavam (no mês, igual)
function parteDoPeriodo(m, de) {
  if (m.inicio <= de) return 1;
  const ate = periodoDe(m).ate(de); const n = diasEscolhidosEntre(m, m.inicio, ate);
  return n ? n / diasEscolhidosEntre(m, de, ate) : 1; // só sobrou dia não escolhido: vale o alvo cheio
}
const alvoDoPeriodo = (m, de) => { const p = parteDoPeriodo(m, de); return p === 1 ? Number(m.alvo) : dividir(m, Number(m.alvo) * p, 1); };

// alvo de uma meta diária num dia, com o que o módulo soma nele. O XP (fatos, abaixo) usa o alvo sem isso: registrar um treino não tira o da água
const alvoDoDia = (m, dia) => { const f = fontesDeMeta()[m.fonte]; return f && f.alvoNoDia ? f.alvoNoDia(m, dia) : Number(m.alvo) + (f && f.adicional ? f.adicional(dia, m) : 0); };
const alvoDoXp = (m, dia) => { const f = fontesDeMeta()[m.fonte]; return f && f.alvoNoDia ? f.alvoNoDia(m, dia) : Number(m.alvo); };

/* "No máximo" num dia. Os mesmos campos de metaNoDia, com limite: true e aberta: ainda não dá para dizer se foi cumprida.
 * Passou do limite: falhou na hora. Não passou: só é cumprida quando o período fecha, e só se houve registro (dia sem registro não prova nada). */
function limiteNoDia(m, dia) {
  const per = periodoDe(m), h = hoje(), de = per.de(dia), ate = per.ate(dia); if (!per.longo && !diaEscolhido(m, dia)) return null;
  const alvo = per.longo ? alvoDoPeriodo(m, de) : alvoDoDia(m, dia), feito = somaRegistros(m, dia), soma = per.longo ? somaEntre(m, de, ate) : feito;
  const passou = soma > alvo, cumprido = !passou && ate < h && diaComRegistro(m, de, ate);
  const decide = !per.longo || dia === (ate < h ? ate : h); // a semana e o mês contam uma vez só
  const e = { alvo, feito, pronta: decide && cumprido, falhou: decide && passou, aberta: !decide || !(passou || cumprido), limite: true };
  return per.longo ? Object.assign(e, { periodo: { alvo, feito: soma, de, cumprido, passou } }) : e;
}
function diaComRegistro(m, de, ate) { const r = registrosDaMeta(m); for (let d = de; d <= ate; d = somaDias(d, 1)) if (metaAtiva(m, d) && r[d]) return true; return false; }

/* A meta num dia, ou null se ela não cai nele.
 * { alvo, feito, pronta, falhou } do dia; na semanal e na mensal também { periodo: { alvo, feito, cumprido, de } }
 *   pronta = a parte do dia está feita. falhou = passou e não dá mais para compensar em outro dia. */
function metaNoDia(m, dia) {
  if (!metaAtiva(m, dia) || !temFonte(m)) return null;
  const fo = fontesDeMeta()[m.fonte]; if (fo.alvoNoDia && !fo.alvoNoDia(m, dia)) return null; // falta dado para calcular o alvo
  if (ehLimite(m)) return limiteNoDia(m, dia);
  const h = hoje(); const feito = somaRegistros(m, dia); const per = periodoDe(m);
  if (!diaEscolhido(m, dia) && (!feito || !per.longo)) return null; // na semana e no mês, o que foi feito em outro dia também conta
  if (!per.longo) {
    const alvo = alvoDoDia(m, dia); const pronta = feito >= alvo;
    return { alvo, feito, pronta, falhou: !pronta && (dia < h || (feito > 0 && !!fontesDeMeta()[m.fonte].definitivo)) };
  }
  const de = per.de(dia), ate = per.ate(dia); const total = alvoDoPeriodo(m, de);
  const periodo = { alvo: total, feito: somaEntre(m, de, ate), de };
  periodo.cumprido = periodo.feito >= total;
  let falta, dias;
  if (dia > h && de <= h) {
    // previsão para um dia adiante neste período: conta com a parte de hoje feita
    const a = metaNoDia(m, h);
    falta = total - Math.max(periodo.feito, a ? arred(periodo.feito - a.feito + Math.max(a.feito, a.alvo)) : 0);
    dias = diasEscolhidosEntre(m, somaDias(h, 1), ate);
  } else { falta = total - (dia > de ? somaEntre(m, de, somaDias(dia, -1)) : 0); dias = diasEscolhidosEntre(m, dia, ate); }
  const alvo = diaEscolhido(m, dia) ? dividir(m, arred(falta), dias) : 0;
  const ultimo = dias <= 1 && diaEscolhido(m, dia);
  const pronta = periodo.cumprido || (feito >= alvo && !ultimo);
  return { alvo, feito, pronta, periodo, ultimo, falhou: dia < h && ultimo && !periodo.cumprido };
}

const metasAtuais = () => estado.metas.filter((m) => !m.fim).sort((a, b) => ordenarTitulo(a, b));
// as metas num dia (de um módulo só, se vier o id dele): o que falta primeiro
const metasDoDia = (dia, modulo) => estado.metas.filter((m) => !modulo || moduloDaMeta(m) === modulo).map((m) => ({ m, e: metaNoDia(m, dia) })).filter((x) => x.e)
  .sort((a, b) => (a.e.pronta - b.e.pronta) || ordenarTitulo(a.m, b.m));
/* O que conta no anel e nas barras do Início. Na semanal e na mensal, um dia passado que ficou abaixo não é falha,
 * porque o resto foi para os outros dias; só o último dia do período mostra que ela não fechou. A de "no máximo" só conta depois de decidida. */
const metasQueContam = (dia, modulo) => metasDoDia(dia, modulo).filter(({ m, e }) => (e.limite ? !e.aberta : !periodoDe(m).longo ? true
  : e.periodo.cumprido ? e.feito > 0 : dia >= hoje() || e.pronta || e.falhou));

// quanto do dia de um módulo já foi, contando o que está pela metade: a média das metas (para o campo parte de MODULOS)
function parteDasMetas(dia, modulo) {
  const l = metasQueContam(dia, modulo); return l.length ? l.reduce((t, { e }) => t + (e.pronta ? 1 : e.limite ? 0 : Math.min(1, e.feito / e.alvo)), 0) / l.length : null;
}

// grava a meta; se o alvo ou os dias mudaram e já há período anterior, começa uma nova versão neste período
function salvarMeta(nova, antiga) {
  if (!antiga) { registrar('Metas', nova); return; }
  const mudou = Number(nova.alvo) !== Number(antiga.alvo) || String(nova.dias_semana) !== String(antiga.dias_semana) || nova.fonte !== antiga.fonte || (nova.sentido || '') !== (antiga.sentido || '');
  const corte = periodoDe(antiga).de(hoje());
  if (!mudou || antiga.inicio >= corte) { substituirVarios('Metas', [nova]); return; }
  const id = novoId();
  emLoteDe(() => {
    substituirVarios('Metas', [Object.assign({}, antiga, { fim: somaDias(corte, -1), seguinte: id, registrado_em: nova.registrado_em })]);
    registrar('Metas', Object.assign({}, nova, { id, inicio: corte }));
  });
}
function encerrarMeta(m) {
  const e = metaNoDia(m, hoje()); const fechou = e && (e.periodo ? e.periodo.cumprido : e.pronta);
  substituirVarios('Metas', [Object.assign({}, m, { fim: fechou ? hoje() : somaDias(hoje(), -1), registrado_em: new Date().toISOString() })]);
}

// ---------- Metas no XP: conta o período que chegou ao alvo ----------
evolucao.modulo('metas', {
  fatos() {
    const lista = []; const diaLocal = (t) => iso(new Date(t));
    estado.metas.filter(temFonte).forEach((m) => {
      const porDia = registrosDaMeta(m); const periodos = {}; const per = periodoDe(m);
      Object.keys(porDia).forEach((d) => {
        if (!metaAtiva(m, d) || (!per.longo && !diaEscolhido(m, d))) return;
        const p = per.de(d); (periodos[p] || (periodos[p] = [])).push(...porDia[d]);
      });
      Object.keys(periodos).forEach((p) => {
        const alvo = per.longo ? alvoDoPeriodo(m, p) : alvoDoXp(m, p); if (!alvo) return;
        if (ehLimite(m)) { // vale no último dia do período, depois que ele fecha
          const ate = per.ate(p); if (ate >= hoje() || (m.fim && m.fim < ate) || arred(periodos[p].reduce((s, r) => s + Number(r.valor), 0)) > alvo) return;
          lista.push({ tipo: per.longo ? 'meta.' + m.periodo : 'meta.dia', ref: m.id + '@' + p, dia: ate, marcado: dataDe(somaDias(ate, 1)).toISOString(), motivo: m.titulo, atrasada: false, fator: per.longo ? parteDoPeriodo(m, p) : 1 });
          return;
        }
        let soma = 0; // o registro que completou o alvo diz quando a meta foi cumprida
        const fechou = periodos[p].sort((a, b) => (String(a.registrado_em) < String(b.registrado_em) ? -1 : 1)).find((r) => { soma = arred(soma + Number(r.valor)); return soma >= alvo; });
        if (!fechou) return;
        lista.push({
          tipo: per.longo ? 'meta.' + m.periodo : 'meta.dia', ref: m.id + '@' + p, dia: fechou.dia, marcado: fechou.registrado_em, motivo: m.titulo,
          atrasada: diaLocal(fechou.registrado_em) > somaDias(per.ate(p), 1),
          fator: per.longo ? parteDoPeriodo(m, p) : 1,
        });
      });
    });
    return lista;
  },
  // módulo fora do app: o que já valeu continua valendo
  existe: (tipo, ref) => estado.metas.some((m) => m.id === ref.split('@')[0] && temFonte(m)),
});
