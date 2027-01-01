/* Evolução: XP, histórico e níveis. Não mexe na tela e não conhece os módulos por dentro.
 *
 * Cada módulo se apresenta com evolucao.modulo(nome, { fatos, existe }):
 *   fatos()           lista do que foi feito: { tipo, variante, ref, dia, marcado, motivo, atrasada, jaPontuou, fator }
 *   existe(tipo, ref) o item de origem ainda existe? (desmarcado = existe; apagado = não existe)
 * conciliar() compara os fatos com a aba Evolucao e grava só a diferença. O id sai do próprio fato
 * (tipo:ref), por isso rodar de novo, ou em outro aparelho, não conta duas vezes.
 *   fato sem linha           -> cria a linha, com o XP da regra de hoje
 *   linha sem fato           -> "desfeito" (desmarcou) ou continua valendo (apagou a origem)
 *   linha desfeita com fato  -> volta a valer
 * O XP gravado não muda depois: trocar REGRAS só vale para o que vier (aumente REGRA_VERSAO).
 *
 * Os arquivos dividem as mesmas variáveis e são carregados em ordem pelo index.html.
 */
'use strict';

const evolucao = (function () {
  const INICIO = '2027-01-01'; // o que foi feito antes não vira XP
  const REGRA_VERSAO = 1;
  const TETO_DIA = 100;        // soma por dia dos tipos com teto
  const REGRAS = {
    'tarefa.concluida': { xp: { prioritaria: 20, comum: 10 }, teto: true },
    'lembrete.concluido': { xp: 5, teto: true },
    'treino.planejado': { xp: 10, teto: true },
    'conta.paga': { xp: 10, teto: true },
    'meta.dia': { xp: 10, teto: true },
    'meta.semana': { xp: 50 },
    'meta.mes': { xp: 200 },
  };
  const NIVEIS = [[0, 'Iniciante'], [200, 'Explorador'], [800, 'Constante'], [2000, 'Evoluindo'],
    [4500, 'Estrategista'], [9000, 'Especialista'], [17000, 'Mestre'], [30000, 'Lenda']];
  const NIVEL = 'nivel.alcancado';

  const modulos = {};
  const modulo = (nome, m) => { modulos[nome] = m; };
  const vale = (r) => r.situacao !== 'desfeito';
  const total = () => estado.evolucao.reduce((s, r) => s + (vale(r) ? Number(r.xp) || 0 : 0), 0);
  const linhaNivel = (n) => estado.evolucao.find((r) => r.id === NIVEL + ':' + n);
  // nível já alcançado guarda o limite da época (ref): se a tabela ficar mais difícil, ele não cai
  function limite(n) {
    const r = linhaNivel(n); const atual = NIVEIS[n - 1][0];
    return r && vale(r) && r.ref !== '' ? Math.min(atual, Number(r.ref)) : atual;
  }
  function nivelDe(xp) { let n = 1; for (let i = 2; i <= NIVEIS.length; i++) if (xp >= limite(i)) n = i; return n; }

  // dia em que a soma chegou ao limite
  function diaDoLimite(lim) {
    let s = 0;
    const l = estado.evolucao.filter((r) => vale(r) && Number(r.xp) > 0).sort((a, b) => (a.dia < b.dia ? -1 : a.dia > b.dia ? 1 : 0));
    for (const r of l) { s += Number(r.xp); if (s >= lim) return r.dia; }
    return hoje();
  }

  // devolve { ganho, nivel }: ganho = XP que entrou (ou saiu) agora; nivel = nível novo, se subiu
  function conciliar() {
    if (!sessao) return { ganho: 0, nivel: 0 };
    const antes = total(); const nivelAntes = nivelDe(antes);
    const agora = new Date().toISOString(); const h = hoje();
    const linhas = {}; const usado = {};
    estado.evolucao.forEach((r) => {
      linhas[r.id] = r;
      if (vale(r) && REGRAS[r.tipo] && REGRAS[r.tipo].teto) usado[r.dia] = (usado[r.dia] || 0) + (Number(r.xp) || 0);
    });
    const novas = []; const trocar = [];

    Object.keys(modulos).forEach((nome) => {
      const presentes = {};
      const fatos = modulos[nome].fatos().filter((f) => REGRAS[f.tipo]);
      fatos.sort((a, b) => (String(a.marcado) < String(b.marcado) ? -1 : 1)).forEach((f) => {
        const id = f.tipo + ':' + f.ref;
        if (presentes[id]) return;
        presentes[id] = 1;
        const r = linhas[id];
        if (r) { if (!vale(r)) trocar.push(Object.assign({}, r, { situacao: 'vale', registrado_em: agora })); return; }
        if (f.dia < INICIO || f.dia > h) return; // antes do início, ou adiantada: espera o dia chegar
        const regra = REGRAS[f.tipo];
        let xp = typeof regra.xp === 'number' ? regra.xp : regra.xp[f.variante] || 0;
        if (f.fator) xp = Math.round(xp * f.fator); // semana ou mês incompleto: parte do XP
        let nota = '';
        if (f.jaPontuou) { xp = 0; nota = 'já pontuou'; } else if (f.atrasada) { xp = 0; nota = 'marcada com atraso'; } else if (regra.teto) {
          const cabe = Math.max(0, TETO_DIA - (usado[f.dia] || 0));
          if (xp > cabe) { xp = cabe; nota = 'limite do dia'; }
          usado[f.dia] = (usado[f.dia] || 0) + xp;
        }
        novas.push({ id, tipo: f.tipo, modulo: nome, ref: f.ref, dia: f.dia, motivo: f.motivo, xp, regra: REGRA_VERSAO, situacao: 'vale', registrado_em: agora, nota });
      });
      estado.evolucao.forEach((r) => {
        if (r.modulo === nome && vale(r) && REGRAS[r.tipo] && !presentes[r.id] && modulos[nome].existe(r.tipo, r.ref)) {
          trocar.push(Object.assign({}, r, { situacao: 'desfeito', registrado_em: agora }));
        }
      });
    });

    if (novas.length || trocar.length) emLoteDe(() => { substituirVarios('Evolucao', trocar); novas.forEach((x) => registrar('Evolucao', x)); });
    marcarNiveis(agora);
    const depois = total(); const nivel = nivelDe(depois);
    return { ganho: depois - antes, nivel: nivel > nivelAntes ? nivel : 0 };
  }

  function marcarNiveis(agora) {
    const xp = total(); const novas = []; const trocar = [];
    for (let n = 2; n <= NIVEIS.length; n++) {
      const r = linhaNivel(n); const lim = limite(n);
      const dados = { dia: '', ref: String(lim), situacao: 'vale', registrado_em: agora };
      if (xp >= lim) {
        dados.dia = diaDoLimite(lim);
        if (!r) novas.push(Object.assign({ id: NIVEL + ':' + n, tipo: NIVEL, modulo: 'genese', motivo: 'Nível ' + n + ': ' + NIVEIS[n - 1][1], xp: 0, regra: REGRA_VERSAO, nota: '' }, dados));
        else if (!vale(r)) trocar.push(Object.assign({}, r, dados));
      } else if (r && vale(r)) trocar.push(Object.assign({}, r, { situacao: 'desfeito', registrado_em: agora }));
    }
    if (novas.length || trocar.length) emLoteDe(() => { substituirVarios('Evolucao', trocar); novas.forEach((x) => registrar('Evolucao', x)); });
  }

  // tudo o que a tela precisa saber
  function resumo() {
    const xp = total(); const n = nivelDe(xp); const ultimo = n === NIVEIS.length;
    const de = limite(n); const ate = ultimo ? null : limite(n + 1); const l = linhaNivel(n);
    return {
      xp, nivel: n, nome: NIVEIS[n - 1][1], desde: l && vale(l) ? l.dia : '',
      proximo: ultimo ? '' : NIVEIS[n][1], ate, falta: ultimo ? 0 : ate - xp, parte: ultimo ? 1 : (xp - de) / (ate - de),
    };
  }
  const niveis = () => { const atual = nivelDe(total()); return NIVEIS.map(([, nome], i) => {
    const r = linhaNivel(i + 1); return { n: i + 1, nome, xp: limite(i + 1), alcancado: i + 1 <= atual, dia: r && vale(r) ? r.dia : '' };
  }); };
  const ganhoEntre = (de, ate) => estado.evolucao.reduce((s, r) => s + (vale(r) && r.dia >= de && r.dia <= ate ? Number(r.xp) || 0 : 0), 0);
  const historico = () => estado.evolucao.filter((r) => r.tipo !== NIVEL)
    .sort((a, b) => (a.dia !== b.dia ? (a.dia < b.dia ? 1 : -1) : String(a.registrado_em) < String(b.registrado_em) ? 1 : -1));

  return { modulo, conciliar, resumo, niveis, historico, ganhoEntre, vale, INICIO, TETO_DIA };
})();
