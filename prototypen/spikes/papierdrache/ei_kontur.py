"""Tintenkontur des Eis aufhellen (Auflage C, Arbeitspaket 3).

Das gezeichnete Ei (Satz `federzeichnung`) trägt eine kräftige, fast schwarze Kontur; neben den Drachen ohne
Tuschelinie wirkte es zu hart. Dieses Werkzeug hellt nur den Rand auf: Im Band entlang der Alphakante (bis
`BAND` Bildpunkte nach innen, weich auslaufend) wird die Dunkelheit jedes Bildpunkts auf den Anteil `ANTEIL` gesenkt
(Grau → Papierton). Innen (Schalenfläche, Schraffur fern vom Rand) bleibt alles, der Alphakanal ist bitgleich.

Quelle ist immer das Ei des Satzes (prototypen/spikes/papierdrache/teile/federzeichnung/ei.png), das Werkzeug ist also
wiederholbar. Aufruf (aus dem Projektwurzelverzeichnis):
    python3 -I prototypen/spikes/papierdrache/ei_kontur.py [--anteil=0.3] [--band=16] [--liefern]
Ohne `--liefern` entsteht nur teile/ei-kontur/ei.png zum Ansehen; mit `--liefern` wird es nach
packages/darstellung/assets/teile/ei.png geschrieben und die Herkunft in ei.json ergänzt.
"""

from __future__ import annotations

import json
import shutil
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

HIER = Path(__file__).resolve().parent
WURZEL = HIER.parents[2]
QUELLE = HIER / "teile" / "federzeichnung" / "ei.png"
ORDNER = HIER / "teile" / "ei-kontur"
ZIEL = WURZEL / "packages" / "darstellung" / "assets" / "teile"
PAPIER = 216   # Papierton der Schale (Grundton des Eis, siehe teile_umzeichnen.py GRUNDTON)


def wert(name: str, standard: str) -> str:
    return next((a.split("=", 1)[1] for a in sys.argv if a.startswith(f"--{name}=")), standard)


def abstand_zum_rand(alpha: np.ndarray, band: int) -> np.ndarray:
    """Abstand (Bildpunkte, bis `band`) jedes deckenden Punkts zur Alphakante, durch wiederholtes Erodieren."""
    deckend = Image.fromarray(((alpha > 127) * 255).astype(np.uint8))
    abstand = np.full(alpha.shape, float(band), np.float32)
    aktuell = deckend
    for d in range(band):
        innen = np.asarray(aktuell) > 127
        if d == 0:
            abstand[~innen] = 0
        aktuell = aktuell.filter(ImageFilter.MinFilter(3))
        weiter = np.asarray(aktuell) > 127
        abstand[innen & ~weiter] = d
    return abstand


def main() -> None:
    anteil, band = float(wert("anteil", "0.3")), int(wert("band", "16"))
    bild = Image.open(QUELLE).convert("LA")
    grau = np.asarray(bild.getchannel("L"), np.float32)
    alpha = np.asarray(bild.getchannel("A"))
    d = abstand_zum_rand(alpha, band)
    # voll aufgehellt bis 2/3 des Bandes, dann weich auslaufend
    t = np.clip((d - band * 0.66) / (band * 0.34), 0, 1)
    w = 1 - t * t * (3 - 2 * t)
    dunkel = np.clip(PAPIER - grau, 0, None)
    neu = np.where(grau < PAPIER, PAPIER - dunkel * (1 - (1 - anteil) * w), grau)
    neu = np.clip(neu, 10, 255)
    aus = Image.merge("LA", [Image.fromarray(neu.astype(np.uint8)), bild.getchannel("A")])
    ORDNER.mkdir(parents=True, exist_ok=True)
    aus.save(ORDNER / "ei.png", optimize=True)
    print(f"teile/ei-kontur/ei.png: Kontur auf {anteil:.0%} der Dunkelheit, Band {band} px", flush=True)
    if "--liefern" in sys.argv:
        shutil.copy(ORDNER / "ei.png", ZIEL / "ei.png")
        herkunft = json.loads((ZIEL / "ei.json").read_text())
        herkunft["kontur"] = {
            "werkzeug": "prototypen/spikes/papierdrache/ei_kontur.py", "anteil": anteil, "band": band,
            "geliefert": "2026-11-13, Auflage C zu Arbeitspaket 3: Tintenkontur aufgehellt, Alpha unverändert",
        }
        (ZIEL / "ei.json").write_text(json.dumps(herkunft, ensure_ascii=False, indent=2) + "\n")
        print("geliefert: packages/darstellung/assets/teile/ei.png", flush=True)


if __name__ == "__main__":
    main()
