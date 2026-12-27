#!/usr/bin/env bash
# Entwirft Stimmen und spricht Aufnahmen auf dem Rechenserver, prüft sie und holt sie zurück.
#
#   werkzeuge/stimmen/stimmen.sh <auftrag.json> <zielordner>
#
# Aufbau des Auftrags, Verfahren und Fallen: README.md in diesem Ordner.
# Läuft neben der Bilderzeugung: nur CPU, höchstens 12 Kerne, niedrigste Priorität, feste Speichergrenze.
# Die Modelle bleiben dort in ~/drachen-sprachmodelle. Alles andere liegt unter /tmp/drachen/stimmen und wird am Ende
# gelöscht (mit --behalten bleibt es für den nächsten Lauf).
set -euo pipefail

hier="$(cd "$(dirname "$0")" && pwd)"
behalten=""
[[ "${1:-}" == "--behalten" ]] && { behalten=1; shift; }
[[ $# -eq 2 && -f "$1" ]] || { sed -n '2,9p' "$0" >&2; exit 2; }
auftrag="$1" ziel="$2"
python3 -m json.tool "$auftrag" >/dev/null

host="${RECHEN_HOST:-}"
[[ -n "$host" || ! -f "$hier/../../.env" ]] || host="$(sed -n 's/^RECHEN_HOST=//p' "$hier/../../.env" | head -1)"
[[ -n "$host" ]] || { echo "RECHEN_HOST fehlt (Umgebung oder .env)." >&2; exit 2; }
dort=/tmp/drachen/stimmen
fern() { ssh -o BatchMode=yes "$host" "$@"; }

if fern "kill -0 \$(cat $dort/pid 2>/dev/null) 2>/dev/null"; then echo "Dort läuft schon ein Stimmenauftrag." >&2; exit 1; fi
fern "rm -rf $dort/aus $dort/pid && mkdir -p $dort/aus $dort/cache ~/drachen-sprachmodelle"
rsync -a "$hier"/{rechnen.py,pruefen.py,schluss.py,stimmen.json,vorlagen} "$host:$dort/"
rsync -a "$auftrag" "$host:$dort/auftrag.json"

fern "cat > $dort/lauf.sh" <<'DORT'
set -uo pipefail
cd /tmp/drachen/stimmen && echo $$ >pid && ulimit -c 0
export UV_CACHE_DIR=$PWD/cache/uv UV_PYTHON_INSTALL_DIR=$PWD/py UV_NO_CONFIG=1 TMPDIR=$PWD/cache XDG_CACHE_HOME=$PWD/cache
export HF_HOME=$PWD/cache/hf HF_HUB_CACHE=$HOME/drachen-sprachmodelle HF_HUB_DISABLE_TELEMETRY=1 HF_HUB_DISABLE_IMPLICIT_TOKEN=1
export CUDA_VISIBLE_DEVICES="" OMP_NUM_THREADS=4 MKL_NUM_THREADS=4
umgebung() { [[ -x $1/bin/python ]] || { uv venv -q --managed-python -p 3.12 "$1" && uv pip install -q -p "$1/bin/python" --torch-backend cpu "${@:2}"; }; }
laden() { v-qwen/bin/python -c 'import sys; from huggingface_hub import snapshot_download as s; s(sys.argv[1])' "$1" >"cache/$(basename "$1").log" 2>&1 || { echo "FEHLER beim Laden von $1"; tail -2 "cache/$(basename "$1").log"; return 1; }; }
rechnen() { # drei Prozesse zu vier Kernen; gezielt auf sie warten, denn nebenher laufen Downloads
  local i ps=() schlecht=0
  for i in 0 1 2; do v-qwen/bin/python rechnen.py "$1" "$i/3" 2>"cache/$1-$i.log" > >(grep --line-buffered '^FERTIG') & ps+=($!); done
  for i in 0 1 2; do wait "${ps[$i]}" || { schlecht=1; echo "FEHLER: $(tail -1 "cache/$1-$i.log")"; }; done
  return $schlecht
}

uv python install -q --no-bin 3.12
umgebung v-qwen qwen-tts soundfile & umgebung v-pruef faster-whisper jiwer librosa soundfile requests & wait
rm -rf cache/uv
grep -q '"beschreibung"' auftrag.json && entwurf=1 || entwurf=""
[[ -n "$entwurf" ]] && { laden Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign & e=$!; }
laden Qwen/Qwen3-TTS-12Hz-1.7B-Base & b=$!
laden Systran/faster-whisper-medium & w=$!
if [[ -n "$entwurf" ]]; then wait $e && rechnen entwuerfe || exit 1; fi
wait $b && rechnen aufnahmen || exit 1
wait $w && v-pruef/bin/python pruefen.py 2>cache/pruefen.log || { echo "FEHLER beim Prüfen: $(tail -1 cache/pruefen.log)"; exit 1; }
echo ENDE
DORT

# Der Lauf hängt nicht an der Verbindung; hier wird nur mitgelesen.
fern "cd $dort && : >lauf.log && (setsid systemd-run --user --scope -q -p MemoryMax=18G -p MemorySwapMax=0 -p CPUWeight=10 -p IOWeight=10 nice -n 19 bash $dort/lauf.sh >>lauf.log 2>&1 </dev/null &)
  sleep 3; tail -n +1 -f lauf.log & t=\$!; while kill -0 \$(cat pid) 2>/dev/null; do sleep 2; done; sleep 1; kill \$t; grep -q '^ENDE' lauf.log" || { echo "Abgebrochen; die Protokolle liegen auf dem Server in $dort/cache." >&2; exit 1; }
mkdir -p "$ziel"
rsync -a "$host:$dort/aus/" "$ziel/"
cp "$auftrag" "$ziel/auftrag.json"
[[ -n "$behalten" ]] || fern "rm -rf $dort"
echo "Aufnahmen: $ziel"
