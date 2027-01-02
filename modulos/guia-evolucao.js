/* O que o G•uia conta para a evolução: tarefas e lembretes feitos. As regras de XP ficam em nucleo/evolucao.js.
 *
 * Os arquivos dividem as mesmas variáveis e são carregados em ordem pelo index.html.
 */
'use strict';

evolucao.modulo('guia', {
  fatos() {
    const diaLocal = (t) => (t ? iso(new Date(t)) : '');
    const tarefas = {}; estado.tarefas.forEach((t) => { tarefas[t.id] = t; });
    const lista = []; const unicas = {};
    estado.conclusoes.slice().sort((a, b) => (String(a.registrado_em) < String(b.registrado_em) ? -1 : 1)).forEach((c) => {
      const t = tarefas[c.tarefa_id]; if (!t) return;
      const marcado = diaLocal(c.registrado_em) || c.dia;
      const unica = t.frequencia === 'unica';
      lista.push({
        tipo: 'tarefa.concluida', variante: PESO[prioridadeDe(t)] <= PESO.alta ? 'prioritaria' : 'comum',
        ref: c.id, marcado: c.registrado_em, motivo: t.titulo,
        // "uma vez" adiantada vale no dia em que foi feita; a que se repete espera o dia dela
        dia: unica && marcado < c.dia ? marcado : c.dia,
        atrasada: marcado > somaDias(c.dia, 1), // até o dia seguinte ainda vale
        jaPontuou: unica && !!unicas[t.id],     // mudar a data e marcar de novo não pontua outra vez
      });
      unicas[t.id] = 1;
    });
    estado.lembretes.filter((l) => l.feito_em).forEach((l) => lista.push({
      tipo: 'lembrete.concluido', ref: l.id, dia: diaLocal(l.feito_em), marcado: l.feito_em, motivo: l.titulo,
    }));
    return lista;
  },
  existe: (tipo, ref) => (tipo === 'tarefa.concluida'
    ? estado.tarefas.some((t) => t.id === ref.split('@')[0])
    : estado.lembretes.some((l) => l.id === ref)),
});
