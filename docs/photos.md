# Fotografías

## Estado 2026-12-05: aplicado

A pedido (fotos genéricas pero **específicas del plato**), los destacados ahora usan solo fotos de `images.unsplash.com` con licencia libre (IDs `photo-…`, no `premium_photo-…`), revisadas una por una para que muestren el plato y nada más.

| Franja | Destacados |
|---|---|
| Desayuno | Café con leche · Medialunas · Exprimido de naranja |
| Almuerzo | Napolitana · Spaghettis (ya era una foto solo de spaghetti) · Ribs a la barbacoa |
| Merienda | Capuccino · Medialunas · Cheesecake |
| Cena | Parrillada · Pizza muzzarella · Bife de chorizo |
| Toda la carta | Gran Picada Román · Napolitana · Bife de chorizo |

Cambios de plato donde no había una foto exacta del producto: Continental → Café con leche, Huevos revueltos (la foto tenía tostadas) → Exprimido, Tarta de verdura → Ribs, Tradicional → Capuccino, Canasta de tostadas → Medialunas. La foto de milanesa con pasta era la Napolitana vieja (de TheFork, de otro restaurante); se reemplazó.

Portada: video que mandó el dueño del sitio (`/fotos/portada.mp4`, 19 s: la terraza y después el salón, 720×1280, H.264, 24 cuadros, sin sonido, 1,7 MB), mudo y en loop. Mientras carga se ve su primer cuadro (`/fotos/portada-poster.webp`). Con "reducir movimiento" o ahorro de datos activado se muestra solo esa foto. El Worker sirve el video por partes (HTTP 206), que Safari necesita para reproducirlo. Para cambiarlo: reemplazar los dos archivos (mp4 H.264 sin audio, con `-movflags +faststart`, idealmente menos de 1,5 MB) y volver a construir. El Worker completo no puede pasar 3 MB comprimido en el plan gratis: no sumar más videos sin moverlos a otro lado.

Galería "El espacio": solo el lugar, sin comida, en este orden: `salon.mp4` (video de 8 s de las arañas y el techo de estrellas, 480×600, con `salon-poster.webp`), `noche.webp` (mozo en el salón, foto del dueño del sitio), `luxury.mp4` (Lo'uxury, la terraza VIP que abre de noche: video de 14 s que mandó el dueño del sitio, 432×540, con `luxury-poster.webp`; el texto que se ve es del video original) y `fachada.webp` (la esquina, foto del dueño del sitio, 335×418: reemplazar por una en alta cuando esté). Los videos son mudos, en loop, se cargan recién cuando se ven y no se reproducen con "reducir movimiento" o ahorro de datos.

Destacados de la carta: fotos genéricas de Unsplash (licencia libre), elegidas para que se parezcan a lo que trae cada plato: parrillada argentina con chorizo, morcilla y tira; hamburguesa doble cheddar con cebolla; tostado de jamón y queso en pan de miga; desayuno con medialunas, café y exprimido; medialunas. Se muestran con texto alternativo "Foto ilustrativa".

Para cambiar una foto: editar `img` en `DAYPARTS` (`index.html`), mismo formato de URL `https://images.unsplash.com/photo-<id>?auto=format&fit=crop&fm=webp&q=68&w=640&h=800`.

---

## Historial: relevamiento inicial (antes del cambio)

### Lo que había en el código

| Lugar | Imagen actual | Estado |
|---|---|---|
| Portada (hero, l. 489) | Unsplash `photo-1765953502963…` (alt "Picada", caption "Carta de Aquiles") | URL de Unsplash (licencia libre). **No pude verla** (sin salida a internet desde este entorno): falta confirmar qué muestra. |
| Destacados por franja (`DAYPARTS`, l. 791) | 15 lugares, 13 URLs: thefork (foto de **otro restaurante**), reservandonos (galería de **otro local**), skipthedishes, pinterest, prtimes, timeout, afar, nuevodiarioweb, flexwerkplek.nl (**una cafetería de Países Bajos**), devillamercedes, cloudfront, 1 de Unsplash | ⚠ Choca con la regla "no fotos de otros restaurantes". Hotlinking: pueden desaparecer, cambiar o tener derechos reservados. Tienen el alt "Foto ilustrativa de…". |
| Galería "El espacio" (l. 566–569) | `fotos/planta-baja.jpg`, `primer-piso.jpg`, `vereda.jpg`, `terraza.jpg` | ✗ **Esos archivos no existen** en el repo. Las 4 tarjetas fallaban y la sección quedaba con el título y nada abajo; ahora la sección se oculta sola. |
| `fotos/` (subidas el 2026-12-05) | `images.jpg` (225×225), `images (1).jpg` (447×447), `images (5).jpg` (554×554) | Parecen del local real (fachada con cartel "AQUILES es tu lugar", salón con arañas, galería con luces). **Miniaturas** de baja resolución; los nombres sugieren descargas de Google Images → **origen y permiso de uso sin confirmar**. |

## Los 8 lugares del pedido original vs. la estructura real

El pedido original habla de 8 lugares (Portada, Picada, Bife, Ribs, Planta baja, Primer piso, Vereda, Terraza). El código actual no tiene esa estructura: tiene 1 portada + 3 destacados que cambian según la franja horaria + 4 de galería. Los productos `picada`, `bife` y `ribs` sí existen en la carta.

## Propuesta

| # | Lugar | Propuesta | Necesita |
|---|---|---|---|
| 1 | Portada | Mantener la de Unsplash si al verla es una picada/mesa genérica; si no, una foto propia de una picada de Aquiles | que la mires |
| 2 | Picada (destacado "Toda la carta") | Foto propia de la Gran Picada Román; mientras tanto, la misma de Unsplash (ya está así) | foto propia |
| 3 | Bife (destacados cena/madrugada) | Foto propia del bife; transitoria: genérica de Unsplash de bife a la parrilla (no de otro local) | aprobar reemplazo |
| 4 | Ribs | Hoy no aparece en ningún destacado. Si lo querés, reemplaza a "Pizza" en cena | decidir |
| 5 | Planta baja | `fotos/images (1).jpg` (salón con arañas) — **si es planta baja** | confirmar piso + foto en mayor resolución |
| 6 | Primer piso | sin foto | foto |
| 7 | Vereda | `fotos/images (5).jpg` (fachada nocturna con mesas en la vereda) | confirmar + mayor resolución |
| 8 | Terraza | `fotos/images.jpg` (espacio con luces colgantes) — **si es la terraza** | confirmar + mayor resolución |

Y para los demás destacados (desayuno, almuerzo, merienda): reemplazar las fotos de terceros por fotos propias o, transitoriamente, por genéricas de Unsplash de comida (nunca de otro restaurante).

## Requisitos técnicos cuando haya fotos aprobadas

- Mínimo ~1200 px de lado mayor; exportar WebP (~70–80 de calidad) y un JPG de respaldo.
- Nombres sin espacios: `planta-baja.webp`, etc.
- Servirlas desde el propio dominio (vía Worker o R2) en lugar de `raw.githubusercontent.com` (que no está pensado como CDN y manda `content-type`/caché genéricos).
- Poner `width`/`height` en los `<img>` de la galería para evitar saltos de layout.
