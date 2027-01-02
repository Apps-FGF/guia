/* Gênese (antes G•uia) — LifeHub pessoal, by G./LAB. O primeiro módulo é o G•uia (modulos/guia.js).
 *
 * O que NÃO mudou de nome, para não perder dados: as chaves "guia-" do aparelho,
 * o campo app "Guia" dos backups, o atalho "Guia Despertador" e o endereço /guia/.
 * Mesma base do G/inga e do G+iro (apps-fgf/ginga e apps-fgf/giro, branch gh-pages).
 *
 * Duas formas de entrar:
 *  - Google: os dados ficam numa planilha "Gênese - Dados" no Google Drive da pessoa.
 *    Permissão pedida: só drive.file = o app só enxerga os arquivos que ele mesmo criou.
 *  - Sem conta (neste aparelho): nome + PIN; os dados ficam só no navegador do aparelho,
 *    com backup/restauração por arquivo .json.
 * Não existe servidor nosso: o navegador conversa direto com o Google (ou com ninguém, no modo sem conta).
 *
 * Funciona sem internet: tudo é salvo primeiro no aparelho (fila de pendências)
 * e enviado para a planilha quando houver conexão.
 *
 * IMPORTANTE: os apps da família moram no mesmo endereço (apps-fgf.github.io), então dividem o mesmo
 * localStorage. Por isso todas as chaves deste app começam com "guia-".
 *
 * Para criar um módulo novo: adicione a aba em TABELAS (e em CHAVES),
 * e o app cria a aba nas planilhas que já existem na próxima sincronização.
 * Detalhes em docs/arquitetura.md e docs/dados.md.
 */
'use strict';

// ---------- Perfil ----------
function desenharPerfil() {
  desenharDadosPerfil();
  const u = usuarioLocal();
  if (ehGoogle()) {
    $('conta-email').textContent = (conta && conta.email) || 'Conta Google';
    $('conta-onde').textContent = 'Seus dados ficam na planilha "' + (planilha && planilha.nome ? planilha.nome : NOME_PLANILHA) + '" do seu Google Drive.';
  } else {
    $('conta-email').textContent = (u ? u.nome : 'Usuário') + ' · sem conta';
    $('conta-onde').textContent = 'Seus dados ficam só neste aparelho. Se apagar o app ou os dados do navegador, eles se perdem: faça backup.';
  }
  const ult = Number(guardar.ler(chaveBackup(), 0));
  $('backup-info').textContent = (ult ? 'Último backup neste aparelho: ' + new Date(ult).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) + '.'
    : 'Você ainda não fez backup neste aparelho.') + ' Guarde o arquivo no iCloud, no Google Drive ou no seu e-mail. Ele não tem senha: quem abrir consegue ler.';
  $('btn-apagar-local').classList.toggle('escondido', !ehLocal());
  $('btn-sair').textContent = ehLocal() ? 'Sair (trocar de usuário)' : 'Sair';
  $('versao-app').textContent = 'Versão ' + VERSAO;
  dicaInstalar($('perfil-instalar'), ehLocal());
}

// ---------- Backup ----------
// .json: backup completo, nas duas formas de entrar; pode ser restaurado aqui ou em outro aparelho (nucleo/backup.js).
// .csv: cópia para abrir no Excel ou no Google Planilhas (separada por ";"). Não serve para restaurar.
function montarCsv() {
  const cel = (v) => { const t = v === undefined || v === null ? '' : String(v); return /[;"\n\r]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
  const linhas = ['Gênese - backup de ' + new Date().toLocaleString('pt-BR')];
  Object.keys(TABELAS).forEach((t) => {
    linhas.push('', '[' + t + ']', TABELAS[t].map(cel).join(';'));
    listaDe(t).forEach((i) => linhas.push(TABELAS[t].map((c) => cel(typeof i[c] === 'number' ? String(i[c]).replace('.', ',') : i[c])).join(';')));
  });
  return '﻿' + linhas.join('\r\n');
}
function montarJson() {
  const listas = {}; Object.keys(TABELAS).forEach((t) => { listas[t] = listaDe(t); });
  const u = usuarioLocal();
  return window.GuiaBackup.montar(listas, { versao: VERSAO, nome: u ? u.nome : (conta && conta.nome) || '' });
}
const chaveBackup = () => 'guia-backup-' + (ehLocal() ? sessao.id : 'google');

async function compartilharArquivo(conteudo, nome, tipo, titulo) {
  const arq = new File([conteudo], nome, { type: tipo });
  if (navigator.canShare && navigator.canShare({ files: [arq] })) {
    try { await navigator.share({ files: [arq], title: titulo || 'Backup Gênese' }); return true; } catch (e) { if (e.name === 'AbortError') return false; }
  }
  const a = el('a'); a.href = URL.createObjectURL(arq); a.download = arq.name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  return true;
}

async function fazerBackup() {
  const ok = await compartilharArquivo(await montarJson(), NOME_PLANILHA + ' - backup ' + hoje() + '.json', 'application/json');
  if (ok) { guardar.gravar(chaveBackup(), Date.now()); avisar('Backup pronto'); desenhar(); atualizarStatus(); }
}
$('btn-backup').onclick = fazerBackup;
$('btn-csv').onclick = async () => {
  if (await compartilharArquivo(montarCsv(), NOME_PLANILHA + ' ' + hoje() + '.csv', 'text/csv')) avisar('Cópia dos dados pronta');
};

// restaurar: no Perfil (troca os dados atuais) ou na tela de entrar (cria um usuário com os dados)
let destinoImportar = null;
function escolherArquivo(destino) { destinoImportar = destino; $('arq-importar').value = ''; $('arq-importar').click(); }
$('arq-importar').addEventListener('change', async () => {
  const f = $('arq-importar').files[0]; if (!f) return;
  const b = await window.GuiaBackup.ler(await f.text(), TABELAS);
  if (b.erro) { avisar(b.erro, 6000); return; }
  if (destinoImportar === 'login') {
    const e = estadoVazio(); Object.keys(TABELAS).forEach((t) => { e[CHAVES[t]] = b.listas[t]; });
    prepararImportacaoNoLogin({ nome: b.nome, estado: e }); return;
  }
  abrirRestauracao(b);
});

// Google: só restaura com a planilha em dia, para comparar com o que está mesmo no Drive
async function planilhaEmDia() {
  if (!ehGoogle()) return true;
  if (!navigator.onLine || !tokenValido()) { sincronizar(); return false; } // com o acesso vencido, renova ao fechar a janela
  for (let i = 0; sincronizando && i < 60; i++) await new Promise((r) => setTimeout(r, 500));
  await sincronizar();
  return !sincronizando && !ultimoErro && !estado.fila.length;
}
const NOMES_ABA = { Perfil: 'Dados do perfil', Tarefas: 'Tarefas', Conclusoes: 'Tarefas marcadas como feitas', Lembretes: 'Lembretes', Metas: 'Metas', Agua: 'Registros de água', Sono: 'Noites de sono', Suplementos: 'Suplementos', SuplementosDia: 'Doses de suplemento', EstoqueSuplementos: 'Registros de estoque', Alimentos: 'Alimentos cadastrados', Refeicoes: 'Alimentos das refeições', Marmitas: 'Marmitas', MarmitasItens: 'Alimentos das marmitas', EstoqueMarmitas: 'Estoque de marmitas', Livros: 'Livros', Leituras: 'Marcações de leitura', Grifos: 'Grifos', Fontes: 'Fontes dos grifos', Colecoes: 'Coleções', Pastas: 'Pastas', Exercicios: 'Exercícios', MeusTreinos: 'Treinos salvos', Treinos: 'Treinos feitos', TreinosExercicios: 'Séries dos treinos', Programas: 'Programas de treino', ProgramasTreinos: 'Dias dos programas', TreinosPlanejados: 'Treinos planejados', Reunioes: 'Reuniões', Contas: 'Contas', Cartoes: 'Cartões', Categorias: 'Categorias de gastos', Lancamentos: 'Lançamentos', Faturas: 'Faturas fechadas', Financiamentos: 'Empréstimos e financiamentos', Fixas: 'Contas fixas', Orcamentos: 'Limites de gasto', Evolucao: 'Histórico de XP' };
function abrirRestauracao(b) {
  abrirFolha('Restaurar backup', (c) => {
    c.appendChild(el('p', 'muted pequeno', 'Backup' + (b.criado_em ? ' de ' + b.criado_em.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '') + (b.nome ? ' · ' + b.nome : '') +
      '. Ao restaurar, os dados de hoje são trocados pelos do arquivo' + (ehGoogle() ? ', aqui e na planilha do seu Google Drive.' : '.')));
    const ul = el('ul', 'lista'); ul.id = 'rb-contagem'; c.appendChild(ul);
    const contar = () => {
      ul.innerHTML = '';
      Object.keys(NOMES_ABA).forEach((t) => {
        const li = el('li'); const tx = el('div', 'item-txt'); tx.appendChild(el('span', 'ml', NOMES_ABA[t]));
        tx.appendChild(el('small', '', 'hoje: ' + listaDe(t).length + ' · no backup: ' + b.listas[t].length)); li.appendChild(tx); ul.appendChild(li);
      });
    };
    contar();
    const msg = el('p', 'msg');
    c.appendChild(el('p', 'muted pequeno', 'Primeiro guarde uma cópia do que você tem hoje. Se mudar de ideia, é só restaurar essa cópia.'));
    const b1 = el('button', 'cinza largo', '1. Guardar cópia dos dados de hoje'); b1.type = 'button'; b1.id = 'rb-copia';
    const b2 = el('button', 'primario largo espaco-cima', '2. Trocar pelos dados do backup'); b2.type = 'button'; b2.id = 'rb-trocar'; b2.disabled = true;
    const atuais = () => JSON.stringify(Object.keys(TABELAS).map(listaDe));
    let copiado = null; // como estavam os dados quando a cópia foi feita
    // sincroniza antes da cópia e de novo antes da troca: outro aparelho pode ter gravado algo nesse meio-tempo
    async function conferir() {
      b1.disabled = b2.disabled = true; msg.className = 'msg'; msg.textContent = ehGoogle() ? 'Conferindo a planilha no Drive…' : '';
      const emDia = await planilhaEmDia();
      if (!c.contains(b2)) return false; // fechou a janela enquanto conferia
      contar();
      if (!emDia) { msg.className = 'msg erro'; msg.textContent = 'Não consegui conferir a planilha no Drive. Nada foi mudado. Feche esta janela, espere o app sincronizar e tente de novo.'; return false; }
      msg.textContent = ''; b1.disabled = false; b2.disabled = copiado !== atuais();
      return true;
    }
    b1.onclick = async () => {
      const agora = atuais();
      if (!await compartilharArquivo(await montarJson(), NOME_PLANILHA + ' - antes de restaurar ' + hoje() + '.json', 'application/json')) return;
      copiado = agora; b1.textContent = '✓ Cópia dos dados de hoje pronta'; b2.disabled = false;
    };
    b2.onclick = async () => {
      if (!await conferir()) return;
      if (copiado !== atuais()) { b1.textContent = '1. Guardar cópia dos dados de hoje'; msg.className = 'msg erro'; msg.textContent = 'Chegaram registros novos do Drive. Guarde a cópia de novo antes de trocar.'; return; }
      if (!confirm('Trocar os dados de hoje pelos do backup?')) return;
      aplicarBackup(b.listas);
      fecharFolha(); salvou('Backup restaurado');
    };
    c.appendChild(b1); c.appendChild(b2); c.appendChild(msg);
    conferir();
  });
}
// muda só o que é diferente; no Google, a fila leva as mudanças para a planilha
function aplicarBackup(listas) {
  emLoteDe(() => Object.keys(TABELAS).forEach((t) => {
    const d = window.GuiaBackup.diferencas(listaDe(t), listas[t], TABELAS[t]);
    d.apagar.forEach((id) => remover(t, id));
    substituirVarios(t, d.trocar);
    d.incluir.forEach((x) => registrar(t, x));
  }));
}
$('btn-restaurar').onclick = () => escolherArquivo('perfil');
$('btn-apagar-local').onclick = () => {
  const u = usuarioLocal(); if (!u) return;
  if (!confirm('Apagar TODOS os dados de ' + u.nome + ' deste aparelho? Isso não pode ser desfeito.')) return;
  if (!confirm('Tem certeza? Se não tiver backup, os dados serão perdidos.')) return;
  guardar.apagar(chaveDados()); guardar.apagar('guia-backup-' + u.id);
  locais = locais.filter((x) => x.id !== u.id); guardar.gravar(CHAVE_LOCAIS, locais);
  sair(); avisar('Dados apagados deste aparelho');
};

// ---------- Modo sem conta: lembrete de backup e dica de instalar ----------
function desenharAlertaBackup() {
  const box = $('alerta-backup');
  let atrasado = false, ult = 0;
  if (ehLocal() && secao === 'inicio') {
    ult = Number(guardar.ler('guia-backup-' + sessao.id, 0));
    const u = usuarioLocal();
    const desde = ult || (u && u.criado_em ? Date.parse(u.criado_em) : Date.now());
    atrasado = Date.now() - desde > 7 * 86400000;
  }
  box.classList.toggle('escondido', !atrasado);
  if (!atrasado) return;
  box.innerHTML = '';
  box.appendChild(el('span', '', ult ? 'Seu último backup tem mais de 7 dias.' : 'Você ainda não fez backup dos seus dados.'));
  const b = el('button', 'link', 'Fazer backup'); b.type = 'button'; b.onclick = fazerBackup; box.appendChild(b);
}
const instalado = () => !!(navigator.standalone || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches));
function dicaInstalar(box, mostrarSe) {
  if (!mostrarSe || instalado()) { box.classList.add('escondido'); return; }
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  box.innerHTML = '<b>Instale o app na tela de início.</b> Assim ele abre como um app e o aparelho guarda seus dados com mais segurança. ' +
    (ios ? 'No Safari, toque em <b>Compartilhar</b> e depois em <b>Adicionar à Tela de Início</b>.'
      : 'No Chrome, abra o menu <b>⋮</b> e toque em <b>Instalar app</b> (ou <b>Adicionar à tela inicial</b>).');
  box.classList.remove('escondido');
}

// ---------- Desenho geral ----------
function desenhar() {
  if ($('tela-app').classList.contains('escondido')) return;
  const t = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  $('data-hoje').textContent = t.charAt(0).toUpperCase() + t.slice(1);
  desenharAlertaBackup();
  if (secao === 'inicio') desenharInicio();
  else if (secao === 'painel') desenharPainel();
  else if (secao === 'metas') desenharMetas();
  else if (secao === 'tarefas') desenharTarefasDoDia();
  else if (secao === 'lembretes') desenharLembretes();
  else if (secao === 'agenda') desenharAgenda();
  else if (secao === 'reunioes') desenharReunioes();
  else if (secao === 'todas-tarefas') desenharTarefas();
  else if (secao === 'concluidos') desenharConcluidos();
  else if (secao === 'hidratacao') desenharHidratacao();
  else if (secao === 'sono') desenharSono();
  else if (TELAS_TREINO[secao]) TELAS_TREINO[secao]();
  else if (TELAS_GIRO[secao]) TELAS_GIRO[secao]();
  else if (secao === 'suplementacao') desenharSuplementacao();
  else if (secao === 'nutricao') desenharNutricao();
  else if (secao === 'alimentos') desenharAlimentos();
  else if (secao === 'marmitas') desenharMarmitas();
  else if (secao === 'biblioteca') desenharBiblioteca();
  else if (repositorio.telas.includes(secao)) repositorio.desenhar(secao);
  else if (secao === 'perfil') desenharPerfil();
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden || $('tela-app').classList.contains('escondido')) return;
  evolucao.conciliar(); desenhar(); sincronizar(); // o dia pode ter virado
});
window.addEventListener('online', sincronizar);
window.addEventListener('offline', atualizarStatus);

// ---------- Entrar sem conta (nome + PIN, dados só neste aparelho) ----------
// O PIN só tranca a entrada neste aparelho (não criptografa os dados). Guardamos um resumo (hash) dele, nunca o PIN.
async function resumoPin(sal, pin) {
  const txt = 'guia:' + sal + ':' + pin;
  if (window.crypto && crypto.subtle) {
    const b = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt)));
    return Array.from(b).map((x) => x.toString(16).padStart(2, '0')).join('');
  }
  let h = 5381; for (let i = 0; i < txt.length; i++) h = ((h * 33) ^ txt.charCodeAt(i)) >>> 0;
  return 'x' + h.toString(16);
}
let llModo = 'criar';       // 'criar' | 'entrar'
let llEscolhido = null;     // usuário escolhido para entrar
let importando = null;      // backup carregado na tela de entrar, esperando nome + PIN
const msgLocal = (t, erro) => { $('msg-local').className = 'msg' + (erro ? ' erro' : ''); $('msg-local').textContent = t || ''; };

function abrirLoginLocal(modo) {
  $('login-escolha').classList.add('escondido'); $('login-local').classList.remove('escondido');
  llModo = modo || (locais.length ? 'entrar' : 'criar');
  if (llModo === 'entrar' && !llEscolhido && locais.length === 1) llEscolhido = locais[0];
  desenharLoginLocal();
}
function desenharLoginLocal() {
  const criar = llModo === 'criar';
  $('ll-titulo').textContent = importando ? 'Restaurar backup' : criar ? 'Criar usuário neste aparelho' : 'Quem está usando?';
  const box = $('ll-contas'); box.innerHTML = '';
  box.classList.toggle('escondido', criar);
  if (!criar) locais.forEach((u) => {
    const b = el('button', '', u.nome); b.type = 'button'; b.setAttribute('aria-pressed', String(!!llEscolhido && llEscolhido.id === u.id));
    b.onclick = () => { llEscolhido = u; desenharLoginLocal(); $('ll-pin').focus(); };
    box.appendChild(b);
  });
  $('ll-rot-nome').classList.toggle('escondido', !criar);
  $('ll-rot-pin2').classList.toggle('escondido', !criar);
  $('ll-pin').closest('label').classList.toggle('escondido', !criar && !llEscolhido);
  $('ll-entrar').classList.toggle('escondido', !criar && !llEscolhido);
  $('ll-entrar').textContent = criar ? (importando ? 'Restaurar e entrar' : 'Criar e entrar') : 'Entrar';
  $('ll-alternar').classList.toggle('escondido', !!importando || (criar && !locais.length));
  $('ll-alternar').textContent = criar ? 'Já tenho usuário neste aparelho' : 'Criar outro usuário';
  $('ll-importar').classList.toggle('escondido', !!importando);
  $('ll-pin').value = ''; $('ll-pin2').value = '';
  dicaInstalar($('ll-instalar'), true);
}
function prepararImportacaoNoLogin(b) {
  importando = b; llModo = 'criar'; desenharLoginLocal();
  $('ll-nome').value = b.nome;
  msgLocal('Backup carregado' + (b.nome ? ' (' + b.nome + ')' : '') + '. Confirme o nome e crie um PIN para entrar.');
}
$('btn-local').onclick = () => { msgLocal(''); abrirLoginLocal(); };
$('ll-alternar').onclick = () => { msgLocal(''); llEscolhido = null; abrirLoginLocal(llModo === 'criar' ? 'entrar' : 'criar'); };
$('ll-importar').onclick = () => escolherArquivo('login');
$('ll-voltar').onclick = () => {
  importando = null; llEscolhido = null; msgLocal('');
  $('login-local').classList.add('escondido'); $('login-escolha').classList.remove('escondido');
};
$('form-local').addEventListener('submit', async (e) => {
  e.preventDefault();
  const pin = $('ll-pin').value.trim();
  if (!/^\d{4,6}$/.test(pin)) { msgLocal('O PIN deve ter de 4 a 6 números.', true); $('ll-pin').focus(); return; }
  if (llModo === 'entrar') {
    if (!llEscolhido) return;
    if (await resumoPin(llEscolhido.sal, pin) !== llEscolhido.pin) { msgLocal('PIN incorreto.', true); $('ll-pin').value = ''; $('ll-pin').focus(); return; }
    entrarLocal(llEscolhido); return;
  }
  const nome = $('ll-nome').value.trim().replace(/\s+/g, ' ');
  if (nome.length < 2) { msgLocal('Digite seu nome.', true); $('ll-nome').focus(); return; }
  if (locais.some((u) => u.nome.toLowerCase() === nome.toLowerCase())) { msgLocal('Já existe um usuário com esse nome neste aparelho.', true); return; }
  if (pin !== $('ll-pin2').value.trim()) { msgLocal('Os dois PINs não são iguais.', true); $('ll-pin2').focus(); return; }
  const u = { id: novoId(), nome, sal: novoId(), criado_em: new Date().toISOString() };
  u.pin = await resumoPin(u.sal, pin);
  locais.push(u); guardar.gravar(CHAVE_LOCAIS, locais);
  if (importando) guardar.gravar('guia-local-' + u.id, importando.estado);
  importando = null;
  entrarLocal(u);
});
function entrarLocal(u) {
  definirSessao({ modo: 'local', id: u.id });
  llEscolhido = null; msgLocal(''); $('ll-nome').value = '';
  // pede ao navegador para não apagar os dados do app quando faltar espaço
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* */ }
  abrirApp();
}

// ---------- Mudar a forma de acesso (sem conta ↔ Google), a qualquer momento ----------
// Sem conta → Google: confirma o PIN, entra no Google e o app junta os dados do aparelho aos do Drive.
//   Depois que tudo subiu para o Drive, o usuário sem conta é apagado do aparelho.
// Google → sem conta: o acesso ao Google tem de estar válido e sincronizado; a pessoa cria nome + PIN,
//   os dados são copiados para o aparelho e o app sai do Google. A planilha continua no Drive.
const CHAVE_MIGRAR = 'guia-migrar'; // { de: 'local', id, fase: 'copiar'|'enviar' } | { de: 'google', fase: 'confirmar' }
const migracao = () => guardar.ler(CHAVE_MIGRAR, null);

function continuarMigracao() {
  const m = migracao();
  if (!m || m.de !== 'local' || m.fase !== 'copiar' || !ehGoogle()) return;
  const dados = guardar.ler('guia-local-' + m.id, null);
  if (dados) juntarDados(dados);
  guardar.gravar(CHAVE_MIGRAR, Object.assign({}, m, { fase: 'enviar' }));
}
// chamado depois de cada sincronização: quando a fila esvazia, os dados do aparelho já estão no Drive
function concluirMigracao() {
  const m = migracao();
  if (!m || m.de !== 'local' || m.fase !== 'enviar' || !ehGoogle() || ultimoErro || estado.fila.length) return;
  guardar.apagar('guia-local-' + m.id); guardar.apagar('guia-backup-' + m.id);
  locais = locais.filter((x) => x.id !== m.id); guardar.gravar(CHAVE_LOCAIS, locais);
  guardar.apagar(CHAVE_MIGRAR);
  avisar('Pronto! Seus dados agora ficam no seu Google Drive.');
}

function abrirTrocaAcesso() {
  abrirFolha('Forma de acesso', (c) => {
    const u = usuarioLocal();
    const atual = el('div', 'acesso-atual');
    atual.appendChild(el('small', 'muted', 'Hoje você usa'));
    atual.appendChild(el('b', '', ehGoogle() ? 'Conta Google' + (conta && conta.email ? ' · ' + conta.email : '') : 'Sem conta, neste aparelho' + (u ? ' · ' + u.nome : '')));
    atual.appendChild(el('small', 'muted', ehGoogle() ? 'Dados na planilha do seu Google Drive, em qualquer aparelho.' : 'Dados só neste aparelho, protegidos pelo seu PIN.'));
    c.appendChild(atual);
    if (ehLocal()) montarLocalParaGoogle(c, u); else montarGoogleParaLocal(c);
    if (emBoasVindas) {
      // ainda no primeiro acesso: dá para desistir e voltar à tela de entrar
      const v = el('button', 'link centro-bloco espaco-cima', ehLocal() ? 'Desistir deste usuário e voltar à tela de entrar' : 'Sair e voltar à tela de entrar'); v.type = 'button';
      v.onclick = () => {
        if (ehLocal()) {
          if (!confirm('Apagar o usuário ' + (u ? u.nome : '') + ' que você acabou de criar e voltar à tela de entrar?')) return;
          guardar.apagar(chaveDados()); locais = locais.filter((x) => !u || x.id !== u.id); guardar.gravar(CHAVE_LOCAIS, locais);
        }
        fecharFolha(); emBoasVindas = false; sair();
      };
      c.appendChild(v);
    }
  });
}

const ICONE_GOOGLE = '<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.8 6C12.3 13.6 17.6 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 7l7.5 5.8c4.4-4 6.8-10 6.8-17.3z"/><path fill="#FBBC05" d="M10.4 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.8-6C1 16.6 0 20.2 0 24s1 7.4 2.6 10.7l7.8-6z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.4 0-11.7-4.1-13.6-9.8l-7.8 6C6.6 42.6 14.6 48 24 48z"/></svg>';

function montarLocalParaGoogle(c, u) {
  c.appendChild(el('div', 'sub-rotulo', 'Passar para a conta Google'));
  if (!temGoogle) { c.appendChild(el('p', 'muted pequeno', 'Esta instalação do app não tem a entrada com Google configurada.')); return; }
  c.appendChild(el('p', 'muted pequeno', 'Seus dados vão para uma planilha no seu Google Drive e você passa a entrar de qualquer aparelho. ' +
    'O que você já registrou aqui é levado junto; depois que tudo chegar ao Drive, o usuário sem conta sai deste aparelho.'));
  const f = el('form', 'formulario');
  const l = el('label', '', 'Para confirmar, digite seu PIN'); const i = el('input'); i.type = 'password'; i.inputMode = 'numeric'; i.maxLength = 6; i.autocomplete = 'off'; i.placeholder = '••••';
  l.appendChild(i); f.appendChild(l);
  const msg = el('p', 'msg erro'); f.appendChild(msg);
  const b = el('button', 'google'); b.type = 'submit';
  b.innerHTML = ICONE_GOOGLE + ' Confirmar e entrar com Google';
  f.appendChild(b);
  f.onsubmit = async (e) => {
    e.preventDefault();
    if (!u) return;
    if (!navigator.onLine) { msg.textContent = 'Precisa de internet para entrar no Google.'; return; }
    if (await resumoPin(u.sal, i.value.trim()) !== u.pin) { msg.textContent = 'PIN incorreto.'; i.value = ''; i.focus(); return; }
    salvarEstado();
    guardar.gravar(CHAVE_MIGRAR, { de: 'local', id: u.id, fase: 'copiar', em: Date.now() });
    // começa limpo do lado do Google neste aparelho
    token = null; conta = null; [CHAVE_TOKEN, CHAVE_CONTA, 'guia-dados', 'guia-planilha', 'guia-renovou', 'guia-sinc'].forEach(guardar.apagar);
    msg.className = 'msg'; msg.textContent = 'Abrindo o Google…';
    irParaGoogle(false);
  };
  c.appendChild(f);
  setTimeout(() => i.focus(), 80);
}

function montarGoogleParaLocal(c) {
  c.appendChild(el('div', 'sub-rotulo', 'Passar a usar sem conta, só neste aparelho'));
  c.appendChild(el('p', 'muted pequeno', 'Seus dados são copiados para este aparelho e o app sai da sua conta Google. ' +
    'A planilha continua no seu Drive (você pode apagá-la lá, se quiser). Sem conta, os dados ficam só neste aparelho: faça backups.'));
  const box = el('div'); c.appendChild(box);
  const pronto = () => ehGoogle() && tokenValido() && navigator.onLine && !estado.fila.length && !ultimoErro && !sincronizando;
  function desenharPasso() {
    box.innerHTML = '';
    if (!navigator.onLine) { box.appendChild(el('p', 'msg erro', 'Conecte-se à internet: antes de trocar, o app confere que tudo está no Drive.')); return; }
    if (!tokenValido()) {
      box.appendChild(el('p', 'muted pequeno', 'Para sua segurança, confirme que é você entrando no Google de novo.'));
      const b = el('button', 'google', 'Confirmar no Google'); b.type = 'button';
      b.onclick = () => { guardar.gravar(CHAVE_MIGRAR, { de: 'google', fase: 'confirmar', em: Date.now() }); guardar.apagar('guia-renovou'); irParaGoogle(false); };
      box.appendChild(b); return;
    }
    if (!pronto()) {
      const aberta = () => !$('folha').classList.contains('escondido') && box.isConnected;
      if (ultimoErro && !sincronizando) {
        box.appendChild(el('p', 'msg erro', ultimoErro));
        const b = el('button', 'cinza largo', 'Tentar de novo'); b.type = 'button';
        b.onclick = () => { ultimoErro = ''; box.innerHTML = ''; box.appendChild(el('p', 'muted pequeno', 'Conferindo se está tudo salvo no Drive…')); sincronizar().then(() => { if (aberta()) desenharPasso(); }); };
        box.appendChild(b); return;
      }
      box.appendChild(el('p', 'muted pequeno', 'Conferindo se está tudo salvo no Drive…'));
      if (sincronizando) setTimeout(() => { if (aberta()) desenharPasso(); }, 700);
      else sincronizar().then(() => { if (aberta()) desenharPasso(); });
      return;
    }
    const f = el('form', 'formulario');
    const ln = el('label', '', 'Seu nome'); const n = el('input'); n.maxLength = 40; n.value = ((conta && conta.nome) || '').split(' ')[0]; n.autocomplete = 'off'; ln.appendChild(n); f.appendChild(ln);
    const lp = el('label', '', 'Crie um PIN (4 a 6 números)'); const p1 = el('input'); p1.type = 'password'; p1.inputMode = 'numeric'; p1.maxLength = 6; p1.autocomplete = 'off'; p1.placeholder = '••••'; lp.appendChild(p1); f.appendChild(lp);
    const lp2 = el('label', '', 'Repita o PIN'); const p2 = el('input'); p2.type = 'password'; p2.inputMode = 'numeric'; p2.maxLength = 6; p2.autocomplete = 'off'; p2.placeholder = '••••'; lp2.appendChild(p2); f.appendChild(lp2);
    const msg = el('p', 'msg erro'); f.appendChild(msg);
    const b = el('button', 'primario largo', 'Copiar para este aparelho e sair do Google'); b.type = 'submit'; f.appendChild(b);
    f.onsubmit = async (e) => {
      e.preventDefault();
      const nome = n.value.trim().replace(/\s+/g, ' ');
      if (nome.length < 2) { msg.textContent = 'Digite seu nome.'; n.focus(); return; }
      if (locais.some((x) => x.nome.toLowerCase() === nome.toLowerCase())) { msg.textContent = 'Já existe um usuário com esse nome neste aparelho.'; n.focus(); return; }
      if (!/^\d{4,6}$/.test(p1.value.trim())) { msg.textContent = 'O PIN deve ter de 4 a 6 números.'; p1.focus(); return; }
      if (p1.value.trim() !== p2.value.trim()) { msg.textContent = 'Os dois PINs não são iguais.'; p2.focus(); return; }
      if (!pronto()) { desenharPasso(); return; }
      const u = { id: novoId(), nome, sal: novoId(), criado_em: new Date().toISOString() };
      u.pin = await resumoPin(u.sal, p1.value.trim());
      const copia = estadoVazio();
      Object.values(CHAVES).forEach((k) => { copia[k] = JSON.parse(JSON.stringify(estado[k] || [])); });
      guardar.gravar('guia-local-' + u.id, copia);
      locais.push(u); guardar.gravar(CHAVE_LOCAIS, locais);
      // sai do Google (revoga o acesso e apaga a cópia do Google deste aparelho)
      if (token) fetch('https://oauth2.googleapis.com/revoke?token=' + encodeURIComponent(token.valor), { method: 'POST' }).catch(() => {});
      token = null; conta = null; planilha = null;
      [CHAVE_TOKEN, CHAVE_CONTA, 'guia-dados', 'guia-planilha', 'guia-renovou', 'guia-sinc', CHAVE_MIGRAR].forEach(guardar.apagar);
      fecharFolha(); emBoasVindas = false;
      entrarLocal(u);
      avisar('Pronto! Agora seus dados ficam só neste aparelho.');
    };
    box.appendChild(f);
  }
  desenharPasso();
}
$('btn-acesso').onclick = abrirTrocaAcesso;
$('bv-acesso').onclick = abrirTrocaAcesso;

// ---------- Boas-vindas (só no primeiro acesso) ----------
let emBoasVindas = false;
function abrirBoasVindas() {
  emBoasVindas = true;
  const u = usuarioLocal();
  const nome = ((u ? u.nome : (conta && conta.nome)) || '').split(' ')[0];
  $('bv-ola').textContent = nome ? 'Boas-vindas, ' + nome + '!' : 'Boas-vindas!';
  mostrar('boas-vindas');
}
$('bv-continuar').onclick = () => {
  definirPref('boas_vindas', new Date().toISOString());
  emBoasVindas = false;
  secao = 'inicio';
  entrarNoApp();
  avisar('Tudo pronto!');
};

// ---------- Abrir o app ----------
async function abrirApp() {
  carregarEstado();
  $('tela-app').classList.remove('carregando');
  // Google, primeira vez neste aparelho: traz os dados do Drive antes (a pessoa pode já ter usado em outro aparelho)
  const m = migracao();
  if (ehGoogle() && ((!pref('boas_vindas', '') && !guardar.ler('guia-sinc', 0)) || (m && m.de === 'local' && m.fase === 'copiar')) && navigator.onLine && tokenValido()) {
    mostrar('login');
    $('login-escolha').classList.remove('escondido'); $('login-local').classList.add('escondido');
    $('msg-login').className = 'msg'; $('msg-login').textContent = 'Carregando seus dados do Drive…';
    await sincronizar();
    $('msg-login').textContent = '';
  }
  if (!pref('boas_vindas', '')) { abrirBoasVindas(); return; }
  entrarNoApp();
  // voltou do Google para confirmar a troca para "sem conta": continua de onde parou
  if (ehGoogle() && m && m.de === 'google') { guardar.apagar(CHAVE_MIGRAR); irPara('perfil'); abrirTrocaAcesso(); }
}
function entrarNoApp() {
  mostrar('app');
  if (ehLocal()) dadosProntos(); // no Google, quem chama é a sincronização
  evolucao.conciliar();
  irPara(secao); atualizarStatus(); sincronizar();
}

// ---------- Início ----------
montarMenus();
(function iniciar() {
  if (!temGoogle) { ['btn-google', 'txt-google', 'ou-google'].forEach((id) => $(id).classList.add('escondido')); }
  const ret = temGoogle ? lerRetornoDoGoogle() : null;
  if (ret && ret.ok) { definirSessao({ modo: 'google' }); guardar.apagar('guia-renovou'); }
  if (ret && ret.erro) {
    const mg = migracao();
    if (mg && mg.de === 'local' && locais.some((x) => x.id === mg.id)) {
      // desistiu de passar para o Google: continua sem conta, como estava
      guardar.apagar(CHAVE_MIGRAR); definirSessao({ modo: 'local', id: mg.id }); abrirApp();
      avisar('Você continua sem conta, neste aparelho.'); return;
    }
    if (mg && mg.de === 'google') guardar.apagar(CHAVE_MIGRAR);
    const jaEntrou = ehGoogle() && !!conta;
    if (jaEntrou && (ret.erro === 'interaction_required' || ret.erro === 'login_required' || ret.erro === 'consent_required')) {
      ultimoErro = 'Toque em "Sincronizar" para entrar de novo no Google.';
      abrirApp(); return;
    }
    if (jaEntrou && ret.erro === 'access_denied') { abrirApp(); return; }
    if (!jaEntrou) definirSessao(null);
    mostrar('login');
    $('msg-login').className = 'msg erro';
    $('msg-login').textContent = ret.erro === 'access_denied' ? 'Você cancelou a entrada com o Google.'
      : ret.erro === 'sem_drive' ? 'Para guardar seus dados, marque a permissão do Google Drive ao entrar.'
      : 'Não foi possível entrar (' + ret.erro + '). Tente de novo.';
    return;
  }
  if (ehLocal() && !usuarioLocal()) definirSessao(null); // usuário apagado
  if (ehGoogle() && !temGoogle) definirSessao(null);
  if (ehLocal() || (ehGoogle() && (tokenValido() || conta))) { abrirApp(); return; }
  definirSessao(null);
  mostrar('login');
})();

// Menu de baixo: é um componente só, fora da área que rola, com a mesma altura em todas as páginas.
// No app instalado do iPhone, o iOS às vezes deixa uma faixa no fim da tela fora da página.
// O styles.css pede a tela inteira de volta (html em display-mode: standalone). Enquanto a faixa existir, o menu
// tira o espaço extra de baixo; quando o iOS devolve a área, vem um resize e a conta é refeita.
function colarMenu() {
  const menu = document.querySelector('.menu');
  if (!menu) return;
  let faixa = 0;
  if (navigator.standalone && window.innerWidth < 700) {
    const retrato = window.matchMedia('(orientation: portrait)').matches;
    faixa = Math.round((retrato ? screen.height : screen.width) - window.innerHeight);
  }
  menu.classList.toggle('sem-folga', faixa > 1 && faixa < 120);
}
['resize', 'orientationchange', 'pageshow', 'load'].forEach((ev) => window.addEventListener(ev, () => setTimeout(colarMenu, 60)));
colarMenu();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  // Atualização automática: procura versão nova ao abrir/voltar para o app e a cada 30 min.
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((reg) => {
    const procurar = () => reg.update().catch(() => {});
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') procurar(); });
    window.addEventListener('focus', procurar);
    setInterval(procurar, 30 * 60 * 1000);
  }).catch(() => {});
  let jaTinhaVersao = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (jaTinhaVersao) $('nova-versao').classList.remove('escondido');
    jaTinhaVersao = true;
  });
  $('nv-atualizar').addEventListener('click', () => location.reload());
}
