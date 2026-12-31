/* Avisos no aparelho (web push), pelo serviço da própria pessoa no Google Apps Script (servicos/avisos/Codigo.gs).
 * Como funciona e como instalar: docs/avisos.md.
 *
 * A configuração é deste aparelho, não da conta: não vai para a planilha nem para o backup, porque o endereço é secreto.
 */
'use strict';

const CHAVE_AVISOS = 'guia-avisos'; // { endereco, publica, endpoint }
const configAvisos = () => guardar.ler(CHAVE_AVISOS, null);
const temAvisos = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const ENDERECO_AVISOS = /^https:\/\/script\.google\.com\/(?:a\/[^/?#]+\/)?macros\/(?:s|a\/[^/?#]+\/s)\/[\w-]+\/exec\?chave=[\w-]+$/;

// o endereço colado traz a chave: https://script.google.com/macros/s/.../exec?chave=...
const enderecoComAcao = (endereco, acao) => endereco + '&acao=' + acao;
async function pedirAoServico(url, opcoes) {
  let r;
  try { r = await (await fetch(url, opcoes)).json(); }
  catch (e) { throw new Error('O serviço não respondeu. Confira a internet e o endereço.'); }
  if (r.erro === 'chave') throw new Error('O serviço recusou a chave. Copie o endereço de novo.');
  if (r.erro) throw new Error('O serviço recusou o pedido (' + r.erro + ').');
  return r;
}
// texto puro de propósito: com outro tipo, o navegador faria uma consulta prévia que o Apps Script não responde
function mandarInscricao(endereco, acao, inscricao) {
  const [url, chave] = endereco.split('?chave=');
  return pedirAoServico(url, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ chave, acao, inscricao }) });
}

const bytesDaChave = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
async function inscrever(endereco, publica) {
  const reg = await navigator.serviceWorker.ready;
  const chave = bytesDaChave(publica);
  let i = await reg.pushManager.getSubscription();
  const atual = i && i.options && i.options.applicationServerKey ? new Uint8Array(i.options.applicationServerKey) : null;
  if (i && !(atual && atual.length === chave.length && atual.every((b, n) => b === chave[n]))) { await i.unsubscribe(); i = null; } // feita com outra chave
  if (!i) i = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chave });
  await mandarInscricao(endereco, 'inscrever', i.toJSON());
  guardar.gravar(CHAVE_AVISOS, { endereco, publica, endpoint: i.endpoint });
}

async function ativarAvisos(endereco) {
  // o pedido de permissão tem de ser a primeira coisa depois do toque, senão o iPhone não mostra
  if (await Notification.requestPermission() !== 'granted') throw new Error('O iPhone não deixou. Libere em Ajustes › Apps › Gênese › Notificações e tente de novo.');
  const { publica } = await pedirAoServico(enderecoComAcao(endereco, 'publica'));
  await inscrever(endereco, publica);
}
async function desligarAvisos() {
  const c = configAvisos();
  const i = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
  if (i) {
    if (c) mandarInscricao(c.endereco, 'sair', i.toJSON()).catch(() => {}); // sem internet, o serviço tira sozinho no próximo envio
    await i.unsubscribe();
  }
  guardar.apagar(CHAVE_AVISOS);
}
// o iPhone pode trocar ou perder a inscrição sem avisar: confere a cada abertura e só fala com o serviço se mudou
async function conferirAvisos() {
  const c = configAvisos();
  if (!c || !temAvisos() || Notification.permission !== 'granted' || !navigator.onLine) return;
  try {
    const i = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
    if (!i || i.endpoint !== c.endpoint) await inscrever(c.endereco, c.publica);
  } catch (e) { /* tenta de novo na próxima abertura */ }
}

// ---------- Folha no Perfil ----------
function abrirAvisos() {
  abrirFolha('Avisos no iPhone', (c) => {
    const box = el('div', 'ajuda'); c.appendChild(box);
    box.appendChild(el('p', '', 'Quando o foco Sono ligar ou desligar, chega um aviso. Um toque nele abre o Gênese.'));
    const conf = configAvisos();
    if (!temAvisos()) {
      const d = el('div', 'dica-instalar'); dicaInstalar(d, true);
      if (instalado()) { d.classList.remove('escondido'); d.textContent = 'Este aparelho não aceita avisos de apps web. No iPhone, é preciso o iOS 16.4 ou mais novo.'; }
      box.appendChild(d); return;
    }
    const msg = el('p', 'msg espaco-cima'); msg.setAttribute('role', 'status');
    const erro = (t) => { msg.className = 'msg erro espaco-cima'; msg.textContent = t; };
    const botao = (txt, cls, fn) => {
      const b = el('button', cls + ' largo', txt); b.type = 'button';
      b.onclick = async () => {
        b.disabled = true; msg.className = 'msg espaco-cima'; msg.textContent = 'Um momento…';
        try { msg.textContent = await fn() || ''; } catch (e) { erro(e.message || 'Não deu certo. Tente de novo.'); }
        b.disabled = false;
      };
      return b;
    };
    if (!conf || Notification.permission !== 'granted') {
      const i = campo(box, 'Endereço do serviço de avisos', 'input', { type: 'url', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', placeholder: 'https://script.google.com/…' }, conf ? conf.endereco : '');
      box.appendChild(el('p', 'muted pequeno espaco-cima', 'É o endereço que a função instalar mostra no Google Apps Script. Ele é secreto: guarde só para você.'));
      box.appendChild(botao('Ativar avisos', 'primario', async () => {
        const url = i.value.trim();
        if (!ENDERECO_AVISOS.test(url)) throw new Error('Cole o endereço completo, de https://script.google.com até o fim da chave.');
        await ativarAvisos(url); avisar('Avisos ativados'); abrirAvisos();
      }));
      box.appendChild(msg);
    } else {
      box.appendChild(el('p', '', '✓ Avisos ativados neste aparelho.'));
      box.appendChild(botao('Enviar aviso de teste', 'primario', async () => {
        const r = await pedirAoServico(enderecoComAcao(conf.endereco, 'sono'));
        if (!r.enviados) throw new Error(r.falhas && r.falhas.length ? 'O aviso não foi aceito (' + r.falhas[0].status + ' ' + r.falhas[0].resposta + ').' : 'Nenhum aparelho inscrito. Desligue os avisos e ative de novo.');
        return 'Enviado. O aviso deve chegar em alguns segundos.';
      }));
      box.appendChild(botao('Copiar endereço para o atalho', 'cinza espaco-cima', async () => {
        try { await navigator.clipboard.writeText(enderecoComAcao(conf.endereco, 'sono')); } catch (e) { throw new Error('Não consegui copiar. Tente de novo.'); }
        return 'Endereço copiado.';
      }));
      box.appendChild(msg);
      box.appendChild(passosAtalho([
        ['No app <b>Atalhos</b>, crie um atalho', 'Ação <b>Obter Conteúdo de URL</b>, com o endereço copiado.'],
        ['Em <b>Editar</b> › <b>Automação</b>, escolha o foco <b>Sono</b>', 'Marque ligado e desligado, e desative a confirmação.'],
        ['No <b>ⓘ</b> › <b>Privacidade</b>, permita com a tela bloqueada', 'Assim o aviso é enviado mesmo sem desbloquear.'],
        ['Em <b>Ajustes</b> › <b>Foco</b> › <b>Sono</b>, permita o <b>Gênese</b>', 'Sem isso, o aviso pode chegar silenciado.'],
      ]));
      box.appendChild(botao('Desligar avisos', 'cinza perigo', async () => { await desligarAvisos(); avisar('Avisos desligados'); abrirAvisos(); }));
    }
  });
}
$('btn-avisos').onclick = abrirAvisos;
conferirAvisos();
