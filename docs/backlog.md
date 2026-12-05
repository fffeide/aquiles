# Backlog · Aquiles

Estados: **Verificado** (probado de punta a punta) · **Terminado** (hecho y probado local, falta producción) · **En progreso** · **Bloqueado** · **Pendiente**.

Actualizado 2026-12-05.

## Terminado (local) — falta publicar y verificar en producción

- [x] Carta en blanco en producción: error de sintaxis en `pulse()` que impedía correr todo el JS.
- [x] Dock, validación de envío y modo mesa rotos por `$().forEach`.
- [x] Búsqueda sin acentos rota (`norm` borraba f/u/dígitos).
- [x] Intenciones locales del asistente nunca matcheaban (se iban a Gemini).
- [x] Selector de extras (salsas, adicionales) restaurado en la comanda; también para variantes.
- [x] Modo mesa: "Mesa 07" sin "Sin nombre".
- [x] Galería: se oculta si no hay ninguna foto.
- [x] Código del Worker versionado + build reproducible + harness y QA.
- [x] Documentación técnica (`docs/`).
- [x] Aviso de cookie técnica antes de usar la IA (frontend + validación en el servidor).
- [x] Límite por IP y diario para la IA (KV `AI_LIMITS`, opcional).
- [x] CSP, `HEAD /` 200, error genérico de Gemini, límite de 2 KB, `SESSION_SECRET`, try/catch global.
- [x] Fotos de destacados específicas por plato, todas de Unsplash con licencia libre.
- [x] Galería "El espacio" oculta hasta tener fotos reales.
- [x] Scroll horizontal a 320 px (Visitanos).

## Bloqueado (necesita acción tuya)

- [ ] **Publicar** `dist/worker.js` en Cloudflare (este entorno no tiene acceso de escritura ni salida a la API). Ver `deployment.md`.
- [ ] **Prueba real de Gemini** (1–3 consultas) después de publicar. Ver `ai-assistant.md`.
- [ ] **Binding KV `AI_LIMITS`** → `aquiles-ai-sessions` en el panel (ver `deployment.md`).
- [ ] **Observabilidad**: activar Workers Logs y Traces en Settings → Observability.
- [ ] **Monitor de uptime** sobre `/api/health` (ver `estabilidad.md`).
- [ ] **Derechos de las 3 fotos del local** (origen sin confirmar, personas reconocibles) y, si se puede, fotos propias en mejor resolución.
- [ ] Definir modelo de venta, precios y dominio final **antes de imprimir los QR** (ver `venta-y-transferencia.md`).

## Pendiente

- [ ] Verificación en Safari iOS y Chrome Android reales.
- [ ] PageSpeed actual en producción (los valores 88/96/96/100 son históricos).
- [ ] Nombres de productos clicables dentro del texto de la IA.
- [ ] Botón de producto del asistente: abrir el grupo de la carta si está cerrado antes de hacer scroll.
- [ ] `sitemap.xml`/`robots.txt` duplicados en Worker y repo; servirlos desde un solo lugar.
- [ ] Open Graph sin `og:image` ni `og:url` (al compartir el link no sale foto).
- [ ] Sacar `'unsafe-inline'` de la CSP (mover `onload`/`onerror` a JS + hashes).
- [ ] Bloque `<noscript><style>` con "Aquiles refinements" (animación de destacados, ajustes del asistente en mobile) que nunca se aplicó: decidir si se activa (cambia el diseño actual) o se borra.
- [ ] Panel simple para editar precios sin tocar código (hoy requiere un desarrollador).
- [ ] Decidir sobre código muerto (`stagedPicker`, `pizzaBuilder`, `answerAssistant`).
- [ ] Verificar disponibilidad del modelo `gemini-3.5-flash-lite` en la documentación de Google.

## Verificado

- (nada todavía en producción después de los fixes)
