#!/usr/bin/env bash
# Profil-Build eines Commits (oder des Arbeitsbaums) für Vorher-/Nachher-Messungen:
#
#   werkzeuge/leistung/bauen.sh <name> [<commit>]    # → werkzeuge/leistung/ergebnis/apps/<name>
#
# Profil-Build: derselbe Build wie ausgeliefert, dazu Sourcemaps ohne Verweis im Code (`--sourcemap hidden`, die
# Skripte bleiben byte-gleich); die Messung ordnet Profile und Bundle über die Maps den Quelldateien zu. Der
# Auslieferungs-Build (packages/app/dist) bleibt unberührt.
# Mit Commit: `git archive` in einen Temp-Ordner (node_modules des Arbeitsbaums verlinkt). Ohne Commit: der Arbeitsbaum. Danach mit
#   node werkzeuge/leistung/messen.mjs --app vorher=werkzeuge/leistung/ergebnis/apps/vorher --app nachher=…
# abwechselnd messen. Auf dem Rechenserver: Ordner mit `--server` dorthin kopieren (/tmp/drachen/leistung-apps/<name>).
set -euo pipefail
wurzel="$(cd "$(dirname "$0")/../.." && pwd)"
name="${1:?Name fehlt}"
stand="${2:-}"
server=0
[[ "${3:-}" == "--server" || "${2:-}" == "--server" ]] && server=1
[[ "$stand" == "--server" ]] && stand=""
ziel="$wurzel/werkzeuge/leistung/ergebnis/apps/$name"
mkdir -p "$(dirname "$ziel")"
rm -rf "$ziel"
if [[ -n "$stand" ]]; then
  tmp="$(mktemp -d /tmp/leistung-bau-XXXXXX)"
  trap 'rm -rf "$tmp"' EXIT
  git -C "$wurzel" archive "$stand" | tar -x -C "$tmp"
  # node_modules des Arbeitsbaums, aber die eigenen Pakete (@drachen/…) aus dem Commit: ein verlinktes node_modules
  # zeigte über seine relativen Links auf die Pakete des Arbeitsbaums
  mkdir -p "$tmp/node_modules/@drachen"
  for e in "$wurzel/node_modules"/* "$wurzel/node_modules"/.bin; do
    [[ "$(basename "$e")" == "@drachen" ]] || ln -s "$e" "$tmp/node_modules/"
  done
  for p in "$tmp"/packages/*; do ln -s "$p" "$tmp/node_modules/@drachen/$(basename "$p")"; done
  for p in kern darstellung app; do
    [[ -d "$wurzel/packages/$p/node_modules" ]] && ln -s "$wurzel/packages/$p/node_modules" "$tmp/packages/$p/node_modules"
  done
  app="$tmp/packages/app"
else
  app="$wurzel/packages/app"
fi
(cd "$app" && npx vite build --outDir "$ziel" --emptyOutDir --sourcemap hidden --logLevel error)
echo "gebaut: $ziel"
if [[ $server == 1 ]]; then
  host="${RECHEN_HOST:-$(sed -n 's/^RECHEN_HOST=//p' "$wurzel/.env" 2>/dev/null | head -1)}"
  [[ -n "$host" ]] || { echo "RECHEN_HOST fehlt" >&2; exit 2; }
  ssh -o BatchMode=yes "$host" "mkdir -p /tmp/drachen/leistung-apps && rm -rf /tmp/drachen/leistung-apps/$name"
  rsync -a "$ziel/" "$host:/tmp/drachen/leistung-apps/$name/"
  echo "auf dem Server: /tmp/drachen/leistung-apps/$name"
fi
