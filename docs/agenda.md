# Agenda e Reuniões (desde a 1.22.0)

## Agenda (G•uia, `modulos/guia-agenda.js`)

Junta o que tem data, sem gravar nada: cada linha abre o registro na tela de origem.

- **Semana e mês** (desde a 1.31.0): cada dia tem um anel, dividido em partes iguais entre os módulos que têm algo nele, na cor de cada um. Cor forte = feito; apagada = previsto. Reunião que já passou conta como feita.
- Tarefas de todo dia e metas não entram no anel, para não colorir todos os dias. Ficam na lista.
- **Legenda:** só os módulos que aparecem na semana ou no mês. O nome vem de `legenda`, em `MODULOS`; sem ele, de `agenda.nome`.
- **Barra na lista:** a cor do módulo. A linha diz de qual é em `data-modulo`; sem isso, é do G•uia.
- **Lista:** com hora, em ordem; depois, o que não tem hora. Em hoje entram também os atrasados e os lembretes sem data.

Um módulo põe compromissos na Agenda com o campo `agenda`, em `MODULOS`:

```js
agenda: { nome: 'Reuniões', itens: (dia) => [{ titulo, hora, hora_fim, detalhe, feito, marcar, abrir, passou }] }
```

`nome` é o texto do filtro. Com `marcar`, a linha ganha o círculo. Não repita o que já vai em `tarefas(dia)`.

## Reuniões (G*alera, `modulos/galera-reunioes.js`)

- Basta o nome ou o tipo, e o dia. Um tipo escrito em "Outro" passa a aparecer na lista.
- As que se repetem são uma linha só; os dias são calculados. Mudar ou apagar vale para todas as vezes, também as que passaram. "Cancelar só" tira um dia.
- Mensal no dia 31 e anual em 29 de fevereiro caem no último dia do mês, quando ele é mais curto.
- Sem hora de término, a reunião conta como passada uma hora depois de começar.
- Não entram na porcentagem do dia nem no XP.
