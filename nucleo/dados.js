/* Dados: estrutura das abas, utilidades, sessão, cópia no aparelho e fila de pendências.
 * As telas gravam só por registrar, remover e substituirVarios; elas não falam com o Google.
 *
 * Os arquivos dividem as mesmas variáveis e são carregados em ordem pelo index.html:
 * nucleo/backup.js, nucleo/dados.js, nucleo/drive.js, nucleo/telas.js, nucleo/inicio.js, modulos/guia.js, app.js.
 */
'use strict';

const VERSAO = '1.32.0';

// app travado sem zoom (o iOS ignora user-scalable=no no Safari, então bloqueia o gesto de pinça aqui)
['gesturestart', 'gesturechange', 'gestureend'].forEach((ev) => document.addEventListener(ev, (e) => e.preventDefault(), { passive: false }));
document.addEventListener('touchmove', (e) => { if (e.touches.length > 1 || (e.scale !== undefined && e.scale !== 1)) e.preventDefault(); }, { passive: false });

// ---------- Estrutura da planilha ----------
const NOME_PLANILHA = 'Gênese - Dados';
const NOME_PLANILHA_ANTIGO = 'Guia - dados'; // até a 1.17.0. O app acha pelos dois nomes e troca o antigo pelo novo (nucleo/drive.js)
const TABELAS = {
  // lembrete: acontece uma vez. dia (AAAA-MM-DD) e hora (HH:MM) opcionais; feito_em vazio = pendente
  // despertador = sim | nao (cria alarme no Relógio do iPhone pelo app Atalhos). Desde 0.3.0
  // Colunas novas entram SEMPRE no fim: a planilha é lida pela posição das colunas.
  Lembretes: ['id', 'titulo', 'dia', 'hora', 'obs', 'feito_em', 'registrado_em', 'despertador'],
  // tarefa que se repete. frequencia = diaria | semanal | mensal; dias_semana = "1,4" (0 = domingo); dia_mes = 1 a 31;
  // inicio = primeiro dia que conta (antes dele não há "não cumprida"); ativa = sim | nao (pausada)
  // prioridade = urgente | alta | media | baixa (vazio = media). Desde 0.3.0
  // frequencia = unica (uma vez, no dia "data") desde 0.4.0
  Tarefas: ['id', 'titulo', 'frequencia', 'dias_semana', 'dia_mes', 'hora', 'obs', 'inicio', 'ativa', 'registrado_em', 'prioridade', 'data'],
  // tarefa feita num dia. id = tarefa_id@dia (o mesmo dia não conta duas vezes)
  Conclusoes: ['id', 'tarefa_id', 'dia', 'registrado_em'],
  // metas (nucleo/metas.js): tipo = tempo (minutos) | quantidade | feito; periodo = dia | semana | mes (desde 1.16.0); dias_semana vazio = todos;
  // fonte = qual registro do módulo conta para ela, e é ela que diz de qual módulo a meta é (modulo é só o de quando foi criada); fim vazio = em andamento; seguinte = id da versão nova. Desde 1.3.0
  // medida = o que se conta (vazio = o da fonte; vezes | dias | outra que a fonte declare); filtro = só estes grupos, separados por | (vazio = todos);
  // sentido = vazio (chegar ao alvo) | max (não passar dele). As três desde 1.27.0
  Metas: ['id', 'titulo', 'modulo', 'fonte', 'tipo', 'periodo', 'alvo', 'unidade', 'dias_semana', 'inicio', 'fim', 'seguinte', 'registrado_em', 'medida', 'filtro', 'sentido'],
  // água bebida (modulos/ginga.js): uma linha por registro; o dia soma todas. Desde 1.6.0
  Agua: ['id', 'dia', 'quantidade_ml', 'registrado_em'],
  // noites de sono (modulos/ginga-sono.js): dia = em que acordou; id = sono@dia; minutos = quanto dormiu; nota = 1 a 5; nota_relogio = 0 a 100. Desde 1.11.0
  Sono: ['id', 'dia', 'deitou', 'acordou', 'minutos', 'nota', 'despertares', 'nota_relogio', 'obs', 'registrado_em'],
  // dados da pessoa (nucleo/perfil.js): uma foto completa por dia em que algo mudou; id = perfil@dia. Desde 1.8.0
  // massa_magra_kg não é mais pedida desde a 1.10.0: fica só com o que já foi registrado
  Perfil: ['id', 'dia', 'nome', 'apelido', 'sexo', 'nascimento', 'peso_kg', 'altura_cm', 'tempo_treino', 'condicionamento', 'massa_gorda_kg', 'massa_magra_kg', 'registrado_em', 'massa_muscular_kg'],
  // suplementos (modulos/gomo.js): dose = quanto por dia, na unidade; os dias e a tarefa ficam na meta dele. Desde 1.9.0
  Suplementos: ['id', 'nome', 'dose', 'unidade', 'avisar_dias', 'registrado_em'],
  // suplemento tomado num dia. id = suplemento_id@dia; quantidade = a dose naquele dia
  SuplementosDia: ['id', 'suplemento_id', 'dia', 'quantidade', 'registrado_em'],
  // estoque: tipo = definir (contei, tenho isto) | adicionar (comprei mais). O que resta é calculado, não gravado
  EstoqueSuplementos: ['id', 'suplemento_id', 'tipo', 'quantidade', 'registrado_em'],
  // alimentos da pessoa (modulos/gomo-alimentos.js): os valores são para porcao_g gramas; medida e medida_g = medida caseira e quantos gramas ela tem.
  // A tabela pronta não fica aqui; linha com id "base-ali-…" é a mudança da pessoa num alimento dela. Desde 1.25.0
  Alimentos: ['id', 'nome', 'grupo', 'porcao_g', 'kcal', 'proteina_g', 'carbo_g', 'acucar_g', 'acucar_add_g', 'gordura_g', 'fibra_g', 'medida', 'medida_g', 'fonte', 'registrado_em', 'favorito'],
  // um alimento comido numa refeição (modulos/gomo-nutricao.js): os nutrientes são os da quantidade, gravados; acucar_add_g vazio = não se sabe
  Refeicoes: ['id', 'dia', 'refeicao', 'alimento_id', 'alimento', 'gramas', 'kcal', 'proteina_g', 'carbo_g', 'acucar_g', 'acucar_add_g', 'gordura_g', 'fibra_g', 'registrado_em', 'marmitas'],
  // marmitas (modulos/gomo-marmitas.js): MarmitasItens = os alimentos de UMA marmita; estoque: tipo = definir (contei) | adicionar (fiz mais), e o que resta é calculado. Desde 1.32.0
  Marmitas: ['id', 'nome', 'avisar_em', 'registrado_em'],
  MarmitasItens: ['id', 'marmita_id', 'ordem', 'alimento_id', 'alimento', 'gramas', 'kcal', 'proteina_g', 'carbo_g', 'acucar_g', 'acucar_add_g', 'gordura_g', 'fibra_g', 'registrado_em'],
  EstoqueMarmitas: ['id', 'marmita_id', 'tipo', 'quantidade', 'registrado_em'],
  // livros (modulos/grifo-biblioteca.js): pagina_inicial = onde a pessoa já estava ao cadastrar (não conta como leitura);
  // situacao = quero | lendo | parado; lido = chegou à última página, é calculado. Desde 1.16.0
  Livros: ['id', 'titulo', 'autor', 'paginas', 'pagina_inicial', 'situacao', 'registrado_em'],
  // leitura marcada num dia: pagina = onde parou. tipo = leitura | recomeco (ler de novo). Quantas páginas leu é calculado
  Leituras: ['id', 'livro_id', 'dia', 'tipo', 'pagina', 'registrado_em'],
  // Repositório, do G_rifo (modulos/grifo-repositorio.js): as mesmas colunas do app G_rifo. Desde 1.17.0
  // grifos: tipo = nota | citacao | link | ideia; texto em Markdown; fonte, colecao e pasta guardam o nome da época;
  // criado_em = dia do grifo, não muda ao editar; registrado_em = última alteração
  Grifos: ['id', 'tipo', 'titulo', 'texto', 'fonte_id', 'fonte', 'pagina', 'link', 'colecao_id', 'colecao', 'tags', 'favorito', 'criado_em', 'registrado_em', 'pasta_id', 'pasta'],
  // de onde veio o grifo: tipo = livro | artigo | video | podcast | curso | site | outro
  Fontes: ['id', 'titulo', 'tipo', 'autor', 'link', 'registrado_em'],
  Colecoes: ['id', 'nome', 'registrado_em', 'icone'],
  Pastas: ['id', 'nome', 'colecao_id', 'icone', 'registrado_em'], // um nível só, dentro de uma coleção
  // treino (modulos/ginga-treino.js e ginga-treino-cadastro.js). Desde 1.19.0
  // variacao, nivel, pegada e favorito (sim | vazio) desde 1.21.0; só o nome é obrigatório. Desde 1.26.0: acessorio, variacao e secundarios são textos com vírgulas;
  // mede = vazio (repetições) | s | m; até a 1.25.0 o equipamento levava o acessório junto, e é lido por arrumarEquipamento
  Exercicios: ['id', 'nome', 'grupo', 'equipamento', 'obs', 'registrado_em', 'variacao', 'nivel', 'pegada', 'favorito', 'acessorio', 'secundarios', 'mede'],
  // treinos salvos. Com minutos_max (desde 1.24.0), a duração é uma faixa: de minutos a minutos_max
  MeusTreinos: ['id', 'nome', 'atividade', 'minutos', 'obs', 'registrado_em', 'minutos_max'],
  // o que foi feito num dia. nome = o do treino salvo, na época; plano_id = o planejado que ele cumpre; kcal_estimada = sim | nao;
  // kcal_por = de onde saiu a estimativa: tempo | exercicios | tempo+exercicios (desde 1.21.0)
  Treinos: ['id', 'dia', 'nome', 'atividade', 'minutos', 'esforco', 'kcal_ativas', 'kcal_totais', 'kcal_estimada', 'distancia_km', 'hora', 'local', 'fc_media', 'obs', 'modelo_id', 'plano_id', 'registrado_em', 'kcal_por'],
  // séries de um treino salvo ou feito (pai_id): uma linha por bloco de séries iguais; item = qual exercício do treino; tipo_serie = aquecimento | trabalho;
  // desde 1.24.0: repeticoes_max = fim da faixa (vazio = número certo); medida = vazio (repetições) | s | min | m (metros, desde 1.26.0); lado = sim quando a carga é de cada lado;
  // descanso (texto, como "2 a 3 min") e obs são do exercício e se repetem nas linhas dele
  TreinosExercicios: ['id', 'pai_id', 'item', 'ordem', 'exercicio_id', 'exercicio', 'grupo', 'tipo_serie', 'series', 'repeticoes', 'carga_kg', 'registrado_em', 'repeticoes_max', 'medida', 'lado', 'descanso', 'obs'],
  // duracao = semana (7 dias) | mes (28 dias) | quantidade de semanas (desde 1.24.0); ritmos = o último ritmo de cada semana, separados por vírgula;
  // conta_de = vazio (Dia 1 é o do começo) | segunda (Dia 1 é segunda-feira);
  // desde 1.30.0: inicio = o dia em que foi ativado para começar (vazio = nunca foi ativado, ou foi antes da 1.30.0); semanas = por quantas ele se repete
  Programas: ['id', 'nome', 'duracao', 'registrado_em', 'ritmos', 'conta_de', 'inicio', 'semanas'],
  ProgramasTreinos: ['id', 'programa_id', 'dia_n', 'ordem', 'treino_id', 'registrado_em'], // dia_n = 1, 2, 3…, contado do começo do programa
  // um treino num dia, criado ao aplicar um programa: é a meta do dia. Feito = existe um treino com o plano_id dele
  // ritmo = vazio (normal) | leve | metade | mais: muda as séries só naquele dia (desde 1.24.0)
  // adiado_de = dias de onde ele foi adiado, separados por vírgula: a meta daqueles dias continua valendo; pulado = sim: não vai ser feito (desde 1.27.0)
  TreinosPlanejados: ['id', 'dia', 'modelo_id', 'nome', 'programa_id', 'programa', 'registrado_em', 'ritmo', 'adiado_de', 'pulado'],
  // finanças, do G+iro (modulos/giro*.js): as mesmas colunas do app G+iro, explicadas em docs/giro.md. Desde 1.23.0
  Contas: ['id', 'apelido', 'banco', 'agencia', 'conta', 'registrado_em', 'saldo_inicial', 'saldo_desde', 'tipo'], // tipo = vazio (corrente) | investimento
  Cartoes: ['id', 'apelido', 'bandeira', 'final', 'vencimento', 'registrado_em', 'conta_id'], // final = só os 4 últimos dígitos; vencimento = dia do mês
  Categorias: ['id', 'nome', 'tipo', 'registrado_em'], // tipo = despesa | receita
  // valor sempre positivo; tipo = despesa | receita; meio = conta | cartao | vazio; status = pago ou previsto (no cartão, confirmado ou previsto);
  // dia = vencimento ou data da compra; fatura = mês em que vence (AAAA-MM); natureza = vazio | investimento | financiamento | saldo_fatura | transferencia | ajuste (as duas desde 1.28.0)
  Lancamentos: ['id', 'dia', 'tipo', 'descricao', 'valor', 'categoria_id', 'categoria', 'meio', 'conta_id', 'cartao_id', 'meio_nome', 'obs', 'registrado_em', 'status', 'pago_em', 'valor_previsto', 'fatura', 'compra_id', 'parcela', 'parcelas', 'serie_id', 'natureza', 'destino_id', 'financiamento_id', 'tags', 'descricao_banco', 'juros'],
  Faturas: ['id', 'cartao_id', 'mes', 'status', 'valor_fechado', 'valor_banco', 'fechada_em', 'valor_pago', 'conta_id', 'pago_em', 'registrado_em', 'restante', 'modo_restante'], // só a fechada ou paga; sem linha = aberta
  Financiamentos: ['id', 'nome', 'tipo', 'credor', 'saldo_inicial', 'saldo_desde', 'parcela_inicial', 'parcelas', 'valor_parcela', 'vencimento', 'conta_id', 'registrado_em'],
  // o que se repete sem fim (modulos/giro-planejar.js): inicio e fim = mês (AAAA-MM); a_cada = de quantos em quantos meses; meio = conta | cartao | vazio;
  // pular = meses tirados, separados por vírgula. Os previstos dela ficam em Lancamentos, com id = fixa-<id>-<mês>. Desde 1.28.0
  Fixas: ['id', 'tipo', 'descricao', 'valor', 'categoria_id', 'categoria', 'dia_mes', 'a_cada', 'meio', 'conta_id', 'cartao_id', 'tags', 'inicio', 'fim', 'pular', 'registrado_em'],
  // limite de gasto por mês: id = categoria_id@inicio; categoria_id = total vale para tudo; vale do mês inicio em diante; valor 0 = sem limite. Desde 1.28.0
  Orcamentos: ['id', 'categoria_id', 'valor', 'inicio', 'registrado_em'],
  // reuniões e eventos (modulos/galera-reunioes.js). tipo = texto livre; repete = vazio | semanal | quinzenal | mensal | anual, contado de dia;
  // repete_ate vazio = sem fim; pular = dias cancelados de uma que se repete, separados por vírgula. Desde 1.22.0
  Reunioes: ['id', 'titulo', 'tipo', 'dia', 'hora', 'hora_fim', 'local', 'pessoas', 'obs', 'repete', 'repete_ate', 'pular', 'registrado_em'],
  // histórico de XP e níveis, escrito só por nucleo/evolucao.js. id = tipo:ref; situacao = vale | desfeito. Desde 1.2.0
  Evolucao: ['id', 'tipo', 'modulo', 'ref', 'dia', 'motivo', 'xp', 'regra', 'situacao', 'registrado_em', 'nota'],
  // escolhas da pessoa (chave/valor; vale a linha mais recente de cada chave)
  Preferencias: ['id', 'chave', 'valor', 'registrado_em'],
};
// nome da lista no aparelho para cada aba
const CHAVES = { Lembretes: 'lembretes', Tarefas: 'tarefas', Conclusoes: 'conclusoes', Metas: 'metas', Agua: 'agua', Sono: 'sono', Perfil: 'perfil', Suplementos: 'suplementos', SuplementosDia: 'suplementosDia', EstoqueSuplementos: 'estoqueSup', Alimentos: 'alimentos', Refeicoes: 'refeicoes', Marmitas: 'marmitas', MarmitasItens: 'marmitasItens', EstoqueMarmitas: 'estoqueMarmitas', Livros: 'livros', Leituras: 'leituras', Grifos: 'grifos', Fontes: 'fontes', Colecoes: 'colecoes', Pastas: 'pastas', Exercicios: 'exercicios', MeusTreinos: 'meusTreinos', Treinos: 'treinos', TreinosExercicios: 'treinosEx', Programas: 'programas', ProgramasTreinos: 'programasTreinos', TreinosPlanejados: 'planejados', Reunioes: 'reunioes', Contas: 'contas', Cartoes: 'cartoes', Categorias: 'categorias', Lancamentos: 'lancamentos', Faturas: 'faturas', Financiamentos: 'financiamentos', Fixas: 'fixas', Orcamentos: 'orcamentos', Evolucao: 'evolucao', Preferencias: 'prefs' };
const NUMEROS = { Tarefas: ['dia_mes'], Evolucao: ['xp', 'regra'], Metas: ['alvo'], Agua: ['quantidade_ml'], Sono: ['minutos', 'nota', 'despertares', 'nota_relogio'], Perfil: ['peso_kg', 'altura_cm', 'massa_gorda_kg', 'massa_magra_kg', 'massa_muscular_kg'], Suplementos: ['dose', 'avisar_dias'], SuplementosDia: ['quantidade'], EstoqueSuplementos: ['quantidade'], Alimentos: ['porcao_g', 'kcal', 'proteina_g', 'carbo_g', 'acucar_g', 'acucar_add_g', 'gordura_g', 'fibra_g', 'medida_g'], Marmitas: ['avisar_em'], MarmitasItens: ['ordem', 'gramas', 'kcal', 'proteina_g', 'carbo_g', 'acucar_g', 'acucar_add_g', 'gordura_g', 'fibra_g'], EstoqueMarmitas: ['quantidade'], Refeicoes: ['marmitas', 'gramas', 'kcal', 'proteina_g', 'carbo_g', 'acucar_g', 'acucar_add_g', 'gordura_g', 'fibra_g'], Livros: ['paginas', 'pagina_inicial'], Leituras: ['pagina'], Grifos: ['favorito'], MeusTreinos: ['minutos', 'minutos_max'], Treinos: ['minutos', 'esforco', 'kcal_ativas', 'kcal_totais', 'distancia_km', 'fc_media'], TreinosExercicios: ['item', 'ordem', 'series', 'repeticoes', 'carga_kg', 'repeticoes_max'], ProgramasTreinos: ['dia_n', 'ordem'], Contas: ['saldo_inicial'], Cartoes: ['vencimento'], Lancamentos: ['valor', 'valor_previsto', 'parcela', 'parcelas', 'juros'], Faturas: ['valor_fechado', 'valor_banco', 'valor_pago', 'restante'], Financiamentos: ['saldo_inicial', 'parcela_inicial', 'parcelas', 'valor_parcela', 'vencimento'], Fixas: ['valor', 'dia_mes', 'a_cada'], Orcamentos: ['valor'] }; // colunas que são número
const TEXTOS = { Lembretes: ['dia', 'hora'], Tarefas: ['dias_semana', 'hora', 'inicio', 'data'], Conclusoes: ['dia'], Agua: ['dia'], Sono: ['dia', 'deitou', 'acordou', 'obs'], Perfil: ['dia', 'nome', 'apelido', 'nascimento'], Suplementos: ['nome'], SuplementosDia: ['dia'], Alimentos: ['nome', 'medida', 'fonte'], Refeicoes: ['dia', 'refeicao', 'alimento'], Marmitas: ['nome'], MarmitasItens: ['alimento'], Livros: ['titulo', 'autor'], Leituras: ['dia'], Evolucao: ['ref', 'dia', 'motivo'], Metas: ['titulo', 'unidade', 'dias_semana', 'inicio', 'fim', 'filtro'], Grifos: ['titulo', 'texto', 'fonte', 'pagina', 'colecao', 'tags', 'pasta'], Fontes: ['titulo', 'autor'], Colecoes: ['nome'], Pastas: ['nome'], Exercicios: ['nome', 'obs', 'variacao'], MeusTreinos: ['nome', 'obs'], Treinos: ['dia', 'nome', 'hora', 'local', 'obs'], TreinosExercicios: ['exercicio', 'descanso', 'obs'], Programas: ['nome', 'duracao', 'ritmos', 'inicio'], TreinosPlanejados: ['dia', 'nome', 'programa', 'adiado_de'], Reunioes: ['titulo', 'tipo', 'dia', 'hora', 'hora_fim', 'local', 'pessoas', 'obs', 'repete_ate', 'pular'], Contas: ['apelido', 'banco', 'agencia', 'conta', 'saldo_desde'], Cartoes: ['apelido', 'final'], Categorias: ['nome'], Lancamentos: ['dia', 'descricao', 'pago_em', 'fatura', 'tags', 'descricao_banco', 'obs'], Faturas: ['mes', 'fechada_em', 'pago_em'], Financiamentos: ['nome', 'credor', 'saldo_desde'], Fixas: ['descricao', 'tags', 'inicio', 'fim', 'pular'], Orcamentos: ['inicio'] }; // continuam texto

const cfg = window.GUIA_CONFIG || {};
const temGoogle = !!cfg.googleClientId; // sem ID do Google, só existe a opção "sem conta"
// Só o Drive, e só os arquivos criados pelo app. Sem openid/email: assim o Google mostra uma tela só.
const ESCOPOS = 'https://www.googleapis.com/auth/drive.file';

// ---------- Utilidades ----------
const $ = (id) => document.getElementById(id);
const dd = (n) => String(n).padStart(2, '0');
const iso = (d) => d.getFullYear() + '-' + dd(d.getMonth() + 1) + '-' + dd(d.getDate());
const hoje = () => iso(new Date());
const diaCurto = (dia) => { const [, m, d] = dia.split('-'); return d + '/' + m; };
const NOMES_DIA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const nomeMes = (ym) => { const [a, m] = ym.split('-'); const t = MESES[Number(m) - 1]; return t.charAt(0).toUpperCase() + t.slice(1) + ' ' + a; };
const somaMes = (ym, n) => { const [a, m] = ym.split('-').map(Number); const d = new Date(a, m - 1 + n, 1); return d.getFullYear() + '-' + dd(d.getMonth() + 1); };
const novoId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
const base = () => location.origin + location.pathname.replace(/index\.html$/, '');
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
const semAcento = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const guardar = {
  ler(k, padrao) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : padrao; } catch (e) { return padrao; } },
  gravar(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; /* sem armazenamento */ } },
  apagar(k) { try { localStorage.removeItem(k); } catch (e) { /* */ } },
};

// aviso rápido (erros e dicas), logo acima do menu
let avisoTimer;
function avisar(txt, ms) {
  const a = $('aviso'); a.textContent = txt; a.classList.add('ver');
  clearTimeout(avisoTimer); avisoTimer = setTimeout(() => a.classList.remove('ver'), ms || 2600);
}

// ---------- Sessão: quem está usando e de que forma ----------
// sessao = { modo: 'google' } | { modo: 'local', id }   (fica até a pessoa tocar em Sair)
const CHAVE_TOKEN = 'guia-token';
const CHAVE_CONTA = 'guia-conta';
const CHAVE_LOCAIS = 'guia-locais'; // usuários sem conta deste aparelho: [{ id, nome, sal, pin }]
let sessao = guardar.ler('guia-sessao', null);
const ehGoogle = () => !!(sessao && sessao.modo === 'google');
const ehLocal = () => !!(sessao && sessao.modo === 'local');
let locais = guardar.ler(CHAVE_LOCAIS, []);
const usuarioLocal = () => (ehLocal() ? locais.find((u) => u.id === sessao.id) : null);
function definirSessao(s) { sessao = s; if (s) guardar.gravar('guia-sessao', s); else guardar.apagar('guia-sessao'); }

// ---------- Dados no aparelho (cópia + fila de pendências para o Drive) ----------
// Google: 'guia-dados'. Sem conta: 'guia-local-<id>' (um por usuário do aparelho).
const chaveDados = () => (ehGoogle() ? 'guia-dados' : ehLocal() ? 'guia-local-' + sessao.id : null);
const estadoVazio = () => { const e = { fila: [] }; Object.values(CHAVES).forEach((k) => { e[k] = []; }); return e; };
let estado = estadoVazio();
let versaoEstado = 0; // muda a cada alteração dos dados (para contas guardadas saberem que venceram)
function carregarEstado() {
  estado = Object.assign(estadoVazio(), chaveDados() ? guardar.ler(chaveDados(), {}) : {});
  versaoEstado++;
  estado.fila = estado.fila.filter((f) => TABELAS[f.tabela]); // abas que deixaram de existir
}
// espaço do navegador cheio (ele é dividido com os outros apps da família): avisa, uma vez por abertura, em vez de falhar calado
let avisouEspaco = false;
let naoCoube = false; // a última gravação no aparelho falhou
const salvarEstado = () => {
  versaoEstado++;
  if (!chaveDados()) return;
  naoCoube = !guardar.gravar(chaveDados(), estado);
  if (!naoCoube || avisouEspaco) return;
  avisouEspaco = true;
  setTimeout(() => alert('O espaço deste navegador está cheio e o Gênese não conseguiu salvar no aparelho. ' +
    (ehGoogle() ? 'Mantenha o app aberto, com internet, até os registros subirem para o Drive.' : 'Faça um backup no Perfil antes de fechar o app.')), 0);
};
const listaDe = (tabela) => estado[CHAVES[tabela]];

let emLote = false; // registrando muitos itens de uma vez: grava no aparelho só no fim
function registrar(tabela, item) {
  listaDe(tabela).push(item);
  if (ehGoogle()) estado.fila.push({ op: 'add', tabela, item });
  if (!emLote) salvarEstado();
}
function emLoteDe(fn) { emLote = true; try { fn(); } finally { emLote = false; salvarEstado(); } }
function remover(tabela, id) {
  estado[CHAVES[tabela]] = listaDe(tabela).filter((r) => r.id !== id);
  if (ehGoogle()) {
    const antes = estado.fila.length;
    // se ainda não saiu para a planilha, basta tirar da fila. Se já saiu (f.enviado), pode ter chegado lá: precisa do "apagar"
    estado.fila = estado.fila.filter((f) => !(f.op === 'add' && !f.enviado && f.item.id === id));
    if (estado.fila.length === antes) estado.fila.push({ op: 'del', tabela, id });
  }
  if (!emLote) salvarEstado();
}

// troca vários itens (mesmo id) de uma vez: primeiro todos os "apagar", depois todos os "incluir"
function substituirVarios(tabela, itens) {
  if (!itens.length) return;
  const ids = {}; itens.forEach((x) => { ids[x.id] = 1; });
  estado[CHAVES[tabela]] = listaDe(tabela).filter((r) => !ids[r.id]);
  if (ehGoogle()) {
    const naFila = {}; estado.fila.forEach((f) => { if (f.op === 'add' && !f.enviado && ids[f.item.id]) naFila[f.item.id] = 1; });
    estado.fila = estado.fila.filter((f) => !(f.op === 'add' && !f.enviado && ids[f.item.id]));
    itens.forEach((x) => { if (!naFila[x.id]) estado.fila.push({ op: 'del', tabela, id: x.id }); });
  }
  itens.forEach((x) => { listaDe(tabela).push(x); if (ehGoogle()) estado.fila.push({ op: 'add', tabela, item: x }); });
  if (!emLote) salvarEstado();
}

// ---------- Preferências (aba Preferencias: vale a linha mais recente de cada chave) ----------
function pref(chave, padrao) {
  const ps = estado.prefs.filter((x) => x.chave === chave).sort((a, b) => (a.registrado_em < b.registrado_em ? -1 : 1));
  return ps.length ? String(ps[ps.length - 1].valor) : padrao;
}
function definirPref(chave, valor) {
  estado.prefs.filter((x) => x.chave === chave).forEach((x) => remover('Preferencias', x.id));
  registrar('Preferencias', { id: novoId(), chave, valor: String(valor), registrado_em: new Date().toISOString() });
}
