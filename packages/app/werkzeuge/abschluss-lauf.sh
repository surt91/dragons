#!/usr/bin/env bash
# Führt die Browser-Prüfungen der Abschlussprüfung in einer fertigen Kopie des Repos aus (mit node_modules) und schreibt
# einen Bericht. Wird von werkzeuge/abschluss.sh aufgerufen – auf dem Rechenserver oder lokal; einzeln nur zur Fehlersuche.
#
#   packages/app/werkzeuge/abschluss-lauf.sh <ergebnisordner> [--parallel] [--aufnahmen] <schritt …>
#
# Schritte: durchspiel, oberflaeche (mit Kontrast), raeume, demo; ohne Angabe nur die Prüfungen durchspiel und
# oberflaeche. --aufnahmen lässt den Durchspieltest Fotos machen (Bilder zum Ansehen, nur auf Wunsch). Vorher immer ein Build der App nach
# <ergebnisordner>/dist und eine Probe der Grafik (WebGL-Renderer). Je Schritt ein Protokoll unter
# <ergebnisordner>/protokolle/, Bilder und Prüfberichte in <ergebnisordner>/{durchspiel,fenster,raeume,demo}/,
# der Bericht in <ergebnisordner>/bericht.txt. Rückgabe 0 nur, wenn alle Schritte grün sind.
#
# Browserprofile liegen unter <ergebnisordner>/profile; Browser, Vite-Server und Profile werden auch bei Abbruch
# (Signal) aufgeräumt. Die Ports liegen in einem eigenen Bereich (PORT_BASIS, Standard 4700), damit liegengebliebene
# Server anderer Läufe nicht stören. GRAFIK wie in cdp.mjs (abschluss.sh setzt auf dem Server gpu).
set -uo pipefail

kopie="$(cd "$(dirname "$0")/../../.." && pwd)"
werkzeuge="$kopie/packages/app/werkzeuge"
ergebnis="${1:?Ergebnisordner fehlt}"
shift
parallel=0
fotos=''
schritte=()
for a in "$@"; do
  case "$a" in
    --parallel) parallel=1 ;;
    --aufnahmen) fotos=--fotos ;;
    durchspiel | oberflaeche | raeume | demo) schritte+=("$a") ;;
    *) echo "Unbekannter Schritt: $a (durchspiel, oberflaeche, raeume, demo)" >&2; exit 2 ;;
  esac
done
[[ ${#schritte[@]} -gt 0 ]] || schritte=(durchspiel oberflaeche)

mkdir -p "$ergebnis/protokolle" "$ergebnis/status"
rm -f "$ergebnis"/status/* "$ergebnis/bericht.txt"
export CDP_PROFILE="$ergebnis/profile"
basis="${PORT_BASIS:-4700}"

# Aufräumen: jede Prüfung läuft in eigener Prozessgruppe (setsid); bei Abbruch alle Gruppen beenden, dann alles, was
# noch mit einem Profil dieses Laufs läuft, und die Profile selbst.
gruppen=()
aufraeumen() {
  for g in "${gruppen[@]}"; do kill -TERM -- "-$g" 2>/dev/null; done
  sleep 1
  for g in "${gruppen[@]}"; do kill -KILL -- "-$g" 2>/dev/null; done
  pkill -KILL -f -- "--user-data-dir=$CDP_PROFILE/" 2>/dev/null
  rm -rf "$CDP_PROFILE"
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

lauf_durchspiel() {
  AUSGABE="$ergebnis/dist" PORT=$((basis + 1)) CDP_PORT=$((basis + 101)) FOTO_ZIEL="$ergebnis/durchspiel" \
    node "$werkzeuge/durchspielen.mjs" $fotos
}
lauf_oberflaeche() {
  AUSGABE="$ergebnis/dist" PORT=$((basis + 2)) CDP_PORT=$((basis + 102)) FENSTER_ZIEL="$ergebnis/fenster" \
    PRUEF_ROH="$ergebnis/fenster-roh" node "$werkzeuge/oberflaeche.mjs"
}
lauf_kontrast() {
  FENSTER_ZIEL="$ergebnis/fenster" PRUEF_ROH="$ergebnis/fenster-roh" python3 -I "$werkzeuge/kontrast.py"
}
lauf_raeume() {
  node "$werkzeuge/staende.mts" "$kopie" > "$ergebnis/staende.json" &&
    AUSGABE="$ergebnis/dist" STAENDE="$ergebnis/staende.json" ZIEL="$ergebnis/raeume" PORT=$((basis + 3)) \
      CDP_PORT=$((basis + 103)) node "$werkzeuge/aufnehmen.mjs"
}
lauf_demo() {
  WURZEL="$kopie" ZIEL="$ergebnis/demo" PORT=$((basis + 4)) CDP_PORT=$((basis + 104)) node "$werkzeuge/demo-aufnehmen.mjs"
}
# Oberflächenprüfung und Kontrast hängen aneinander (Kontrast liest die Bilder der Prüfung)
lauf_oberflaeche_und_kontrast() {
  schritt oberflaeche lauf_oberflaeche
  if [[ -s "$ergebnis/fenster-roh/pruefung.json" ]]; then schritt kontrast lauf_kontrast; else echo "2 0" > "$ergebnis/status/kontrast"; fi
}
starte() {
  case "$1" in
    durchspiel) schritt durchspiel lauf_durchspiel ;;
    oberflaeche) lauf_oberflaeche_und_kontrast ;;
    raeume) schritt raeume lauf_raeume ;;
    demo) schritt demo lauf_demo ;;
  esac
}

beginn="$(jetzt)"
echo "Build …"
schritt build bash -c "cd '$kopie/packages/app' && npx vite build --outDir '$ergebnis/dist' --emptyOutDir --logLevel error"
renderer="$(node --input-type=module -e "
  import { starteBrowser } from '$werkzeuge/cdp.mjs';
  const b = await starteBrowser({ port: $((basis + 99)) });
  console.log(b.grafik + ' – ' + (b.renderer ?? 'kein WebGL'));
  await b.schliessen();
  process.exit(0);
" 2>&1 | tail -1)"
echo "Grafik: $renderer"

if [[ "$(cut -d' ' -f1 "$ergebnis/status/build")" == "0" && "$renderer" != *Error* ]]; then
  for s in "${schritte[@]}"; do
    echo "▶ $s"
    if [[ $parallel == 1 ]]; then
      setsid bash -c "$(declare -f schritt jetzt lauf_durchspiel lauf_oberflaeche lauf_kontrast lauf_raeume lauf_demo lauf_oberflaeche_und_kontrast starte); \
        ergebnis='$ergebnis' werkzeuge='$werkzeuge' kopie='$kopie' basis='$basis' fotos='$fotos' starte $s" &
      gruppen+=("$!")
    else
      setsid bash -c "$(declare -f schritt jetzt lauf_durchspiel lauf_oberflaeche lauf_kontrast lauf_raeume lauf_demo lauf_oberflaeche_und_kontrast starte); \
        ergebnis='$ergebnis' werkzeuge='$werkzeuge' kopie='$kopie' basis='$basis' fotos='$fotos' starte $s" &
      gruppen+=("$!")
      wait "$!"
    fi
  done
  wait
fi

# Bericht: je Schritt grün/rot, Dauer und die Fehlschläge aus dem Protokoll
ok=1
{
  echo "Abschlussprüfung $(cat "$kopie/.abschluss-stand" 2>/dev/null || echo '(Stand unbekannt)')"
  echo "Grafik: $renderer"
  echo "Ablauf: $([[ $parallel == 1 ]] && echo parallel || echo nacheinander), zusammen $(( $(jetzt) - beginn )) s"
  echo
  for s in build "${schritte[@]}"; do
    namen=("$s")
    [[ "$s" == oberflaeche ]] && namen=(oberflaeche kontrast)
    for n in "${namen[@]}"; do
      if [[ -f "$ergebnis/status/$n" ]]; then read -r rc dauer < "$ergebnis/status/$n"; else rc=nicht; dauer=0; fi
      case "$n" in
        build) titel="Build" ;; durchspiel) titel="Durchspieltest" ;; oberflaeche) titel="Oberflächenprüfung" ;;
        kontrast) titel="Kontrast" ;; raeume) titel="Aufnahmen Räume" ;; demo) titel="Aufnahmen Demo" ;;
      esac
      if [[ "$rc" == 0 ]]; then
        printf '%-20s grün  %5s s\n' "$titel" "$dauer"
      else
        ok=0
        if [[ "$rc" == nicht ]]; then printf '%-20s ROT   nicht gelaufen\n' "$titel"; continue; fi
        printf '%-20s ROT   %5s s  (Rückgabe %s)\n' "$titel" "$dauer" "$rc"
        log="$ergebnis/protokolle/$n.log"
        # Fehlschläge je Prüfung; sonst die letzten Zeilen
        case "$n" in
          durchspiel) muster='^FEHL' ;; oberflaeche) muster='^Befund:' ;; kontrast) muster='^unter 4,5|^ +[0-9]+\.[0-9]+ ' ;;
          *) muster='Befund|Konsole|Ausnahme|Error' ;;
        esac
        treffer="$(grep -E "$muster" "$log" | head -40)"
        [[ -n "$treffer" ]] || treffer="$(tail -n 8 "$log")"
        sed 's/^/    /' <<< "$treffer"
      fi
    done
  done
  # Zusammenfassungen der Prüfungen (letzte Zeile ihres Protokolls)
  echo
  for n in durchspiel oberflaeche raeume; do
    [[ -f "$ergebnis/protokolle/$n.log" ]] || continue
    zeile="$(grep -E 'Durchspiel-Test|Prüfungen fehlgeschlagen|Oberflächenprüfung:|Aufnahmen in' "$ergebnis/protokolle/$n.log" | tail -1)"
    zaehler="$(grep -E 'Zähler:' "$ergebnis/protokolle/$n.log" | tail -1 | sed 's/^ *//')"
    [[ -n "$zeile" ]] && echo "$zeile"
    [[ -n "$zaehler" ]] && echo "$zaehler"
    # veraltete Einträge der erwarteten Befunde (oberflaeche.mjs, ERWARTET) auch bei Grün nennen
    grep -E '^Hinweis:' "$ergebnis/protokolle/$n.log" | head -10 || true
  done
} > "$ergebnis/bericht.txt"
cat "$ergebnis/bericht.txt"
[[ $ok == 1 ]]
