# Despliegue

## Cómo está hoy

- Worker `aquiles` en Cloudflare, sirviendo el dominio del sitio (configurado en Settings → Domains & Routes).
- Un solo módulo `worker.js` con el HTML embebido. Secreto `GEMINI_API_KEY`.
- **Despliegue automático**: Cloudflare publica cada push a `main` (ver abajo).

## Bindings que necesita esta versión

| Binding | Tipo | ¿Obligatorio? |
|---|---|---|
| `GEMINI_API_KEY` | Secret | Sí (ya existe) |
| `AI_LIMITS` → namespace KV `aquiles-ai-sessions` | KV namespace | Recomendado. Sin él la IA funciona pero sin límite por IP/día (riesgo de costo) |
| `SESSION_SECRET` | Secret | Opcional (cualquier texto largo aleatorio). Si se crea, las cookies de cuota actuales se invalidan, sin problema |
| `CLARITY_ID` | Variable (texto) | Opcional. ID del proyecto de Microsoft Clarity. Si existe, el Worker agrega el script de Clarity, sus dominios a la CSP, un aviso de privacidad en el pie y el evento `pedido_whatsapp`. Si no existe o no es válido (6–20 letras/números), el sitio queda igual. Para apagarlo, borrar la variable. |

Agregar KV en el panel: Workers & Pages → aquiles → Settings → Bindings → Add → KV namespace → nombre de variable `AI_LIMITS`, namespace `aquiles-ai-sessions` → Deploy.


## Despliegue automático (Cloudflare conectado a GitHub)

El Worker se publica con **Workers Builds**: cada push a `main` hace que Cloudflare corra `npx wrangler deploy` con `wrangler.jsonc`.

- Publica `dist/worker.js`. Ese archivo solo se genera con `node scripts/build-worker.mjs`, que valida carta y JavaScript. **Si se edita `index.html` y no se reconstruye, producción no cambia.**
- El KV `AI_LIMITS` se crea solo en el primer deploy (sin IDs en el repo).
- Conserva secretos y variables del panel (`keep_vars`).
- Activa Logs y Traces.

Configuración en Cloudflare (una vez): Workers & Pages → aquiles → Settings → Build → conectar el repositorio, rama `main`, **build command vacío**, **deploy command `npx wrangler deploy`** (el valor por defecto).

Cómo saber si publicó: en GitHub, el commit muestra un check de Cloudflare ("Workers Builds"); en Cloudflare, Deployments muestra el commit. Después: `https://<dominio>/api/health` → `"ok": true`.

GitHub Actions (`.github/workflows/check.yml`) corre en paralelo la verificación (build, dry-run de Wrangler y QA). No publica.

## Publicar a mano (alternativa)

1. `node scripts/build-worker.mjs` → `dist/worker.js`.
2. `node --check dist/worker.js` y QA local (`testing.md`).
3. Publicar **solo el código**, sin tocar bindings ni secretos. Opciones:
   - **Panel**: Workers & Pages → aquiles → Edit code → reemplazar todo el contenido de `worker.js` por `dist/worker.js` → Deploy. Conserva secretos, rutas y dominio.
   - **Wrangler** (si se configura): `npx wrangler deploy dist/worker.js --name aquiles --compatibility-date <la actual del Worker>`. Revisar antes que no pida rutas/dominios nuevos; los secretos se conservan.
   - **API**: `PUT /accounts/{id}/workers/scripts/aquiles` con metadata `main_module: "worker.js"` y **los bindings actuales** (incluido `{"type":"secret_text","name":"GEMINI_API_KEY"}` sin valor → usar `keep_bindings: ["secret_text"]`). Si se manda metadata sin bindings, se pierden.
4. Verificar en producción:
   - `curl -sI https://<dominio>/` → 200
   - `curl -sI https://<dominio>/nope` → 404
   - Abrir el sitio en el celular: aparece la carta, agregar algo, abrir comanda.
   - `curl -sI https://<dominio>/ | grep -i content-security` → aparece la CSP.
   - Una consulta real al asistente (ver `ai-assistant.md`). Al entrar tiene que aparecer el aviso chico de cookies.

## Rollback

Cloudflare guarda versiones: Workers & Pages → aquiles → Deployments → elegir la anterior → Rollback. Desde el repo: `git checkout <commit> -- index.html 404.html worker/` y volver a construir.

## Sincronía repo ↔ producción

Para comprobar qué está publicado: bajar el código del Worker y comparar con `dist/worker.js` del commit esperado (deben ser idénticos byte a byte). 