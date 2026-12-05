# Frontend · índice de `index.html`

Líneas de la versión del commit que agregó este documento. Si cambian, regenerar con:

```bash
grep -n -o "function [A-Za-z]*(\|var [A-Z_]\{3,\}=" index.html
```

`$` = `querySelector` (devuelve **un** elemento o `null`). `$$` = `querySelectorAll` como array. Usar `$(...).forEach` es un error (pasó, ver CHANGELOG).

## Estado global (dentro de la IIFE)

| Línea | Nombre | Qué es | Quién lo usa |
|---|---|---|---|
| 603 | `CONFIG.whatsapp` | Número de WhatsApp de pedidos (`5491164464100`) | envío de comanda, botón de reserva |
| 607 | `MENU` | 34 categorías, 394 productos, IDs únicos. `price:null` = "Consultar" | todo; el Worker lo extrae con regex `var MENU = [...]` **en una sola línea** |
| 612 | `ALL` | id → producto (incluye variantes `option-*` desde l. 683) | carrito, asistente, render |
| 614 | `EXTRA_ITEM_IDS` | IDs que no se muestran en la carta porque son extras (salsas, adicionales, recargo) | `renderMenu`, restauración del carrito |
| 616 | `EXTRA_RULES` / 623 `EXTRA_RULE_BY_PRODUCT` | Qué extras ofrece cada producto en la comanda | `ticketExtraMarkup` |
| 625 | `MANUAL_CHOICES` | Variantes definidas a mano por producto | `ITEM_VARIANTS` |
| 675 | `ITEM_VARIANTS` | id base → variantes `option-<id>-<n>` (manuales o leídas de `Variedades:/Sabores:/A elección:` en `desc`) | render, picker |
| 696 | `cart`, `cartExtras`, `mode` | Cantidades por id, extra elegido por línea, `retiro`/`delivery`/`mesa` | comanda |
| 699 | `num` | Nº de comanda aleatorio por pestaña (`sessionStorage.aq_n`) | ticket, WhatsApp |
| 879 | `MENU_LAYOUT` | **Cómo se muestra la carta**: 4 secciones (Cafetería, Comidas, Bebidas, Postres) → categorías → subgrupos, con el orden de cada producto. Solo ordena IDs de `MENU`; precios y textos no se tocan. Un ID que falte aparece en "Otros" (el QA falla). Filas con tamaños: `{name, sizes:[[id,'Chica'],...]}` | `renderMenu` |
| 791 | `DAYPARTS` | 5 franjas: destacados con foto (carrusel), sección que abre la carta (`tab`) y qué categorías van primero en cada sección (`order`) | `currentDaypart`, `renderMenu`, portada ("Ahora") |
| 1180 | `cookieChoice` | Elección del aviso de cookies: `accepted`, `rejected` o vacío (`localStorage.aq_cookie_choice`). Rechazar = el asistente manda `cookies:false` y el servidor no guarda la cookie | aviso, `sendAssistant` |
| 1009 | `assistantCount` | Consultas IA usadas (se sincroniza con `remaining` del servidor) | asistente, buscador |
| 1185 | `tableNumber` | `?mesa=NN` validado (1–2 dígitos, se acota a 01–30) | modo mesa |

## Funciones

| Línea | Función | Qué hace | Entrada → salida / efecto | DOM | Llama a | Riesgo si se toca |
|---|---|---|---|---|---|---|
| 669 | `splitChoiceList` | Parte "a, b o c" en lista | string → array | — | — | cambia variantes generadas → IDs `option-*` en carritos guardados |
| 688 | `baHour` | Hora decimal en Buenos Aires | → número o `null` | — | `Intl` | franjas y abierto/cerrado |
| 689 | (IIFE) | Texto "Abierto ahora/Cerrado" | — | `#status`, `#statustxt` | `baHour` | — |
| 709 | `renderMomentHighlights` | Pinta los 3 destacados de la franja | — | `#top3`, `#moment-label` | `currentDaypart`, `escapeMenuText` | imágenes de terceros (ver photos.md) |
| 725 | `norm` | minúsculas + sin acentos | string → string | — | — | búsqueda local e intenciones del asistente |
| 828 | `currentDaypart` | Elige franja: 7–11, 11–15, 15–19, 19–01, 01–07 | → objeto de `DAYPARTS` | — | `baHour` | límites verificados en QA (00:30 = cena, 06:59 = toda la carta) |
| 837 | `escapeMenuText` | Escape HTML | → string | — | — | — |
| 980 | `menuRow` | Una fila: producto simple (precio + botón +), con variantes (el + despliega las opciones) o con tamaños (un botón por tamaño) | entrada de `MENU_LAYOUT` → HTML | — | `escapeMenuText`, `money` | — |
| 999 | `renderMenu` | Pestañas de sección + categorías plegables (cerradas, una abierta a la vez). Con búsqueda: todo lo que coincide, abierto | — | `#menu` | `menuRow`, `drawCtl`, `syncMenuRows` | **crítica**: si tira error no hay carta |
| 1035 | `syncMenuRows` | Marca "✓ En tu comanda · n" en las filas (suma variantes y tamaños) | — | `[data-row]` | — | — |
| 1045 | `setMenuTab` / 1050 `setMenuCat` | Cambia de sección / abre o cierra una categoría | — | `#menu` | — | — |
| 930 | listener `input` buscador | Filtra la carta **solo cuando la cuota IA está agotada** (antes el input es para el asistente) | — | `#assistant-input` | `renderMenu` | — |
| 1074 | listener `click` `#menu` | Pestañas, categorías y el + de productos con variantes | — | `#menu` | `setMenuTab`, `setMenuCat` | agregar al carrito lo maneja el listener global (`data-add`) |
| 961 | `buildAssistantActions` | Bajo la respuesta: cada producto con precio y botón "+ Agregar" (o una opción por variante), y "Reservar por WhatsApp" | (ids, act) → elemento | — | — | agrega directo a la comanda (`data-add`), no mueve la página |
| — | `positionThumb` / arrastre | Marca dorada de las pestañas: se mueve a la sección elegida; arrastrarla (mouse o dedo) cambia de sección; flechas ← → con teclado | — | `.m-tabs` | `setMenuTab` | — |
| — | `orderedCats` | Ordena las categorías de cada sección según la franja (`DAYPARTS[].order`) | — | — | — | — |
| — | `syncNav` | Oculta la barra superior mientras se está dentro de la carta (`body.in-menu`) | — | `#nav` | — | — |
| — | `autoSlide` | Carrusel automático (destacados y galería): avanza cada ~4 s; se pausa al tocar, con el mouse encima, con foco o fuera de pantalla; nada con movimiento reducido | (track, ms) | `#top3`, `.interior-gallery` | — | — |
| 983 | `assistantSay` | Escribe la respuesta con efecto máquina (7 ms/char, 24 ms en `.`/`,`) | — | `#assistant-result` | `wait` | usa `textContent` (seguro) |
| 992 | `matchLocalIntent` | Reservas / horario / dirección / pagos sin IA | string → resultado o `null` | — | `norm` | — |
| 1000 | `answerAssistant` | Búsqueda local por substring | — | — | — | **hoy no se usa** |
| 1031 | `showThinking` / 1040 `stopThinking` | Mensajes rotativos mientras espera | — | `#assistant-result` | — | — |
| 1043 | `sendAssistant` | Flujo de consulta: local → `/api/assistant` → render | — | varios | ver ai-assistant.md | — |
| 1096 | `renderAssistantPrompts` | Chips sugeridos por franja (3 en mobile, 5 en desktop), rotan cada 7 s | — | `#assistant-suggestions` | `mount` (l. 1106) | — |
| 1121 | `drawCtl` | Botón + o stepper −/n/+ de un ítem simple | elemento `[data-ctl]` | — | — | — |
| 1125 | `ticketExtraMarkup` | `<select>` de extra para una línea (también para variantes vía `baseId`) | id → HTML | — | `money` | — |
| 1132 | `renderTicket` | Líneas, total, marcas "En tu comanda", dock | — | `#tkitems`, `#tktotal`, `#dock` | `drawCtl`, `syncMenuRows`, `validate` | **crítica** para el carrito |
| 1159 | `setMode` | Retiro / delivery / mesa: muestra/oculta campos y botón | modo | `#seg`, `#f-*`, `#send`, `#table-help`, `#dock-label` | `validate` | modo mesa depende de esto |
| 1177 | `validate` | Habilita "Enviar por WhatsApp" (nombre; dirección en delivery). En mesa siempre deshabilitado | — | `#send`, `#tkerr` | — | — |
| 1191 | listener `click` global | `data-add`, `data-dec`, cambio de modo | — | — | `renderTicket`, `showCartFeedback`, `pulse`, `setMode` | tope 20 por ítem |
| 1198 | `showCartFeedback` | Toast "agregado a tu comanda" | — | `#cart-feedback` | — | — |
| 1199 | `pulse` | Animación del ticket | — | `#tk` | — | acá estaba el error de sintaxis |
| 1203 | listener envío | Arma el texto y abre `wa.me` | — | `#send` | — | no corre en mesa (botón oculto y deshabilitado) |
| 1218 | `openSheet` | Abre/cierra la comanda como hoja (≤1020 px) | bool | `#tkwrap`, `#scrim` | — | se cierra con scrim, Escape o al enviar |
| 1226 | reveal | `IntersectionObserver` para `.rv` + fallback a 1,6 s | — | `.rv` | — | — |
| 1231 | galería | Oculta cada tarjeta cuya foto falla; si fallan todas, oculta la sección | — | `#interior` | `hideCard` (l. 1233) | — |
| 1240 | `?imprimir-qr=1` | Reemplaza el body por 30 QR y llama a `print()` | — | `body` | — | ver qr-tables.md |
| 1244 | init | `renderMomentHighlights(); renderMenu(); setMode(mode); renderTicket();` | — | — | — | orden importa |

## Código muerto detectado (no borrado)

El CSS de los selectores viejos de la carta (`.variant-*`, `.staged-*`, `.picker-*`, `.pizza-builder`, `.menu-collection*`; las funciones se borraron), `answerAssistant`, `var TOP = []`, segunda declaración de `var plus` (l. 705/707). No rompen nada. Se pueden borrar en una limpieza aparte.
