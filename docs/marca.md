# Marca

Fonte: kit "G. LAB — Branding" (arquivos do projeto), com o símbolo e as cores dos módulos trocados em 01/01/2027 (desde a 1.14.0). Os apps separados G/inga e G+iro continuam com as cores do kit.

## Símbolo do Gênese

Hexágono em aro com o G no centro. O G e o nome são brancos no escuro e grafite `#1C1C1E` no claro: o Gênese não tem cor própria. Cada lado é de um módulo, em sentido horário a partir do alto à direita:

| Módulo | Cor | Texto no escuro | No fundo claro | Texto sobre a cor |
| --- | --- | --- | --- | --- |
| G•uia | `#D6304A` | `#EE5A6F` | `#B01E38` | branco |
| G)omo | `#F28A30` | `#F28A30` | `#C25A0A` | `#0B0B0C` |
| G+iro | `#F7D548` | `#F7D548` | `#9A7400` | `#0B0B0C` |
| G/inga | `#2FB573` | `#2FB573` | `#1B7F4C` | `#0B0B0C` |
| G_rifo | `#3E74F0` | `#6A95F7` | `#2A58CC` | `#0B0B0C` |
| G*alera | `#B58AF7` | `#B58AF7` | `#7C48C9` | `#0B0B0C` |

- No G_rifo, o símbolo sem o G tem a caneta maior e a linha mais curta que no ícone completo. O símbolo do G*alera é uma roda de cinco pessoas (`#i-galera`).
- Nas linhas do Início vai só o símbolo de cada módulo, sem o G (`#i-so-<id>`, 36px, desde a 1.15.0). O do G+iro é a moeda do ícone com o + no lugar do G. Nos outros lugares, o ícone completo.
- No fundo claro, laranja e amarelo só em elementos grandes ou gráficos.
- No app: `#i-genese` (`index.html`) e `icons/genese*`. O `genese-favicon.svg` tem o desenho ampliado, para caber na aba do navegador.
- Originais (logos, ícones e módulos): `genese/identidade/final-hexagono/`, nos arquivos do projeto.

## Cores do app

| Token | Valor | Uso no app |
| --- | --- | --- |
| `guia` | `#D6304A` | Rubi cheio: botões principais (texto branco), ponto do ícone e anéis. Só em áreas de 24px ou mais |
| `guia-text` | `#EE5A6F` | Rubi clareado: textos, links, ícones e a aba ativa no fundo escuro (contraste 4.5:1) |
| `bg` | `#0B0B0C` | Fundo |
| `surface` / `surface-raised` | `#141416` / `#1C1C1E` | Cartões / grafite (fundo do ícone) |
| `ink` | `#FFFFFF` | Texto e o G |
| `muted` | `#8E8E93` | Texto secundário |

No `styles.css`: `--accent` = `guia-text` e `--accent-2` = `guia`. Os anéis usam `--accent-2`, a mesma cor do lado do hexágono.

Regras: a marca é neutra primeiro (o Rubi só nos acentos); tema escuro é o padrão; nunca misturar a cor de outro app na mesma tela.

No módulo G/inga, `--accent` e `--accent-2` são o verde `#2FB573`, com texto preto em cima.

No módulo G)omo, são o laranja `#F28A30`, também com texto preto em cima. Nome: `G)omo`, e só o parêntese leva cor. Símbolo: G e uma fatia de laranja.

No módulo G+iro, são o amarelo `#F7D548`, com texto preto em cima. Nome: `G+iro`, e só o + leva cor.

No módulo G_rifo, `--accent` é o azul clareado `#6A95F7` (textos e ícones) e `--accent-2`, o cheio `#3E74F0`, com texto preto em cima. Nome: `G_rifo`, e só o sublinhado leva cor.

No módulo G*alera, são o lilás `#B58AF7`, também com texto preto em cima. Nome: `G*alera`, e só o asterisco leva cor.

## O G e o ícone do G•uia

- O G é sempre branco no escuro (grafite no claro). **Nunca na cor do app.**
- Ícone: fundo grafite, G branco e o ponto vira um círculo Rubi com um check grafite (a tarefa concluída). No app: `#i-logo` (`index.html`).

## Wordmark

`G•uia` em Jost Medium, tracking -0,01em, e só o `•` leva cor (`guia-text`). No HTML: `G<span class="simbolo">•</span>uia`. O `•` da Jost é pequeno, então o CSS aumenta (1.35em) e centraliza na altura do x.

Assinatura: wordmark + filete vertical + "G./LAB" em `muted` (login e Perfil).

## Tipografia

Só Jost: 500 para marca e títulos, 400 para texto. Rótulos em caixa alta com tracking. Os arquivos ficam em `fonts/` (sem depender do Google Fonts).

## Layout "Anel" (desde a 1.4.0)

Escolhido por Fernando em 31/12/2026. Vale para o Início e para todos os módulos.

- Fundo preto; a cor do módulo só em anéis, textos curtos e botões. No Início, neutro, as cores dos módulos convivem no anel.
- Toda tela principal de módulo abre com `anel(partes, total, 'grande', [número, legenda])`, de `nucleo/inicio.js`.
- Exceção: a Agenda abre pelo calendário, e cada dia da semana tem o seu anel pequeno (desde a 1.22.0).
- O gráfico dos últimos 7 dias fica logo abaixo do anel grande (`.sob-anel`), antes de qualquer lista ou botão (desde a 1.10.0).
- O Início cabe na tela sem rolar (desde a 1.23.0): o anel vai de 236 a 124px e as linhas, de 62 a 44px, conforme a altura. Só rola quando nem no mínimo cabe. Módulo novo muda a conta sozinho (`--modulos`).
- O Início mostra só os gráficos, os avisos e a linha de cada módulo, sem lista de tarefas (desde a 1.10.0).
- Listas direto sobre o fundo, separadas por linhas finas. Cartão (raio 28) só para o que precisa de destaque.
- O + do topo cria o item da tela; o menu de baixo mostra as telas do módulo e o G volta ao Início.
- Nas telas da casa (Início, Painel, Metas e Perfil) o menu não tem botão + (desde a 1.7.0).
