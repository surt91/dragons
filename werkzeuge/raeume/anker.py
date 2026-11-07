"""Hilfen zum Setzen der Anker (Handarbeit verkürzen).

    python3 -I werkzeuge/raeume/anker.py raster <ziel> [ausgabe.jpg] [--schritt=50]
        Hintergrund aus export/ mit Koordinatenraster (alle 50 px, beschriftet alle 100 px) – zum Ablesen von
        Ankern, Masken und Hotspots.
    python3 -I werkzeuge/raeume/anker.py nachfuehren <basis-ziel> <varianten-ziel> x,y [x,y …]
        Anker von einem Hintergrund auf seine Bearbeitung übertragen: Für jeden Punkt wird ein Ausschnitt
        (Standard 120 × 90 px) der Basis per normierter Kreuzkorrelation im Umkreis von ±40 px der Variante
        gesucht. Ausgabe: verschobener Punkt und Güte (0–1; unter ~0,5 von Hand prüfen). Bearbeitete
        Innenräume verschieben Tische und Böden um bis zu ~20 px – daher Anker je Hintergrundvariante.
    python3 -I werkzeuge/raeume/anker.py zeigen <raum> [ausgabe.jpg]
        Alle Anker, Masken und Hotspots eines exportierten Raums (export/<raum>.json) je Hintergrund auf einem Bild.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage

sys.path.insert(0, str(Path(__file__).resolve().parent))
from bausteine import EXPORT  # noqa: E402


def schrift(groesse: int) -> ImageFont.ImageFont:
    for name in ("DejaVuSans.ttf", "/usr/share/fonts/TTF/DejaVuSans.ttf"):
        try:
            return ImageFont.truetype(name, groesse)
        except OSError:
            continue
    return ImageFont.load_default()


def raster(ziel: str, ausgabe: str | None, schritt: int = 50) -> None:
    bild = Image.open(EXPORT / f"{ziel}.webp").convert("RGB")
    z = ImageDraw.Draw(bild, "RGBA")
    f = schrift(14)
    for x in range(0, bild.width, schritt):
        stark = x % 100 == 0
        z.line([(x, 0), (x, bild.height)], fill=(255, 255, 255, 120 if stark else 50), width=1)
    for y in range(0, bild.height, schritt):
        stark = y % 100 == 0
        z.line([(0, y), (bild.width, y)], fill=(255, 255, 255, 120 if stark else 50), width=1)
    # x-Werte in drei Zeilen, y-Werte in drei Spalten (versetzt, damit sie sich nicht überlagern)
    for x in range(100, bild.width, 100):
        for y in (4, bild.height // 2 - 20, bild.height - 22):
            z.text((x + 3, y), str(x), fill=(255, 255, 0, 255), font=f, stroke_width=2, stroke_fill=(0, 0, 0))
    for y in range(100, bild.height, 100):
        for x in (4, bild.width // 3 + 50, 2 * bild.width // 3 + 50):
            z.text((x, y + 3), str(y), fill=(0, 255, 255, 255), font=f, stroke_width=2, stroke_fill=(0, 0, 0))
    ziel_pfad = Path(ausgabe) if ausgabe else Path("/tmp") / f"raster-{ziel.replace('/', '-')}.jpg"
    bild.save(ziel_pfad, quality=85)
    print(ziel_pfad)


def _grau(pfad: Path) -> np.ndarray:
    return np.asarray(Image.open(pfad).convert("L"), np.float32)


def nachfuehren_punkt(basis: np.ndarray, variante: np.ndarray, x: int, y: int, halb=(60, 45), suche=40) -> tuple[int, int, float]:
    """Verschiebung eines Ausschnitts um (x, y) per normierter Kreuzkorrelation (grob, dann pixelgenau)."""
    hb, hh = halb
    h, w = basis.shape
    x0, x1, y0, y1 = max(0, x - hb), min(w, x + hb), max(0, y - hh), min(h, y + hh)
    vorlage = ndimage.gaussian_filter(basis[y0:y1, x0:x1], 1.5)
    vorlage = vorlage - vorlage.mean()
    vn = np.sqrt((vorlage ** 2).sum()) + 1e-6
    ziel = ndimage.gaussian_filter(variante, 1.5)
    beste = (-2.0, 0, 0)
    for dy in range(-suche, suche + 1):
        for dx in range(-suche, suche + 1):
            ya, yb, xa, xb = y0 + dy, y1 + dy, x0 + dx, x1 + dx
            if ya < 0 or xa < 0 or yb > h or xb > w:
                continue
            fenster = ziel[ya:yb, xa:xb]
            fenster = fenster - fenster.mean()
            g = float((vorlage * fenster).sum() / (vn * (np.sqrt((fenster ** 2).sum()) + 1e-6)))
            if g > beste[0]:
                beste = (g, dx, dy)
    return x + beste[1], y + beste[2], round(beste[0], 3)


def nachfuehren(basis_ziel: str, varianten_ziel: str, punkte: list[tuple[int, int]]) -> list[tuple[int, int, float]]:
    basis = _grau(EXPORT / f"{basis_ziel}.webp")
    variante = _grau(EXPORT / f"{varianten_ziel}.webp")
    return [nachfuehren_punkt(basis, variante, x, y) for x, y in punkte]


FARBEN = [(255, 80, 60), (60, 200, 255), (255, 210, 40), (120, 255, 120), (255, 120, 255), (255, 160, 60)]


def zeigen(raum: str, ausgabe: str | None) -> None:
    daten = json.loads((EXPORT / f"{raum}.json").read_text())
    blaetter = []
    f = schrift(13)
    for hid, hg in daten["hintergruende"].items():
        bild = Image.open(EXPORT / daten["bilder"][hg["bild"]]["datei"]).convert("RGB")
        z = ImageDraw.Draw(bild, "RGBA")
        for m in hg.get("masken", []):
            z.polygon([tuple(p) for p in m["punkte"]], fill=(160, 60, 255, 70), outline=(160, 60, 255, 255))
        for h in hg.get("hotspots", []):
            z.polygon([tuple(p) for p in h["punkte"]], outline=(255, 230, 120, 255))
            z.text(tuple(h["punkte"][0]), h["id"], fill=(255, 230, 120), font=f, stroke_width=2, stroke_fill=(0, 0, 0))
        for i, (aid, a) in enumerate(hg.get("anker", {}).items()):
            c = FARBEN[a.get("ebene", 0) % len(FARBEN)]
            x, y = a["x"], a["y"]
            z.ellipse([x - 5, y - 5, x + 5, y + 5], fill=c, outline=(0, 0, 0))
            z.text((x + 7, y - 7), f"{aid} {a.get('massstab', '')}", fill=c, font=f, stroke_width=2, stroke_fill=(0, 0, 0))
        z.text((10, 10), f"{raum} · Hintergrund {hid}", fill=(255, 255, 255), font=schrift(22), stroke_width=3, stroke_fill=(0, 0, 0))
        blaetter.append(bild)
    breite = max(b.width for b in blaetter)
    blatt = Image.new("RGB", (breite, sum(b.height for b in blaetter)), (20, 20, 20))
    y = 0
    for b in blaetter:
        blatt.paste(b, (0, y))
        y += b.height
    ziel_pfad = Path(ausgabe) if ausgabe else Path("/tmp") / f"anker-{raum}.jpg"
    blatt.save(ziel_pfad, quality=80)
    print(ziel_pfad)


if __name__ == "__main__":
    befehl, *rest = sys.argv[1:]
    optionen = {a.split("=", 1)[0][2:]: a.split("=", 1)[1] for a in rest if a.startswith("--")}
    rest = [a for a in rest if not a.startswith("--")]
    if befehl == "raster":
        raster(rest[0], rest[1] if len(rest) > 1 else None, int(optionen.get("schritt", 50)))
    elif befehl == "nachfuehren":
        pts = [tuple(int(v) for v in p.split(",")) for p in rest[2:]]
        for (x, y), (nx, ny, g) in zip(pts, nachfuehren(rest[0], rest[1], pts)):
            print(f"{x},{y} → {nx},{ny}  (Δ {nx - x:+d},{ny - y:+d}; Güte {g})")
    elif befehl == "zeigen":
        zeigen(rest[0], rest[1] if len(rest) > 1 else None)
    else:
        raise SystemExit(__doc__)
