# Despliegue

## Cómo está hoy

- Worker `aquiles` en Cloudflare, sirviendo el dominio del sitio (configurado en Settings → Domains & Routes).
- Un solo módulo `worker.js` con el HTML embebido. Secreto `GEMINI_API_KEY`.
- **Despliegue automático desde GitHub**: cada push a `main` corre la verificación y, si pasa, publica (ver abajo).

## Bindings que necesita esta versión

| Binding | Tipo | ¿Obligatorio? |
|---|---|---|
| `GEMINI_API_KEY` | Secret | Sí (ya existe) |
| `AI_LIMITS` → namespace KV `aquiles-ai-sessions` | KV namespace | Recomendado. Sin él la IA funciona pero sin límite por IP/día (riesgo de costo) |
| `SESSION_SECRET` | Secret | Opcional (cualquier texto largo aleatorio). Si se crea, las cookies de cuota actuales se invalidan, sin problema |

Agregar KV en el panel: Workers & Pages → aquiles → Settings → Bindings → Add → KV namespace → nombre de variable `AI_LIMITS`, namespace `aquiles-ai-sessions` → Deploy.


## Despliegue automático (GitHub Actions)

Workflow `.github/workflows/check.yml`:

1. **verificar** (en cada push): build con validaciones + QA completo con Gemini simulado.
2. **publicar** (solo en `main` y solo si "verificar" pasó): `node scripts/deploy.mjs` sube `dist/worker.js` por la API de Cloudflare.
   - Conserva todos los bindings del panel (`keep_bindings`: secretos, variables, KV).
   - No toca dominios ni rutas.
   - Reutiliza la `compatibility_date` actual del Worker.
3. **Prueba en vivo**: consulta `SITE_URL/api/health` y la página. Si falla, el workflow queda en rojo; hacer rollback desde Cloudflare → Deployments.

Configuración una sola vez, en GitHub → Settings → Secrets and variables → Actions:

| Tipo | Nombre | Valor |
|---|---|---|
| Secret | `CLOUDFLARE_API_TOKEN` | Token de Cloudflare con permiso **Account → Workers Scripts → Edit** (y Read de Account Settings). Crear en My Profile → API Tokens → plantilla "Edit Cloudflare Workers". |
| Secret | `CLOUDFLARE_ACCOUNT_ID` | ID de la cuenta (se ve en Workers & Pages, columna derecha) |
| Variable | `SITE_URL` | `https://<dominio>` (para la prueba en vivo) |

Sin esos secrets, el workflow verifica pero no publica (deja un aviso).

Al transferir el sitio: el nuevo dueño carga **sus** secrets en **su** repositorio. Los nuestros se borran.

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
   - Una consulta real al asistente (ver `ai-assistant.md`): primero tiene que aparecer el aviso de cookie.

## Rollback

Cloudflare guarda versiones: Workers & Pages → aquiles → Deployments → elegir la anterior → Rollback. Desde el repo: `git checkout <commit> -- index.html 404.html worker/` y volver a construir.

## Sincronía repo ↔ producción

Para comprobar qué está publicado: bajar el código del Worker y comparar con `dist/worker.js` del commit esperado (deben ser idénticos byte a byte). 