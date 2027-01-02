# Visão geral

> Desde a 1.0.0 o app se chama **Gênese**, um LifeHub com módulos. O G•uia, descrito abaixo, é o primeiro módulo. O Gênese é um app único: os outros módulos vão entrar dentro dele, sem links para os apps separados.

O **G•uia** (falado "Guia") é o app de lembretes pessoais da família G./LAB. O símbolo `•` é o marcador de lista: o Guia é o que conduz o dia.

Irmãos: G/inga (corpo: treino, hidratação e sono), G)omo (nutrição: dieta e suplementação), G+iro (finanças), G_rifo (conhecimento) e G*alera (reuniões e jogos).

## Princípios

- **Simples primeiro.** Cada versão entrega pouco e bem feito; o próximo passo só começa depois do anterior validado.
- **Os dados são da pessoa.** Ficam no Google Drive dela ou no próprio aparelho. Não existe servidor nosso.
- **Funciona sem internet.** Tudo é salvo no aparelho e sobe para o Drive quando der.

## Situação atual (1.32.0)

| Pronto | Ainda não |
| --- | --- |
| Início do Gênese: o dia, os últimos 7 dias e as áreas da vida | Missões, hábitos, conquistas e jornadas |
| Estrutura das metas (aba Metas, parte do dia, conferência) | Conteúdo da tela Jogos (G*alera), que já existe vazia |
| Perfil com registros por data (fora da tela), IMC com a faixa; apelido na saudação | |
| G/inga: Hidratação, com metas mínima e recomendada pelo peso, Sono, com meta pela idade, e Treino, com exercícios, programas e calorias estimadas. G)omo: Suplementação, com estoque, e Nutrição, com refeições, alimentos por categoria, metas de proteína, fibra e calorias (valor, gasto médio ou déficit) e limites de açúcar, carboidrato e gordura, e Marmitas, com estoque | |
| G+iro: contas, cartões, lançamentos, faturas, investimentos, empréstimos, contas fixas, limites de gasto e análise ([giro.md](giro.md)) | |
| G_rifo: Repositório, com os grifos, as coleções e a busca do app G_rifo, e Biblioteca, com livros, leitura e metas de páginas por dia, semana ou mês | |
| XP, níveis e histórico, na aba Game do Painel | |
| Agenda, no G•uia, com tarefas, metas, lembretes e reuniões; Reuniões, no G*alera | |
| Painel: resultados, metas e XP da semana ou de 4 semanas | |
| Entrar com Google ou sem conta, trocar a forma de acesso | Avisos no horário |
| Tarefas (uma vez, diária, semanal, mensal) com prioridade, em tela própria | Listas ou etiquetas |
| Seletor de dia em Tarefas e Lembretes (passado e futuro; dá para adiantar) | |
| Lembretes (uma vez) em tela própria, com despertador (com título) no iPhone pelo Atalhos | |
| Aviso quando o foco Sono liga ou desliga (ainda sem teste no iPhone) | |
| Backup `.json` com conferência e restauração nas duas formas de entrar, offline, aviso de nova versão | |

## Regras combinadas

- Hora é opcional; o formulário já vem com **08:00**.
- Tarefa não feita no dia **não some**: aparece em *Não cumpridas* (últimos 7 dias) e pode ser marcada depois.
- Lembretes e tarefas ficam em **telas separadas**, no menu do G•uia. O app abre no Início do Gênese.
- Prioridade das tarefas: urgente, alta, média (padrão), baixa; as listas vêm da mais urgente para a menos.
- Na tarefa semanal dá para escolher mais de um dia; na mensal, dia 31 em mês curto cai no último dia.

## Próximos passos (rascunho, combinado passo a passo)

1. **Avisos pelo Google Agenda** (decidido em 18/12/2026): no modo Google, o Guia cria e atualiza eventos com alerta no Google Agenda da pessoa, incluindo a repetição das tarefas. Pede a permissão do Agenda. O modo sem conta continua sem avisos.
2. Depois: listas ou etiquetas.
