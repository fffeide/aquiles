# Aquiles

Sitio del restaurante Aquiles (Av. Bartolomé Mitre 298, Villa Martelli): carta, comanda, pedido por WhatsApp, modo mesa por QR y asistente de texto con IA.

## Qué hay en este repositorio

| Ruta | Qué es |
|---|---|
| `index.html` | El sitio completo: HTML, CSS y JS inline, más los datos de la carta (`var MENU`). |
| `404.html` | Página de error con la identidad de Aquiles. |
| `worker/worker.js` | Lógica del Cloudflare Worker `aquiles` (rutas, `/api/assistant`, cookie de cuota, headers, 404). |
| `wrangler.jsonc` | Configuración del Worker que usa Cloudflare para publicar desde GitHub. |
| `scripts/build-worker.mjs` | Valida la carta y el JavaScript, embebe `index.html`, `404.html` y `fotos/*.webp` y genera `dist/worker.js`. Se cancela si algo está roto. |
| `dist/worker.js` | Script listo para publicar en el Worker (generado, no editar a mano). |
| `tests/` | Harness local del Worker (con Gemini simulado) y suite de QA con Playwright. |
| `fotos/` | Fotos del local. Las `*.webp` (nombres en minúscula, sin espacios) se publican en `/fotos/`. Ver `docs/photos.md`. |
| `.claude/` | Hook de Claude Code que avisa en la tele al terminar una tarea. Ver `docs/notificaciones-tv.md`. |
| `docs/` | Documentación técnica. Empezar por `docs/architecture.md`. Estabilidad y monitoreo: `docs/estabilidad.md`. |

## Flujo de cambio

1. Editar `index.html`, `404.html` o `worker/worker.js`.
2. `node scripts/build-worker.mjs` → actualiza `dist/worker.js`.
3. Probar local: ver `docs/testing.md`.
4. Commit + push. **Esperar el check verde de GitHub Actions** ("Verificar sitio").
5. Al llegar a `main`, Cloudflare publica solo (ver `docs/deployment.md`).
6. Verificar en producción.

## Estado

Ver `docs/backlog.md` (qué está verificado, qué falta) y `CHANGELOG.md`.
