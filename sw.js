// Guarda os arquivos do app no aparelho e abre sempre por essa cópia: rápido com internet lenta e igual sem internet.
// A versão nova é baixada inteira por trás e entra quando a pessoa toca em "Atualizar" (ou na próxima abertura).
// IMPORTANTE: troque o nome do CACHE a cada versão publicada; é isso que faz o aviso de "Nova versão" aparecer.
// O prefixo "guia-" continua, para apagar as versões antigas deste app.
const CACHE = 'guia-v1.32.0';
const ARQUIVOS = ['./', 'index.html', 'styles.css', 'app.js', 'nucleo/backup.js', 'nucleo/dados.js', 'nucleo/drive.js', 'nucleo/telas.js', 'nucleo/evolucao.js', 'nucleo/metas.js', 'nucleo/metas-tela.js', 'nucleo/perfil.js', 'nucleo/fontes.js', 'nucleo/inicio.js', 'nucleo/painel.js', 'nucleo/game.js', 'nucleo/avisos.js', 'nucleo/importar.js', 'nucleo/planilha.js', 'modulos/guia.js', 'modulos/guia-evolucao.js', 'modulos/guia-agenda.js', 'modulos/ginga-sono.js', 'modulos/ginga-calorias.js', 'modulos/ginga-treino.js', 'modulos/ginga-treino-cadastro.js', 'modulos/ginga-sugestao.js', 'modulos/ginga-ficha.js', 'modelos/ficha-treinos.xlsx', 'modulos/ginga.js', 'modulos/giro-cadastro.js', 'modulos/giro-lancar.js', 'modulos/giro-planejar.js', 'modulos/giro-faturas.js', 'modulos/giro-importar.js', 'modulos/giro.js', 'modulos/giro-analise.js', 'modulos/gomo-alimentos.js', 'modulos/gomo-nutricao.js', 'modulos/gomo-marmitas.js', 'modulos/gomo.js', 'modulos/grifo-biblioteca.js', 'modulos/grifo-texto.js', 'modulos/grifo-repositorio.js', 'modulos/grifo.js', 'modulos/galera-reunioes.js', 'modulos/galera.js', 'config.js', 'manifest.webmanifest', 'privacidade.html', 'termos.html', 'icons/genese.svg', 'icons/genese-favicon.svg', 'icons/genese-180.png', 'fonts/jost-latin.woff2', 'fonts/jost-latin-ext.woff2'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS.map((u) => new Request(u, { cache: 'reload' }))))); self.skipWaiting(); });
// apaga só as versões antigas deste app: os outros apps da família guardam os arquivos deles no mesmo endereço
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.indexOf('guia-') === 0 && k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // banco de dados: sempre direto
  e.respondWith(caches.open(CACHE).then(async (c) => {
    // arquivos do app: a cópia desta versão (sem misturar arquivos de versões diferentes)
    const guardado = await c.match(e.request, { ignoreSearch: true });
    if (guardado) return guardado;
    // leitor de PDF (1,9 MB, só para importar fatura): baixa no primeiro uso e fica guardado
    if (url.pathname.includes('/vendor/')) { const r = await fetch(e.request); if (r.ok) c.put(e.request, r.clone()); return r; }
    // o que não está na lista: busca na internet
    return fetch(e.request, { cache: 'no-cache' });
  }));
});
// avisos (docs/avisos.md). O iPhone mostra e abre sozinho o formato que o serviço manda; isto cobre os outros navegadores.
self.addEventListener('push', (e) => {
  let n = {}; try { n = e.data.json().notification || {}; } catch (x) { /* sem texto: mostra o padrão, porque todo aviso tem de aparecer */ }
  e.waitUntil(self.registration.showNotification(n.title || 'Gênese', { body: n.body || 'Toque para abrir.', icon: 'icons/genese-192.png', lang: 'pt-BR' }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((js) => {
    const aberta = js.find((j) => j.url.indexOf(self.registration.scope) === 0);
    return aberta ? aberta.focus() : self.clients.openWindow(self.registration.scope);
  }));
});
