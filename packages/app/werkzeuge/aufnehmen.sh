#!/usr/bin/env bash
# Bildschirmfotos aller Räume (Ausbaustufen, Jahreszeiten, Drachen in allen Arten) und auf Wunsch aller Fenster.
#
#   packages/app/werkzeuge/aufnehmen.sh                     → Räume nach packages/app/screenshots/aufnahmen/
#   packages/app/werkzeuge/aufnehmen.sh --nur stall-3,box   → nur Aufnahmen, deren Name einen der Teile enthält
#   packages/app/werkzeuge/aufnehmen.sh --liste             → Liste der Aufnahmen (Name, Stand, Adresse)
#   packages/app/werkzeuge/aufnehmen.sh --fenster [--nur …] → dazu alle Fenster (werkzeuge/oberflaeche.mjs, mit Prüfung)
#   packages/app/werkzeuge/aufnehmen.sh --nur-fenster [--nur …] → nur die Fenster
#
# Ablauf:
# 1. Arbeitskopie des letzten Commits (git archive HEAD) in $ARBEIT (Standard /tmp/dg-aufnahme): Halbfertiges anderer
#    Sitzungen im Arbeitsbaum stört die Aufnahmen nicht. Mit ARBEITSBAUM=1 stattdessen der Arbeitsbaum, wie er ist.
# 2. Build der App in $ARBEIT/dist (OHNE_BUILD=1: vorhandenen Build nehmen).
# 3. Spielstände für Aufnahmen, die kein Vorführstand zeigt (staende.mts: alle Arten im Stall, Ehrung …), aus den
#    Quellen der Arbeitskopie.
# 4. Aufnahmen in Echtzeit mit der Grafikkarte über CDP (aufnehmen.mjs); jede wartet, bis alle Drachen gezeichnet sind
#    (höchstens 90 s). Mit SwiftShader und virtueller Zeit zeichnet die App die Papierfiguren nicht zuverlässig.
#
# Umgebung: ZIEL (Ordner der Raumfotos), PORT (Vorschau-Server, Standard 4261), CDP_PORT (9461), GRAFIK (gpu oder
# swiftshader), WARTEN_MAX (90). Die Fenster schreibt oberflaeche.mjs nach screenshots/papiertheater/oberflaeche/
# (FENSTER_ZIEL: anderer Ordner); --ohne-gross und --ohne-kontrast gehen an oberflaeche.mjs durch.
set -euo pipefail
wurzel="$(cd "$(dirname "$0")/../../.." && pwd)"
werkzeuge="$wurzel/packages/app/werkzeuge"
arbeit="${ARBEIT:-/tmp/dg-aufnahme}"
raeume=1
fenster=0
weiter=()
while [[ $# -gt 0 ]]; do
  case "$1" in
    --fenster) fenster=1 ;;
    --nur-fenster) fenster=1; raeume=0 ;;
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
  AUSGABE="$dist" GRAFIK="${GRAFIK:-gpu}" PORT="${PORT:-4261}" node "$werkzeuge/oberflaeche.mjs" ${weiter[@]+"${weiter[@]}"}
fi
