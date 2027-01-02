# Dados

## Planilha "Gênese - Dados" (modo Google)

Até a 1.17.0 se chamava "Guia - dados". Na primeira sincronização da 1.18.0, o app troca o nome da planilha que já existe: o id, as abas e as linhas continuam os mesmos. Ao entrar num aparelho novo, procura pelo nome novo e, se não achar, pelo antigo. Se a pessoa deu outro nome à planilha, ele é respeitado. Um aparelho que entre no Google ainda na versão anterior pode criar outra "Guia - dados"; quando ele atualiza, o que gravou passa para a "Gênese - Dados" e a outra fica no Drive, sem uso.

Criada pelo app no Drive da pessoa, com a permissão `drive.file` (o app só enxerga os arquivos que ele mesmo criou). As abas vêm de `TABELAS` no `app.js`; as que faltarem são criadas na próxima sincronização.

| Aba | Colunas | Desde |
| --- | --- | --- |
| `Lembretes` | id, titulo, dia, hora, obs, feito_em, registrado_em, despertador | 0.2.0 (despertador: 0.3.0) |
| `Tarefas` | id, titulo, frequencia, dias_semana, dia_mes, hora, obs, inicio, ativa, registrado_em, prioridade, data | 0.2.0 (prioridade: 0.3.0; data: 0.4.0) |
| `Conclusoes` | id, tarefa_id, dia, registrado_em | 0.2.0 |
| `Metas` | id, titulo, modulo, fonte, tipo, periodo, alvo, unidade, dias_semana, inicio, fim, seguinte, registrado_em, medida, filtro, sentido | 1.3.0 (as três últimas: 1.27.0) |
| `Agua` | id, dia, quantidade_ml, registrado_em | 1.6.0 |
| `Sono` | id, dia, deitou, acordou, minutos, nota, despertares, nota_relogio, obs, registrado_em | 1.11.0 |
| `Perfil` | id, dia, nome, apelido, sexo, nascimento, peso_kg, altura_cm, tempo_treino, condicionamento, massa_gorda_kg, massa_magra_kg, registrado_em, massa_muscular_kg | 1.8.0 (massa_muscular_kg: 1.10.0) |
| `Suplementos` | id, nome, dose, unidade, avisar_dias, registrado_em | 1.9.0 |
| `SuplementosDia` | id, suplemento_id, dia, quantidade, registrado_em | 1.9.0 |
| `EstoqueSuplementos` | id, suplemento_id, tipo, quantidade, registrado_em | 1.9.0 |
| `Alimentos` | id, nome, grupo, porcao_g, kcal, proteina_g, carbo_g, acucar_g, acucar_add_g, gordura_g, fibra_g, medida, medida_g, fonte, registrado_em, favorito | 1.25.0 (favorito: 1.32.0) |
| `Refeicoes` | id, dia, refeicao, alimento_id, alimento, gramas, kcal, proteina_g, carbo_g, acucar_g, acucar_add_g, gordura_g, fibra_g, registrado_em, marmitas | 1.25.0 (marmitas: 1.32.0) |
| `Marmitas` | id, nome, avisar_em, registrado_em | 1.32.0 |
| `MarmitasItens` | id, marmita_id, ordem, alimento_id, alimento, gramas, kcal, proteina_g, carbo_g, acucar_g, acucar_add_g, gordura_g, fibra_g, registrado_em | 1.32.0 |
| `EstoqueMarmitas` | id, marmita_id, tipo, quantidade, registrado_em | 1.32.0 |
| `Livros` | id, titulo, autor, paginas, pagina_inicial, situacao, registrado_em | 1.16.0 |
| `Leituras` | id, livro_id, dia, tipo, pagina, registrado_em | 1.16.0 |
| `Grifos` | id, tipo, titulo, texto, fonte_id, fonte, pagina, link, colecao_id, colecao, tags, favorito, criado_em, registrado_em, pasta_id, pasta | 1.17.0 |
| `Fontes` | id, titulo, tipo, autor, link, registrado_em | 1.17.0 |
| `Colecoes` | id, nome, registrado_em, icone | 1.17.0 |
| `Pastas` | id, nome, colecao_id, icone, registrado_em | 1.17.0 |
| `Exercicios` | id, nome, grupo, equipamento, obs, registrado_em, variacao, nivel, pegada, favorito, acessorio, secundarios, mede | 1.19.0 (variacao em diante: 1.21.0; acessorio em diante: 1.26.0) |
| `MeusTreinos` | id, nome, atividade, minutos, obs, registrado_em, minutos_max | 1.19.0 (minutos_max: 1.24.0) |
| `Treinos` | id, dia, nome, atividade, minutos, esforco, kcal_ativas, kcal_totais, kcal_estimada, distancia_km, hora, local, fc_media, obs, modelo_id, plano_id, registrado_em, kcal_por | 1.19.0 (kcal_por: 1.21.0) |
| `TreinosExercicios` | id, pai_id, item, ordem, exercicio_id, exercicio, grupo, tipo_serie, series, repeticoes, carga_kg, registrado_em, repeticoes_max, medida, lado, descanso, obs | 1.19.0 (repeticoes_max em diante: 1.24.0) |
| `Programas` | id, nome, duracao, registrado_em, ritmos, conta_de, inicio, semanas | 1.19.0 (ritmos em diante: 1.24.0; inicio e semanas: 1.30.0) |
| `ProgramasTreinos` | id, programa_id, dia_n, ordem, treino_id, registrado_em | 1.19.0 |
| `TreinosPlanejados` | id, dia, modelo_id, nome, programa_id, programa, registrado_em, ritmo, adiado_de, pulado | 1.19.0 (ritmo: 1.24.0; adiado_de e pulado: 1.27.0) |
| `Contas` | id, apelido, banco, agencia, conta, registrado_em, saldo_inicial, saldo_desde, tipo | 1.23.0 |
| `Cartoes` | id, apelido, bandeira, final, vencimento, registrado_em, conta_id | 1.23.0 |
| `Categorias` | id, nome, tipo, registrado_em | 1.23.0 |
| `Lancamentos` | id, dia, tipo, descricao, valor, categoria_id, categoria, meio, conta_id, cartao_id, meio_nome, obs, registrado_em, status, pago_em, valor_previsto, fatura, compra_id, parcela, parcelas, serie_id, natureza, destino_id, financiamento_id, tags, descricao_banco, juros | 1.23.0 |
| `Faturas` | id, cartao_id, mes, status, valor_fechado, valor_banco, fechada_em, valor_pago, conta_id, pago_em, registrado_em, restante, modo_restante | 1.23.0 |
| `Financiamentos` | id, nome, tipo, credor, saldo_inicial, saldo_desde, parcela_inicial, parcelas, valor_parcela, vencimento, conta_id, registrado_em | 1.23.0 |
| `Reunioes` | id, titulo, tipo, dia, hora, hora_fim, local, pessoas, obs, repete, repete_ate, pular, registrado_em | 1.22.0 |
| `Evolucao` | id, tipo, modulo, ref, dia, motivo, xp, regra, situacao, registrado_em, nota | 1.2.0 |
| `Preferencias` | id, chave, valor, registrado_em | 0.1.0 |

> **Regra:** a planilha é lida pela **posição** das colunas. Coluna nova entra sempre **no fim** da aba, nunca no meio.

- **Lembretes:** `dia` (AAAA-MM-DD) e `hora` (HH:MM) podem ficar vazios. `feito_em` vazio = pendente; preenchido = data e hora em que foi concluído. `despertador` = `sim` ou `nao` (veja [despertador.md](despertador.md)).
- **Tarefas:** `frequencia` = `unica` (uma vez, no dia `data`), `diaria`, `semanal` ou `mensal`. Semanal usa `dias_semana` (ex.: `1,4` = segunda e quinta; 0 = domingo). Mensal usa `dia_mes` (1 a 31; em mês sem esse dia, vale o último). `inicio` = dia em que a tarefa foi criada (antes dele não há "não cumprida"). `ativa` = `sim` ou `nao` (pausada). `prioridade` = `urgente`, `alta`, `media` ou `baixa` (vazio conta como `media`).
- **Conclusoes:** uma linha por tarefa feita num dia, com `id` = `tarefa_id@dia`. Ocorrência sem conclusão depois que o dia passou = não cumprida. Conclusão num dia futuro = tarefa adiantada. Apagar a tarefa apaga as conclusões dela.
- **Metas:** `fonte` diz qual registro do módulo conta para a meta e de qual módulo ela é; `modulo` é só o de quando foi criada. `tipo` = `tempo` (alvo em minutos), `quantidade` ou `feito`. `periodo` = `dia`, `semana` (segunda a domingo) ou `mes` (desde a 1.16.0). `dias_semana` vazio = todos. `fim` vazio = em andamento. Mudar o alvo encerra a versão antiga e cria outra (`seguinte` = id dela), para o passado não mudar. As tarefas geradas não são gravadas: são calculadas na hora. Veja [metas.md](metas.md).
- **Agua:** uma linha por registro de água; o total do dia é a soma. Não tem ligação com a planilha do app G/inga.
- **Sono:** uma linha por noite, com `id` = `sono@dia` e `dia` = o dia em que a pessoa acordou. `deitou` e `acordou` (HH:MM) são opcionais. `minutos` = quanto dormiu, calculado pelos horários ou digitado. `nota` = 1 (muito ruim) a 5 (muito boa). `nota_relogio` = 0 a 100. Campo não informado fica vazio.
- **Perfil:** uma foto completa dos dados por dia em que algo mudou, com `id` = `perfil@dia`. Salvar de novo no mesmo dia corrige a linha. Vale a mais recente; para um dia passado, a última até ele. As linhas antigas não aparecem no app: ficam para avaliar a evolução. A idade sai de `nascimento` e o IMC, de `peso_kg` e `altura_cm`. Campo não informado fica vazio. `massa_muscular_kg` é a massa muscular esquelética, digitada pela pessoa. `massa_magra_kg` não é mais pedida desde a 1.10.0: guarda o que já tinha sido registrado e só aparece no histórico.
- **Suplementos:** `dose` = quanto por dia, em `unidade`. Os dias da semana ficam na meta do suplemento (`fonte` = `ginga.suplemento.<id>`, nome mantido desde quando eram do G/inga); sem meta em andamento, ele está parado.
- **SuplementosDia:** uma linha por suplemento tomado num dia, com `id` = `suplemento_id@dia`. `quantidade` = a dose naquele dia.
- **EstoqueSuplementos:** `tipo` = `definir` (contagem) ou `adicionar` (compra). O que resta não é gravado: é a última contagem, mais as compras, menos as doses marcadas depois dela. Dose de um dia anterior à contagem não desconta.
- **Alimentos:** só os da pessoa. Os valores são para `porcao_g` gramas; `medida` e `medida_g` = medida caseira e quantos gramas ela tem. A tabela pronta fica em `modulos/gomo-alimentos.js`; uma linha com `id` `base-ali-…` é a mudança da pessoa num alimento dela, e apagar a linha volta ao original.
- **Refeicoes:** uma linha por alimento comido. Os nutrientes são os daquela quantidade e ficam gravados: mudar o alimento depois não muda o passado. `acucar_add_g` vazio = não se sabe. Marmita comida é uma linha só: `alimento_id` é o id da marmita e `marmitas`, quantas.
- **Marmitas:** `MarmitasItens` = os alimentos de uma marmita. `EstoqueMarmitas` funciona como `EstoqueSuplementos`, e o que sai é a coluna `marmitas` de `Refeicoes`. `avisar_em` = com quantas restantes avisar.
- **Livros:** `pagina_inicial` = onde a pessoa já estava ao cadastrar; não conta como leitura (num livro cadastrado como "Já li", é a última página). `situacao` = `quero`, `lendo` ou `parado`. Lido não é gravado: é quem chegou à última página.
- **Leituras:** uma linha por marcação. `pagina` = onde a pessoa parou; `tipo` = `leitura` ou `recomeco` (ler de novo, volta à página 0). As páginas lidas não são gravadas: são a diferença para a marcação anterior do mesmo livro. Apagar uma marcação do meio passa as páginas dela para a seguinte. Não tem ligação com a planilha do app G_rifo.
- **Grifos, Fontes, Colecoes e Pastas:** as mesmas colunas do app G_rifo, explicadas em [repositorio.md](repositorio.md).
- **Exercicios, MeusTreinos, Treinos, TreinosExercicios, Programas, ProgramasTreinos e TreinosPlanejados:** veja [treino.md](treino.md). Não têm ligação com a planilha do app G/inga.
- **Contas, Cartoes, Categorias, Lancamentos, Faturas e Financiamentos:** as mesmas colunas do app G+iro, explicadas em [giro.md](giro.md). Não têm ligação com a planilha dele.
- **Fixas e Orcamentos** (desde a 1.28.0): contas fixas e limites de gasto do G+iro. Não existem no app G+iro. Regras em [giro.md](giro.md).
- **Reunioes:** `tipo` = texto livre. `repete` = vazio, `semanal`, `quinzenal`, `mensal` ou `anual`, contado a partir de `dia`; `repete_ate` vazio = sem fim; `pular` = dias cancelados, separados por vírgula. `hora_fim` antes de `hora` = termina no dia seguinte. Veja [agenda.md](agenda.md).
- **Evolucao:** histórico de XP e níveis, uma linha por ação reconhecida. `id` = `tipo:ref`, montado a partir do registro de origem (a mesma ação não conta duas vezes). `situacao` = `vale` ou `desfeito` (só `vale` soma). `nota` explica quando o XP foi zero ou menor: `limite do dia`, `marcada com atraso`, `já pontuou`. As linhas `nivel.alcancado:N` guardam o dia em que o nível chegou e, em `ref`, o XP que ele exigia.

`Preferencias` é chave/valor: vale a linha mais recente de cada chave. Hoje guarda `giro_base_categorias` (as categorias prontas do G+iro já foram criadas), `giro_ultima_conta`, `giro_ultimo_cartao` e `giro_ultimo_invest` (sugestões dos formulários), `base_colecoes` (as coleções prontas do Repositório já foram criadas), `boas_vindas` (quando a pessoa passou pela tela de boas-vindas), `agua_meta` (`auto` = a meta de água segue a recomendada; `minha` = a pessoa escolheu o valor), `sono_meta` (igual, para a meta de sono), `treino_kcal` (`estimar` ou `relogio`, a última escolha ao registrar um treino), `treino_kcal_por` (`tempo`, `exercicios` ou `tempo+exercicios`, idem), `ficha_nomes` (nomes de exercício da ficha padrão já associados a um do cadastro, em JSON) e `peso_kg` (peso informado até a 1.6.0, usado só enquanto o Perfil não tem peso).

## Chaves no aparelho (localStorage)

Os apps da família moram no mesmo endereço (`apps-fgf.github.io`) e dividem o mesmo `localStorage`, por isso **toda chave do G•uia começa com `guia-`**.

| Chave | O que guarda |
| --- | --- |
| `guia-sessao` | Forma de acesso atual |
| `guia-locais` | Usuários sem conta deste aparelho (nome, sal e resumo do PIN, nunca o PIN) |
| `guia-local-<id>` | Dados de cada usuário sem conta |
| `guia-dados` | Cópia dos dados do modo Google, com a fila de pendências |
| `guia-token`, `guia-conta`, `guia-planilha` | Acesso ao Google e planilha em uso |
| `guia-secao`, `guia-sinc`, `guia-backup-<id>`, `guia-migrar` | Última tela, última sincronização, último backup e troca de acesso em andamento |

## Backup

- **`.json` (backup completo, nas duas formas de entrar):** `app: "Guia"`, `formato: 2`, `versao`, `criado_em`, `nome`, `contagem` (registros por aba), `conferencia` (SHA-256 de `dados`) e `dados` (uma lista por aba). Restaura no Perfil ou, para criar um usuário sem conta, na tela de entrar. O formato 1 (até a 0.4.1) continua aceito. O arquivo não tem senha.
- **Nomes dos arquivos:** `Gênese - Dados - backup AAAA-MM-DD.json` e `Gênese - Dados AAAA-MM-DD.csv`. O nome do arquivo não importa para restaurar.
- **`.csv`:** cópia separada por `;` para abrir no Excel. Não serve para restaurar.
- **Restaurar no Google:** o app sincroniza, compara por `id` e coloca na fila só o que muda. O resto da planilha não é tocado.

## Importar de um backup

Perfil › Backup. Junta o arquivo aos dados de agora (`nucleo/importar.js`); "Restaurar backup" troca tudo. Aceita o backup do Gênese (`.json` ou `.csv`), o do app G/inga e o do app G+iro (`.json`, ou o `.csv` de quem usa com Google) e o do app G_rifo (`.json` ou `.csv`).

- Compara por `id`: entra o que falta e, no que existe nos dois, vale o `registrado_em` mais recente. Importar de novo não repete.
- O que foi apagado depois do backup volta. Nada que só existe aqui é apagado.
- Exercício com o mesmo nome e nada diferente (equipamento, variação, pegada), ou alimento ou suplemento com o mesmo nome e a mesma medida, não se repete: os registros passam para o daqui.
- As séries de um treino e os dias de um programa entram junto com ele, inteiros.
- Meta em andamento para a mesma coisa e escolhas em `Preferencias`: ficam as daqui.

Do app G/inga:

- Entram refeições, alimentos, água, treinos, treinos salvos, exercícios, suplementos, doses, estoque, sono e perfil. Dos exercícios e suplementos que já vêm prontos nele, só os usados ou favoritos.
- Água de um dia que já tem água aqui, e treino de um dia que já tem a mesma atividade aqui, ficam de fora, para não contar duas vezes.
- Perfil só entra em dias sem perfil aqui. O nascimento não vem: lá só há a idade.
- Suplementos entram parados, sem criar tarefas. Doses do mesmo dia viram uma marcação só.
- Refeições de um dia que já tem refeição aqui ficam de fora. Dos alimentos que já vêm prontos nele, só entram os que a pessoa mudou.
- Ficam de fora bebidas alcoólicas e metas.
