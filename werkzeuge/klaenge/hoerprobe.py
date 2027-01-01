#!/usr/bin/env python3
"""Hörseite mit allen Kandidaten aus klaenge.json: python3 werkzeuge/klaenge/hoerprobe.py <ausgabe.html> [id,id]"""
import json
import pathlib
import subprocess
import sys

HIER = pathlib.Path(__file__).resolve().parent
GESCHNITTEN = HIER.parents[1] / "input/klaenge/geschnitten"
klaenge = json.loads((HIER / "klaenge.json").read_text())["klaenge"]
namen = sys.argv[2].split(",") if len(sys.argv) > 2 else list(klaenge)
abschnitte = []
for name in namen:
    k = klaenge[name]
    proben = sorted(GESCHNITTEN.glob(f"{name}-*.wav"))
    drin = ", ".join(chr(65 + i) for i, p in enumerate(proben) if int(p.stem.rsplit("-", 1)[1]) in k["seeds"])
    abschnitte.append({"titel": name, "frage": k["gruppe"], "text": f"{k['wofuer']}. Eingebaut: {drin}.", "proben": [p.name for p in proben]})
seite = GESCHNITTEN / "seite.json"
seite.write_text(json.dumps({"titel": "Soundeffekte der Minispiele", "abschnitte": abschnitte}, ensure_ascii=False))
subprocess.run([sys.executable, HIER.parent / "stimmen/hoerseite.py", seite, sys.argv[1]], check=True)
