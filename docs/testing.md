# Pruebas

## Requisitos

Node 18+ y Playwright con Chromium (`npm i -D playwright && npx playwright install chromium` si no está).

## 1. Sintaxis

```bash
node scripts/build-worker.mjs && node --check dist/worker.js
```

```bash
python3 -c "import re;b=re.findall(r'<script>(.*?)</script>',open('index.html').read(),re.S);open('/tmp/aq.js','w').write(b[-1])" && node --check /tmp/aq.js
```

El segundo comando es el que habría detectado el error de `pulse()`.

## 2. Worker local con Gemini simulado

```bash
KV=1 FAKE_KEY=no-es-real node tests/serve.mjs $PWD/dist/worker.js 8788
```

`tests/serve.mjs` ejecuta el `fetch` del Worker en Node e **intercepta** las llamadas a `generativelanguage.googleapis.com` con una respuesta fija (incluye un ID inventado para probar el filtro). No usa la clave real ni gasta tokens. `FAKE_KEY` solo sirve para firmar cookies. `KV=1` simula en memoria el binding `AI_LIMITS` (límites por IP y diarios). La ruta del Worker tiene que ser absoluta.

## 3. QA funcional

```bash
node tests/qa.cjs http://localhost:8788 /tmp
```

Cubre: 8 bordes de franja horaria, retiro, delivery, WhatsApp, extras, pizza, variantes, persistencia, hoja mobile, modo mesa y parámetros inválidos, 30 QR, intenciones locales, IA simulada, filtro de IDs, cuota y persistencia tras recarga, cookie, buscador sin acentos, desbordes a 320/375/390/430/768/1280 px. Deja capturas en el directorio indicado.

Resultado 2026-12-05 (segunda tanda): **63/63**. Incluye: aviso de cookie antes de la IA (sin llamar a la API), "Ahora no", 403 sin consentimiento, 413 por cuerpo grande, Origin ajeno, CSP presente y sin violaciones en consola, `HEAD /` 200, límite por IP (40 sin cookie → la 41 da 429) y que otra IP siga pudiendo.

## Lo que estas pruebas NO cubren

- Safari iOS real y Chrome Android real (Playwright usa Chromium de escritorio con viewport mobile).
- Gemini real.
- Imágenes externas (el QA bloquea la red externa).
- Producción: repetir después de publicar.
