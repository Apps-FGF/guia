/* Gênese: serviço de avisos (Google Apps Script, na conta de quem usa o app).
 *
 * O atalho do iPhone abre o endereço deste serviço; ele manda um aviso (web push) para os aparelhos
 * inscritos; tocar no aviso abre o Gênese instalado. Instalação: docs/avisos.md.
 *
 * As chaves são criadas aqui dentro, em instalar(), e nunca vão para o repositório.
 * Sem literais BigInt (1n), para não depender do editor do Apps Script.
 */
'use strict';

var APP = 'https://apps-fgf.github.io/guia/';
var FUSO = 'America/Sao_Paulo';
var MAX_APARELHOS = 10;
// só os serviços de push dos navegadores: o endereço vem de fora e não pode apontar para qualquer lugar
var SERVICOS = /^https:\/\/(web\.push\.apple\.com|fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com)\/[^\s]+$/;

// ---------- Para rodar à mão no editor ----------

// Rode uma vez. Cria as chaves (se ainda não existirem) e mostra o endereço secreto no registro de execução.
function instalar() {
  var p = PropertiesService.getScriptProperties();
  if (!p.getProperty('chave')) p.setProperty('chave', b64url(aleatorio(24)));
  if (!p.getProperty('privada')) {
    var par = novoPar();
    p.setProperties({ privada: hex(par.privada), publica: b64url(par.publica) });
  }
  var url = ScriptApp.getService().getUrl();
  if (!url) { console.log('Chaves prontas. Agora publique em Implantar > Nova implantação > App da Web e rode instalar de novo.'); return; }
  console.log('Endereço para colar no Gênese (não mostre a ninguém):\n' + url + '?chave=' + p.getProperty('chave'));
}

// ---------- Endereço público ----------

// GET ?chave=...&acao=publica  -> chave pública, que o app usa para se inscrever
// GET ?chave=...&acao=sono     -> manda o aviso (é o que o atalho abre)
function doGet(e) {
  var q = (e && e.parameter) || {};
  if (!autorizado(q.chave)) return responder({ ok: false, erro: 'chave' });
  if (q.acao === 'publica') return responder({ ok: true, publica: ler('publica') });
  if (q.acao === 'sono') return responder(avisarTodos(textoDoSono(new Date())));
  return responder({ ok: false, erro: 'acao' });
}

// POST { chave, acao: 'inscrever' | 'sair', inscricao: PushSubscription.toJSON() }
function doPost(e) {
  var d;
  try { d = JSON.parse(e.postData.contents); } catch (x) { return responder({ ok: false, erro: 'json' }); }
  if (!d || !autorizado(d.chave)) return responder({ ok: false, erro: 'chave' });
  if (!inscricaoValida(d.inscricao)) return responder({ ok: false, erro: 'inscricao' });
  var p = PropertiesService.getScriptProperties();
  var nome = nomeDoAparelho(d.inscricao.endpoint);
  if (d.acao === 'sair') { p.deleteProperty(nome); return responder({ ok: true }); }
  if (d.acao !== 'inscrever') return responder({ ok: false, erro: 'acao' });
  var trava = LockService.getScriptLock();
  trava.waitLock(10000);
  try {
    var nomes = aparelhos();
    if (nomes.indexOf(nome) < 0 && nomes.length >= MAX_APARELHOS) return responder({ ok: false, erro: 'limite' });
    p.setProperty(nome, JSON.stringify({ endpoint: d.inscricao.endpoint, keys: { p256dh: d.inscricao.keys.p256dh, auth: d.inscricao.keys.auth } }));
  } finally { trava.releaseLock(); }
  return responder({ ok: true });
}

function responder(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function ler(n) { return PropertiesService.getScriptProperties().getProperty(n); }
function autorizado(chave) { var c = ler('chave'); return !!c && typeof chave === 'string' && chave === c; }
function aparelhos() { return PropertiesService.getScriptProperties().getKeys().filter(function (k) { return k.indexOf('ap_') === 0; }); }
function nomeDoAparelho(endpoint) { return 'ap_' + hex(sha256(utf8(endpoint))).slice(0, 32); }

function inscricaoValida(i) {
  if (!i || typeof i.endpoint !== 'string' || i.endpoint.length > 2000 || !SERVICOS.test(i.endpoint)) return false;
  if (!i.keys || typeof i.keys.p256dh !== 'string' || typeof i.keys.auth !== 'string') return false;
  try { lerPonto(deB64url(i.keys.p256dh)); return deB64url(i.keys.auth).length === 16; } catch (x) { return false; }
}

// Um atalho só serve para o Sono ligar e desligar: a hora diz qual dos dois foi.
function textoDoSono(agora) {
  var h = Number(Utilities.formatDate(agora, FUSO, 'H'));
  return (h >= 4 && h < 16)
    ? { titulo: 'Bom dia', texto: 'Toque para ver o seu dia no Gênese.' }
    : { titulo: 'Boa noite', texto: 'Toque para fechar o dia no Gênese.' };
}

// ---------- Envio ----------

function avisarTodos(aviso) {
  // formato "declarative web push": o iPhone mostra e abre o app sozinho; o sw.js lê o mesmo texto nos outros navegadores
  var corpo = JSON.stringify({ web_push: 8030, notification: { title: aviso.titulo, body: aviso.texto, navigate: APP, lang: 'pt-BR' } });
  var r = { ok: true, enviados: 0, removidos: 0, falhas: [] };
  aparelhos().forEach(function (nome) {
    var status, resposta = '';
    try {
      var x = UrlFetchApp.fetch.apply(UrlFetchApp, montarEnvio(JSON.parse(ler(nome)), corpo, Date.now()));
      status = x.getResponseCode(); resposta = String(x.getContentText()).slice(0, 200);
    } catch (erro) { status = 0; resposta = String(erro).slice(0, 200); }
    if (status >= 200 && status < 300) r.enviados++;
    else if (status === 404 || status === 410) { PropertiesService.getScriptProperties().deleteProperty(nome); r.removidos++; } // inscrição que não existe mais
    else r.falhas.push({ status: status, resposta: resposta });
  });
  r.ok = r.enviados > 0;
  return r;
}

function montarEnvio(inscricao, texto, agora) {
  var origem = inscricao.endpoint.match(/^https:\/\/[^\/]+/)[0];
  var jwt = assinarJwt({ aud: origem, exp: Math.floor(agora / 1000) + 12 * 3600, sub: APP }, ler('privada'));
  return [inscricao.endpoint, {
    method: 'post',
    contentType: 'application/octet-stream',
    headers: { Authorization: 'vapid t=' + jwt + ', k=' + ler('publica'), 'Content-Encoding': 'aes128gcm', TTL: '3600', Urgency: 'high' },
    payload: comSinal(cifrar(inscricao, utf8(texto))),
    muteHttpExceptions: true,
    followRedirects: false,
  }];
}

// ---------- Bytes (o Apps Script usa bytes com sinal; aqui dentro é sempre 0 a 255) ----------

function semSinal(a) { return Array.prototype.map.call(a, function (b) { return b & 255; }); }
function comSinal(a) { return a.map(function (b) { return b > 127 ? b - 256 : b; }); }
function utf8(s) { return semSinal(Utilities.newBlob(s).getBytes()); }
function sha256(a) { return semSinal(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, comSinal(a))); }
function hmac(chave, a) { return semSinal(Utilities.computeHmacSha256Signature(comSinal(a), comSinal(chave))); }
function b64url(a) { return Utilities.base64EncodeWebSafe(comSinal(a)).replace(/=+$/, ''); }
function deB64url(s) { s = s.replace(/=+$/, ''); while (s.length % 4) s += '='; return semSinal(Utilities.base64DecodeWebSafe(s)); }
function hex(a) { return a.map(function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
function deHex(h) { return h.match(/../g).map(function (x) { return parseInt(x, 16); }); }
// getUuid é aleatório (122 bits cada); quatro juntos passam pelo SHA-256
function aleatorio(n) {
  var s = ''; for (var i = 0; i < 4; i++) s += Utilities.getUuid();
  return sha256(utf8(s)).slice(0, n);
}

// ---------- Curva P-256 ----------

var ZERO = BigInt(0), UM = BigInt(1), DOIS = BigInt(2), TRES = BigInt(3);
var P = BigInt('0xffffffff00000001000000000000000000000000ffffffffffffffffffffffff');
var N = BigInt('0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551');
var B = BigInt('0x5ac635d8aa3a93e7b3ebbd55769886bc651d06b0cc53b0f63bce3c3e27d2604b');
var G = [BigInt('0x6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296'), BigInt('0x4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5')];

function mod(a, m) { var r = a % m; return r < ZERO ? r + m : r; }
function inverso(a, m) {
  var r0 = m, r1 = mod(a, m), t0 = ZERO, t1 = UM;
  while (r1 !== ZERO) { var q = r0 / r1, r = r0 - q * r1, t = t0 - q * t1; r0 = r1; r1 = r; t0 = t1; t1 = t; }
  return mod(t0, m);
}
// pontos [X, Y, Z] em coordenadas jacobianas; Z = 0 é o infinito
function dobrar(p) {
  if (p[2] === ZERO) return p;
  var yy = mod(p[1] * p[1], P), zz = mod(p[2] * p[2], P);
  var s = mod(BigInt(4) * p[0] * yy, P), m = mod(TRES * (p[0] - zz) * (p[0] + zz), P);
  var x = mod(m * m - DOIS * s, P);
  return [x, mod(m * (s - x) - BigInt(8) * yy * yy, P), mod(DOIS * p[1] * p[2], P)];
}
function somar(p, q) {
  if (p[2] === ZERO) return q;
  if (q[2] === ZERO) return p;
  var z1 = mod(p[2] * p[2], P), z2 = mod(q[2] * q[2], P);
  var u1 = mod(p[0] * z2, P), u2 = mod(q[0] * z1, P);
  var s1 = mod(p[1] * z2 * q[2], P), s2 = mod(q[1] * z1 * p[2], P);
  if (u1 === u2) return s1 === s2 ? dobrar(p) : [UM, UM, ZERO];
  var h = mod(u2 - u1, P), r = mod(s2 - s1, P), h2 = mod(h * h, P), h3 = mod(h * h2, P), v = mod(u1 * h2, P);
  var x = mod(r * r - h3 - DOIS * v, P);
  return [x, mod(r * (v - x) - s1 * h3, P), mod(h * p[2] * q[2], P)];
}
function vezes(k, ponto) {
  var r = [UM, UM, ZERO], b = k.toString(2), q = [ponto[0], ponto[1], UM];
  for (var i = 0; i < b.length; i++) { r = dobrar(r); if (b[i] === '1') r = somar(r, q); }
  var zi = inverso(r[2], P), zi2 = mod(zi * zi, P);
  return [mod(r[0] * zi2, P), mod(r[1] * zi2 * zi, P)];
}
function numero(a) { return BigInt('0x' + hex(a)); }
function bytes32(n) { return deHex(('0'.repeat(64) + n.toString(16)).slice(-64)); }
function escreverPonto(p) { return [4].concat(bytes32(p[0]), bytes32(p[1])); }
function lerPonto(a) {
  if (a.length !== 65 || a[0] !== 4) throw new Error('ponto');
  var x = numero(a.slice(1, 33)), y = numero(a.slice(33));
  if (x >= P || y >= P || mod(y * y - (x * x * x - TRES * x + B), P) !== ZERO) throw new Error('ponto');
  return [x, y];
}
function novoPar() {
  var d; do { d = numero(aleatorio(32)); } while (d === ZERO || d >= N);
  return { privada: bytes32(d), publica: escreverPonto(vezes(d, G)) };
}

// ---------- Assinatura do JWT (ES256, com k determinístico: RFC 6979) ----------

function assinar(mensagem, privadaHex) {
  var x = deHex(privadaHex), d = numero(x), h = sha256(mensagem), z = numero(h), h1 = bytes32(mod(z, N));
  var v = [], k = [], i;
  for (i = 0; i < 32; i++) { v.push(1); k.push(0); }
  k = hmac(k, v.concat([0], x, h1)); v = hmac(k, v);
  k = hmac(k, v.concat([1], x, h1)); v = hmac(k, v);
  for (;;) {
    v = hmac(k, v);
    var c = numero(v);
    if (c > ZERO && c < N) {
      var r = mod(vezes(c, G)[0], N), s = mod(inverso(c, N) * (z + r * d), N);
      if (r !== ZERO && s !== ZERO) return bytes32(r).concat(bytes32(s));
    }
    k = hmac(k, v.concat([0])); v = hmac(k, v);
  }
}
function assinarJwt(dados, privadaHex) {
  var t = b64url(utf8('{"typ":"JWT","alg":"ES256"}')) + '.' + b64url(utf8(JSON.stringify(dados)));
  return t + '.' + b64url(assinar(utf8(t), privadaHex));
}

// ---------- Conteúdo do aviso (RFC 8291: aes128gcm) ----------

function cifrar(inscricao, texto) {
  var doAparelho = deB64url(inscricao.keys.p256dh), par = novoPar(), sal = aleatorio(16);
  var comum = bytes32(vezes(numero(par.privada), lerPonto(doAparelho))[0]);
  var ikm = hmac(hmac(deB64url(inscricao.keys.auth), comum), utf8('WebPush: info').concat([0], doAparelho, par.publica, [1]));
  var prk = hmac(sal, ikm);
  var chave = hmac(prk, utf8('Content-Encoding: aes128gcm').concat([0, 1])).slice(0, 16);
  var nonce = hmac(prk, utf8('Content-Encoding: nonce').concat([0, 1])).slice(0, 12);
  return sal.concat([0, 0, 16, 0, 65], par.publica, aesGcm(chave, nonce, texto.concat([2])));
}

// ---------- AES-128-GCM (o Apps Script não traz) ----------

var SBOX = (function () {
  var s = [], p = 1, q = 1;
  do {
    p = (p ^ (p << 1) ^ (p & 128 ? 0x11b : 0)) & 255;
    q ^= q << 1; q ^= q << 2; q ^= q << 4; q &= 255; if (q & 128) q ^= 9;
    s[p] = (q ^ (q << 1 | q >> 7) ^ (q << 2 | q >> 6) ^ (q << 3 | q >> 5) ^ (q << 4 | q >> 4)) & 255 ^ 99;
  } while (p !== 1);
  s[0] = 99;
  return s;
})();
function expandir(chave) {
  var w = chave.slice(), rc = 1;
  for (var i = 16; i < 176; i += 4) {
    var t = w.slice(i - 4, i);
    if (i % 16 === 0) { t = [SBOX[t[1]] ^ rc, SBOX[t[2]], SBOX[t[3]], SBOX[t[0]]]; rc = (rc << 1) ^ (rc & 128 ? 0x11b : 0); }
    for (var j = 0; j < 4; j++) w.push(w[i - 16 + j] ^ t[j]);
  }
  return w;
}
function x2(a) { return ((a << 1) ^ (a & 128 ? 0x1b : 0)) & 255; }
function bloco(w, entrada) {
  var s = entrada.map(function (b, i) { return b ^ w[i]; });
  for (var r = 1; r <= 10; r++) {
    var t = [];
    for (var i = 0; i < 16; i++) t[i] = SBOX[s[(i + 4 * (i % 4)) % 16]];
    if (r < 10) for (var c = 0; c < 16; c += 4) {
      var a = t.slice(c, c + 4), u = a[0] ^ a[1] ^ a[2] ^ a[3];
      for (var j = 0; j < 4; j++) t[c + j] = a[j] ^ u ^ x2(a[j] ^ a[(j + 1) % 4]);
    }
    s = t.map(function (b, i) { return b ^ w[16 * r + i]; });
  }
  return s;
}
function aesGcm(chave, nonce, texto) {
  var w = expandir(chave), zeros = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  var contador = function (n) { return nonce.concat([n >>> 24, n >>> 16 & 255, n >>> 8 & 255, n & 255]); };
  var h = BigInt('0x' + hex(bloco(w, zeros))), R = BigInt(0xe1) << BigInt(120);
  var multiplicar = function (x) {
    var z = ZERO, v = h;
    for (var i = 127; i >= 0; i--) { if ((x >> BigInt(i)) & UM) z ^= v; v = v & UM ? (v >> UM) ^ R : v >> UM; }
    return z;
  };
  var saida = [], y = ZERO;
  for (var i = 0; i < texto.length; i += 16) {
    var fluxo = bloco(w, contador(2 + i / 16));
    var parte = texto.slice(i, i + 16).map(function (b, j) { return b ^ fluxo[j]; });
    saida = saida.concat(parte);
    y = multiplicar(y ^ BigInt('0x' + hex(parte.concat(zeros).slice(0, 16))));
  }
  y = multiplicar(y ^ BigInt(texto.length * 8));
  var marca = deHex(('0'.repeat(32) + y.toString(16)).slice(-32)), e = bloco(w, contador(1));
  return saida.concat(marca.map(function (b, j) { return b ^ e[j]; }));
}
