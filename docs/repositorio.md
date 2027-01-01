# Repositório (G_rifo)

O app G_rifo (0.5.0) dentro do Gênese. O app separado continua existindo e nunca é alterado daqui.

## Telas

| Tela | O que tem |
| --- | --- |
| Repositório | Grifos de hoje e dos últimos 7 dias, meta, números, "Para relembrar", últimos grifos, e os caminhos para Coleções e Fontes |
| Todos os grifos | Busca ("frase exata", #tag), filtros, coleções em cartões e tags. No app G_rifo se chamava Biblioteca; aqui esse nome é dos livros |
| Coleção, Pasta, Coleções, Fontes | Iguais às do app G_rifo |

## Dados

- **Grifos:** `tipo` = `nota`, `citacao`, `link` ou `ideia`. `texto` em Markdown (a sintaxe está no começo de `modulos/grifo-texto.js`). `fonte`, `colecao` e `pasta` guardam o nome da época: renomear ou apagar o cadastro não muda os grifos antigos. `tags` separadas por vírgula. `favorito` = 1 ou 0. `criado_em` é o dia do grifo e não muda ao editar; `registrado_em` é a última alteração.
- **Fontes:** `tipo` = `livro`, `artigo`, `video`, `podcast`, `curso`, `site` ou `outro`.
- **Colecoes e Pastas:** `icone` é um dos nomes de `ICONES`. Pasta tem um nível só. As cinco coleções prontas têm id fixo (`col-estudos`...), para dois aparelhos não repetirem.

## Meta

`grifo.grifos`, "Relacionar grifos", por dia, semana ou mês. Cada grifo conta no dia de `criado_em`; editar não conta.

## Trazer do app G_rifo

- **Com Google:** lê a planilha "Grifo - dados" do mesmo Drive. Funciona porque os dois apps usam o mesmo ID de cliente do Google. Só leitura: nada é gravado nela.
- **Sem conta:** usa o backup `.json` do app G_rifo.
- Os ids são os mesmos, então dá para trazer quantas vezes quiser sem repetir. No que existe nos dois, vale a versão alterada por último.
- O que já tinha vindo e foi apagado aqui só volta se a pessoa marcar a opção.
- Não é sincronização: grifo criado no Gênese não vai para o app G_rifo, e o que mudar lá só chega quando a pessoa toca em trazer.
