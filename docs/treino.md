# Treino

Submódulo do G/inga. Código em `modulos/ginga-treino.js` (o treino do dia), `ginga-treino-cadastro.js` (cadastros) e `ginga-calorias.js` (contas).

## Como as partes se ligam

1. **Exercício** (`Exercicios`): nome, grupo e equipamento.
2. **Treino salvo** (`MeusTreinos`): junta exercícios, com séries, repetições e carga.
3. **Programa** (`Programas` + `ProgramasTreinos`): diz qual treino cai em cada dia, contado do começo (`dia_n`). Semanal = 7 dias; mensal = 28.
4. **Aplicar** o programa a partir de uma data cria uma linha em `TreinosPlanejados` por treino. É ela que aparece nas tarefas do dia, no G•uia.
5. **Treino feito** (`Treinos`): se tem `plano_id`, cumpre aquele planejado.

`TreinosExercicios` guarda as séries de treinos salvos e feitos (`pai_id`). Cada linha é um bloco de séries iguais; `item` diz a qual exercício do treino ela pertence.

## Registrar

Um formulário só, três jeitos: o básico (tipo, duração, esforço, calorias); com exercícios; ou validando o planejado. Na validação, marcar o círculo confirma o previsto e "Mudar" abre séries, repetições e carga. O que não foi marcado não entra no treino, e o app pergunta antes de salvar.

O formulário aberto fica em `estado.rascunhoTreino`, só no aparelho, até salvar ou descartar.

## Regras

- Mudar um programa não mexe no que já foi aplicado. Parar tira os pendentes de hoje em diante.
- Planejado que passou sem treino = não cumprido. Dá para validar depois, mudar o dia ou tirar.
- Validar em outro dia leva o planejado para o dia em que foi feito. Apagar o treino devolve a tarefa.
- XP: treino planejado e feito vale 10, dentro do teto do dia. O avulso conta pela meta de tempo.
- Meta `ginga.treino`: minutos por semana, dia ou mês. Todo treino registrado conta.
- Calorias e adicional de água: [fontes.md](fontes.md).
- O app começa sem cadastros. "Criar um exemplo" cria três exercícios, um treino e um programa.
