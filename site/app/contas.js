// Contas do aplicativo: datas, números, bobines, carrinha e estatísticas.
// Sem tela e sem rede: cada função recebe os dados e devolve o resultado, sem mexer no que recebeu.

export const TIPOS = [12, 24, 48, 96, 144]; // nº de fibras (FO) de cada tipo de cabo
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const ultimo = (lista) => lista[lista.length - 1];
const soma = (lista, valor) => lista.reduce((t, x) => t + (valor(x) || 0), 0);

const FUTURO = 'Data no futuro';

// ---------- Datas: texto 'aaaa-mm-dd', no dia do celular ----------
const dois = (x) => String(x).padStart(2, '0');
const paraData = (d) => new Date(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10));
export const emTexto = (d) => d.getFullYear() + '-' + dois(d.getMonth() + 1) + '-' + dois(d.getDate());
export const hoje = () => emTexto(new Date());
export const inteira = (d) => d.slice(8) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4);
export const curta = (d) => (d.slice(0, 4) === hoje().slice(0, 4) ? inteira(d).slice(0, 5) : inteira(d)); // o ano só aparece quando não é este
export const semana = (d) => SEMANA[paraData(d).getDay()].slice(0, 3);
export const porExtenso = (d) => SEMANA[paraData(d).getDay()] + ', ' + +d.slice(8) + ' de ' + MESES[+d.slice(5, 7) - 1];
export const diasEntre = (a, b) => Math.round((paraData(b) - paraData(a)) / 864e5);
export const mesDe = (d) => d.slice(0, 7);
export const nomeMes = (m) => MESES[+m.slice(5) - 1] + (m.slice(0, 4) === hoje().slice(0, 4) ? '' : ' de ' + m.slice(0, 4));
export const maiuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);

// ---------- Números ----------
export function int(v) { const t = soNumeros(v); return t === '' ? null : parseInt(t, 10); }
export function dec(v) {
  let t = String(v ?? '').replace(/[^\d.,]/g, '');
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  const x = parseFloat(t);
  return isNaN(x) ? null : x;
}
// 12345,6 com vírgula e um espaço que não quebra a partir dos cinco algarismos
export function n(v, casas = 0) {
  const [a, b] = Math.abs(v).toFixed(casas).split('.');
  const g = a.length > 4 ? a.replace(/\B(?=(\d{3})+$)/g, '\u00a0') : a;
  return (v < 0 ? '-' : '') + g + (b ? ',' + b : '');
}
const algarismos = (v) => soNumeros(v).length;

// ---------- Bobines ----------
// { id, lote, fo, adss, tot, st: 'u' em uso | 'd' devolvida | 'f' finalizada, dev: { data, m } | null, cortes, hist }
// corte: { k, id, ini, fim, data, aereo, consolas, parafusos, etiquetas, acess, fitas, ticket }; data e aereo são null nos que vieram da planilha
// hist: { k: 'dev' | 'volta' | 'fim', data, m, n }, em que n é quantos cortes já havia

// Metragem onde começa o corte da posição pos: o fim do anterior ou, se a bobine saiu e voltou entretanto, os metros com que voltou
export function marca(b, pos) {
  const v = ultimo(b.hist.filter((h) => h.k === 'volta' && h.n === pos));
  return v ? v.m : pos > 0 ? b.cortes[pos - 1].fim : b.tot;
}
export const saldo = (b) => marca(b, b.cortes.length);
export const naBobine = (b) => (b.dev ? b.dev.m : saldo(b)); // o que ela tem agora, contando com o que foi escrito ao devolver
export const usado = (b) => soma(b.cortes, (c) => c.ini - c.fim);
export const acessorio = (fo) => (fo === 12 ? 'Mordentes' : 'Pinças');
export const tipo = (b) => b.fo + '\u00a0FO' + (b.adss ? ' ADSS' : ''); // com um espaço que não quebra
export const chave = (lote) => String(lote || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); // o mesmo lote com ou sem traços, espaços e maiúsculas
export const porChegada = (a, b) => (b.criada || 0) - (a.criada || 0) || (a.ordem || 0) - (b.ordem || 0);

export function estado(b) {
  if (b.st === 'u') return 'sobram ' + n(saldo(b)) + ' m';
  if (b.st === 'd') return 'devolvida' + (b.dev && b.dev.data ? ' em ' + curta(b.dev.data) : '') + ' com ' + n(naBobine(b)) + ' m';
  return 'finalizada' + (saldo(b) ? ' com ' + n(saldo(b)) + ' m' : '');
}

// O ticket é o número que o app da empresa dá depois de lá se lançar a mesma produção. Enquanto não o tem, a produção fica em laranja.
// As que vieram da planilha (k de p0 em diante) já lá estavam todas
export const soNumeros = (v) => String(v ?? '').replace(/\D/g, '');
export const semTicket = (c) => !c.ticket && !/^p\d{1,3}$/.test(c.k);
export const cabos = (q) => (q === 1 ? 'cabo' : 'cabos');
export const comTicket = (b, k, ticket) => ({ ...b, cortes: b.cortes.map((c) => { if (c.k !== k) return c; const { ticket: velho, ...resto } = c; return ticket ? { ...resto, ticket } : resto; }) });
// Todas as que faltam, da mais antiga para a mais recente
export function pendentes(bobines) {
  const ordem = (x) => (x.c.data || '') + ' ' + x.c.k;
  return bobines.flatMap((b) => b.cortes.filter(semTicket).map((c) => ({ b, c }))).sort((x, y) => (ordem(x) < ordem(y) ? -1 : 1));
}

// Raios do desenho: r é a borda do cabo, a, b e c as voltas, antes o risco de onde estava. Os que começam por d dizem de onde o cabo parte ao desenrolar
export function desenho(metros, total, antes) {
  const raio = (m) => +Math.sqrt(900 + Math.max(0, Math.min(1, m / total)) * (7396 - 900)).toFixed(1);
  const x = raio(metros), y = antes == null ? x : raio(antes), em = (v, k) => +(30 + (v - 30) * k).toFixed(1);
  return { r: x, a: em(x, 0.25), b: em(x, 0.5), c: em(x, 0.75), antes: antes == null || antes === metros ? 0 : y, dr: y, da: em(y, 0.25), db: em(y, 0.5), dc: em(y, 0.75) };
}

// Siglas de ID usadas em mais de 5 cortes, da mais usada para a menos usada
export function siglas(bobines) {
  const vezes = {};
  bobines.forEach((b) => b.cortes.forEach((c) => { const m = c.id.match(/^[A-Z]{2,}-[A-Z]+-?(?=\d)/); if (m) vezes[m[0]] = (vezes[m[0]] || 0) + 1; }));
  return Object.keys(vezes).filter((p) => vezes[p] > 5).sort((x, y) => vezes[y] - vezes[x]);
}
export const comSigla = (sigla, id) => sigla + (id || '').replace(/^[A-Z]{2,}-[A-Z]*-?/i, '');

// Campos do corte tal como estão na tela. edit é a posição do corte a corrigir, ou null se for novo
export function verCorte(b, f, edit) {
  const velho = edit == null ? null : b.cortes[edit], pos = velho ? edit : b.cortes.length, base = marca(b, pos);
  const voltou = b.hist.some((h) => h.k === 'volta' && h.n === pos + 1), seguinte = velho && b.cortes[pos + 1] && !voltou ? b.cortes[pos + 1].ini : 0;
  const ini = int(f.ini), fim = int(f.fim), e = {}, vivo = {};
  if (!(f.id || '').trim()) e.id = 'Falta o ID do cabo';
  if (ini == null) e.ini = 'Falta a metragem inicial';
  else if (ini > base) vivo.ini = e.ini = 'Inicial: no máximo ' + base;
  if (fim == null) e.fim = 'Falta a metragem final';
  else if (ini != null && fim >= ini) vivo.fim = e.fim = 'Final: menor que a inicial';
  else if (fim < seguinte) e.fim = 'Final: no mínimo ' + seguinte;
  if (f.aereo == null && !(velho && velho.aereo == null)) e.aereo = 'Escolha Sim ou Não';
  if (f.data > hoje()) e.data = FUTURO;
  return {
    pos, base, ini, fim, e, vivo, ordem: [e.id, e.ini, e.fim, e.aereo, e.data].filter(Boolean),
    certo: ini != null && fim != null && fim < ini && ini <= base,
    ultimo: pos >= b.cortes.length - 1,
    falta: ini != null && ini < base && !(velho && ini === velho.ini) ? base - ini : 0,
  };
}
export function paraCorte(f, velho) {
  const q = (k) => int(f[k]) || 0;
  const c = { k: velho ? velho.k : Date.now().toString(36), id: f.id.trim().toUpperCase(), ini: int(f.ini), fim: int(f.fim), data: f.data || (velho && !velho.data ? null : hoje()), aereo: f.aereo, fitas: q('fitas'), ...(velho && velho.ticket ? { ticket: velho.ticket } : {}) };
  return f.aereo ? { ...c, consolas: q('consolas'), parafusos: q('parafusos'), etiquetas: q('etiquetas'), acess: q('acess') } : c;
}
// O estado depois de mexer nos cortes: a 0 m fica finalizada, e deixa de o estar se o corte que a levou a 0 mudou
function estadoCom(b, cortes, hist) {
  if (b.st === 'd') return 'd';
  if (cortes.length && ultimo(cortes).fim === 0 && !hist.some((h) => h.k === 'volta' && h.n === cortes.length)) return 'f';
  return b.st === 'f' && saldo(b) === 0 ? 'u' : b.st;
}
export function comCorte(b, pos, corte) { const cortes = [...b.cortes]; cortes[pos] = corte; return { ...b, cortes, st: estadoCom(b, cortes, b.hist) }; }
export function semCorte(b, pos) {
  const cortes = b.cortes.filter((_, i) => i !== pos), hist = b.hist.map((h) => (h.n > pos ? { ...h, n: h.n - 1 } : h));
  return { ...b, cortes, hist, st: estadoCom(b, cortes, hist) };
}

export function verNova(bobines, f, edit) {
  const eu = edit ? bobines.find((b) => b.id === edit) : null, lote = (f.lote || '').trim().toUpperCase(), tot = int(f.tot), c = chave(lote);
  const igual = c ? bobines.find((b) => b !== eu && chave(b.lote) === c) : null, primeiro = eu && eu.cortes.length ? eu.cortes[0].ini : 0, e = {};
  if (!f.fo) e.fo = 'Falta o tipo de cabo';
  if (!c) e.lote = 'Falta o lote';
  else if (igual) e.lote = 'Já cadastrada';
  if (!tot) e.tot = 'Falta a metragem';
  else if (tot < primeiro) e.tot = 'No mínimo ' + primeiro + ' m';
  return { lote, tot, igual, e, ordem: [e.fo, e.lote, e.tot].filter(Boolean) };
}
export const bobineNova = (v, f, id) => ({ id, lote: v.lote, fo: f.fo, adss: !!f.adss, tot: v.tot, st: 'u', dev: null, cortes: [], hist: [], criada: Date.now() });

export function verDevolver(b, f) {
  const m = int(f.m), s = saldo(b), e = {};
  if (m == null) e.m = 'Faltam os metros';
  else if (m > b.tot) e.m = 'No máximo ' + b.tot + ' m';
  if (f.data > hoje()) e.data = FUTURO;
  return { m, saldo: s, dif: m == null || e.m ? 0 : m - s, e, ordem: [e.m, e.data].filter(Boolean) };
}
export const devolvida = (b, v, f) => { const dev = { data: f.data || hoje(), m: v.m }; return { ...b, st: 'd', dev, hist: [...b.hist, { k: 'dev', ...dev, n: b.cortes.length }] }; };
export const finalizada = (b) => ({ ...b, st: 'f', hist: [...b.hist, { k: 'fim', data: hoje(), m: saldo(b), n: b.cortes.length }] });

// Bobine que volta a ser usada: pode vir com menos cabo do que quando saiu
export function verVoltar(b, f) {
  const m = int(f.m), saiu = naBobine(b), saida = b.dev && b.dev.data, e = {};
  if (!m) e.m = 'Faltam os metros';
  else if (m > b.tot) e.m = 'No máximo ' + b.tot + ' m';
  if (f.data > hoje()) e.data = FUTURO;
  else if (saida && f.data && f.data < saida) e.data = 'Antes da devolução, em ' + curta(saida);
  return { m, saiu, dif: m && !e.m ? m - saiu : 0, e, ordem: [e.m, e.data].filter(Boolean) };
}
export function emUsoDeNovo(b, v, f) {
  const cortes = b.cortes.length, fora = ultimo(b.hist), k = b.st === 'f' ? 'fim' : 'dev';
  const saida = fora && fora.k === k && fora.n === cortes ? [] : [{ k, data: null, m: v.saiu, n: cortes }];
  return { ...b, st: 'u', dev: null, hist: [...b.hist, ...saida, { k: 'volta', data: f.data || hoje(), m: v.m, n: cortes }] };
}

// ---------- Carrinha ----------
// dia: { id, data, fim, trajeto, ini? }. ini só é guardado quando não é o fim do dia anterior: no primeiro dia, ou se houve km sem lançamento
// abastecimento: { id, data, tipo: 'g' gasóleo | 'a' AdBlue, km, litros, valor }
export function comIniciais(dias) {
  let ant = null;
  return [...dias].sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : a.fim - b.fim)).map((d) => {
    const ini = d.ini ?? (ant ? ant.fim : d.fim);
    const x = { ...d, ini, fixo: d.ini != null, km: d.fim - ini, falta: ant && ini > ant.fim ? ini - ant.fim : 0, desde: ant ? ant.data : null };
    ant = d;
    return x;
  });
}
export function verKm(dias, f, edit) {
  const eu = edit ? comIniciais(dias).find((d) => d.id === edit) : null, data = f.data || (eu ? eu.data : hoje());
  const outros = comIniciais(dias.filter((d) => d.id !== edit));
  const antes = outros.filter((d) => d.data < data || (d.data === data && (!eu || eu.data !== data || d.fim <= eu.ini)));
  const ant = ultimo(antes), prox = outros[antes.length], base = ant ? ant.fim : null, teto = prox ? (prox.fixo ? prox.ini : prox.fim) : Infinity;
  const ini = f.ini == null ? base : int(f.ini), fim = int(f.fim), e = {}, vivo = {};
  if (data > hoje()) e.data = FUTURO;
  if (ini == null) e.ini = 'Faltam os km iniciais';
  else if (base != null && ini < base) { e.ini = 'Iniciais: no mínimo ' + n(base); if (algarismos(f.ini) >= algarismos(base)) vivo.ini = e.ini; }
  if (fim == null) e.fim = 'Faltam os km finais';
  else if (ini != null && !e.ini && fim < ini) { e.fim = 'Finais: no mínimo ' + n(ini); if (algarismos(f.fim) >= algarismos(ini)) vivo.fim = e.fim; }
  else if (fim > teto) vivo.fim = e.fim = 'Finais: no máximo ' + n(teto);
  if (!(f.trajeto || '').trim()) e.trajeto = 'Falta o trajeto';
  const km = ini != null && fim != null && !e.ini && !e.fim ? fim - ini : null;
  return {
    data, ini, fim, km, ant, e, vivo, ordem: [e.data, e.ini, e.fim, e.trajeto].filter(Boolean),
    falta: base != null && ini > base ? ini - base : 0,
    parada: !!ant && !eu && f.ini == null && diasEntre(ant.data, data) > 4,
    aviso: km > 600 ? 'Confira: ' + n(km) + ' km num dia' : '',
  };
}
export const paraDia = (v, f, id) => ({ id, data: v.data, fim: v.fim, trajeto: f.trajeto.trim(), ...(!v.ant || v.falta ? { ini: v.ini } : {}) });

// Apagar um dia não pode somar os km dele ao dia seguinte: o seguinte passa a dizer onde começou. Devolve esse dia já mudado, ou null
export function depoisDeApagar(dias, id) {
  const todos = comIniciais(dias), i = todos.findIndex((d) => d.id === id), prox = todos[i + 1], ant = todos[i - 1];
  if (!prox || prox.fixo || (ant && ant.fim === prox.ini)) return null;
  return { ...dias.find((d) => d.id === prox.id), ini: prox.ini };
}

// O consumo conta do abastecimento anterior até este. Acima de 1200 km faltou lançar algum pelo meio, por isso esse não entra na conta
export function comConsumo(abast) {
  let ant = null;
  return [...abast].sort((a, b) => a.km - b.km || (a.data < b.data ? -1 : 1)).map((a) => {
    const x = { ...a, preco: a.valor / a.litros, desde: null, consumo: null };
    if (a.tipo !== 'g') return x;
    if (ant != null && a.km > ant && a.km - ant <= 1200) { x.desde = a.km - ant; x.consumo = x.desde / a.litros; }
    ant = a.km;
    return x;
  });
}
export function verAbast(dias, abast, f, edit) {
  const data = f.data || hoje(), km = int(f.km), litros = dec(f.litros), valor = dec(f.valor), gas = f.tipo === 'g';
  const outros = abast.filter((a) => a.id !== edit), dia = ultimo(comIniciais(dias).filter((d) => d.data < data));
  const abaixo = km == null ? null : ultimo(outros.filter((a) => a.data < data && a.km > km).sort((a, b) => a.km - b.km));
  const acima = km == null ? null : outros.filter((a) => a.data > data && a.km < km).sort((a, b) => a.km - b.km)[0];
  const e = {}, vivo = {};
  if (data > hoje()) e.data = FUTURO;
  if (km == null) e.km = 'Faltam os km';
  else if (dia && km < dia.fim) e.km = 'No mínimo ' + n(dia.fim);
  else if (abaixo) e.km = 'No mínimo ' + n(abaixo.km);
  else if (acima) e.km = 'No máximo ' + n(acima.km);
  if (e.km && km != null && algarismos(f.km) >= algarismos((dia && dia.fim) || (abaixo || acima || {}).km)) vivo.km = e.km;
  if (!litros) e.litros = 'Faltam os litros';
  if (!valor) e.valor = 'Falta o valor';

  const feitos = comConsumo(outros), eu = gas && km != null && !e.km ? comConsumo([...outros, { id: '*', data, tipo: 'g', km, litros: litros || 1, valor: valor || 0 }]).find((a) => a.id === '*') : null;
  const preco = litros && valor ? valor / litros : null, desde = eu ? eu.desde : null, consumo = desde != null && litros ? desde / litros : null;
  const cheios = feitos.filter((a) => a.consumo != null && a.litros >= 40).slice(-10).map((a) => a.consumo).sort((a, b) => a - b), meio = cheios.length > 2 ? cheios[cheios.length >> 1] : null;
  let aviso = '';
  if (preco && (preco < 0.7 || preco > 2.8)) aviso = 'Confira o preço por litro';
  else if (consumo != null && preco && (meio ? consumo < meio * 0.6 || consumo > meio * 1.6 : consumo < 4 || consumo > 25)) aviso = 'Confira o consumo';
  return { data, km, litros, valor, preco, desde, consumo, primeiro: gas && !feitos.some((a) => a.tipo === 'g' && (km == null || a.km < km)), saltou: !!eu && desde == null && feitos.some((a) => a.tipo === 'g' && a.km < km), aviso, e, vivo, ordem: [e.data, e.km, e.litros, e.valor].filter(Boolean) };
}
export const paraAbast = (v, f, id) => ({ id, data: v.data, tipo: f.tipo, km: v.km, litros: v.litros, valor: v.valor });

// Trajetos mais usados nos últimos 60 lançamentos, completados com os habituais enquanto há poucos
export function trajetos(dias, habituais = []) {
  const vezes = {};
  comIniciais(dias).slice(-60).forEach((d) => { vezes[d.trajeto] = (vezes[d.trajeto] || 0) + 1; });
  return [...new Set([...Object.keys(vezes).sort((a, b) => vezes[b] - vezes[a]), ...habituais])].slice(0, 5);
}

// ---------- Resumos ----------
export function resumoFrota(dias, abast) {
  const gas = abast.filter((a) => a.desde != null), litros = soma(gas, (a) => a.litros);
  return { km: soma(dias, (d) => d.km), gasto: soma(abast, (a) => a.valor), consumo: litros ? soma(gas, (a) => a.desde) / litros : 0 };
}
// Os seis meses que acabam neste mês ou, com recuo, seis, doze... meses antes
export function seisMeses(recuo) {
  const d = new Date(), fim = d.getFullYear() * 12 + d.getMonth() - recuo * 6;
  return Array.from({ length: 6 }, (_, i) => { const x = fim - 5 + i; return { m: Math.floor(x / 12) + '-' + dois((x % 12) + 1), nome: MESES[x % 12].slice(0, 3) }; });
}
export function periodo(meses) {
  const [a, b] = [meses[0], ultimo(meses)], ano = (x) => ' de ' + x.m.slice(0, 4);
  return a.nome + (ano(a) === ano(b) ? '' : ano(a)) + ' a ' + b.nome + ano(b);
}
export const cortesComData = (bobines) => bobines.flatMap((b) => b.cortes.filter((c) => c.data).map((c) => ({ ...c, fo: b.fo, m: c.ini - c.fim })));
export const metrosPorTipo = (bobines) => TIPOS.map((fo) => ({ fo, m: soma(bobines.filter((b) => b.fo === fo), usado) }));
export const metros = (cortes) => soma(cortes, (c) => c.m);
export function material(cortes) {
  const q = (k, quais = cortes) => soma(quais, (c) => c[k]);
  return [['Consolas', q('consolas')], ['Parafusos', q('parafusos')], ['Etiquetas', q('etiquetas')], ['Mordentes', q('acess', cortes.filter((c) => c.fo === 12))], ['Pinças', q('acess', cortes.filter((c) => c.fo !== 12))], ['Fitas isolantes', q('fitas')]];
}
