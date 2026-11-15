#!/usr/bin/env bash
# Prüft, ob der Rechenserver erreichbar ist: SSH (Rechnen) und Bildserver (ComfyUI).
#
#   werkzeuge/server-status.sh
#
# Rückgabe 0: beides erreichbar. 1: mindestens eines nicht. 2: Adresse fehlt.
# Adressen: RECHEN_HOST und COMFY_URL aus der Umgebung oder der .env (siehe README).
# Ist der Server aus, den Auftraggeber bitten, ihn einzuschalten.
set -uo pipefail

wurzel="$(cd "$(dirname "$0")/.." && pwd)"

aus_env() {
  local wert="${!1:-}"
  if [[ -z "$wert" && -f "$wurzel/.env" ]]; then
    wert="$(sed -n "s/^$1=//p" "$wurzel/.env" | head -1 | tr -d "\"'")"
  fi
  printf '%s' "$wert"
}

host="$(aus_env RECHEN_HOST)"
comfy="$(aus_env COMFY_URL)"
ergebnis=0

if [[ -z "$host" ]]; then
  echo "Rechnen (SSH):  RECHEN_HOST fehlt in Umgebung und .env"
  ergebnis=2
elif last="$(ssh -o BatchMode=yes -o ConnectTimeout=5 "$host" \
    'echo "$(nproc) Kerne, Last $(cut -d" " -f1 /proc/loadavg), Node $(node -v 2>/dev/null || echo fehlt)"' 2>/dev/null)"; then
  echo "Rechnen (SSH):  erreichbar – $last"
else
  echo "Rechnen (SSH):  NICHT erreichbar"
  ergebnis=1
fi

if [[ -z "$comfy" ]]; then
  echo "Bildserver:     COMFY_URL fehlt in Umgebung und .env"
  ergebnis=2
elif warteschlange="$(curl -fsS --max-time 5 "${comfy%/}/queue" 2>/dev/null)"; then
  laufend="$(grep -o '"queue_running": *\[\]' <<<"$warteschlange" >/dev/null && echo "frei" || echo "beschäftigt")"
  echo "Bildserver:     erreichbar – $laufend"
else
  echo "Bildserver:     NICHT erreichbar"
  [[ $ergebnis -eq 0 ]] && ergebnis=1
fi

exit $ergebnis
