# Dados

## Planilha "Guia - dados" (modo Google)

Criada pelo app no Drive da pessoa, com a permissão `drive.file` (o app só enxerga os arquivos que ele mesmo criou). As abas vêm de `TABELAS` no `app.js`; as que faltarem são criadas na próxima sincronização.

| Aba | Colunas | Desde |
| --- | --- | --- |
| `Preferencias` | id, chave, valor, registrado_em | 0.1.0 |

`Preferencias` é chave/valor: vale a linha mais recente de cada chave. Hoje guarda `boas_vindas` (quando a pessoa passou pela tela de boas-vindas).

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

- **Google:** os dados já estão no Drive; o Perfil baixa uma cópia `.csv` (separada por `;`).
- **Sem conta:** arquivo `.json` com `app: "Guia"`, que pode ser restaurado no Perfil ou na tela de entrar.
