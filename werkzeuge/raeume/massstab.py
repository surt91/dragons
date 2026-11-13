"""Maßstab eines Raumbilds prüfen: Messbogen mit Bezugsmenschen und Horizont aus Bodenfugen.

Ein Gegenstand passt zum Menschen, wenn er neben einem Menschen *in derselben Tiefe* die richtige Größe hat. Menschen
stehen in den Räumen meist vorn; Dinge an der Rückwand sind in der Perspektive kleiner gezeichnet. Der Maßstab in der
Tiefe des Gegenstands folgt aus dem Horizont y_h:

    Pixel je Meter bei Fußlinie y  =  (Höhe des Menschen am Anker / 1,75 m) · (y − y_h) / (y_Anker − y_h)

Aufruf (aus dem Projektwurzelverzeichnis):

    python3 -I werkzeuge/raeume/massstab.py bogen stall/stall-1 /tmp/bogen.jpg --mensch=1515,886,244 --mensch=1380,740,184 \
        [--drache=521] [--von=0 --bis=1600]
    python3 -I werkzeuge/raeume/massstab.py horizont stall/stall-3 745,790,840,885 --von=1000 --bis=2800

`bogen` legt die Figur des Stallburschen in Sollhöhe auf jeden angegebenen Fußpunkt (x, y, Höhe in px), daneben ein
Lineal mit 0,5 m, 1 m, 1,75 m und 2 m und auf Wunsch die Höhe des größten Drachen; dazu ein Raster alle 50 px.
`horizont` sucht dunkle Bodenfugen in mehreren Zeilen, verfolgt sie als Geraden und schneidet sie; geeignet für
Fliesen und deutliche Dielen, nicht für Erdboden, Stroh oder Gras (dann den Horizont von Hand aus Kanten bestimmen).
Ergebnisse der ersten Durchsicht: design/grafik/papiertheater-umsetzung.md, Arbeitspaket 4.
"""

from __future__ import annotations

import itertools
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

WURZEL = Path(__file__).resolve().parents[2]
BILDER = WURZEL / "packages" / "app" / "src" / "raeume" / "bilder"
MENSCH_M = 1.75


def _schrift() -> ImageFont.ImageFont:
    try:
        return ImageFont.truetype("DejaVuSans.ttf", 18)
    except OSError:
        return ImageFont.load_default()


def bogen(bild: str, ziel: Path, menschen: list[tuple[float, float, float]], drache: float | None = None,
          von: int = 0, bis: int | None = None) -> None:
    """Messbogen: Raster, Bezugsmenschen (x, Fuß-y, Höhe in px) mit Lineal, optional Höhe des größten Drachen."""
    hg = Image.open(BILDER / f"{bild}.webp").convert("RGBA")
    figur = Image.open(BILDER / "figuren" / "stallbursche.webp").convert("RGBA")
    schrift = _schrift()
    bis = bis or hg.width
    d = ImageDraw.Draw(hg)
    for y in range(0, hg.height, 50):
        d.line([(0, y), (hg.width, y)], fill=(0, 90, 200, 70), width=1)
        for x in range(von, bis, 400):
            d.text((x + 3, y + 1), str(y), fill=(0, 60, 160, 255), font=schrift)
    rot, blau = (220, 0, 0, 255), (0, 0, 230, 255)
    for x, y, h in menschen:
        f = figur.resize((max(1, round(figur.width * h / figur.height)), max(1, round(h))), Image.LANCZOS)
        hg.alpha_composite(f, (round(x - f.width / 2), round(y - h)))
        lx, m = round(x + f.width / 2 + 6), h / MENSCH_M
        d.line([(lx, y), (lx, y - 2 * m)], fill=rot, width=4)
        for meter, text in ((0.5, "0,5"), (1.0, "1 m"), (MENSCH_M, "1,75"), (2.0, "2 m")):
            d.line([(lx - 8, y - m * meter), (lx + 8, y - m * meter)], fill=rot, width=3)
            d.text((lx + 11, y - m * meter - 10), text, fill=rot, font=schrift)
        if drache:
            d.line([(lx + 40, y), (lx + 40, y - drache)], fill=blau, width=5)
            d.text((lx + 46, y - drache - 10), "größter Drache", fill=blau, font=schrift)
    hg.crop((von, 0, bis, hg.height)).convert("RGB").save(ziel, quality=85)
    print(ziel)


def _minima(a: np.ndarray, y: int, x0: int, x1: int, tief: float) -> np.ndarray:
    z = a[y - 2:y + 3, x0:x1].mean(axis=0)
    g = np.convolve(z, np.ones(3) / 3, "same")
    umgebung = np.convolve(z, np.ones(41) / 41, "same")
    return np.array([x0 + i for i in range(20, len(g) - 20) if g[i] == g[i - 6:i + 7].min() and umgebung[i] - g[i] > tief])


def horizont(bild: str, zeilen: list[int], von: int = 0, bis: int | None = None, tief: float = 5.0) -> None:
    """Horizont aus Bodenfugen: Fugen, die in allen Zeilen auf einer Geraden liegen, paarweise schneiden."""
    a = np.asarray(Image.open(BILDER / f"{bild}.webp").convert("L")).astype(float)
    bis = bis or a.shape[1]
    m = [_minima(a, y, von, bis, tief) for y in zeilen]
    linien = []
    for p in m[0]:
        for q in m[-1]:
            s = (q - p) / (zeilen[-1] - zeilen[0])
            if abs(s) > 1.5:
                continue
            if all(len(mm) and np.min(np.abs(mm - (p + s * (y - zeilen[0])))) <= 3 for y, mm in zip(zeilen[1:-1], m[1:-1])):
                linien.append((p, s))
    punkte = []
    for (p1, s1), (p2, s2) in itertools.combinations(linien, 2):
        if abs(s1 - s2) >= 0.08:
            t = (p2 - p1) / (s1 - s2)
            punkte.append((zeilen[0] + t, p1 + s1 * t))
    if not punkte:
        print(f"{bild}: keine durchgehenden Fugen gefunden ({len(linien)} Linien)")
        return
    p = np.array(punkte)
    q1, q3 = np.percentile(p[:, 0], [25, 75])
    print(f"{bild}: {len(linien)} Fugen, Horizont y ≈ {np.median(p[:, 0]):.0f} (Quartile {q1:.0f}–{q3:.0f}), "
          f"Fluchtpunkt x ≈ {np.median(p[:, 1]):.0f}. Streuen die Quartile stark, taugt der Wert nicht.")


def main() -> None:
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    opt = {k: v for k, _, v in (a[2:].partition("=") for a in sys.argv[1:] if a.startswith("--") and not a.startswith("--mensch"))}
    if len(args) < 2 or args[0] not in ("bogen", "horizont"):
        raise SystemExit(__doc__)
    von, bis = int(opt.get("von", 0)), (int(opt["bis"]) if "bis" in opt else None)
    if args[0] == "bogen":
        menschen = [tuple(float(v) for v in a.split("=", 1)[1].split(",")) for a in sys.argv[1:] if a.startswith("--mensch=")]
        bogen(args[1], Path(args[2]), menschen, float(opt["drache"]) if "drache" in opt else None, von, bis)  # type: ignore[arg-type]
    else:
        horizont(args[1], [int(v) for v in args[2].split(",")], von, bis, float(opt.get("tief", 5)))


if __name__ == "__main__":
    main()
