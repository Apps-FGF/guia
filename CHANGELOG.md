# Changelog

Todas as mudanças do G•uia, por versão. A versão aparece no Perfil e no nome do cache do `sw.js`.

## 0.2.0 · 18/12/2026

Lembretes e tarefas que se repetem.

- **Lembretes:** algo que acontece uma vez. Título, data e hora (opcionais; a hora já vem com 08:00) e observação. Concluir, desfazer, editar e apagar.
- **Tarefas:** o que se repete. Diária, semanal (um ou mais dias da semana) ou mensal (dia do mês; dia 31 em mês curto cai no último dia). Hora opcional (08:00 por padrão), observação e pausa.
- **Início:** grupos *Não cumpridos* (tarefas dos últimos 7 dias que passaram sem ser feitas e lembretes de dias passados), *Hoje* (pendentes primeiro, por hora; feitos riscados no fim), *Próximos* (tarefas semanais e mensais dos próximos 7 dias e todos os lembretes futuros, por dia) e *Sem data*. O que já passou da hora fica em Rubi.
- Concluir uma tarefa vale só para aquele dia; dá para marcar uma não cumprida depois.
- Tela **Tarefas** no menu, para criar, editar, pausar e apagar.
- Tela **Concluídos** (link no fim do Início) com os 50 lembretes concluídos mais recentes.
- Novas abas na planilha: `Lembretes`, `Tarefas` e `Conclusoes` (criadas sozinhas na próxima sincronização).

## 0.1.0 · 18/12/2026

Primeira versão: a base, ainda sem lembretes.

- Base copiada do G+iro 0.1.0 (que veio do G/inga): PWA sem build, entrar com Google (planilha "Guia - dados" no Drive, só `drive.file`) ou sem conta (nome + PIN no aparelho), troca da forma de acesso, funcionamento offline com fila de sincronização, backup (.csv no Google, .json sem conta), aviso de nova versão.
- Removido tudo de finanças (contas, cartões, categorias, lançamentos) e os estilos que sobraram do G/inga.
- Marca G•uia: Rubi `#A82C3C` nos botões e `#E0606C` em textos e ícones, ícone do G com o ponto Rubi e o check, wordmark G•uia.
- Início com o estado vazio "Seus lembretes vão aparecer aqui"; menu com Início e Perfil.
- Boas-vindas falando de lembretes.
- Política de privacidade e termos de uso do G•uia.
- Documentação em `docs/`.
