/* Módulo G_rifo: conhecimento. Aqui só a apresentação do módulo; cada submódulo fica no seu arquivo:
 * Repositório (modulos/grifo-repositorio.js): notas, citações, links e ideias, o que era o app G_rifo.
 * Biblioteca (modulos/grifo-biblioteca.js): os livros, a leitura e as metas de páginas.
 *
 * Submódulo novo entra como mais um item em SUBMODULOS_GRIFO, na ordem do menu, e é carregado antes deste arquivo:
 *   telas     como em MODULOS
 *   metas()   metas possíveis com os registros dele; elas já contam no progresso do módulo, pela fonte
 *   resumo()  texto curto para a linha do G_rifo no Início, ou '' se não há nada para dizer
 * O módulo abre na primeira tela da lista. O app G_rifo continua à parte e nunca é alterado; o Repositório só lê os dados dele quando a pessoa pede para trazer.
 *
 * Os arquivos dividem as mesmas variáveis e são carregados em ordem pelo index.html.
 */
'use strict';

const SUBMODULOS_GRIFO = [
  { telas: [{ id: 'repositorio', nome: 'Repositório', icone: 'repositorio', criar: ['Novo grifo', repositorio.novo] }], metas: () => [repositorio.meta], resumo: repositorio.resumo },
  { telas: TELAS_BIBLIOTECA, metas: () => [metaPossivelDePaginas()], resumo: resumoDaBiblioteca },
];

MODULOS.push({
  id: 'grifo', nome: 'G_rifo', icone: 'grifo', tela: SUBMODULOS_GRIFO[0].telas[0].id,
  marca: '<span class="wordmark">G<span class="simbolo barra">_</span>rifo</span>',
  progresso(dia) { const m = metasQueContam(dia, 'grifo'); return { feitos: m.filter((x) => x.e.pronta).length, total: m.length }; },
  parte: (dia) => parteDasMetas(dia, 'grifo'),
  resumo: () => SUBMODULOS_GRIFO.map((s) => s.resumo()).filter(Boolean).join(' · ') || 'Seus grifos e seus livros',
  get metas() { return SUBMODULOS_GRIFO.flatMap((s) => s.metas()); },
  telas: SUBMODULOS_GRIFO.flatMap((s) => s.telas),
  dadosProntos: repositorio.dadosProntos,
});
