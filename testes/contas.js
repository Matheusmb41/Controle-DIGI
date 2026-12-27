// Confere as contas sem abrir o navegador: metros, bobines, tickets, carrinha, mapa e Excel.
// Os resultados esperados foram feitos à mão, não tirados do aplicativo.
//   npm run contas
//   APP=pasta npm run contas     as mesmas contas noutra cópia do aplicativo
import { describe, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import zlib from 'node:zlib';

process.env.TZ = 'Europe/Lisbon';
const APP = path.resolve(process.env.APP || fileURLToPath(new URL('../site/app', import.meta.url)));
const abre = (nome) => import(pathToFileURL(path.join(APP, nome)));
const c = await abre('contas.js'), { verMapa } = await abre('mapa.js'), { copia } = await abre('excel.js');

// Todos os testes correm na segunda-feira, 28 de dezembro de 2026, às 9 h
const HOJE = '2026-12-28', agora = (texto) => mock.timers.setTime(new Date(texto).getTime());
mock.timers.enable({ apis: ['Date'], now: new Date(HOJE + 'T09:00:00') });

const igual = assert.equal, tal = assert.deepEqual;
const perto = (a, b, folga = 0.005) => assert.ok(Math.abs(a - b) <= folga, `${a} devia ser ${b}`);

// ---------- Ajudas: fazem o mesmo que os botões do aplicativo ----------
const bobine = (mais) => ({ id: 'EX1207', lote: 'EX-12-07', fo: 12, adss: false, tot: 2000, st: 'u', dev: null, cortes: [], hist: [], ...mais });
const campos = (mais) => ({ id: 'EX-SOL-0101', ini: '', fim: '', aereo: false, fitas: '', data: '', ...mais });
// Lança um corte, ou corrige o da posição edit
function lanca(b, f, edit = null) {
  mock.timers.tick(1000); // cada corte tem a sua chave, que vem da hora
  const cheio = campos({ ini: String(c.saldo(b)), ...f }), v = c.verCorte(b, cheio, edit);
  tal(v.ordem, [], 'o corte devia ser aceite');
  return c.comCorte(b, v.pos, c.paraCorte(cheio, edit == null ? null : b.cortes[edit]));
}
const comCortes = (...fins) => fins.reduce((b, fim) => lanca(b, { fim: String(fim) }), bobine());
const erros = (b, f, edit = null) => c.verCorte(b, campos({ ini: String(c.saldo(b)), ...f }), edit).e;
const devolve = (b, m, data = '') => { const f = { m: String(m), data }, v = c.verDevolver(b, f); tal(v.ordem, []); return c.devolvida(b, v, f); };
const volta = (b, m, data = '') => { const f = { m: String(m), data }, v = c.verVoltar(b, f); tal(v.ordem, []); return c.emUsoDeNovo(b, v, f); };

describe('Números e datas', () => {
  test('escreve os números à portuguesa', () => {
    igual(c.n(1690), '1690');
    igual(c.n(12345), '12\u00a0345');
    igual(c.n(1234567), '1\u00a0234\u00a0567');
    igual(c.n(45.3, 2), '45,30');
    igual(c.n(-8), '-8');
  });
  test('lê vírgula, ponto e espaços', () => {
    igual(c.dec('45,30'), 45.3);
    igual(c.dec('45.30'), 45.3);
    igual(c.dec('1.045,30'), 1045.3);
    igual(c.dec(''), null);
    igual(c.int('1 690 m'), 1690);
    igual(c.int('0'), 0);
    igual(c.int(''), null);
  });
  test('conta os dias certos na mudança da hora e do ano', () => {
    igual(c.diasEntre('2026-03-28', '2026-03-30'), 2);
    igual(c.diasEntre('2026-10-24', '2026-10-26'), 2);
    igual(c.diasEntre('2025-12-31', '2026-01-01'), 1);
    igual(c.porExtenso(HOJE), 'segunda, 28 de dezembro');
    igual(c.curta('2026-12-01'), '01/12');
    igual(c.curta('2025-12-01'), '01/12/2025');
  });
  test('os seis meses das estatísticas atravessam o ano', () => {
    igual(c.periodo(c.seisMeses(0)), 'jul a dez de 2026');
    agora('2026-02-10T09:00:00');
    tal(c.seisMeses(0).map((x) => x.m), ['2025-09', '2025-10', '2025-11', '2025-12', '2026-01', '2026-02']);
    tal(c.seisMeses(1).map((x) => x.m), ['2025-03', '2025-04', '2025-05', '2025-06', '2025-07', '2025-08']);
    igual(c.periodo(c.seisMeses(0)), 'set de 2025 a fev de 2026');
    agora(HOJE + 'T09:00:00');
  });
});

describe('Metros de cabo', () => {
  test('um corte de 2000 a 1690 gasta 310 m e deixa 1690 m', () => {
    const b = comCortes(1690);
    igual(c.usado(b), 310);
    igual(c.saldo(b), 1690);
    igual(b.st, 'u');
  });
  test('cada corte começa onde o anterior acabou', () => {
    const b = comCortes(1690, 1445);
    tal(b.cortes.map((x) => x.ini), [2000, 1690]);
    igual(c.usado(b), 555);
    igual(c.saldo(b), 1445);
  });
  test('os metros por lançar aparecem e não contam como usados', () => {
    const b = comCortes(1690, 1445), v = c.verCorte(b, campos({ ini: '1430', fim: '1200' }), null);
    igual(v.falta, 15);
    const d = lanca(b, { ini: '1430', fim: '1200' });
    igual(c.usado(d), 785);
    igual(c.saldo(d), 1200);
    igual(c.usado(d) + c.saldo(d) + v.falta, 2000);
  });
  test('recusa metragens impossíveis', () => {
    const b = comCortes(1690, 1445);
    igual(erros(b, { ini: '1446', fim: '1200' }).ini, 'Inicial: no máximo 1445');
    igual(erros(b, { fim: '1445' }).fim, 'Final: menor que a inicial');
    igual(erros(b, { fim: '1500' }).fim, 'Final: menor que a inicial');
    igual(erros(b, { fim: '' }).fim, 'Falta a metragem final');
    igual(erros(b, { ini: '', fim: '1200' }).ini, 'Falta a metragem inicial');
    igual(erros(b, { fim: '1200', id: '  ' }).id, 'Falta o ID do cabo');
    igual(erros(b, { fim: '1200', aereo: null }).aereo, 'Escolha Sim ou Não');
    igual(erros(b, { fim: '1200', data: '2026-12-29' }).data, 'Data no futuro');
    tal(erros(b, { fim: '1444' }), {});
  });
  test('ao corrigir um corte, ele não entra pelo seguinte', () => {
    const b = comCortes(1690, 1445);
    igual(erros(b, { ini: '2000', fim: '1689' }, 0).fim, 'Final: no mínimo 1690');
    const d = lanca(b, { ini: '2000', fim: '1700' }, 0);
    igual(c.usado(d), 300 + 245);
    igual(c.saldo(d), 1445);
    igual(d.cortes.length, 2);
  });
  test('chegar a 0 m finaliza a bobine, e corrigir ou apagar esse corte abre-a outra vez', () => {
    const b = comCortes(1690, 0);
    igual(b.st, 'f');
    igual(c.saldo(b), 0);
    igual(c.usado(b), 2000);
    const corrigida = lanca(b, { ini: '1690', fim: '40' }, 1);
    igual(corrigida.st, 'u');
    igual(c.saldo(corrigida), 40);
    const apagada = c.semCorte(b, 1);
    igual(apagada.st, 'u');
    igual(c.saldo(apagada), 1690);
  });
  test('finalizar à mão guarda o que sobrou', () => {
    const b = c.finalizada(comCortes(1690));
    igual(b.st, 'f');
    igual(c.naBobine(b), 1690);
    igual(c.estado(b), 'finalizada com 1690 m');
  });
  test('apagar um corte do meio não mexe nos outros', () => {
    const b = c.semCorte(comCortes(1690, 1445, 1200), 1);
    tal(b.cortes.map((x) => [x.ini, x.fim]), [[2000, 1690], [1445, 1200]]);
    igual(c.usado(b), 310 + 245);
    igual(c.saldo(b), 1200);
  });
  test('soma os metros por tipo de cabo', () => {
    const b = [comCortes(1690), { ...comCortes(1445), fo: 48 }, { ...comCortes(1900), fo: 48 }];
    tal(c.metrosPorTipo(b), [{ fo: 12, m: 310 }, { fo: 24, m: 0 }, { fo: 48, m: 555 + 100 }, { fo: 96, m: 0 }, { fo: 144, m: 0 }]);
    igual(c.metros(c.cortesComData(b)), 965);
  });
  test('o desenho da bobine enche e esvazia com o cabo', () => {
    igual(c.desenho(2000, 2000).r, 86);
    igual(c.desenho(0, 2000).r, 30);
    assert.ok(c.desenho(1500, 2000).r > c.desenho(500, 2000).r);
  });
});

describe('Bobine que sai e volta', () => {
  test('devolver guarda os metros medidos e mostra a diferença', () => {
    const b = comCortes(1690, 1445), v = c.verDevolver(b, { m: '1400' });
    igual(v.dif, -45);
    const d = devolve(b, 1400, '2026-12-20');
    igual(d.st, 'd');
    igual(c.naBobine(d), 1400);
    igual(c.usado(d), 555);
    igual(c.estado(d), 'devolvida em 20/12 com 1400 m');
    igual(c.verDevolver(b, { m: '2001' }).e.m, 'No máximo 2000 m');
    igual(c.verDevolver(b, { m: '' }).e.m, 'Faltam os metros');
  });
  test('ao voltar com menos cabo, o corte seguinte começa nesses metros', () => {
    const fora = devolve(comCortes(1690, 1445), 1400, '2026-12-20');
    igual(c.verVoltar(fora, { m: '1380' }).dif, -20);
    igual(c.verVoltar(fora, { m: '1380', data: '2026-12-19' }).e.data, 'Antes da devolução, em 20/12');
    const b = volta(fora, 1380);
    igual(b.st, 'u');
    igual(c.saldo(b), 1380);
    igual(erros(b, { ini: '1381', fim: '1000' }).ini, 'Inicial: no máximo 1380');
    const d = lanca(b, { fim: '1000' });
    igual(c.usado(d), 555 + 380);
    igual(c.saldo(d), 1000);
  });
  test('apagar um corte antigo não estraga os metros de quando voltou', () => {
    const b = c.semCorte(lanca(volta(devolve(comCortes(1690, 1445), 1400), 1380), { fim: '1000' }), 0);
    igual(c.marca(b, 1), 1380);
    igual(c.saldo(b), 1000);
    igual(c.usado(b), 245 + 380);
  });
  test('uma bobine devolvida fica devolvida quando se corrige um corte dela', () => {
    const b = devolve(comCortes(1690, 1445), 1400), d = lanca(b, { ini: '2000', fim: '1695' }, 0);
    igual(d.st, 'd');
    igual(c.naBobine(d), 1400);
    igual(c.usado(d), 305 + 245);
  });
});

describe('Cadastro, material e ticket', () => {
  test('o mesmo lote escrito de outra forma é a mesma bobine', () => {
    const b = [bobine()], f = { fo: 12, tot: '2000' };
    for (const lote of ['EX-12-07', 'ex1207', ' ex 12 07 ', 'Ex.12/07']) igual(c.verNova(b, { ...f, lote }, null).e.lote, 'Já cadastrada', lote);
    tal(c.verNova(b, { ...f, lote: 'EX-12-08' }, null).ordem, []);
    tal(c.verNova(b, { fo: 0, lote: '', tot: '' }, null).ordem, ['Falta o tipo de cabo', 'Falta o lote', 'Falta a metragem']);
  });
  test('a metragem da bobine não fica abaixo do primeiro corte', () => {
    const b = [comCortes(1690)], f = { fo: 12, lote: 'EX-12-07' };
    igual(c.verNova(b, { ...f, tot: '1999' }, 'EX1207').e.tot, 'No mínimo 2000 m');
    tal(c.verNova(b, { ...f, tot: '2100' }, 'EX1207').ordem, []);
  });
  test('só o cabo aéreo leva consolas, parafusos, etiquetas e acessórios', () => {
    const f = { id: ' ex-sol-0101 ', fim: '1690', consolas: '7', parafusos: '14', etiquetas: '9', acess: '12', fitas: '1' };
    const [aereo] = lanca(bobine(), { ...f, aereo: true }).cortes, [chao] = lanca(bobine(), { ...f, aereo: false }).cortes;
    tal([aereo.id, aereo.consolas, aereo.parafusos, aereo.etiquetas, aereo.acess, aereo.fitas], ['EX-SOL-0101', 7, 14, 9, 12, 1]);
    igual(aereo.data, HOJE);
    for (const k of ['consolas', 'parafusos', 'etiquetas', 'acess']) igual(k in chao, false, k);
    igual(chao.fitas, 1);
  });
  test('soma o material: mordentes no cabo de 12 FO, pinças nos outros', () => {
    const q = Object.fromEntries(c.material([{ fo: 12, consolas: 7, acess: 4, fitas: 1 }, { fo: 12, consolas: 3, acess: 2, fitas: 2 }, { fo: 24, consolas: 5, acess: 3 }]));
    tal([q.Consolas, q.Mordentes, q['Pinças'], q['Fitas isolantes']], [15, 6, 3, 3]);
  });
  test('o ticket tira o corte do laranja, e corrigir o corte não o perde', () => {
    const b = comCortes(1690, 1445), k = b.cortes[0].k, d = c.comTicket(b, k, '1000001');
    tal(b.cortes.map(c.semTicket), [true, true]);
    tal(d.cortes.map(c.semTicket), [false, true]);
    const e = lanca(d, { ini: '2000', fim: '1700' }, 0);
    tal([e.cortes[0].ticket, e.cortes[0].k], ['1000001', k]);
    igual('ticket' in c.comTicket(d, k, '').cortes[0], false);
  });
  test('os cortes que vieram da planilha não pedem ticket', () => {
    tal(['p0', 'p57', 'p999'].map((k) => c.semTicket({ k })), [false, false, false]);
    igual(c.semTicket({ k: 'mjq1x2ab' }), true);
  });
  test('os que faltam vêm do mais antigo para o mais recente, de todas as bobines', () => {
    const a = lanca(lanca(bobine({ id: 'A' }), { id: 'A-1', fim: '1900', data: '2026-12-10' }), { id: 'A-2', fim: '1800', data: '2026-12-02' }), b = lanca(bobine({ id: 'B' }), { id: 'B-1', fim: '1900', data: '2026-12-05' });
    tal(c.pendentes([a, b]).map((x) => x.c.id), ['A-2', 'B-1', 'A-1']);
  });
  test('sugere as siglas usadas mais de cinco vezes', () => {
    const ids = (sigla, q) => Array.from({ length: q }, (_, i) => ({ id: sigla + '010' + i }));
    tal(c.siglas([{ cortes: ids('EX-SOL-', 6) }, { cortes: ids('EX-MAR-', 5) }, { cortes: ids('EX-LUA-', 9) }]), ['EX-LUA-', 'EX-SOL-']);
    igual(c.comSigla('EX-LUA-', 'EX-SOL-0101'), 'EX-LUA-0101');
  });
});

describe('Carrinha', () => {
  // De 1000 a 1350 km, com 30 km que ficaram por lançar antes do terceiro dia
  const dias = [
    { id: 'd3', data: '2026-12-03', ini: 1230, fim: 1300, trajeto: 'Zona norte' }, { id: 'd1', data: '2026-12-01', ini: 1000, fim: 1080, trajeto: 'Zona sul' },
    { id: 'd4', data: '2026-12-04', fim: 1350, trajeto: 'Zona norte' }, { id: 'd2', data: '2026-12-02', fim: 1200, trajeto: 'Zona norte' },
  ];
  const km = (f, edit) => c.verKm(dias, { data: '2026-12-07', ini: null, fim: '', trajeto: 'Zona sul', ...f }, edit);
  const semDia = (id) => { const prox = c.depoisDeApagar(dias, id), resto = dias.filter((d) => d.id !== id); return c.comIniciais(prox ? resto.map((d) => (d.id === prox.id ? prox : d)) : resto); };
  const porDia = (lista) => Object.fromEntries(lista.map((d) => [d.id, d.km]));

  test('cada dia começa onde o anterior acabou, e os km por lançar ficam à parte', () => {
    const l = c.comIniciais(dias);
    tal(l.map((d) => d.id), ['d1', 'd2', 'd3', 'd4']);
    tal(porDia(l), { d1: 80, d2: 120, d3: 70, d4: 50 });
    tal(l.map((d) => d.falta), [0, 0, 30, 0]);
    igual(l.reduce((t, d) => t + d.km + d.falta, 0), 350);
  });
  test('o conta-quilómetros não anda para trás', () => {
    igual(km({ fim: '1420' }).km, 70);
    igual(km({ fim: '1349' }).e.fim, 'Finais: no mínimo 1350');
    igual(km({ ini: '1349', fim: '1420' }).e.ini, 'Iniciais: no mínimo 1350');
    const v = km({ ini: '1360', fim: '1420' });
    tal([v.km, v.falta], [60, 10]);
    igual(km({ fim: '1420', trajeto: ' ' }).e.trajeto, 'Falta o trajeto');
    igual(km({ fim: '1420', data: '2026-12-29' }).e.data, 'Data no futuro');
  });
  test('mais de 600 km num dia pede para conferir', () => {
    igual(km({ fim: '1950' }).aviso, '');
    igual(km({ fim: '1951' }).aviso, 'Confira: 601 km num dia');
  });
  test('um dia esquecido entra pelo meio sem passar do seguinte', () => {
    const outros = dias.filter((d) => d.id !== 'd2'), f = { data: '2026-12-02', ini: null, trajeto: 'Zona norte' };
    igual(c.verKm(outros, { ...f, fim: '1231' }).e.fim, 'Finais: no máximo 1230');
    const v = c.verKm(outros, { ...f, fim: '1200' });
    igual(v.km, 120);
    tal(porDia(c.comIniciais([...outros, c.paraDia(v, f, 'novo')])), { d1: 80, novo: 120, d3: 70, d4: 50 });
  });
  test('apagar um dia não soma os km dele ao dia seguinte', () => {
    tal(porDia(semDia('d1')), { d2: 120, d3: 70, d4: 50 });
    tal(porDia(semDia('d2')), { d1: 80, d3: 70, d4: 50 });
    tal(porDia(semDia('d3')), { d1: 80, d2: 120, d4: 50 });
    tal(porDia(semDia('d4')), { d1: 80, d2: 120, d3: 70 });
  });
  test('sugere primeiro os trajetos mais usados', () => {
    const l = c.trajetos(dias, ['Zona sul', 'Armazém']);
    tal(l.slice(0, 2), ['Zona norte', 'Zona sul']);
    igual(new Set(l).size, l.length);
    assert.ok(l.length <= 5);
  });

  const abast = [
    { id: 'g2', data: '2026-11-10', tipo: 'g', km: 1540, litros: 45, valor: 72 }, { id: 'g1', data: '2026-11-02', tipo: 'g', km: 1000, litros: 50, valor: 80 },
    { id: 'a1', data: '2026-11-05', tipo: 'a', km: 1200, litros: 10, valor: 9 }, { id: 'g3', data: '2026-11-25', tipo: 'g', km: 2900, litros: 50, valor: 81 }, { id: 'g4', data: '2026-12-02', tipo: 'g', km: 3450, litros: 50, valor: 79 },
  ];
  test('o consumo vai de um gasóleo ao seguinte, sem contar o AdBlue', () => {
    const l = Object.fromEntries(c.comConsumo(abast).map((x) => [x.id, x]));
    tal([l.g1.consumo, l.a1.consumo], [null, null]);
    igual(l.g2.desde, 540);
    igual(l.g2.consumo, 12);
    perto(l.g2.preco, 1.6);
    igual(l.g3.consumo, null, 'com 1360 km pelo meio faltou lançar algum');
    igual(l.g4.consumo, 11);
  });
  test('o resumo soma km e gastos, e o consumo é dos litros todos', () => {
    const r = c.resumoFrota(c.comIniciais(dias), c.comConsumo(abast));
    igual(r.km, 320);
    igual(r.gasto, 321);
    perto(r.consumo, 1090 / 95);
  });
  test('o abastecimento confere os km e o preço por litro', () => {
    const v = (f) => c.verAbast(dias, [{ id: 'g0', data: '2026-12-01', tipo: 'g', km: 1010, litros: 50, valor: 80 }], { data: '2026-12-07', tipo: 'g', km: '1400', litros: '45,30', valor: '72,48', ...f });
    const certo = v();
    tal(certo.ordem, []);
    perto(certo.preco, 1.6);
    igual(certo.desde, 390);
    perto(certo.consumo, 8.61);
    igual(certo.aviso, '');
    igual(v({ km: '1349' }).e.km, 'No mínimo 1350');
    igual(v({ litros: '4,53' }).aviso, 'Confira o preço por litro');
    tal(v({ km: '', litros: '', valor: '' }).ordem, ['Faltam os km', 'Faltam os litros', 'Falta o valor']);
  });
});

describe('Metros no mapa', () => {
  const linha = (nome, ...pts) => ({ nome, pts }), corte = (mais) => ({ id: 'EX-SOL-0101', ini: 2000, fim: 1730, ...mais });
  const mapa = (mais) => ({ ticket: '', linhas: [linha('EX-SOL-0101', [0, 0], [0.001, 0], [0.002, 0])], pontos: [], ...mais });
  const contas = (...x) => Object.fromEntries(verMapa(...x).contas.map(([v, nome]) => [nome, v]));

  test('traçado mais 20 m em cada ponta, e o que se gastou a mais', () => {
    tal(contas(corte(), mapa()), { 'traçado': 223, folga: 40, 'a mais': 7 }); // no equador, 0,001 grau são 111,32 m
  });
  test('mede bem longe do equador', () => {
    igual(verMapa(corte(), mapa({ linhas: [linha('EX-SOL-0101', [10, 45], [10.001, 45], [10.001, 45.001])] })).tracado, 190); // a 45 graus, 78,85 m mais 111,13 m
  });
  test('a folga escrita no ponto vale em vez dos 20 m', () => {
    for (const nome of ['Junta 1 folga 30 m', 'Junta 1 folga 30', 'Junta 1 30 m de folga', 'JUNTA 1 FOLGA: 30M']) tal(contas(corte(), mapa({ pontos: [{ nome, c: [0, 0] }] })), { 'traçado': 223, folga: 50, 'a menos': 3 }, nome);
  });
  test('avisa quando o mapa é de outro cabo ou de outro ticket', () => {
    tal(verMapa(corte({ ticket: '1000001' }), mapa({ ticket: '1000014' })).avisos, ['Ticket do mapa: 1000014']);
    const outro = verMapa(corte(), mapa({ linhas: [linha('EX-LUA-0999', [0, 0], [0.002, 0])] }));
    tal(outro.avisos, ['Cabo do mapa: EX-LUA-0999']);
    igual(outro.contas.length, 2, 'sem a diferença, que seria de outro cabo');
  });
  test('com vários cabos no mapa, mede só o deste corte', () => {
    igual(verMapa(corte(), mapa({ linhas: [linha('EX-LUA-0999', [0, 0], [0.01, 0]), linha('EX-SOL-0101', [0, 0], [0.001, 0])] })).tracado, 111);
  });
});

describe('Cópia em Excel', () => {
  // Abre o .xlsx como o Excel: pela lista que está no fim do zip, a conferir a soma de cada arquivo
  async function abreExcel(dados) {
    const b = Buffer.from(await new Blob([copia(dados)]).arrayBuffer()), fim = b.lastIndexOf(Buffer.from('PK\x05\x06')), x = {};
    for (let p = b.readUInt32LE(fim + 16), i = b.readUInt16LE(fim + 10); i; i--) {
      const tam = b.readUInt32LE(p + 24), nome = b.toString('utf8', p + 46, p + 46 + b.readUInt16LE(p + 28)), la = b.readUInt32LE(p + 42), de = la + 30 + b.readUInt16LE(la + 26) + b.readUInt16LE(la + 28), corpo = b.subarray(de, de + tam);
      igual(zlib.crc32(corpo), b.readUInt32LE(p + 16), nome);
      x[nome] = corpo.toString('utf8');
      p += 46 + b.readUInt16LE(p + 28) + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32);
    }
    const nomes = [...x['xl/workbook.xml'].matchAll(/<sheet name="([^"]+)"/g)].map((m) => m[1]);
    return Object.fromEntries(nomes.map((nome, i) => [nome, [...x[`xl/worksheets/sheet${i + 1}.xml`].matchAll(/<row [^>]*>(.*?)<\/row>/g)].map(([, r]) => Object.fromEntries([...r.matchAll(/<c r="([A-Z])\d+"[^>]*?(?:\/>|>(?:<v>(.*?)<\/v>|<is><t[^>]*>(.*?)<\/t><\/is>)<\/c>)/g)].map(([, col, v, t]) => [col, v == null ? t : +v])))]));
  }
  test('leva os mesmos metros, tickets e datas do aplicativo', async () => {
    const b = comCortes(1690, 1445), com = { ...c.comTicket(b, b.cortes[0].k, '0100001') };
    const x = await abreExcel({ bobines: [com], dias: [{ id: 'd1', data: '2026-12-01', ini: 1000, fim: 1080, trajeto: 'Zona <sul> & "norte"' }], abast: [{ id: 'g1', data: '2026-12-01', tipo: 'g', km: 1010, litros: 45.3, valor: 72.48 }] });
    const [titulos, ...linhas] = x.Cortes, col = (nome) => Object.keys(titulos).find((k) => titulos[k] === nome);
    tal(linhas.map((l) => l[col('Metros')]), [310, 245]);
    tal(linhas.map((l) => [l[col('Início')], l[col('Corte')]]), [[2000, 1690], [1690, 1445]]);
    igual(linhas[0][col('Ticket')], '0100001', 'o ticket é texto, para não perder o zero');
    igual(linhas[0][col('Data')], 46384); // 28/12/2026 nas datas do Excel
    tal(Object.values(x.Bobines[1]).slice(-3), [2000, 555, 1445]);
    tal(Object.values(x.Km[1]), [46357, 1000, 1080, 80, 'Zona &lt;sul&gt; &amp; &quot;norte&quot;']);
    igual(x.Abastecimentos.length, 2);
  });
});

// Só existe na vitrine: as datas contam-se a partir de hoje, por isso têm de dar certo em qualquer dia
describe('Dados inventados', { skip: !existsSync(path.join(APP, 'exemplo.js')) }, () => {
  test('fazem sentido em qualquer dia do ano', async () => {
    const { exemplo } = await abre('exemplo.js');
    for (let i = 0; i < 400; i++) {
      agora(new Date(2026, 11, 28 + i, 9));
      const dia = c.hoje(), x = exemplo(), bobines = [...x.bobines.values()], dias = c.comIniciais([...x.dias].map(([id, d]) => ({ ...d, id })));
      for (const b of bobines) {
        igual(c.usado(b) + c.saldo(b), b.tot, `${dia}: ${b.lote}`);
        for (const y of b.cortes) assert.ok(y.fim >= 0 && y.fim < y.ini && y.data <= dia, `${dia}: ${b.lote}`);
      }
      igual(c.pendentes(bobines).length, 2, dia);
      igual(bobines.flatMap((b) => b.cortes).filter((y) => y.data === dia).length, 2, dia);
      assert.ok(dias.every((d) => d.km > 0 && d.data < dia), dia);
    }
    agora(HOJE + 'T09:00:00');
  });
});
