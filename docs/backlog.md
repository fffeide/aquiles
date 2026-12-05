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

## Bloqueado (necesita acción tuya)

- [ ] **Publicar** `dist/worker.js` en Cloudflare (este entorno no tiene acceso de escritura ni salida a la API). Ver `deployment.md`.
- [ ] **Prueba real de Gemini** (1–3 consultas) después de publicar. Ver `ai-assistant.md`.
- [ ] **Fotos**: aprobar la propuesta de `photos.md` y conseguir originales en buena resolución con permiso de uso.
- [ ] **Límite por IP para la IA** (S1 en `security.md`): necesita agregar un binding de Rate Limiting (o KV) en el panel. Puedo dejar el código listo con fallback si no está el binding.

## Pendiente

- [ ] Verificación en Safari iOS y Chrome Android reales.
- [ ] PageSpeed actual en producción (los valores 88/96/96/100 son históricos).
- [ ] `HEAD /` debería devolver 200.
- [ ] CSP en modo report-only y después enforce.
- [ ] Secreto separado para la cookie (`SESSION_SECRET`).
- [ ] Mensajes de error genéricos de Gemini una vez verificada la IA.
- [ ] Nombres de productos clicables dentro del texto de la IA.
- [ ] Botón de producto del asistente: abrir el grupo de la carta si está cerrado antes de hacer scroll.
- [ ] 0,9 px de scroll horizontal a 320 px (sección Visitanos).
- [ ] `sitemap.xml`/`robots.txt` duplicados en Worker y repo; servirlos desde un solo lugar.
- [ ] Open Graph sin `og:image` ni `og:url` (al compartir el link no sale foto).
- [ ] Decidir sobre código muerto (`stagedPicker`, `pizzaBuilder`, `answerAssistant`).
- [ ] Verificar disponibilidad del modelo `gemini-3.5-flash-lite` en la documentación de Google.

## Verificado

- (nada todavía en producción después de los fixes)
