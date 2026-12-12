// Arma dist/worker.js: embebe index.html, 404.html y las fotos de fotos/*.webp dentro de la lógica de worker/worker.js.
// Uso: node scripts/build-worker.mjs [salida]
// El resultado es el script que se publica en el Worker "aquiles" de Cloudflare.
// Antes de escribir nada verifica que la carta y el JavaScript de la página estén sanos: si algo está roto,
// el build falla y no se genera un dist/worker.js que tire abajo el sitio.
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = resolve(process.argv[2] || resolve(root, 'dist/worker.js'));
const html = readFileSync(resolve(root, 'index.html'), 'utf8');
const notFound = readFileSync(resolve(root, '404.html'), 'utf8');
const logic = readFileSync(resolve(root, 'worker/worker.js'), 'utf8');

const errors = [];
// 1) La carta tiene que estar en una sola línea y ser JSON válido (el Worker la lee así).
const menuMatch = html.match(/var MENU = (\[[^\r\n]*\]);/);
let menu = [];
if (!menuMatch) errors.push("No se encontró 'var MENU = [...];' en una sola línea de index.html.");
else {
  try { menu = JSON.parse(menuMatch[1]); } catch (e) { errors.push('La carta (MENU) no es JSON válido: ' + e.message); }
  const ids = new Map();
  for (const c of menu) for (const i of c.items || []) {
    if (!i.id) errors.push('Producto sin id en "' + c.cat + '": ' + i.name);
    else if (ids.has(i.id)) errors.push('ID repetido "' + i.id + '" en "' + c.cat + '" y "' + ids.get(i.id) + '".');
    else ids.set(i.id, c.cat);
  }
}
// 2) Cada <script> inline tiene que compilar. Un solo error de sintaxis deja la carta y la IA sin funcionar.
const scripts = [...html.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*type="application\/(?:ld\+)?json")[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]);
scripts.forEach((code, n) => { try { new vm.Script(code, { filename: 'index.html <script #' + (n + 1) + '>' }); } catch (e) { errors.push('Error de sintaxis en <script #' + (n + 1) + '>: ' + e.message); } });

if (errors.length) {
  console.error('BUILD CANCELADO. No se generó el Worker:\n- ' + errors.join('\n- '));
  process.exit(1);
}

// Fotos (y el video de portada) servidos por el Worker en /fotos/<nombre>.webp (mismo dominio, sin depender de GitHub).
const assets = {};
const fotosDir = resolve(root, 'fotos');
const TYPES = { webp: 'image/webp', mp4: 'video/mp4', jpg: 'image/jpeg', png: 'image/png' };
for (const f of readdirSync(fotosDir).filter(f => /^[a-z0-9-]+\.(webp|mp4|jpg|png)$/.test(f)).sort()) {
  assets['/fotos/' + f] = { type: TYPES[f.split('.').pop()], b64: readFileSync(resolve(fotosDir, f)).toString('base64') };
}

const result = 'const html = ' + JSON.stringify(html) + ';\n'
  + 'const notFoundHtml = ' + JSON.stringify(notFound) + ';\n'
  + 'const ASSETS = ' + JSON.stringify(assets) + ';\n'
  + '\n' + logic;

mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, result);
console.log('worker escrito en', out, '(' + result.length + ' bytes; ' + menu.length + ' categorías; ' + scripts.length + ' scripts verificados; ' + Object.keys(assets).length + ' fotos)');
