# Marca

Fonte: kit "G. LAB — Branding" (arquivos do projeto). Resumo do que vale para o G•uia:

## Cores

| Token | Valor | Uso no app |
| --- | --- | --- |
| `guia` | `#A82C3C` | Rubi cheio: botões principais (texto branco), ponto do ícone. Só em áreas de 24px ou mais |
| `guia-text` | `#E0606C` | Rubi clareado: textos, links, ícones e a aba ativa no fundo escuro (contraste 4.5:1) |
| `bg` | `#0B0B0C` | Fundo |
| `surface` / `surface-raised` | `#141416` / `#1C1C1E` | Cartões / grafite (fundo do ícone) |
| `ink` | `#FFFFFF` | Texto e o G |
| `muted` | `#8E8E93` | Texto secundário |

No `styles.css`: `--accent` = `guia-text` e `--accent-2` = `guia`.

Regras: a marca é neutra primeiro (o Rubi só nos acentos); tema escuro é o padrão; nunca misturar a cor de outro app na mesma tela.

No módulo G/inga, `--accent` e `--accent-2` são o verde `#3CCB7F`, com texto preto em cima.

No módulo G)omo, são o laranja `#F27A2E` (claro: `#B8500F`), também com texto preto em cima. Nome: `G)omo`, e só o parêntese leva cor. Símbolo: G e uma fatia de laranja.

Símbolo do Gênese: G branco e cinco pontos, como no dado. Em cima, G•uia e Ginga; no centro, Gomo; embaixo, Giro `#D4A537` e Grifo `#4A7BF7`.

## O G e o ícone

- O G é sempre branco no escuro (grafite no claro). **Nunca na cor do app.**
- Ícone: fundo grafite, G branco e o ponto vira um círculo Rubi com um check grafite (a tarefa concluída). Arquivo-fonte em `icons/icon.svg`; os PNGs (180, 192, 512 e maskable) saem dele.

## Wordmark

`G•uia` em Jost Medium, tracking -0,01em, e só o `•` leva cor (`guia-text`). No HTML: `G<span class="simbolo">•</span>uia`. O `•` da Jost é pequeno, então o CSS aumenta (1.35em) e centraliza na altura do x.

Assinatura: wordmark + filete vertical + "G./LAB" em `muted` (login e Perfil).

## Tipografia

Só Jost: 500 para marca e títulos, 400 para texto. Rótulos em caixa alta com tracking. Os arquivos ficam em `fonts/` (sem depender do Google Fonts).

## Layout "Anel" (desde a 1.4.0)

Escolhido por Fernando em 31/12/2026. Vale para o Início e para todos os módulos.

- Fundo preto; a cor do módulo só em anéis, textos curtos e botões. No Início, neutro, as cores dos módulos convivem no anel.
- Toda tela principal de módulo abre com `anel(partes, total, 'grande', [número, legenda])`, de `nucleo/inicio.js`.
- O gráfico dos últimos 7 dias fica logo abaixo do anel grande (`.sob-anel`), antes de qualquer lista ou botão (desde a 1.10.0).
- O Início mostra só os gráficos, os avisos e a linha de cada módulo, sem lista de tarefas (desde a 1.10.0).
- Listas direto sobre o fundo, separadas por linhas finas. Cartão (raio 28) só para o que precisa de destaque.
- O + do topo cria o item da tela; o menu de baixo mostra as telas do módulo e o G volta ao Início.
- Nas telas da casa (Início, Painel, Metas e Perfil) o menu não tem botão + (desde a 1.7.0).
