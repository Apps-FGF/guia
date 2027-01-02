# Treino

Submódulo do G/inga. Código em `modulos/ginga-treino.js` (o treino do dia), `ginga-treino-cadastro.js` (cadastros e o programa), `ginga-sugestao.js` (sugestão pelo nome), `ginga-ficha.js` (ficha padrão) e `ginga-calorias.js` (contas).

## Como as partes se ligam

1. **Exercício** (`Exercicios`): só o nome é obrigatório. Ver [Cadastro de exercício](#cadastro-de-exercício).
2. **Treino salvo** (`MeusTreinos`): junta exercícios, com séries, repetições, carga, descanso e observação. Repetições aceitam faixa (`8 a 10`) tempo (`30 a 45 s`) ou distância (`20 m`); a carga pode ser de cada lado; a duração também aceita faixa (`30 a 45`).
3. **Programa** (`Programas` + `ProgramasTreinos`): diz qual treino cai em cada dia, contado do começo (`dia_n`), por 1 a 16 semanas diferentes. O Dia 1 é o do começo ou, com `conta_de`, segunda-feira.
4. **Salvar um programa já o ativa:** repete as semanas dele pelo tempo escolhido e cria uma linha em `TreinosPlanejados` por treino. É ela que vira a meta do dia, em Metas e na Agenda.
5. **Treino feito** (`Treinos`): se tem `plano_id`, cumpre aquele planejado.

`TreinosExercicios` guarda as séries de treinos salvos e feitos (`pai_id`). Cada linha é um bloco de séries iguais; `item` diz a qual exercício do treino ela pertence.

## Cadastro de exercício

À vista ficam nome, grupo, equipamento e variação. Em "Mais detalhes": acessório, pegada, como medir, músculos secundários, nível e observação.

- **Sugestão:** num exercício novo, grupo e equipamento vêm do nome (`sugerirPeloNome`), até a pessoa mexer neles. O cadastro dela vale antes dos nomes prontos.
- **Equipamento** tem 16 opções. Banco, corda, tipo de barra ou de máquina são o **acessório** (`ACESSORIOS`).
- **Variação** é um texto com vírgulas. Os botões (`VARIACOES`) aparecem conforme o grupo e o equipamento, e de cada conjunto vale um: marcar Inclinado tira Reto. O resto vai em "Outra variação".
- **Mesmo nome** pode se repetir se equipamento, acessório, variação ou pegada forem diferentes (`chaveDoExercicio`).
- **Como medir** (`mede`): repetições, tempo ou distância. É o começo de cada série nova; dá para trocar no treino.
- **Nomes antigos:** o que foi cadastrado até a 1.25.0 não é regravado. `arrumarEquipamento` lê "Cross Over + Corda" como Polia / cabo com corda, e o nome novo só é salvo se a pessoa editar. Os grupos de até a 1.20.0 seguem em `NOMES_ANTIGOS`.

## Registrar

A ordem é: com ou sem relógio; os campos daquela escolha; por último, os exercícios. Com relógio, a pessoa copia calorias e batimento. Sem relógio, o app calcula pelo tempo, pelos exercícios ou pelos dois.

Cada exercício fica na própria caixa, e dentro dela cada bloco de séries também, como aquecimento ou trabalho.

Três jeitos: o básico (tipo, duração, esforço, calorias); com exercícios; ou validando o planejado. Na validação, marcar o círculo confirma o previsto e "Mudar" abre séries, repetições e carga. O que não foi marcado não entra no treino, e o app pergunta antes de salvar.

O que está aberto fica num rascunho, só no aparelho, até salvar ou descartar no botão abaixo do formulário: `rascunhoTreino` (novo), `rascunhoEdicao` (treino já feito) e `rascunhoModelo` (treino salvo).

Com faixa prevista, os números dela aparecem como botões, e um toque diz quantas a pessoa fez. Começa marcado o que ela fez da última vez, se couber na faixa. "Uma por série" separa as séries, para anotar 10, 9 e 8. Sem carga no treino salvo, vale a última usada.

"Usar estes valores daqui para a frente" não troca a faixa por um número e, em dia de ritmo diferente, só leva a carga.

## Montar e ativar um programa

Uma tela só: nome, começo, por quantas semanas e os treinos nos dias. "Salvar e ativar" põe os treinos no calendário. "Só salvar, sem ativar" guarda para depois, e "Ativar", na lista, começa hoje com um toque.

Para não repetir toques: "Repetir em outros dias" copia um dia na mesma semana, "Ter uma semana diferente" copia a última para mudar, e "Duplicar este treino" faz uma cópia de um treino salvo. As semanas se revezam até o fim.

- **Começo antes de hoje:** os dias que já passaram também entram, sem registro, para validar. Fica de fora o dia que já tem algo do programa ou esse mesmo treino registrado.
- **Mudar um programa ativo** refaz só o que for diferente, de hoje em diante (`mudancasNosDias`). Se só o começo foi para trás, completa o passado e não mexe no resto.
- **Ativado antes da 1.30.0:** o começo não era guardado. A tela sugere o mais provável (`comecoProvavel`), e a pessoa corrige.
- **Depois da ficha**, ou com treinos e nenhum programa, a tela abre preenchida: um treino por dia, na ordem, ou nos dias da ficha, se ela tiver a coluna Dia.

Na 1.24.0 cada semana tinha um ritmo (a teimosinha: leve, metade ou mais uma série). Ele não é mais oferecido, mas os dias já aplicados com ritmo continuam com ele (`TreinosPlanejados.ritmo`).

## Ficha padrão

Em Treinos salvos, "Baixar o modelo" e "Subir uma ficha" (.xlsx ou .csv, lidos no aparelho por `nucleo/planilha.js`). A ficha cadastra exercícios e treinos. Ao salvar, o programa abre com os treinos já nos dias, para conferir. O modelo fica em `modelos/` e sai de `modelos/gerar.py`.

- **Colunas do treino:** Treino, Exercício, Séries e Repetições ou tempo. Opcionais: Carga, Descanso, Séries de aquecimento e Observação.
- **Colunas do cadastro, opcionais:** Equipamento e Variação, só na primeira vez de cada exercício. Não mudam um exercício que já existe no app. O grupo o app sugere, e a pessoa confere na tela.
- Mesmo nome com equipamento, variação ou pegada diferente é outro exercício. Em branco, é o mesmo da outra linha.
- Grupo muscular, Nível, Pegada e Favorito, das fichas antigas, ainda são lidos.
- Treino em branco vale o da linha de cima. Sem exercício e com minutos, é um treino só de tempo (cardio).
- Ficha da 1.24.0, com Dia ou Semana, continua abrindo: essas colunas separam os treinos, e Dia preenche o programa. O que se repete igual entra uma vez; diferente, vira outro, com número no nome.
- Erro de preenchimento, inclusive número que a planilha transformou em data, é corrigido na tela.
- Exercício com o mesmo nome e nada diferente já vem associado. Parecido espera a pessoa decidir. As associações ficam na preferência `ficha_nomes`, para a próxima ficha.
- Treino com o mesmo nome: atualizar o daqui, usar sem mudar ou criar outro. Atualizar mantém o lugar dele nos programas.
- Nada é gravado antes de "Salvar os treinos".

## Regras

- Parar um programa tira os pendentes de hoje em diante.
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
