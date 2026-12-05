# Venta y transferencia del sitio a Aquiles

Documento de trabajo para Fede (Tábora). Los montos quedan en blanco a propósito: los definís vos.

---

## 0. Antes de ofrecerlo: checklist de "listo para vender"

No mostrar ni cobrar nada hasta que esto esté en verde:

- [ ] Publicada la última versión (`dist/worker.js` con el check verde de GitHub).
- [ ] KV `AI_LIMITS` conectado (`/api/health` dice `"aiLimitsBound": true`).
- [ ] 3 consultas reales a la IA respondidas bien (incluida "¿tienen algo sin TACC?").
- [ ] Probado en un iPhone y un Android reales: carta, comanda por WhatsApp, modo mesa con un QR, asistente.
- [ ] Precios de la carta revisados **con el restaurante** (son de ellos, no nuestros).
- [ ] Logs y Traces activados, y un monitor de uptime sobre `/api/health`.
- [ ] El restaurante confirmó que puede usar las 3 fotos del local (parecen de Google o de prensa; ver sección 6).

---

## 1. Qué se vende (alcance)

| Incluido | Detalle |
|---|---|
| Sitio web | Carta completa por franja horaria (desayuno, almuerzo, merienda, cena), buscador sin acentos, destacados con foto |
| Pedido por WhatsApp | Comanda con extras/salsas, delivery o retiro, mensaje armado listo para enviar |
| Modo mesa | 30 QR (uno por mesa); el cliente arma su pedido y se lo muestra al mozo. No manda nada por WhatsApp |
| Asistente con IA | Responde sobre la carta, horarios, dirección, reservas y pagos. Aviso de cookie, 4 consultas cada 12 h por persona y límites diarios para acotar el gasto |
| Galería del local | 3 fotos (salón, luces, esquina) |
| Técnico | Seguridad (CSP, límites), monitoreo de errores, chequeo de salud, pruebas automáticas, documentación completa (`docs/`) |

**No incluido** (dejarlo por escrito): pagos online, reservas con calendario, panel para que el restaurante edite la carta solo, fotos profesionales, gestión de redes sociales, carga de nuevos productos después de la entrega (salvo dentro del mantenimiento).

> Punto clave para la conversación: **hoy, cambiar un precio requiere tocar código**. O se incluye en un mantenimiento mensual, o se cotiza aparte un panel de edición. Conviene decidirlo antes de la reunión.

---

## 2. Dos modelos de venta

| | A. Llave en mano (el restaurante es dueño de todo) | B. Servicio administrado (Tábora lo opera) |
|---|---|---|
| Cuentas | Cloudflare, Google (Gemini) y dominio **a nombre del restaurante** | Quedan en la cuenta de Tábora |
| Dominio | Propio, por ejemplo `aquiles.com.ar` (lo registra el restaurante en NIC Argentina) | `aquiles.tabora.ar` o el propio del restaurante |
| Costos de servicios | Los paga el restaurante directo | Incluidos en el abono |
| Cambios de carta | Abono de mantenimiento opcional | Incluidos en el abono (por ejemplo, hasta N cambios por mes) |
| Precio | Pago único `$______` + mantenimiento opcional `$______/mes` | Implementación `$______` + abono `$______/mes` |
| Riesgo para vos | Menor: si no pagan el mantenimiento, no hay obligación | Responsabilidad continua por caídas y costos de IA |

Recomendación: **A con mantenimiento mensual.** El restaurante queda dueño de su sitio y de sus datos (más fácil de vender), y vos cobrás un ingreso recurrente por los cambios de carta, que van a ser frecuentes.

Forma de pago sugerida: 50 % al aceptar, 50 % contra la entrega y la firma del acta de aceptación (sección 5). La propiedad del código se transfiere con el pago total.

---

## 3. Costos de funcionamiento (para explicarle al restaurante)

| Servicio | Plan | Límites relevantes | Costo |
|---|---|---|---|
| Cloudflare Workers | Gratis | 100.000 pedidos/día, 10 ms de CPU por pedido (el sitio usa 0,4–1,4 ms) | $0 |
| Cloudflare KV | Gratis | 1.000 escrituras/día. Cada consulta de IA usa 2, y el tope diario es 400 consultas (800 escrituras) | $0 |
| Gemini (Google) | Pago por uso | ~1.000 tokens de entrada + ≤120 de salida por consulta; máximo 400 consultas/día por diseño | Ver precio vigente en ai.google.dev/pricing. El tope diario limita el gasto máximo del mes |
| Dominio propio | Anual | — | Tarifa vigente de NIC Argentina |

Fuentes de los límites de Cloudflare: developers.cloudflare.com/workers/platform/limits y developers.cloudflare.com/kv/platform/pricing (consultadas el 2026-12-05).

Sobre Gemini gratis vs. pago: el nivel gratuito tiene cupos bajos (es la causa típica de "la IA no anda" en horas pico) y, según los términos de Google, el contenido puede usarse para mejorar sus productos. **Recomendación: activar facturación en la cuenta de Google del restaurante.** Verificar los términos vigentes al momento de la venta.

---

## 4. Transferencia paso a paso (modelo A)

**Regla de oro: ninguna clave viaja por WhatsApp ni por mail.** Cada clave la crea el restaurante en su cuenta, o la cargás vos con ellos al lado, directo en Cloudflare.

### 4.1 El restaurante crea sus cuentas (con un mail del negocio, no personal de un empleado)
1. Cuenta de Cloudflare. Te invita como miembro: Manage Account → Members → rol con permisos de Workers.
2. Cuenta de Google → Google AI Studio → crea una API key de Gemini y activa la facturación.
3. Dominio propio (opcional pero recomendado), con los DNS en su Cloudflare.
4. (Opcional) cuenta de GitHub, para transferirle el repositorio: Settings → Transfer ownership. Si no, se le entrega un ZIP del repo.

### 4.2 Montar el sitio en la cuenta del restaurante
1. Workers & Pages → Create → Worker `aquiles` → pegar `dist/worker.js` (del commit en verde) → Deploy.
2. Storage → KV → crear el namespace `aquiles-ai-sessions` → en el Worker: Bindings → KV → `AI_LIMITS`.
3. Settings → Variables and Secrets:
   - Secret `GEMINI_API_KEY`: **la pega el restaurante** con su clave.
   - Secret `SESSION_SECRET`: texto largo aleatorio.
   - Variable `SITE_URL`: `https://<dominio-del-restaurante>`. Corrige el dominio en canonical, robots, sitemap y datos estructurados sin tocar código.
4. Settings → Domains & Routes → Custom domain → el dominio del restaurante.
5. Settings → Observability → Logs y Traces activados.
6. Verificar: `/api/health` → `ok: true`. Recorrer el sitio en el celular. Hacer 1 consulta a la IA.

### 4.3 QR de las mesas (¡ojo!)
Los QR apuntan al dominio desde el que se imprimen (`<dominio>/?mesa=NN`). **Imprimir los QR recién después de tener el dominio definitivo**, desde el sitio ya en ese dominio: abrir la hoja de QR del sitio e imprimir en A4. Si ya hay QR impresos con `aquiles.tabora.ar`, mantener ese dominio redirigiendo al nuevo hasta reemplazarlos.

### 4.4 Cierre en tu cuenta
1. Dejar `aquiles.tabora.ar` redirigiendo al dominio nuevo durante un tiempo acordado (por ejemplo 3 meses).
2. **Borrar o rotar tu propia `GEMINI_API_KEY`** y cualquier otra clave usada durante el desarrollo.
3. Después de ese plazo, eliminar el Worker de tu cuenta.
4. Si no hay mantenimiento: el restaurante te quita como miembro de su Cloudflare. Si hay mantenimiento: seguís como miembro con el mínimo permiso necesario.

### 4.5 Qué se entrega
- Código fuente (repo o ZIP), con `docs/` completa.
- Este documento y `docs/estabilidad.md` (cómo publicar cambios sin romper nada).
- Hoja de QR impresa (30 mesas).
- 30 minutos de capacitación: cómo ver si el sitio está bien (`/api/health`), dónde mirar errores, cómo pedir un cambio.

---

## 5. Acta de aceptación (la firma el restaurante al recibir)

- [ ] El sitio carga en su dominio desde un celular.
- [ ] La carta y los precios son correctos.
- [ ] Un pedido de prueba llega por WhatsApp al número correcto (delivery: 11 6446-4100).
- [ ] El QR de una mesa abre el modo mesa con el número correcto.
- [ ] El asistente responde una consulta de la carta.
- [ ] Recibieron las credenciales de **sus** cuentas (no las tuyas) y el código.

Desde la firma corre la **garantía** (sugerido: 30 días de corrección de errores sin costo). Los cambios de contenido no entran en la garantía.

---

## 6. Puntos legales a dejar por escrito

No es asesoramiento legal; para un contrato formal conviene que lo revise un abogado.

- **Propiedad**: el código pasa al restaurante con el pago total. Vos conservás el derecho a mostrarlo en tu portfolio (el sitio dice "Sitio por Tábora" al pie; acordar si queda).
- **Fotos**:
  - Las de los platos son de Unsplash, con licencia que permite uso comercial.
  - Las 3 del local tienen origen sin confirmar (miniaturas descargadas) y muestran **personas reconocibles**. El restaurante debe confirmar que tiene derecho a usarlas o reemplazarlas por fotos propias. Recomendación: una sesión de fotos propia, con mejor resolución.
- **Contenido**: precios, horarios, alérgenos y descripciones son responsabilidad del restaurante.
- **IA**: es orientativa. No garantiza ausencia de TACC ni contaminación cruzada (el sistema ya está instruido para no hacerlo). El restaurante acepta que puede equivocarse.
- **Datos personales**: el sitio no guarda datos de clientes. Los pedidos viajan por WhatsApp desde el teléfono del cliente. La IA usa una cookie técnica que solo cuenta consultas, con aviso previo, y no guarda conversaciones.
- **Costos de terceros** (Google, dominio): a cargo del restaurante en el modelo A.
- **Mantenimiento**: alcance (por ejemplo, N cambios de carta por mes), tiempo de respuesta ante caídas (por ejemplo, 24 h hábiles) y precio.

---

## 7. Guion corto para la reunión

1. Abrirlo en **su** celular con un QR de mesa: modo mesa, armar un pedido y mostrarlo como al mozo.
2. Cambiar a delivery y mandar un pedido de prueba por WhatsApp.
3. Preguntarle a la IA "¿qué me recomendás para compartir?" y tocar el producto sugerido.
4. Mostrar que cambia la carta según la hora (desayuno/almuerzo/merienda/cena).
5. Recién ahí: los dos modelos (sección 2) y los costos (sección 3).
6. Llevar impresa el acta (sección 5) y la lista de lo no incluido (sección 1).
