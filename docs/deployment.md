# Despliegue

## Cómo está hoy

- Worker `aquiles` (id `f03c35cebbfa4741920ea74dd9f1cef8`) en la cuenta de Cloudflare conectada, sirviendo `aquiles.tabora.ar`.
- Un solo módulo `worker.js` con el HTML embebido. Secreto `GEMINI_API_KEY`.
- **No hay despliegue automático desde GitHub.** Hacer push no publica nada.
- Último deployment conocido antes de este trabajo: `7a5d37619d2240fdb7b0a39b2b1dcfe8` (contenía el error de sintaxis que dejaba la carta en blanco).

## Bindings que necesita esta versión

| Binding | Tipo | ¿Obligatorio? |
|---|---|---|
| `GEMINI_API_KEY` | Secret | Sí (ya existe) |
| `AI_LIMITS` → namespace KV `aquiles-ai-sessions` | KV namespace | Recomendado. Sin él la IA funciona pero sin límite por IP/día (riesgo de costo) |
| `SESSION_SECRET` | Secret | Opcional (cualquier texto largo aleatorio). Si se crea, las cookies de cuota actuales se invalidan, sin problema |

Agregar KV en el panel: Workers & Pages → aquiles → Settings → Bindings → Add → KV namespace → nombre de variable `AI_LIMITS`, namespace `aquiles-ai-sessions` → Deploy.

## Publicar

1. `node scripts/build-worker.mjs` → `dist/worker.js`.
2. `node --check dist/worker.js` y QA local (`testing.md`).
3. Publicar **solo el código**, sin tocar bindings ni secretos. Opciones:
   - **Panel**: Workers & Pages → aquiles → Edit code → reemplazar todo el contenido de `worker.js` por `dist/worker.js` → Deploy. Conserva secretos, rutas y dominio.
   - **Wrangler** (si se configura): `npx wrangler deploy dist/worker.js --name aquiles --compatibility-date <la actual del Worker>`. Revisar antes que no pida rutas/dominios nuevos; los secretos se conservan.
   - **API**: `PUT /accounts/{id}/workers/scripts/aquiles` con metadata `main_module: "worker.js"` y **los bindings actuales** (incluido `{"type":"secret_text","name":"GEMINI_API_KEY"}` sin valor → usar `keep_bindings: ["secret_text"]`). Si se manda metadata sin bindings, se pierden.
4. Verificar en producción:
   - `curl -sI https://aquiles.tabora.ar/` → 200
   - `curl -sI https://aquiles.tabora.ar/nope` → 404
   - Abrir el sitio en el celular: aparece la carta, agregar algo, abrir comanda.
   - `curl -sI https://aquiles.tabora.ar/ | grep -i content-security` → aparece la CSP.
   - Una consulta real al asistente (ver `ai-assistant.md`): primero tiene que aparecer el aviso de cookie.

## Rollback

Cloudflare guarda versiones: Workers & Pages → aquiles → Deployments → elegir la anterior → Rollback. Desde el repo: `git checkout <commit> -- index.html 404.html worker/` y volver a construir.

## Sincronía repo ↔ producción

Para comprobar qué está publicado: bajar el código del Worker y comparar con `dist/worker.js` del commit esperado (deben ser idénticos byte a byte). Al 2026-12-05, producción = `dist/worker.js` del commit `ecd6efb` (anterior a los fixes). La versión lista para publicar es la de la rama `claude/blissful-euler-9w4ulc`.
