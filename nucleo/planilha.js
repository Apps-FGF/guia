/* Lê uma planilha .xlsx ou .csv no próprio aparelho, sem biblioteca: o .xlsx é um .zip com arquivos XML dentro.
 * lerPlanilha(arquivo) devolve [{ nome, linhas: [[célula, …], …] }], com as células como texto ou número. Fórmula vale o último resultado.
 * Data vira número (dias desde 1900): é assim que o Excel guarda. Quem usa decide o que fazer com ela.
 */
'use strict';

const PLANILHA_MAX = 5 * 1024 * 1024;
async function lerPlanilha(arquivo) {
  if (arquivo.size > PLANILHA_MAX) throw new Error('Esse arquivo é grande demais para uma ficha.');
  const bytes = new Uint8Array(await arquivo.arrayBuffer());
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) return lerXlsx(bytes);
  if (bytes[0] === 0xd0 && bytes[1] === 0xcf) throw new Error('Esse é o formato antigo do Excel. Salve como .xlsx e suba de novo.');
  let txt; try { txt = new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch (e) { txt = new TextDecoder('windows-1252').decode(bytes); } // o Excel em português salva .csv assim
  txt = txt.replace(/^\uFEFF/, ''); const titulo = txt.split('\n')[0]; const sep = [';', ',', '\t'].sort((a, b) => titulo.split(b).length - titulo.split(a).length)[0];
  return [{ nome: arquivo.name, linhas: lerCsv(txt, sep) }];
}

// arquivos de dentro do .zip: { nome: função que devolve o texto }
function abrirZip(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength); let fim = b.length - 22; while (fim >= 0 && v.getUint32(fim, true) !== 0x06054b50) fim--;
  if (fim < 0) throw new Error('zip'); const arquivos = {}; let p = v.getUint32(fim + 16, true);
  for (let i = v.getUint16(fim + 10, true); i > 0 && v.getUint32(p, true) === 0x02014b50; i--) {
    const metodo = v.getUint16(p + 10, true), tam = v.getUint32(p + 20, true), real = v.getUint32(p + 24, true), nNome = v.getUint16(p + 28, true), local = v.getUint32(p + 42, true);
    const nome = new TextDecoder().decode(b.subarray(p + 46, p + 46 + nNome)); p += 46 + nNome + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    arquivos[nome.replace(/^\//, '')] = async () => {
      if (real > 8 * PLANILHA_MAX) throw new Error('zip'); const ini = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true); const dados = b.subarray(ini, ini + tam);
      if (!metodo) return new TextDecoder().decode(dados);
      return new Response(new Blob([dados]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
    };
  }
  return arquivos;
}
async function lerXlsx(bytes) {
  if (typeof DecompressionStream === 'undefined') throw new Error('Este aparelho não abre .xlsx. Atualize o sistema ou salve a planilha como .csv.');
  const zip = abrirZip(bytes); const xml = async (nome) => (zip[nome] ? new DOMParser().parseFromString(await zip[nome](), 'application/xml') : null);
  const tags = (no, nome) => Array.from(no ? no.getElementsByTagNameNS('*', nome) : []);
  const textoDe = (no) => tags(no, 't').filter((t) => t.parentNode.localName !== 'rPh').map((t) => t.textContent).join('');
  const livro = await xml('xl/workbook.xml'); if (!livro) throw new Error('zip');
  const destino = {}; tags(await xml('xl/_rels/workbook.xml.rels'), 'Relationship').forEach((r) => { const t = r.getAttribute('Target'); destino[r.getAttribute('Id')] = t[0] === '/' ? t.slice(1) : 'xl/' + t; });
  const textos = tags(await xml('xl/sharedStrings.xml'), 'si').map(textoDe); const abas = [];
  for (const s of tags(livro, 'sheet')) {
    const id = s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id') || s.getAttribute('r:id'); const doc = await xml(destino[id]); if (!doc) continue;
    const linhas = [];
    tags(doc, 'row').slice(0, 3000).forEach((r, k) => {
      const n = (Number(r.getAttribute('r')) || k + 1) - 1; if (n > 20000) return; const l = linhas[n] = [];
      tags(r, 'c').forEach((c, j) => {
        const ref = /^[A-Z]+/.exec(c.getAttribute('r') || ''); const col = ref ? [...ref[0]].reduce((x, ch) => x * 26 + ch.charCodeAt(0) - 64, 0) - 1 : j; if (col > 200) return;
        const tipo = c.getAttribute('t'), val = tags(c, 'v')[0], txt = val ? val.textContent : '';
        l[col] = tipo === 's' ? textos[Number(txt)] || '' : tipo === 'inlineStr' ? textoDe(c) : tipo === 'str' || tipo === 'e' || txt === '' ? txt : tipo === 'b' ? (txt === '1' ? 'sim' : '') : Number(txt);
      });
    });
    abas.push({ nome: s.getAttribute('name') || '', linhas: Array.from(linhas, (l) => Array.from(l || [], (x) => (x === undefined ? '' : x))) });
  }
  return abas;
}
