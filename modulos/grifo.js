/* Módulo G_rifo: conhecimento. Aqui só a apresentação do módulo; cada submódulo fica no seu arquivo:
 * Biblioteca (modulos/grifo-biblioteca.js): os livros, a leitura e as metas de páginas.
 *
 * Submódulo novo entra como mais um item em SUBMODULOS_GRIFO, na ordem do menu, e é carregado antes deste arquivo:
 *   telas     como em MODULOS
 *   metas()   metas possíveis com os registros dele; elas já contam no progresso do módulo, pela fonte
 *   resumo()  texto curto para a linha do G_rifo no Início, ou '' se não há nada para dizer
 * O módulo abre na primeira tela da lista. O app G_rifo, que continua à parte, não é lido nem alterado.
 *
 * Os arquivos dividem as mesmas variáveis e são carregados em ordem pelo index.html.
 */
'use strict';

const SUBMODULOS_GRIFO = [
  { telas: TELAS_BIBLIOTECA, metas: () => [metaPossivelDePaginas()], resumo: resumoDaBiblioteca },
];

MODULOS.push({
  id: 'grifo', nome: 'G_rifo', icone: 'grifo', tela: SUBMODULOS_GRIFO[0].telas[0].id,
  marca: '<span class="wordmark">G<span class="simbolo barra">_</span>rifo</span>',
  progresso(dia) { const m = metasQueContam(dia, 'grifo'); return { feitos: m.filter((x) => x.e.pronta).length, total: m.length }; },
  parte: (dia) => parteDasMetas(dia, 'grifo'),
  resumo: () => SUBMODULOS_GRIFO.map((s) => s.resumo()).filter(Boolean).join(' · ') || 'Seus livros e sua leitura',
  get metas() { return SUBMODULOS_GRIFO.flatMap((s) => s.metas()); },
  telas: SUBMODULOS_GRIFO.flatMap((s) => s.telas),
});
