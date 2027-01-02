/* Regras do app (metas e IMC), com os estudos. Abre no Perfil, em Configurações.
 * O mesmo conteúdo, para quem lê o repositório, está em docs/fontes.md: mude os dois juntos.
 * Regra nova entra como mais um bloco aqui. Só cite o que foi conferido na fonte.
 */
'use strict';

const FONTES_METAS = [{
  titulo: 'Água',
  regras: [
    'Mínima: peso × 30 ml por dia.',
    'Recomendada: peso × 35 ml por dia, mais um adicional nos dias de treino, que cresce com os minutos treinados.',
    'Só força, yoga ou alongamento no dia: 15 a 45 minutos, mais 100 ml; até 60, mais 250 ml; acima disso, mais 400 ml.',
    'Com corrida ou outro cárdio no dia: até 15 minutos, mais 100 ml; até 45, mais 200 ml; até 60, mais 350 ml; acima disso, mais 500 ml.',
    'O adicional só vale enquanto a meta é a recomendada, e não muda o XP da água.',
    'A meta que vale é a recomendada. Você pode trocar por outro valor.',
  ],
  explicacao: [
    'A faixa de 30 a 35 ml por quilo vem de uma diretriz britânica (NICE) de nutrição para pacientes que não estão em estado grave. Usar 30 como mínima e 35 como recomendada é uma escolha do app, não da diretriz.',
    'A faixa da diretriz inclui a água dos alimentos, cerca de 20% do total. O app conta só o que você registra, então a meta fica um pouco acima dela.',
    'Os valores do adicional são uma tabela do app, a mesma do G/inga. Não vêm de um estudo.',
    'Nenhum valor serve para todos: calor, atividade física e tamanho do corpo mudam a necessidade.',
  ],
  estudos: [
    ['NICE. Nutrition support for adults (CG32).', 'Indica de 30 a 35 ml de líquido por quilo por dia, somando alimentos e bebidas.', 'https://www.nice.org.uk/guidance/cg32/chapter/recommendations'],
    ['EFSA. Dietary reference values for water. EFSA Journal, 2010; 8(3):1459.', 'Considera adequados 2,0 litros por dia para mulheres e 2,5 para homens, com 80% vindo de bebidas e 20% de alimentos, em clima e atividade moderados.', 'https://doi.org/10.2903/j.efsa.2010.1459'],
    ['Institute of Medicine (EUA). Ingestão de água, 2004.', 'Mulheres bem hidratadas consomem em média 2,7 litros por dia e homens, 3,7, contando os alimentos. A sede basta para a maioria das pessoas saudáveis.', 'https://www.nationalacademies.org/news/report-sets-dietary-intake-levels-for-water-salt-and-potassium-to-maintain-health-and-reduce-chronic-disease-risk'],
    ['Yamada e colegas. Variation in human water turnover. Science, 2022; 378:909-915.', 'Em 5.604 pessoas, o uso de água do corpo variou com tamanho, composição corporal, atividade física e clima. Um valor único não serve para todos.', 'https://doi.org/10.1126/science.abm8668'],
    ['Sawka e colegas (ACSM). Exercise and fluid replacement. Med Sci Sports Exerc, 2007; 39(2):377-390.', 'O suor varia muito de uma pessoa para outra, por isso a reposição no treino deve ser individual.', 'https://doi.org/10.1249/mss.0b013e31802ca597'],
  ],
}, {
  titulo: 'Treino',
  regras: [
    'Sugestão de meta: 150 minutos por semana. Você pode trocar por outro valor.',
    'Calorias totais = MET × gasto parado por hora × horas de treino.',
    'Calorias ativas = (MET − 1) × gasto parado por hora × horas: tira o que você gastaria sem treinar.',
    'MET é quantas vezes a atividade gasta mais do que ficar parado. Ele muda com o tipo de treino e com a nota de esforço: 1 a 3, leve; 4 a 6 ou sem nota, moderado; 7 e 8, vigoroso; 9 e 10, muito vigoroso.',
    'Na corrida, na caminhada, no ciclismo e na natação com a distância, vale a velocidade. Nos exercícios, a média deles pelo número de séries.',
    'Sem relógio, você escolhe o que conta: a duração inteira, só o tempo das séries ou os dois. Com os dois, a duração conta uma vez só: o tempo das séries pelos exercícios e o resto pelo tipo de treino.',
    'Gasto parado, para homens: (10 × peso + 6,25 × altura em cm − 5 × idade + 5) ÷ 24. Para mulheres, − 161 no lugar de + 5. Sem esses dados no Perfil: 1 kcal por quilo por hora.',
    'Duração pelas séries: 3 segundos por repetição e 90 de descanso por série, ou o descanso que você pôs no exercício.',
  ],
  explicacao: [
    'A OMS conta atividade aeróbica, e cada minuto vigoroso vale por dois moderados. O app soma todos os minutos de treino do mesmo jeito, para a conta ficar simples.',
    'Os valores de MET são médias de grupos de pessoas. O resultado é uma estimativa, e não o gasto exato do seu treino. Se você tem relógio, pode digitar as calorias dele.',
    'Ligar a nota de esforço aos níveis de MET, usar 3 segundos por repetição, separar o tempo das séries do resto e os valores do tipo "Outro" são escolhas do app.',
  ],
  estudos: [
    ['Organização Mundial da Saúde. 2020 guidelines on physical activity and sedentary behaviour. Br J Sports Med, 2020; 54(24):1451-1462.', 'Adultos: de 150 a 300 minutos por semana de atividade aeróbica moderada, ou de 75 a 150 de vigorosa, e fortalecimento muscular em 2 ou mais dias.', 'https://doi.org/10.1136/bjsports-2020-102955'],
    ['Herrmann e colegas. 2024 Adult Compendium of Physical Activities. J Sport Health Sci, 2024; 13(1):6-12.', 'Traz os valores de MET usados aqui. Serve como ponto de partida e não reflete o gasto exato de cada pessoa.', 'https://doi.org/10.1016/j.jshs.2023.10.010'],
    ['Mifflin e colegas. A new predictive equation for resting energy expenditure in healthy individuals. Am J Clin Nutr, 1990; 51(2):241-247.', 'Equação do gasto em repouso por peso, altura, idade e sexo. O app usa a forma arredondada.', 'https://pubmed.ncbi.nlm.nih.gov/2305711/'],
    ['ACSM. Progression models in resistance training for healthy adults. Med Sci Sports Exerc, 2009; 41(3):687-708.', 'Indica de 1 a 2 minutos de descanso entre séries para ganhar massa muscular. O app usa o meio, 90 segundos.', 'https://doi.org/10.1249/MSS.0b013e3181915670'],
  ],
}, {
  titulo: 'Nutrição',
  regras: [
    'Proteína: peso × 1,6 g por dia. Você pode mudar os gramas por quilo ou digitar outro valor.',
    'Fibra: até 50 anos, 38 g por dia para homens e 25 g para mulheres; depois dos 50, 30 g e 21 g. Sem o sexo no Perfil, 25 g.',
    'Gasto estimado do dia = gasto parado × 1,2, mais as calorias ativas dos treinos registrados.',
    'O app mostra se você comeu acima ou abaixo desse gasto. Isso só vira meta se você criar uma.',
    'Meta pelo gasto médio = gasto parado × 1,2, mais a média das calorias dos treinos dos últimos 28 dias.',
    'Meta de déficit = gasto estimado do dia menos o valor que você escolher, até 1.000 kcal. O máximo nunca fica abaixo de 800 kcal. Os dois limites são travas do app, e não uma recomendação.',
    'Açúcar adicionado: a sugestão de limite é 10% do gasto estimado de um dia sem treino, com 4 kcal por grama.',
    'Cada refeição guarda os valores do dia em que foi registrada. Mudar o alimento depois não muda o passado.',
  ],
  explicacao: [
    'O valor de 1,6 g por quilo é para quem treina força e quer ganhar massa magra. Para adultos em geral, a recomendação dos Estados Unidos é de 0,8 g.',
    'O 1,2 é uma escolha do app, a mesma do G/inga, para somar os treinos à parte. A FAO usa de 1,4 a 1,69 para quem tem vida sedentária, então o seu gasto real pode ser maior que o estimado.',
    'Calorias, proteína, carboidrato, gordura e fibra da tabela pronta são da TACO, da Unicamp. O açúcar, que ela não mede, e os leites vêm do USDA. Marca e preparo mudam os números: na dúvida, vale o rótulo.',
    'A OMS recomenda que o açúcar livre, que inclui o adicionado, o mel e os sucos, fique abaixo de 10% das calorias do dia. O app conta só o adicionado, quando o alimento traz essa informação.',
    'Doença nos rins, gravidez e dietas para tratar doenças pedem orientação de nutricionista ou médico.',
  ],
  estudos: [
    ['Morton e colegas. Protein supplementation and resistance training. Br J Sports Med, 2018; 52(6):376-384.', 'Acima de cerca de 1,6 g por quilo por dia, a proteína não trouxe mais ganho de massa magra no treino de força. A margem de erro vai de 1,0 a 2,2 g.', 'https://doi.org/10.1136/bjsports-2017-097608'],
    ['Institute of Medicine (EUA). Metas de alimentação, 2002.', 'Fibra por dia: 38 g para homens e 25 g para mulheres até 50 anos; 30 g e 21 g depois disso. Proteína: 0,8 g por quilo para adultos.', 'https://www.nationalacademies.org/news/2002/09/report-offers-new-eating-and-physical-activity-targets-to-reduce-chronic-disease-risk'],
    ['FAO, OMS e UNU. Human energy requirements, 2004.', 'O gasto do dia é o gasto em repouso vezes o nível de atividade: de 1,40 a 1,69 na vida sedentária ou leve.', 'https://www.fao.org/4/y5686e/y5686e07.htm'],
    ['Organização Mundial da Saúde. Sugars intake for adults and children, 2015.', 'Açúcar livre abaixo de 10% das calorias do dia, para adultos e crianças.', 'https://who.int/news/item/04-03-2015-who-calls-on-countries-to-reduce-sugars-intake-among-adults-and-children'],
  ],
}, {
  titulo: 'Sono',
  regras: [
    'De 18 a 64 anos: 7 a 9 horas por noite.',
    'A partir de 65 anos: 7 a 8 horas.',
    'De 14 a 17 anos: 8 a 10 horas. De 6 a 13: 9 a 11.',
    'A meta é o começo da faixa da sua idade, que sai do nascimento no Perfil. Você pode trocar por outro valor.',
  ],
  explicacao: [
    'As faixas são da National Sleep Foundation, dos Estados Unidos. Usar o começo da faixa como meta é uma escolha do app: assim, toda noite dentro da faixa cumpre a meta.',
    'O app calcula as horas pelos horários em que você foi dormir e acordou. O tempo até pegar no sono e as vezes em que acordou não são descontados. Se o seu relógio mede o sono, digite o total dele.',
    'A nota da noite, de muito ruim a muito boa, segue o Diário de Sono de Consenso. A nota do relógio muda de uma marca para outra e serve só para comparar as suas noites. Nenhuma das duas entra na meta.',
  ],
  estudos: [
    ["Hirshkowitz e colegas. National Sleep Foundation's sleep time duration recommendations. Sleep Health, 2015; 1(1):40-43.", 'Indica de 7 a 9 horas para adultos, de 7 a 8 para idosos, de 8 a 10 para adolescentes e de 9 a 11 para crianças em idade escolar.', 'https://doi.org/10.1016/j.sleh.2014.12.010'],
    ['Watson e colegas (AASM e Sleep Research Society). Recommended amount of sleep for a healthy adult. Sleep, 2015; 38(6):843-844.', 'Adultos devem dormir 7 horas ou mais por noite, com regularidade. Mais de 9 horas pode ser adequado para jovens, para quem recupera sono atrasado e para quem está doente.', 'https://doi.org/10.5665/sleep.4716'],
    ['Carney e colegas. The Consensus Sleep Diary. Sleep, 2012; 35(2):287-302.', 'Padroniza o diário de sono: horários, vezes em que a pessoa acordou e qualidade da noite.', 'https://doi.org/10.5665/sleep.1642'],
  ],
}, {
  titulo: 'IMC',
  regras: [
    'IMC = peso (kg) ÷ altura (m) ÷ altura (m). Ex.: 80 kg e 1,75 m dão 26,1.',
    'De 20 a 59 anos: menos de 18,5, baixo peso; 18,5 a 24,9, peso adequado; 25 a 29,9, sobrepeso; 30 a 34,9, obesidade grau 1; 35 a 39,9, grau 2; 40 ou mais, grau 3.',
    'A partir de 60 anos: até 22, baixo peso; entre 22 e 27, peso adequado; 27 ou mais, sobrepeso.',
    'Antes dos 20 anos o app mostra só o número, porque as faixas dependem da idade e do sexo.',
    'Sem a data de nascimento, vale a tabela de 20 a 59 anos.',
  ],
  explicacao: [
    'As faixas dos adultos são as da Organização Mundial da Saúde, com os três graus de obesidade usados pelo Ministério da Saúde. As de 60 anos ou mais são do Ministério da Saúde.',
    'O IMC serve para triagem e não é diagnóstico. Ele não separa gordura de músculo: quem tem muita massa muscular pode aparecer em sobrepeso. Por isso, olhe também a massa gorda e a massa muscular.',
  ],
  estudos: [
    ['Organização Mundial da Saúde. Obesity and overweight.', 'Define o IMC e os limites de 25 para sobrepeso e 30 para obesidade em adultos.', 'https://www.who.int/news-room/fact-sheets/detail/obesity-and-overweight'],
    ['Organização Mundial da Saúde. Nutrition Landscape Information System.', 'Abaixo de 18,5 é baixo peso e de 18,5 a 24,9 é peso normal.', 'https://apps.who.int/nutrition/landscape/help.aspx?helpid=392&menu=0'],
    ['Ministério da Saúde. Cadernos de Atenção Básica nº 38: obesidade, 2014.', 'Traz os graus 1, 2 e 3 de obesidade para adultos e os limites de 22 e 27 para 60 anos ou mais.', 'https://goias.gov.br/saude/wp-content/uploads/sites/34/2012/12/caderno_38-533.pdf'],
    ['National Academies (EUA). Measures of Body Composition, Body Fat Distribution, and Obesity, 2024.', 'O IMC não mede a gordura diretamente nem distingue gordura de massa magra.', 'https://www.nationalacademies.org/read/27461/chapter/4'],
  ],
}];

function abrirFontes() {
  abrirFolha('Regras e estudos', (c) => {
    const box = el('div', 'ajuda fontes'); c.appendChild(box);
    const lista = (itens) => { const ul = el('ul'); itens.forEach((t) => ul.appendChild(el('li', '', t))); box.appendChild(ul); };
    FONTES_METAS.forEach((m) => {
      box.appendChild(el('h3', '', m.titulo)); lista(m.regras);
      box.appendChild(el('h4', '', 'De onde vem')); m.explicacao.forEach((t) => box.appendChild(el('p', '', t)));
      box.appendChild(el('h4', '', 'Estudos e diretrizes'));
      m.estudos.forEach(([nome, diz, url]) => {
        const p = el('p'); const a = el('a', '', nome); a.href = url; a.target = '_blank'; a.rel = 'noopener'; p.appendChild(a); p.appendChild(el('small', '', diz)); box.appendChild(p);
      });
    });
    box.appendChild(el('p', 'muted pequeno', 'Valores para adultos saudáveis. Na gravidez, na amamentação ou com doença do coração ou dos rins, siga a orientação do seu médico.'));
  });
}
$('btn-fontes').onclick = abrirFontes;
