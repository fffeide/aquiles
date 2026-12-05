# Mesas por QR

## Estado

Verificado en navegador (harness local): `?mesa=7` → "Mesa 07", ayuda "Llamá al mozo y mostrá esta comanda para confirmar tu pedido.", dock "Mostrar comanda al mozo", sin nombre/dirección/aclaraciones/total/botón de WhatsApp/selector retiro-delivery. **Pendiente:** escanear un QR impreso real contra producción.

## Formato del QR (no cambiar sin migrar los impresos)

```
https://<dominio>/?mesa=NN      NN = 01..30
```

Generado en `?imprimir-qr=1` (l. 1240): 30 tarjetas en grilla A4 5×6, imagen del QR desde `api.qrserver.com` (servicio externo; la URL de la mesa se le envía a ese tercero; no contiene datos personales). La URL base sale de `location.origin + location.pathname`, así que **imprimir siempre desde `https://<dominio>/?imprimir-qr=1` con el dominio definitivo**: los QR impresos quedan atados a ese dominio.

## Interpretación (l. 1185)

- Acepta 1 o 2 dígitos: `7`, `07`, `30`. Fuera de rango se acota: `0` → 01, `31`/`99` → 30.
- Cualquier otra cosa (`abc`, `007`) → modo normal (retiro).
- El modo mesa no se guarda: depende del parámetro en la URL.

## Flujo

Escanear → carta → agregar → ver comanda (dock "Mostrar comanda al mozo") → llamar al mozo → el personal confirma y carga. **No se envía nada a WhatsApp ni a ningún servidor.**

## Riesgos

- Cualquiera puede escribir `?mesa=5` a mano: es solo una etiqueta visual, no autentica nada. Correcto para este flujo (el mozo confirma).
- El acotado 0→01 / 31→30 puede mostrar una mesa que no es la del cliente si alguien tipea mal; los QR impresos siempre traen 01–30.
