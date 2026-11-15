#!/usr/bin/env bash
# Führt einen Befehl mit dem aktuellen Arbeitsstand auf dem Rechenserver aus.
#
#   werkzeuge/entfernt.sh [--name <ordner>] -- <befehl …>
#
# Beispiel:
#   werkzeuge/entfernt.sh -- node packages/kern/werkzeuge/langzeit-probe.ts --alle --seeds 24 --jahre 15
#
# Der Stand (ohne .git, node_modules, .env, Aufnahmen, Prototypen) wird per rsync nach
# /tmp/drachen/<ordner> kopiert; dort läuft bei geändertem package-lock `npm ci`, dann der
# Befehl mit niedriger Priorität. Die Ausgabe kommt hierher zurück, auf dem Server bleibt
# nichts Dauerhaftes. Adresse: RECHEN_HOST aus der Umgebung oder der .env (siehe README).
set -euo pipefail

wurzel="$(cd "$(dirname "$0")/.." && pwd)"
name="stand"
while [[ $# -gt 0 ]]; do
  case "$1" in
    --name) name="$2"; shift 2 ;;
    --) shift; break ;;
    *) echo "Unbekannter Schalter: $1 (Befehl nach -- angeben)" >&2; exit 2 ;;
  esac
done
[[ $# -gt 0 ]] || { echo "Kein Befehl angegeben." >&2; exit 2; }
[[ "$name" =~ ^[A-Za-z0-9_-]+$ ]] || { echo "Ungültiger Ordnername: $name" >&2; exit 2; }

host="${RECHEN_HOST:-}"
if [[ -z "$host" && -f "$wurzel/.env" ]]; then
  host="$(sed -n 's/^RECHEN_HOST=//p' "$wurzel/.env" | head -1)"
fi
[[ -n "$host" ]] || { echo "RECHEN_HOST fehlt (Umgebung oder .env)." >&2; exit 2; }

ziel="/tmp/drachen/$name"
ssh -o BatchMode=yes "$host" "mkdir -p '$ziel'"
# Was Git ignoriert (Rohbilder, Aufnahmen, Protokolle), bleibt hier: /tmp liegt dort im Arbeitsspeicher.
rsync -a --delete --filter=':- .gitignore' \
  --exclude '.git/' --exclude 'node_modules/' --exclude '.env' --exclude '.vitest/' \
  --exclude 'dist/' --exclude 'screenshots/' --exclude 'aufnahmen/' --exclude 'prototypen/' \
  --exclude '.npm-stand' \
  "$wurzel/" "$host:$ziel/"

befehl="$(printf '%q ' "$@")"
ssh -o BatchMode=yes "$host" "cd '$ziel' \
  && { cmp -s package-lock.json .npm-stand 2>/dev/null || { npm ci --no-audit --no-fund >/dev/null && cp package-lock.json .npm-stand; }; } \
  && nice -n 10 $befehl"
