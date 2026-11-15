#!/usr/bin/env bash
# Abschlussprüfung im Browser: Build, Durchspieltest, Oberflächenprüfung mit Kontrast – am letzten Commit, auf dem
# Rechenserver mit Grafikkarte. Aufnahmen zum Ansehen (alle Räume, Demo, Fotos des Durchspieltests) nur auf Wunsch.
#
#   werkzeuge/abschluss.sh [--mit-aufnahmen] [--nur durchspiel,oberflaeche,raeume,demo] [--nacheinander]
#                          [--lokal | --nur-server] [--stand <commit>]
#
# - Standard sind allein die Prüfungen. Bilder nur zum Ansehen entstehen nur auf Anforderung des Auftraggebers
#   (entschieden 2026-11-15): --mit-aufnahmen nimmt Räume und Demo dazu und lässt den Durchspieltest Fotos machen;
#   --nur raeume,demo fährt nur die Aufnahmen. Die Fotos der Oberflächenprüfung bleiben, die Prüfung braucht sie.
# - Nimmt den Commit (Standard HEAD), nicht den Arbeitsbaum: Halbfertiges anderer Sitzungen läuft nicht mit.
# - Bringt ihn per `git archive` nach /tmp/drachen/abschluss auf dem Server (node_modules bleiben dort liegen, `npm ci`
#   nur bei geändertem package-lock), baut und prüft dort mit GRAFIK=gpu (packages/app/werkzeuge/abschluss-lauf.sh).
# - Holt Bilder und Prüfberichte nach packages/app/screenshots/{durchspiel,fenster,raeume,demo}/ (nicht im Repo) und
#   legt sie mit fotos_ablegen.py als WebP samt Übersicht screenshots/index.html ab.
# - Bericht (grün/rot je Prüfung, Fehlschläge, Dauer, WebGL-Renderer) auf der Standardausgabe und in
#   packages/app/screenshots/abschluss/bericht.txt. Rückgabe 0 nur, wenn alles grün ist.
#
# --nur: nur diese Schritte. Die Schritte laufen gleichzeitig (eigene Ports; auf dem Server gemessen so stabil wie
# nacheinander und gut doppelt so schnell); --nacheinander, wenn der Bildserver gerade erzeugt. --lokal: auf diesem Rechner statt auf
# dem Server (Kopie unter /tmp/dg-abschluss, Grafik nach cdp.mjs: Grafikkarte, sonst SwiftShader mit Meldung).
# Ist der Server nicht erreichbar, läuft derselbe Lauf von selbst lokal (Vorgabe des Auftraggebers, 2026-11-15) – mit
# der Zeile „Rechenserver nicht erreichbar – Lauf lokal“ am Anfang und im Bericht. --nur-server erzwingt den Server
# (Abbruch mit Rückgabe 3, wenn er aus ist). Die Rückgabe hängt nur an den Prüfungen, nicht am Ort.
set -euo pipefail

wurzel="$(cd "$(dirname "$0")/.." && pwd)"
schritte=(durchspiel oberflaeche)
aufnahmen=()
lokal=0
nur_server=0
ort=""
parallel=(--parallel)
stand=HEAD
while [[ $# -gt 0 ]]; do
  case "$1" in
    --nur) IFS=',' read -r -a schritte <<< "$2"; shift 2 ;;
    --mit-aufnahmen) aufnahmen=(--aufnahmen); shift ;;
    --parallel) parallel=(--parallel); shift ;;
    --nacheinander) parallel=(); shift ;;
    --lokal) lokal=1; shift ;;
    --nur-server) nur_server=1; shift ;;
    --stand) stand="$2"; shift 2 ;;
    -h | --help) sed -n '2,28p' "$0"; exit 0 ;;
    *) echo "Unbekannter Schalter: $1 (--help)" >&2; exit 2 ;;
  esac
done
for s in "${schritte[@]}"; do
  [[ "$s" =~ ^(durchspiel|oberflaeche|raeume|demo)$ ]] || { echo "Unbekannter Schritt: $s" >&2; exit 2; }
done

# Aufnahmen zum Ansehen nur auf Wunsch: --mit-aufnahmen nimmt Räume und Demo dazu (falls nicht schon genannt)
if [[ ${#aufnahmen[@]} -gt 0 ]]; then
  for s in raeume demo; do [[ " ${schritte[*]} " == *" $s "* ]] || schritte+=("$s"); done
  aufnahmen_grund="ja (--mit-aufnahmen): Räume, Demo und Fotos des Durchspieltests"
elif [[ " ${schritte[*]} " == *" raeume "* || " ${schritte[*]} " == *" demo "* ]]; then
  aufnahmen_grund="nur die mit --nur genannten"
else
  aufnahmen_grund="nein, nur Prüfungen (Räume und Demo auf Anforderung mit --mit-aufnahmen oder --nur raeume,demo)"
fi

rev="$(git -C "$wurzel" rev-parse --verify "$stand^{commit}")"
kennung="$(git -C "$wurzel" log -1 --format='%h (%cs) %s' "$rev")"
echo "Abschlussprüfung von $kennung: ${schritte[*]}${parallel[0]:+ (gleichzeitig)}"
echo "Aufnahmen: $aufnahmen_grund"
[[ -z "$(git -C "$wurzel" status --porcelain --untracked-files=no)" ]] || echo "Hinweis: Der Arbeitsbaum hat Änderungen; geprüft wird nur der Commit."

screenshots="$wurzel/packages/app/screenshots"
mkdir -p "$screenshots/abschluss"
beginn="$(date +%s)"

# Ort: Server, wenn erreichbar; sonst von selbst lokal (außer mit --nur-server)
if [[ $lokal == 0 ]]; then
  host="${RECHEN_HOST:-}"
  [[ -n "$host" || ! -f "$wurzel/.env" ]] || host="$(sed -n 's/^RECHEN_HOST=//p' "$wurzel/.env" | head -1 | tr -d "\"'")"
  erreichbar=0
  if [[ -n "$host" ]]; then
    "$wurzel/werkzeuge/server-status.sh" > /tmp/dg-abschluss-status.txt 2>&1 || true
    grep -q 'Rechnen (SSH):  erreichbar' /tmp/dg-abschluss-status.txt && erreichbar=1
  else
    echo "RECHEN_HOST fehlt (Umgebung oder .env)." > /tmp/dg-abschluss-status.txt
  fi
  if [[ $erreichbar == 0 ]]; then
    if [[ $nur_server == 1 ]]; then
      cat /tmp/dg-abschluss-status.txt >&2
      echo "Der Rechenserver ist nicht erreichbar (--nur-server). Bitte den Auftraggeber, ihn einzuschalten." >&2
      exit 3
    fi
    lokal=1
    ort="Rechenserver nicht erreichbar – Lauf lokal"
    echo "$ort"
    sed 's/^/  /' /tmp/dg-abschluss-status.txt
  fi
fi

if [[ $lokal == 1 ]]; then
  basis=/tmp/dg-abschluss
  # Auch hier nur ein Lauf zugleich (gemeinsamer Ordner und Ports aller Sitzungen auf diesem Rechner)
  if pgrep -af "abschluss-lauf.sh $basis/" | grep -qv pgrep; then
    echo "Auf diesem Rechner läuft schon eine Abschlussprüfung (andere Sitzung?). Bitte warten und neu starten." >&2
    exit 4
  fi
  kopie="$basis/kopie"
  ergebnis="$basis/ergebnis"
  rm -rf "$kopie" "$ergebnis" && mkdir -p "$kopie"
  git -C "$wurzel" archive "$rev" | tar -x -C "$kopie"
  # Abhängigkeiten aus dem Arbeitsbaum verlinken, die eigenen Pakete auf die Kopie (wie aufnehmen.sh)
  mkdir -p "$kopie/node_modules/@drachen"
  for e in "$wurzel"/node_modules/* "$wurzel"/node_modules/.[!.]*; do
    n="$(basename "$e")"
    [[ "$n" == "@drachen" ]] || ln -s "$e" "$kopie/node_modules/$n"
  done
  for p in "$wurzel"/packages/*/; do
    p="$(basename "$p")"
    ln -s "../../packages/$p" "$kopie/node_modules/@drachen/$p"
    [[ -e "$wurzel/packages/$p/node_modules" ]] && ln -s "$wurzel/packages/$p/node_modules" "$kopie/packages/$p/node_modules"
  done
  echo "$kennung${ort:+ · $ort}" > "$kopie/.abschluss-stand"
  rc=0
  bash "$kopie/packages/app/werkzeuge/abschluss-lauf.sh" "$ergebnis" "${parallel[@]}" "${aufnahmen[@]}" "${schritte[@]}" || rc=$?
else
  ziel=/tmp/drachen/abschluss
  ergebnis="$ziel/.ergebnis"
  ssh_() { ssh -o BatchMode=yes "$host" "$@"; }

  # Nur ein Lauf zugleich: Alle Sitzungen teilen sich den Ordner; ein zweiter Lauf würde den ersten löschen.
  if laufend="$(ssh_ "pgrep -af 'abschluss-lauf.sh $ziel/' | grep -v pgrep")"; then
    echo "Auf dem Server läuft schon eine Abschlussprüfung (andere Sitzung?):" >&2
    echo "  $(ssh_ "cat '$ziel/.abschluss-stand' 2>/dev/null")" >&2
    echo "Bitte warten, bis sie fertig ist, und dann neu starten." >&2
    exit 4
  fi

  # Stand übertragen: alles außer node_modules (und dem Merker für npm ci) ersetzen
  ssh_ "mkdir -p '$ziel' && cd '$ziel' \
    && find . -mindepth 1 -maxdepth 1 ! -name node_modules ! -name .npm-stand ! -name packages -exec rm -rf {} + \
    && { [ ! -d packages ] || find packages -mindepth 2 -maxdepth 2 ! -name node_modules -exec rm -rf {} +; }"
  git -C "$wurzel" archive "$rev" | ssh_ "tar -x -C '$ziel' && printf '%s\n' $(printf '%q' "$kennung") > '$ziel/.abschluss-stand'"
  ssh_ "cd '$ziel' && { cmp -s package-lock.json .npm-stand 2>/dev/null || { echo 'npm ci …'; npm ci --no-audit --no-fund > /dev/null && cp package-lock.json .npm-stand; }; }"

  # Prüfen: mit Pseudo-Terminal, damit ein Abbruch hier (Strg+C) dort als SIGHUP ankommt und der Lauf aufräumt.
  # Caches von Fontconfig und Mesa bleiben im Arbeitsordner (dort nur unter /tmp/drachen schreiben).
  rc=0
  ssh -q -o BatchMode=yes -tt "$host" "cd '$ziel' && XDG_CACHE_HOME='$ziel/.cache' XDG_CONFIG_HOME='$ziel/.config' GRAFIK=gpu \
    nice -n 10 bash packages/app/werkzeuge/abschluss-lauf.sh '$ergebnis' ${parallel[*]} ${aufnahmen[*]} ${schritte[*]}" | sed -u 's/\r$//' || rc=$?

  # Bilder und Berichte zurückholen (Profile, Build und Zwischendateien bleiben dort)
  ergebnis_lokal=/tmp/dg-abschluss/ergebnis
  rm -rf "$ergebnis_lokal" && mkdir -p "$ergebnis_lokal"
  rsync -a --exclude 'dist/' --exclude 'profile/' --exclude 'fenster-roh/' "$host:$ergebnis/" "$ergebnis_lokal/"
  ergebnis="$ergebnis_lokal"
fi

# Ablegen wie bisher: screenshots/<art>/, JPEG → WebP und Übersicht
for art in durchspiel fenster raeume demo; do
  [[ -d "$ergebnis/$art" ]] || continue
  mkdir -p "$screenshots/$art"
  cp -r "$ergebnis/$art/." "$screenshots/$art/"
done
mkdir -p "$screenshots/abschluss/protokolle"
cp "$ergebnis"/protokolle/*.log "$screenshots/abschluss/protokolle/" 2>/dev/null || true
cp "$ergebnis/bericht.txt" "$screenshots/abschluss/bericht.txt" 2>/dev/null || echo "Kein Bericht erzeugt (Lauf abgebrochen?)" > "$screenshots/abschluss/bericht.txt"
if [[ -d "$ergebnis/fenster" || -d "$ergebnis/raeume" ]]; then
  AUFNAHME_STAND="$kennung" python3 -I "$wurzel/packages/app/werkzeuge/fotos_ablegen.py" > /dev/null || echo "fotos_ablegen.py ist gescheitert" >&2
fi

echo
# (der Bericht stand schon in der Ausgabe des Laufs)
echo "Gesamt $(( $(date +%s) - beginn )) s · Bericht: packages/app/screenshots/abschluss/bericht.txt · Übersicht: packages/app/screenshots/index.html"
exit $rc
