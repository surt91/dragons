#!/usr/bin/env bash
# Abschlussprüfung im Browser: Build, Durchspieltest, Oberflächenprüfung mit Kontrast (Playwright, packages/app/pruefung/)
# – am letzten Commit, auf dem Rechenserver mit Grafikkarte. Aufnahmen zum Ansehen (alle Räume, Demo, Fotos des
# Durchspieltests) nur auf Wunsch.
#
#   werkzeuge/abschluss.sh [--mit-aufnahmen] [--nur durchspiel,oberflaeche,grafik,raeume,demo] [--nacheinander] [--firefox]
#                          [--lokal | --nur-server] [--stand <commit>]
#
# - Standard sind allein die Prüfungen. Bilder nur zum Ansehen entstehen nur auf Anforderung des Auftraggebers
#   (entschieden 2026-11-15): --mit-aufnahmen nimmt Räume und Demo dazu und lässt den Durchspieltest Fotos machen;
#   --nur raeume,demo fährt nur die Aufnahmen. Die Fotos der Oberflächenprüfung bleiben, die Prüfung braucht sie.
# - Standard ist Chromium. --firefox prüft Durchspieltest und Oberfläche mit Firefox (Kontrolle am Ende einer
#   Roadmap-Phase, nur auf ausdrücklichen Aufruf). WebKit wird nie geprüft.
# - Nimmt den Commit (Standard HEAD), nicht den Arbeitsbaum: Halbfertiges anderer Sitzungen läuft nicht mit.
# - Bringt ihn per `git archive` nach /tmp/drachen/abschluss-<platz> auf dem Server (node_modules bleiben dort liegen, `npm ci`
#   nur bei geändertem package-lock), baut und prüft dort mit GRAFIK=gpu (packages/app/werkzeuge/abschluss-lauf.sh).
#   Die Browser von Playwright liegen dort unter /tmp/drachen/ms-playwright (fehlende lädt der Lauf selbst).
# - Holt Bilder und Prüfberichte nach packages/app/screenshots/{durchspiel,fenster,raeume,demo}/ (nicht im Repo) und
#   legt sie mit fotos_ablegen.py als WebP samt Übersicht screenshots/index.html ab.
# - Bericht (grün/rot je Prüfung, Fehlschläge, Dauer, WebGL-Renderer) auf der Standardausgabe und in
#   packages/app/screenshots/abschluss/bericht.txt. Rückgabe 0 nur, wenn alles grün ist.
#
# --nur: nur diese Schritte. Die Tests laufen parallel auf mehreren Workern, die Schritte gleichzeitig (eigene Ports);
# --nacheinander (ein Worker, Schritte nacheinander), wenn der Bildserver gerade erzeugt. --lokal: auf diesem Rechner statt
# auf dem Server (Kopie unter /var/tmp/dg-abschluss, weil /tmp im Arbeitsspeicher liegt und voll lief; anderer Ordner mit
# ABSCHLUSS_ORDNER. Höchstens vier Worker, sonst ging Speicher oder Grafikkarte aus; andere Zahl mit WORKERS. Grafik
# nach pruefung/umgebung.ts: Grafikkarte, sonst SwiftShader mit Meldung).
# Ist der Server nicht erreichbar, läuft derselbe Lauf von selbst lokal (Vorgabe des Auftraggebers, 2026-11-15) – mit
# der Zeile „Rechenserver nicht erreichbar – Lauf lokal“ am Anfang und im Bericht. --nur-server erzwingt den Server
# (Abbruch mit Rückgabe 3, wenn er aus ist). Die Rückgabe hängt nur an den Prüfungen, nicht am Ort.
set -euo pipefail

wurzel="$(cd "$(dirname "$0")/.." && pwd)"
# grafik: Verlust des WebGL-Kontexts und Spiel ohne WebGL (pruefung/grafik.pw.ts, kurz)
schritte=(durchspiel oberflaeche grafik)
aufnahmen=()
lokal=0
nur_server=0
ort=""
parallel=(--parallel)
browser=()
stand=HEAD
while [[ $# -gt 0 ]]; do
  case "$1" in
    --nur) IFS=',' read -r -a schritte <<< "$2"; shift 2 ;;
    --mit-aufnahmen) aufnahmen=(--aufnahmen); shift ;;
    --parallel) parallel=(--parallel); shift ;;
    --nacheinander) parallel=(--nacheinander); shift ;;
    --firefox) browser=(--firefox); shift ;;
    --lokal) lokal=1; shift ;;
    --nur-server) nur_server=1; shift ;;
    --stand) stand="$2"; shift 2 ;;
    -h | --help) sed -n '2,31p' "$0"; exit 0 ;;
    *) echo "Unbekannter Schalter: $1 (--help)" >&2; exit 2 ;;
  esac
done
for s in "${schritte[@]}"; do
  [[ "$s" =~ ^(durchspiel|oberflaeche|grafik|raeume|demo)$ ]] || { echo "Unbekannter Schritt: $s" >&2; exit 2; }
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
echo "Abschlussprüfung von $kennung: ${schritte[*]}$([[ ${parallel[0]} == --parallel ]] && echo ' (gleichzeitig)')${browser[0]:+ mit Firefox}"
echo "Aufnahmen: $aufnahmen_grund"
[[ -z "$(git -C "$wurzel" status --porcelain --untracked-files=no)" ]] || echo "Hinweis: Der Arbeitsbaum hat Änderungen; geprüft wird nur der Commit."

screenshots="$wurzel/packages/app/screenshots"
statusdatei="$(mktemp /tmp/dg-abschluss-status.XXXXXX)"
trap 'rm -f "$statusdatei"' EXIT
# Mehrere Sitzungen dürfen gleichzeitig prüfen: Jeder Lauf bekommt einen eigenen Platz (Ordner und Portbereich).
# Sind alle Plätze belegt, wartet der Lauf, statt abzubrechen. PLAETZE_SERVER/PLAETZE_LOKAL: Zahl der Plätze.
warte_max="${ABSCHLUSS_WARTEN:-3600}"
mkdir -p "$screenshots/abschluss"
beginn="$(date +%s)"

# Ort: Server, wenn erreichbar; sonst von selbst lokal (außer mit --nur-server)
if [[ $lokal == 0 ]]; then
  host="${RECHEN_HOST:-}"
  [[ -n "$host" || ! -f "$wurzel/.env" ]] || host="$(sed -n 's/^RECHEN_HOST=//p' "$wurzel/.env" | head -1 | tr -d "\"'")"
  erreichbar=0
  if [[ -n "$host" ]]; then
    "$wurzel/werkzeuge/server-status.sh" > "$statusdatei" 2>&1 || true
    grep -q 'Rechnen (SSH):  erreichbar' "$statusdatei" && erreichbar=1
  else
    echo "RECHEN_HOST fehlt (Umgebung oder .env)." > "$statusdatei"
  fi
  if [[ $erreichbar == 0 ]]; then
    if [[ $nur_server == 1 ]]; then
      cat "$statusdatei" >&2
      echo "Der Rechenserver ist nicht erreichbar (--nur-server). Bitte den Auftraggeber, ihn einzuschalten." >&2
      exit 3
    fi
    lokal=1
    ort="Rechenserver nicht erreichbar – Lauf lokal"
    echo "$ort"
    sed 's/^/  /' "$statusdatei"
  elif [[ $nur_server == 0 ]]; then
    # Teilen sich gerade mehrere die Grafikkarte (Bilderzeugung, andere Prüfläufe, Messungen), bleibt zu wenig
    # Grafikspeicher: Der Lauf käme mit einem Worker auf die dreifache Dauer und verlöre trotzdem einzelne Kontexte
    # (so geschehen am 2026-11-16 bei 541 MB frei). Unter der Schwelle – Reserve und zwei Worker nach `worker_zahl` in
    # abschluss-lauf.sh – läuft er darum lokal.
    frei="$(ssh -o BatchMode=yes "$host" 'nvidia-smi --query-gpu=memory.free --format=csv,noheader,nounits' 2> /dev/null | head -1 | tr -dc 0-9)"
    # Der Bildserver behält sein Modell auch untätig im Grafikspeicher (rund 12 GB). Ist seine Warteschlange leer,
    # gibt er es auf Bitte frei (`/free`) und lädt es beim nächsten Bild von selbst wieder.
    comfy="${COMFY_URL:-}"
    [[ -n "$comfy" || ! -f "$wurzel/.env" ]] || comfy="$(sed -n 's/^COMFY_URL=//p' "$wurzel/.env" | head -1 | tr -d "\"'")"
    if [[ -n "$frei" && -n "$comfy" ]] && (( frei < ${ABSCHLUSS_GRAFIK_MB:-3200} )) \
      && curl -s -m 5 "$comfy/queue" | grep -q '"queue_running": \[\], "queue_pending": \[\]'; then
      curl -s -m 10 -X POST -H 'Content-Type: application/json' -d '{"unload_models": true, "free_memory": true}' "$comfy/free" > /dev/null || true
      sleep 3
      frei="$(ssh -o BatchMode=yes "$host" 'nvidia-smi --query-gpu=memory.free --format=csv,noheader,nounits' 2> /dev/null | head -1 | tr -dc 0-9)"
      echo "Bildserver untätig – Modell aus dem Grafikspeicher entladen ($frei MB frei)"
    fi
    if [[ -n "$frei" ]] && (( frei < ${ABSCHLUSS_GRAFIK_MB:-3200} )); then
      lokal=1
      ort="Grafikspeicher des Rechenservers knapp ($frei MB frei) – Lauf lokal"
      echo "$ort"
    fi
  fi
fi

if [[ $lokal == 1 ]]; then
  # Lokal ein Platz (der Rechner des Auftraggebers), mehr mit PLAETZE_LOKAL
  platz=0; gewartet=0
  while [[ $platz == 0 ]]; do
    for i in $(seq 1 "${PLAETZE_LOKAL:-1}"); do
      if mkdir "/tmp/dg-abschluss-$i.sperre" 2>/dev/null; then platz=$i; break; fi
      # Sperre eines abgebrochenen Laufs: Prozess gibt es nicht mehr
      sp="/tmp/dg-abschluss-$i.sperre"
      if [[ -f "$sp/pid" ]]; then kill -0 "$(cat "$sp/pid")" 2>/dev/null || rm -rf "$sp"
      elif [[ -n "$(find "$sp" -maxdepth 0 -mmin +2 2>/dev/null)" ]]; then rm -rf "$sp"; fi
    done
    [[ $platz != 0 ]] && break
    [[ $gewartet == 0 ]] && echo "Auf diesem Rechner läuft schon eine Abschlussprüfung – warte auf einen freien Platz …"
    (( gewartet >= warte_max )) && { echo "Kein Platz frei nach $warte_max s." >&2; exit 4; }
    sleep 20; gewartet=$((gewartet + 20))
  done
  echo $$ > "/tmp/dg-abschluss-$platz.sperre/pid"
  trap 'rm -f "$statusdatei"; rm -rf "/tmp/dg-abschluss-'"$platz"'.sperre"' EXIT
  basis="${ABSCHLUSS_ORDNER:-/var/tmp}/dg-abschluss-$platz"
  export WORKERS="${WORKERS:-$([[ ${parallel[0]} == --parallel ]] && echo 4 || echo 1)}"
  export PORT_BASIS=$((4900 + (platz - 1) * 200))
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
  bash "$kopie/packages/app/werkzeuge/abschluss-lauf.sh" "$ergebnis" "${parallel[@]}" "${aufnahmen[@]}" "${browser[@]}" "${schritte[@]}" || rc=$?
else
  ssh_() { ssh -o BatchMode=yes "$host" "$@"; }
  # Auf dem Server zwei Plätze (PLAETZE_SERVER): eigener Ordner und eigener Portbereich je Lauf. Die Sperre ist ein
  # Ordner mit der Kennung des Laufs; liegt sie da, ohne dass dort ein Lauf arbeitet, stammt sie von einem Abbruch.
  platz=0; gewartet=0
  while [[ $platz == 0 ]]; do
    for i in $(seq 1 "${PLAETZE_SERVER:-2}"); do
      z="/tmp/drachen/abschluss-$i"
      if ssh_ "bash -s -- '$z'" <<'SPERRE'
z="$1"; mkdir -p /tmp/drachen
# Verwaist: kein Lauf arbeitet dort, und die Sperre ist älter als zehn Minuten (Übertragen und npm ci brauchen Zeit).
if [ -d "$z.sperre" ] && ! pgrep -f "abschluss-lauf[.]sh $z/" > /dev/null && [ -n "$(find "$z.sperre" -maxdepth 0 -mmin +10)" ]; then rm -rf "$z.sperre"; fi
mkdir "$z.sperre" 2> /dev/null
SPERRE
      then platz=$i; break; fi
    done
    [[ $platz != 0 ]] && break
    [[ $gewartet == 0 ]] && echo "Auf dem Server sind alle Plätze belegt – warte auf einen freien …"
    (( gewartet >= warte_max )) && { echo "Kein Platz frei nach $warte_max s." >&2; exit 4; }
    sleep 30; gewartet=$((gewartet + 30))
  done
  ziel="/tmp/drachen/abschluss-$platz"
  port_basis=$((4900 + (platz - 1) * 200))
  sperre_weg() { rm -f "$statusdatei"; ssh -o BatchMode=yes "$host" "rm -rf '$ziel.sperre'" 2> /dev/null || true; }
  trap sperre_weg EXIT
  ergebnis="$ziel/.ergebnis"
  echo "Platz $platz auf dem Server ($ziel, Ports ab $port_basis)"

  # Stand übertragen: alles außer node_modules (und dem Merker für npm ci) ersetzen
  ssh_ "mkdir -p '$ziel' && cd '$ziel' \
    && find . -mindepth 1 -maxdepth 1 ! -name node_modules ! -name .npm-stand ! -name packages -exec rm -rf {} + \
    && { [ ! -d packages ] || find packages -mindepth 2 -maxdepth 2 ! -name node_modules -exec rm -rf {} +; }"
  git -C "$wurzel" archive "$rev" | ssh_ "tar -x -C '$ziel' && printf '%s\n' $(printf '%q' "$kennung") > '$ziel/.abschluss-stand'"
  ssh_ "cd '$ziel' && { cmp -s package-lock.json .npm-stand 2>/dev/null || { echo 'npm ci …'; npm ci --no-audit --no-fund > /dev/null && cp package-lock.json .npm-stand; }; }"

  # Prüfen: mit Pseudo-Terminal, damit ein Abbruch hier (Strg+C) dort als SIGHUP ankommt und der Lauf aufräumt.
  # Caches von Fontconfig und Mesa bleiben im Arbeitsordner (dort nur unter /tmp/drachen schreiben).
  # Im Hintergrund mit Warten, damit ein Abbruch dieses Skripts (TERM, INT, HUP) die Verbindung beendet: Erst dann
  # kommt dort SIGHUP an, und der Lauf räumt auf. Ohne das liefe er auf dem Server weiter.
  rc=0
  # Die Browser von Playwright liegen für beide Plätze gemeinsam unter /tmp/drachen/ms-playwright (nicht im Nutzer-Cache).
  ssh -q -o BatchMode=yes -tt "$host" "cd '$ziel' && XDG_CACHE_HOME='$ziel/.cache' XDG_CONFIG_HOME='$ziel/.config' \
    PLAYWRIGHT_BROWSERS_PATH=/tmp/drachen/ms-playwright GRAFIK=gpu PORT_BASIS=$port_basis \
    nice -n 10 bash packages/app/werkzeuge/abschluss-lauf.sh '$ergebnis' ${parallel[*]} ${aufnahmen[*]} ${browser[*]} ${schritte[*]}" > >(sed -u 's/\r$//') &
  ssh_pid=$!
  trap 'kill "$ssh_pid" 2> /dev/null; exit 130' INT TERM HUP
  wait "$ssh_pid" || rc=$?
  trap - INT TERM HUP

  # Bilder und Berichte zurückholen (Profile, Build und Zwischendateien bleiben dort)
  ergebnis_lokal="/tmp/dg-abschluss-ergebnis-$$"
  rm -rf "$ergebnis_lokal" && mkdir -p "$ergebnis_lokal"
  rsync -a --exclude 'dist/' --exclude 'profile/' --exclude 'tmp/' "$host:$ergebnis/" "$ergebnis_lokal/"
  ergebnis="$ergebnis_lokal"
fi

# Ablegen wie bisher: screenshots/<art>/, JPEG → WebP und Übersicht
for art in durchspiel fenster raeume demo playwright; do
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
[[ -d "$screenshots/playwright/bericht" ]] && echo "Playwright-Bericht (Spuren der Fehlschläge): npx playwright show-report packages/app/screenshots/playwright/bericht"
[[ "${ergebnis_lokal:-}" == /tmp/dg-abschluss-ergebnis-* ]] && rm -rf "$ergebnis_lokal"
exit $rc
