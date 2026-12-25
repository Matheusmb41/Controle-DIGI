// O mapa de uma produção: lê o arquivo do Google Earth, faz as contas dos metros e diz onde fica cada coisa no desenho.
// Sem tela: quem o mostra é carta.js. Fica na coleção mapas, com a chave da bobine e do corte, e o corte não muda em nada.
import { xml, zip } from './arquivos.js';
import { chave, n } from './contas.js';

const PERTO = 15; // até quantos metros do cabo um ponto ainda é dele
const PONTA = 20; // folga que cada ponta do cabo leva sempre, onde o juntista faz a fusão
const MAXIMO = 1.7e5; // a base recusa documentos acima de 256 KB, e o arquivo dele vai junto
const JUNTO = 3e4; // até quantos bytes, já num zip, o arquivo dele se guarda inteiro com o mapa: os mapas chegam todos ao abrir o aplicativo

export const chaveMapa = (bobine, corte) => bobine + '-' + corte;
const ultimo = (lista) => lista[lista.length - 1];

// ---------- O arquivo ----------
// Um mapa: { arquivo, ticket, projeto, linhas: [{ nome, pts: [[longitude, latitude]] }], pontos: [{ nome, c: [longitude, latitude] }], original: o arquivo tal como veio, num zip em base64 }
export function lerMapa(arquivo, texto) {
  const doc = new DOMParser().parseFromString(texto, 'text/xml'), todos = (el, k) => [...el.getElementsByTagNameNS('*', k)], txt = (el, k) => { const x = todos(el, k)[0]; return x ? x.textContent.trim() : ''; };
  const coords = (el) => txt(el, 'coordinates').split(/\s+/).map((c) => c.split(',').slice(0, 2).map((v) => +parseFloat(v).toFixed(7))).filter((c) => c.length === 2 && c.every(Number.isFinite));
  const linhas = [], pontos = [];
  todos(doc, 'Placemark').forEach((p) => {
    const nome = txt(p, 'name');
    todos(p, 'LineString').map(coords).forEach((pts) => { if (pts.length > 1) linhas.push({ nome, pts }); });
    todos(p, 'Point').map(coords).forEach(([c]) => { if (c) pontos.push({ nome, c }); });
  });
  const numero = (arquivo + ' ' + txt(doc, 'name')).match(/\d{6,}/); // o nome do arquivo é o número do ticket
  const raiz = todos(doc, 'Document')[0], id = (raiz && raiz.getAttribute('id')) || ''; // no arquivo exportado é o id do projeto no Google Earth
  return linhas.length ? { arquivo, ticket: numero ? numero[0] : '', projeto: /^[\w-]{25,60}$/.test(id) ? id : '', linhas, pontos } : null;
}

// O primeiro arquivo de um zip com um nome destes: { nome, corpo }. A lista do que o zip traz está no fim dele
function doZip(dados, qual) {
  const v = new DataView(dados), bytes = new Uint8Array(dados), texto = new TextDecoder();
  let fim = dados.byteLength - 22;
  while (v.getUint32(fim, true) !== 0x06054b50) fim--;
  for (let i = v.getUint16(fim + 10, true), p = v.getUint32(fim + 16, true); i; i--) {
    const n = v.getUint16(p + 28, true), nome = texto.decode(bytes.subarray(p + 46, p + 46 + n));
    if (qual.test(nome)) {
      const la = v.getUint32(p + 42, true), de = la + 30 + v.getUint16(la + 26, true) + v.getUint16(la + 28, true), dentro = new Blob([bytes.subarray(de, de + v.getUint32(p + 20, true))]);
      return { nome, corpo: new Response(v.getUint16(p + 10, true) ? dentro.stream().pipeThrough(new DecompressionStream('deflate-raw')) : dentro) };
    }
    p += 46 + n + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  return null;
}
// Um KMZ é um zip com o KML lá dentro
async function doKmz(dados) { const x = doZip(dados, /\.kml$/i); return x ? x.corpo.text() : ''; }

// Do arquivo escolhido ao mapa. Devolve { mapa } ou { erro }
export async function deArquivo(arquivo) {
  const grande = { erro: 'Arquivo grande demais' }, sem = { erro: 'Arquivo sem traçado' };
  if (arquivo.size > 5e6) return /\.km[lz]$/i.test(arquivo.name) ? grande : sem;
  try {
    const dados = await arquivo.arrayBuffer(), kmz = new DataView(dados).getUint32(0) === 0x504b0304;
    const mapa = lerMapa(arquivo.name, kmz ? await doKmz(dados) : new TextDecoder().decode(dados));
    if (!mapa || new Blob([JSON.stringify(mapa)]).size > MAXIMO) return mapa ? grande : sem;
    const original = await guardado(/\.km[lz]$/i.test(arquivo.name) ? arquivo.name : arquivo.name + (kmz ? '.kmz' : '.kml'), new Uint8Array(dados));
    return { mapa: original ? { ...mapa, original } : mapa };
  } catch { return sem; }
}

// ---------- O arquivo de volta ----------
// Guarda-se num zip, que encolhe o KML e leva o nome com que veio
async function guardado(nome, bytes) {
  let curto;
  try { curto = new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); } catch { /* este navegador não encolhe: vai inteiro */ }
  const pronto = zip([[nome, bytes, curto]]);
  return pronto.size > JUNTO ? '' : btoa(Array.from(new Uint8Array(await pronto.arrayBuffer()), (x) => String.fromCharCode(x)).join(''));
}
// O que se baixa: o arquivo dele ou, se não ficou guardado, um igual feito com o que se vê no mapa
export async function paraBaixar(m) {
  const nome = m.arquivo.replace(/\.km[lz]$/i, ''), dele = m.original && doZip(Uint8Array.from(atob(m.original), (x) => x.charCodeAt(0)).buffer, /./);
  const final = dele ? dele.nome : nome + '.kml';
  return new File([dele ? await dele.corpo.arrayBuffer() : kmlDe(nome, m)], final, { type: 'application/vnd.google-earth.' + (/z$/i.test(final) ? 'kmz' : 'kml+xml') });
}
// As cores são as que ele usa no Google Earth: cabo em azul, postes em laranja, juntas em verde-água
function kmlDe(titulo, m) {
  const estilo = (id, cor, mais = '') => `<Style id="${id}"><IconStyle><Icon><href>https://earth.google.com/earth/document/icon?color=${cor}&amp;id=2000&amp;scale=4</href></Icon><hotSpot x="64" y="128" xunits="pixels" yunits="insetPixels"/></IconStyle>${mais}</Style>`;
  const lugar = (nome, id, forma, pts) => `<Placemark><name>${xml(nome)}</name><styleUrl>#${id}</styleUrl><${forma}><coordinates>${pts.map((q) => q.join() + ',0').join(' ')}</coordinates></${forma}></Placemark>`;
  return ['<?xml version="1.0" encoding="UTF-8"?>', '<kml xmlns="http://www.opengis.net/kml/2.2"><Document>', `<name>${xml(titulo)}</name>`,
    '<Style id="cabo"><LineStyle><color>ffff0000</color><width>4</width></LineStyle></Style>', estilo('poste', 'ffa726'), estilo('junta', '6fcbcb', '<LabelStyle><color>ff2dc0fb</color></LabelStyle>'),
    ...m.linhas.map((l) => lugar(l.nome, 'cabo', 'LineString', l.pts)), ...m.pontos.map((p) => lugar(p.nome, /^(poste|cvp)\b|^$/i.test(semFolga(p.nome)) ? 'poste' : 'junta', 'Point', [p.c])), '</Document></kml>'].join('\n');
}

// ---------- Contas ----------
// Graus para metros à volta de um ponto, na mesma forma da Terra que o Google Earth usa. Como na tela, y cresce para baixo
function plano([lon0, lat0]) {
  const g = Math.PI / 180, e2 = 0.00669438, w = 1 - e2 * Math.sin(lat0 * g) ** 2, kx = (6378137 * Math.cos(lat0 * g) * g) / Math.sqrt(w), ky = (6378137 * (1 - e2) * g) / w ** 1.5;
  return ([lon, lat]) => [(lon - lon0) * kx, (lat0 - lat) * ky];
}
const distancia = (a, b) => Math.hypot(...plano(a)(b));
// Metros desde o início da linha até cada um dos seus pontos
function marcos(pts) { const q = pts.map(plano(pts[0])); let t = 0; return q.map(([x, y], i) => (i ? (t += Math.hypot(x - q[i - 1][0], y - q[i - 1][1])) : 0)); }
// A quantos metros do início da linha fica um ponto, mesmo a meio de um vão, ou null se não for deste cabo. Ao pé de um vértice, é o vértice
function lugar(c, l) {
  const q = l.pts.map(plano(c)), t = marcos(l.pts), perto = (a, b) => (b.d < a.d ? b : a);
  const linha = q.slice(1).map(([x, y], i) => {
    const [a, b] = q[i], dx = x - a, dy = y - b, f = Math.max(0, Math.min(1, -(a * dx + b * dy) / (dx * dx + dy * dy || 1)));
    return { d: Math.hypot(a + f * dx, b + f * dy), t: t[i] + f * (t[i + 1] - t[i]) };
  }).reduce(perto), vertice = q.map(([x, y], i) => ({ d: Math.hypot(x, y), t: t[i] })).reduce(perto);
  return linha.d >= PERTO ? null : vertice.d < linha.d + 4 ? vertice.t : linha.t;
}
const noCabo = (c, cabos) => cabos.some((l) => lugar(c, l) !== null);
// Onde o cabo para: nos postes e CVP marcados ou, se não houver nenhum a meio, em cada vértice
function paragens(l, pontos) {
  const t = marcos(l.pts), fim = ultimo(t), meio = pontos.map((p) => lugar(p.c, l)).filter((v) => v !== null && v > PERTO && v < fim - PERTO);
  return meio.length ? [...new Set([0, ...meio.sort((a, b) => a - b), fim])] : t;
}
// A folga que vem escrita no nome de um ponto, e o nome sem ela
const folgaDe = (nome) => { const m = nome.match(/folga\D{0,6}(\d{1,3})(?!\d)/i) || nome.match(/(?:^|[^\w-])(\d{1,3})\s*m?\s*(?:de)?\W{0,3}folga/i); return m ? +m[1] : 0; };
const semFolga = (nome) => nome.replace(/(?:(?:^|[^\w-])\d{1,3}\s*m?\s*(?:de)?)?\W*folga.*$/i, '').trim();

// As duas pontas do cabo. Se o traçado vier em vários pedaços, são as que não ligam a outro pedaço, as mais afastadas
function pontasDe(cabos) {
  const todas = cabos.flatMap((l) => [l.pts[0], ultimo(l.pts)]), soltas = todas.filter((p, i) => !todas.some((q, j) => i >> 1 !== j >> 1 && distancia(p, q) < PERTO));
  const pares = (soltas.length > 1 ? soltas : [todas[0], ultimo(todas)]).flatMap((p, i, a) => a.slice(i + 1).map((q) => [p, q]));
  return pares.reduce((a, b) => (distancia(...b) > distancia(...a) ? b : a));
}

// O cabo da produção no mapa: metros do traçado, folgas e o que se gastou a mais ou a menos.
// Cada ponta leva sempre folga; se lá estiver outra escrita, vale essa
export function verMapa(c, m) {
  const id = chave(c.id), iguais = m.linhas.filter((l) => [l.nome, ...l.nome.split(/[^\w-]+/)].some((x) => chave(x) === id)), so = m.linhas.length === 1, cabos = iguais.length ? iguais : so ? m.linhas : [];
  const tracado = Math.round(cabos.reduce((t, l) => t + ultimo(marcos(l.pts)), 0)), escritas = m.pontos.filter((p) => folgaDe(p.nome) && noCabo(p.c, cabos));
  const pontas = cabos.length ? pontasDe(cabos).filter((q) => !escritas.some((p) => distancia(q, p.c) < PERTO)) : [];
  const folga = escritas.reduce((t, p) => t + folgaDe(p.nome), 0) + PONTA * pontas.length, dif = c.ini - c.fim - tracado - folga;
  const outro = !iguais.length && (!so || /\d{3}/.test(m.linhas[0].nome)); // um traçado sem ID no nome só pode ser o desta produção
  return {
    cabos, tracado, pontas,
    contas: !cabos.length ? [] : [[tracado, 'traçado'], [folga, 'folga'], ...(outro ? [] : [[Math.abs(dif), dif < 0 ? 'a menos' : 'a mais']])],
    avisos: [outro && (so ? 'Cabo do mapa: ' + m.linhas[0].nome : c.id + ' não está no mapa'), c.ticket && m.ticket && c.ticket !== m.ticket && 'Ticket do mapa: ' + m.ticket].filter(Boolean),
  };
}

// O projeto dele no Google Earth, com o traçado e os postes. Se o arquivo não disser qual é, abre o sítio
export function noEarth(c, m) {
  if (m.projeto) return 'https://earth.google.com/earth/d/' + m.projeto;
  const { cabos } = verMapa(c, m), pts = (cabos.length ? cabos : m.linhas).flatMap((l) => l.pts), meio = (i) => { const v = pts.map((q) => q[i]); return (Math.min(...v) + Math.max(...v)) / 2; }, sitio = [meio(0), meio(1)];
  const maior = Math.max(...pts.map(plano(sitio)).map(([x, y]) => 2 * Math.max(Math.abs(x), Math.abs(y))));
  return `https://earth.google.com/web/@${sitio[1].toFixed(6)},${sitio[0].toFixed(6)},0a,${Math.max(300, Math.round(maior * 4))}d,35y,0h,0t,0r`;
}

// ---------- Desenho ----------
const um = (v) => +v.toFixed(1);
let regua;
function largura(txt, tam, peso) { regua ||= document.createElement('canvas').getContext('2d'); regua.font = `${peso} ${tam}px Barlow, system-ui, sans-serif`; return regua.measureText(txt).width + 2; }

// O desenho, em pixels a contar do centro do traçado. z diz quanto se aproximou. aberto é o mapa em tela cheia, que tem os metros de cada vão, a escala e os botões + e −
export function desenhaMapa(c, m, larg, alt, z, aberto) {
  const { cabos, tracado, pontas } = verMapa(c, m), meus = cabos.length ? cabos : m.linhas, outras = m.linhas.filter((l) => !meus.includes(l)), pl = plano(meus[0].pts[0]);
  const xy = meus.flatMap((l) => l.pts.map(pl)), lim = (i) => { const v = xy.map((q) => q[i]); return [Math.min(...v), Math.max(...v)]; }, [x1, x2] = lim(0), [y1, y2] = lim(1), mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  const cabe = (l) => Math.min((l - 88) / Math.max(x2 - x1, 1), Math.max(alt - 96, alt / 3) / Math.max(y2 - y1, 1), 6), k1 = cabe(larg);
  // Quando o traçado passaria por baixo dos botões + e −, chega-se para a esquerda
  const desvio = aberto && xy.some(([x, y]) => (x - mx) * k1 > larg / 2 - 80 && (y - my) * k1 > alt / 2 - 136) ? 32 : 0, k = cabe(larg - 2 * desvio) * z;
  const px = (q) => { const [x, y] = pl(q); return [um((x - mx) * k), um((y - my) * k)]; }, linha = (l) => 'M' + l.pts.map((q) => px(q).join(' ')).join('L');

  // Quanto do traçado fica para trás de cada ponto, para aparecerem à medida que a linha passa
  const vertices = meus.flatMap((l) => { const t = marcos(l.pts), fim = ultimo(t) || 1; return l.pts.map((q, i) => ({ q: px(q), t: t[i] / fim })); });
  // As pontas sem folga escrita ganham-na no ponto que lá está; se não houver nenhum, marca-se a ponta
  const marcas = m.pontos.map((p) => ({ ...p, m: folgaDe(p.nome), alheio: outras.length > 0 && !noCabo(p.c, meus) && noCabo(p.c, outras) }));
  pontas.forEach((q) => { const d = (x) => distancia(q, x.c), [p] = marcas.filter((x) => !x.m && d(x) < PERTO).sort((a, b) => d(a) - d(b)); if (p) p.m = PONTA; else marcas.push({ nome: 'Poste', c: q, m: PONTA }); });
  // Com os pontos muito juntos o desenho afina, e ao aproximar volta ao tamanho inteiro
  const sitios = marcas.filter((p) => !p.alheio).map((p) => px(p.c)), vizinho = sitios.map(([x, y], i) => Math.min(...sitios.map(([a, b], j) => (i === j ? Infinity : Math.hypot(a - x, b - y))))).sort((a, b) => a - b);
  const e = +Math.max(0.7, Math.min(1, (vizinho[vizinho.length >> 1] ?? 24) / 24)).toFixed(2);
  const pontos = marcas.map((p) => {
    const [x, y] = px(p.c), nome = semFolga(p.nome), especie = /^(poste\b|$)/i.test(nome) ? 'poste' : /^cvp\b/i.test(nome) ? 'cvp' : 'junta', folga = p.m ? 'Folga ' + p.m + ' m' : '';
    const perto = vertices.reduce((a, v) => { const d = Math.hypot(v.q[0] - x, v.q[1] - y); return d < a.d ? { d, t: v.t } : a; }, { d: Infinity, t: 0 });
    if (p.alheio) return { x, y, i: +perto.t.toFixed(2), tipo: 'alheio', r: 5, nome: '', ordem: 0 };
    // Um poste ou uma CVP conhece-se pelo sinal; só leva escrita a folga
    const [tipo, r, ordem] = especie === 'junta' ? (folga ? ['junta anel', 16, 3] : ['junta', 9, 2]) : folga ? [especie + ' folga', 13, 1] : [especie, 9, 0];
    return { x, y, i: +perto.t.toFixed(2), tipo, r: r * e, ordem, nome: especie !== 'junta' && (folga || /^(poste|cvp|)$/i.test(nome)) ? folga : nome.slice(0, 24), sub: aberto && especie === 'junta' ? folga : '' };
  }).sort((a, b) => a.ordem - b.ordem);

  // Cada nome fica no lado em que não tapa o traçado nem os pontos, e nunca por cima de outro nome. O que não couber aparece ao aproximar
  const lx = z === 1 ? larg / 2 - 8 - desvio : ((x2 - x1) / 2) * k + larg / 3, ly = z === 1 ? alt / 2 - 8 : ((y2 - y1) / 2) * k + alt / 3;
  const passa = m.linhas.flatMap((l) => l.pts.map(px).flatMap(([x, y], i, t) => { if (!i) return []; const [a, b] = t[i - 1], q = Math.min(200, Math.ceil(Math.hypot(x - a, y - b) / 7)); return Array.from({ length: q + 1 }, (_, j) => [a + ((x - a) * j) / q, b + ((y - b) * j) / q]); }));
  const nomes = [], sinais = pontos.map(({ x, y, r }) => [x - r, y - r, x + r, y + r]), cheio = [];
  if (z === 1) cheio.push(...(aberto ? [[desvio - larg / 2, alt / 2 - 36, desvio + 120 - larg / 2, alt / 2], [desvio + larg / 2 - 64, alt / 2 - 120, desvio + larg / 2, alt / 2]] : [[larg / 2 - 52, -alt / 2, larg / 2, 52 - alt / 2]]));
  const poe = (txt, tam, peso, lados, ate, { sub, dono } = {}) => {
    const w = Math.max(largura(txt, tam, peso), sub ? largura(sub, 14, 600) : 0), h = tam + (sub ? 18 : 0);
    const [a] = lados(w, h).map(([x, y, al = 0], i) => {
      const q = [x - w / 2, y - h / 2, x + w / 2, y + h / 2], toca = (b, f = 0) => q[0] < b[2] + f && q[2] > b[0] - f && q[1] < b[3] + f && q[3] > b[1] - f;
      return { q, al, custo: i + (q[0] < -lx || q[2] > lx || q[1] < -ly || q[3] > ly || cheio.some((b) => toca(b, 5)) ? 1000 : 0) + sinais.reduce((t, b, j) => t + (j === dono ? 0 : toca(b) ? 80 : toca(b, 5) ? 12 : 0), 0) + 8 * passa.filter(([u, v]) => u > q[0] - 4 && u < q[2] + 4 && v > q[1] - 4 && v < q[3] + 4).length };
    }).sort((x, y) => x.custo - y.custo);
    if (a.custo >= ate) return false;
    cheio.push(a.q);
    // Com duas linhas ao lado do ponto, encostam ambas ao ponto
    const x = (l) => um((a.q[0] + a.q[2] + a.al * (w - l)) / 2);
    nomes.push({ txt, x: x(largura(txt, tam, peso)), y: um(a.q[1] + tam * 0.85), tam, peso });
    if (sub) nomes.push({ txt: sub, x: x(largura(sub, 14, 600)), y: um(a.q[3] - 2.1), tam: 14, peso: 600 });
    return true;
  };
  // À volta do ponto, do sítio melhor para o pior: ao lado, por baixo, por cima, nos cantos, e o mesmo um pouco mais longe
  const aVolta = (p) => (w, h) => [4, 12, 22].flatMap((longe) => {
    const r = p.r + longe, x = r + w / 2, y = r + h / 2, l = w / 2 - 8, m = Math.max(h / 2, 12);
    return [[x, 0, -1], [0, y], [0, -y], [-x, 0, 1], [l, y], [-l, y], [l, -y], [-l, -y], [x, -m, -1], [x, m, -1], [-x, -m, 1], [-x, m, 1]].map(([a, b, al]) => [al ? p.x + a : Math.max(w / 2 - lx, Math.min(lx - w / 2, p.x + a)), p.y + b, al]);
  });
  // Primeiro as juntas, que dizem de onde a onde vai o cabo e têm sempre nome, com a folga se couber. Depois as folgas dos postes
  pontos.map((p, i) => [p, i]).reverse().filter(([p]) => p.nome).forEach(([p, dono]) => (p.sub && poe(p.nome, 15, 700, aVolta(p), 80, { sub: p.sub, dono })) || poe(p.nome, 15, 700, aVolta(p), p.ordem > 1 ? 400 : 80, { dono }));
  // Metros de cada vão, a meio dele, onde cabem
  if (aberto) meus.forEach((l) => {
    const t = marcos(l.pts), q = l.pts.map(px), para = paragens(l, m.pontos);
    para.slice(1).forEach((ate, i) => {
      if ((ate - para[i]) * k < 40) return;
      const meio = (ate + para[i]) / 2, j = Math.max(1, t.findIndex((v) => v >= meio)), [a, b] = q[j - 1], [x, y] = q[j], d = Math.hypot(x - a, y - b) || 1, f = (meio - t[j - 1]) / (t[j] - t[j - 1] || 1);
      poe(Math.round(ate) - Math.round(para[i]) + ' m', 14, 600, (w, h) => [1, -1].map((s) => { const nx = (-s * (y - b)) / d, ny = (s * (x - a)) / d, r = (Math.abs(nx) * w + Math.abs(ny) * h) / 2 + 7; return [a + f * (x - a) + nx * r, b + f * (y - b) + ny * r]; }), 80);
    });
  });
  return {
    k, e, desvio, w: ((x2 - x1) * k) / z, h: ((y2 - y1) * k) / z, traco: meus.map(linha).join(''), outras: outras.map(linha).join(''), pontos, nomes,
    comp: Math.ceil(vertices.reduce((t, v, i) => t + (v.t ? Math.hypot(v.q[0] - vertices[i - 1].q[0], v.q[1] - vertices[i - 1].q[1]) : 0), 0)) || 1, txt: 'Mapa do ' + c.id + (cabos.length ? ', ' + tracado + ' metros' : ''),
  };
}

// A quadrícula por trás, que anda com o mapa, e a escala: x e y são o centro do traçado na janela
export function quadricula(k, x, y, larg, alt) {
  const passo = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000].find((v) => v * k >= 56) || 10000, casa = passo * k;
  const riscos = (de, ate, risco) => { let r = ''; for (let v = de % casa; v < ate; v += casa) if (v > 0) r += risco(um(v)); return r; };
  return { grade: riscos(x, larg, (v) => `M${v} 0V${alt}`) + riscos(y, alt, (v) => `M0 ${v}H${larg}`), casa: um(casa), escala: passo < 1000 ? passo + ' m' : passo / 1000 + ' km' };
}
