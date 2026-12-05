# Backend · Cloudflare Worker `aquiles`

Fuente: `worker/worker.js` (líneas de ese archivo). El script publicado es `dist/worker.js` = `const html = …; const notFoundHtml = …;` + `worker/worker.js`.

## Variables y bindings

| Nombre | Tipo | Uso |
|---|---|---|
| `GEMINI_API_KEY` | Secret | Llamar a Gemini **y** como clave HMAC de la cookie de cuota (ver riesgos) |

No hay otros bindings referenciados. Si en el panel de Cloudflare aparecen otros (KV, etc.), no los usa este código; no borrarlos sin revisar.

## Rutas (`fetch`, l. 116)

| Método + ruta | Respuesta |
|---|---|
| `POST /api/assistant` | JSON. Ver `ai-assistant.md` |
| otro método en `/api/assistant` | 405 `{"error":"Método no permitido."}` |
| `GET /robots.txt` | texto inline (igual al `robots.txt` del repo) |
| `GET /sitemap.xml` | XML inline (**lastmod hardcodeado en el Worker**, no en el repo) |
| `GET /` y `GET /index.html` | `html`, `cache-control: no-cache` |
| cualquier otra cosa | `404.html`, **status 404**, `cache-control: no-store` |

Verificado en harness local: `/nope` → 404 con la página de marca. **Pendiente:** verificar en producción (`curl -I https://aquiles.tabora.ar/nope`).

Nota: `HEAD /` devuelve 404 (solo se acepta GET). Algunos monitores de uptime y crawlers usan HEAD. Ver backlog.

## Headers (l. 17, en todas las respuestas)

`strict-transport-security: max-age=31536000; includeSubDomains`, `x-content-type-options: nosniff`, `referrer-policy: strict-origin-when-cross-origin`, `x-frame-options: DENY`, `permissions-policy: camera=(), microphone=(), geolocation=()`. **No hay Content-Security-Policy** (ver `security.md`).

## Sesión de cuota (l. 76–104)

Cookie `aq_ai_session=<count>.<expires>.<hmac>`; `Path=/api/assistant; Max-Age=43200; HttpOnly; Secure; SameSite=Lax`. HMAC-SHA256 con `GEMINI_API_KEY`, comparación en tiempo constante, rechaza count fuera de 0–4, vencida o con vencimiento más allá de 12 h + 1 min. Una cookie inválida se trata como sesión nueva.

## Riesgos

Ver `security.md`. El más importante: la cuota se basa solo en la cookie, así que **un cliente que no la manda obtiene consultas ilimitadas**.
