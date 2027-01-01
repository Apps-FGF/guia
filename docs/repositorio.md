# Repositório (G_rifo)

O app G_rifo (0.5.0) dentro do Gênese. O app separado será descontinuado.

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

## Importar

Os grifos do app G_rifo entram por "Importar de um backup", no Perfil. Regras em [dados.md](dados.md).
