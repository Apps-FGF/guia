# Avisos no iPhone

Quando o foco **Sono** liga ou desliga, chega um aviso; tocar nele abre o Gênese instalado.

**Situação:** serviço de envio e app prontos (1.5.0), testados só no computador. Falta o teste com um aviso real no iPhone.

## Por que não abre sozinho

Testado em 31/12/2026 no iOS 27.2.1: a ação *Abrir App* do Atalhos não lista apps web, e *Abrir URLs* com `webapp://` abre o Safari, que guarda os dados separados do app instalado. O toque num aviso é o que abre o app instalado.

## Como funciona

1. O Gênese pede permissão e manda a inscrição do aparelho para o serviço.
2. O atalho, ligado ao foco Sono, abre o endereço do serviço (*Obter Conteúdo de URL*).
3. O serviço (`servicos/avisos/Codigo.gs`, no Google Apps Script) assina e cifra o aviso e entrega à Apple.
4. O iPhone mostra **Bom dia** (das 4h às 15h59) ou **Boa noite** (no resto do dia).

| Pedido | O que faz |
| --- | --- |
| `GET ?chave=...&acao=publica` | Devolve a chave pública, usada na inscrição |
| `GET ?chave=...&acao=sono` | Manda o aviso aos aparelhos inscritos |
| `POST {chave, acao: "inscrever" ou "sair", inscricao}` | Guarda ou tira um aparelho |

## Segurança

- As chaves são criadas dentro do Apps Script, na conta de quem usa. Nada secreto fica no repositório, que é público.
- O endereço com a `chave` é secreto: quem o tiver consegue mandar esse aviso. Para trocar, apague a propriedade `chave` em *Configurações do projeto › Propriedades do script* e rode `instalar`.
- O serviço não lê a planilha nem os dados do app. Guarda só a inscrição de cada aparelho (até 10).

## Instalar o serviço (uma vez, no computador)

1. Em [script.google.com](https://script.google.com), crie um projeto chamado **Gênese Avisos**.
2. Apague o que vier no editor e cole todo o conteúdo de `servicos/avisos/Codigo.gs`. Salve.
3. **Implantar › Nova implantação › App da Web**. Executar como: **Eu**. Quem pode acessar: **Qualquer pessoa**. Implante e autorize.
4. No editor, escolha a função **instalar** e toque em **Executar**. O endereço secreto aparece no registro de execução.
5. No iPhone, abra o Gênese pela Tela de Início e vá em **Perfil › Avisos no iPhone**. Cole o endereço, toque em **Ativar avisos** e depois em **Enviar aviso de teste**.
6. Na mesma tela, copie o endereço para o atalho e siga os passos.

Ao mudar o código, use *Gerenciar implantações › Editar › Nova versão*, para o endereço continuar o mesmo.

## No foco Sono

Em *Ajustes › Foco › Sono › Apps*, permita o Gênese. Sem isso, o aviso pode chegar silenciado.

## Testar o código

`node servicos/avisos/teste.js` imita o Apps Script e confere a assinatura e a cifra com o `crypto` do Node.
