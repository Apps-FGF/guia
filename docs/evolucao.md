# Evolução (XP e níveis)

Na tela, é a aba **Game** do Painel (`nucleo/game.js`).

`nucleo/evolucao.js` compara o que foi feito nos módulos com a aba `Evolucao` e grava só a diferença. Pode rodar quantas vezes for preciso, em qualquer aparelho, sem contar duas vezes.

## Regras

| Ação | XP |
| --- | --- |
| Tarefa urgente ou alta | 20 |
| Tarefa média ou baixa | 10 |
| Lembrete | 5 |
| Treino do programa feito, ou outro treino no dia de onde ele foi adiado ou pulado (`dia@AAAA-MM-DD`) | 10 |
| Conta ou fatura do G+iro paga até o dia seguinte ao vencimento | 10 |
| Meta do dia cumprida | 10 |
| Meta da semana cumprida | 50, fora do teto (na primeira semana, proporcional aos dias) |
| Meta do mês cumprida | 200, fora do teto (no primeiro mês, proporcional aos dias) |

- A contagem começa em 01/01/2027. O que foi feito antes não vira XP.
- Teto de 100 XP por dia. O que passar entra no histórico com 0 XP e ainda conta como feito.
- Tarefa marcada até o dia seguinte vale; depois disso entra com 0 XP.
- Tarefa que se repete, adiantada: o XP entra quando o dia chega. Tarefa "Uma vez" adiantada vale na hora, uma única vez.
- Desmarcar tira o XP. Apagar a tarefa mantém o XP do que já foi feito.
- Mudar a prioridade ou a tabela de XP não altera o que já está gravado.

Níveis (XP total): Iniciante 0, Explorador 200, Constante 800, Evoluindo 2.000, Estrategista 4.500, Especialista 9.000, Mestre 17.000, Lenda 30.000. Se a tabela mudar, nível já alcançado não cai.

## Como ajustar

As regras ficam em `REGRAS`, `TETO_DIA` e `NIVEIS`, no começo do arquivo. Ao mudar o XP, aumente `REGRA_VERSAO`.

## Como um módulo entra

Ele chama `evolucao.modulo(nome, { fatos, existe })` (veja `modulos/guia-evolucao.js`) e ganha uma linha em `REGRAS` para cada tipo de ação. O motor não muda.
