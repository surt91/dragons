"""Bronzene Preisrosette aus der silbernen tönen: Beide sind dasselbe Stück, nur der Stoff hat eine andere Farbe.

Die bronzene Fassung von Nano Banana (2026-12-28) blieb so hart überzeichnet wie das alte Bild, die silberne ist sauber. Der Stoff ist grau, das
Holz farbig: Ein Farbverlauf (`VERLAUF`, Helligkeit → Farbe) legt sich nach der Sättigung nur auf den Stoff.

    python3 -I werkzeuge/raeume/rosette_bronze.py <silber.png> <bronze.png>     # danach nano_liefern.py
"""

from __future__ import annotations

import sys

import numpy as np
from PIL import Image
from scipy import ndimage

#: Helligkeit des Silbers → Farbe der Bronze
VERLAUF = ((0, (20, 11, 7)), (60, (64, 35, 20)), (120, (114, 67, 38)), (180, (156, 98, 57)), (225, (188, 128, 80)), (255, (232, 190, 144)))


def toenen(bild: Image.Image) -> Image.Image:
    x = np.asarray(bild.convert("RGBA")).astype(np.float32)
    rgb, alpha = x[..., :3], x[..., 3]
    hell = rgb @ np.float32([0.299, 0.587, 0.114])
    # Farbigkeit im Umfeld, nur über deckende Pixel: Einzelne dunkle Striche im Stoff und graue im Holz zählen nicht
    f = bild.width / 1536
    deckt = (alpha > 128).astype(np.float32)
    def mittel(w: np.ndarray) -> np.ndarray:
        return ndimage.gaussian_filter(w * deckt, 9 * f) / np.maximum(ndimage.gaussian_filter(deckt, 9 * f), 1e-3)
    farbig = mittel(rgb.max(2) - rgb.min(2)) / np.maximum(mittel(rgb.max(2)), 1)
    stoff = np.clip((0.31 - farbig) / 0.1, 0, 1)[..., None]
    stellen = [h for h, _ in VERLAUF]
    bronze = np.stack([np.interp(hell, stellen, [c[k] for _, c in VERLAUF]) for k in range(3)], -1)
    return Image.fromarray(np.dstack([rgb * (1 - stoff) + bronze * stoff, alpha]).clip(0, 255).astype(np.uint8), "RGBA")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        raise SystemExit(__doc__)
    toenen(Image.open(sys.argv[1])).save(sys.argv[2])
