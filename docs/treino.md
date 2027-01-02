# Treino

Submódulo do G/inga. Código em `modulos/ginga-treino.js` (o treino do dia), `ginga-treino-cadastro.js` (cadastros e o aplicar), `ginga-ficha.js` (ficha padrão) e `ginga-calorias.js` (contas).

## Como as partes se ligam

1. **Exercício** (`Exercicios`): nome e, sem obrigação, grupo, equipamento, variação, nível, pegada, observação e favorito. Os nomes de grupo usados até a 1.20.0 (como Peito) aparecem com os do app G/inga (Peitoral), sem regravar nada: `NOMES_ANTIGOS`.
2. **Treino salvo** (`MeusTreinos`): junta exercícios, com séries, repetições, carga, descanso e observação. Repetições aceitam faixa (`8 a 10`) ou tempo (`30 a 45 s`); a carga pode ser de cada lado; a duração também aceita faixa (`30 a 45`).
3. **Programa** (`Programas` + `ProgramasTreinos`): diz qual treino cai em cada dia, contado do começo (`dia_n`), por 1 a 16 semanas diferentes. O Dia 1 é o do começo ou, com `conta_de`, segunda-feira.
4. **Aplicar** repete o programa pelo tempo escolhido e cria uma linha em `TreinosPlanejados` por treino. É ela que vira a meta do dia, em Metas e na Agenda.
5. **Treino feito** (`Treinos`): se tem `plano_id`, cumpre aquele planejado.

`TreinosExercicios` guarda as séries de treinos salvos e feitos (`pai_id`). Cada linha é um bloco de séries iguais; `item` diz a qual exercício do treino ela pertence.

## Registrar

A ordem é: com ou sem relógio; os campos daquela escolha; por último, os exercícios. Com relógio, a pessoa copia calorias e batimento. Sem relógio, o app calcula pelo tempo, pelos exercícios ou pelos dois.

Cada exercício fica na própria caixa, e dentro dela cada bloco de séries também, como aquecimento ou trabalho.

Três jeitos: o básico (tipo, duração, esforço, calorias); com exercícios; ou validando o planejado. Na validação, marcar o círculo confirma o previsto e "Mudar" abre séries, repetições e carga. O que não foi marcado não entra no treino, e o app pergunta antes de salvar.

O que está aberto fica num rascunho, só no aparelho, até salvar ou descartar no botão abaixo do formulário: `rascunhoTreino` (novo), `rascunhoEdicao` (treino já feito) e `rascunhoModelo` (treino salvo).

Com faixa prevista, os números dela aparecem como botões, e um toque diz quantas a pessoa fez. Começa marcado o que ela fez da última vez, se couber na faixa. "Uma por série" separa as séries, para anotar 10, 9 e 8. Sem carga no treino salvo, vale a última usada.

"Usar estes valores daqui para a frente" não troca a faixa por um número e, em dia de ritmo diferente, só leva a carga.

## Teimosinha

Ao aplicar, a pessoa escolhe o começo, por quantas semanas (até 16), o último dia e o ritmo de cada semana. O ritmo só muda as séries de trabalho:

| Ritmo | Séries |
| --- | --- |
| Normal | Como no treino |
| Leve | Uma a menos, com mínimo de 2 (1 continua 1) |
| Metade | Metade, arredondada para cima |
| Mais uma | Uma a mais |

Tocar num dia troca o treino ou o ritmo só nele. O começo pode estar no passado: só entra o que é de hoje em diante e ainda não foi feito. O ritmo fica em `TreinosPlanejados`, e o último usado, em `Programas.ritmos`.

## Ficha padrão

Em Programas, "Baixar o modelo" e "Subir uma ficha" (.xlsx ou .csv, lidos no aparelho por `nucleo/planilha.js`). Os modelos ficam em `modelos/` e saem de `modelos/gerar.py`.

- **Diária:** sem dia; os dias são escolhidos no app. **Semanal:** com Dia. **Mensal:** com Semana e Dia.
- **Colunas do treino:** Treino, Exercício, Séries e Repetições ou tempo. Opcionais: Carga, Descanso, Séries de aquecimento e Observação.
- **Colunas do cadastro, opcionais:** Grupo muscular, Equipamento, Variação / posição, Nível, Pegada e Favorito. Vale a primeira preenchida de cada exercício. Não mudam um exercício que já existe no app.
- Semana, Dia e Treino em branco valem os da linha de cima. Linha só com o treino repete um treino já descrito. Sem exercício e com minutos, é um treino só de tempo (cardio).
- Treino igual em mais de um dia é um só. Se for diferente, vira outro, com o dia ou a semana no nome.
- Erro de preenchimento, inclusive número que a planilha transformou em data, é corrigido na tela.
- Exercício com o mesmo nome já vem associado. Parecido espera a pessoa decidir. As associações ficam na preferência `ficha_nomes`, para a próxima ficha.
- Nada é gravado antes de "Criar o programa".

## Regras

- Mudar um programa não mexe no que já foi aplicado. Parar tira os pendentes de hoje em diante.
- Planejado que passou sem treino = não cumprido. O app pede uma decisão, no Início e no Treino, por 7 dias: registrar, adiar, mudar só ele ou pular.
- **Adiar o programa** leva aquele treino e os seguintes, da mesma aplicação e ainda não feitos, os mesmos dias para a frente. Sem adiar, a pessoa ajusta treino por treino.
- **A meta do dia adiado fica** (`adiado_de`, ou `pulado` no dia): qualquer outro treino feito nele a cumpre; sem treino, não foi cumprida. Se ainda há treino do programa no dia, a meta é ele. Mudar um dia futuro não deixa meta para trás.
- Registrar outro treino num dia de programa não cumpre o previsto: o app pergunta se adia, pula ou ainda vai fazer.
- Validar em outro dia leva o planejado para o dia em que foi feito. Apagar o treino devolve o planejado.
- XP: treino planejado e feito vale 10, dentro do teto do dia. O avulso conta pela meta de tempo.
- Meta `ginga.treino`: minutos por semana, dia ou mês. Todo treino registrado conta.
- Sem relógio e só pelos exercícios, a duração em branco vira o tempo das séries. É ela que conta na meta de tempo e na água.
- Calorias e adicional de água: [fontes.md](fontes.md).
- O app começa sem cadastros. "Criar um exemplo" cria três exercícios, um treino e um programa.
