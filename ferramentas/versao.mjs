// Escreve em sw.js a versão do site e o resumo de cada ficheiro, para os aparelhos saberem que há uma nova e a guardarem inteira.
// Corre sozinho ao publicar. Uso: node ferramentas/versao.mjs [pasta do site]
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const site = process.argv[2] || fileURLToPath(new URL('../site', import.meta.url));
const todos = readdirSync(site, { recursive: true, withFileTypes: true }).filter((x) => x.isFile()).map((x) => relative(site, join(x.parentPath, x.name)).replaceAll('\\', '/')).filter((f) => f !== 'sw.js' && !/(^|\/)\.|\.(txt|png)$/.test(f)).sort();
const resumo = (dados) => 'sha256-' + createHash('sha256').update(dados).digest('base64');
const ficheiros = Object.fromEntries(todos.map((f) => [f, resumo(readFileSync(join(site, f)))]));

const sw = join(site, 'sw.js'), linhas = readFileSync(sw, 'utf8').split('\n');
const poe = (nome, valor) => { const i = linhas.findIndex((l) => l.startsWith(`const ${nome} = `)); if (i < 0) throw new Error('Falta a linha de ' + nome + ' em sw.js'); linhas[i] = `const ${nome} = ${valor};`; };
poe('VERSAO', "''");
poe('FICHEIROS', '{}');
const versao = createHash('sha256').update(JSON.stringify(ficheiros) + linhas.join('\n')).digest('hex').slice(0, 12);
poe('VERSAO', `'${versao}'`);
poe('FICHEIROS', JSON.stringify(ficheiros));
writeFileSync(sw, linhas.join('\n'));
console.log(versao + ', ' + todos.length + ' ficheiros');
