"""Kontaktbogen der Rohbilder (Vorbild: werkzeuge/teile/uebersicht.py).

Aufruf: python3 -I prototypen/spikes/raumansicht/uebersicht.py [ziel.jpg] [--verworfen] [--nur=praefix,…] [--zelle=280]
Ohne Ziel: bilder/kontaktbogen.jpg. Mit --verworfen kommen die verworfenen Bilder dazu (rot beschriftet).\nHat jede Gruppe nur eine Variante (nur die Auswahl), wird ein Raster mit Dateinamen gezeichnet.
Transparente Bilder liegen auf einem hellen Karomuster, damit der Alphakanal sichtbar ist.
"""

from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

HIER = Path(__file__).resolve().parent
ROH = HIER / "roh"
ZELLE = 280  # Kantenlänge einer Zelle, mit --zelle=… änderbar


def karo(groesse: tuple[int, int], feld: int = 14) -> Image.Image:
    bild = Image.new("RGBA", groesse, (236, 233, 228, 255))
    z = ImageDraw.Draw(bild)
    for y in range(0, groesse[1], feld):
        for x in range(0, groesse[0], feld):
            if (x // feld + y // feld) % 2:
                z.rectangle([x, y, x + feld - 1, y + feld - 1], fill=(214, 220, 236, 255))
    return bild


def schrift(groesse: int) -> ImageFont.ImageFont:
    for name in ("DejaVuSans.ttf", "/usr/share/fonts/TTF/DejaVuSans.ttf"):
        try:
            return ImageFont.truetype(name, groesse)
        except OSError:
            continue
    return ImageFont.load_default()


def raster(gruppen: dict[str, list[tuple[Path, bool]]], spalten: int = 6) -> None:
    """Nur eine Variante je Gruppe (Auswahl): als Raster mit Beschriftung darunter."""
    eintraege = [(name, v[0][0]) for name, v in gruppen.items()]
    zeilen = (len(eintraege) + spalten - 1) // spalten
    unter = ZELLE // 9
    blatt = Image.new("RGB", (spalten * (ZELLE + 8) + 8, zeilen * (ZELLE + unter + 8) + 8), (250, 248, 244))
    z = ImageDraw.Draw(blatt)
    f = schrift(max(10, ZELLE // 17))
    for i, (name, pfad) in enumerate(eintraege):
        x, y = 8 + (i % spalten) * (ZELLE + 8), 8 + (i // spalten) * (ZELLE + unter + 8)
        bild = Image.open(pfad).convert("RGBA")
        bild.thumbnail((ZELLE, ZELLE))
        zelle = karo((ZELLE, ZELLE))
        zelle.alpha_composite(bild, ((ZELLE - bild.width) // 2, (ZELLE - bild.height) // 2))
        blatt.paste(zelle.convert("RGB"), (x, y))
        z.text((x + 2, y + ZELLE + 2), pfad.stem, fill=(40, 30, 20), font=f)
    ziel = Path(ZIEL_ARG) if ZIEL_ARG else HIER / "bilder" / "kontaktbogen.jpg"
    blatt.save(ziel, quality=82)
    print(ziel, blatt.size)


ZIEL_ARG: str | None = None


def main() -> None:
    global ZELLE, ZIEL_ARG
    argumente = [a for a in sys.argv[1:] if not a.startswith("--")]
    ZIEL_ARG = argumente[0] if argumente else None
    mit_verworfenen = "--verworfen" in sys.argv
    nur: list[str] = []
    for a in sys.argv[1:]:
        if a.startswith("--nur="):
            nur = a.split("=", 1)[1].split(",")
        elif a.startswith("--zelle="):
            ZELLE = int(a.split("=", 1)[1])
    dateien = [(p, False) for p in sorted(ROH.glob("*.png")) + sorted(ROH.glob("*.webp"))]
    if mit_verworfenen:
        dateien += [(p, True) for p in sorted((ROH / "verworfen").glob("*.png"))]
    gruppen: dict[str, list[tuple[Path, bool]]] = {}
    for d, verworfen in sorted(dateien, key=lambda x: x[0].stem):
        name = d.stem.rsplit("-s", 1)[0]
        if nur and not any(name.startswith(p) for p in nur):
            continue
        gruppen.setdefault(name, []).append((d, verworfen))
    if max(len(v) for v in gruppen.values()) == 1:
        raster(gruppen)
        return
    spalten = max(len(v) for v in gruppen.values())
    links = 190
    blatt = Image.new("RGB", (links + spalten * (ZELLE + 8), len(gruppen) * (ZELLE + 8) + 8), (250, 248, 244))
    z = ImageDraw.Draw(blatt)
    f_gross, f_klein = schrift(max(11, ZELLE // 16)), schrift(max(10, ZELLE // 20))
    for zeile, (name, varianten) in enumerate(gruppen.items()):
        y = 8 + zeile * (ZELLE + 8)
        z.text((8, y + ZELLE // 2 - 10), name, fill=(40, 30, 20), font=f_gross)
        for spalte, (pfad, verworfen) in enumerate(varianten):
            bild = Image.open(pfad).convert("RGBA")
            bild.thumbnail((ZELLE, ZELLE))
            zelle = karo((ZELLE, ZELLE))
            zelle.alpha_composite(bild, ((ZELLE - bild.width) // 2, (ZELLE - bild.height) // 2))
            x = links + spalte * (ZELLE + 8)
            blatt.paste(zelle.convert("RGB"), (x, y))
            marke = pfad.stem.rsplit("-", 1)[-1] + (" verworfen" if verworfen else "")
            z.rectangle([x, y, x + ZELLE // 30 * len(marke) + 8, y + ZELLE // 14], fill=(250, 248, 244))
            z.text((x + 4, y + 2), marke, fill=(170, 30, 20) if verworfen else (60, 50, 40), font=f_klein)
    ziel = Path(argumente[0]) if argumente else HIER / "bilder" / "kontaktbogen.jpg"
    ziel.parent.mkdir(parents=True, exist_ok=True)
    blatt.save(ziel, quality=82)
    print(ziel, blatt.size)


if __name__ == "__main__":
    main()
