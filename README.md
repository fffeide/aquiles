# Aquiles · aquiles.tabora.ar

Sitio del restaurante Aquiles (Av. Bartolomé Mitre 298, Villa Martelli): carta, comanda, pedido por WhatsApp, modo mesa por QR y asistente de texto con IA.

## Qué hay en este repositorio

| Ruta | Qué es |
|---|---|
| `index.html` | El sitio completo: HTML, CSS y JS inline, más los datos de la carta (`var MENU`). |
| `404.html` | Página de error con la identidad de Aquiles. |
| `worker/worker.js` | Lógica del Cloudflare Worker `aquiles` (rutas, `/api/assistant`, cookie de cuota, headers, 404). |
| `scripts/build-worker.mjs` | Valida la carta y el JavaScript, embebe `index.html`, `404.html` y `fotos/*.webp` y genera `dist/worker.js`. Se cancela si algo está roto. |
| `dist/worker.js` | Script listo para publicar en el Worker (generado, no editar a mano). |
| `tests/` | Harness local del Worker (con Gemini simulado) y suite de QA con Playwright. |
| `fotos/` | Fotos del local. Las `*.webp` (nombres en minúscula, sin espacios) se publican en `/fotos/`. Ver `docs/photos.md`. |
| `robots.txt`, `sitemap.xml` | Copias de referencia. **Lo que se sirve en producción sale del Worker**, no de estos archivos. |
| `docs/` | Documentación técnica. Empezar por `docs/architecture.md`. Venta: `docs/venta-y-transferencia.md`. Caídas: `docs/estabilidad.md`. |

## Flujo de cambio

1. Editar `index.html`, `404.html` o `worker/worker.js`.
2. `node scripts/build-worker.mjs` → actualiza `dist/worker.js`.
3. Probar local: ver `docs/testing.md`.
4. Commit + push. **Esperar el check verde de GitHub Actions** ("Verificar sitio").
5. Publicar `dist/worker.js` en el Worker `aquiles` (ver `docs/deployment.md`). **GitHub no despliega solo.**
6. Verificar en producción.

## Estado

Ver `docs/backlog.md` (qué está verificado, qué falta) y `CHANGELOG.md`.
