# Asistente de IA

## Estado (2026-12-05)

| Qué | Estado |
|---|---|
| Código frontend (`sendAssistant`, l. 1043) | Verificado en navegador contra el Worker local con Gemini **simulado** |
| Intenciones locales (reservas, horario, dirección, pagos) | Verificado: responden sin llamar a la API (antes nunca matcheaban por un doble escape) |
| Endpoint `/api/assistant` (validación, cuota, filtrado de IDs) | Verificado en harness local |
| Llamada real a Gemini | **NO verificada.** Desde este entorno no hay salida a la API ni acceso al secreto. Ver "Prueba real controlada". |
| Modelo `gemini-3.5-flash-lite` | **No verificado** contra la documentación actual de Google |

## Flujo

1. Usuario escribe o toca un chip sugerido (el chip solo completa el input; enviar es explícito).
2. `matchLocalIntent` (frontend): si es reserva/horario/dirección/pago, responde local. 0 tokens, sin cookie.
3. Si no, se consulta a la IA directamente. No se pide aceptar nada antes. Al entrar se muestra un aviso chico con **Aceptar** / **Rechazar** (`localStorage.aq_cookie_choice`; "Cookies" en el pie lo vuelve a abrir). Con "Rechazar" el pedido lleva `cookies:false`: el Worker no guarda la cookie `aq_ai_session` (y borra la que hubiera); el cupo queda en el contador de la pestaña (4) y en el límite diario por IP (40, KV).
4. `POST /api/assistant {message, cookies}` (`cookies:false` si el usuario rechazó).
   - Prompt (`SYSTEM_BASE` en `worker/worker.js`): sin saludos, una o dos oraciones (≤180 caracteres), sin repetir precios ni explicar la web, con dos ejemplos de tono. Como respaldo, `stripGreeting` saca un "Hola"/"Buenas" inicial si el modelo lo agrega igual.
   - La web muestra debajo cada producto sugerido con precio y "+ Agregar" (o una opción por variante); se suma a la comanda sin moverse de lugar.
5. Worker: método POST, `Origin` igual al propio (si viene), secreto presente, cuerpo ≤ 2 KB, JSON válido, `message` recortado a 240 chars, no vacío.
6. Lee la cookie de cuota; si ya hay 4 → 429.
6. `findRelevantMenu` (l. 49): normaliza, detecta intenciones por regex → categorías preferidas, puntúa productos por términos, devuelve **máx. 8** con `id, name, category, price` (+ `description` solo si la pregunta pide ingredientes/alérgenos).
7. **Si no hay coincidencias: responde sin llamar a Gemini y sin consumir cuota.**
7b. Límites del servidor por IP y por día (KV `AI_LIMITS`, ver `backend.md`) → 429 si se pasan.
8. Llama a Gemini: `systemInstruction` (reglas + productos encontrados), un solo turno de usuario (sin historial), `temperature 0.3`, `maxOutputTokens 120`, salida JSON con schema `{r, ids, act}`.
9. Incrementa la cuota solo si Gemini respondió OK. Loguea uso de tokens (`aquiles_gemini_usage` en los logs del Worker).
10. Filtra `ids` a los que existen en la carta (máx. 4), `act` a `none|reserva|delivery`, `reply` a 260 chars.
11. Frontend: escribe la respuesta con `textContent` y agrega botones de producto (scroll al producto) y, si `act=reserva`, "Reservar por WhatsApp".

## Consumo

Contexto enviado medido en el harness: ~2.900–3.300 caracteres por consulta (≈ 800–1.000 tokens de entrada) + ≤120 de salida. Coincide con los ~777 tokens observados antes. Sin memoria, sin audio (decisión de diseño).

Reducción posible sin cambiar el comportamiento: el `SYSTEM_BASE` (~1.400 chars) se repite en cada consulta; se puede acortar redacción. No lo toqué: cambia el prompt y requiere re-validar respuestas con consultas reales.

## Prueba real controlada (pendiente, 1 a 3 consultas)

Después de publicar el Worker corregido:

1. Abrir `https://<dominio>` en una ventana de incógnito.
2. Preguntar: "¿Qué tienen para compartir?". Esperado: respuesta breve con productos reales y 1–4 botones de producto.
3. Si falla, el chat muestra un mensaje genérico con el código (ej. "(404)" suele ser modelo inexistente, "(400)" clave inválida). El detalle completo queda en los logs como `aquiles_gemini_error`.
4. Revisar en Cloudflare → Workers → aquiles → Logs la línea `aquiles_gemini_usage` (tokens reales).
5. Preguntar "¿Tienen algo sin TACC?" y verificar que no garantice aptitud.

## Pendiente

- Enlaces dentro del texto: hoy los productos son botones debajo de la respuesta; el pedido original es que los nombres en el texto sean clicables. No implementado.
- Botón de producto: hace scroll al `data-add` pero si el grupo de la carta está cerrado o la franja no lo muestra, no lo encuentra (no pasa nada). Ver backlog.
- La cookie sola es evadible; por eso existe el límite por IP/día en KV (ver `security.md`, S1).
