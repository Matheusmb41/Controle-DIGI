// Usa o aplicativo como uma pessoa, num Chrome do tamanho de um celular: dá produção, junta mapas, lança km e gasóleo.
// Cada caso falha também se aparecer um erro na página ou se ela falar com outro site. A foto do que falhou fica na pasta temporária, em controle-fotos.
//   npm run telas
import { after, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { abrir, termina } from './ver.js';

const igual = assert.equal, tal = assert.deepEqual;
const caso = (nome, op, faz) => test(nome, async () => {
  const a = await abrir(op);
  try { await faz(a); tal(a.erros, []); } catch (e) { e.message += '\nFoto: ' + (await a.foto(nome)); throw e; } finally { await a.fecha(); }
});
after(termina);

// Um mapa inventado, no meio do mar: 167 m de traçado com uma junta no início
const KML = (cabo) => `<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>1000999</name><Placemark><name>${cabo}</name><LineString><coordinates>0,0,0 0.001,0,0 0.0015,0,0</coordinates></LineString></Placemark><Placemark><name>Junta 1</name><Point><coordinates>0,0,0</coordinates></Point></Placemark></Document></kml>`;
const arquivo = (name, texto) => ({ name, mimeType: 'application/octet-stream', buffer: Buffer.from(texto) });

describe('Aspeto', { concurrency: 4 }, () => {
  // Passa por todas as telas: nada sai para o lado e nada dá erro
  const passeio = async ({ p, toca, diz, fora }) => {
    const ve = async (tela, frase) => { await diz(frase); tal(await fora(), [], 'sai da tela: ' + tela); };
    const entra = async (ligacao, frase) => { await p.evaluate((x) => { location.hash = x; }, ligacao); await ve(ligacao, frase); };
    await ve('início', 'Dar produção');
    await toca(/cabos sem ticket/); await ve('sem ticket', 'EX-RIO-0118');
    await toca(/^EX-RIO-0118/); await ve('produção', 'Número do ticket');
    await toca('Corrigir'); await ve('corrigir corte', 'Metragem inicial');
    await entra('#bobines', 'Em uso 4');
    await toca(/^EX-12-07/); await ve('bobine', '1287 m usados');
    await toca(/^EX-RIO-0203/); await ve('produção com mapa', 'traçado');
    await toca('Abrir o mapa'); await ve('mapa', 'Retirar');
    await entra('#estatisticas', 'Metros por tipo');
    await toca('Carrinha'); await ve('estatísticas da carrinha', 'Km por mês');
    for (const [ligacao, frase] of [['#carrinha', '59 473 km'], ['#km', 'Km iniciais'], ['#abastecimento', 'Litros'], ['#cadastrar', 'Tipo de cabo'], ['#devolver', 'Devolver bobine']]) await entra(ligacao, frase);
  };
  caso('celular', {}, passeio);
  caso('celular pequeno', { largura: 320, altura: 568 }, passeio);
  caso('tema escuro', { tema: 'dark' }, passeio);
  caso('computador', { largura: 1280, altura: 800 }, passeio);
  caso('a lua troca o tema', {}, async ({ p, toca }) => {
    const tema = () => p.evaluate(() => document.documentElement.dataset.tema);
    igual(await tema(), 'claro');
    await toca('Tema escuro');
    await p.waitForFunction(() => document.documentElement.dataset.tema === 'escuro');
  });
});

describe('Produção', { concurrency: 4 }, () => {
  const produz = async ({ toca, escreve, campo, diz, texto }) => {
    await toca(/^Dar produção com a bobine EX-12-07/);
    await diz('Metragem inicial');
    igual(await campo('Metragem inicial').inputValue(), '713');
    await escreve('ID do cabo', 'ex-sol-0999');
    await escreve('Metragem final', '500');
    await diz('213 m usados', '500 m sobram');
    await toca('Não');
    await toca('Mais Fitas isolantes');
    await toca('Lançar');
    await diz('Produção lançada', '213 m', 'EX-SOL-0999', 'Sobram 500 m');
    await toca('Início');
    await diz('3 cabos sem ticket', 'EX-SOL-0999');
    assert.match(await texto('.fila'), /500 m 12 FO EX-12-07/);
  };
  caso('um corte tira os metros da bobine certa', {}, produz);
  caso('o mesmo com as animações ligadas', { animado: true }, produz);
  caso('o formulário cobra o que falta e não lança nada', {}, async ({ toca, escreve, diz, texto }) => {
    await toca(/^Dar produção com a bobine EX-12-07/);
    await toca('Lançar');
    await diz('Falta o ID do cabo', 'Falta a metragem final', 'Escolha Sim ou Não');
    await escreve('Metragem final', '713');
    await diz('Final: menor que a inicial');
    await escreve('Metragem inicial', '714');
    await diz('Inicial: no máximo 713');
    await toca('Voltar');
    await diz('2 cabos sem ticket');
    assert.match(await texto('.fila'), /713 m 12 FO EX-12-07/);
  });
  caso('chegar a zero avisa e finaliza a bobine', {}, async ({ p, toca, escreve, diz }) => {
    await toca(/^Dar produção com a bobine EX-12-07/);
    await escreve('ID do cabo', 'EX-SOL-0999');
    await escreve('Metragem final', '0');
    await diz('Finaliza a bobine');
    await toca('Não');
    await toca('Lançar');
    await diz('Bobine finalizada');
    await toca('Início');
    await p.locator('nav').getByRole('button', { name: 'Bobines' }).click();
    await diz('Em uso 3', 'Finalizadas 6');
  });
  caso('apagar um corte devolve os metros, e Anular repõe tudo', { ligacao: '#bobines' }, async ({ toca, diz }) => {
    await toca(/^EX-12-07/);
    await toca(/^EX-RIO-0203/);
    await toca('Apagar');
    await diz('Corte apagado', '1003 m de 2000 m', '997 m usados');
    await toca('Anular');
    await diz('713 m de 2000 m', '1287 m usados', 'EX-RIO-0203');
  });
  caso('corrigir um corte refaz as contas', { ligacao: '#bobines' }, async ({ toca, escreve, diz }) => {
    await toca(/^EX-12-07/);
    await toca(/^EX-RIO-0203/);
    await toca('Corrigir');
    await escreve('Metragem final', '700');
    await toca('Guardar');
    await diz('Correção guardada', '303 m', 'Sobram 700 m');
  });
  caso('o ticket tira o cabo do laranja', {}, async ({ toca, escreve, diz, texto }) => {
    await toca(/cabos sem ticket/);
    await toca(/^EX-RIO-0118/);
    await toca('Guardar');
    await diz('Falta o número');
    await escreve('Número do ticket', '1 000 999');
    await toca('Guardar');
    await diz('Ticket 1000999 guardado');
    igual((await texto('.lista')).includes('EX-RIO-0118'), false);
  });
});

describe('Bobines', { concurrency: 4 }, () => {
  caso('não deixa cadastrar o mesmo lote duas vezes', { ligacao: '#cadastrar' }, async ({ botao, toca, escreve, diz }) => {
    await escreve('Lote', 'ex 12 07');
    await diz('Já cadastrada', 'EX-12-07, 12 FO, sobram 713 m');
    igual(await botao('Só cadastrar').count(), 0);
    await escreve('Lote', 'EX-12-99');
    await escreve('Metragem', '1500');
    await toca('12 FO');
    await toca('Só cadastrar');
    await diz('Bobine EX-12-99 cadastrada', 'Em uso 5', '1500 m');
  });
  caso('devolver e voltar a usar com menos cabo', {}, async ({ toca, escreve, campo, diz }) => {
    await toca('Devolver bobine');
    await toca(/^Devolver a bobine EX-24-05/);
    igual(await campo('Metros').inputValue(), '780');
    await escreve('Metros', '750');
    await diz('30 m a menos que o saldo');
    await toca('Devolver');
    await diz('Bobine devolvida', 'Devolvida em 28/12', '750 m de 2000 m');
    await toca('Voltar a usar');
    await escreve('Metros', '740');
    await diz('10 m a menos que na devolução');
    await toca('Voltar a usar');
    await diz('Bobine de volta', '740 m de 2000 m');
    await toca('Dar produção');
    await diz('Metragem inicial');
    igual(await campo('Metragem inicial').inputValue(), '740');
  });
  caso('a procura encontra pelo lote e pelo cabo', { ligacao: '#bobines' }, async ({ escreve, diz, texto }) => {
    await escreve('Procurar lote ou ID do cabo', 'rio-0203');
    await diz('EX-RIO-0203, 290 m');
    igual((await texto('.lista')).includes('EX-96-02'), false);
    await escreve('Procurar lote ou ID do cabo', 'nada disto');
    await diz('Nenhuma bobine');
  });
});

describe('Mapa', { concurrency: 4 }, () => {
  const abreCorte = async ({ toca, diz }) => { await toca(/cabos sem ticket/); await toca(/^EX-RIO-0118/); await diz('Juntar mapa'); };
  caso('junta o arquivo do Google Earth, mede e devolve-o igual', {}, async (a) => {
    const { campo, diz, toca, baixa } = a, kml = KML('EX-RIO-0118');
    await abreCorte(a);
    await campo('Juntar mapa').setInputFiles(arquivo('1000999.kml', kml));
    await diz('Mapa guardado', '167 m traçado', '40 m folga', '2 m a menos');
    igual(await campo('Número do ticket').inputValue(), '1000999', 'o número vem no nome do arquivo');
    await toca('Abrir o mapa');
    await diz('1000999.kml');
    const x = await baixa('Baixar o arquivo');
    tal([x.nome, x.corpo.toString()], ['1000999.kml', kml]);
    await toca('Retirar');
    await diz('Mapa retirado', 'Juntar mapa');
    await toca('Anular');
    await diz('167 m traçado');
  });
  caso('avisa quando o mapa é de outro cabo', {}, async (a) => {
    await abreCorte(a);
    await a.campo('Juntar mapa').setInputFiles(arquivo('1000999.kml', KML('EX-LUA-0777')));
    await a.diz('Cabo do mapa: EX-LUA-0777');
  });
  caso('recusa um arquivo que não é um mapa', {}, async (a) => {
    await abreCorte(a);
    await a.campo('Juntar mapa').setInputFiles(arquivo('fatura.pdf', '%PDF-1.4 nada'));
    await a.diz('Arquivo sem traçado');
  });
});

describe('Carrinha', { concurrency: 4 }, () => {
  caso('lança os km do dia e soma-os ao mês', { ligacao: '#km' }, async ({ toca, escreve, campo, diz }) => {
    igual(await campo('Km iniciais').inputValue(), '59473');
    await escreve('Km finais', '59400');
    await diz('Finais: no mínimo 59 473');
    await escreve('Km finais', '59560');
    await diz('87 km');
    await toca('Lançar');
    await diz('Falta o trajeto');
    await toca('Zona sul');
    await toca('Lançar');
    await diz('87 km lançados', '59 560 km em 28/12', '1740 km');
  });
  caso('lança o gasóleo com preço por litro e consumo', { ligacao: '#abastecimento' }, async ({ toca, escreve, diz }) => {
    await escreve('Km', '59560');
    await escreve('Litros', '30,10');
    await escreve('Valor', '48,16');
    await diz('1,60 € por litro', '340 km desde o último', '11,3 km/L consumo');
    await toca('Lançar');
    await diz('Gasóleo lançado', '286,08 € gastos');
  });
  caso('dois toques seguidos em Lançar contam uma vez só', { ligacao: '#abastecimento', animado: true }, async ({ botao, escreve, diz, texto }) => {
    await escreve('Km', '59560');
    await escreve('Litros', '30,10');
    await escreve('Valor', '48,16');
    await botao('Lançar').evaluate((b) => { b.click(); b.click(); }); // o segundo chega antes de a tela mudar
    await diz('Gasóleo lançado', '286,08 € gastos');
    igual((await texto()).match(/30,10 L/g).length, 1);
  });
  caso('apagar um dia deixa os outros como estavam', { ligacao: '#carrinha' }, async ({ toca, diz, texto }) => {
    assert.match(await texto(), /1653 km .*25 sex Zona norte 59 394 a 59 473 79 km/);
    await toca(/^24 qui Zona sul/);
    await toca('Apagar');
    await diz('Dia apagado', '1537 km', /25 sex Zona norte 59 394 a 59 473 Antes, 116 km sem lançamento 79 km/);
    await toca('Anular');
    await diz(/24 qui Zona sul 59 278 a 59 394 116 km/);
  });
});

describe('O resto', { concurrency: 4 }, () => {
  caso('a cópia em Excel baixa com o nome e a data certos', { ligacao: '#estatisticas' }, async ({ baixa, diz }) => {
    const x = await baixa('Guardar em Excel');
    igual(x.nome, 'Vitrine, dados inventados 2026-12-28.xlsx');
    igual(x.corpo.subarray(0, 2).toString(), 'PK');
    assert.ok(x.corpo.includes('Vitrine com dados inventados'));
    await diz('Cópia guardada');
  });
  caso('à meia-noite o dia muda com o aplicativo aberto', { data: '2026-12-28T23:58:30' }, async ({ p, diz }) => {
    await diz('segunda, 28 de dezembro');
    await p.clock.fastForward('03:00');
    await diz('terça, 29 de dezembro');
  });
  caso('nada fica no aparelho, e recarregar volta ao princípio', {}, async ({ p, toca, escreve, diz, texto }) => {
    await toca(/^Dar produção com a bobine EX-12-07/);
    await escreve('ID do cabo', 'EX-SOL-0999');
    await escreve('Metragem final', '500');
    await toca('Não');
    await toca('Lançar');
    await diz('Produção lançada');
    tal(await p.evaluate(async () => [localStorage.length, sessionStorage.length, document.cookie, (await indexedDB.databases()).length, (await caches.keys()).length, (await navigator.serviceWorker.getRegistrations()).length]), [0, 0, '', 0, 0, 0]);
    await p.reload();
    await diz('2 cabos sem ticket');
    assert.match(await texto('.fila'), /713 m 12 FO EX-12-07/);
  });
  // Quem abriu a versão de teste ainda pode ter coisas dela no aparelho
  const comRestos = async (p, endereco) => { await p.goto(endereco + 'icone.svg'); await p.evaluate(() => { for (const [k, v] of [['digi.sessao', 'x'], ['digi.rascunhos', '{}'], ['digi.fila', '[{"k":1}]']]) localStorage.setItem(k, v); }); };
  caso('limpa os restos da versão de teste, menos o que ficou por enviar', { antes: comRestos }, async ({ p }) => {
    tal(await p.evaluate(() => Object.keys(localStorage)), ['digi.fila']);
  });
  caso('diz sempre que os dados são inventados', {}, async ({ p, diz }) => {
    for (const x of ['#bobines', '#carrinha', '#estatisticas', '#km', '#cadastrar']) { await p.evaluate((y) => { location.hash = y; }, x); await diz('Vitrine com dados inventados'); }
  });
});
