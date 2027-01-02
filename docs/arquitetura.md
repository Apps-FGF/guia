# Arquitetura

Mesma base do G/inga e do G+iro. Sem build: os arquivos do branch `gh-pages` são exatamente o que o GitHub Pages publica.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `index.html` | Telas (entrar, boas-vindas, Tarefas do dia, Lembretes, Todas as tarefas, Concluídos, Perfil), folha que sobe de baixo e os ícones em `<symbol>` |
| `nucleo/dados.js` | Abas da planilha (`TABELAS`), utilidades, sessão, cópia no aparelho e fila |
| `nucleo/importar.js` | Importar de um backup: lê o arquivo, converte os dos outros apps, compara e junta |
| `nucleo/drive.js` | Login, planilha e sincronização. Único arquivo que conversa com o Google |
| `nucleo/telas.js` | Status, menu, troca de tela (`SECOES`) e a folha |
| `nucleo/inicio.js` | Início do Gênese: junta o dia de todos os módulos, sem conhecer nenhum por dentro |
| `nucleo/painel.js` | Painel: resultados, metas e XP no período (veja [painel.md](painel.md)). Só lê |
| `nucleo/evolucao.js` | XP, níveis e histórico (veja [evolucao.md](evolucao.md)). Não mexe na tela |
| `nucleo/metas.js`, `nucleo/metas-tela.js` | Metas: contas e telas (veja [metas.md](metas.md)) |
| `nucleo/perfil.js` | Dados da pessoa, com registros por data (aba `Perfil`), o IMC e a parte deles na tela Perfil |
| `nucleo/fontes.js` | Regras das metas e do IMC, com os estudos (veja [fontes.md](fontes.md)) |
| `nucleo/avisos.js` | Avisos: permissão, inscrição do aparelho e a folha no Perfil (veja [avisos.md](avisos.md)) |
| `servicos/avisos/` | Serviço de envio dos avisos, que roda no Google Apps Script (não faz parte do app) |
| `modulos/guia.js` | Módulo G•uia: tarefas, lembretes e despertador |
| `modulos/guia-evolucao.js` | O que o G•uia conta para o XP |
| `nucleo/game.js` | Aba Game do Painel: nível, XP e histórico, e o nível no topo do Início |
| `modulos/guia-agenda.js` | Agenda, no G•uia: junta tudo o que tem data (veja [agenda.md](agenda.md)). Só lê |
| `modulos/ginga.js` | Módulo G/inga: Hidratação e a apresentação do módulo |
| `modulos/ginga-sono.js` | Sono, no G/inga: noites, nota e meta pela idade |
| `modulos/ginga-treino.js` | Treino, no G/inga: registrar e validar o treino do dia (veja [treino.md](treino.md)) |
| `modulos/ginga-treino-cadastro.js` | Exercícios, treinos salvos e programas |
| `modulos/ginga-sugestao.js` | Grupo e equipamento sugeridos pelo nome do exercício |
| `modulos/ginga-ficha.js` | Ficha padrão: a planilha que vira exercícios e treinos salvos |
| `modelos/` | O modelo da ficha (.xlsx) e o `gerar.py`, que o cria |
| `nucleo/planilha.js` | Lê .xlsx e .csv no aparelho, sem biblioteca |
| `modulos/ginga-calorias.js` | Estimativa de calorias e adicional de água dos treinos |
| `modulos/giro.js` | Módulo G+iro: apresentação, Resumo e Lançamentos (veja [giro.md](giro.md)) |
| `modulos/giro-cadastro.js` | Contas, cartões, categorias, tags e as contas de saldo e fatura |
| `modulos/giro-lancar.js` | Formulários: despesa, receita, cartão, investimento, empréstimos e o atalho do iPhone |
| `modulos/giro-planejar.js` | Contas fixas, limites de gasto, transferência e ajuste de saldo |
| `modulos/giro-analise.js` | Tela Análise, previsão de saldo, patrimônio e a busca em Lançamentos |
| `modulos/giro-faturas.js`, `modulos/giro-importar.js` | Faturas do cartão e a leitura do PDF |
| `vendor/pdfjs/` | pdf.js, da Mozilla, sem alterações. Só baixa quando a pessoa importa um PDF, e aí fica guardado |
| `modulos/gomo.js` | Módulo G)omo: suplementos e estoque. Até a 1.12.0 era a Nutrição do G/inga |
| `modulos/gomo-alimentos.js` | Tabela de alimentos pronta, cadastro da pessoa e a busca |
| `modulos/gomo-nutricao.js` | Nutrição: refeições do dia, gasto estimado e metas de proteína, fibra e calorias |
| `modulos/gomo-marmitas.js` | Marmitas: cadastro com os alimentos, estoque e "Comer" |
| `modulos/grifo.js` | Apresentação do módulo G_rifo: junta os submódulos (`SUBMODULOS_GRIFO`) |
| `modulos/grifo-repositorio.js` | Repositório, no G_rifo: o que era o app G_rifo (veja [repositorio.md](repositorio.md)) |
| `modulos/grifo-texto.js` | Editor de texto dos grifos e conversão Markdown ↔ HTML, igual ao do app G_rifo |
| `modulos/grifo-biblioteca.js` | Biblioteca, no G_rifo: livros, leitura e metas de páginas |
| `modulos/galera.js` | Apresentação do módulo G*alera: Reuniões e a tela Jogos, ainda vazia |
| `modulos/galera-reunioes.js` | Reuniões, no G*alera (veja [agenda.md](agenda.md)) |
| `app.js` | Perfil, backup na tela, entrada sem conta, troca de acesso e início |
| `nucleo/backup.js` | Monta, confere e compara o backup `.json` (sem tela e sem Google) |
| `styles.css` | Tema escuro da família com o Rubi do G•uia |
| `config.js` | ID do cliente Google e link do iCloud do atalho do despertador (`window.GUIA_CONFIG`) |
| `sw.js` | Service worker (offline). O nome do `CACHE` muda a cada versão |
| `manifest.webmanifest`, `icons/`, `fonts/` | Instalação na tela de início, ícone e fonte Jost |
| `privacidade.html`, `termos.html` | Páginas exigidas pela tela de consentimento do Google |
| `docs/` | Esta documentação |

## Como o código é organizado

Os arquivos dividem as mesmas variáveis e são carregados na ordem do `index.html`. Cada um é dividido por comentários `// ---------- Seção ----------`:

1. **Estrutura da planilha:** `TABELAS` (abas e colunas) e `CHAVES` (nome da lista no aparelho).
2. **Utilidades:** datas, ids, `guardar` (localStorage com JSON), `avisar`.
3. **Sessão:** `{ modo: 'google' }` ou `{ modo: 'local', id }`.
4. **Dados no aparelho:** `estado` com uma lista por aba e a `fila` de pendências. `registrar(tabela, item)` grava e põe na fila; `remover(tabela, id)` apaga.
5. **Google:** login por redirecionamento (token no `#` do endereço), criação da planilha "Gênese - Dados", envio da fila e download de tudo.
6. **Telas:** `SECOES` define título, ícone, tela pai e módulo; `MODULOS` é a lista de módulos; `irPara(nome)` troca de tela; `desenhar()` redesenha a tela atual.
7. **Lembretes e tarefas:** `tarefaNoDia(t, dia)` diz se a tarefa cai num dia; formulários `abrirLembrete` e `abrirTarefa`; `desenharTarefasDoDia` monta as tarefas do dia, `desenharLembretes` os lembretes, `desenharTarefas` a lista de todas as tarefas e `desenharConcluidos` os lembretes feitos. `criarAlarme` abre o atalho do despertador. `diaTela` guarda o dia aberto em cada tela e `desenharSeletorDia` desenha o ‹ data ›. Constantes no topo da seção: `HORA_PADRAO`, `DIAS_NAO_CUMPRIDAS`, `DIAS_PROXIMOS`.
8. **Perfil, backup, modo sem conta, troca de acesso, boas-vindas e início.**

## Como os dados andam

- Cada item é uma linha da aba, identificada pelo `id`. `registrar` acrescenta a linha; `remover` apaga a linha da planilha; editar = apagar e incluir de novo com o mesmo `id` (`substituirVarios`).
- No modo Google, cada mudança entra na `fila`. Sem internet, a fila espera; ao voltar, `sincronizar()` envia a fila e baixa tudo de novo da planilha.
- No modo sem conta não há fila: o `estado` inteiro fica no localStorage.

## Como criar um módulo

1. Adicione a aba em `TABELAS` e em `CHAVES` (coluna nova em aba que já existe vai sempre no fim) (e em `NUMEROS`/`TEXTOS`, se tiver colunas de número). O app cria a aba nas planilhas que já existem na próxima sincronização.
2. Crie o bloco da tela em `index.html` (`<div data-secao="...">`) . O menu do módulo sai de `telas`, em `MODULOS` (até 4 telas); não mexa no `<nav>`.
3. Registre a tela em `SECOES` e chame o desenho dela em `desenhar()`.
4. Apresente o módulo ao Início com `MODULOS.push({...})` (campos no topo de `nucleo/inicio.js`) e crie a classe `cor-<id>` no `styles.css`. No `index.html`, crie os ícones `#i-<icone>` (completo) e `#i-so-<id>` (só o símbolo, para o Início).
5. Declare as metas possíveis do módulo no campo `metas` (veja [metas.md](metas.md)) e o que vale XP (veja [evolucao.md](evolucao.md)).
6. Se o módulo tem compromissos com data, entregue-os à Agenda no campo `agenda` (veja [agenda.md](agenda.md)).
7. Documente a aba em [dados.md](dados.md) e a versão no [CHANGELOG](../CHANGELOG.md).
