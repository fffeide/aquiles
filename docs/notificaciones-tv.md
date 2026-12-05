# Aviso en la tele cuando Claude termina una tarea

Cada vez que Claude Code termina de responder, el hook `Stop`
(`.claude/settings.json` → `.claude/hooks/notify-tv.sh`) manda una
notificación con sonido. El texto es el nombre del repo y el último
renglón de la respuesta de Claude.

## Cómo viaja el aviso

```
Claude (nube) ──POST──▶ ntfy.sh/<tema> ──▶ app ntfy en la Android/Google TV (sonido + aviso)
                     └▶ TV_WEBHOOK_URL (opcional, p. ej. Home Assistant)
```

Las sesiones de Claude corren en la nube y no ven la red de tu casa, por eso
el aviso pasa por ntfy.sh (gratis, sin cuenta).

## Variables (en el entorno de Claude, no en el repo)

| Variable | Para qué |
|---|---|
| `NTFY_TOPIC` | Tema de ntfy al que está suscripta la tele. Largo y difícil de adivinar: quien lo sepa puede leer los avisos. |
| `NTFY_SERVER` | Opcional, si usás un servidor ntfy propio. |
| `TV_WEBHOOK_URL` | Opcional. Recibe `POST {"title","message"}` en JSON. |

El entorno además tiene que permitir el host `ntfy.sh`.
Sin `NTFY_TOPIC` ni `TV_WEBHOOK_URL` el hook no hace nada.

## Opción A: app ntfy directo en la tele (la más simple)

1. En la Android/Google TV, instalá **ntfy** desde Google Play
   (si no aparece, instalá el APK de F-Droid con "Downloader").
2. Abrí ntfy → **+** → escribí el mismo tema que `NTFY_TOPIC` → Suscribirse.
3. En el tema: Configuración → Notificaciones → prioridad **Urgente/Alta**
   con sonido. En Ajustes de la tele, permitile a ntfy mostrar notificaciones.
4. Probá desde cualquier compu:
   `curl -d "Prueba" ntfy.sh/<tu-tema>`

Ojo: algunas Google TV no muestran ventanitas de apps de terceros
(solo suena y queda en el panel de notificaciones). Si querés un cartel
grande encima de lo que estás viendo, usá la opción B.

## Opción B: cartel sobre la imagen con Home Assistant

1. En la tele instalá **Notifications for Android TV / Fire TV**
   (o **PiPup**).
2. En Home Assistant agregá la integración *Notifications for Android TV*
   con la IP de la tele.
3. Suscribí Home Assistant al tema de ntfy (integración *ntfy*) o creá
   una automatización con disparador **webhook** expuesta por Nabu Casa y
   poné esa URL en `TV_WEBHOOK_URL`. Acción de la automatización:

```yaml
action: notify.android_tv_living   # el nombre de tu tele
data:
  title: "{{ trigger.json.title }}"
  message: "{{ trigger.json.message }}"
  data:
    duration: 8
    position: top-right
```

## Apagarlo

Borrá `NTFY_TOPIC` / `TV_WEBHOOK_URL` del entorno, o sacá el bloque `Stop`
de `.claude/settings.json`.
