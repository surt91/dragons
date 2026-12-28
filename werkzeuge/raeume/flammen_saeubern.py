"""Freigestellte Flammen säubern (Befund 2026-12-28): blasse Holzstücke und wandfarbene Reste neben dem Feuer lösen, Löcher in der Flamme
schließen. Bildmaß und Fußpunkt bleiben, deshalb gelten Anker und Manifest weiter.

    python3 -I werkzeuge/raeume/flammen_saeubern.py [--schreiben]

Ohne `--schreiben` entsteht nur der Bogen probebilder/flammen.png (oben vorher, unten nachher). Ausgang ist der Git-Stand `VORHER`; ein zweiter
Lauf säubert deshalb nicht doppelt.

Feuer ist satt gefärbt oder dunkel (Glut); Holz und Wand sind blass. Der helle Flammenkern ist auch blass, liegt aber ganz im Feuer und bleibt
deshalb über das Füllen der Löcher erhalten. Dünne Tuschestriche des Holzes fallen beim Öffnen der Maske weg.
"""

from __future__ import annotations

import json
import subprocess
import sys
import time
from io import BytesIO
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

sys.path.insert(0, str(Path(__file__).resolve().parent))
from bausteine import herkunft_schreiben  # noqa: E402

WURZEL = Path(__file__).resolve().parents[2]
BILDER = "packages/app/src/raeume/bilder"
WERKZEUG = "werkzeuge/raeume/flammen_saeubern.py"
VORHER = "4ccf690a"
# Je Bild die Helligkeit, bis zu der Unbuntes noch Glut ist: Im großen Feuer sind die Kohlen grau, im mittleren fast schwarz
FLAMMEN = {"bruthaus/flammen-mittel": 125, "bruthaus/flammen-mittel-2": 60, "bruthaus/flammen-mittel-3": 125,
           "bruthaus/flammen-stark": 160, "bruthaus/flammen-stark-2": 160}
NUR_LOECHER = ("hort/glasprisma",)          # hier ist nur ein Loch zu schließen
SATT = 0.5                                  # Sättigung des Feuers
HELLER_RAND = 215                           # so hell ist die Umgebung eines Lochs, das geschlossen wird


def vorlage(schluessel: str) -> np.ndarray:
    roh = subprocess.run(["git", "show", f"{VORHER}:{BILDER}/{schluessel}.webp"], cwd=WURZEL, check=True, capture_output=True).stdout
    return np.asarray(Image.open(BytesIO(roh)).convert("RGBA"), np.float32).copy()


def loecher_schliessen(x: np.ndarray) -> np.ndarray:
    """Eingeschlossene Löcher deckend füllen, Farbe weich aus der Umgebung."""
    voll = x[..., 3] > 250
    loch = ndimage.binary_fill_holes(x[..., 3] > 128) & ~voll
    lab, n = ndimage.label(loch)
    offen = (x[..., 3] <= 128) & loch
    hell = x[..., :3].max(-1)
    echt = []
    for i in np.unique(lab[offen]):         # nur Flecken mit echtem Loch, nicht der weiche Umriss; Lücken zwischen Kohlen (dunkler Rand) bleiben
        rand = ndimage.binary_dilation(lab == i, iterations=6) & voll
        if rand.any() and np.median(hell[rand]) > HELLER_RAND:
            echt.append(i)
    loch = np.isin(lab, echt) & (lab > 0)
    loch = ndimage.binary_dilation(loch, iterations=2) & ndimage.binary_fill_holes(x[..., 3] > 128)
    quelle = (voll & ~loch).astype(np.float32)[..., None]
    farbe, rest = np.zeros_like(x[..., :3]), np.ones(x.shape[:2] + (1,), np.float32)
    for s in (2, 4, 8, 16):                                     # nahe Farben zuerst, weitere nur, wo noch nichts ankam
        g = ndimage.gaussian_filter(quelle, (s, s, 0))
        teil = np.clip(g * 8, 0, 1) * rest
        farbe += teil * ndimage.gaussian_filter(x[..., :3] * quelle, (s, s, 0)) / np.maximum(g, 1e-4)
        rest -= teil
    x[loch, :3] = (farbe / np.maximum(1 - rest, 1e-4))[loch]
    x[loch, 3] = 255
    return x


def feuer(x: np.ndarray, dunkel: int) -> np.ndarray:
    f = ndimage.uniform_filter(x[..., :3], (3, 3, 1))
    hell = f.max(-1)
    satt = (hell - f.min(-1)) / np.maximum(hell, 1)
    deckt = x[..., 3] > 60
    kern = ndimage.binary_opening(deckt & ((satt > SATT) | (hell < dunkel)), iterations=2)
    kern = ndimage.binary_fill_holes(ndimage.binary_closing(kern, iterations=3))
    lab, n = ndimage.label(kern)
    kern = lab == 1 + int(np.argmax(ndimage.sum(kern, lab, range(1, n + 1))))
    # Zurück bis an den Umriss, aber nur über Feuerfarbe: So bleiben die feinen Zungen
    kern = ndimage.binary_propagation(kern, mask=kern | (deckt & (satt > SATT + 0.06)))
    x[..., 3] = np.minimum(x[..., 3], ndimage.gaussian_filter(ndimage.binary_dilation(kern).astype(np.float32), 0.8) * 255)
    lab, n = ndimage.label(ndimage.binary_opening(x[..., 3] > 128))                      # lose Striche unter und neben dem Feuer
    groesstes = lab == 1 + int(np.argmax(ndimage.sum(lab > 0, lab, range(1, n + 1))))
    x[..., 3] *= ndimage.binary_dilation(groesstes, iterations=3)
    return x


def main() -> None:
    fertig = {}
    for k in (*FLAMMEN, *NUR_LOECHER):
        x = vorlage(k)
        fertig[k] = (x.copy(), loecher_schliessen(feuer(x, FLAMMEN[k]) if k in FLAMMEN else x))
    b = max(v.shape[1] for v, _ in fertig.values())
    h = max(v.shape[0] for v, _ in fertig.values())
    blatt = Image.new("RGB", (b * len(fertig), 2 * h), (35, 40, 48))
    for i, paar in enumerate(fertig.values()):
        for j, x in enumerate(paar):
            im = Image.fromarray(x.round().clip(0, 255).astype(np.uint8))
            blatt.paste(im, (i * b, j * h), im)
    ziel = WURZEL / "werkzeuge/raeume/probebilder/flammen.png"
    blatt.save(ziel)
    print(ziel)
    if "--schreiben" not in sys.argv:
        return
    for k, (_, x) in fertig.items():
        pfad = WURZEL / BILDER / f"{k}.webp"
        Image.fromarray(x.round().clip(0, 255).astype(np.uint8)).save(pfad, quality=90, alpha_quality=95, method=6)
        herkunft = json.loads(pfad.with_suffix(".herkunft.json").read_text())
        herkunft_schreiben(pfad, {**herkunft, "gesaeubert": {"werkzeug": WERKZEUG, "vorlage_revision": VORHER, "datum": time.strftime("%Y-%m-%d")}})


if __name__ == "__main__":
    main()
