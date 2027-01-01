/* Módulo G*alera: reuniões (modulos/galera-reunioes.js) e jogos, ainda com a tela vazia.
 * Sem nada planejado (total 0), não entra na porcentagem do dia, e sem o campo metas não gera meta.
 *
 * Os arquivos dividem as mesmas variáveis e são carregados em ordem pelo index.html.
 */
'use strict';

MODULOS.push({
  id: 'galera', nome: 'G*alera', icone: 'galera', tela: 'reunioes',
  marca: '<span class="wordmark">G<span class="simbolo barra">*</span>alera</span>',
  progresso: () => ({ feitos: 0, total: 0 }),
  resumo: resumoReunioes,
  agenda: {
    nome: 'Reuniões',
    itens: (dia) => reunioesDoDia(dia).map((r) => ({
      titulo: r.titulo, hora: r.hora, detalhe: detalheReuniao(r, semAcento(r.tipo).indexOf('reuniao') === 0 ? '' : 'Reunião'),
      passou: jaPassou(r, dia), abrir: () => abrirReuniao(r, dia),
    })),
  },
  telas: [{ id: 'reunioes', nome: 'Reuniões', icone: 'calendario', criar: ['Nova reunião', () => abrirReuniao()] },
    { id: 'jogos', nome: 'Jogos', icone: 'jogos' }],
});
