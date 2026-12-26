"""Papierreste aus schon freigestellten Figuren und Porträts lösen: weiße Flächen zwischen Arm und Körper oder in
Haarschlaufen und der helle Saum am Umriss (Befund des Auftraggebers 2026-12-26).

Entstehung: `freistellen.alpha_papier` und das Freistellen vor Grün füllen eingeschlossene Löcher ganz, weil die Lichter
im Gesicht offenes Papier sind. Der Papiergrund ist reinweiß, gemalte helle Stoffe sind cremefarben; daran werden sie hier
unterschieden. Am Übergang zur Tusche wird Weiß aus der Farbe herausgerechnet, statt hart abzuschneiden.

    python3 -I werkzeuge/raeume/papierreste.py [--schreiben] figuren/tieraerztin-hella portraets/odila …

Ohne `--schreiben` entsteht nur der Bogen /tmp/papierreste.png: vorher, entfernte Stellen in Magenta, nachher auf dunklem
Grund. Immer zuerst ansehen: Reinweiß gemalte Stoffe und Zähne sind kein Papier. Ein Feld schützt sie:
`portraets/kundschafterin-merle!170,203,235,222` (x0,y0,x1,y1 in Bildpixeln).
Danach `python3 packages/app/werkzeuge/raumbilder.py --nur=…`; das Bildmaß bleibt, Anker und Schatten gelten weiter.
"""

from __future__ import annotations

import json
import sys
import time
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

BILDER = Path(__file__).resolve().parents[2] / "packages/app/src/raeume/bilder"
KERN_FLAECHE = 25      # px: ab dieser Größe gilt eine reinweiße Insel als Papier, wenn sie
KERN_NAEHE = 45        # px an den Umriss heranreicht (sonst träfe es Zähne und Augen)
RAND_FLAECHE = 5       # px: kleinere Inseln nur nah am Umriss
RAND_NAEHE = 22        # px
SAUM = 4               # px, so weit darf der Umriss nach innen wandern


def loesen(bild: Image.Image, schutz: tuple[int, ...] | None = None) -> tuple[Image.Image, np.ndarray]:
    """Bild ohne Papierreste und Maske der Stellen, an denen Deckung verloren ging."""
    x = np.asarray(bild.convert("RGBA"), np.float32)
    farbe, a = x[..., :3], x[..., 3] / 255
    glatt = ndimage.uniform_filter(farbe, (3, 3, 1))
    hell, satt = glatt.min(2), glatt.max(2) - glatt.min(2)
    aussen = np.pad(a, 1) < 0.1
    abstand = ndimage.distance_transform_edt(~aussen)[1:-1, 1:-1]
    aussen = aussen[1:-1, 1:-1]

    kern = (a > 0.45) & (hell > 238) & (satt < 10)
    lab, n = ndimage.label(kern)
    if schutz:
        kern[schutz[1]:schutz[3], schutz[0]:schutz[2]] = False
    papier = np.zeros_like(kern)
    if n:
        nr = range(1, n + 1)
        flaeche, nah = ndimage.sum(kern, lab, nr), ndimage.minimum(abstand, lab, nr)
        papier = np.isin(lab, [i for i, f, d in zip(nr, flaeche, nah) 
                               if (f >= KERN_FLAECHE and d < KERN_NAEHE) or (f >= RAND_FLAECHE and d < RAND_NAEHE)])

    roh_hell, roh_satt = farbe.min(2), farbe.max(2) - farbe.min(2)
    weisslich = (roh_hell > 222) & (roh_satt < 16)
    innen = ndimage.binary_dilation(papier, mask=weisslich | papier, iterations=12)
    saum = ndimage.binary_dilation(aussen, mask=weisslich | aussen, iterations=SAUM)
    weg = innen | saum

    # Übergang: Deckung aus dem Weißanteil gegen die dunkelste Farbe daneben, Weiß aus der Farbe gerechnet
    ring = ndimage.binary_dilation(weg, iterations=2) & ~weg & (a > 0.1) & (roh_satt < 60) & (roh_hell > 90)
    tusche = ndimage.minimum_filter(np.where(a > 0.5, roh_hell, 255), 5)
    deckung = np.clip((255 - roh_hell) / np.maximum(255 - tusche, 60), 0, 1)
    neu_a = np.where(weg, 0, np.where(ring, np.minimum(a, deckung), a))
    d = np.maximum(deckung, 0.15)[..., None]
    neu_farbe = np.where(ring[..., None], np.clip((farbe - 255 * (1 - d)) / d, 0, 255), farbe)
    aus = np.dstack([neu_farbe, neu_a * 255]).round().astype(np.uint8)
    return Image.fromarray(aus), (a - neu_a) > 0.35


def auf_dunkel(bild: Image.Image) -> Image.Image:
    grund = Image.new("RGBA", bild.size, (40, 30, 110, 255))
    grund.alpha_composite(bild)
    return grund.convert("RGB")


def main() -> None:
    schreiben = "--schreiben" in sys.argv
    reihen = []
    for k in [a for a in sys.argv[1:] if not a.startswith("--")]:
        k, _, feld = k.partition("!")
        pfad = BILDER / f"{k}.webp"
        alt = Image.open(pfad).convert("RGBA")
        neu, weg = loesen(alt, tuple(int(v) for v in feld.split(",")) if feld else None)
        marke = np.asarray(auf_dunkel(alt)).copy()
        marke[weg] = (255, 0, 255)
        reihen.append([auf_dunkel(alt), Image.fromarray(marke), auf_dunkel(neu)])
        print(f"{k}: {int(weg.sum())} px gelöst")
        if schreiben:
            neu.save(pfad, quality=90, alpha_quality=95, method=6)
            herkunft = pfad.with_suffix(".herkunft.json")
            if herkunft.exists():
                meta = json.loads(herkunft.read_text())
                meta["papierreste"] = {"werkzeug": "werkzeuge/raeume/papierreste.py", "datum": time.strftime("%Y-%m-%d")}
                herkunft.write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n")
    bogen = Image.new("RGB", (sum(sum(b.width for b in r) + 20 for r in reihen), max(r[0].height for r in reihen)))
    x = 0
    for r in reihen:
        for b in r:
            bogen.paste(b, (x, 0))
            x += b.width
        x += 20
    bogen.save("/tmp/papierreste.png")


if __name__ == "__main__":
    main()
