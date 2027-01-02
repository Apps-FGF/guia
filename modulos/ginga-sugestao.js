/* Sugestão do cadastro de exercícios, no módulo G/inga: pelo nome, o grupo muscular e o equipamento mais prováveis. A pessoa sempre confere.
 *
 * NOMES_PRONTOS: nomes comuns por grupo, conferidos com a planilha de 336 exercícios do app G/inga. Cada nome vale como um conjunto de palavras:
 * serve se todas estão no nome digitado, e ganha o que tem mais palavras. Depois de ":" vem o equipamento, só quando quase não há dúvida.
 * O cadastro da pessoa vale primeiro: "Rosca 21" guardada como Bíceps ensina a próxima. Os arquivos dividem as mesmas variáveis.
 */
'use strict';

const NOMES_PRONTOS = {
  Peitoral: 'supino, crucifixo, fly, peck deck: Máquina, voador: Máquina, crossover: Polia / cabo, cross over: Polia / cabo, flexão: Peso do corpo, flexão braço: Peso do corpo, flexão solo: Peso do corpo, apoio frente: Peso do corpo, push up: Peso do corpo, chest press: Máquina, bench press: Barra, pull over, pullover, paralelas inclinado: Barra fixa / paralelas, paralelas peito: Barra fixa / paralelas, paralelas: Barra fixa / paralelas, mergulho: Barra fixa / paralelas, peito',
  Dorsal: 'remada, remada alta aberta, puxada, puxador, pulldown: Polia / cabo, pull down: Polia / cabo, pull up: Barra fixa / paralelas, chin up: Barra fixa / paralelas, barra fixa: Barra fixa / paralelas, muscle up: Barra fixa / paralelas, serrote, remada serrote: Halteres, cavalinho: Barra, lat pulldown: Polia / cabo, dorsal, costas, subida corda',
  Ombro: 'elevação lateral, elevação frontal, desenvolvimento, desenvolvimento militar, desenvolvimento ombro, arnold, arnold press: Halteres, face pull: Polia / cabo, pull face: Polia / cabo, pull apart: Elástico, band pull: Elástico, crucifixo invertido, crucifixo inverso, fly invertido, fly inverso, voador invertido: Máquina, voador inverso: Máquina, peck deck invertido: Máquina, rotação externa, rotação interna, manguito, press militar, shoulder press, push press: Barra, parada mão: Peso do corpo, ombro, deltoide, remada alta, elevação y',
  'Trapézio': 'encolhimento, encolhimento ombro, shrug, trapézio',
  'Pescoço': 'pescoço, flexão pescoço, extensão pescoço, cervical',
  'Bíceps': 'rosca, rosca direta, rosca scott, bíceps, rosca 21, curl',
  'Tríceps': 'tríceps, francês, testa, tríceps testa, tríceps corda: Polia / cabo, tríceps pulley: Polia / cabo, coice, tríceps coice, paralelas vertical: Barra fixa / paralelas, paralelas máquina: Máquina, paralelas tríceps: Barra fixa / paralelas, mergulho banco: Peso do corpo, tríceps banco: Peso do corpo, supino fechado, flexão diamante tríceps: Peso do corpo, skull crusher',
  'Antebraço': 'rosca punho, rosca inversa, rosca invertida, flexão punho, extensão punho, antebraço, hammer rotation, pronação, supinação, hand grip: Outro, caminhada halter: Halteres, caminhada fazendeiro: Halteres, farmer walk: Halteres, farmer carry: Halteres, suspensão barra: Barra fixa / paralelas',
  'Abdômen': 'abdominal: Peso do corpo, abdominal máquina: Máquina, abdominal polia: Polia / cabo, abdômen, crunch, infra, supra, oblíquo, prancha: Peso do corpo, prancha lateral: Peso do corpo, prancha antebraço: Peso do corpo, militar, dragonfly: Peso do corpo, dragon flag: Peso do corpo, slide, slide escalador, escalador: Peso do corpo, mountain climber: Peso do corpo, elevação perna: Peso do corpo, elevação joelho: Peso do corpo, rotação tronco, russian twist, pallof: Polia / cabo, hollow: Peso do corpo, v up: Peso do corpo, canivete: Peso do corpo, rodinha: Outro, roda abdominal: Outro, toe to bar: Barra fixa / paralelas, sit up: Peso do corpo, dead bug: Peso do corpo, lenhador: Polia / cabo, bicicleta abdominal: Peso do corpo, abdominal bicicleta: Peso do corpo, core',
  Lombar: 'lombar, hiperextensão, extensão lombar, extensão tronco, extensão coluna, superman: Peso do corpo, super homem: Peso do corpo, bird dog: Peso do corpo, perdigueiro: Peso do corpo, good morning: Barra, bom dia: Barra, levantamento terra: Barra, deadlift: Barra',
  'Quadríceps': 'agachamento, agachamento desenvolvimento, agachamento abdução, agachamento hack: Máquina, hack: Máquina, squat, leg press: Máquina, cadeira extensora: Máquina, extensora: Máquina, extensão joelho, afundo, avanço, passada, búlgaro, agachamento búlgaro, lunge, subida, step up, subida banco, flexão quadril, flexor quadril, pistol: Peso do corpo, sissy: Peso do corpo, wall sit: Peso do corpo, cadeirinha: Peso do corpo, quadríceps',
  Posteriores: 'flexora: Máquina, cadeira flexora: Máquina, mesa flexora: Máquina, flexão joelho, flexão perna, stiff, terra romeno, levantamento terra romeno, rdl, romanian deadlift, nordic: Peso do corpo, nórdica: Peso do corpo, flexão nórdica: Peso do corpo, posterior coxa, posteriores, leg curl: Máquina',
  'Glúteos': 'glúteo, glúteo coice, elevação pélvica, elevação quadril, hip thrust, ponte: Peso do corpo, ponte glúteo: Peso do corpo, agachamento sumô, leg press sumô: Máquina, leg press horizontal sumô: Máquina, terra sumô: Barra, levantamento terra sumô: Barra, sumô, extensão quadril, coice glúteo, kickback, kettlebell swing: Kettlebell, swing: Kettlebell, pull through: Polia / cabo',
  Adutores: 'adução, adução quadril, adutor, adutora: Máquina, cadeira adutora: Máquina, copenhagen: Peso do corpo, prancha copenhagen: Peso do corpo',
  Abdutores: 'abdução quadril, abdutor, abdutora: Máquina, cadeira abdutora: Máquina, ostra, caminhada lateral elástico: Elástico, clamshell, monster walk: Elástico',
  Panturrilhas: 'panturrilha, panturrilha leg press: Máquina, panturrilha leg horizontal: Máquina, gêmeos, sóleo, elevação calcanhar, calf raise, tibial, burrinho: Máquina, panturrilha burrinho: Máquina',
  'Corpo inteiro': 'burpee: Peso do corpo, clean, clean jerk: Barra, arremesso: Barra, arranco: Barra, snatch, power clean: Barra, jerk: Barra, thruster, wall ball: Bola / Bosu, turkish get up: Kettlebell, levantamento turco: Kettlebell, trenó: Trenó / pneu / corda naval, sled: Trenó / pneu / corda naval, empurrar trenó: Trenó / pneu / corda naval, puxar trenó: Trenó / pneu / corda naval, pneu: Trenó / pneu / corda naval, tombar pneu: Trenó / pneu / corda naval, corda naval: Trenó / pneu / corda naval, battle rope: Trenó / pneu / corda naval, sandbag: Outro, caminhada urso: Peso do corpo, bear crawl: Peso do corpo, metida ombro: Barra',
  'Aeróbico': 'corrida, esteira: Aparelho de cardio, corrida esteira: Aparelho de cardio, bike: Aparelho de cardio, bicicleta: Aparelho de cardio, ergométrica: Aparelho de cardio, elíptico: Aparelho de cardio, transport: Aparelho de cardio, escada: Aparelho de cardio, remo: Aparelho de cardio, remo ergométrico: Aparelho de cardio, pular corda, corda pular, polichinelo: Peso do corpo, caminhada, natação, hiit, box jump: Peso do corpo, salto caixa: Peso do corpo, salto, sprint, tiro corrida, air bike: Aparelho de cardio',
  Mobilidade: 'alongamento, alongar, mobilidade, liberação, rolo: Outro, foam roller: Outro, yoga, postura, gato vaca: Peso do corpo, cat cow: Peso do corpo, rotação torácica: Peso do corpo, alongamento posterior, alongamento panturrilha, alongamento quadríceps, alongamento peito, alongamento ombro, alongamento costas, mobilidade quadril, mobilidade ombro, mobilidade tornozelo',
};
// o equipamento escrito no nome vale mais que o da lista. A ordem importa: "na barra fixa" antes de "barra"
const EQUIPAMENTO_NO_NOME = [[/barra fixa|paralela/, 'Barra fixa / paralelas'], [/\bsmith\b/, 'Smith'], [/corda naval|treno|pneu/, 'Trenó / pneu / corda naval'], [/halter/, 'Halteres'], [/kettlebell/, 'Kettlebell'],
  [/maquina|articulad|\bhack\b|peck deck|graviton|\bhammer\b(?! rotation)/, 'Máquina'], [/polia|pulley|\bcabos?\b|cross ?over|na corda\b/, 'Polia / cabo'], [/elastic|\bband\b/, 'Elástico'], [/\btrx\b|argola|suspens/, 'TRX / argolas'],
  [/caneleira/, 'Caneleira'], [/anilha/, 'Anilha'], [/\bbola\b|\bbosu\b/, 'Bola / Bosu'], [/\bbarra\b/, 'Barra'], [/peso do corpo|livre no solo/, 'Peso do corpo']];
const FORA_DO_NOME = ['de', 'da', 'do', 'das', 'dos', 'na', 'no', 'com', 'em', 'a', 'o', 'e', 'ou', 'para', 'os', 'as', 'ao', 'the'];
const COM_S = ['triceps', 'biceps', 'quadriceps', 'posteriores', 'press', 'cross', 'frances', 'costas', 'paralelas']; // as outras perdem o s: glúteos = glúteo
const palavrasDoNome = (s) => semAcento(s).split(/[^a-z0-9]+/).filter((p) => p && !FORA_DO_NOME.includes(p)).map((p) => (p === 'halteres' ? 'halter' : p === 'cabos' ? 'cabo' : p.length > 4 && !COM_S.includes(p) ? p.replace(/s$/, '') : p));
let regrasDeNome = null;
function regrasProntas() {
  if (!regrasDeNome) regrasDeNome = Object.entries(NOMES_PRONTOS).flatMap(([grupo, txt]) => txt.split(', ').map((r) => { const [nome, equipamento] = r.split(': '); return { palavras: palavrasDoNome(nome), grupo, equipamento: equipamento || '' }; }));
  return regrasDeNome;
}
// { grupo, equipamento }, cada um vazio se não houver sugestão. menos = id do exercício aberto, que não ensina a si mesmo
function sugerirPeloNome(nome, menos) {
  const q = palavrasDoNome(nome), tem = new Set(q); if (!q.length) return { grupo: '', equipamento: '' };
  const daPessoa = estado.exercicios.find((e) => e.id !== menos && e.grupo && palavrasDoNome(e.nome).join(' ') === q.join(' '));
  let melhor = null; regrasProntas().forEach((r) => { if ((!melhor || r.palavras.length > melhor.palavras.length || (r.palavras.length === melhor.palavras.length && q.indexOf(r.palavras[0]) < q.indexOf(melhor.palavras[0]))) && r.palavras.every((p) => tem.has(p))) melhor = r; });
  const noNome = EQUIPAMENTO_NO_NOME.find(([re]) => re.test(semAcento(nome)));
  return { grupo: daPessoa ? nomeAtual(daPessoa.grupo) : melhor ? melhor.grupo : '', equipamento: noNome ? noNome[1] : melhor ? melhor.equipamento : '' };
}
