"""Auswahl pflegen: Rohbild je Export-Ziel in auswahl.json eintragen (oder austragen).

Aufruf: python3 -I werkzeuge/raeume/waehlen.py ziel=stem [ziel=stem …] [ziel=- …]
Beispiel: python3 -I werkzeuge/raeume/waehlen.py stadt/markt=markt-s2 bruthaus/nest=nest-s1
Gewarnt wird bei unbekannten Zielen, fehlenden Rohbildern und bei Rohbildern, die der Nieten-Filter verworfen hat.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from bausteine import AUSWAHL_DATEI, rohpfad  # noqa: E402
from katalog import ZIELE  # noqa: E402


def main() -> None:
    daten = json.loads(AUSWAHL_DATEI.read_text()) if AUSWAHL_DATEI.exists() else {}
    for arg in sys.argv[1:]:
        ziel, _, stem = arg.partition("=")
        if ziel not in ZIELE:
            print(f"Warnung: {ziel} steht nicht in katalog.ZIELE")
        if stem == "-":
            daten.pop(ziel, None)
            print(f"{ziel}: ausgetragen")
            continue
        try:
            pfad = rohpfad(stem)
        except FileNotFoundError:
            print(f"{ziel}: Rohbild {stem} nicht gefunden – nicht eingetragen")
            continue
        meta_pfad = pfad.with_suffix(".json")
        if meta_pfad.exists() and "niete" in json.loads(meta_pfad.read_text()).get("urteil", ""):
            print(f"Warnung: {stem} gilt laut Nieten-Filter als Niete")
        daten[ziel] = stem
        print(f"{ziel} ← {stem}")
    kopf = {k: v for k, v in daten.items() if k.startswith("_")}
    rest = dict(sorted((k, v) for k, v in daten.items() if not k.startswith("_")))
    AUSWAHL_DATEI.write_text(json.dumps({**kopf, **rest}, indent=2, ensure_ascii=False) + "\n")


if __name__ == "__main__":
    main()
