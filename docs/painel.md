# Painel

A central de acompanhamento. Tem abas (`ABAS_PAINEL`): **Resultados** e **Game** (`nucleo/game.js`: nível, XP, histórico e, quando houver regras, medalhas). A aba com a evolução de cada módulo entra depois.

Resultados mostra como a pessoa está indo, nesta semana (de segunda até hoje) ou em 4 semanas (esta e as 3 anteriores). Só lê os dados: não cria nem grava nada. Código em `nucleo/painel.js`.

| Tela | Responde |
| --- | --- |
| Início | Quanto do meu dia já foi? |
| Painel, Resultados | Como estou indo? |
| Metas | Quais são as minhas metas? (criar, mudar, acompanhar) |
| Painel, Game | De onde veio cada XP? (histórico, níveis e regras) |

## Contas

- **Anel e módulos:** soma de `progresso(dia)` de cada módulo. Hoje entra inteiro na conta, mesmo com o dia pela metade; dias futuros não entram.
- **Dias com tudo feito:** só contam os dias que tinham algo planejado.
- **Meta por dia:** em quantos dias foi cumprida, e a média. Na média, hoje só entra depois de cumprida.
- **Meta por semana:** nesta semana, quanto já foi do alvo; em 4 semanas, em quantas foi cumprida.
- **Meta por mês:** quanto já foi do alvo deste mês, nos dois períodos, porque 4 semanas não fecham um mês.
- Meta que mudou de alvo continua sendo uma só: cada dia é conferido pelo alvo que valia nele. Metas encerradas ficam na tela Metas.
- **XP:** na aba Game, soma do histórico, por dia ou por semana.

Módulo novo em `MODULOS` e meta nova aparecem sozinhos.
