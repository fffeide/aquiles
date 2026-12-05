#!/usr/bin/env bash
# Hook "Stop" de Claude Code: avisa a la tele (o a cualquier dispositivo
# suscripto) cada vez que Claude termina una tarea.
#
# Configuración por variables de entorno (ninguna va en el repo):
#   NTFY_TOPIC      Tema de ntfy.sh al que está suscripta la tele. Obligatorio
#                   para usar ntfy. Elegí uno largo y difícil de adivinar.
#   NTFY_SERVER     Opcional. Servidor ntfy propio (por defecto https://ntfy.sh).
#   TV_WEBHOOK_URL  Opcional. URL que recibe un POST JSON {title, message}
#                   (por ejemplo un webhook de Home Assistant).
# Sin ninguna de las dos, el hook no hace nada.

input="$(cat)"

# Si Claude sigue trabajando por otro hook Stop, no avisar dos veces.
if command -v jq >/dev/null 2>&1; then
  [ "$(printf '%s' "$input" | jq -r '.stop_hook_active // false')" = "true" ] && exit 0
  transcript="$(printf '%s' "$input" | jq -r '.transcript_path // empty')"
fi

[ -z "${NTFY_TOPIC:-}" ] && [ -z "${TV_WEBHOOK_URL:-}" ] && exit 0

repo="$(basename "${CLAUDE_PROJECT_DIR:-$PWD}")"
title="Claude terminó ✅"
message="Tarea lista en ${repo}"

# Primer renglón de la última respuesta de Claude, si se puede leer.
if [ -n "${transcript:-}" ] && [ -f "$transcript" ] && command -v jq >/dev/null 2>&1; then
  last="$(tail -n 200 "$transcript" \
    | jq -r 'select(.type=="assistant") | .message.content[]? | select(.type=="text") | .text' 2>/dev/null \
    | grep -v '^[[:space:]]*$' | tail -n 1 | cut -c1-180)"
  [ -n "$last" ] && message="${repo}: ${last}"
fi

(
  if [ -n "${NTFY_TOPIC:-}" ] && command -v jq >/dev/null 2>&1; then
    # Publicación en JSON para que los acentos y emojis lleguen bien.
    jq -n --arg topic "$NTFY_TOPIC" --arg t "$title" --arg m "$message" \
      '{topic:$topic, title:$t, message:$m, priority:5, tags:["tv","white_check_mark"]}' \
      | curl -s -m 10 -o /dev/null --data-binary @- "${NTFY_SERVER:-https://ntfy.sh}"
  fi
  if [ -n "${TV_WEBHOOK_URL:-}" ] && command -v jq >/dev/null 2>&1; then
    jq -n --arg t "$title" --arg m "$message" '{title:$t, message:$m}' \
      | curl -s -m 10 -o /dev/null -H 'Content-Type: application/json' \
          --data-binary @- "$TV_WEBHOOK_URL"
  fi
) >/dev/null 2>&1 &

exit 0
