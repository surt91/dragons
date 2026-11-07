#!/usr/bin/env bash
# Bildschirmfotos und Rauchtest der Spike-Seite. Startet einen lokalen HTTP-Server (ES-Module und
# Alpha-Masken für den Treffertest brauchen HTTP statt file://).
#   ./aufnehmen.sh                      → alle Standardaufnahmen als JPEG nach bilder/
#   ./aufnehmen.sh "<query>" ziel.jpg   → eine Aufnahme (z. B. "raum=labor&vorgabe=ausgebaut")
#   ./aufnehmen.sh --selbsttest         → Interaktionstest (Hover, Klick, Kauf, Futter, Scrollen)
#   ./aufnehmen.sh --vergleich          → Geräte vorher / A in situ / B Projektion je Laborstufe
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

# Vorher/Nachher der Geräte (Nachauftrag): alt | A in situ | B Projektion, je Ausbaustufe ein Vergleichsbild
vergleich() {
  for stufe in 1 2; do
    # volle Aufnahmen je Verfahren nur für Stufe 2 behalten, Stufe 1 nur im Vergleichsbild
    ablage="$hier/bilder"; [ "$stufe" = 1 ] && ablage="$tmp"
    for v in alt insitu projektion; do
      aufnahme "raum=labor&vorgabe=ausgebaut&labor=$stufe&verfahren=$v" "$ablage/labor-voll-stufe$stufe-$v.jpg" >/dev/null
    done
    python3 -I - "$ablage" "$stufe" "$hier/bilder" <<'PY'
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
ordner, stufe, ziel = Path(sys.argv[1]), sys.argv[2], Path(sys.argv[3])
namen = [("alt", "vorher: Sprites, Ellipsenschatten"), ("insitu", "A: in situ gemalt, per Differenzmaske ausgeschnitten"),
         ("projektion", "B: neue Sprites, projizierter Schlag- und Kontaktschatten")]
try:
    schrift = ImageFont.truetype("DejaVuSans.ttf", 22)
except OSError:
    schrift = ImageFont.load_default()
teile = []
for kurz, text in namen:
    b = Image.open(ordner / f"labor-voll-stufe{stufe}-{kurz}.jpg").crop((24, 300, 1624, 924))
    z = ImageDraw.Draw(b)
    z.rectangle([0, 0, 14 * len(text) + 20, 34], fill=(20, 12, 6))
    z.text((10, 5), text, fill=(255, 236, 180), font=schrift)
    teile.append(b)
blatt = Image.new("RGB", (1600, sum(t.height + 6 for t in teile)), (20, 12, 6))
y = 0
for t in teile:
    blatt.paste(t, (0, y)); y += t.height + 6
blatt.resize((1200, round(blatt.height * 0.75))).save(ziel / f"vergleich-labor-stufe{stufe}.jpg", quality=80)
PY
    echo "$hier/bilder/vergleich-labor-stufe$stufe.jpg"
  done
}

if [ "${1:-}" = "--vergleich" ]; then
  vergleich
  exit 0
fi
if [ "${1:-}" = "--selbsttest" ]; then
  vergleich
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
aufnahme "raum=labor&vorgabe=ausgebaut&dialog=geraet:messstand" "$b/labor-dialog.jpg"
aufnahme "raum=stall&vorgabe=anfang&hover=drache-0" "$b/stall-stufe1.jpg"
aufnahme "raum=stall&vorgabe=ausgebaut&stall=2&hover=trog-1" "$b/stall-stufe2.jpg"
aufnahme "raum=stall&vorgabe=ausgebaut&blick=0" "$b/stall-stufe3-links.jpg"
aufnahme "raum=stall&vorgabe=ausgebaut&blick=1&hover=drache-4" "$b/stall-stufe3-rechts.jpg"
aufnahme "raum=stall&vorgabe=ausgebaut&stall=2&debug=1" "$b/debug-panel.jpg" 1980 1020
aufnahme "raum=stall&vorgabe=ausgebaut&stall=2&ohne=licht,schatten,angleichen" "$b/stall-ohne-angleichung.jpg"
aufnahme "raum=stall&vorgabe=ausgebaut&blick=0&masken=1&hotspots=1" "$b/stall-masken.jpg"
vergleich
selbsttest
