/* Calorias de um treino, estimadas para quem não tem relógio, e o adicional de água dos treinos. Só contas, sem tela.
 *
 * Mesma regra do app G/inga. MET = quantas vezes a atividade gasta mais do que ficar parado (Compêndio de Atividades Físicas de 2024).
 *   totais = MET × gasto parado por hora × horas.   ativas = (MET − 1) × gasto parado por hora × horas.
 * Gasto parado = taxa metabólica basal de Mifflin-St Jeor ÷ 24; sem sexo, idade ou altura no Perfil, 1 kcal por kg por hora.
 * Regras e estudos: nucleo/fontes.js. Os arquivos dividem as mesmas variáveis e são carregados em ordem pelo index.html.
 */
'use strict';

/* Atividades: nome (fica gravado no treino: não mudar), água = qual tabela do adicional vale, distancia = pede os km,
 * met = [MET, código do Compêndio] em 4 níveis: esforço 1 a 3, 4 a 6 (ou sem nota), 7 e 8, 9 e 10. */
const ATIVIDADES = {
  'Musculação': { agua: 'forca', met: [[3.5, '02054'], [3.5, '02054'], [6, '02050'], [6, '02050']] },
  'Treino funcional': { agua: 'forca', met: [[3.5, '02034'], [5, '02035'], [7.5, '02040'], [7.5, '02040']] },
  'HIIT': { agua: 'cardio', met: [[7, '02210'], [7, '02210'], [11, '02214'], [11, '02214']] },
  'Corrida': { agua: 'cardio', distancia: true, met: [[6, '12010'], [7.5, '12020'], [9.3, '12050'], [11, '12070']] },
  'Caminhada': { agua: 'cardio', distancia: true, met: [[3, '17170'], [3.8, '17190'], [4.8, '17200'], [5.5, '17220']] },
  'Ciclismo': { agua: 'cardio', distancia: true, met: [[4, '01010'], [6.8, '01020'], [8, '01030'], [10, '01040']] },
  'Bike ergométrica': { agua: 'cardio', distancia: true, met: [[4, '01214'], [6, '01220'], [10.8, '01236'], [12.5, '01240']] },
  'Natação': { agua: 'cardio', distancia: true, met: [[5.8, '18240'], [6, '18310'], [8, '18290'], [9.8, '18230']] },
  'Elíptico': { agua: 'cardio', met: [[5, '02048'], [5, '02048'], [9, '02049'], [9, '02049']] },
  'Escada': { agua: 'cardio', met: [[9.3, '02065'], [9.3, '02065'], [9.3, '02065'], [9.3, '02065']] },
  'Remo': { agua: 'cardio', distancia: true, met: [[5, '02071'], [7.3, '02070'], [11, '02073'], [14, '02074']] },
  'Esportes (futebol, tênis…)': { agua: 'cardio', met: [[4.5, '15685'], [7, '15610'], [8, '15690'], [9.5, '15605']] },
  'Lutas': { agua: 'cardio', met: [[5.3, '15425'], [7.8, '15120'], [10.3, '15430'], [11.3, '15433']] },
  'Dança': { agua: 'cardio', met: [[3, '03040'], [3.8, '03070'], [5.5, '03030'], [7.3, '03029']] },
  'Yoga': { agua: 'forca', met: [[2.3, '02175'], [2.7, '02185'], [3.5, '02180'], [4, '02160']] },
  'Pilates': { agua: 'forca', met: [[1.8, '02103'], [2.8, '02105'], [2.8, '02105'], [2.8, '02105']] },
  'Alongamento / mobilidade': { agua: 'forca', met: [[2.3, '02101'], [2.3, '02101'], [2.3, '02101'], [2.3, '02101']] },
  // sem código próprio: valores do app dentro das faixas do ACSM (leve, moderada e vigorosa)
  'Outro': { agua: 'cardio', met: [[2.5, ''], [4.5, ''], [7, ''], [9, '']] },
};
const atividadeDe = (nome) => ATIVIDADES[nome] || ATIVIDADES.Outro;
// com a distância, vale a velocidade: [até quantos km/h, MET, código]
const MET_VELOCIDADE = {
  'Corrida': [[6.9, 6.5, '12028'], [7.9, 7.8, '12029'], [8.6, 8.5, '12030'], [9.5, 9, '12045'], [10.4, 9.3, '12050'], [11, 10.5, '12060'], [11.7, 11, '12070'],
    [12.5, 11.8, '12080'], [13.4, 12, '12090'], [14.1, 12.5, '12100'], [14.8, 13, '12110'], [16.6, 14.8, '12120'], [18.5, 16.8, '12130'], [20.1, 18.5, '12132'], [21.7, 19.8, '12134'], [Infinity, 23, '12135']],
  'Caminhada': [[3.9, 2.8, '17152'], [4.4, 3, '17170'], [5.5, 3.8, '17190'], [6.3, 4.8, '17200'], [7.1, 5.5, '17220'], [7.9, 7, '17230'], [Infinity, 8.5, '17231']],
  'Ciclismo': [[16, 4, '01010'], [19.2, 6.8, '01020'], [22.4, 8, '01030'], [25.6, 10, '01040'], [32.2, 12, '01050'], [Infinity, 16.8, '01060']],
  'Natação': [[2.5, 5.8, '18292'], [3.6, 8, '18290'], [Infinity, 10.5, '18280']],
};
const NIVEIS_ESFORCO = ['leve', 'moderado', 'vigoroso', 'muito vigoroso'];
const nivelDoEsforco = (n) => (!n ? 1 : n <= 3 ? 0 : n <= 6 ? 1 : n <= 8 ? 2 : 3);
const nomeDoEsforco = (n) => (n <= 3 ? 'Fácil' : n <= 6 ? 'Moderado' : n <= 8 ? 'Difícil' : 'Máximo');

// musculação: cada exercício tem o seu MET, pelo grupo, pelo equipamento e pelo nome
function metDoExercicio(g, nivel) {
  const cad = exercicioPorId(g.exercicio_id) || {}; const grupo = cad.grupo || g.grupo; const forte = nivel >= 2;
  if (grupo === 'Mobilidade') return [2.3, '02101'];
  if (grupo === 'Aeróbico') return forte ? [11, '02214'] : [7, '02210'];
  if (cad.equipamento === 'Peso do corpo') return forte ? [6.5, '02057'] : [3, '02056'];
  if (forte) return [6, '02050'];
  return /agach|terra|deadlift|stiff|good morning/.test(semAcento(nomeDoExercicio(g))) ? [5, '02052'] : [3.5, '02054'];
}
// taxa metabólica basal (kcal por dia), ou 0 se faltar algum dado no Perfil
function basalNoDia(dia) {
  const p = perfilAtual() || {}; const peso = pesoDoTreino(dia), idade = idadeEm(dia);
  if (!peso || !(Number(p.altura_cm) > 0) || !(idade > 0) || !p.sexo) return 0;
  return 10 * peso + 6.25 * Number(p.altura_cm) - 5 * idade + (p.sexo === 'Masculino' ? 5 : -161);
}
// treino de antes do primeiro peso informado: vale o peso de hoje
const pesoDoTreino = (dia) => pesoNoDia(dia) || pesoNoDia(hoje());

// o = { dia, atividade, minutos, esforco, distancia_km, itens }. Devolve { ativas, totais, met, como } ou { falta }
function estimarCalorias(o) {
  const peso = pesoDoTreino(o.dia);
  if (!peso) return { falta: 'peso' };
  if (!(o.minutos > 0)) return { falta: 'minutos' };
  const nivel = nivelDoEsforco(Number(o.esforco)), horas = o.minutos / 60;
  let [met, codigo] = atividadeDe(o.atividade).met[nivel]; let como = o.atividade + ', esforço ' + NIVEIS_ESFORCO[nivel];
  const kmh = o.distancia_km > 0 ? o.distancia_km / horas : 0;
  if (kmh && MET_VELOCIDADE[o.atividade]) {
    [, met, codigo] = MET_VELOCIDADE[o.atividade].find((f) => kmh <= f[0]); como = o.atividade + ' a ' + textoNumero(Math.round(kmh * 10) / 10) + ' km/h';
  } else if (o.atividade === 'Musculação' && o.itens && o.itens.length) {
    // média dos exercícios, pesada pelo número de séries; série de aquecimento conta metade
    let soma = 0, series = 0;
    o.itens.forEach((g) => g.linhas.forEach((l) => {
      const aquece = l.tipo === 'aquecimento'; const n = (Number(l.series) || 1) * (aquece ? 0.5 : 1);
      soma += n * (aquece ? 3.5 : metDoExercicio(g, nivel)[0]); series += n;
    }));
    if (series) { met = Math.round(10 * soma / series) / 10; codigo = ''; como = plural(o.itens.length, 'exercício', 'exercícios') + ', esforço ' + NIVEIS_ESFORCO[nivel]; }
  }
  const basal = basalNoDia(o.dia); const parado = basal ? basal / 24 : peso;
  return { met, codigo, como, basal: !!basal, totais: Math.round(met * parado * horas), ativas: Math.round(Math.max(0, met - 1) * parado * horas) };
}
// duração pelas séries: cada uma leva 3 s por repetição mais 90 s de descanso
const minutosPelasSeries = (itens) => Math.round(itens.reduce((t, g) => t + g.linhas.reduce((s, l) => s + (Number(l.series) || 1) * ((Number(l.repeticoes) || 10) * 3 + 90), 0), 0) / 60);

/* Água a mais pelos treinos registrados no dia (ml), pela tabela de Fernando, a mesma do app G/inga.
 * Com algum cárdio no dia, vale a tabela do cárdio para o total de minutos. */
function aguaPelosTreinos(dia) {
  const l = estado.treinos.filter((t) => t.dia === dia && Number(t.minutos) > 0); if (!l.length) return 0;
  const min = l.reduce((s, t) => s + Number(t.minutos), 0);
  return l.some((t) => atividadeDe(t.atividade).agua === 'cardio') ? (min <= 15 ? 100 : min <= 45 ? 200 : min <= 60 ? 350 : 500) : (min < 15 ? 0 : min <= 45 ? 100 : min <= 60 ? 250 : 400);
}
