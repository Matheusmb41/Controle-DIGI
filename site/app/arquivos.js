// Arquivos feitos na própria página, sem bibliotecas: a cópia em Excel é um zip com XML lá dentro, e o arquivo do mapa guarda-se num zip.
const texto = new TextEncoder();
export const xml = (v) => String(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');

const TABELA = Array.from({ length: 256 }, (_, i) => { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const x of b) c = TABELA[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };

// arquivos: [[nome, texto ou bytes, os mesmos bytes já encolhidos com deflate, se houver]]
export function zip(arquivos, type = 'application/zip') {
  const partes = [], indice = [];
  let pos = 0;
  for (const [nome, conteudo, curto] of arquivos) {
    const n = texto.encode(nome), b = typeof conteudo === 'string' ? texto.encode(conteudo) : conteudo, vai = curto || b, comum = new DataView(new ArrayBuffer(26));
    [[0, 20], [2, 0x800], [4, curto ? 8 : 0], [6, 0], [8, 0x21]].forEach(([o, v]) => comum.setUint16(o, v, true));
    comum.setUint32(10, crc(b), true); comum.setUint32(14, vai.length, true); comum.setUint32(18, b.length, true); comum.setUint16(22, n.length, true);
    partes.push(new Uint8Array([0x50, 0x4b, 3, 4]), new Uint8Array(comum.buffer), n, vai);
    const fim = new DataView(new ArrayBuffer(14)); fim.setUint32(10, pos, true);
    indice.push(new Uint8Array([0x50, 0x4b, 1, 2, 20, 0]), new Uint8Array(comum.buffer), new Uint8Array(fim.buffer), n);
    pos += 30 + n.length + vai.length;
  }
  const tam = indice.reduce((t, x) => t + x.length, 0), f = new DataView(new ArrayBuffer(22));
  f.setUint32(0, 0x06054b50, true); f.setUint16(8, arquivos.length, true); f.setUint16(10, arquivos.length, true); f.setUint32(12, tam, true); f.setUint32(16, pos, true);
  return new Blob([...partes, ...indice, new Uint8Array(f.buffer)], { type });
}
