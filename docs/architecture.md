# Arquitectura

Estado al 2026-12-05. Fuente de verdad: este repo + el Worker `aquiles` en Cloudflare.

## Cómo se sirve el sitio

```
navegador ──► <dominio>        ──► Cloudflare Worker "aquiles"
                                     ├─ GET /  o /index.html → html embebido (index.html)
                                     ├─ GET /robots.txt       → texto inline en el Worker
                                     ├─ GET /sitemap.xml      → texto inline en el Worker
                                     ├─ GET /fotos/*.webp     → fotos del local embebidas
                                     ├─ POST /api/assistant   → Gemini (secreto GEMINI_API_KEY)
                                     ├─ POST /api/log, GET /api/health → monitoreo
                                     └─ cualquier otra cosa   → 404.html con status 404
```

- No hay Pages ni assets estáticos: el HTML vive **dentro** del script del Worker como string.
- No hay integración GitHub → Cloudflare. Publicar es un paso manual (ver `deployment.md`).
- Bindings: ver `backend.md` (`GEMINI_API_KEY`, `AI_LIMITS`, opcionales `SESSION_SECRET`, `SITE_URL`, `GEMINI_MODEL`).
- Recursos externos que carga la página: Google Fonts, imágenes de Unsplash (ver `docs/photos.md`), `api.qrserver.com` (solo en `?imprimir-qr=1`), `wa.me` (links).

## Mapa del sitio (estructura real del DOM)

```
index.html
 ├── <head> SEO, OG, JSON-LD Restaurant, preload imagen hero, fuentes      (l. 1–26)
 ├── CSS principal                                                          (l. 27–336)
 ├── CSS franjas horarias / refinamientos                                   (l. 371–455)
 ├── header.nav  (#nav: Carta, Visitanos, "Pedir ahora")                    (l. 460)
 ├── section.hero  (estado abierto/cerrado #status, h1, CTA, imagen)        (l. 470)
 ├── .marq  (cinta decorativa)                                              (l. 492)
 ├── section#carta                                                          (l. 501)
 │    ├── .assistant  (#assistant-form, #assistant-suggestions, #assistant-result)
 │    ├── #moment-label + #top3   (destacados de la franja horaria)
 │    ├── #menu                   (4 grupos: 01 Comidas, 02 Entradas, 03 Bebidas, 04 Postres)
 │    └── #tkwrap > aside#tk      (comanda: modo, ítems, extras, datos, total, envío)
 ├── #scrim + button#dock         (hoja de comanda en mobile)               (l. 555)
 ├── section#interior             (galería: 4 fotos del local)              (l. 559)
 ├── section#visitanos            (dirección, horario, teléfonos, Instagram)(l. 575)
 ├── footer.foot                                                            (l. 595)
 └── <script> principal (IIFE)                                              (l. 601–1246)
```

## Módulos del JS (todos dentro de una IIFE)

| Módulo | Doc |
|---|---|
| Datos de carta, variantes, extras, franjas, render de carta, pickers | `menu-and-cart.md` |
| Comanda, totales, WhatsApp, hoja mobile | `menu-and-cart.md` |
| Modo mesa y QR | `qr-tables.md` |
| Asistente (frontend + Worker) | `ai-assistant.md` |
| Worker (rutas, cookies, headers) | `backend.md` |
| Índice de funciones con líneas | `frontend.md` |

## Riesgo estructural principal

Todo el JS está en una sola IIFE: **un error de sintaxis o un throw en la inicialización apaga el sitio entero** (pasó en producción hasta el commit `f4c4d52`: faltaba una comilla en `pulse()` y no se veía la carta). Por eso `tests/qa.cjs` y `node --check` sobre el script son obligatorios antes de publicar (ver `testing.md`).
