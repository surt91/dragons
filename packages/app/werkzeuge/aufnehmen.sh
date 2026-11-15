#!/usr/bin/env bash
# Bildschirmfotos aller Räume (Ausbaustufen, Jahreszeiten, Drachen in allen Arten) und auf Wunsch aller Fenster.
#
#   packages/app/werkzeuge/aufnehmen.sh                     → Räume nach packages/app/screenshots/raeume/
#   packages/app/werkzeuge/aufnehmen.sh --nur stall-3,box   → nur Aufnahmen, deren Name einen der Teile enthält
#   packages/app/werkzeuge/aufnehmen.sh --liste             → Liste der Aufnahmen (Name, Stand, Adresse)
#   packages/app/werkzeuge/aufnehmen.sh --fenster [--nur …] → dazu alle Fenster nach screenshots/fenster/
#                                                             (Oberflächenprüfung, pruefung/oberflaeche.pw.ts)
#   packages/app/werkzeuge/aufnehmen.sh --nur-fenster [--nur …] → nur die Fenster
#   packages/app/werkzeuge/aufnehmen.sh --demo              → dazu die Demo der Darstellung (demo-aufnehmen.mjs)
#   Der volle Abschlusslauf: aufnehmen.sh --fenster --demo
#
# Ablauf:
# 1. Arbeitskopie des letzten Commits (git archive HEAD) in $ARBEIT (Standard /tmp/dg-aufnahme): Halbfertiges anderer
#    Sitzungen im Arbeitsbaum stört die Aufnahmen nicht. Mit ARBEITSBAUM=1 stattdessen der Arbeitsbaum, wie er ist.
# 2. Build der App in $ARBEIT/dist (OHNE_BUILD=1: vorhandenen Build nehmen).
# 3. Spielstände für Aufnahmen, die kein Vorführstand zeigt (staende.mts: alle Arten im Stall, Ehrung …), aus den
#    Quellen der Arbeitskopie.
# 4. Aufnahmen in Echtzeit mit der Grafikkarte über CDP (aufnehmen.mjs); jede wartet, bis alle Drachen gezeichnet sind
#    (höchstens 90 s). Mit SwiftShader und virtueller Zeit zeichnet die App die Papierfiguren nicht zuverlässig.
# 5. fotos_ablegen.py: JPEG → WebP, Übersicht packages/app/screenshots/index.html (nur ohne ZIEL/ERGEBNIS).
#
# Umgebung: ZIEL (anderer Ordner der Raumfotos), ERGEBNIS (anderer Ordner für fenster/ und den Prüfbericht, Standard
# packages/app/screenshots), PORT (Vorschau-Server, Standard 4261), CDP_PORT (Browser, Standard 9461; vorher prüfen, dass
# er frei ist), GRAFIK (gpu oder swiftshader), WARTEN_MAX (90). Die Fenster nimmt die Oberflächenprüfung (Playwright) auf;
# --nur wählt dort die Tests, deren Name einen der Teile enthält.
set -euo pipefail
wurzel="$(cd "$(dirname "$0")/../../.." && pwd)"
werkzeuge="$wurzel/packages/app/werkzeuge"
arbeit="${ARBEIT:-/tmp/dg-aufnahme}"
raeume=1
fenster=0
demo=0
weiter=()
while [[ $# -gt 0 ]]; do
  case "$1" in
    --fenster) fenster=1 ;;
    --nur-fenster) fenster=1; raeume=0 ;;
    --demo) demo=1 ;;
    --liste)
      mkdir -p "$arbeit" && node "$werkzeuge/staende.mts" "$wurzel" > "$arbeit/staende-liste.json"
      STAENDE="$arbeit/staende-liste.json" node "$werkzeuge/aufnehmen.mjs" --liste; exit 0 ;;
    *) weiter+=("$1") ;;
  esac
  shift
done

if [[ "${ARBEITSBAUM:-}" == "1" ]]; then
  kopie="$wurzel"
else
  kopie="$arbeit/kopie"
  if [[ "${OHNE_BUILD:-}" != "1" ]]; then
    rm -rf "$kopie" && mkdir -p "$kopie"
    git -C "$wurzel" archive HEAD packages/app packages/darstellung packages/kern package.json tsconfig.base.json | tar -x -C "$kopie"
    # Abhängigkeiten aus dem Arbeitsbaum verlinken, die eigenen Pakete auf die Kopie
    mkdir -p "$kopie/node_modules/@drachen"
    for e in "$wurzel"/node_modules/* "$wurzel"/node_modules/.[!.]*; do
      n="$(basename "$e")"
      [[ "$n" == "@drachen" ]] || ln -s "$e" "$kopie/node_modules/$n"
    done
    for p in app darstellung kern; do
      ln -s "../../packages/$p" "$kopie/node_modules/@drachen/$p"
      [[ -e "$wurzel/packages/$p/node_modules" ]] && ln -s "$wurzel/packages/$p/node_modules" "$kopie/packages/$p/node_modules"
    done
  fi
fi
dist="$arbeit/dist"
if [[ "${OHNE_BUILD:-}" != "1" ]]; then
  echo "Build ($(git -C "$wurzel" rev-parse --short HEAD)${ARBEITSBAUM:+, Arbeitsbaum}) …"
  (cd "$kopie/packages/app" && npx vite build --outDir "$dist" --emptyOutDir --logLevel error)
fi

if [[ "$raeume" == "1" ]]; then
  mkdir -p "$arbeit"
  node "$werkzeuge/staende.mts" "$kopie" > "$arbeit/staende.json"
  AUSGABE="$dist" STAENDE="$arbeit/staende.json" node "$werkzeuge/aufnehmen.mjs" ${weiter[@]+"${weiter[@]}"}
fi
if [[ "$fenster" == "1" ]]; then
  # --nur a,b → nur die Tests, deren Name a oder b enthält (Namen bestehen aus Buchstaben, Ziffern und Bindestrichen)
  auswahl=()
  for ((i = 0; i < ${#weiter[@]}; i++)); do
    [[ "${weiter[$i]}" == --nur ]] && auswahl=(-g "${weiter[$((i + 1))]//,/|}")
  done
  (cd "$kopie/packages/app" && AUSGABE="$dist" GRAFIK="${GRAFIK:-gpu}" PORT="${PORT:-4261}" ERGEBNIS="${ERGEBNIS:-$wurzel/packages/app/screenshots}" \
    npx playwright test oberflaeche ${auswahl[@]+"${auswahl[@]}"}) || true
fi
if [[ "$demo" == "1" ]]; then
  WURZEL="$kopie" GRAFIK="${GRAFIK:-gpu}" node "$werkzeuge/demo-aufnehmen.mjs"
fi
if [[ -z "${ZIEL:-}" && -z "${ERGEBNIS:-}" ]]; then
  AUFNAHME_STAND="$(git -C "$wurzel" log -1 --format='%h %cs')${ARBEITSBAUM:+ + Arbeitsbaum}" python3 -I "$werkzeuge/fotos_ablegen.py"
fi
