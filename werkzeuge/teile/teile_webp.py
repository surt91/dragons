#!/usr/bin/env python3
"""
Teile als verlustfreies WebP für die Auslieferung (ADR 0020, Nachtrag „Laden nach Bedarf und WebP“).

Die PNG unter packages/darstellung/assets/teile/ bleiben die Quelle: Die Werkzeuge lesen und schreiben sie, ihre
Herkunft steht in der .json daneben. Ausgeliefert wird nur die WebP-Fassung `<teil>.webp` (erzeugt von diesem Skript,
nicht von Hand bearbeiten); das Manifest der Darstellung (`src/teile/manifest.ts`) lädt nur sie.

Verlustfrei und bitgleich: Jede WebP wird vor dem Schreiben dekodiert und Pixel für Pixel (RGBA) mit der PNG
verglichen, auch der Grauwert unter durchsichtigen Pixeln. Den braucht der Renderer (nicht vormultipliziertes Alpha,
Mipmaps, Schnittkanten der Teilungsmaske); deshalb `exact=True`. Ohne setzt libwebp ihn auf Schwarz, und an den
Schnittkanten erscheinen dunkle Striche.

Abgleich: `webp-quellen.generiert.json` hält je WebP den SHA-256 der PNG, aus der sie entstand. Ein Test der
Darstellung (`test/teil-dateien.test.ts`) hasht die PNG und schlägt fehl, wenn eine WebP veraltet ist.

Aufruf (aus dem Projektwurzelverzeichnis):
  python3 -I werkzeuge/teile/teile_webp.py            # fehlende oder veraltete WebP erzeugen
  python3 -I werkzeuge/teile/teile_webp.py --pruefen  # alle Pixel für Pixel prüfen; Rückgabe 1 bei Abweichung
"""
import argparse
import hashlib
import io
import json
import sys
from pathlib import Path

from PIL import Image

WURZEL = Path(__file__).resolve().parents[2]
TEILE = WURZEL / "packages/darstellung/assets/teile"
QUELLEN = TEILE / "webp-quellen.generiert.json"
# Verlustfrei, stärkste Kompression; exact: Farbe unter Alpha 0 erhalten (siehe oben)
WEBP = dict(lossless=True, quality=100, method=6, exact=True)


def pixel(bild: Image.Image) -> bytes:
    return bild.convert("RGBA").tobytes()


def hash_von(datei: Path) -> str:
    return hashlib.sha256(datei.read_bytes()).hexdigest()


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
    ap.add_argument("--pruefen", action="store_true", help="alle Pixel für Pixel prüfen, nichts schreiben")
    args = ap.parse_args()
    alt: dict[str, str] = json.loads(QUELLEN.read_text())["quellen"] if QUELLEN.exists() else {}
    neu: dict[str, str] = {}
    fehler = 0
    for png in sorted(TEILE.glob("*.png")):
        webp = png.with_suffix(".webp")
        h = hash_von(png)
        if args.pruefen:
            if not gleich(png, webp) or alt.get(webp.name) != h:
                print(f"{webp.name}: {'fehlt' if not webp.exists() else 'weicht von der PNG ab oder ist veraltet'}")
                fehler += 1
            continue
        # Nur neu erzeugen, was sich geändert hat (eine Datei kostet einige Sekunden)
        if alt.get(webp.name) != h or not webp.exists():
            erzeugen(png, webp)
            print(f"erzeugt: {webp.name}")
        neu[webp.name] = h
    for webp in sorted(TEILE.glob("*.webp")):
        if not webp.with_suffix(".png").exists():
            print(f"{webp.name}: keine PNG-Quelle")
            fehler += 1
    if not args.pruefen:
        QUELLEN.write_text(json.dumps({
            "erzeugt": "werkzeuge/teile/teile_webp.py – nicht von Hand bearbeiten; SHA-256 der PNG je WebP",
            "quellen": neu,
        }, indent=2, ensure_ascii=False) + "\n")
    png = sum(p.stat().st_size for p in TEILE.glob("*.png"))
    webp = sum(p.stat().st_size for p in TEILE.glob("*.webp"))
    print(f"{fehler} Abweichungen; PNG {png / 1e6:.2f} MB, WebP {webp / 1e6:.2f} MB")
    return 1 if fehler else 0


if __name__ == "__main__":
    sys.exit(main())
