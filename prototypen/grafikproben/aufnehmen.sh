#!/usr/bin/env bash
# Screenshot einer Probenseite: aufnehmen.sh <seite.html?param> <ausgabe.png> [breite] [hoehe]
set -euo pipefail
hier="$(cd "$(dirname "$0")" && pwd)"
url="file://$hier/prozedural/$1"
chromium --headless=new --disable-gpu --hide-scrollbars --no-sandbox --enable-logging=stderr --v=0 \
  --window-size="${3:-1200},${4:-800}" --virtual-time-budget=60000 \
  --screenshot="$2" "$url" 2>&1 | grep -iE "CONSOLE|Uncaught|error" | grep -v -iE "gpu|dbus|sandbox|viz|gles|egl|vaapi|ffmpeg" || true
