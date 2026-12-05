# Seguridad

Auditoría inicial 2026-12-05 sobre el código (repo + Worker desplegado). No incluye la configuración del panel de Cloudflare (DNS, SSL, WAF), que no es visible desde el conector de solo lectura.

## Hallazgos

| # | Severidad | Hallazgo | Evidencia | Recomendación |
|---|---|---|---|---|
| S1 | **Alta (costo)** | La cuota de 4 consultas depende solo de la cookie. Sin cookie, cada request arranca en 0: un script puede hacer consultas ilimitadas a Gemini con nuestra clave. El chequeo de `Origin` no frena a `curl` (si no hay header, pasa). | 3 requests seguidos sin cookie → los 3 con contador `1` | Agregar límite por IP en el Worker con el binding de Rate Limiting de Cloudflare (ej. 8/min y 20/12h por IP) además de la cookie. Requiere agregar el binding en el panel. Alternativa: KV por IP+día. |
| S2 | Media | La clave HMAC de la cookie es `GEMINI_API_KEY`. Rotar la clave invalida cuotas (aceptable) pero acopla dos secretos. | `worker.js` l. 127, 150 | Secreto aparte `SESSION_SECRET`, con fallback a `GEMINI_API_KEY` para no romper. |
| S3 | Media | No hay Content-Security-Policy. | headers l. 17 | CSP propuesta abajo. Probar primero como `Content-Security-Policy-Report-Only`. |
| S4 | Baja | Errores de Gemini se devuelven al cliente con su mensaje original (`Gemini API (400): …`). Puede revelar detalles (ej. "API key not valid"). Fue una decisión deliberada para diagnosticar. | l. 148 | Cuando la IA esté verificada, devolver mensaje genérico y loguear el detalle. |
| S5 | Baja | `request.json()` sin límite de tamaño propio (el mensaje se recorta a 240). | l. 123 | Rechazar `content-length` > 2 KB antes de parsear. |
| S6 | Baja | Fotos de destacados cargadas desde 10+ dominios de terceros (hotlinking). Riesgo de privacidad (el tercero ve IP y referer) y de derechos. | `DAYPARTS` | Ver `photos.md`. |
| S7 | Info | `HEAD /` → 404. | harness | Responder HEAD igual que GET sin body. |

## Lo que está bien

- Secreto solo en el entorno del Worker. Revisado: ninguna clave en el repo ni en el HTML.
- Cookie `HttpOnly; Secure; SameSite=Lax; Path=/api/assistant`, firmada con HMAC y comparación en tiempo constante; no se puede falsificar ni extender (vencimiento acotado).
- La respuesta de la IA se pinta con `textContent`; los IDs se validan contra la carta en el servidor y el `act` contra una lista cerrada.
- Datos del usuario (nombre, dirección, aclaraciones) solo van al link de WhatsApp con `encodeURIComponent` y a `textContent`. No se envían a ningún servidor propio.
- `?mesa=` validado por regex antes de usarse.
- `x-frame-options: DENY`, HSTS, `nosniff`, `referrer-policy`, `permissions-policy`.
- `innerHTML` se usa solo con datos internos (`MENU`, constantes) y textos escapados con `escapeMenuText`.

## CSP propuesta (no aplicada)

El sitio usa scripts y estilos inline y atributos `onload`/`onerror` en `<img>`, así que hoy necesita `'unsafe-inline'` en `script-src`. Paso previo para sacarlo: mover los `onload/onerror` inline a JS y usar hashes para los 3 `<script>`.

```
default-src 'self';
script-src 'self' 'unsafe-inline';
style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;
font-src https://fonts.gstatic.com;
img-src 'self' data: https:;
connect-src 'self';
frame-ancestors 'none';
base-uri 'self';
form-action 'self';
object-src 'none'
```

`img-src https:` es amplio por las fotos de terceros; se puede cerrar cuando las fotos estén aprobadas y alojadas en un solo lugar.

## Pruebas hechas (harness local)

JSON malformado → 400. GET → 405. Origin ajeno → 403. Mensaje vacío → 400. Sin coincidencias → no llama a Gemini. IDs inventados por el modelo → filtrados. 5ª consulta con cookie → 429. Recarga → el límite persiste.
