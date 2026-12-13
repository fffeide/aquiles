# Backend · Cloudflare Worker `aquiles`

Fuente: `worker/worker.js` (líneas de ese archivo). El script publicado es `dist/worker.js` = `const html = …; const notFoundHtml = …;` + `worker/worker.js`.

## Variables y bindings

| Nombre | Tipo | Uso |
|---|---|---|
| `SITE_URL` | Variable (opcional) | Dominio público para canonical, datos estructurados, robots y sitemap. Si no está, usa el dominio desde el que se pide la página |
| `GEMINI_MODEL` | Variable (opcional) | Modelo de Gemini. Por defecto el que figura en `worker/worker.js` |
| `GEMINI_API_KEY` | Secret | Llamar a Gemini. También firma la cookie si no existe `SESSION_SECRET` |
| `SESSION_SECRET` | Secret (opcional) | Clave HMAC de la cookie de cuota. Si no está, usa `GEMINI_API_KEY` |
| `AI_LIMITS` | KV (namespace `aquiles-ai-sessions`) | Contadores por IP (hasheada) y por día. **Opcional**: sin el binding el Worker funciona igual, solo con el límite de la cookie, y loguea `aquiles_ai_limits_unbound` |

No borrar bindings que aparezcan en el panel sin revisar.

## Rutas (`handle`)

| Método + ruta | Respuesta |
|---|---|
| `POST /api/assistant` | JSON. Ver `ai-assistant.md` |
| otro método en `/api/assistant` | 405 `{"error":"Método no permitido."}` |
| `GET`/`HEAD /robots.txt` | texto inline (igual al `robots.txt` del repo) |
| `GET`/`HEAD /sitemap.xml` | XML inline (**lastmod hardcodeado en el Worker**, no en el repo) |
| `GET`/`HEAD /favicon.ico` | `fotos/icono-48.png` (Google pide un ícono cuadrado múltiplo de 48 px) |
| `GET`/`HEAD /` y `/index.html` | `html`, `cache-control: no-cache`, con CSP |
| cualquier otra cosa | `404.html`, **status 404**, `cache-control: no-store` |

Verificado en harness local: `/nope` → 404 con la página de marca. **Pendiente:** verificar en producción (`curl -I https://<dominio>/nope`).

`HEAD` responde igual que `GET` sin cuerpo. Cualquier excepción no prevista se captura y devuelve 500 JSON genérico, con el detalle en los logs (`aquiles_unhandled`).

## Headers (l. 17, en todas las respuestas)

`strict-transport-security: max-age=31536000; includeSubDomains`, `x-content-type-options: nosniff`, `referrer-policy: strict-origin-when-cross-origin`, `x-frame-options: DENY`, `permissions-policy: camera=(), microphone=(), geolocation=()`. Las respuestas HTML suman `content-security-policy` (ver `security.md`).

## Sesión de cuota (l. 76–104)

Cookie `aq_ai_session=<count>.<expires>.<hmac>`; `Path=/api/assistant; Max-Age=43200; HttpOnly; Secure; SameSite=Lax`. HMAC-SHA256 con `SESSION_SECRET` (o `GEMINI_API_KEY`), comparación en tiempo constante, rechaza count fuera de 0–4, vencida o con vencimiento más allá de 12 h + 1 min. Una cookie inválida se trata como sesión nueva.

## Riesgos

## Límites del servidor (`checkServerLimits`)

Solo si está el binding `AI_LIMITS`. Antes de llamar a Gemini: máx. **150 consultas por IP por día** (alto a propósito: el Wi-Fi del local comparte IP) y **2.000 por día en total**. La IP se guarda como hash SHA-256 con el secreto, nunca en claro. Claves `ip:<fecha>:<hash>` y `day:<fecha>`, con fecha de Buenos Aires y vencimiento a 2 días. KV es eventualmente consistente: con ráfagas muy rápidas se pueden colar unas pocas consultas de más, pero acota el gasto.

## Riesgos

Ver `security.md`.
