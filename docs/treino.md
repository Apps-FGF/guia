# Treino

Submódulo do G/inga. Código em `modulos/ginga-treino.js` (o treino do dia), `ginga-treino-cadastro.js` (cadastros) e `ginga-calorias.js` (contas).

## Como as partes se ligam

1. **Exercício** (`Exercicios`): nome e, sem obrigação, grupo, equipamento, variação, nível, pegada, observação e favorito. Os nomes de grupo usados até a 1.20.0 (como Peito) aparecem com os do app G/inga (Peitoral), sem regravar nada: `NOMES_ANTIGOS`.
2. **Treino salvo** (`MeusTreinos`): junta exercícios, com séries, repetições e carga.
3. **Programa** (`Programas` + `ProgramasTreinos`): diz qual treino cai em cada dia, contado do começo (`dia_n`). Semanal = 7 dias; mensal = 28.
4. **Aplicar** o programa a partir de uma data cria uma linha em `TreinosPlanejados` por treino. É ela que aparece nas tarefas do dia, no G•uia.
5. **Treino feito** (`Treinos`): se tem `plano_id`, cumpre aquele planejado.

`TreinosExercicios` guarda as séries de treinos salvos e feitos (`pai_id`). Cada linha é um bloco de séries iguais; `item` diz a qual exercício do treino ela pertence.

## Registrar

A ordem é: com ou sem relógio; os campos daquela escolha; por último, os exercícios. Com relógio, a pessoa copia calorias e batimento. Sem relógio, o app calcula pelo tempo, pelos exercícios ou pelos dois.

Cada exercício fica na própria caixa, e dentro dela cada bloco de séries também, como aquecimento ou trabalho.

Três jeitos: o básico (tipo, duração, esforço, calorias); com exercícios; ou validando o planejado. Na validação, marcar o círculo confirma o previsto e "Mudar" abre séries, repetições e carga. O que não foi marcado não entra no treino, e o app pergunta antes de salvar.

O que está aberto fica num rascunho, só no aparelho, até salvar ou descartar no botão abaixo do formulário: `rascunhoTreino` (novo), `rascunhoEdicao` (treino já feito) e `rascunhoModelo` (treino salvo).

## Regras

- Mudar um programa não mexe no que já foi aplicado. Parar tira os pendentes de hoje em diante.
- Planejado que passou sem treino = não cumprido. Dá para validar depois, mudar o dia ou tirar.
- Validar em outro dia leva o planejado para o dia em que foi feito. Apagar o treino devolve a tarefa.
- XP: treino planejado e feito vale 10, dentro do teto do dia. O avulso conta pela meta de tempo.
- Meta `ginga.treino`: minutos por semana, dia ou mês. Todo treino registrado conta.
- Sem relógio e só pelos exercícios, a duração em branco vira o tempo das séries. É ela que conta na meta de tempo e na água.
- Calorias e adicional de água: [fontes.md](fontes.md).
- O app começa sem cadastros. "Criar um exemplo" cria três exercícios, um treino e um programa.
