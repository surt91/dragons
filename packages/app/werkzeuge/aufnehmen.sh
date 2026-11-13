#!/usr/bin/env bash
# Bildschirmfotos der Raumansichten (headless Chromium mit SwiftShader für WebGL).
#
#   packages/app/werkzeuge/aufnehmen.sh              → Build, Vorschau-Server, alle Standardaufnahmen nach screenshots/
#   packages/app/werkzeuge/aufnehmen.sh "<hash>" name → eine Aufnahme, z. B. "#/stall?demo=ausgebaut" stall
#   OHNE_BUILD=1 …                                   → vorhandenen Build verwenden
#   PORT=4199 …                                      → anderer Port für den Vorschau-Server (Standard 4193)
#
# Die Aufnahmen nutzen Vorführstände (?demo=…, src/lib/demo.ts) und werden nie gespeichert.
set -euo pipefail
hier="$(cd "$(dirname "$0")/.." && pwd)"
ziel="$hier/screenshots"
port="${PORT:-4193}"
mkdir -p "$ziel"

if [[ "${OHNE_BUILD:-}" != "1" ]]; then
  (cd "$hier/../.." && npm run -s -w packages/app build >/dev/null)
fi
# eigene Prozessgruppe, damit beim Ende auch der von npx gestartete Vite-Prozess endet
setsid bash -c 'cd "$1" && exec npx vite preview --host 127.0.0.1 --port "$2" --strictPort' _ "$hier" "$port" >/dev/null 2>&1 &
server=$!
trap 'kill -- -$server 2>/dev/null || kill $server 2>/dev/null || true' EXIT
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
aufnahme "?demo=ausgebaut#/bruthaus?fenster=ei:gelege" 12-ei-fenster
aufnahme "?demo=start#/labor" 13-labor-leer
aufnahme "?demo=ausgebaut#/labor" 14-labor-alle-geraete
aufnahme "?demo=ausgebaut&stufen=labor:1#/labor" 14b-labor-alle-geraete-stufe1
aufnahme "?demo=ausgebaut#/kontor" 15-kontor
aufnahme "?demo=start#/kontor" 15b-kontor-stube
aufnahme "?demo=ausgebaut&stufen=kontor:3#/kontor" 15c-kontor-bibliothek
aufnahme "?demo=ausgebaut#/kontor?fenster=post" 16-kontor-post
aufnahme "?demo=schlupf#/kontor?fenster=brief:zeitraum" 17-bericht-zeitraum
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
aufnahme "?demo=ausgebaut#/kontor?fenster=handbuch" 25-handbuch
aufnahme "?demo=ausgebaut#/kontor?fenster=handbuch:rueckdeckung" 25b-handbuch-eintrag
# neue Fenster der Schleife „Plan der Jahreszeit → Weiter → Halt“ (das Durchspiel-Skript nimmt weitere auf)
aufnahme "?demo=start#/hof?fenster=jahreszeit" 30-plan-der-jahreszeit
aufnahme "?demo=ausgebaut#/stadt?fenster=anschlagbrett" 31-anschlagbrett-festtag
aufnahme "?demo=ausgebaut#/kontor?fenster=ergebnis:letzter" 33-ergebnis-festtag
aufnahme "?demo=schlupf#/bruthaus?fenster=halt" 41-halt-bericht
aufnahme "?demo=kinderstube#/bruthaus" 48-bruthaus-kinderstube
aufnahme "?demo=kinderstube#/bruthaus?fenster=kinderstube" 42-kinderstube
aufnahme "?demo=ausgebaut#/kontor?fenster=standardtafel:funkendrache:D3" 45-standardtafel
aufnahme "?demo=ausgebaut#/kontor?fenster=jahreswertung" 47-jahreswertung
aufnahme "?demo=ausgebaut#/kontor?fenster=kalender" 46-kalender
aufnahme "?demo=ausgebaut&stufen=labor:2#/labor" 49-labor-neue-geraete
# Zucht und Linie (ADR 0012, Farbschlag aus 0011)
aufnahme "?demo=zucht#/bruthaus?fenster=ei:gelege" 50-ei-gelege-vergleich
aufnahme "?demo=zucht&geraete=keine#/bruthaus?fenster=ei:gelege" 51-ei-ohne-geraete
aufnahme "?demo=zucht&geraete=schierlampe,pigmentprisma#/bruthaus?fenster=ei:gelege" 51b-ei-schierlampe-prisma
aufnahme "?demo=zucht#/kontor?fenster=brief:schlupfbrief" 52-schlupfbrief
aufnahme "?demo=ausgebaut#/kontor?fenster=brief:urkunde" 53b-urkunde
aufnahme "?demo=zucht#/kontor" 53-kontor-zuchtbuch
aufnahme "?demo=zucht#/kontor?fenster=zuchtbuch" 54-zuchtbuch-linie
aufnahme "?demo=zucht#/kontor?fenster=zuchtbuch:D3" 55-zuchtbuch-tier
aufnahme "?demo=zucht#/kontor?fenster=zuchtbuch:eingetragen" 56-zuchtbuch-plaetze
aufnahme "?demo=zucht#/stadt?fenster=verbandshaus" 57-verbandshaus
aufnahme "?demo=zucht#/stadt?fenster=deckkatalog" 58-deckkatalog
aufnahme "?demo=zucht#/bruthaus?fenster=paarung" 59-paarungsbuch-vorschau
aufnahme "?demo=erwachsen#/bruthaus" 60-bruthaus-kinderstube-jungtier
aufnahme "?demo=erwachsen#/bruthaus?fenster=kinderstube" 61-kinderstube-entscheidung
aufnahme "?demo=zucht#/stadt?fenster=farbschlag" 62-farbschlag
aufnahme "?demo=zucht#/labor?fenster=geraet:knochenleuchte" 63-knochenleuchte
aufnahme "?demo=zucht#/labor?fenster=geraet:musterlinse" 64-musterlinse
aufnahme "?demo=zucht#/labor?fenster=geraet:skelettspiegel" 65-skelettspiegel
aufnahme "?demo=zucht#/stadt?fenster=geraetehaendler" 66-feinmechaniker
aufnahme "?demo=zucht#/hof?fenster=spielstaende" 67-vorbereitete-spielstaende
aufnahme "?demo=zucht#/labor" 69-labor-alle-acht-geraete
# Kinderstube mit zwei Plätzen (Brutgewölbe) und Laborstufen mit den neuen Geräten
aufnahme "?demo=jungtiere#/bruthaus" 80-bruthaus-kinderstube-zwei-jungtiere
aufnahme "?demo=jungtiere&woche=60#/bruthaus" 81-bruthaus-kinderstube-zwei-erwachsen
aufnahme "?demo=kinderstube&stufen=bruthaus:2#/bruthaus" 82-bruthaus-stufe2-kinderstube
aufnahme "?demo=zucht&stufen=labor:1&geraete=blutprobenkasten,musterlinse,knochenleuchte,skelettspiegel#/labor" 83-labor-stufe1-neue-geraete
aufnahme "?demo=zucht&stufen=labor:2&geraete=messstand,pigmentprisma,blutprobenkasten,musterlinse,knochenleuchte,skelettspiegel#/labor" 84-labor-stufe2-neue-geraete
# Bautisch, abgesteckte Bauplätze und Trophäen (Spieltest 2026-11-13)
aufnahme "?demo=ausgebaut#/kontor?fenster=bauplaene" 90-bauplaene
aufnahme "?demo=start&gold=0#/kontor" 90b-kontor-bautisch-ohne-plan
aufnahme "?demo=ausgebaut&trophaeen=viele#/kontor" 91-kontor-trophaeen
aufnahme "?demo=ausgebaut&trophaeen=viele#/kontor?fenster=pokale" 92-trophaeen
