#!/usr/bin/env bash
# Alle Ziele × Varianten parallel rechnen, danach auswerten.
#   ./alle.sh [Seeds]      (Standard 300)
set -euo pipefail
cd "$(dirname "$0")"
SEEDS="${1:-300}"
read -r ZIELE < <(node lauf.ts --liste | sed -n 1p)
VARIANTEN="$(node lauf.ts --liste | sed -n 2p)"
for z in $ZIELE; do
  for v in $VARIANTEN; do
    echo "$z $v"
  done
done | xargs -P "$(nproc)" -n 2 sh -c 'node lauf.ts --ziel "$0" --variante "$1" --seeds '"$SEEDS"
node auswertung.ts > /dev/null
node seltene-ereignisse.ts > ergebnisse/seltene-ereignisse.txt
echo "Fertig: ergebnisse/tabellen.md, ergebnisse/seltene-ereignisse.txt"
