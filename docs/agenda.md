# Agenda e Reuniões (desde a 1.22.0)

## Agenda (G•uia, `modulos/guia-agenda.js`)

Junta o que tem data, sem gravar nada: cada linha abre o registro na tela de origem.

- **Semana:** o anel de cada dia é o que foi feito das tarefas, metas e lembretes. O ponto embaixo diz que há compromisso.
- **Mês:** ponto cheio = compromisso; ponto vazado = lembrete ou tarefa. Tarefas de todo dia e metas não ganham ponto, para não encher o mês.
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
