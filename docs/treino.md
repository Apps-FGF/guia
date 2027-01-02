# Treino

Submódulo do G/inga. Código em `modulos/ginga-treino.js` (o treino do dia), `ginga-treino-cadastro.js` (cadastros e o aplicar), `ginga-ficha.js` (ficha padrão) e `ginga-calorias.js` (contas).

## Como as partes se ligam

1. **Exercício** (`Exercicios`): nome e, sem obrigação, grupo, equipamento, variação, nível, pegada, observação e favorito. Os nomes de grupo usados até a 1.20.0 (como Peito) aparecem com os do app G/inga (Peitoral), sem regravar nada: `NOMES_ANTIGOS`.
2. **Treino salvo** (`MeusTreinos`): junta exercícios, com séries, repetições, carga, descanso e observação. Repetições aceitam faixa (`8 a 10`) ou tempo (`30 a 45 s`); a carga pode ser de cada lado; a duração também aceita faixa (`30 a 45`).
3. **Programa** (`Programas` + `ProgramasTreinos`): diz qual treino cai em cada dia, contado do começo (`dia_n`), por 1 a 16 semanas diferentes. O Dia 1 é o do começo ou, com `conta_de`, segunda-feira.
4. **Aplicar** repete o programa pelo tempo escolhido e cria uma linha em `TreinosPlanejados` por treino. É ela que aparece nas tarefas do dia, no G•uia.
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

Em Treinos salvos, "Baixar o modelo" e "Subir uma ficha" (.xlsx ou .csv, lidos no aparelho por `nucleo/planilha.js`). A ficha cadastra exercícios e treinos. O programa é montado depois, no app, e o botão "Montar o programa" aparece ao salvar. O modelo fica em `modelos/` e sai de `modelos/gerar.py`.

- **Colunas do treino:** Treino, Exercício, Séries e Repetições ou tempo. Opcionais: Carga, Descanso, Séries de aquecimento e Observação.
- **Colunas do cadastro, opcionais:** Grupo muscular, Equipamento, Variação / posição, Nível, Pegada e Favorito. Vale a primeira preenchida de cada exercício. Não mudam um exercício que já existe no app.
- Treino em branco vale o da linha de cima. Sem exercício e com minutos, é um treino só de tempo (cardio).
- Ficha da 1.24.0, com Dia ou Semana, continua abrindo: essas colunas só separam os treinos. O que se repete igual entra uma vez; diferente, vira outro, com número no nome.
- Erro de preenchimento, inclusive número que a planilha transformou em data, é corrigido na tela.
- Exercício com o mesmo nome já vem associado. Parecido espera a pessoa decidir. As associações ficam na preferência `ficha_nomes`, para a próxima ficha.
- Treino com o mesmo nome: atualizar o daqui, usar sem mudar ou criar outro. Atualizar mantém o lugar dele nos programas.
- Nada é gravado antes de "Salvar os treinos".

## Regras

- Mudar um programa não mexe no que já foi aplicado. Parar tira os pendentes de hoje em diante.
- Planejado que passou sem treino = não cumprido. Dá para validar depois, mudar o dia ou tirar.
- Validar em outro dia leva o planejado para o dia em que foi feito. Apagar o treino devolve a tarefa.
- XP: treino planejado e feito vale 10, dentro do teto do dia. O avulso conta pela meta de tempo.
- Meta `ginga.treino`: minutos por semana, dia ou mês. Todo treino registrado conta.
- Sem relógio e só pelos exercícios, a duração em branco vira o tempo das séries. É ela que conta na meta de tempo e na água.
- Calorias e adicional de água: [fontes.md](fontes.md).
- O app começa sem cadastros. "Criar um exemplo" cria três exercícios, um treino e um programa.
