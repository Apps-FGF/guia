# Changelog

Todas as mudanças do Gênese (até a 0.6.0, G•uia), por versão. A versão aparece no Perfil e no nome do cache do `sw.js`.

## 1.32.0 · 02/01/2027

**Alimentos por categoria, marmitas com estoque e a nova meta de calorias**, no G)omo.

- **Alimentos:** divididos por categoria, com filtros no alto da lista e estrela de favorito, como nos exercícios. Vale na lista de alimentos e ao registrar uma refeição.
- **Marmitas:** tela nova. Monte a marmita com os alimentos dela e diga quantas fez. Se pesou tudo junto, o app divide pela quantidade de marmitas.
- **Estoque de marmitas:** "Comer" registra a refeição e desconta uma. Apagar a refeição devolve. O app avisa quando restam poucas.
- **Meta de calorias**, de três jeitos: o seu valor, o seu gasto médio dos últimos 28 dias ou um déficit. No déficit, o máximo do dia sobe com os treinos registrados.
- Mudar o tipo da meta vale de hoje em diante. Os dias que passaram ficam como estavam.
- Três abas novas na planilha (`Marmitas`, `MarmitasItens` e `EstoqueMarmitas`) e uma coluna nova no fim de `Alimentos` e de `Refeicoes`.

## 1.31.0 · 02/01/2027

**Cores dos módulos na Agenda**, no G•uia.

- **Anel colorido em cada dia**, no mês e na semana: treino em verde, finanças em amarelo, reuniões em lilás, tarefas e lembretes em vermelho. Com mais de um no mesmo dia, o anel se divide.
- **Cor forte é feito, cor apagada é previsto.**
- Na lista do dia, uma barra na cor do módulo. Embaixo do calendário, a legenda.
- Tarefas de todo dia e metas ficam só na lista. Na semana, o anel deixa de mostrar a porcentagem do dia, que continua no Início.

## 1.30.0 · 02/01/2027

**Programa ativo ao salvar, com os dias que já passaram**, no Treino.

- **Começo antes de hoje:** os treinos dos dias que passaram também entram, para você validar.
- Programa que já estava ativo: em Programas, toque em "Incluir" e diga quando ele começou. O que já entrou não muda.
- **Uma tela só:** salvar o programa já o ativa e põe os treinos nos dias. Também dá para só salvar, ou ativar com um toque na lista.
- **Depois da ficha**, o programa abre com os treinos já nos dias. Você confere e salva.
- Mudar um programa ativo refaz só os dias diferentes, sem precisar aplicar de novo.
- Duas colunas novas no fim de `Programas`.

## 1.29.0 · 02/01/2027

**Metas de "no máximo" na Nutrição**, no G)omo.

- **Calorias, carboidrato e gordura:** no máximo ou chegar a um valor por dia. **Açúcar adicionado:** no máximo.
- Carboidrato, gordura e açúcar podem valer só para as refeições que você escolher, como o jantar.
- A meta de calorias mostra o seu gasto estimado como referência, e a de açúcar já sugere um limite pela recomendação da OMS.
- O limite só é cumprido quando o dia termina, e só se você registrou alguma refeição.

## 1.28.0 · 02/01/2027

**G+iro mais completo.** O que já existe continua igual.

- **Contas fixas:** aluguel, internet, assinaturas, salário. Cadastre uma vez, na conta ou no cartão, e os próximos meses ficam previstos. Repete todo mês ou a cada 2, 3, 6 ou 12 meses, e dá para tirar um mês só.
- **Limites de gasto:** um teto por categoria e um para o mês todo. O app mostra quanto resta e avisa quando um lançamento passa do limite.
- **Análise**, tela nova: entradas e gastos de 6 meses, cada categoria comparada com a média dela, como o saldo deve ficar até três meses à frente e o patrimônio.
- **Transferência** entre contas, sem contar como gasto.
- **Ajustar saldo** pelo que o banco mostra. Na conta de investimento, a diferença entra como rendimento.
- **Busca** em Lançamentos, em todos os meses.
- **Correção:** valor digitado como `5.000` era lido como R$ 5,00. Agora é cinco mil.
- Investimento não aparece mais entre as despesas por categoria, porque não é gasto.
- Abas novas `Fixas` e `Orcamentos`, criadas sozinhas na planilha.

## 1.27.0 · 02/01/2027

**Metas separadas de tarefas**, e o Painel como central de acompanhamento.

- **Tarefas** mostra só o que você cria nela. Água, sono, suplementos, treinos do programa e contas a pagar ficam em Metas, na Agenda (com filtro próprio) e no módulo de cada um.
- **Painel em abas:** Resultados e **Game**, com nível, XP e histórico, que era a Evolução do G•uia. O lugar das medalhas já existe; as regras delas ainda serão definidas.
- **Metas sem cadastro repetido:** o cartão diz de onde veio o alvo ("calculada pelo seu peso"). Em Nova meta, o que já tem meta aparece como definido. O botão Registrar saiu.
- **Metas mais personalizáveis:** no Treino, tempo, quantidade, dias, calorias ou distância, só dos tipos que você escolher. No Sono, tempo ou nota. Na Biblioteca, páginas ou dias, por livro. No Repositório, grifos ou dias, por tipo. O núcleo também aceita metas de "no máximo", para os módulos usarem.
- **O programa de treino é uma meta pronta**, com cartão em Metas. As contas do mês também.
- **Adiar o programa:** leva o treino e os seguintes para a frente. O dia adiado continua com a meta de treinar: outro treino a cumpre, e vale 10 XP. Também dá para mudar só um treino ou pular.
- Treino que ficou para trás aparece no Início e no Treino até você resolver. Ao registrar outro treino num dia de programa, o app pergunta o que fazer com o previsto.
- Colunas novas no fim de `Metas` e de `TreinosPlanejados`. O que já existe continua igual.

## 1.26.0 · 02/01/2027

**Cadastro de exercícios mais fácil, e a ficha agora cadastra os treinos**, no Treino.

- **Sugestão pelo nome:** escreva o exercício e o app sugere o grupo e o equipamento. Você confere.
- **Equipamento** com 16 opções, e o acessório (banco, corda, tipo de barra) à parte. **Variação** em botões, conforme o grupo e o equipamento. O resto fica em "Mais detalhes".
- O **mesmo nome** vale para mais de um exercício, se o equipamento, a variação ou a pegada forem diferentes.
- Novos: músculos secundários, pegada mista, grupo Pescoço e séries por **distância**, como `20 m`.
- **Ficha de treinos:** foi para Treinos salvos, com um modelo só e menos colunas. Cadastra exercícios e treinos, e ao salvar o app oferece montar o programa.
- **Programa:** repetir um dia em outros, duplicar a semana e duplicar um treino salvo. Saiu a teimosinha (o ritmo de cada semana); os dias já aplicados com ela não mudam.
- O que já estava cadastrado continua igual, com os nomes antigos lidos como os novos. Três colunas novas em `Exercicios`. As fichas da 1.24.0 ainda abrem.

## 1.25.0 · 02/01/2027

**Nutrição**, no G)omo.

- **Refeições do dia:** escolha o alimento e a quantidade, em gramas ou na medida caseira. O app soma calorias, proteína, carboidrato, gordura, fibra e açúcar. Dá para repetir a mesma refeição de outro dia com um toque.
- **Alimentos:** 56 já vêm prontos, a mesma tabela do app G/inga (TACO e USDA). Dá para mudar os valores e cadastrar os seus pelo rótulo.
- **Calorias:** o anel compara o que você comeu com o gasto estimado do dia, que já conta os treinos.
- **Metas de proteína e fibra:** nascem sozinhas no primeiro alimento registrado, pelo peso, pela idade e pelo sexo. Os gramas de proteína por quilo são ajustáveis, e a meta acompanha o peso.
- **Importar do app G/inga** agora traz as refeições e os alimentos.
- As regras e os estudos estão no Perfil. Duas abas novas na planilha: `Alimentos` e `Refeicoes`.

## 1.24.0 · 02/01/2027

**Ficha padrão e teimosinha**, no Treino.

- **Subir uma ficha:** baixe o modelo (diário, semanal ou mensal), preencha na planilha e suba em Programas. Você confere os exercícios, associando a um do seu cadastro ou adicionando, e os treinos. O programa fica pronto.
- **Teimosinha:** ao aplicar um programa, escolha por quantas semanas repetir e o ritmo de cada uma: normal, leve, metade ou mais uma série. Dá para trocar um dia só e entrar num programa que já começou.
- **Faixa de repetições e tempo:** o treino salvo aceita `8 a 10` ou `30 a 45 s`. Ao treinar, você toca no número que fez, ou separa série por série.
- **Descanso, observação e carga de cada lado** em cada exercício do treino. O descanso entra na conta da duração pelas séries.
- Programa com 1 a 16 semanas diferentes, contado do dia do começo ou de segunda a domingo.
- Colunas novas em `MeusTreinos`, `TreinosExercicios`, `Programas` e `TreinosPlanejados`. O que já existe continua igual.

## 1.23.0 · 01/01/2027

Módulo novo: **G+iro**, de finanças. Faz o que o app G+iro faz, agora dentro do Gênese, e começa sem dados.

- **Resumo:** quanto do que entrou no mês já foi gasto, os gastos dos últimos 7 dias, o que está a pagar, o saldo de cada conta, os cartões e os empréstimos.
- **Lançamentos** por mês, com filtro por tipo, conta e tag, e as despesas por categoria.
- **Faturas** do cartão: compras parceladas, fechar conferindo com o banco, pagar inteira ou em parte e importar o PDF, que é lido no próprio aparelho.
- **Contas a pagar viram tarefa** no dia do vencimento. Pagar até o dia seguinte vale 10 XP.
- **Meta "Investir"**, por mês ou por semana.
- **Início sem rolar:** os seis módulos aparecem de uma vez. O anel e as linhas se ajustam à altura da tela.
- Seis abas novas na planilha. O app G+iro e os dados dele não são lidos nem alterados. Quem quiser trazer o histórico pode importar o backup dele, no Perfil.

## 1.22.0 · 01/01/2027

**Agenda**, no G•uia, e **Reuniões**, no G*alera.

- **Agenda:** tarefas, metas, lembretes e reuniões do dia numa lista só, na ordem da hora. Calendário por semana ou por mês, filtros, atrasados e lembretes sem data. O + cria uma tarefa, um lembrete ou uma reunião no dia aberto.
- **Reuniões:** encontros de qualquer tipo (date, happy hour, piquenique, aniversário, reunião religiosa ou o que você escrever), com dia, hora, lugar e pessoas.
- **Podem se repetir** por semana, 15 dias, mês ou ano. Dá para cancelar só um dia.
- Reunião não é tarefa: não entra na porcentagem do dia nem vale XP.
- O G*alera abre em Reuniões, e a linha dele no Início mostra a próxima. Uma aba nova na planilha (`Reunioes`).

## 1.21.0 · 01/01/2027

**Treino** mais parecido com o app G/inga.

- **Exercício** com grupo, equipamento, variação, nível, pegada, observação e favorito. Só o nome é obrigatório, e dá para preencher tudo sem sair do treino. Filtro por favoritos e por grupo.
- **Cada exercício na sua caixa**, com aquecimento e trabalho separados, ao montar e ao registrar um treino.
- **Registrar** começa por "com relógio" ou "sem relógio", mostra os campos da escolha e termina nos exercícios.
- **Calorias sem relógio** pelo tempo, pelos exercícios ou pelos dois, sem contar o mesmo tempo duas vezes.
- **Sair no meio não perde nada:** o treino volta em "Continuar", também ao editar e ao montar um treino salvo. O botão de descartar fica abaixo do formulário.
- **Água:** o formulário mostra quanto os treinos do dia somam à meta recomendada.
- O importador do app G/inga traz também variação, nível, pegada e favorito.
- O que já foi registrado continua. Colunas novas no fim das abas `Exercicios` e `Treinos`.

## 1.20.0 · 01/01/2027

- **Importar de um backup**, no Perfil, agora vale para todos os dados, e não só para os grifos. Junta o arquivo ao que você já tem, sem repetir.
- Aceita backups do Gênese, do app G/inga (água, treinos, exercícios, suplementos, sono e perfil) e do app G_rifo. Para quem usa o G/inga com Google, serve o arquivo .csv que ele baixa.
- **Antes de importar**, o app mostra o que entra, o que é atualizado e o que fica de fora.
- **Restaurar backup** também mostra a contagem dos treinos.

## 1.19.0 · 01/01/2027

**Treino**, no G/inga.

- **Cadastros:** exercícios, treinos (com séries, repetições e carga) e programas semanais ou de 4 semanas. Começa vazio, com um exemplo para quem quiser.
- **Programa nas tarefas:** escolha o dia de começar e os treinos entram nas tarefas do dia. Dá para mudar o dia, tirar um treino ou parar o programa.
- **Registrar:** só o tipo, a duração e o esforço; com os exercícios; ou validando o que estava previsto e mudando só o que foi diferente. O treino aberto não se perde se o app fechar.
- **Calorias sem relógio**, estimadas pelo tipo de treino, pelo esforço e pelos dados do Perfil.
- **Água:** os treinos do dia aumentam a meta recomendada.
- **Meta de tempo de treino**, por semana, dia ou mês. Treino do programa feito vale 10 XP.
- Sete abas novas na planilha. O app G/inga e a planilha dele não são lidos nem alterados.

## 1.18.0 · 01/01/2027

- **Planilha com o nome novo:** "Guia - dados" passa a se chamar **"Gênese - Dados"** no Google Drive. É a mesma planilha, só renomeada, na primeira sincronização.
- **Arquivos salvos no aparelho** também: `Gênese - Dados - backup (data).json` e `Gênese - Dados (data).csv`. Os backups antigos continuam servindo.
- **Importar grifos de um backup**, no Perfil: junta os grifos de um backup do Gênese ou do app G_rifo aos que já existem. Sai o "Trazer do app G_rifo" do Repositório.
- **Perfil:** o backup tem um cartão próprio, com a diferença entre restaurar e importar.

## 1.17.0 · 01/01/2027

**Repositório**, no G_rifo: o que o app G_rifo faz, agora dentro do Gênese.

- **Notas, citações, links e ideias**, com texto formatado, fontes, coleções, pastas, tags, favoritos, busca e "Para relembrar".
- **Meta "Relacionar grifos"**, por dia, semana ou mês. Cada grifo novo conta no dia em que é criado.
- **Trazer do app G_rifo:** copia o que já existe lá, da planilha no Google Drive ou do backup. O app G_rifo e os dados dele não mudam.
- Planilha: quatro abas novas (`Grifos`, `Fontes`, `Colecoes`, `Pastas`). Os backups antigos continuam servindo.

## 1.16.0 · 01/01/2027

Módulo novo: **G_rifo**, de conhecimento, com a **Biblioteca**.

- **Livros:** nome, autor e páginas, como "Quero ler", "Lendo" ou "Já li". Dá para parar, voltar e ler de novo.
- **Marcar a leitura:** diga em que página parou, e o app conta as páginas do dia. Vale também para dias que passaram.
- **Metas de páginas** por dia, semana ou mês. Elas criam a tarefa "Ler", somam todos os livros e valem XP.
- **Metas por mês**, novas no app: o que falta é dividido pelos dias que restam, como na semana. A meta do mês cumprida vale 200 XP.
- **Cadastro de metas:** "1.000" agora é lido como mil.
- Abas novas na planilha: `Livros` e `Leituras`. O app G_rifo e a planilha dele não são lidos nem alterados.

## 1.15.0 · 01/01/2027

Ícones mais limpos no Início e lugar para o que vem a seguir.

- **Início:** a linha de cada módulo mostra só o símbolo dele, maior e sem o G.
- **G/inga:** tela Treino. **G)omo:** tela Nutrição. As duas ainda vazias.
- **Módulo novo G*alera**, em lilás, com a tela Jogos ainda vazia.
- O que está vazio não muda a porcentagem do dia nem cria metas.
- Nada muda na planilha nem nos backups.

## 1.14.0 · 01/01/2027

Marca nova do Gênese: o **hexágono**.

- **Símbolo:** aro de seis lados com o G no centro, no lugar dos cinco pontos. Cada lado tem a cor de um módulo: G•uia, G)omo, G+iro, G/inga, G_rifo e G*alera.
- **Cores novas dos módulos no app:** G•uia `#D6304A`, G)omo `#F28A30` e G/inga `#2FB573`, em botões, textos, ícones e anéis.
- **Ícones do app** trocados. Ícone já instalado na tela de início pode continuar com o desenho antigo.
- Nada muda na planilha nem nos backups.

## 1.13.0 · 01/01/2027

Módulo novo: **G)omo**, de nutrição.

- **A suplementação saiu do G/inga e agora é do G)omo**, com tudo o que já estava registrado: suplementos, estoque, doses, metas e XP. A dieta entra depois.
- **G/inga** fica com Hidratação e Sono.
- **Início, Painel e Metas:** o G)omo tem a linha, a cor (laranja) e a porcentagem dele. A porcentagem do dia não muda.
- **Símbolo do Gênese com cinco pontos**, com o laranja do G)omo no centro. Ícone instalado na tela de início pode continuar com o desenho antigo.
- **Restaurar backup:** a lista de conferência mostra também as noites de sono.
- Nada muda na planilha nem nos backups; os antigos continuam servindo.

## 1.12.0 · 01/01/2027

- **IMC no Perfil**, com a faixa (ex.: sobrepeso). A partir de 60 anos valem os limites do Ministério da Saúde para essa idade.
- **Perfil sem a lista de alterações.** Os registros continuam guardados com a data, para avaliar a evolução do peso, da massa gorda, da massa muscular e do IMC.
- **Regras e estudos** (Perfil › Configurações, antes "Como as metas são calculadas"): entram a conta e a classificação do IMC.
- Nada muda na planilha nem nos backups.

## 1.11.0 · 01/01/2027

O Sono entra no G/inga, entre a Hidratação e a Nutrição.

- **Registrar a noite:** a que horas foi dormir e acordou, e o app calcula quanto dormiu. Quem tem relógio pode digitar o total dele. Se quiser, diga como foi a noite (de muito ruim a muito boa), quantas vezes acordou, a nota do relógio e uma observação.
- **Meta pela idade:** 7 a 9 horas de 18 a 64 anos e 7 a 8 a partir dos 65. A meta é o começo da faixa e aceita outro valor. Ela é criada sozinha ao salvar o Perfil ou a primeira noite, se o Perfil tiver a data de nascimento, e vale XP como as outras.
- **Noite curta:** a meta aparece logo como não cumprida, porque não dá mais para completar, e o anel mostra a parte dormida.
- **Últimos 7 dias** logo abaixo do anel, com a média de horas e da nota.
- **Estudos:** a regra do sono entra em Perfil › Configurações.
- Aba nova na planilha: `Sono`. O app G/inga e a planilha dele não são lidos nem alterados.

## 1.10.0 · 01/01/2027

Início mais limpo e massa muscular no Perfil.

- **Anel do Início:** o que está pela metade já aparece, na cor do módulo. Antes, a água só entrava no anel com a meta do dia cumprida. A porcentagem e os últimos 7 dias seguem a mesma conta.
- **Últimos 7 dias** logo abaixo do anel grande, no Início, na Hidratação e na Nutrição.
- **Início** sem a lista do que falta fazer: ficam os gráficos, os avisos de estoque e a linha de cada app. As tarefas continuam dentro de cada app.
- **Perfil:** massa muscular esquelética no lugar da massa magra. É um valor digitado, sem conta pela diferença do peso. A massa magra já registrada continua no histórico.
- Coluna nova na aba `Perfil` da planilha: `massa_muscular_kg`, no fim.

## 1.9.0 · 01/01/2027

Suplementação com estoque, na tela nova Nutrição do G/inga.

- **Suplementos:** nome, quanto por dia e em quais dias. Cada um vira uma meta diária e cria a tarefa ("Tomar creatina"), que se marca com um toque no Início, em Tarefas ou na Nutrição. Vale XP como as outras metas.
- **Estoque:** diga quanto você tem, e o app desconta cada dose marcada e calcula até que dia dá. Desmarcar devolve a dose. Dá para somar uma compra e corrigir a contagem.
- **Aviso de estoque:** aparece no Início e na Nutrição quando o que resta só dá para 7 dias. Os dias mudam em cada suplemento. Ainda não chega como aviso do iPhone.
- **Parar de tomar** guarda o histórico; dá para voltar depois.
- No Início, a parte do G/inga agora é a média entre a água e os suplementos do dia.
- Abas novas na planilha: `Suplementos`, `SuplementosDia` e `EstoqueSuplementos`. As outras não mudam.

## 1.8.0 · 01/01/2027

Perfil completo e meta de água calculada pelo peso.

- **Perfil:** nome, apelido, sexo, nascimento (o app calcula a idade), peso, altura, tempo de treino, condicionamento, massa gorda e massa magra. Cada mudança fica no histórico, com a data e a diferença.
- **Início:** a saudação usa o apelido.
- **Água:** mínima de 30 ml por quilo e recomendada de 35 ml por quilo. Ao salvar o peso, a meta é criada sozinha com a recomendada e acompanha o peso. Quem escolhe outro valor fica com ele. O adicional por treino entra com o registro de treinos.
- **Configurações, no Perfil:** como as metas são calculadas, com os estudos e links.
- Aba nova na planilha: `Perfil`.

## 1.7.0 · 01/01/2027

- **Painel:** tela nova no menu, no lugar do botão + do Início. Mostra, nesta semana ou em 4 semanas, quanto do planejado foi feito (no total e por módulo), os dias com tudo feito, o resultado de cada meta, o nível e o XP. Cada linha abre a tela do assunto.
- **Criar:** o + sai só das telas da casa. Tarefa, lembrete e água continuam no + do topo de cada tela, dentro do módulo, e as metas no botão Nova meta.
- Nada muda nos dados, na planilha nem nos backups.

## 1.6.0 · 31/12/2026

O G/inga entra no Gênese, começando só pela Hidratação.

- **Hidratação:** anel com a água do dia, seis botões para somar (de 20 ml a 1.000 ml), outra quantidade pelo +, registros do dia e os últimos 7 dias. Dá para voltar a um dia passado e completar.
- **Primeira meta de módulo:** "Beber água", por dia. O cadastro sugere a quantidade pelo peso (35 ml por quilo) e aceita outro valor. Ela vira tarefa do dia e vale XP como as outras metas.
- **Início:** o G/inga tem a linha e a cor dele. A meta de água conta na parte do G/inga, não na do G•uia.
- **Correção:** os estilos da aba Metas só apareciam em aparelhos com "Reduzir Movimento" ligado.
- Aba nova na planilha: `Agua`. O app G/inga e a planilha dele não são lidos nem alterados.

## 1.5.1 · 31/12/2026

- **Menu mais embaixo:** no iPhone, o menu desce para perto do fim da tela. O iOS deixava uma faixa vazia embaixo dele.
- O aviso de "Salvo" aparece logo acima do menu.

## 1.5.0 · 31/12/2026

- **Avisos no iPhone** (Perfil): quando o foco Sono liga ou desliga, chega um aviso, e um toque nele abre o Gênese. Usa um serviço na conta Google da própria pessoa; veja [docs/avisos.md](docs/avisos.md).
- Quem não ativar não percebe diferença. Nada muda nos dados, na planilha nem nos backups.

## 1.4.0 · 31/12/2026

Layout novo, o "Anel". É o padrão que os próximos módulos vão seguir.

- **Início:** um anel grande mostra quanto do dia já foi, com a cor de cada módulo. Embaixo, as três próximas coisas a fazer, uma linha por módulo e os últimos 7 dias em anéis pequenos. O nível fica no canto de cima e abre a Evolução.
- **Menu:** dentro de um módulo, ele mostra as telas do módulo, e o G volta ao Início. Fora dele, o botão + cria tarefa ou lembrete.
- **G•uia:** anel com o que foi feito no dia, em Tarefas e em Lembretes; o + fica no topo. As tarefas não cumpridas viram uma linha só, que abre com um toque.
- Nada muda nos dados, na planilha nem nos backups.

## 1.3.0 · 31/12/2026

Estrutura das metas. As metas de cada área entram junto com o módulo dela.

- **Aba Metas** no menu. Enquanto nenhum módulo traz metas, ela explica o que vai aparecer ali.
- **A meta cria as tarefas do dia.** Meta diária: a tarefa tem o alvo do dia. Meta semanal: o alvo é dividido pelos dias, e o que faltar num dia vai para os seguintes, até domingo. Ela só é cumprida com o alvo da semana inteira.
- **Conferência automática:** o progresso vem dos registros do módulo; não se marca meta à mão.
- **XP:** meta do dia cumprida vale 10; meta da semana, 50, fora do limite diário.
- Aba nova na planilha: `Metas`. As outras não mudam.

## 1.2.0 · 31/12/2026

- **XP e níveis:** tarefas e lembretes feitos a partir de 01/01/2027 valem XP. São oito níveis, de Iniciante a Lenda. As regras estão em [docs/evolucao.md](docs/evolucao.md).
- **Início:** nível, XP e barra de progresso logo abaixo da saudação.
- **Tela Evolução, no G•uia:** nível atual, XP de hoje e da semana, todos os níveis e o histórico, com o motivo de cada XP. Tocar numa linha abre a tarefa ou o lembrete.
- Aba nova na planilha: `Evolucao`. O app cria sozinho; as outras não mudam.

## 1.1.0 · 31/12/2026

O app passa a ser o Gênese, e o G•uia passa a ser um módulo dentro dele.

- **Início do Gênese:** saudação, anel com o que já foi feito hoje, o que ainda falta (dá para marcar ali mesmo), os últimos 7 dias e as áreas da sua vida, com atalhos para criar tarefa e lembrete. É a tela que abre com o app.
- **G•uia como módulo:** Tarefas e Lembretes ficam juntos nele, em abas no topo.
- **Menu:** Início, G•uia e Perfil, com os nomes também no celular.
- A data do topo muda sozinha na virada do dia.
- Seus dados, a planilha e os backups não mudam.

## 1.0.1 · 31/12/2026

- **App único:** saiu a tela Módulos, com os links para os outros apps. Por enquanto o Gênese tem só o G•uia; cada módulo novo entra dentro do próprio app.

## 1.0.0 · 31/12/2026 · Gênese

- **O app agora se chama Gênese**, com a marca nova: G com quatro pontos nas cores dos apps. O G•uia passa a ser o primeiro módulo e continua com a cor Rubi; as telas da casa (entrar, Módulos, Perfil) são neutras.
- **Tela Módulos:** abre o G•uia, o G/inga e o G+iro (os dois últimos ainda como apps separados). G_rifo e Galera aparecem como "Em breve".
- **Código separado** em `nucleo/` (dados, Google, telas, backup) e `modulos/guia.js`, sem mudar o que o app faz.
- **Não muda, para não perder dados:** a planilha "Guia - dados", os dados do aparelho, os backups antigos, o atalho "Guia Despertador" e o endereço do app.

## 0.6.0 · 31/12/2026

- **Tablet em pé:** a partir de 700 px de largura (antes, 820 px) o app usa o menu lateral, como no notebook.
- **Internet lenta:** o app abre pela cópia guardada no aparelho, sem esperar a rede. A versão nova é baixada por trás e o aviso "Nova versão disponível" aparece quando ela está completa.

## 0.5.0 · 31/12/2026

- **Backup que restaura, também para quem entra com Google:** o Perfil faz o backup `.json` completo nas duas formas de entrar. O `.csv` continua, para abrir no Excel.
- **Conferência do arquivo:** o backup leva a quantidade de registros por aba e um código de conferência. Arquivo alterado, incompleto ou de versão mais nova é recusado, sem mexer nos dados.
- **Restaurar com segurança:** o app mostra o que há hoje e o que há no backup, pede uma cópia dos dados atuais e só então troca. No Google, confere a planilha antes e muda só as linhas diferentes.
- Backups feitos nas versões anteriores continuam aceitos.

## 0.4.1 · 31/12/2026

Correções para não perder registros. Nenhuma tela ou coluna muda.

- **Mexer durante o envio:** marcar, editar ou apagar enquanto o app envia para o Drive não apaga mais outro registro da fila nem traz de volta o que foi desfeito.
- **Conexão que cai no meio do envio:** o app confere se a linha já chegou antes de enviar de novo. Apagar um item apaga todas as cópias dele.
- **Espaço do navegador cheio:** o app avisa que não salvou, em vez de mostrar "✓ Salvo".
- **Acesso ao Google vencido com um formulário aberto:** o app espera salvar ou fechar antes de renovar, para não perder o que foi digitado.
- **Sem internet:** atualizar este app não apaga mais a cópia offline dos outros apps da família.

## 0.4.0 · 19/12/2026

- **Seletor de dia** (‹ data ›, como no G/inga) em Tarefas e Lembretes, para o passado e para o futuro. Num dia passado dá para marcar o que ficou para trás; num dia futuro, marcar é **adiantar**. Novo lembrete ou tarefa já vem com o dia aberto na tela. "Voltar para hoje" aparece quando o dia não é hoje.
- **Tarefa "Uma vez"**: tarefa para um dia específico (com prioridade e hora), que aparece em Próximas e pode ser marcada antes do dia.
- **Alarme com o título do lembrete:** o Guia manda a hora e o título em duas linhas; o atalho "Guia Despertador" agora separa as linhas e usa o título como rótulo do alarme.
- **Instalar o atalho com um toque:** com o link do iCloud em `config.js` (`atalhoDespertador`), a ajuda mostra o botão "Instalar o atalho". Sem o link, mostra o passo a passo para montar à mão.
- Coluna nova no fim da aba `Tarefas`: `data` (dia da tarefa "Uma vez").

## 0.3.1 · 19/12/2026

- **Despertador mais simples:** o Guia manda só a hora para o atalho, que agora tem duas ações (*Obter Datas da Entrada* e *Criar Alarme*). A versão anterior dividia o texto e o iPhone não aceitava criar o alarme.
- Passo a passo refeito, um passo por vez, com o botão **Testar o atalho** (alarme daqui a 2 minutos).

## 0.3.0 · 18/12/2026

Ajustes pedidos depois da 0.2.0.

- **Lembretes e tarefas separados.** O menu agora é Tarefas (tela inicial), Lembretes e Perfil. Tarefas mostra *Não cumpridas*, *Hoje* e *Próximas*, com o link "Ver todas as tarefas" para editar e pausar. Lembretes mostra *Atrasados*, *Hoje*, *Próximos* e *Sem data*, com o link para os concluídos.
- **Prioridade nas tarefas:** urgente, alta, média (padrão) ou baixa. As listas vêm da mais urgente para a menos e depois pela hora. Urgente, alta e baixa aparecem como etiqueta.
- **Despertador no iPhone:** o lembrete com data e hora pode criar um alarme no app Relógio, pelo atalho "Guia Despertador" do app Atalhos (passo a passo dentro do app e em `docs/despertador.md`). Para hoje ou amanhã, o alarme é criado ao salvar; para depois, pelo ícone de relógio ao lado do lembrete.
- Colunas novas no fim das abas: `Lembretes.despertador` e `Tarefas.prioridade`.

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
