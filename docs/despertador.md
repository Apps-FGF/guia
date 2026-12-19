# Despertador no iPhone

Desde a 0.3.0, um lembrete com data e hora pode criar um alarme no app **Relógio** do iPhone.

## Por que precisa do app Atalhos

O Guia é um app web: o iOS não deixa app web criar alarme. O app **Atalhos** pode (ação *Criar Alarme*), e um app web pode abrir um atalho por link:

```
shortcuts://run-shortcut?name=Guia%20Despertador&input=text&text=07:30%0ALigar%20para%20o%20dentista
```

Desde a 0.4.0 o Guia manda **duas linhas**: a hora (`HH:MM`) e o título. (A 0.3.0 separava por `|` e o *Criar Alarme* não aceitava o pedaço de texto como horário; a 0.3.1 mandava só a hora.)

## Instalar com um toque (link do iCloud)

Um atalho pronto pode ser instalado por um link `https://www.icloud.com/shortcuts/...`. Para gerar o link (feito uma vez, por quem mantém o app):

1. Monte o atalho à mão no iPhone (passos abaixo) e teste.
2. No app Atalhos, segure o atalho › **Compartilhar** › **Copiar Link do iCloud**.
3. Cole o link em `config.js`, em `atalhoDespertador`, e publique uma versão.

Com o link preenchido, a ajuda do despertador mostra **Instalar o atalho** (abre o Atalhos, que pede *Adicionar Atalho*) e **Testar o atalho**. Sem o link, mostra o passo a passo.

## Montar o atalho à mão

1. App **Atalhos** › **+**.
2. Renomear para **Guia Despertador** (constante `ATALHO` do `app.js`).
3. **Dividir Texto**: *Entrada do Atalho* por *Novas Linhas* (o padrão).
4. **Obter Item da Lista**: *Primeiro Item* (a hora).
5. **Obter Datas da Entrada**: do *Item da Lista* acima.
6. **Obter Item da Lista** de *Texto Dividido*: *Último Item* (o título).
7. **Criar Alarme**: hora = bloco *Datas*; rótulo = o último *Item da Lista*.
8. OK. No Guia: formulário do lembrete › "Como configurar o despertador" › **Testar o atalho** (alarme "Teste do Guia" daqui a 2 minutos).

## Como o Guia usa

- O formulário do lembrete tem a chave **Despertador no iPhone** (coluna `despertador`). Exige hora.
- Ao salvar um lembrete com despertador **para hoje ou amanhã**, o Guia abre o atalho na hora (só se for novo ou se a data, a hora ou o título mudaram).
- Para datas mais distantes, o lembrete mostra um **ícone de relógio**; um toque cria o alarme.

## Limites

- O alarme do Relógio **não tem data**: toca na próxima vez que der aquele horário. Por isso o alarme automático vale só para hoje e amanhã.
- Apagar, concluir ou mudar o lembrete **não** mexe no alarme já criado (o Atalhos não tem como o Guia achar e apagar o alarme depois).
- Só funciona no iPhone/iPad, com o atalho criado. Em outros aparelhos o botão avisa e não faz nada.
