// Abre o site num Chrome de teste, do tamanho de um celular, e toma nota do que correr mal.
import assert from 'node:assert/strict';
import { mkdirSync, readFile } from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const SITE = fileURLToPath(new URL('../site', import.meta.url)), FOTOS = path.join(os.tmpdir(), 'controle-fotos');
const TIPOS = { html: 'text/html', css: 'text/css', js: 'text/javascript', svg: 'image/svg+xml', woff2: 'font/woff2' };
const servidor = http.createServer((pedido, resposta) => {
  const u = new URL(pedido.url, 'http://x').pathname, arquivo = path.join(SITE, u === '/' ? 'index.html' : u);
  readFile(arquivo, (erro, corpo) => { resposta.writeHead(erro ? 404 : 200, { 'content-type': TIPOS[arquivo.split('.').pop()] || 'text/plain' }); resposta.end(erro ? '' : corpo); });
});
let ligado, navegador;

// ligacao: por onde se entra (#km…). animado: com as animações ligadas. antes(p): o que fazer antes de abrir
export async function abrir({ largura = 390, altura = 780, tema = 'light', data = '2026-12-28T09:00:00', ligacao = '', animado = false, antes } = {}) {
  await (ligado ||= new Promise((ok) => servidor.listen(0, '127.0.0.1', ok)));
  navegador ||= chromium.launch({ channel: 'chrome' });
  const celular = largura < 700, endereco = `http://127.0.0.1:${servidor.address().port}/`;
  const janela = await (await navegador).newContext({ viewport: { width: largura, height: altura }, isMobile: celular, hasTouch: celular, colorScheme: tema, reducedMotion: animado ? 'no-preference' : 'reduce', locale: 'pt-PT', timezoneId: 'Europe/Lisbon' });
  const p = await janela.newPage(), erros = [];
  p.setDefaultTimeout(6000);
  p.on('pageerror', (e) => erros.push(String(e.stack).slice(0, 400)));
  p.on('console', (m) => { if (m.type() === 'error' && !m.location().url.endsWith('/favicon.ico')) erros.push(m.text()); });
  p.on('request', (q) => { if (!q.url().startsWith(endereco) && !/^(data|blob):/.test(q.url())) erros.push('Pedido a outro site: ' + q.url()); });
  await p.clock.install({ time: new Date(data) });
  if (antes) await antes(p, endereco);
  await p.goto(endereco + ligacao);
  await p.locator('main').waitFor();
  const botao = (nome) => p.getByRole('button', { name: nome }), campo = (nome) => p.getByLabel(nome, { exact: true });
  const texto = async (onde = '#app') => (await p.locator(onde).innerText()).replace(/\s+/g, ' ');
  return {
    p, erros, botao, campo, texto,
    toca: (nome) => botao(nome).first().click(),
    escreve: (nome, v) => p.getByLabel(nome).first().fill(v),
    // Espera até a tela dizer isto. O que se vê muda um instante depois do toque
    async diz(...frases) {
      for (const f of frases) {
        const tem = async () => { const t = await texto(); return f instanceof RegExp ? f.test(t) : t.includes(f); };
        for (let i = 0; i < 100 && !(await tem()); i++) await new Promise((ok) => setTimeout(ok, 50));
        assert.ok(await tem(), `Falta na tela: ${f}\nEstá: ${(await texto()).slice(0, 600)}`);
      }
    },
    // O que sai da tela para o lado. A fila de bobines pode, porque desliza
    fora: () => p.evaluate(() => [...document.querySelectorAll('#app *')].filter((x) => { const q = x.getBoundingClientRect(); return q.width && !x.closest('.fila, svg, [aria-hidden=true]') && (q.right > document.documentElement.clientWidth + 1 || q.left < -1); }).map((x) => x.tagName.toLowerCase() + ' ' + x.className).slice(0, 3)),
    async baixa(nome) { const [d] = await Promise.all([p.waitForEvent('download'), botao(nome).click()]), partes = []; for await (const x of await d.createReadStream()) partes.push(x); return { nome: d.suggestedFilename(), corpo: Buffer.concat(partes) }; },
    async foto(nome) { mkdirSync(FOTOS, { recursive: true }); const f = path.join(FOTOS, nome.replace(/[^\p{L}\d]+/gu, '-') + '.png'); await p.screenshot({ path: f }).catch(() => {}); return f; },
    fecha: () => janela.close(),
  };
}
export async function termina() { await (await navegador)?.close(); servidor.close(); }
