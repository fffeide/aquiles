# Carta y comanda

## Estado

Verificado en navegador (Playwright, harness local, 2026-12-05): render de la carta en las 5 franjas, agregar/restar/eliminar, extras con impacto en el total, pizza, variantes, retiro, delivery, WhatsApp, persistencia en la pestaña, hoja mobile. **Pendiente:** misma verificación sobre producción después de publicar, y en Safari iOS real.

## Datos

- `MENU` (l. 607): una línea JSON. **No partirla en varias líneas**: el Worker la lee con `/var MENU = (\[[^\r\n]*\]);/` y si no la encuentra el Worker entero falla al arrancar.
- 394 productos, IDs únicos. 3 sin precio (`price:null` → "Consultar", total "A confirmar").
- **No cambiar IDs**: el carrito guardado (`sessionStorage.aq_cart`), los extras, las reglas, los destacados y las respuestas de la IA (que devuelve IDs) dependen de ellos.

## Grupos y franjas

Grupos (l. 784): 01 Comidas · 02 Entradas · 03 Bebidas · 04 Postres. Cada grupo es un acordeón; abrir uno cierra los demás. Al cargar, el primer grupo con contenido arranca abierto.

Franjas (l. 791, `currentDaypart` l. 828), hora de Buenos Aires:

| Hora | Franja | Muestra |
|---|---|---|
| 07:00–10:59 | Desayuno | desayunos, cafetería, pastelería, licuados, sándwiches |
| 11:00–14:59 | Almuerzo | casi todo |
| 15:00–18:59 | Merienda | desayunos/meriendas, cafetería, pastelería, licuados, sándwiches, postres |
| 19:00–00:59 | Cena | casi todo |
| 01:00–06:59 | Toda la carta | todo |

Cuando cambia la franja (chequeo cada 60 s) se re-renderiza la carta.

## Variantes y extras

- Variantes: `ITEM_VARIANTS` genera productos `option-<id>-<n>` con el mismo precio que el base. Van al carrito con ese ID.
- Extras (`EXTRA_RULES`): salsas de pastas, adicionales de ensaladas y tablas, crema en cafés, recargo de dulce de leche. Se eligen **en la comanda**, por línea, con un `<select>`. Suman `precio_extra × cantidad`. Aparecen en el mensaje de WhatsApp como `+ Salsa fileto ($6.000)`.

## Comanda

- `cart` y `cartExtras` se guardan en `sessionStorage` (sobreviven recarga, no otra pestaña).
- Total: suma si todos los productos tienen precio; si no, "A confirmar".
- Modos: Retiro (pide nombre), Delivery (nombre + dirección), Mesa (ver `qr-tables.md`).
- En ≤1020 px la comanda es una hoja inferior: se abre con el dock, se cierra con el fondo oscuro, Escape o al enviar.
- El mensaje de WhatsApp incluye Nº de comanda, modo, nombre, dirección, ítems con subtotales, extras, aclaraciones y total.

## Cómo probar

`tests/qa.cjs` secciones 1–3 (ver `testing.md`).

## Riesgos / pendiente

- "Servicio de mesa: $3.000" y "10% en efectivo" están hardcodeados en HTML y en `matchLocalIntent`: si cambian, actualizar ambos.
- El precio en WhatsApp lo arma el navegador: el restaurante debe confirmar precios al recibir el pedido (no hay validación de servidor; es by design, no hay pago online).
