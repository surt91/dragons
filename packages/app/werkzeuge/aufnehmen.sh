#!/usr/bin/env bash
# Bildschirmfotos der Raumansichten (headless Chromium mit SwiftShader für WebGL).
#
#   packages/app/werkzeuge/aufnehmen.sh              → Build, Vorschau-Server, alle Standardaufnahmen nach screenshots/
#   packages/app/werkzeuge/aufnehmen.sh "<hash>" name → eine Aufnahme, z. B. "#/stall?demo=ausgebaut" stall
#   OHNE_BUILD=1 …                                   → vorhandenen Build verwenden
#
# Die Aufnahmen nutzen Vorführstände (?demo=…, src/lib/demo.ts) und werden nie gespeichert.
set -euo pipefail
hier="$(cd "$(dirname "$0")/.." && pwd)"
ziel="$hier/screenshots"
port=4187
mkdir -p "$ziel"

if [[ "${OHNE_BUILD:-}" != "1" ]]; then
  (cd "$hier/../.." && npm run -s -w packages/app build >/dev/null)
fi
(cd "$hier" && npx vite preview --host 127.0.0.1 --port "$port" --strictPort >/dev/null 2>&1) &
server=$!
trap 'kill $server 2>/dev/null || true' EXIT
for _ in $(seq 100); do curl -s -o /dev/null "http://127.0.0.1:$port/" && break; sleep 0.1; done

aufnahme() {
  local adresse="$1" name="$2" groesse="${3:-1600,900}"
  local profil
  profil="$(mktemp -d)"
  chromium --headless=new --use-angle=swiftshader --enable-unsafe-swiftshader --hide-scrollbars --no-sandbox \
    --user-data-dir="$profil" --window-size="$groesse" --virtual-time-budget=20000 \
    --screenshot="$profil/bild.png" "http://127.0.0.1:$port/$adresse" 2>/dev/null || true
  # als JPEG ablegen (klein genug fürs Repository)
  python3 -I -c 'import sys; from PIL import Image; Image.open(sys.argv[1]).convert("RGB").save(sys.argv[2], quality=84, optimize=True)' \
    "$profil/bild.png" "$ziel/$name.jpg"
  rm -rf "$profil"
  echo "$ziel/$name.jpg"
}

if [[ $# -ge 2 ]]; then
  aufnahme "$1" "$2" "${3:-1600,900}"
  exit 0
fi

aufnahme "?demo=start#/hof?fenster=einstieg" 01-einstieg
aufnahme "?demo=ausgebaut#/hof" 02-uebersicht
aufnahme "?demo=start&woche=19#/hof" 03-uebersicht-winter
aufnahme "?demo=ausgebaut#/hof?hotspots" 04-uebersicht-hotspots
aufnahme "?demo=start#/stall" 05-stall-start
aufnahme "?demo=ausgebaut&stufen=stall:3#/stall?blick=0.5" 05b-stall-stufe3-mitte
aufnahme "?demo=ausgebaut#/stall" 06-stall-ausgebaut
aufnahme "?demo=ausgebaut#/stall?blick=1" 07-stall-panorama-rechts
aufnahme "?demo=ausgebaut&stufen=stall:2#/stall" 07b-stall-stufe2
aufnahme "?demo=ausgebaut&stufen=stall:1#/stall" 07c-stall-stufe1-voll
aufnahme "?demo=ausgebaut#/box/D3" 08-boxansicht
aufnahme "?demo=ausgebaut#/box/D3?fenster=steckbrief:D3" 09-steckbrief
aufnahme "?demo=schlupf#/box/D3" 08b-boxansicht-nest
aufnahme "?demo=ausgebaut&ruhestand=D5#/box/D5" 08c-boxansicht-wiese
aufnahme "?demo=ausgebaut#/bruthaus" 10-bruthaus-mit-ei
aufnahme "?demo=schlupf#/bruthaus" 11-bruthaus-schluepfling
aufnahme "?demo=ausgebaut#/bruthaus?fenster=ei:D30" 12-ei-fenster
aufnahme "?demo=start#/labor" 13-labor-leer
aufnahme "?demo=ausgebaut#/labor" 14-labor-alle-geraete
aufnahme "?demo=ausgebaut&stufen=labor:1#/labor" 14b-labor-alle-geraete-stufe1
aufnahme "?demo=ausgebaut#/kontor" 15-kontor
aufnahme "?demo=start#/kontor" 15b-kontor-stube
aufnahme "?demo=ausgebaut&stufen=kontor:3#/kontor" 15c-kontor-bibliothek
aufnahme "?demo=ausgebaut#/kontor?fenster=post" 16-kontor-post
aufnahme "?demo=schlupf#/kontor?fenster=brief:wochenbrief" 17-wochenbrief
aufnahme "?demo=ausgebaut#/stadt" 18-stadt
aufnahme "?demo=ausgebaut#/stadt?blick=0.55" 18b-stadt-anschlagbrett
aufnahme "?demo=ausgebaut#/haendlerhof" 18c-haendlerhof
aufnahme "?demo=ausgebaut#/haendlerhof?blick=1" 18d-haendlerhof-rechts
aufnahme "?demo=ausgebaut#/stadt?fenster=haendler" 19-haendler-dialog
aufnahme "?demo=ausgebaut#/stadt?fenster=anschlagbrett" 20-anschlagbrett
aufnahme "?demo=ausgebaut&gold=0#/stadt?fenster=anschlagbrett" 20b-anschlagbrett-leere-truhe
aufnahme "?demo=ausgebaut#/stall?fenster=futterplan:D3" 21-futterplan
aufnahme "?demo=ausgebaut#/hof?fenster=menue" 22-menue
aufnahme "?demo=ausgebaut#/stadt?fenster=minispiel:erster&test=gut&halt=4" 23-minispiel
