// Publica dist/worker.js en el Worker de Cloudflare usando la API.
// - Sube SOLO el código: conserva los bindings ya configurados en el panel (secretos, variables, KV)
//   con keep_bindings, y no toca dominios ni rutas.
// - Reutiliza la compatibility_date y los flags que el Worker ya tiene.
// Variables de entorno: CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID, WORKER_NAME (por defecto "aquiles").
// Uso: node scripts/deploy.mjs
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const token = process.env.CLOUDFLARE_API_TOKEN;
const account = process.env.CLOUDFLARE_ACCOUNT_ID;
const name = process.env.WORKER_NAME || 'aquiles';
if (!token || !account) {
  console.error('Faltan CLOUDFLARE_API_TOKEN y/o CLOUDFLARE_ACCOUNT_ID.');
  process.exit(1);
}
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const code = readFileSync(resolve(root, 'dist/worker.js'), 'utf8');
const base = 'https://api.cloudflare.com/client/v4/accounts/' + account + '/workers/scripts/' + encodeURIComponent(name);
const auth = { Authorization: 'Bearer ' + token };

// Configuración actual del Worker (fecha de compatibilidad y flags) para no cambiar el runtime sin querer.
let compatibility_date = '2026-12-01', compatibility_flags = [];
const current = await fetch(base + '/settings', { headers: auth }).then(r => r.json()).catch(() => null);
if (current && current.success && current.result) {
  if (current.result.compatibility_date) compatibility_date = current.result.compatibility_date;
  if (Array.isArray(current.result.compatibility_flags)) compatibility_flags = current.result.compatibility_flags;
  const kept = (current.result.bindings || []).map(b => b.name + ' (' + b.type + ')');
  console.log('Bindings que se conservan:', kept.join(', ') || '(ninguno)');
} else {
  console.log('No se pudo leer la configuración actual; se usa compatibility_date', compatibility_date);
}

const metadata = {
  main_module: 'worker.js',
  compatibility_date,
  compatibility_flags,
  keep_bindings: ['secret_text', 'plain_text', 'json', 'kv_namespace', 'secret_key']
};
const form = new FormData();
form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
form.append('worker.js', new Blob([code], { type: 'application/javascript+module' }), 'worker.js');

const res = await fetch(base, { method: 'PUT', headers: auth, body: form });
const body = await res.json().catch(() => ({}));
if (!res.ok || !body.success) {
  console.error('Deploy FALLÓ (' + res.status + '):', JSON.stringify(body.errors || body).slice(0, 800));
  process.exit(1);
}
console.log('Deploy OK:', name, '· compatibility_date', compatibility_date, '· id', body.result && body.result.id);
