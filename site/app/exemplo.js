// Os dados da vitrine. É tudo inventado: lotes, cabos, tickets, trajetos, matrícula, consumos e mapas.
// As datas contam-se para trás a partir de hoje, em dias de trabalho, para haver sempre seis meses à vista.
import { emTexto } from './contas.js';
import { chaveMapa } from './mapa.js';

const DIAS = 126;
const ZONAS = ['SOL', 'MAR', 'LUA', 'RIO'];

// [lote, fibras, ADSS, metros recebidos, estado, cortes, saídas]
// corte: [há quantos dias, metros, traçado do mapa]; saída: [o que foi, há quantos dias, metros, depois de quantos cortes]
const BOBINES = [
  ['EX-96-02', 96, false, 3000, 'u', [[14, 350], [0, 205]]],
  ['EX-12-07', 12, false, 2000, 'u', [[30, 310], [21, 245], [12, 262, 1], [4, 180], [0, 290, 0]]],
  ['EX-24-05', 24, false, 2000, 'u', [[26, 420], [17, 155], [8, 380], [1, 265]], [['dev', 15, 1425, 2], ['volta', 10, 1425, 2]]],
  ['EX-48-03', 48, true, 4000, 'u', [[40, 610], [33, 540], [19, 725], [6, 512, 2]]],
  ['EX-24-04', 24, false, 2000, 'd', [[72, 330], [66, 410], [59, 275], [51, 165]], [['dev', 44, 820, 4]]],
  ['EX-12-06', 12, false, 2000, 'f', [[78, 290], [70, 345], [64, 410], [57, 265], [49, 320], [43, 370]]],
  ['EX-144-01', 144, false, 1500, 'd', [[95, 480], [88, 390]], [['dev', 80, 630, 2]]],
  ['EX-48-02', 48, false, 4000, 'f', [[121, 720], [113, 655], [104, 540], [97, 810], [86, 690], [75, 585]]],
  ['EX-24-03', 24, false, 2000, 'f', [[116, 340], [107, 285], [99, 450], [90, 360], [82, 515]], [['fim', 81, 50, 5]]],
  ['EX-96-01', 96, false, 3000, 'f', [[122, 640], [108, 575], [94, 820], [77, 465], [61, 500]]],
  ['EX-12-05', 12, false, 2000, 'f', [[124, 260], [118, 415], [110, 330], [101, 290], [92, 375], [84, 330]]],
];
const SEM_TICKET = ['EX-96-02 1', 'EX-24-05 3']; // lote e posição do corte

// Desenhados à mão, em metros: [para a direita, para cima, o que lá está]
const TRACADOS = [
  [[0, 0, 'Junta 1'], [46, 12, 'Poste'], [95, 8, 'Poste'], [140, 38, 'Poste'], [188, 52, 'Poste'], [231, 44, 'Junta 2']],
  [[0, 0, 'Junta 3 folga 30 m'], [38, -42, 'CVP'], [80, -58, 'CVP'], [118, -30, 'CVP'], [152, 14, 'Junta 4']],
  [[0, 0, 'Junta 5'], [52, 26, 'Poste'], [98, 60, 'Poste'], [150, 74, 'Poste'], [204, 66, 'Poste folga 15 m'], [252, 34, 'Poste'], [286, -12, 'Poste'], [330, -44, 'Poste'], [384, -52, 'Junta 6']],
];
// Ficam no meio do mar, onde o equador cruza o meridiano zero
const noMar = ([x, y]) => [+(x / 111320).toFixed(7), +(y / 110574).toFixed(7)];
const mapa = (ticket, cabo, pontos) => ({ arquivo: ticket + '.kml', ticket, projeto: '', inventado: true, linhas: [{ nome: cabo, pts: pontos.map(noMar) }], pontos: pontos.map((p) => ({ nome: p[2], c: noMar(p) })) });

function bobinesEMapas(dia) {
  const bobines = new Map(), mapas = new Map();
  let quantos = 0;
  BOBINES.forEach(([lote, fo, adss, tot, st, feitos, saidas = []], ordem) => {
    const id = lote.replace(/-/g, '');
    let ini = tot;
    const cortes = feitos.map(([ha, metros, tracado], i) => {
      const q = quantos++, k = 'c' + i, cabo = `EX-${ZONAS[(q * 3 + ordem) % 4]}-${String(101 + q * 17).padStart(4, '0')}`, ticket = String(1000001 + q * 13), aereo = q % 3 !== 1, postes = Math.round(metros / 45);
      const corte = { k, id: cabo, ini, fim: ini - metros, data: dia[ha], aereo, fitas: 1 + (metros > 400), ...(aereo && { consolas: postes, parafusos: postes * 2, etiquetas: postes + 2, acess: postes * 2 - 2 }), ...(!SEM_TICKET.includes(lote + ' ' + i) && { ticket }) };
      if (tracado != null) mapas.set(chaveMapa(id, k), mapa(ticket, cabo, TRACADOS[tracado]));
      ini = corte.fim;
      return corte;
    });
    const hist = saidas.map(([k, ha, m, n]) => ({ k, data: dia[ha], m, n })), fora = hist.at(-1);
    bobines.set(id, { lote, fo, adss, tot, st, dev: st === 'd' ? { data: fora.data, m: fora.m } : null, cortes, hist, ordem });
  });
  return { bobines, mapas };
}

function carrinha(dia) {
  const dias = new Map(), abast = new Map(), trajetos = ['Armazém/Zona norte', 'Zona norte', 'Zona sul', 'Armazém/Zona sul', 'Zona norte'];
  let fim = 48210, desde = 0;
  for (let ha = DIAS; ha > 0; ha--) {
    const porLancar = ha === 33 ? 64 : 0, ini = fim + porLancar, km = 42 + ((ha * 37) % 95); // um dia ficou por lançar, para se ver o aviso
    dias.set('d' + ha, { data: dia[ha], fim: ini + km, trajeto: trajetos[ha % 5], ...((ha === DIAS || porLancar) && { ini }) });
    fim = ini + km;
    desde += porLancar + km;
    if (desde > 540) {
      const litros = +(desde / (10.8 + (ha % 5) * 0.3)).toFixed(2);
      abast.set('g' + ha, { data: dia[ha], tipo: 'g', km: fim, litros, valor: +(litros * (1.56 + (ha % 7) * 0.015)).toFixed(2) });
      desde = 0;
    }
    if (ha === 97 || ha === 38) abast.set('a' + ha, { data: dia[ha], tipo: 'a', km: fim, litros: 10, valor: 8.9 });
  }
  return { dias, abast };
}

export function exemplo() {
  const dia = [], d = new Date();
  for (; dia.length <= DIAS; d.setDate(d.getDate() - 1)) if (!dia.length || d.getDay() % 6) dia.push(emTexto(d)); // hoje conta sempre, mesmo ao fim de semana
  return { ...bobinesEMapas(dia), ...carrinha(dia), matricula: 'XX 00 XX', trajetos: ['Zona norte', 'Zona sul'] };
}
