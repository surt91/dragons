#!/usr/bin/env bash
# Entwirft Stimmen und spricht Aufnahmen auf dem Rechenserver, prüft sie und holt sie zurück.
#
#   werkzeuge/stimmen/stimmen.sh [--behalten] [--karte] <auftrag.json> <zielordner>
#
# Aufbau des Auftrags, Verfahren und Fallen: README.md in diesem Ordner.
# Läuft neben der Bilderzeugung: nur CPU, höchstens 12 Kerne, niedrigste Priorität, feste Speichergrenze.
# Mit --karte spricht die Grafikkarte (für viele Aufnahmen): Der Bildserver gibt vorher seine Modelle frei und lädt sie
# beim nächsten Bild wieder.
# Die Modelle bleiben dort in ~/drachen-sprachmodelle. Alles andere liegt unter /tmp/drachen/stimmen und wird am Ende
# gelöscht (mit --behalten bleibt es für den nächsten Lauf).
set -euo pipefail
{ # Klammer bis zum Ende: So liest die Shell alles vorab, und Änderungen am Skript stören keinen laufenden Auftrag

hier="$(cd "$(dirname "$0")" && pwd)"
behalten="" karte=""
while [[ "${1:-}" == --* ]]; do case "$1" in --behalten) behalten=1 ;; --karte) karte=1 ;; *) break ;; esac; shift; done
[[ $# -eq 2 && -f "$1" ]] || { sed -n '2,11p' "$0" >&2; exit 2; }
auftrag="$1" ziel="$2"
python3 -m json.tool "$auftrag" >/dev/null

host="${RECHEN_HOST:-}"
[[ -n "$host" || ! -f "$hier/../../.env" ]] || host="$(sed -n 's/^RECHEN_HOST=//p' "$hier/../../.env" | head -1)"
comfy="${COMFY_URL:-}"
[[ -n "$comfy" || ! -f "$hier/../../.env" ]] || comfy="$(sed -n 's/^COMFY_URL=//p' "$hier/../../.env" | head -1)"
[[ -n "$host" ]] || { echo "RECHEN_HOST fehlt (Umgebung oder .env)." >&2; exit 2; }
dort=/tmp/drachen/stimmen
fern() { ssh -o BatchMode=yes "$host" "$@"; }

if fern "kill -0 \$(cat $dort/pid 2>/dev/null) 2>/dev/null"; then echo "Dort läuft schon ein Stimmenauftrag." >&2; exit 1; fi
fern "rm -rf $dort/aus $dort/pid $dort/wartet && mkdir -p $dort/aus $dort/cache ~/drachen-sprachmodelle"
rsync -a "$hier"/{rechnen.py,pruefen.py,schluss.py,stimmen.json,vorlagen} "$host:$dort/"
rsync -a "$auftrag" "$host:$dort/auftrag.json"

fern "cat > $dort/lauf.sh" <<'DORT'
set -uo pipefail
cd /tmp/drachen/stimmen && echo $$ >pid && ulimit -c 0
export UV_CACHE_DIR=$PWD/cache/uv UV_PYTHON_INSTALL_DIR=$PWD/py UV_NO_CONFIG=1 TMPDIR=$PWD/cache XDG_CACHE_HOME=$PWD/cache
export HF_HOME=$PWD/cache/hf HF_HUB_CACHE=$HOME/drachen-sprachmodelle HF_HUB_DISABLE_TELEMETRY=1 HF_HUB_DISABLE_IMPLICIT_TOKEN=1
karte="${1:-}"
[[ -n "$karte" ]] && umgebung=v-karte technik=cu128 prozesse=1 CUDA_MODULE_LOADING=EAGER || { umgebung=v-qwen technik=cpu prozesse=3; export CUDA_VISIBLE_DEVICES=""; }
export CUDA_MODULE_LOADING="${CUDA_MODULE_LOADING:-LAZY}" OMP_NUM_THREADS=4 MKL_NUM_THREADS=4
umgebung() { [[ -x $1/bin/python ]] || { uv venv -q --managed-python -p 3.12 "$1" && uv pip install -q -p "$1/bin/python" --torch-backend "$2" "${@:3}"; }; }
laden() { $umgebung/bin/python -c 'import sys; from huggingface_hub import snapshot_download as s; s(sys.argv[1])' "$1" >"cache/$(basename "$1").log" 2>&1 || { echo "FEHLER beim Laden von $1"; tail -2 "cache/$(basename "$1").log"; return 1; }; }
parallel() { # <Prozesse> <Befehl …>, jeder bekommt <i>/<Prozesse>; gezielt warten, denn nebenher laufen Downloads
  local i n=$1 ps=() schlecht=0 log="cache/${*: -1}"
  for ((i = 0; i < n; i++)); do "${@:2}" "$i/$n" 2>"$log-$i.log" & ps+=($!); done
  for ((i = 0; i < n; i++)); do wait "${ps[$i]}" || { schlecht=1; echo "FEHLER: $(grep . "$log-$i.log" | grep -i "error" | tail -1)"; }; done
  return $schlecht
}
rechnen() { parallel $prozesse $umgebung/bin/python rechnen.py "$1" > >(grep --line-buffered '^F'); }

uv python install -q --no-bin 3.12
umgebung $umgebung $technik qwen-tts soundfile & umgebung v-pruef cpu faster-whisper jiwer librosa soundfile requests & wait
rm -rf cache/uv
grep -q '"beschreibung"' auftrag.json && entwurf=1 || entwurf=""
[[ -n "$entwurf" ]] && { laden Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign & e=$!; }
laden Qwen/Qwen3-TTS-12Hz-1.7B-Base & b=$!
laden Systran/faster-whisper-medium & w=$!
if [[ -n "$entwurf" ]]; then wait $e && rechnen entwuerfe || exit 1; fi
wait $b || exit 1
# Neben dem Bildserver kann der Karte trotzdem der Speicher ausgehen; ein neuer Versuch spricht nur, was noch fehlt
for versuch in {1..20}; do rechnen aufnahmen && break; [[ -n "$karte" && $versuch -lt 20 ]] || exit 1; done
wait $w && parallel 3 v-pruef/bin/python pruefen.py || exit 1
v-pruef/bin/python -c 'import glob, json; json.dump({k: v for d in sorted(glob.glob("aus/pruefung-*.json")) for k, v in json.load(open(d)).items()}, open("aus/pruefung.json", "w"), ensure_ascii=False, indent=1)' && rm aus/pruefung-*.json
echo ENDE
DORT

# Den Bildserver um Platz bitten, solange Qwen darauf wartet: Er gibt ihn erst nach dem laufenden Bild frei, abgebrochen wird nichts.
bitte_um_platz() {
  while sleep 10; do
    fern "test -e $dort/wartet" </dev/null || continue
    curl -fsS -m 20 -X POST -H "Content-Type: application/json" -d '{"unload_models": true, "free_memory": true}' "$comfy/free" >/dev/null || true
  done
}
[[ -z "$karte" ]] || { bitte_um_platz & trap "kill $! 2>/dev/null" EXIT; }

# Der Lauf hängt nicht an der Verbindung; hier wird nur mitgelesen.
fern "cd $dort && : >lauf.log && (setsid systemd-run --user --scope -q -p MemoryMax=18G -p MemorySwapMax=0 -p CPUWeight=10 -p IOWeight=10 nice -n 19 bash $dort/lauf.sh $karte >>lauf.log 2>&1 </dev/null &)
  sleep 3; tail -n +1 -f lauf.log & t=\$!; while kill -0 \$(cat pid) 2>/dev/null; do sleep 2; done; sleep 1; kill \$t; grep -q '^ENDE' lauf.log" || { echo "Abgebrochen; die Protokolle liegen auf dem Server in $dort/cache." >&2; exit 1; }
mkdir -p "$ziel"
rsync -a "$host:$dort/aus/" "$ziel/"
cp "$auftrag" "$ziel/auftrag.json"
[[ -n "$behalten" ]] || fern "rm -rf $dort"
echo "Aufnahmen: $ziel"
exit 0
}
