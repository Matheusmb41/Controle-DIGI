// Cópia dos dados em Excel, sem bibliotecas: um .xlsx é um zip com o XML que o Excel espera.
import { xml, zip } from './arquivos.js';
import { acessorio, comConsumo, comIniciais, naBobine, semTicket, usado } from './contas.js';

// folhas: [{ nome, colunas: [[título, largura, formato]], linhas: [[valores]], laranja: [as linhas a pintar] }]. formato: 'data' para 'aaaa-mm-dd', 'dec' para duas casas, 'numero' para um número que se guarda como texto

const letra = (i) => String.fromCharCode(65 + i); // até 26 colunas
const serie = (d) => (Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8)) - Date.UTC(1899, 11, 30)) / 864e5;

// Estilos das células: 0 normal, 1 data, 2 título, 3 duas casas; mais 4, o mesmo em laranja
function folha({ colunas, linhas, laranja = [] }) {
  const celula = (v, c, l) => {
    const r = letra(c) + l, formato = colunas[c][2], cor = l > 1 && laranja[l - 2] ? 4 : 0, estilo = (s) => ` s="${s + cor}"`;
    if (v == null || v === '') return cor ? `<c r="${r}"${estilo(0)}/>` : '';
    if (l === 1) return `<c r="${r}" s="2" t="inlineStr"><is><t>${xml(v)}</t></is></c>`;
    if (formato === 'data') return `<c r="${r}"${estilo(1)}><v>${serie(v)}</v></c>`;
    return typeof v === 'number' ? `<c r="${r}"${estilo(formato === 'dec' ? 3 : 0)}><v>${v}</v></c>` : `<c r="${r}"${estilo(0)} t="inlineStr"><is><t xml:space="preserve">${xml(v)}</t></is></c>`;
  };
  // Sem isto o Excel marcava cada ticket com um canto verde, a avisar que é um número guardado como texto
  const avisos = colunas.map((c, i) => (c[2] === 'numero' && linhas.length ? `<ignoredError sqref="${letra(i)}2:${letra(i)}${linhas.length + 1}" numberStoredAsText="1"/>` : '')).join('');
  const tudo = [colunas.map((c) => c[0]), ...linhas].map((vals, i) => `<row r="${i + 1}">${vals.map((v, c) => celula(v, c, i + 1)).join('')}</row>`).join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${colunas.map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${c[1]}" customWidth="1"/>`).join('')}</cols><sheetData>${tudo}</sheetData>${avisos && `<ignoredErrors>${avisos}</ignoredErrors>`}</worksheet>`;
}

export function xlsx(folhas) {
  const cab = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', tipos = 'application/vnd.openxmlformats-officedocument.spreadsheetml.', rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  return zip([
    ['[Content_Types].xml', `${cab}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${tipos}sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${tipos}styles+xml"/>${folhas.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${tipos}worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `${cab}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `${cab}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${rel}"><sheets>${folhas.map((f, i) => `<sheet name="${xml(f.nome)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `${cab}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${folhas.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${rel}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${folhas.length + 1}" Type="${rel}/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', `${cab}<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFA01F"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="8">${[0, 2].map((cor) => [[0, 0], [14, 0], [0, 1], [2, 0]].map(([formato, fonte]) => `<xf numFmtId="${formato}" fontId="${fonte}" fillId="${cor}" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1"/>`).join('')).join('')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
    ...folhas.map((f, i) => [`xl/worksheets/sheet${i + 1}.xml`, folha(f)]),
  ], tipos + 'sheet');
}

// O aviso e uma folha para cada coisa: bobines, cortes, dias e abastecimentos
export function copia({ bobines, dias, abast }) {
  const estados = { u: 'Em uso', d: 'Devolvida', f: 'Finalizada' }, cabo = (b) => b.fo + ' FO' + (b.adss ? ' ADSS' : ''), sim = (v) => (v == null ? null : v ? 'Sim' : 'Não'), cortes = bobines.flatMap((b) => b.cortes.map((c) => ({ b, c })));
  return xlsx([
    { nome: 'Aviso', colunas: [['Vitrine com dados inventados', 34]], linhas: [] },
    { nome: 'Bobines', colunas: [['Lote', 20], ['Tipo', 14], ['Estado', 12], ['Recebida (m)', 13], ['Usados (m)', 12], ['Na bobine (m)', 14], ['Devolvida em', 14, 'data']], linhas: bobines.map((b) => [b.lote, cabo(b), estados[b.st], b.tot, usado(b), naBobine(b), b.dev && b.dev.data]) },
    { nome: 'Cortes', colunas: [['Lote', 20], ['Tipo', 14], ['ID do cabo', 20], ['Ticket', 14, 'numero'], ['Data', 12, 'data'], ['Início', 9], ['Corte', 9], ['Metros', 9], ['Cabo aéreo', 11], ['Consolas', 10], ['Parafusos', 10], ['Etiquetas', 11], ['Mordentes', 11], ['Pinças', 9], ['Fitas isolantes', 14]], linhas: cortes.map(({ b, c }) => [b.lote, cabo(b), c.id, c.ticket, c.data, c.ini, c.fim, c.ini - c.fim, sim(c.aereo), c.consolas, c.parafusos, c.etiquetas, ...(acessorio(b.fo) === 'Mordentes' ? [c.acess, null] : [null, c.acess]), c.aereo == null ? c.fitas || null : c.fitas]), laranja: cortes.map(({ c }) => semTicket(c)) },
    { nome: 'Km', colunas: [['Data', 12, 'data'], ['Km iniciais', 12], ['Km finais', 12], ['Km do dia', 11], ['Trajeto', 26]], linhas: comIniciais(dias).map((d) => [d.data, d.ini, d.fim, d.km, d.trajeto]) },
    { nome: 'Abastecimentos', colunas: [['Data', 12, 'data'], ['Tipo', 10], ['Km', 10], ['Litros', 10, 'dec'], ['Valor (€)', 11, 'dec'], ['€ por litro', 11, 'dec'], ['Km por litro', 12, 'dec']], linhas: comConsumo(abast).map((x) => [x.data, x.tipo === 'g' ? 'Gasóleo' : 'AdBlue', x.km, x.litros, x.valor, x.preco, x.consumo]) },
  ]);
}
