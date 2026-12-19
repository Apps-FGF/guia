# Despertador no iPhone

Desde a 0.3.0, um lembrete com data e hora pode criar um alarme no app **Relógio** do iPhone.

## Por que precisa do app Atalhos

O Guia é um app web: o iOS não deixa app web criar alarme. O app **Atalhos** pode (ação *Criar Alarme*), e um app web pode abrir um atalho por link:

```
shortcuts://run-shortcut?name=Guia%20Despertador&input=text&text=07:30
```

O Guia manda **só a hora** (`HH:MM`). Desde a 0.3.1 o atalho tem duas ações; a versão 0.3.0 mandava também o título e pedia para dividir o texto, mas a ação *Criar Alarme* não aceitava o pedaço de texto como horário.

## Montar o atalho (uma vez, no iPhone)

1. Abra o app **Atalhos** (aba Atalhos) e toque no **+**.
2. Toque no nome "Novo Atalho" › **Renomear** › **Guia Despertador** (exatamente assim; está na constante `ATALHO` do `app.js`).
3. Ação **Obter Datas da Entrada** (busque "datas"). Ela já vem ligada à *Entrada do Atalho*.
4. Ação **Criar Alarme** (busque "alarme").
5. Na Criar Alarme, toque no horário › **Selecionar Variável** › bloco **Datas**.
6. Toque em OK.
7. No Guia, formulário do lembrete › "Como configurar o despertador" › **Testar o atalho** (cria um alarme para daqui a 2 minutos).

O alarme fica com o rótulo padrão do Relógio. Na primeira vez o iOS pergunta se pode abrir o Atalhos e se o atalho pode criar alarmes.

## Como o Guia usa

- O formulário do lembrete tem a chave **Despertador no iPhone** (coluna `despertador`). Exige hora.
- Ao salvar um lembrete com despertador **para hoje ou amanhã**, o Guia abre o atalho na hora (só se for novo ou se a data, a hora ou o título mudaram).
- Para datas mais distantes, o lembrete mostra um **ícone de relógio**; um toque cria o alarme.

## Limites

- O alarme do Relógio **não tem data**: toca na próxima vez que der aquele horário. Por isso o alarme automático vale só para hoje e amanhã.
- Apagar, concluir ou mudar o lembrete **não** mexe no alarme já criado (o Atalhos não tem como o Guia achar e apagar o alarme depois).
- Só funciona no iPhone/iPad, com o atalho criado. Em outros aparelhos o botão avisa e não faz nada.
