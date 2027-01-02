# G+iro: finanças (desde a 1.23.0)

O que o app G+iro 0.6.1 faz, dentro do Gênese. Começa sem dados, por escolha de Fernando. O app G+iro continua à parte e a planilha dele não é lida nem alterada.

## Telas

- **Resumo:** o anel mostra quanto do que entrou no mês já foi gasto (sem receita, o valor gasto). Depois, os gastos dos 7 dias, o que vence, os saldos, os cartões, os empréstimos e o mês.
- **Lançamentos:** um mês por vez. Compra no cartão conta no mês da fatura.
- **Faturas:** uma fatura por vez. O anel é a parte já confirmada.
- **Análise** (desde a 1.28.0): um mês por vez, com 6 meses de entradas e gastos, limites, categorias com a média dos 3 meses anteriores, previsão de saldo e patrimônio.
- **Organizar**, no Resumo: contas, cartões, contas fixas, limites, empréstimos e categorias.

## Regras

- **Previsto e pago:** só o que foi pago (ou recebido) mexe no saldo. `valor_previsto` só existe em quem nasceu previsto, e é ele que separa a conta a pagar do gasto comum.
- **Saldo da conta:** `saldo_inicial` no começo do dia `saldo_desde`, mais o que entrou, menos o que saiu, menos as faturas pagas. O que é anterior a esse dia fica no histórico.
- **Cartão:** `fatura` é o mês em que ela vence. As parcelas de uma compra têm o mesmo `compra_id`; as futuras ficam previstas até aparecerem na fatura.
- **Fatura:** sem linha em `Faturas` = aberta. `status` = `fechada` ou `paga`. Paga em parte, o resto vira lançamento com `natureza` = `saldo_fatura`, na próxima fatura ou parcelado. Nele, só `juros` conta como gasto.
- **Investimento:** sai de `conta_id` e entra em `destino_id`. Não é gasto nem ganho.
- **Transferência e ajuste** (`natureza` = `transferencia` ou `ajuste`): mexem no saldo, mas não são gasto nem ganho. O ajuste é a diferença para o saldo do banco; na conta de investimento, é o rendimento.
- **Conta fixa** (aba `Fixas`): cria os previstos do mês de hoje e dos 2 seguintes, com `id` = `fixa-<id>-<mês>`, o que impede repetição. Mudar a conta fixa refaz só os que ainda não venceram. Apagar o previsto de um mês anota o mês em `pular`. No cartão, a cobrança a menos de 7 dias do vencimento vai para a fatura seguinte (estimativa).
- **Limite** (aba `Orcamentos`): vale do mês `inicio` em diante, até a próxima linha da categoria; `total` é o mês todo. Valor 0 = sem limite.
- **Previsão de saldo:** saldo das contas correntes, mais e menos o que está previsto, fixo ou em fatura. Vencido e não pago conta no mês de hoje. Gasto do dia a dia ainda não lançado não entra.
- **Patrimônio:** contas e investimentos, menos faturas e parcelas a pagar e o saldo devedor dos empréstimos.
- **Empréstimo:** o saldo devedor é `saldo_inicial` menos as parcelas pagas a partir de `parcela_inicial`. As anteriores entram como histórico.

## No dia e na evolução

- Despesa prevista e fatura fechada viram meta no dia do vencimento (`tarefasDoGiro`), na Agenda, em Metas ("Pagar as contas em dia") e no anel do Início. Marcar abre a confirmação do valor e da conta. Gasto comum não conta no dia.
- Conta ou fatura paga: 10 XP (`conta.paga`), dentro do limite diário, se marcada até o dia seguinte ao vencimento.
- Meta `giro.investir`: soma as aplicações, por mês ou por semana. Resgate não desconta.

## Importar fatura em PDF

O PDF é lido no aparelho, com o pdf.js, e nada é enviado. Há leitores para Inter e Bradesco e um genérico (linhas com data e valor). Banco novo = mais uma função em `GiroPdf` (`modulos/giro-importar.js`). O pdf.js só baixa no primeiro uso, então a primeira importação precisa de internet.

## Atalho do iPhone

`https://apps-fgf.github.io/guia/?lancar=despesa&valor=35,90&cat=Alimentação&desc=Mercado` abre o formulário preenchido. `lancar` = `despesa`, `receita` ou `cartao`. Opcionais: `cat`, `desc`, `conta`, `cartao` (4 últimos dígitos) e `tags`. O app Atalhos abre no Safari, e não no app instalado: use com a conta Google, para os dois verem os mesmos dados.
