"""Kontaktbogen aller erzeugten Rohteile (zur Auswahl der besten Varianten).

Aufruf: python3 -I werkzeuge/teile/uebersicht.py [ziel.png]
Transparente Teile werden auf einem hellen Karomuster gezeigt, damit der Alphakanal sichtbar ist.
"""

from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image, ImageDraw

HIER = Path(__file__).resolve().parent
ROH = HIER / "roh"
ZELLE = 300


def karo(groesse: tuple[int, int], feld: int = 16) -> Image.Image:
    bild = Image.new("RGBA", groesse, (236, 233, 228, 255))
    z = ImageDraw.Draw(bild)
    for y in range(0, groesse[1], feld):
        for x in range(0, groesse[0], feld):
            if (x // feld + y // feld) % 2:
                z.rectangle([x, y, x + feld - 1, y + feld - 1], fill=(214, 220, 236, 255))
    return bild


def main() -> None:
    dateien = sorted(ROH.glob("*.png"))
    teile: dict[str, list[Path]] = {}
    for d in dateien:
        teile.setdefault(d.stem.rsplit("-s", 1)[0], []).append(d)
    spalten = max(len(v) for v in teile.values())
    blatt = Image.new("RGB", (160 + spalten * (ZELLE + 8), len(teile) * (ZELLE + 8) + 8), (250, 248, 244))
    z = ImageDraw.Draw(blatt)
    for zeile, (name, varianten) in enumerate(teile.items()):
        y = 8 + zeile * (ZELLE + 8)
        z.text((8, y + ZELLE // 2), name, fill=(40, 30, 20))
        for spalte, pfad in enumerate(varianten):
            bild = Image.open(pfad).convert("RGBA")
            bild.thumbnail((ZELLE, ZELLE))
            zelle = karo((ZELLE, ZELLE))
            zelle.alpha_composite(bild, ((ZELLE - bild.width) // 2, (ZELLE - bild.height) // 2))
            blatt.paste(zelle.convert("RGB"), (160 + spalte * (ZELLE + 8), y))
            z.text((164 + spalte * (ZELLE + 8), y + 4), pfad.stem.rsplit("-", 1)[1], fill=(90, 80, 70))
    ziel = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("/tmp/teile-uebersicht.png")
    blatt.save(ziel)
    print(ziel, blatt.size)


if __name__ == "__main__":
    main()
