#!/usr/bin/env bash
# Führt die Browser-Prüfungen der Abschlussprüfung in einer fertigen Kopie des Repos aus (mit node_modules) und schreibt
# einen Bericht. Wird von werkzeuge/abschluss.sh aufgerufen – auf dem Rechenserver oder lokal; einzeln nur zur Fehlersuche.
#
#   packages/app/werkzeuge/abschluss-lauf.sh <ergebnisordner> [--nacheinander] [--aufnahmen] [--firefox] <schritt …>
#
# Schritte: durchspiel, oberflaeche, grafik (Playwright, packages/app/pruefung/, in einem Lauf mit parallelen Workern),
# raeume, demo (Aufnahmen zum Ansehen über cdp.mjs); ohne Angabe die Prüfungen durchspiel, oberflaeche und grafik. --aufnahmen lässt
# den Durchspieltest Fotos machen (nur auf Wunsch). --firefox prüft mit Firefox statt Chromium (Kontrolle am Ende einer
# Roadmap-Phase; nur die Playwright-Schritte). --nacheinander: ein Worker und die Schritte nacheinander (schont die
# Grafikkarte, wenn der Bildserver erzeugt). Vorher immer ein Build der App nach <ergebnisordner>/dist.
#
# Je Schritt ein Protokoll unter <ergebnisordner>/protokolle/, Bilder und Prüfberichte in
# <ergebnisordner>/{durchspiel,fenster,raeume,demo,playwright}/, der Bericht in <ergebnisordner>/bericht.txt. Rückgabe 0
# nur, wenn alle Schritte grün sind.
#
# Aufräumen: Jeder Schritt läuft in eigener Prozessgruppe (setsid). Bei Abbruch (INT, TERM, HUP) bekommen sie erst TERM
# (Playwright schließt seine Browser selbst), dann KILL; übrig gebliebene Browser findet der Lauf an ihren Profilen im
# eigenen Temp-Ordner (<ergebnisordner>/tmp) bzw. unter CDP_PROFILE. Ports in einem eigenen Bereich (PORT_BASIS, Standard
# 4700). GRAFIK wie in packages/app/pruefung/umgebung.ts (abschluss.sh setzt auf dem Server gpu).
set -uo pipefail

kopie="$(cd "$(dirname "$0")/../../.." && pwd)"
app="$kopie/packages/app"
werkzeuge="$app/werkzeuge"
ergebnis="${1:?Ergebnisordner fehlt}"
shift
parallel=1
aufnahmen=0
browser=chromium
schritte=()
for a in "$@"; do
  case "$a" in
    --nacheinander) parallel=0 ;;
    --parallel) parallel=1 ;;
    --aufnahmen) aufnahmen=1 ;;
    --firefox) browser=firefox ;;
    durchspiel | oberflaeche | grafik | raeume | demo) schritte+=("$a") ;;
    *) echo "Unbekannter Schritt: $a (durchspiel, oberflaeche, grafik, raeume, demo)" >&2; exit 2 ;;
  esac
done
[[ ${#schritte[@]} -gt 0 ]] || schritte=(durchspiel oberflaeche grafik)

mkdir -p "$ergebnis/protokolle" "$ergebnis/status" "$ergebnis/tmp"
rm -rf "$ergebnis"/status/* "$ergebnis/bericht.txt" "$ergebnis/fenster/pruefung" "$ergebnis/playwright" "$ergebnis/abschluss"
export CDP_PROFILE="$ergebnis/profile"
# Browserprofile von Playwright (os.tmpdir) im eigenen Ordner: beim Aufräumen eindeutig diesem Lauf zuzuordnen
export TMPDIR="$ergebnis/tmp"
basis="${PORT_BASIS:-4700}"

gruppen=()
aufraeumen() {
  for g in "${gruppen[@]}"; do kill -TERM -- "-$g" 2>/dev/null; done
  sleep 2
  for g in "${gruppen[@]}"; do kill -KILL -- "-$g" 2>/dev/null; done
  pkill -KILL -f -- "$ergebnis/tmp/" 2>/dev/null
  pkill -KILL -f -- "--user-data-dir=$CDP_PROFILE/" 2>/dev/null
  rm -rf "$CDP_PROFILE" "$ergebnis/tmp"
}
trap 'aufraeumen; exit 130' INT TERM HUP
trap aufraeumen EXIT

jetzt() { date +%s; }
# schritt <name> <befehl …>: führt den Befehl mit Protokoll aus und hält Rückgabe und Dauer fest
schritt() {
  local name="$1"; shift
  local start; start="$(jetzt)"
  "$@" > "$ergebnis/protokolle/$name.log" 2>&1
  local rc=$?
  echo "$rc $(( $(jetzt) - start ))" > "$ergebnis/status/$name"
  return $rc
}

# Zahl der Worker: die Hälfte der Kerne, höchstens acht, und nicht mehr, als der freie Grafikspeicher trägt.
# Jeder Worker-Browser belegt in der Spitze gut 400 MB Grafikspeicher (gemessen auf dem Rechenserver, 2026-11-15). Reicht
# der Speicher nicht, scheitert dort eine Speicheranforderung (ANGLE/Vulkan: „A device memory allocation has failed“), der
# GPU-Prozess stürzt ab und startet ohne Vulkan neu – der Browser hat dann kein WebGL mehr, Drachen und Bühne bleiben
# ungezeichnet. Mit 16 Workern geschah das neben dem geladenen Modell des Bildservers in jedem Lauf dutzendfach.
# Rechnung, bewusst vorsichtig: (frei − 2 GB Reserve) / 600 MB. Gemessen wird nur einmal zu Beginn; ein Bildauftrag oder
# ein zweiter Prüflauf, der danach startet, nimmt sich seinen Speicher erst später – dafür sind Reserve und Aufschlag da.
# Ohne nvidia-smi (lokal, andere Grafikkarten) zählen nur die Kerne.
worker_zahl() {
  local kerne n frei
  kerne="$(nproc 2> /dev/null || echo 2)"
  n=$(( kerne / 2 > 8 ? 8 : kerne / 2 ))
  if frei="$(nvidia-smi --query-gpu=memory.free --format=csv,noheader,nounits 2> /dev/null | head -1 | tr -dc 0-9)" && [[ -n "$frei" ]]; then
    (( (frei - 2000) / 600 < n )) && n=$(( (frei - 2000) / 600 ))
    echo "Grafikspeicher frei: $frei MB" >&2
  fi
  echo $(( n < 1 ? 1 : n ))
}
lauf_playwright() {
  local dateien=("$@") worker
  cd "$app" || return 2
  # Browser nur, wenn er fehlt (ohne Headless-Shell: geprüft wird im neuen Headless-Modus des vollen Browsers)
  npx playwright install --no-shell "$browser" || return 2
  if [[ -n "${WORKERS:-}" ]]; then worker="$WORKERS"; elif [[ $parallel == 1 ]]; then worker="$(worker_zahl)"; else worker=1; fi
  echo "Worker: $worker"
  AUSGABE="$ergebnis/dist" PORT=$((basis + 1)) ERGEBNIS="$ergebnis" BROWSER="$browser" AUFNAHMEN="$aufnahmen" \
    WORKERS="$worker" npx playwright test "${dateien[@]}"
}
lauf_raeume() {
  node "$werkzeuge/staende.mts" "$kopie" > "$ergebnis/staende.json" &&
    AUSGABE="$ergebnis/dist" STAENDE="$ergebnis/staende.json" ZIEL="$ergebnis/raeume" PORT=$((basis + 3)) \
      CDP_PORT=$((basis + 103)) node "$werkzeuge/aufnehmen.mjs"
}
lauf_demo() {
  WURZEL="$kopie" ZIEL="$ergebnis/demo" PORT=$((basis + 4)) CDP_PORT=$((basis + 104)) node "$werkzeuge/demo-aufnehmen.mjs"
}
starte() {
  case "$1" in
    playwright) shift; schritt playwright lauf_playwright "$@" ;;
    raeume) schritt raeume lauf_raeume ;;
    demo) schritt demo lauf_demo ;;
  esac
}

beginn="$(jetzt)"
echo "Build …"
schritt build bash -c "cd '$app' && npx vite build --outDir '$ergebnis/dist' --emptyOutDir --logLevel error"

# Aufträge: die Playwright-Schritte zusammen, die Aufnahmen je für sich
auftraege=()
pw=()
for s in "${schritte[@]}"; do
  case "$s" in durchspiel | oberflaeche | grafik) pw+=("$s") ;; *) auftraege+=("$s") ;; esac
done
[[ ${#pw[@]} -gt 0 ]] && auftraege=("playwright ${pw[*]}" "${auftraege[@]}")

if [[ "$(cut -d' ' -f1 "$ergebnis/status/build")" == "0" ]]; then
  for a in "${auftraege[@]}"; do
    echo "▶ $a"
    setsid bash -c "$(declare -f schritt jetzt worker_zahl lauf_playwright lauf_raeume lauf_demo starte); \
      ergebnis='$ergebnis' werkzeuge='$werkzeuge' kopie='$kopie' app='$app' basis='$basis' aufnahmen='$aufnahmen' \
      browser='$browser' parallel='$parallel' starte $a" &
    gruppen+=("$!")
    [[ $parallel == 1 ]] || wait "$!"
  done
  wait
fi

# Bericht: je Schritt grün/rot und Dauer, dazu der Bericht der Playwright-Tests und Fehlschläge der Aufnahmen
ok=1
{
  echo "Abschlussprüfung $(cat "$kopie/.abschluss-stand" 2>/dev/null || echo '(Stand unbekannt)')"
  echo "Ablauf: $([[ $parallel == 1 ]] && echo parallel || echo nacheinander), Browser $browser, zusammen $(( $(jetzt) - beginn )) s"
  # gewählte Worker und freier Grafikspeicher zu Beginn (siehe worker_zahl)
  grep -hE '^(Worker|Grafikspeicher frei):' "$ergebnis/protokolle/playwright.log" 2> /dev/null | paste -sd ' ' -
  echo
  for n in build playwright raeume demo; do
    [[ "$n" == build || -f "$ergebnis/status/$n" || " ${auftraege[*]} " == *" $n"* ]] || continue
    case "$n" in
      build) titel="Build" ;; playwright) titel="Browser-Tests (${pw[*]})" ;; raeume) titel="Aufnahmen Räume" ;; demo) titel="Aufnahmen Demo" ;;
    esac
    if [[ -f "$ergebnis/status/$n" ]]; then read -r rc dauer < "$ergebnis/status/$n"; else rc=nicht; dauer=0; fi
    if [[ "$rc" == 0 ]]; then
      printf '%-40s grün  %5s s\n' "$titel" "$dauer"
    else
      ok=0
      if [[ "$rc" == nicht ]]; then printf '%-40s ROT   nicht gelaufen\n' "$titel"; continue; fi
      printf '%-40s ROT   %5s s  (Rückgabe %s)\n' "$titel" "$dauer" "$rc"
      if [[ "$n" != playwright || ! -s "$ergebnis/abschluss/playwright-bericht.txt" ]]; then
        treffer="$(grep -E 'Befund|Konsole|Ausnahme|Error' "$ergebnis/protokolle/$n.log" | head -40)"
        [[ -n "$treffer" ]] || treffer="$(tail -n 8 "$ergebnis/protokolle/$n.log")"
        sed 's/^/    /' <<< "$treffer"
      fi
    fi
  done
  if [[ -s "$ergebnis/abschluss/playwright-bericht.txt" ]]; then
    echo
    cat "$ergebnis/abschluss/playwright-bericht.txt"
  fi
  if [[ -f "$ergebnis/protokolle/raeume.log" ]]; then
    echo
    grep -E 'Aufnahmen in' "$ergebnis/protokolle/raeume.log" | tail -1
  fi
} > "$ergebnis/bericht.txt"
cat "$ergebnis/bericht.txt"
[[ $ok == 1 ]]
