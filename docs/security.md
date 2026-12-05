# Seguridad

Auditoría 2026-12-05 sobre el código (repo + Worker publicado), siguiendo la guía `workers-best-practices` de Cloudflare. No incluye la configuración del panel (DNS, SSL, WAF), que no es visible desde acá.

## Hallazgos y estado

| # | Severidad | Hallazgo | Estado |
|---|---|---|---|
| S1 | **Alta (costo)** | La cuota de 4 consultas dependía solo de la cookie: sin cookie, consultas ilimitadas a Gemini con nuestra clave. | **Mitigado en código**: límite por IP (40/día, IP hasheada) y global (400/día) en KV `AI_LIMITS`. **Requiere agregar el binding en el panel** (ver `deployment.md`). Sin binding, sigue el riesgo. |
| S2 | Media | La clave HMAC de la cookie era `GEMINI_API_KEY`. | **Resuelto**: usa `SESSION_SECRET` si existe, con fallback a `GEMINI_API_KEY`. Crear `SESSION_SECRET` es opcional. |
| S3 | Media | Sin Content-Security-Policy. | **Resuelto**: CSP en todas las respuestas HTML (abajo). Probada en local sin violaciones. |
| S4 | Baja | Los errores de Gemini llegaban al cliente con el mensaje original. | **Resuelto**: el cliente ve un mensaje genérico con el código; el detalle va a los logs (`aquiles_gemini_error`). |
| S5 | Baja | Sin límite de tamaño del cuerpo. | **Resuelto**: > 2 KB → 413. |
| S6 | Baja | Fotos de destacados desde 10+ dominios de terceros, varias de otros restaurantes. | **Resuelto**: todas desde `images.unsplash.com` (licencia libre). La CSP solo permite ese dominio para fotos. |
| S7 | Info | `HEAD /` → 404. | **Resuelto**: 200 sin cuerpo. |
| S8 | Media | Excepciones no capturadas devolvían el error genérico de Cloudflare. | **Resuelto**: try/catch global → 500 JSON + log `aquiles_unhandled`. |
| S9 | Info | Observabilidad: la guía recomienda Workers Logs **y** Traces activados. | **Pendiente de revisar en el panel** (Settings → Observability). Los logs ya son JSON estructurado. |
| S10 | Info | Cookies: la única es `aq_ai_session` (HttpOnly, cuenta consultas a la IA, sin datos personales ni seguimiento). Es técnica, pero el aviso de entrada deja aceptarla o rechazarla: si se rechaza, el Worker no la guarda y el límite queda por IP (KV) y por pestaña. Cloudflare Web Analytics no usa cookies. | **Hecho**. |

## Lo que está bien

- Secreto solo en el entorno del Worker. Revisado: ninguna clave en el repo ni en el HTML.
- Cookie `HttpOnly; Secure; SameSite=Lax; Path=/api/assistant`, firmada con HMAC y comparación en tiempo constante.
- La respuesta de la IA se pinta con `textContent`; los IDs se validan contra la carta en el servidor y `act` contra una lista cerrada.
- Datos del usuario (nombre, dirección, aclaraciones) solo van al link de WhatsApp con `encodeURIComponent`. No se envían a ningún servidor propio. El modo mesa no manda nada.
- `?mesa=` solo acepta los códigos de 4 dígitos de `CONFIG.mesas`; el número de mesa a mano no activa el modo mesa.
- `x-frame-options: DENY` + `frame-ancestors 'none'`, HSTS, `nosniff`, `referrer-policy`, `permissions-policy`.
- `innerHTML` solo con datos internos (`MENU`, constantes) y textos escapados.

## CSP aplicada

```
default-src 'self'; script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com;
style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com;
img-src 'self' data: https://images.unsplash.com https://api.qrserver.com https://raw.githubusercontent.com;
connect-src 'self' https://cloudflareinsights.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none';
upgrade-insecure-requests
```

`'unsafe-inline'` sigue siendo necesario por los scripts inline y los `onload`/`onerror` de las `<img>`. Para sacarlo: mover esos handlers a JS y usar hashes. `cloudflareinsights.com` es Web Analytics de Cloudflare, que inyecta el panel. `api.qrserver.com` es para la hoja de QR de mesas; `raw.githubusercontent.com` para las fotos del salón cuando existan. **Si se agrega una foto de otro dominio, hay que sumarlo a `img-src` en `worker/worker.js`**, si no, no carga.

## Pruebas hechas (harness local, `tests/qa.cjs`)

JSON malformado → 400. GET → 405. Origin ajeno → 403. Cuerpo > 2 KB → 413. Sin coincidencias → no llama a Gemini. IDs inventados → filtrados. 5ª consulta con cookie → 429. 41ª consulta sin cookie desde la misma IP → 429; otra IP sigue pudiendo. CSP presente y sin violaciones en consola.
