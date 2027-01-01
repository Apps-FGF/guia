/* Metas: contas e regras, sem tela (as telas estão em nucleo/metas-tela.js).
 *
 * A meta não grava tarefas: a tarefa de cada dia é calculada na hora por metaNoDia(meta, dia).
 *   Diária:  todo dia escolhido tem o alvo inteiro. Cumpre quem chega ao alvo no dia.
 *   Semanal: o que falta para o alvo é dividido pelos dias escolhidos que ainda restam, de segunda a domingo.
 *            Fez menos (ou nada) num dia? O resto vai para os seguintes. Só cumpre quem chega ao alvo na semana.
 * O app não pede registro nenhum aqui: o progresso vem dos registros dos módulos. Cada módulo diz, em MODULOS,
 * quais metas são possíveis com o que ele já registra:
 *   metas: [{
 *     fonte: 'ginga.treino',         nome fixo, gravado na meta (não mudar depois)
 *     titulo: 'Treino',
 *     tipo: 'tempo',                 tempo (em minutos) | quantidade | feito (sim ou não)
 *     unidade: '',                   só para quantidade: 'g', 'grifos'
 *     periodos: ['semana', 'dia'],   o primeiro é o sugerido
 *     registros: () => [{ dia, valor, registrado_em }],   o dia soma todos; em "feito", valor 1
 *     abrir: (dia) => {},            abre o registro do módulo naquele dia
 *     faixa: [500, 10000],           menor e maior alvo aceitos (opcional)
 *     sugerir: (form, nova, definir) => salvar   campos a mais no cadastro que sugerem o alvo (opcional);
 *                                    definir(valor) preenche o alvo; salvar(alvo) roda ao gravar a meta
 *     definitivo: true,              um registro fecha o dia: abaixo do alvo, já não dá para completar, como o sono (opcional)
 *     marcar: (dia) => {},           a tarefa se marca com um toque, sem abrir o registro (opcional)
 *     detalhe: () => '5 g',          texto pequeno na linha da tarefa (opcional)
 *     criar, editar: () => {},       o módulo usa o cadastro dele no lugar do comum (opcional)
 *     oculta: true,                  não aparece em Nova meta (opcional)
 *   }]
 * Mudar o alvo ou os dias não mexe no passado: a meta antiga termina (fim) e outra continua dela (seguinte).
 *
 * Os arquivos dividem as mesmas variáveis e são carregados em ordem pelo index.html.
 */
'use strict';

const segundaDe = (dia) => somaDias(dia, -((dataDe(dia).getDay() + 6) % 7));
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
// registros de cada fonte por dia; refaz só quando os dados mudam
let indiceMetas = { versao: -1, mapa: {} };
function registrosDaFonte(fonte) {
  if (indiceMetas.versao !== versaoEstado) indiceMetas = { versao: versaoEstado, mapa: {} };
  if (!indiceMetas.mapa[fonte]) {
    const mapa = {}; const f = fontesDeMeta()[fonte];
    (f ? f.registros() : []).forEach((r) => { (mapa[r.dia] || (mapa[r.dia] = [])).push(r); });
    indiceMetas.mapa[fonte] = mapa;
  }
  return indiceMetas.mapa[fonte];
}
// meta de um módulo que não está no app: fica guardada, sem gerar tarefa
const temFonte = (m) => !!fontesDeMeta()[m.fonte];
const somaRegistros = (m, dia) => (metaAtiva(m, dia) ? arred((registrosDaFonte(m.fonte)[dia] || []).reduce((s, r) => s + (Number(r.valor) || 0), 0)) : 0);
function somaEntre(m, de, ate) { let s = 0; for (let d = de; d <= ate; d = somaDias(d, 1)) s += somaRegistros(m, d); return arred(s); }

// tempo: minutos inteiros. Quantidade: inteira se o alvo for inteiro (não existe meio grifo)
const dividir = (m, total, dias) => (total <= 0 || !dias ? 0 : m.tipo === 'tempo' ? Math.max(1, Math.round(total / dias))
  : Number.isInteger(Number(m.alvo)) ? Math.ceil(arred(total / dias)) : Math.max(0.1, Math.round(10 * total / dias) / 10));
const diasEscolhidosEntre = (m, de, ate) => { let n = 0; for (let d = de; d <= ate; d = somaDias(d, 1)) if (diaEscolhido(m, d)) n++; return n; };
// parte da semana que a meta pegou: criada na quinta, a primeira semana é proporcional aos dias que restavam
function parteDaSemana(m, seg) {
  if (m.inicio <= seg) return 1;
  const dom = somaDias(seg, 6); const n = diasEscolhidosEntre(m, m.inicio, dom);
  return n ? n / diasEscolhidosEntre(m, seg, dom) : 1; // só sobrou dia não escolhido: vale o alvo cheio
}
const alvoDaSemana = (m, seg) => { const p = parteDaSemana(m, seg); return p === 1 ? Number(m.alvo) : dividir(m, Number(m.alvo) * p, 1); };

/* A meta num dia, ou null se ela não cai nele.
 * { alvo, feito, pronta, falhou } do dia; na semanal também { semana: { alvo, feito, cumprida, seg } }
 *   pronta = a parte do dia está feita. falhou = passou e não dá mais para compensar em outro dia. */
function metaNoDia(m, dia) {
  if (!metaAtiva(m, dia) || !temFonte(m)) return null;
  const h = hoje(); const feito = somaRegistros(m, dia);
  if (!diaEscolhido(m, dia) && (!feito || m.periodo !== 'semana')) return null; // na semanal, o que foi feito em outro dia também conta
  if (m.periodo !== 'semana') {
    const alvo = Number(m.alvo); const pronta = feito >= alvo;
    return { alvo, feito, pronta, falhou: !pronta && (dia < h || (feito > 0 && !!fontesDeMeta()[m.fonte].definitivo)) };
  }
  const seg = segundaDe(dia); const dom = somaDias(seg, 6); const total = alvoDaSemana(m, seg);
  const semana = { alvo: total, feito: somaEntre(m, seg, dom), seg };
  semana.cumprida = semana.feito >= total;
  let falta, dias;
  if (dia > h && seg <= h) {
    // previsão para um dia adiante nesta semana: conta com a parte de hoje feita
    const de = somaDias(h, 1); const a = metaNoDia(m, h);
    falta = total - Math.max(semana.feito, a ? arred(semana.feito - a.feito + Math.max(a.feito, a.alvo)) : 0);
    dias = diasEscolhidosEntre(m, de, dom);
  } else { falta = total - (dia > seg ? somaEntre(m, seg, somaDias(dia, -1)) : 0); dias = diasEscolhidosEntre(m, dia, dom); }
  const alvo = diaEscolhido(m, dia) ? dividir(m, arred(falta), dias) : 0;
  const ultimo = dias <= 1 && diaEscolhido(m, dia);
  const pronta = semana.cumprida || (feito >= alvo && !ultimo);
  return { alvo, feito, pronta, semana, ultimo, falhou: dia < h && ultimo && !semana.cumprida };
}

const metasAtuais = () => estado.metas.filter((m) => !m.fim).sort((a, b) => ordenarTitulo(a, b));
// tarefas das metas num dia (de um módulo só, se vier o id dele): o que falta primeiro
const metasDoDia = (dia, modulo) => estado.metas.filter((m) => !modulo || moduloDaMeta(m) === modulo).map((m) => ({ m, e: metaNoDia(m, dia) })).filter((x) => x.e)
  .sort((a, b) => (a.e.pronta - b.e.pronta) || ordenarTitulo(a.m, b.m));
/* O que conta no anel e nas barras do Início. Na semanal, um dia passado que ficou abaixo não é falha,
 * porque o resto foi para os outros dias; só o último dia da semana mostra que ela não fechou. */
const metasQueContam = (dia, modulo) => metasDoDia(dia, modulo).filter(({ m, e }) => (m.periodo !== 'semana' ? true
  : e.semana.cumprida ? e.feito > 0 : dia >= hoje() || e.pronta || e.falhou));

// grava a meta; se o alvo ou os dias mudaram e já há período anterior, começa uma nova versão neste período
function salvarMeta(nova, antiga) {
  if (!antiga) { registrar('Metas', nova); return; }
  const mudou = Number(nova.alvo) !== Number(antiga.alvo) || String(nova.dias_semana) !== String(antiga.dias_semana);
  const corte = antiga.periodo === 'semana' ? segundaDe(hoje()) : hoje();
  if (!mudou || antiga.inicio >= corte) { substituirVarios('Metas', [nova]); return; }
  const id = novoId();
  emLoteDe(() => {
    substituirVarios('Metas', [Object.assign({}, antiga, { fim: somaDias(corte, -1), seguinte: id, registrado_em: nova.registrado_em })]);
    registrar('Metas', Object.assign({}, nova, { id, inicio: corte }));
  });
}
function encerrarMeta(m) {
  const e = metaNoDia(m, hoje()); const fechou = e && (m.periodo === 'semana' ? e.semana.cumprida : e.pronta);
  substituirVarios('Metas', [Object.assign({}, m, { fim: fechou ? hoje() : somaDias(hoje(), -1), registrado_em: new Date().toISOString() })]);
}

// ---------- Metas no XP: conta o período que chegou ao alvo ----------
evolucao.modulo('metas', {
  fatos() {
    const lista = []; const diaLocal = (t) => iso(new Date(t));
    estado.metas.filter(temFonte).forEach((m) => {
      const porDia = registrosDaFonte(m.fonte); const periodos = {};
      Object.keys(porDia).forEach((d) => {
        if (!metaAtiva(m, d) || (m.periodo !== 'semana' && !diaEscolhido(m, d))) return;
        const p = m.periodo === 'semana' ? segundaDe(d) : d; (periodos[p] || (periodos[p] = [])).push(...porDia[d]);
      });
      Object.keys(periodos).forEach((p) => {
        const semana = m.periodo === 'semana'; const alvo = semana ? alvoDaSemana(m, p) : Number(m.alvo);
        let soma = 0; // o registro que completou o alvo diz quando a meta foi cumprida
        const fechou = periodos[p].sort((a, b) => (String(a.registrado_em) < String(b.registrado_em) ? -1 : 1)).find((r) => { soma = arred(soma + Number(r.valor)); return soma >= alvo; });
        if (!fechou) return;
        lista.push({
          tipo: semana ? 'meta.semana' : 'meta.dia', ref: m.id + '@' + p, dia: fechou.dia, marcado: fechou.registrado_em, motivo: m.titulo,
          atrasada: diaLocal(fechou.registrado_em) > somaDias(semana ? somaDias(p, 6) : p, 1),
          fator: semana ? parteDaSemana(m, p) : 1,
        });
      });
    });
    return lista;
  },
  // módulo fora do app: o que já valeu continua valendo
  existe: (tipo, ref) => estado.metas.some((m) => m.id === ref.split('@')[0] && temFonte(m)),
});
