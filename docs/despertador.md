# Despertador no iPhone

Desde a 0.3.0, um lembrete com data e hora pode criar um alarme no app **Relógio** do iPhone.

## Por que precisa do app Atalhos

O Guia é um app web: o iOS não deixa app web criar alarme. O app **Atalhos** pode (ação *Criar Alarme*), e um app web pode abrir um atalho por link:

```
shortcuts://run-shortcut?name=Guia%20Despertador&input=text&text=07:30|Ligar para o dentista
```

O Guia manda `HH:MM|título`. O atalho separa a hora do título e cria o alarme.

## Montar o atalho (uma vez, no iPhone)

1. Abra o app **Atalhos** e toque em **+**.
2. Dê o nome **Guia Despertador** (exatamente assim; está na constante `ATALHO` do `app.js`).
3. Ação **Dividir Texto**: texto = *Entrada do Atalho*; separador = *Personalizado* `|`.
4. Ação **Obter Item da Lista**: *Primeiro Item* (a hora).
5. Ação **Obter Item da Lista** de *Texto Dividido*: *Último Item* (o título).
6. Ação **Criar Alarme**: hora = o primeiro *Item da Lista*; em "mostrar mais", rótulo = o segundo *Item da Lista*.

Na primeira vez o iOS pergunta se pode abrir o Atalhos e se o atalho pode criar alarmes.

O mesmo passo a passo aparece no app (formulário do lembrete › "Como configurar o despertador").

## Como o Guia usa

- O formulário do lembrete tem a chave **Despertador no iPhone** (coluna `despertador`). Exige hora.
- Ao salvar um lembrete com despertador **para hoje ou amanhã**, o Guia abre o atalho na hora (só se for novo ou se a data, a hora ou o título mudaram).
- Para datas mais distantes, o lembrete mostra um **ícone de relógio**; um toque cria o alarme.

## Limites

- O alarme do Relógio **não tem data**: toca na próxima vez que der aquele horário. Por isso o alarme automático vale só para hoje e amanhã.
- Apagar, concluir ou mudar o lembrete **não** mexe no alarme já criado (o Atalhos não tem como o Guia achar e apagar o alarme depois).
- Só funciona no iPhone/iPad, com o atalho criado. Em outros aparelhos o botão avisa e não faz nada.
