# Metas

Meta não é tarefa. **Tarefa** é o que a pessoa cria na tela Tarefas do G•uia, e só isso aparece lá. **Meta** é um resultado: o app calcula a parte de cada dia e confere pelos registros do módulo. Não há registro manual na meta. Ela aparece em Metas, na Agenda, no Painel e no módulo dela.

## Contas (`nucleo/metas.js`)

- **Diária** (ex.: 2 grifos por dia): cada dia tem o alvo inteiro e só é cumprido ao chegar nele.
- **Semanal** (ex.: 9 h de treino): o que falta é dividido pelos dias que restam, de segunda a domingo. Com 9 h, cada dia começa em 1h17. Treinou 1 h na segunda: os outros seis dias passam para 1h20. Não treinou: 1h30.
- Fazer a parte do dia tira a meta das pendências do dia, mas ela só é cumprida com o alvo da semana. No último dia, a parte é tudo o que falta.
- Meta semanal criada no meio da semana: a primeira semana é proporcional aos dias que restam.
- **Mensal** (ex.: 600 páginas; desde a 1.16.0): a mesma conta da semanal, do dia 1 ao último dia do mês. Criada no meio do mês, o primeiro é proporcional.
- **No máximo** (`sentido` = `max`, desde a 1.27.0): não passar do alvo. Passou, falhou na hora. Não passou, só é cumprida quando o período fecha, e só se houve registro nele. Antes disso não entra no anel. O XP sai no último dia do período.
- O que se conta, o filtro e o período não mudam depois de criada a meta. Para contar outra coisa, cria-se outra. Duas metas iguais (`mesmaMeta`) não são aceitas.
- Mudar o alvo ou os dias vale do período atual em diante. Uma tela própria também pode trocar a `fonte` ou o `sentido` por `salvarMeta`, com a mesma regra (os tipos da meta de calorias).

## Como um módulo traz as metas dele

No `MODULOS.push({...})` do módulo:

```js
metas: [{
  fonte: 'ginga.treino', titulo: 'Treino', tipo: 'tempo', unidade: '', periodos: ['semana', 'dia'],
  registros: () => estado.treinos.map((t) => ({ dia: t.dia, valor: t.minutos, registrado_em: t.registrado_em })),
  abrir: (dia) => abrirTreino(dia),
}]
```

Para a meta ser personalizável (desde a 1.27.0), tudo opcional:

```js
medidas: [{ id: '', nome: 'Tempo' }, { id: 'vezes', nome: 'Treinos', unidade: 'treinos' }, { id: 'dias' }, { id: 'kcal', nome: 'Calorias', unidade: 'kcal' }],
filtro: { nome: 'Tipos de treino', opcoes: () => [[valor, nome]] },
sentidos: ['min', 'max'],
registros: () => [{ dia, valor, registrado_em, grupo, outros: { kcal } }],
unica: true, origem: (m) => 'Calculada pelo seu peso', tela: 'treino',
```

`medidas`: a primeira, de id vazio, usa `valor`; `vezes` conta 1 por registro; `dias`, 1 por dia; as outras leem `outros[id]`. `filtro` confere com `grupo`. `unica`: em Nova meta, abre a que já existe. `origem`: de onde saiu o alvo. `tela`: o que o cartão abre.

Outros opcionais: `faixa` (menor e maior alvo aceitos) e `sugerir` (campos a mais no cadastro que calculam o alvo). Exemplo real: `modulos/ginga.js`. `periodos` aceita `dia`, `semana` e `mes`; o primeiro é o sugerido. Os textos e os limites de cada período estão em `PERIODOS` (`nucleo/metas.js`). `adicional(dia, m)` soma ao alvo de uma meta diária naquele dia, sem mudar o XP (a água nos dias de treino). `alvoNoDia(m, dia)` calcula o alvo de uma meta diária naquele dia, no lugar do `alvo` gravado (as calorias pelo gasto ou pelo déficit); 0 = falta dado, e a meta não conta. Com ele, `descrever(m)` traz o texto do alvo. Ambos desde a 1.32.0. `definitivo: true` diz que um registro fecha o dia: a noite de sono abaixo do alvo já aparece como não cumprida. Para quem tem cadastro próprio, como os suplementos (`modulos/gomo.js`): `marcar(dia)` (a linha se marca com um toque), `detalhe()`, `criar()`, `editar()` e `oculta`.

A meta conta no dia do módulo dela: use `metasQueContam(dia, id)` em `progresso` e, para a parte já feita aparecer no anel do Início, `parteDasMetas(dia, id)` em `parte(dia)`. Na Agenda aparecem as metas de todos os módulos.

Um módulo também pode pôr itens próprios no dia, com `tarefas(dia)` em `MODULOS` (o treino do programa, a conta que vence). Eles vão para a Agenda, não para a tela Tarefas. Com `metaDoDia`, ganham um cartão pronto em Metas: "fazer tudo o que veio no período", sem cadastro.

A meta de água é criada sozinha quando a pessoa informa o peso no Perfil e acompanha o peso, menos quando ela escolhe outro valor. A de sono, quando há data de nascimento. Regra e estudos: [fontes.md](fontes.md). Outro módulo pode fazer o mesmo com `perfilMudou()`, em `MODULOS`.

`fonte` fica gravada na meta: não mude depois. É ela que diz de qual módulo a meta é (`moduloDaMeta`), não a coluna `modulo`, que só guarda o módulo de quando a meta foi criada. Para levar um assunto a outro módulo, mude quem declara a fonte; os dados gravados ficam como estão. Foi assim que os suplementos (`ginga.suplemento.<id>`) passaram para o G)omo. `tipo` = `tempo` (minutos), `quantidade` (com `unidade`) ou `feito` (valor 1). O resto (cadastro, tarefas do dia, Início, XP) já funciona.
