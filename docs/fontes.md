# Regras e estudos usados pelo app

O mesmo conteúdo aparece no app, em Perfil › Configurações (`nucleo/fontes.js`). Mude os dois juntos. Fontes conferidas em 01/01/2027.

## Água

- **Mínima:** peso × 30 ml por dia.
- **Recomendada:** peso × 35 ml por dia, mais um adicional nos dias de treino. O adicional (tabela do app, a mesma do G/inga, sem estudo por trás) sai do volume de treino, em minutos somados no dia (treino só pelos exercícios entra com o tempo das séries):

  | Minutos no dia | Só força, yoga ou alongamento | Com algum cárdio |
  | --- | --- | --- |
  | até 15 | 0 (100 ml com 15 min) | 100 ml |
  | até 45 | 100 ml | 200 ml |
  | até 60 | 250 ml | 350 ml |
  | acima de 60 | 400 ml | 500 ml |

- O adicional só é somado enquanto a meta é a recomendada, e não entra na conta do XP: registrar um treino nunca tira o XP da água.
- A meta que vale (tarefa do dia e XP) é a recomendada, e a pessoa pode trocar por outro valor.

A faixa de 30 a 35 ml por quilo vem da diretriz CG32 do NICE, feita para pacientes que não estão em estado grave. Usar 30 como mínima e 35 como recomendada é uma escolha do app. A faixa inclui a água dos alimentos, e o app conta só o que é registrado, então a meta fica um pouco acima dela.

| Fonte | O que diz |
| --- | --- |
| [NICE. Nutrition support for adults (CG32)](https://www.nice.org.uk/guidance/cg32/chapter/recommendations) | 30 a 35 ml de líquido por quilo por dia, somando alimentos e bebidas |
| [EFSA Journal, 2010; 8(3):1459](https://doi.org/10.2903/j.efsa.2010.1459) | 2,0 L por dia para mulheres e 2,5 L para homens; 80% de bebidas e 20% de alimentos; clima e atividade moderados |
| [Institute of Medicine (EUA), 2004](https://www.nationalacademies.org/news/report-sets-dietary-intake-levels-for-water-salt-and-potassium-to-maintain-health-and-reduce-chronic-disease-risk) | Consumo médio de 2,7 L (mulheres) e 3,7 L (homens), contando alimentos; a sede basta para a maioria das pessoas saudáveis |
| [Yamada e colegas. Science, 2022; 378:909-915](https://doi.org/10.1126/science.abm8668) | Em 5.604 pessoas, o uso de água variou com tamanho e composição do corpo, atividade física e clima |
| [Sawka e colegas (ACSM). Med Sci Sports Exerc, 2007; 39(2):377-390](https://doi.org/10.1249/mss.0b013e31802ca597) | O suor varia muito entre pessoas; a reposição no treino deve ser individual |

## Treino

- **Meta sugerida:** 150 minutos por semana. O app soma todos os minutos, sem dobrar os vigorosos nem separar o que é aeróbico (simplificação do app).
- **Calorias totais** = MET × gasto parado por hora × horas. **Ativas** = (MET − 1) × gasto parado por hora × horas.
- **MET:** tipo de treino e esforço (1 a 3, leve; 4 a 6 ou sem nota, moderado; 7 e 8, vigoroso; 9 e 10, muito vigoroso). Com distância, vale a velocidade. Exercícios: média pelas séries (aquecimento conta metade). Tabelas e códigos em `modulos/ginga-calorias.js`, conferidos no site do Compêndio.
- **Tempo que conta:** pelo tempo, a duração inteira; pelos exercícios, só o tempo das séries; pelos dois, a duração uma vez só, com o pedaço das séries pelos exercícios e o resto pelo tipo de treino. Essa divisão é escolha do app.
- **Gasto parado por hora:** taxa basal de Mifflin-St Jeor ÷ 24. Sem sexo, idade ou altura, 1 kcal por kg.
- **Duração pelas séries:** 3 s por repetição e 90 s de descanso, ou o descanso do exercício, se houver.

Ligar a nota de esforço aos níveis, os 3 s por repetição e os valores de "Outro" são escolhas do app. O resultado é estimativa.

| Fonte | O que diz |
| --- | --- |
| [OMS. Br J Sports Med, 2020; 54(24):1451-1462](https://doi.org/10.1136/bjsports-2020-102955) | 150 a 300 min por semana de atividade aeróbica moderada, ou 75 a 150 de vigorosa; fortalecimento em 2 ou mais dias |
| [Herrmann e colegas. J Sport Health Sci, 2024; 13(1):6-12](https://doi.org/10.1016/j.jshs.2023.10.010) | Valores de MET ([tabelas](https://pacompendium.com)); ponto de partida, não o gasto exato de cada pessoa |
| [Mifflin e colegas. Am J Clin Nutr, 1990; 51(2):241-247](https://pubmed.ncbi.nlm.nih.gov/2305711/) | Gasto em repouso por peso, altura, idade e sexo |
| [ACSM. Med Sci Sports Exerc, 2009; 41(3):687-708](https://doi.org/10.1249/MSS.0b013e3181915670) | 1 a 2 min de descanso entre séries para hipertrofia |

## Nutrição

- **Proteína:** peso × 1,6 g por dia. A pessoa pode mudar os gramas por quilo ou digitar outro valor.
- **Fibra:** até 50 anos, 38 g (homens) e 25 g (mulheres); depois, 30 g e 21 g. Sem o sexo no Perfil, 25 g.
- **Gasto estimado do dia:** gasto parado (Mifflin-St Jeor) × 1,2 + calorias ativas dos treinos. Só vira meta se a pessoa criar uma.
- **Meta de calorias** (três tipos): o valor que a pessoa digita; o **gasto médio**, que é o gasto parado × 1,2 mais a média das calorias ativas dos treinos dos 28 dias anteriores (ou dos dias desde o primeiro treino, no mínimo 7), arredondado para 10; ou o **déficit**, que é o gasto estimado daquele dia menos o valor escolhido. O déficit vai de 50 a 1.000 kcal e o máximo nunca fica abaixo de 800 kcal: são travas do app, e não recomendações. Quando o resultado fica abaixo do gasto parado, a tela sugere falar com um nutricionista.
- **Açúcar adicionado:** a sugestão de limite é 10% do gasto estimado de um dia sem treino ÷ 4 kcal por grama. Alimento sem essa informação conta como zero.
- O 1,2 é uma escolha do app, a mesma do G/inga, para somar os treinos à parte. A FAO usa de 1,40 a 1,69 para a vida sedentária, então o gasto real pode ser maior.
- Alimentos prontos: TACO (4ª ed., NEPA/Unicamp, 2011); açúcar e leites, USDA FoodData Central. O açúcar adicionado só tem limite se a pessoa criar a meta.

| Fonte | O que diz |
| --- | --- |
| [Morton e colegas. Br J Sports Med, 2018; 52(6):376-384](https://doi.org/10.1136/bjsports-2017-097608) | Acima de cerca de 1,6 g/kg por dia (margem de 1,0 a 2,2), a proteína não trouxe mais massa magra no treino de força |
| [Institute of Medicine (EUA), 2002](https://www.nationalacademies.org/news/2002/09/report-offers-new-eating-and-physical-activity-targets-to-reduce-chronic-disease-risk) | Fibra: 38 g e 25 g até 50 anos, 30 g e 21 g depois. Proteína: 0,8 g/kg para adultos |
| [FAO, OMS e UNU. Human energy requirements, 2004](https://www.fao.org/4/y5686e/y5686e07.htm) | Gasto do dia = gasto em repouso × nível de atividade: 1,40 a 1,69 na vida sedentária ou leve |
| [OMS. Sugars intake, 2015](https://who.int/news/item/04-03-2015-who-calls-on-countries-to-reduce-sugars-intake-among-adults-and-children) | Açúcar livre abaixo de 10% das calorias do dia |

## Sono

- **18 a 64 anos:** 7 a 9 horas por noite. **65 anos ou mais:** 7 a 8 horas.
- **14 a 17 anos:** 8 a 10 horas. **6 a 13 anos:** 9 a 11 horas.
- A meta é o começo da faixa da idade (nascimento no Perfil), e a pessoa pode trocar por outro valor. Sem a idade, vale a faixa dos adultos.

As faixas são da National Sleep Foundation. Usar o começo da faixa como meta é uma escolha do app: toda noite dentro da faixa cumpre a meta. As horas saem dos horários de dormir e acordar, sem descontar o tempo até pegar no sono, ou do total digitado. A nota da noite e a do relógio não entram na meta.

| Fonte | O que diz |
| --- | --- |
| [Hirshkowitz e colegas (National Sleep Foundation). Sleep Health, 2015; 1(1):40-43](https://doi.org/10.1016/j.sleh.2014.12.010) | 7 a 9 horas para adultos, 7 a 8 para idosos, 8 a 10 para adolescentes, 9 a 11 para crianças em idade escolar |
| [Watson e colegas (AASM e Sleep Research Society). Sleep, 2015; 38(6):843-844](https://doi.org/10.5665/sleep.4716) | Adultos: 7 horas ou mais por noite, com regularidade; mais de 9 pode ser adequado para jovens, sono atrasado ou doença |
| [Carney e colegas. Sleep, 2012; 35(2):287-302](https://doi.org/10.5665/sleep.1642) | Diário de Sono de Consenso: horários, vezes em que acordou e qualidade da noite |

## IMC

- **Conta:** peso (kg) ÷ altura (m)². O app mostra uma casa, sem arredondar para cima, para o número e a faixa combinarem.
- Não é gravado: sai do peso e da altura de cada linha da aba `Perfil`, então dá para calcular o de qualquer data.
- Antes dos 20 anos o app mostra só o número. Sem data de nascimento, vale a tabela de 20 a 59 anos.

| Faixa | 20 a 59 anos | 60 anos ou mais |
| --- | --- | --- |
| Baixo peso | menos de 18,5 | até 22 |
| Peso adequado | 18,5 a 24,9 | entre 22 e 27 |
| Sobrepeso | 25 a 29,9 | 27 ou mais |
| Obesidade grau 1 | 30 a 34,9 | |
| Obesidade grau 2 | 35 a 39,9 | |
| Obesidade grau 3 | 40 ou mais | |

O IMC é triagem, não diagnóstico, e não separa gordura de músculo.

| Fonte | O que diz |
| --- | --- |
| [OMS. Obesity and overweight](https://www.who.int/news-room/fact-sheets/detail/obesity-and-overweight) | Definição do IMC; sobrepeso a partir de 25 e obesidade a partir de 30 |
| [OMS. Nutrition Landscape Information System](https://apps.who.int/nutrition/landscape/help.aspx?helpid=392&menu=0) | Baixo peso abaixo de 18,5; normal de 18,5 a 24,9 |
| [Ministério da Saúde. Cadernos de Atenção Básica nº 38, 2014](https://goias.gov.br/saude/wp-content/uploads/sites/34/2012/12/caderno_38-533.pdf) | Graus 1, 2 e 3 de obesidade em adultos; limites de 22 e 27 para 60 anos ou mais |
| [National Academies (EUA), 2024](https://www.nationalacademies.org/read/27461/chapter/4) | O IMC não mede a gordura diretamente nem distingue gordura de massa magra |

Valores para adultos saudáveis. Gravidez, amamentação e doenças do coração ou dos rins pedem orientação médica.
