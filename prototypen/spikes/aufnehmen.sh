#!/usr/bin/env bash
# Screenshot einer Spike-Seite: aufnehmen.sh <pfad-relativ-zu-spikes?param> <ausgabe.png> [breite] [hoehe]
set -euo pipefail
hier="$(cd "$(dirname "$0")" && pwd)"
chromium --headless=new --hide-scrollbars --no-sandbox --enable-logging=stderr --v=0 \
  --use-angle=swiftshader --enable-unsafe-swiftshader \
  --window-size="${3:-1200},${4:-800}" --virtual-time-budget=60000 \
  --screenshot="$2" "file://$hier/$1" 2>&1 | grep -iE "CONSOLE|Uncaught" || true
