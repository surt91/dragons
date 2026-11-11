"""Feste Nachbearbeitung je Stil – bisher nur das 90er-Raster („voll in den 90ern“).

`raster()` bringt ein Bild auf die Auflösung eines 90er-Spiels und auf eine Palette mit wenigen Farben:

1. auf die Bühnengröße bringen (Bühne 1600 × 900) und um `faktor` verkleinern (Flächenmittel):
   Faktor 4 → 400 × 225 („VGA“), Faktor 2 → 800 × 450 („SVGA“)
2. geordnete Rasterung (Bayer-Matrix 8 × 8) mit der Stärke `streuung` – das regelmäßige Muster der Zeit, kein
   Fehlerdiffusions-Rauschen
3. auf die Palette abbilden: eine eigene je Bild (so lud jeder Bildschirm eines VGA-Spiels seine Palette; blasse
   Drachenfarben bleiben erhalten) oder eine gemeinsame (`palette_aus()` über mehrere Bilder) – mit einer
   gemeinsamen Palette über fünf Bilder wurde der blassgoldene Drache der App-Aufnahme grauweiß
4. mit harten Pixeln wieder um `faktor` vergrößern

Im Spiel wäre das ein Schritt der Pipeline (Bilder) und derselbe Schritt als Shader (Drachen, Bühne).

Aufruf zum Ausprobieren:
    python3 -I werkzeuge/stile/nachbearbeitung.py quelle.png ziel.png [--faktor=4] [--farben=256] [--streuung=20]
        [--buehne=1600]
"""

from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
from PIL import Image

BAYER8 = np.array([
    [0, 32, 8, 40, 2, 34, 10, 42], [48, 16, 56, 24, 50, 18, 58, 26],
    [12, 44, 4, 36, 14, 46, 6, 38], [60, 28, 52, 20, 62, 30, 54, 22],
    [3, 35, 11, 43, 1, 33, 9, 41], [51, 19, 59, 27, 49, 17, 57, 25],
    [15, 47, 7, 39, 13, 45, 5, 37], [63, 31, 55, 23, 61, 29, 53, 21]], np.float32) / 64 - 0.5


def klein(bild: Image.Image, faktor: int, buehne: int) -> Image.Image:
    """Bild auf die Breite `buehne` (in Bühnenpixeln) bringen und um `faktor` verkleinern."""
    breite = max(1, round(buehne / faktor))
    hoehe = max(1, round(bild.height * breite / bild.width))
    return bild.convert("RGB").resize((breite, hoehe), Image.BOX)


def palette_aus(bilder: list[Image.Image], farben: int = 256) -> Image.Image:
    """Gemeinsame Palette für mehrere (bereits verkleinerte) Bilder als Palettenbild."""
    hoehe = sum(b.height for b in bilder)
    breite = max(b.width for b in bilder)
    alle = Image.new("RGB", (breite, hoehe))
    y = 0
    for b in bilder:
        # schmalere Bilder über die Breite kacheln, damit keine schwarze Fläche in die Palette eingeht
        for x in range(0, breite, b.width):
            alle.paste(b, (x, y))
        y += b.height
    return alle.quantize(colors=farben, method=Image.Quantize.MEDIANCUT, kmeans=2, dither=Image.Dither.NONE)


def raster(bild: Image.Image, faktor: int = 4, farben: int = 256, streuung: float = 20, buehne: int = 1600,
           palette: Image.Image | None = None) -> Image.Image:
    """90er-Raster: verkleinern, geordnet rastern, auf die Palette abbilden, hart vergrößern."""
    k = klein(bild, faktor, buehne)
    pal = palette if palette is not None else palette_aus([k], farben)
    a = np.asarray(k, np.float32)
    muster = np.tile(BAYER8, (a.shape[0] // 8 + 1, a.shape[1] // 8 + 1))[:a.shape[0], :a.shape[1], None]
    gerastert = Image.fromarray(np.clip(a + muster * streuung, 0, 255).astype(np.uint8))
    indiziert = gerastert.quantize(palette=pal, dither=Image.Dither.NONE)
    return indiziert.resize((k.width * faktor, k.height * faktor), Image.NEAREST)


def _main() -> None:
    argumente = [a for a in sys.argv[1:] if not a.startswith("--")]
    wert = {a.split("=", 1)[0][2:]: a.split("=", 1)[1] for a in sys.argv[1:] if a.startswith("--") and "=" in a}
    quelle, ziel = Path(argumente[0]), Path(argumente[1])
    ergebnis = raster(Image.open(quelle), faktor=int(wert.get("faktor", 4)), farben=int(wert.get("farben", 256)),
                      streuung=float(wert.get("streuung", 20)), buehne=int(wert.get("buehne", 1600)))
    ziel.parent.mkdir(parents=True, exist_ok=True)
    ergebnis.save(ziel)
    print(f"{ziel}: {ergebnis.width} × {ergebnis.height}, {len(ergebnis.getcolors(maxcolors=4096) or [])} Farben")


if __name__ == "__main__":
    _main()
