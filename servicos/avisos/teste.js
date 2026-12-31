// node servicos/avisos/teste.js : roda o Codigo.gs com o Apps Script imitado e confere tudo com o crypto do Node.
'use strict';
const fs = require('fs'), vm = require('vm'), c = require('crypto'), assert = require('assert');
const props = {}, envios = []; let status = 201;
const sinal = (b) => Array.from(new Int8Array(b)), buf = (a) => { a.forEach((x) => assert(x >= -128 && x < 128)); return Buffer.from(a.map((x) => x & 255)); };
const g = {
  console: { log() {} },
  PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = v; }, setProperties: (o) => Object.assign(props, o), deleteProperty: (k) => { delete props[k]; }, getKeys: () => Object.keys(props) }) },
  LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
  ScriptApp: { getService: () => ({ getUrl: () => 'https://script.google.com/macros/s/x/exec' }) },
  ContentService: { MimeType: { JSON: 1 }, createTextOutput: (t) => ({ setMimeType: () => JSON.parse(t) }) },
  UrlFetchApp: { fetch(url, o) { assert(this && this.fetch); envios.push([url, o]); return { getResponseCode: () => status, getContentText: () => '' }; } },
  Utilities: {
    DigestAlgorithm: { SHA_256: 1 }, getUuid: () => c.randomUUID(),
    newBlob: (s) => ({ getBytes: () => sinal(Buffer.from(s)) }),
    computeDigest: (_, a) => sinal(c.createHash('sha256').update(buf(a)).digest()),
    computeHmacSha256Signature: (a, k) => sinal(c.createHmac('sha256', buf(k)).update(buf(a)).digest()),
    base64EncodeWebSafe: (a) => buf(a).toString('base64').replace(/\+/g, '-').replace(/\//g, '_'),
    base64DecodeWebSafe: (s) => sinal(Buffer.from(s, 'base64url')),
    formatDate: (d, tz) => new Intl.DateTimeFormat('en', { timeZone: tz, hour: 'numeric', hourCycle: 'h23' }).format(d),
  },
};
vm.createContext(g); vm.runInContext(fs.readFileSync(__dirname + '/Codigo.gs', 'utf8'), g);

const aparelho = () => { const e = c.createECDH('prime256v1'); e.generateKeys(); const auth = c.randomBytes(16); return { e, auth, json: { endpoint: 'https://web.push.apple.com/' + c.randomUUID(), keys: { p256dh: e.getPublicKey('base64url'), auth: auth.toString('base64url') } } }; };
const post = (o) => g.doPost({ postData: { contents: JSON.stringify(o) } });
function abrir(ap, corpo) {
  const b = buf(corpo), sal = b.subarray(0, 16), pub = b.subarray(21, 86), h = (k, d) => c.createHmac('sha256', k).update(d).digest();
  assert.equal(b.readUInt32BE(16), 4096); assert.equal(b[20], 65);
  const ikm = h(h(ap.auth, ap.e.computeSecret(pub)), Buffer.concat([Buffer.from('WebPush: info\0'), ap.e.getPublicKey(), pub, Buffer.from([1])]));
  const prk = h(sal, ikm), d = c.createDecipheriv('aes-128-gcm', h(prk, 'Content-Encoding: aes128gcm\0\x01').subarray(0, 16), h(prk, 'Content-Encoding: nonce\0\x01').subarray(0, 12));
  d.setAuthTag(b.subarray(-16));
  const t = Buffer.concat([d.update(b.subarray(86, -16)), d.final()]);
  assert.equal(t[t.length - 1], 2); return t.subarray(0, -1).toString();
}

g.instalar(); const antes = JSON.stringify(props); g.instalar(); assert.equal(JSON.stringify(props), antes, 'instalar de novo não troca as chaves');
const chave = props.chave, a = aparelho(), b = aparelho();
assert.equal(g.doGet({ parameter: { chave: 'errada', acao: 'sono' } }).erro, 'chave');
assert.equal(g.doGet({}).erro, 'chave');
assert.equal(post({ chave: 'errada', acao: 'inscrever', inscricao: a.json }).erro, 'chave');
assert.equal(post({ chave, acao: 'inscrever', inscricao: { ...a.json, endpoint: 'https://exemplo.com/x' } }).erro, 'inscricao');
assert.equal(post({ chave, acao: 'inscrever', inscricao: { ...a.json, keys: { ...a.json.keys, p256dh: Buffer.alloc(65, 4).toString('base64url') } } }).erro, 'inscricao');
[a, b, a].forEach((x) => assert(post({ chave, acao: 'inscrever', inscricao: x.json }).ok));
assert.equal(g.aparelhos().length, 2, 'inscrever duas vezes não duplica');

for (let i = 0; i < 20; i++) {
  envios.length = 0;
  const r = g.doGet({ parameter: { chave, acao: 'sono' } }); assert.equal(r.enviados, 2, JSON.stringify(r));
  for (const ap of [a, b]) {
    const [, o] = envios.find(([u]) => u === ap.json.endpoint);
    assert.equal(JSON.parse(abrir(ap, o.payload)).notification.navigate, 'https://apps-fgf.github.io/guia/');
    const [, t, k] = o.headers.Authorization.match(/^vapid t=(\S+), k=(\S+)$/), [c1, c2, s] = t.split('.'), p = Buffer.from(k, 'base64url');
    const key = c.createPublicKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: p.subarray(1, 33).toString('base64url'), y: p.subarray(33).toString('base64url') } });
    assert(c.verify('sha256', Buffer.from(c1 + '.' + c2), { key, dsaEncoding: 'ieee-p1363' }, Buffer.from(s, 'base64url')), 'assinatura');
    assert.equal(JSON.parse(Buffer.from(c2, 'base64url')).aud, 'https://web.push.apple.com');
  }
}
// tamanhos de texto em volta do bloco de 16
for (let n = 0; n <= 49; n++) { const t = 'á'.repeat(n); assert.equal(abrir(a, g.comSinal(g.cifrar(a.json, g.utf8(t)))), t); }
assert.equal(g.textoDoSono(new Date('2027-01-01T09:30:00Z')).titulo, 'Bom dia');   // 06:30 em São Paulo
assert.equal(g.textoDoSono(new Date('2027-01-02T01:30:00Z')).titulo, 'Boa noite'); // 22:30
status = 403; assert.equal(g.doGet({ parameter: { chave, acao: 'sono' } }).falhas.length, 2); assert.equal(g.aparelhos().length, 2);
status = 410; assert.equal(g.doGet({ parameter: { chave, acao: 'sono' } }).removidos, 2); assert.equal(g.aparelhos().length, 0);
post({ chave, acao: 'inscrever', inscricao: a.json }); post({ chave, acao: 'sair', inscricao: a.json }); assert.equal(g.aparelhos().length, 0);
console.log('ok');
