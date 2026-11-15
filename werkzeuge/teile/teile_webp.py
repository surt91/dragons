#!/usr/bin/env python3
"""
Teile als verlustfreies WebP für die Auslieferung (ADR 0020, Nachtrag „Laden nach Bedarf“).

Die PNG unter packages/darstellung/assets/teile/ bleiben die Quelle: Die Werkzeuge lesen und schreiben sie, ihre
Herkunft steht in der .json daneben. Ausgeliefert wird nur die WebP-Fassung `<teil>.webp` (erzeugt von diesem Skript,
nicht von Hand bearbeiten); das Manifest der Darstellung (`src/teile/manifest.ts`) lädt nur sie.

Verlustfrei und bitgleich: Jede WebP wird nach dem Schreiben dekodiert und Pixel für Pixel (RGBA) mit der PNG
verglichen, auch der Grauwert unter durchsichtigen Pixeln. Den braucht der Renderer (ungefiltertes Alpha, Mipmaps,
Schnittkanten der Teilungsmaske); deshalb `exact=True`. Ohne setzt libwebp ihn auf Schwarz, und an den Schnittkanten
erscheinen dunkle Striche.

Aufruf (aus dem Projektwurzelverzeichnis):
  python3 -I werkzeuge/teile/teile_webp.py            # fehlende oder abweichende WebP erzeugen, alle prüfen
  python3 -I werkzeuge/teile/teile_webp.py --pruefen  # nur prüfen; Rückgabe 1, wenn eine fehlt, abweicht oder übrig ist
"""
import argparse
import io
import sys
from pathlib import Path

from PIL import Image

WURZEL = Path(__file__).resolve().parents[2]
TEILE = WURZEL / "packages/darstellung/assets/teile"
# Verlustfrei, stärkste Kompression; exact: Farbe unter Alpha 0 erhalten (siehe oben)
WEBP = dict(lossless=True, quality=100, method=6, exact=True)


def pixel(bild: Image.Image) -> bytes:
    return bild.convert("RGBA").tobytes()


def gleich(png: Path, webp: Path) -> bool:
    if not webp.exists():
        return False
    with Image.open(png) as a, Image.open(webp) as b:
        return a.size == b.size and pixel(a) == pixel(b)


def erzeugen(png: Path, webp: Path) -> None:
    with Image.open(png) as quelle:
        puffer = io.BytesIO()
        quelle.save(puffer, "WEBP", **WEBP)
        with Image.open(io.BytesIO(puffer.getvalue())) as probe:
            if pixel(probe) != pixel(quelle):
                raise SystemExit(f"{png.name}: WebP nicht bitgleich – nichts geschrieben")
    webp.write_bytes(puffer.getvalue())


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--pruefen", action="store_true", help="nur prüfen, nichts schreiben")
    args = ap.parse_args()
    pngs = sorted(TEILE.glob("*.png"))
    fehler = 0
    summe_png = summe_webp = 0
    for png in pngs:
        webp = png.with_suffix(".webp")
        if not gleich(png, webp):
            if args.pruefen:
                print(f"{webp.name}: {'fehlt' if not webp.exists() else 'weicht von der PNG ab'}")
                fehler += 1
                continue
            erzeugen(png, webp)
            print(f"erzeugt: {webp.name}")
        summe_png += png.stat().st_size
        summe_webp += webp.stat().st_size
    for webp in sorted(TEILE.glob("*.webp")):
        if not webp.with_suffix(".png").exists():
            print(f"{webp.name}: keine PNG-Quelle")
            fehler += 1
    print(f"{len(pngs) - fehler} von {len(pngs)} Teilen bitgleich; PNG {summe_png / 1e6:.2f} MB, WebP {summe_webp / 1e6:.2f} MB")
    return 1 if fehler else 0


if __name__ == "__main__":
    sys.exit(main())
