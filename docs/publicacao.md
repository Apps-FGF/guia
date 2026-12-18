# Publicação

## Onde mora

- Código do app: branch **`gh-pages`** (é o que o GitHub Pages publica).
- `main`: só o README inicial do repositório.
- Mudanças chegam por PR de um branch de trabalho para `gh-pages`.

## Primeira vez (feito uma vez só)

1. **GitHub Pages:** no repositório `apps-fgf/guia`, Settings › Pages › Build and deployment › Source: *Deploy from a branch*, branch `gh-pages`, pasta `/ (root)`. O endereço fica `https://apps-fgf.github.io/guia/`.
2. **Google Cloud:** no cliente OAuth usado pelo G/inga e pelo G+iro (APIs e serviços › Credenciais), adicione:
   - em *Origens JavaScript autorizadas*: `https://apps-fgf.github.io` (provavelmente já está);
   - em *URIs de redirecionamento autorizados*: `https://apps-fgf.github.io/guia/`.
3. Se a tela de consentimento listar links de privacidade e termos por app, use `https://apps-fgf.github.io/guia/privacidade.html` e `.../termos.html`.

Sem o passo 2, o botão "Entrar com Google" volta com erro; o modo sem conta funciona mesmo assim.

## Lançar uma versão nova

1. Suba `VERSAO` no `app.js`.
2. Troque o nome do `CACHE` no `sw.js` (ex.: `guia-v0.2.0`). É isso que faz aparecer o aviso "Nova versão disponível".
3. Se criou arquivo novo que precisa funcionar offline, inclua em `ARQUIVOS` no `sw.js`.
4. Registre a versão no `CHANGELOG.md` e atualize os documentos de `docs/` que mudaram.
