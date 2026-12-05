# Fotografías · estado y propuesta (requiere aprobación)

**No se reemplazó ninguna imagen.** Este documento describe lo que hay y propone qué va en cada lugar. Nada se integra sin tu OK.

## Lo que hay en el código hoy

| Lugar | Imagen actual | Estado |
|---|---|---|
| Portada (hero, l. 489) | Unsplash `photo-1765953502963…` (alt "Picada", caption "Carta de Aquiles") | URL de Unsplash (licencia libre). **No pude verla** (sin salida a internet desde este entorno): falta confirmar qué muestra. |
| Destacados por franja (`DAYPARTS`, l. 791) | 15 lugares, 13 URLs: thefork (foto de **otro restaurante**), reservandonos (galería de **otro local**), skipthedishes, pinterest, prtimes, timeout, afar, nuevodiarioweb, flexwerkplek.nl (**una cafetería de Países Bajos**), devillamercedes, cloudfront, 1 de Unsplash | ⚠ Choca con la regla "no fotos de otros restaurantes". Hotlinking: pueden desaparecer, cambiar o tener derechos reservados. Tienen el alt "Foto ilustrativa de…". |
| Galería "El espacio" (l. 566–569) | `fotos/planta-baja.jpg`, `primer-piso.jpg`, `vereda.jpg`, `terraza.jpg` | ✗ **Esos archivos no existen** en el repo. Las 4 tarjetas fallaban y la sección quedaba con el título y nada abajo; ahora la sección se oculta sola. |
| `fotos/` (subidas el 2026-12-05) | `images.jpg` (225×225), `images (1).jpg` (447×447), `images (5).jpg` (554×554) | Parecen del local real (fachada con cartel "AQUILES es tu lugar", salón con arañas, galería con luces). **Miniaturas** de baja resolución; los nombres sugieren descargas de Google Images → **origen y permiso de uso sin confirmar**. |

## Los 8 lugares del traspaso vs. la estructura real

El traspaso habla de 8 lugares (Portada, Picada, Bife, Ribs, Planta baja, Primer piso, Vereda, Terraza). El código actual no tiene esa estructura: tiene 1 portada + 3 destacados que cambian según la franja horaria + 4 de galería. Los productos `picada`, `bife` y `ribs` sí existen en la carta.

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
