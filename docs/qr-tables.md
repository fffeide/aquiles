# Mesas por QR

## Estado

Verificado en navegador (harness local): `?mesa=<código de la mesa 7>` → "Mesa 07", ayuda "Estás en la mesa — Cuando termines de elegir, avisale al mozo y mostrale esta comanda para confirmar tu pedido.", dock "Mostrar comanda al mozo", sin nombre/dirección/aclaraciones/total/botón de WhatsApp/selector retiro-delivery. **Pendiente:** escanear un QR impreso real contra producción.

## Formato del QR (no cambiar sin reimprimir)

```
https://<dominio>/?mesa=XXXX      XXXX = código aleatorio de 4 dígitos de esa mesa
```

- Los códigos están en `CONFIG.mesas` (al principio del script de `index.html`): `{"código": número de mesa}`, 30 mesas.
- El QR lleva el **código**, no el número de mesa: así no se puede pasar a la mesa de otro cambiando un número en el link (`?mesa=7` no hace nada).
- Si se cambia el código de una mesa, hay que reimprimir **solo** ese QR. Para agregar una mesa, sumar una entrada nueva con un código de 4 dígitos que no exista.

## Hoja para imprimir

`https://<dominio>/?imprimir-qr=1`: 30 tarjetas de mesa de 97 × 138 mm, 4 por hoja A4 (8 hojas). Tarjeta oscura con filete dorado: "Carta digital", "Aquiles / es tu lugar", QR de 58 mm sobre fondo crema, "Escaneá con la cámara · Mirá la carta, armá tu pedido y avisale al mozo", "Mesa NN", el dominio y el código. Botón "Imprimir" arriba (no se imprime). **Al imprimir: "Gráficos de fondo" activado y escala 100%.**

- La imagen del QR sale de `api.qrserver.com` en **SVG** (vector, nítido a cualquier tamaño; servicio externo: se le envía la URL de la mesa, sin datos personales).
- La URL base sale de `location.origin + location.pathname`: **imprimir siempre desde el dominio definitivo**, porque los QR quedan atados a ese dominio.

## Interpretación

- Solo 4 dígitos que existan en `CONFIG.mesas` activan el modo mesa.
- Cualquier otra cosa (`7`, `07`, `0000`, `abc`) → modo normal (retiro).
- El modo mesa no se guarda: depende del parámetro en la URL.

## Flujo

Escanear → carta → agregar → ver comanda (dock "Mostrar comanda al mozo") → avisar al mozo → el personal confirma y carga. **No se envía nada a WhatsApp ni a ningún servidor.** La comanda no tiene número (no hay base de datos que lo respalde).

## Riesgos

- El código es una etiqueta, no una contraseña: quien estuvo sentado en una mesa conoce su código. Alcanza para este flujo porque el mozo confirma cada pedido en la mesa.
