/* Módulo G*alera: jogos. Por enquanto só a presença no Gênese, com a tela Jogos vazia.
 * Sem nada planejado (total 0), não entra na porcentagem do dia, e sem o campo metas não gera meta.
 *
 * Os arquivos dividem as mesmas variáveis e são carregados em ordem pelo index.html.
 */
'use strict';

MODULOS.push({
  id: 'galera', nome: 'G*alera', icone: 'galera', tela: 'jogos',
  marca: '<span class="wordmark">G<span class="simbolo barra">*</span>alera</span>',
  progresso: () => ({ feitos: 0, total: 0 }),
  resumo: () => 'Em breve',
  telas: [{ id: 'jogos', nome: 'Jogos', icone: 'jogos' }],
});
