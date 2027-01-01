# Metas

A pessoa escolhe a meta na aba Metas. O app cria a tarefa de cada dia e confere pelos registros do módulo. Não há registro manual na meta.

## Contas (`nucleo/metas.js`)

- **Diária** (ex.: 2 grifos por dia): a tarefa tem o alvo inteiro e só é cumprida ao chegar nele.
- **Semanal** (ex.: 9 h de treino): o que falta é dividido pelos dias que restam, de segunda a domingo. Com 9 h, cada dia começa em 1h17. Treinou 1 h na segunda: os outros seis dias passam para 1h20. Não treinou: 1h30.
- Fazer a parte do dia tira a tarefa das pendências, mas a meta só é cumprida com o alvo da semana. No último dia, a tarefa é tudo o que falta.
- Meta semanal criada no meio da semana: a primeira semana é proporcional aos dias que restam.
- Mudar o alvo ou os dias vale do período atual em diante.

## Como um módulo traz as metas dele

No `MODULOS.push({...})` do módulo:

```js
metas: [{
  fonte: 'ginga.treino', titulo: 'Treino', tipo: 'tempo', unidade: '', periodos: ['semana', 'dia'],
  registros: () => estado.treinos.map((t) => ({ dia: t.dia, valor: t.minutos, registrado_em: t.registrado_em })),
  abrir: (dia) => abrirTreino(dia),
}]
```

Opcionais: `faixa` (menor e maior alvo aceitos) e `sugerir` (campos a mais no cadastro que calculam o alvo). Exemplo real: `modulos/ginga.js`. `definitivo: true` diz que um registro fecha o dia: a noite de sono abaixo do alvo já aparece como não cumprida. Para quem tem cadastro próprio, como os suplementos (`modulos/ginga-nutricao.js`): `marcar(dia)` (a tarefa se marca com um toque), `detalhe()`, `criar()`, `editar()` e `oculta`.

A meta conta no dia do módulo dela: use `metasQueContam(dia, id)` em `progresso` e, para a parte já feita aparecer no anel do Início, em `parte(dia)`. Na tela Tarefas do G•uia aparecem as metas de todos os módulos.

A meta de água é criada sozinha quando a pessoa informa o peso no Perfil e acompanha o peso, menos quando ela escolhe outro valor. A de sono, quando há data de nascimento. Regra e estudos: [fontes.md](fontes.md). Outro módulo pode fazer o mesmo com `perfilMudou()`, em `MODULOS`.

`fonte` fica gravada na meta: não mude depois. `tipo` = `tempo` (minutos), `quantidade` (com `unidade`) ou `feito` (valor 1). O resto (cadastro, tarefas do dia, Início, XP) já funciona.
