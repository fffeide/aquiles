// Arma dist/worker.js: embebe index.html y 404.html dentro de la lógica de worker/worker.js.
// Uso: node scripts/build-worker.mjs [salida]
// El resultado es el script que se publica en el Worker "aquiles" de Cloudflare.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = resolve(process.argv[2] || resolve(root, 'dist/worker.js'));
const html = readFileSync(resolve(root, 'index.html'), 'utf8');
const notFound = readFileSync(resolve(root, '404.html'), 'utf8');
const logic = readFileSync(resolve(root, 'worker/worker.js'), 'utf8');

const result = 'const html = ' + JSON.stringify(html) + ';\n'
  + 'const notFoundHtml = ' + JSON.stringify(notFound) + ';\n'
  + '\n' + logic;

mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, result);
console.log('worker escrito en', out, '(' + result.length + ' bytes)');
