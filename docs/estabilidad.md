# Estabilidad: por qué se caían la carta y la IA, y qué se cambió

## Causas encontradas

| # | Causa | Efecto | Solución |
|---|---|---|---|
| 1 | Todo el JavaScript de la página está en un solo bloque. Un error de sintaxis (como la comilla sin cerrar en `pulse()`) apaga **todo**: carta, comanda, asistente y modo mesa. El historial de git muestra varios "fix de inicialización del menú" seguidos. | Carta en blanco | El build ahora **compila cada `<script>` antes de generar el Worker** y se cancela si hay un error. Probado: con el `index.html` de producción, el build se niega. |
| 2 | Los cambios se publicaban pegando el código a mano en el panel, sin pruebas. | Cualquier error llegaba directo a producción | GitHub Actions (`.github/workflows/check.yml`) corre build + QA completo en cada push. **Regla: solo se publica un `dist/worker.js` cuyo commit está en verde.** |
| 3 | El Worker leía la carta con un `throw` a nivel de módulo: si `var MENU` dejaba de estar en una sola línea (por ejemplo, al formatear el archivo), **se caía el sitio entero**, no solo la IA. | Error de Cloudflare en todo el sitio | Ahora un error de la carta solo deshabilita la IA y queda registrado (`aquiles_menu_error`). El build también valida la carta (JSON válido, IDs únicos). |
| 4 | Gemini responde 429/503 cuando está saturado o se supera el cupo, sobre todo en el nivel gratuito. | "La IA no anda" a ratos | Un reintento automático y un mensaje claro ("mucha demanda"). El modelo se puede cambiar sin tocar código con la variable `GEMINI_MODEL`. |
| 5 | KV acepta 1 escritura por segundo por clave. El contador diario global fallaba si entraban dos consultas juntas. | Error 500 en la IA | Los fallos de KV nunca rompen la respuesta: se registran y se sigue. |
| 6 | Las fotos de la galería se cargaban desde `raw.githubusercontent.com` (rama `main`). | Galería vacía si cambia el repo | Las fotos van embebidas en el Worker y se sirven desde `/fotos/`. |
| 7 | Sin visibilidad: no había forma de saber cuándo fallaba algo en el celular de un cliente. | Fallas silenciosas | Los errores de JavaScript de los navegadores se reportan a `/api/log` y quedan en Workers Logs (`aquiles_client_error`). |

Además: si a pesar de todo la carta no se carga, ahora aparece un aviso con el teléfono en vez de una página en blanco.

## Uso de CPU

Plan gratuito de Workers: 10 ms de CPU por pedido. Medido en local: página 0,4 ms, foto 0,15 ms, consulta de IA 1,4 ms (sin contar la espera a Gemini, que no consume CPU).

## Monitoreo recomendado

1. **Uptime**: un monitor gratuito (por ejemplo UptimeRobot o Better Stack) que consulte cada 5 minutos `https://<dominio>/api/health` y avise por mail/WhatsApp si no devuelve 200. Ese endpoint no llama a Gemini ni gasta cuota. Devuelve `ok`, cantidad de categorías, si la IA está configurada, si el KV está conectado y el modelo.
2. **Logs**: Workers & Pages → aquiles → Logs. Buscar:
   - `aquiles_client_error`: errores de JavaScript en celulares de clientes.
   - `aquiles_gemini_error`: fallas de Gemini (el `status` dice por qué: 404 modelo, 400 clave, 429 cupo).
   - `aquiles_menu_error`, `aquiles_kv_error`, `aquiles_unhandled`.
3. Activar **Logs y Traces** en Settings → Observability.

## Proceso para cualquier cambio (menú, precios, textos)

1. Editar `index.html` (la carta está en `var MENU = [...]`, **en una sola línea**).
2. `node scripts/build-worker.mjs`: si dice "BUILD CANCELADO", corregir lo que indica.
3. Commit y push. Esperar el check verde en GitHub.
4. Recién ahí pegar `dist/worker.js` en Cloudflare (o publicar con Wrangler).
5. Abrir `/api/health` y el sitio en el celular.
