#!/usr/bin/env bash
# Bildschirmfotos und Rauchtest der Spike-Seite. Startet einen lokalen HTTP-Server (ES-Module und
# Alpha-Masken für den Treffertest brauchen HTTP statt file://).
#   ./aufnehmen.sh                      → alle Standardaufnahmen als JPEG nach bilder/
#   ./aufnehmen.sh "<query>" ziel.jpg   → eine Aufnahme (z. B. "raum=labor&vorgabe=ausgebaut")
#   ./aufnehmen.sh --selbsttest         → Interaktionstest (Hover, Klick, Kauf, Futter, Scrollen)
# Fenstergröße 1648 × 1020 = Gehäuse in Originalgröße (Bühne 1600 × 900 plus Rahmen und Leiste).
set -euo pipefail
hier="$(cd "$(dirname "$0")" && pwd)"
port=8731
python3 -m http.server "$port" --bind 127.0.0.1 --directory "$hier" >/dev/null 2>&1 &
server=$!
tmp="$(mktemp -d)"
trap 'kill $server 2>/dev/null; rm -rf "$tmp"' EXIT
for _ in $(seq 50); do curl -s -o /dev/null "http://127.0.0.1:$port/index.html" && break; sleep 0.1; done

chrom() {
  chromium --headless=new --hide-scrollbars --no-sandbox --enable-logging=stderr --v=0 "$@" 2>&1
}

aufnahme() {
  chrom --window-size="${3:-1648},${4:-1020}" --virtual-time-budget=8000 --screenshot="$tmp/bild.png" \
    "http://127.0.0.1:$port/index.html?$1" | grep -iE "CONSOLE|Uncaught" || true
  python3 -I -c 'import sys; from PIL import Image; Image.open(sys.argv[1]).convert("RGB").save(sys.argv[2], quality=78, optimize=True)' \
    "$tmp/bild.png" "$2"
  echo "$2"
}

selbsttest() {
  for q in "selbsttest=1" "selbsttest=1&stall=3"; do
    echo "== $q"
    chrom --window-size=1648,1020 --virtual-time-budget=15000 --dump-dom "http://127.0.0.1:$port/index.html?$q" \
      | grep -oE "SELBSTTEST .*|Uncaught.*" | sed 's/", source.*//'
  done
}

if [ "${1:-}" = "--selbsttest" ]; then
  selbsttest
  exit 0
fi
if [ $# -ge 2 ]; then
  aufnahme "$@"
  exit 0
fi

b="$hier/bilder"
aufnahme "raum=hof&vorgabe=anfang" "$b/hof-anfang.jpg"
aufnahme "raum=hof&vorgabe=ausgebaut&hover=stall" "$b/hof-ausgebaut.jpg"
aufnahme "raum=hof&vorgabe=ausgebaut&jahreszeit=herbst" "$b/hof-herbst.jpg"
aufnahme "raum=hof&vorgabe=ausgebaut&jahreszeit=winter" "$b/hof-winter.jpg"
aufnahme "raum=labor&vorgabe=anfang&geraete=keine" "$b/labor-leer.jpg"
aufnahme "raum=labor&vorgabe=anfang&hover=frei-schierlampe" "$b/labor-anfang.jpg"
aufnahme "raum=labor&vorgabe=ausgebaut&hover=pigmentprisma" "$b/labor-voll.jpg"
aufnahme "raum=labor&vorgabe=ausgebaut&labor=1&hover=tieraerztin" "$b/labor-voll-stufe1.jpg"
aufnahme "raum=labor&vorgabe=ausgebaut&dialog=geraet:messstand" "$b/labor-dialog.jpg"
aufnahme "raum=stall&vorgabe=anfang&hover=drache-0" "$b/stall-stufe1.jpg"
aufnahme "raum=stall&vorgabe=ausgebaut&stall=2&hover=trog-1" "$b/stall-stufe2.jpg"
aufnahme "raum=stall&vorgabe=ausgebaut&blick=0" "$b/stall-stufe3-links.jpg"
aufnahme "raum=stall&vorgabe=ausgebaut&blick=1&hover=drache-4" "$b/stall-stufe3-rechts.jpg"
aufnahme "raum=stall&vorgabe=ausgebaut&stall=2&debug=1" "$b/debug-panel.jpg" 1980 1020
aufnahme "raum=stall&vorgabe=ausgebaut&stall=2&ohne=licht,schatten,angleichen" "$b/stall-ohne-angleichung.jpg"
aufnahme "raum=stall&vorgabe=ausgebaut&blick=0&masken=1&hotspots=1" "$b/stall-masken.jpg"
selbsttest
