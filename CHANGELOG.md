# Changelog

## 2026-12-13 · Logo y nombre de Aquiles en Google

- Google mostraba el resultado con un globo genérico y "tabora.ar" como nombre del sitio.
- Íconos nuevos de 48 y 96 px (Google pide un múltiplo de 48). El primero que se declara es el de 48 y `/favicon.ico` ahora sirve ese (antes el de 32).
- Datos estructurados `WebSite` con nombre "Aquiles" (y "Aquiles es tu lugar" / "Aquiles Villa Martelli" como alternativos), para que Google use ese nombre y no el del dominio.
- `lastmod` del sitemap al 2026-12-13.
- QA: chequea el `WebSite` y que el ícono y `/favicon.ico` sean PNG cuadrados múltiplo de 48.

## 2026-12-06 · Preguntas de ejemplo y foto del tostado

- La barra del asistente muestra preguntas de ejemplo en blanco, como las haría el cliente ("Una parrillada para dos", "¿Qué tortas tienen?"). Cambian cada 3,6 s con una animación y la flecha manda la que se está viendo. Al tocar la barra se oculta y aparece "Escribí tu pregunta…".
- Se sacan las frases "¿Qué te pinta…?".
- Nueva foto del tostado de jamón y queso (desayuno y merienda), sin fondo blanco.

## 2026-12-06 · Tope diario de la IA

- Tope total de consultas a Gemini: 2.000 por día (antes 400).

## 2026-12-06 · Más consultas a la IA

- 5 consultas a la IA por visita (antes 4).
- Tope por conexión: 150 por día (antes 40), para no cortar a clientes que comparten el Wi-Fi del local o la red del celular. El tope total sigue en 400 por día.

## 2026-12-06 · Texto de madrugada

- De 1 a 7 (local cerrado) la carta dice "Ahora estamos cerrados, abrimos a las 7. Mientras, mirá toda la carta" en lugar de "tenés todas las opciones disponibles".

## 2026-12-06 · Sin aviso de cookies

- Se saca el aviso de cookies y el enlace "Cookies" del pie: la única cookie es técnica (cupo del asistente) y las estadísticas de Cloudflare no usan cookies.
- El asistente siempre usa la cookie de cupo; antes "Rechazar" la desactivaba y el único límite quedaba por IP.

## 2026-12-06 · Estadísticas de visitas

- Cloudflare Web Analytics en la home y en la página de error: cuenta visitas sin cookies.
- El aviso de cookies lo aclara: "Contamos visitas de forma anónima, sin cookies."

## 2026-12-06 · Carta reordenada con nombres directos

- Comidas: Entradas, Tablas y picadas, Parrilla, Carnes y pescados (ternera, cerdo, pollo, pescados y mariscos), Milanesas, Hamburguesas y lomitos, Pizzas, Pastas, Ensaladas, Tortillas y tartas, Veggie y sin TACC, Menú infantil.
- Cafetería: Café, Desayunos y meriendas, Panadería y huevos, Sándwiches, Tortas, Batidos.
- Bebidas: Sin alcohol suma jugos y licuados; Cervezas en tiradas, botellas y 730 cc; Cocktails con De la casa primero y tragos largos separados de los clásicos.
- Postres: frutales separados de los clásicos; las tortas también aparecen en Postres.

## 2026-12-06 · Buscador debajo de las fotos y modo buscador

- Carta: título de la franja con subtítulo (ej. "Cena · Entradas, parrilla, pizzas…"), después las fotos, después el asistente y abajo la carta.
- Asistente con ícono de destellos y frases que invitan a conversar ("¿Qué tenés ganas de comer?", "¿Qué te pinta para desayunar?").
- Palabras sueltas que son productos ("hamburguesas", "ravioles") se responden con la carta, sin IA: no gastan consultas ni tokens.
- Sin consultas a la IA: el mismo campo pasa a ser un buscador que filtra la carta mientras escribís.
- Sin "desde $…" en las secciones de la carta.
- Sombra en "Aquiles" y "Abierto ahora" de la portada para que se lean sobre el video.
- La IA ya no menciona el 11 3430-0731: deriva reservas y consultas al WhatsApp 11 6446-4100.

## 2026-12-05 · Dirección con link a Maps en todos lados

- La dirección (portada, Visitanos y pie) es un link a Google Maps con subrayado de puntitos en cualquier equipo, no solo en iPhone. El iPhone ya no agrega su propio link encima (`format-detection`).
- El teléfono en los datos para Google y en el aviso de error de la carta pasa al WhatsApp 11 6446-4100 (el 11 3430-0731 ya no se usaba en la web).

## 2026-12-05 · Carta reordenada

- Sin sección "Guarniciones": las papas fritas pasan a Entradas › Papas y el resto (papas al natural y a la crema, puré, ensalada de verdes, arroces) a Entradas › Guarniciones.
- Menú infantil solo con los platos: las medialunas y tostadas x 2 pasan a Cafetería › Desayunos y meriendas › Merienda infantil, y la torta de dulce de leche y chocolate a Postres › Clásicos.
- "Un vistazo a Aquiles" pasa a "Así es Aquiles". La tarjeta de WhatsApp en Visitanos dice solo "WhatsApp".

## 2026-12-05 · Lo'uxury en "El espacio"

- La tarjeta de la terraza pasa a ser Lo'uxury, la terraza VIP que abre de noche, con el video nuevo (14 s, mudo, en loop, se carga al verse).

## 2026-12-05 · Espacio con dos videos y carruseles más prolijos

- "El espacio": video del salón, Noches de salón, video de la terraza y La esquina.
- Carruseles de "El espacio" y de la carta: la vuelta al principio es rápida (0,4 s), la primera tarjeta ya no queda pegada al borde en el celular y hay menos espacio vacío al final de "El espacio".
- La respuesta de la IA se achica sola, con animación, al bajar o al subir; si quedó arriba, la página no salta.

## 2026-12-05 · Espacio con video, buscador más grande y respuesta que se achica

- "El espacio": solo el lugar. Noches de salón, video del salón (8 s, mudo, se carga al verse), la esquina y la terraza. Se sacaron las fotos de comida.
- Buscador de la carta: letra de 16–17 px (el iPhone ya no hace zoom al tocarlo) y sugerencias más grandes.
- Al mandar una pregunta se cierra el teclado y se borra el texto; la misma pregunta dos veces seguidas no se vuelve a mandar (ahorra consultas).
- La respuesta de la IA se puede achicar a una línea ("Ver respuesta" para abrirla) y se achica sola al bajar a la carta.
- "Ver la carta" de la portada en naranja.

## 2026-12-05 · Galería solo con fotos propias

- "El espacio" muestra solo las 4 fotos que mandó el dueño del sitio (salón con el mozo, parrillada, hamburguesa, desayuno). Se sacaron los cuadros tomados de los videos.
- Destacados de la carta: vuelven a fotos genéricas, cambiadas por otras más parecidas a cada plato (parrillada argentina, hamburguesa doble cheddar, tostado de jamón y queso, desayuno con medialunas y exprimido, medialunas).

## 2026-12-05 · Video más largo y comanda que vence

- Portada: el video ahora dura 19 s (la terraza y después el salón con las arañas, con fundido). En el celular ocupa toda la pantalla en vez de un recorte cuadrado.
- La comanda guardada vence a las 3 horas sin cambios: en una visita nueva arranca vacía. Antes duraba mientras la pestaña siguiera abierta.

## 2026-12-05 · Portada en video y fotos reales

- Portada: video del local (12 s, mudo, en loop) con su primer cuadro como respaldo. No se reproduce con "reducir movimiento" ni con ahorro de datos, y se pausa cuando la portada no se ve.
- El Worker sirve fotos y video por partes (HTTP 206 / 416, `Accept-Ranges`), necesario para el video en iPhone. Decodifica con `Uint8Array.fromBase64` cuando está disponible.
- Galería "El espacio": 6 fotos nuevas del local (salón, terraza, noche de salón, parrilla, arañas, tragos). Se sacaron las 3 viejas de baja resolución.
- Destacados de la carta con fotos reales: parrillada, Gran Hamburguesa Aquiles, desayuno Continental y tostado de jamón y queso.

## 2026-12-05 · Comanda fácil de cerrar y tarjetas de mesa nuevas

- Al agregar un producto ya no aparece el fondo que se "fundía" en la fila.
- Comanda en el celular: barra fija con "Cerrar ✕" (siempre visible, aunque la comanda sea larga), se cierra arrastrando hacia abajo, y el fondo no se mueve mientras está abierta.
- Tarjetas de mesa rediseñadas: 97 × 138 mm, 4 por A4, QR vectorial (SVG) de 58 mm.
- QA: 97 pruebas.

## 2026-12-05 · Ajustes finales de detalle

- Portada: foto nueva del frente de día (`fotos/portada.webp`, 335×597; conviene reemplazarla por el original en alta). En el celular el cartel queda arriba del título.
- "Pedir ahora" de la barra vuelve a dorado.
- Pestañas de la carta: primero la sección de la franja horaria (Cafetería de mañana y tarde, Comidas al mediodía y a la noche).
- Sin aviso flotante al agregar productos; el "+" pasa a "− n +" sin que la fila cambie de alto.
- Galería del espacio con el mismo formato que los destacados de la carta (título y subtítulo, sin "+").
- Visitanos: sin la tarjeta de delivery; "Reservas e info" muestra el número de WhatsApp (11 6446-4100) y al tocarlo abre WhatsApp. Igual en la portada.
- Comanda en el celular: más compacta y separada de los bordes; entra entera sin desplazarse.
- Extra de la comanda (crema, etc.): se dice una sola vez, selector chico en una línea.
- Enviar por WhatsApp en el celular abre en la misma pestaña (antes quedaba una pestaña about:blank).
- Sugerencias del asistente: no se vuelven a animar al subir y bajar en el iPhone.
- Carta: "De la cocina" pasa a "Carnes y pollo"; "Veggie" y "Sin TACC" en una sección; "Hamburguesas y lomitos". A la merienda, desayunos y meriendas más arriba.
- IA: entiende plurales ("hamburguesas", "guarniciones") y si la pregunta nombra varias cosas le pasa al modelo hasta 3 de cada una (12 en total).
- IA: respuesta con más margen (antes, una pregunta con varias cosas se cortaba y daba "No pude preparar una respuesta") y hasta 6 productos sugeridos.
- QA: 96 pruebas.

## 2026-12-05 · Mesas con código, portada nueva y asistente con bloques de la carta

- Mesas: el QR lleva un código aleatorio de 4 dígitos por mesa (`CONFIG.mesas`), no el número. `?mesa=7` ya no activa el modo mesa.
- Hoja de QR (`?imprimir-qr=1`): 12 tarjetas por A4 con línea de corte, código visible y botón "Imprimir".
- Modo mesa: "Estás en la mesa — avisale al mozo y mostrale esta comanda".
- Comanda sin número inventado (no hay base de datos que lo respalde); el WhatsApp dice "Pedido para Aquiles".
- Productos simples: la cantidad se ve una sola vez (sin "En tu comanda · n" al lado del − n +).
- El aviso "agregado" queda arriba del botón de la comanda (y arriba de todo con la comanda abierta).
- Asistente: los productos sugeridos usan el mismo bloque que la carta (precio, +, − n +, opciones).
- Portada nueva: foto del frente de fondo, "Aquiles" grande, una línea, "Ver la carta" / "Cómo llegar" y dirección, horario y reservas ordenados. Sin "es tu lugar" ni "Ahora · …"; botones claros en vez de dorados.
- Botón "Ver mi comanda": aparece recién al llegar a la carta; al volver al inicio se esconde.
- Carta: sin el texto "Primero, lo de la …".
- Hoja de QR rediseñada: tarjetas oscuras de 6 por A4.
- QA: 95 pruebas.

## 2026-12-05 · Colores, carta por horario, asistente y carruseles

- Colores: el verde se reemplaza por el dorado de las arañas del salón (`#c9995a`), sacado de las fotos del local.
- Carta: la marca dorada de las pestañas se puede arrastrar para cambiar de sección. Según la hora se abre una sección y sus categorías se ordenan (desayuno: desayunos, café, panadería, tostados; almuerzo: milanesas, cocina, pastas; merienda: café, panadería, tortas; cena: entradas, tablas, parrilla, pizzas).
- Tostados y sándwiches pasan a Cafetería; en Comidas queda "Lomitos y hamburguesas".
- Categoría abierta como tarjeta, con botón "Cerrar …" al pie.
- La barra superior se oculta dentro de la carta (las pestañas quedan arriba solas).
- Portada: "es tu lugar." centrado bajo "Aquiles", como en el cartel; línea "Ahora: Merienda · …" según la hora.
- Destacados (5–6 por franja) y galería (salón, esquina, luces) pasan solos como carrusel; se pausan al tocarlos.
- Asistente: sin "Hola" (prompt + filtro); los productos sugeridos se agregan a la comanda con un botón, sin saltar a la carta.
- Buscador del asistente: entiende "merendar", "almorzar", "cenar"; si la pregunta es general ("¿qué me recomendás?") usa lo típico de la hora; los empates siguen el orden de la carta (antes era alfabético) y no sugiere salsas ni adicionales sueltos.
- QA: 87 pruebas (orden por hora, arrastre de pestañas, cerrar categoría, barra oculta, saludo filtrado, agregar desde el asistente).

## 2026-12-05 · Carta rediseñada y cookies con elección

- Carta: 4 secciones en pestañas (Cafetería, Comidas, Bebidas, Postres) y categorías plegables que muestran cantidad y "desde $". Cerrada ocupa ~1.100 px en el celular (antes ~8.300).
- Reorganización (mismos productos y precios): todas las milanesas juntas (al plato, especiales, en sándwich); sándwiches, lomitos y hamburguesas juntos; parrilla en una categoría (parrilladas, cortes, achuras); platos de cocina por ternera / cerdo / pollo; cocktails, espumantes y vinos con subgrupos; postres y helados ordenados por tipo.
- Filas de una línea con precio visible. Productos con opciones (ternera/suprema, pan, sabores): el + despliega las opciones. Pizzas, café, lágrima y té: un botón por tamaño.
- Salsas y adicionales listados con su precio al pie de cada categoría.
- Los botones del asistente llevan al producto (cambian de sección y abren la categoría).
- Se borró el código viejo de la carta (familias, picker por pasos, constructor de pizza).
- Aviso de cookies con **Aceptar** / **Rechazar** y animación al entrar y salir. "Cookies" en el pie lo vuelve a abrir. Rechazar: el asistente funciona sin guardar la cookie.
- QA: 78 pruebas.

## 2026-12-05 · Portada, galería y aviso de cookies

- Portada: foto del frente del local (Mitre y Laprida) en lugar de la picada de stock.
- Galería: 2 fotos cuadradas sin recorte (salón y luces), sin el margen que las achicaba.
- Ya no se pide aceptar la cookie antes de usar la IA: es técnica/necesaria. En su lugar, un aviso chico al entrar con "Entendido".
- Worker: ya no exige `consent:true`.

## 2026-12-05 · Estabilidad y fotos del local

### Corregido (causas de las caídas, ver `docs/estabilidad.md`)
- El Worker se caía entero si la carta no se podía leer; ahora solo se deshabilita la IA.
- Fallos de KV (1 escritura/seg por clave) rompían la IA; ahora no.
- Estilos de la galería estaban dentro de `<noscript>`: nunca se aplicaban.

### Agregado
- Build que valida la carta (JSON, IDs únicos) y compila cada `<script>`; se cancela si algo está roto.
- GitHub Actions: build + QA en cada push.
- `/api/health` para monitoreo; `/api/log` + reporte de errores de JavaScript de los navegadores.
- Aviso con teléfono si la carta no carga (en vez de página en blanco).
- Reintento ante saturación de Gemini; modelo configurable con `GEMINI_MODEL`; dominio configurable con `SITE_URL`.
- Galería con 3 fotos del local, servidas por el Worker (`/fotos/*.webp`).
- `docs/estabilidad.md`. Dominio configurable (`SITE_URL`, o el dominio desde el que se sirve). QA 69/69.

## 2026-12-05 · Consentimiento de IA, seguridad del Worker y fotos

### Agregado
- Aviso de cookie técnica antes de la primera consulta a la IA ("Aceptar y preguntar" / "Ahora no"). Las respuestas locales (horario, dirección, reservas, pagos) no lo necesitan.
- Worker: exige `consent:true`; límite por IP (40/día) y global (400/día) con KV `AI_LIMITS` (opcional); CSP; `HEAD`; cuerpo máx. 2 KB; `SESSION_SECRET` opcional; try/catch global con log estructurado; errores de Gemini genéricos para el cliente.
- QA: 63 pruebas (consentimiento, límites, CSP, HEAD).

### Cambiado
- Fotos de destacados: todas de Unsplash, específicas del plato (ver `docs/photos.md`).
- Galería "El espacio" oculta hasta tener fotos reales.

### Corregido
- 1 px de scroll horizontal a 320 px en Visitanos.

## 2026-12-05 · Recuperación del sitio y versionado del Worker

**Estado de producción encontrado:** el Worker publicado era idéntico al `index.html` de `main` (commit `ecd6efb`), y ese HTML tenía un error de sintaxis en `pulse()`. Resultado: en producción no se veía la carta, ni los destacados, ni funcionaban la comanda, el asistente ni el modo mesa. Solo se veía el HTML estático.

### Corregido (`index.html`)
- `pulse()`: comilla sin cerrar → SyntaxError que apagaba todo el script.
- `renderTicket()` y `setMode()`: `$(...).forEach` (TypeError) → `$$(...)`. Rompía el dock, la validación del botón de envío y el modo mesa.
- `norm()`: regex con doble escape eliminaba las letras f/u y los dígitos y no quitaba acentos. Rompía el buscador.
- `matchLocalIntent()`: `\\b` con doble escape nunca matcheaba; reservas/horario/dirección/pagos se mandaban a Gemini gastando cuota.
- Extras en la comanda: el `<select>` de salsas/adicionales se había perdido en `15e4218` (el total y WhatsApp lo seguían contemplando). Restaurado, también para variantes.
- Selector de extras se salía del ticket en mobile.
- Modo mesa mostraba "Mesa 07 · Sin nombre" con el campo de nombre oculto.
- Galería: si fallan todas las fotos se oculta la sección (antes quedaba el título solo).

### Agregado
- `worker/worker.js`: lógica del Worker tal como estaba publicada.
- `scripts/build-worker.mjs`: genera `dist/worker.js` (verificado byte a byte contra lo publicado).
- `tests/serve.mjs`, `tests/qa.cjs`: harness local con Gemini simulado y QA con Playwright (55/56).
- `docs/`, `README.md`, este archivo.

## Anterior (resumen del historial de git)
- `ecd6efb` Errores de la API del asistente visibles en el chat.
- `1ffa20f` Página 404 con marca.
- `99ba99e` Inicialización de `fullMenuOpen` y espaciado del título.
- `cde27f7` Comanda de mesa para mostrar al mozo.
- `28986c1` Galería no bloquea por imágenes lazy.
- `2e24a36` Sin historial de conversación en la IA.
- `15e4218` 30 QR de mesa (en este commit se perdió el selector de extras).
