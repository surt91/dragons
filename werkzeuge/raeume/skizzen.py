"""Grobe Blockout-Skizzen als Referenzbilder, um Proportionen zu erzwingen (Empfehlung 3 des Spikes).

Qwen ignoriert Proportionsangaben im Text („twice as wide as high“), folgt aber der Komposition eines
Referenzbilds. Eine Skizze aus wenigen Flächen legt deshalb Raumaufteilung und Seitenverhältnis fest; die
Bearbeitung malt sie aus. Ergebnis: roh/skizze-<name>.png (wird wie ein Rohbild referenziert: "skizze-box").

Aufruf: python3 -I werkzeuge/raeume/skizzen.py
"""

from __future__ import annotations

import math
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, str(Path(__file__).resolve().parent))
from bausteine import ROH  # noqa: E402

HOLZ_DUNKEL, HOLZ, HOLZ_HELL = (78, 52, 30), (120, 82, 48), (150, 108, 66)
STROH, LICHT = (205, 170, 90), (240, 225, 180)

# Name: (Größe, [(Farbe, Polygon)]) – Koordinaten im Rohbild-Format 1664 × 928
SKIZZEN = {
    # Boxansicht: eine breite, niedrige Box, damit ein Drache in Seitenansicht (≈ 600 E lang) hineinpasst
    "box": ((1664, 928), [
        (HOLZ_DUNKEL, [(0, 0), (1664, 0), (1664, 928), (0, 928)]),
        (HOLZ, [(250, 150), (1414, 150), (1414, 610), (250, 610)]),                  # Rückwand
        (HOLZ_HELL, [(0, 40), (250, 150), (250, 610), (0, 800)]),                    # linke Seitenwand
        (HOLZ_HELL, [(1664, 40), (1414, 150), (1414, 610), (1664, 800)]),            # rechte Seitenwand
        (HOLZ_DUNKEL, [(0, 0), (1664, 0), (1664, 60), (0, 60)]),                     # Balken oben
        (STROH, [(250, 610), (1414, 610), (1664, 800), (1664, 928), (0, 928), (0, 800)]),  # Strohboden
        (LICHT, [(780, 230), (900, 230), (900, 340), (780, 340)]),                   # Fenster
        (HOLZ_DUNKEL, [(1010, 260), (1300, 260), (1280, 380), (1030, 380)]),         # Heuraufe
        (HOLZ_DUNKEL, [(40, 430), (210, 405), (210, 425), (40, 455)]),               # Brett an der linken Wand
        (HOLZ_DUNKEL, [(0, 0), (70, 0), (70, 928), (0, 928)]),                       # Pfosten links
        (HOLZ_DUNKEL, [(1594, 0), (1664, 0), (1664, 928), (1594, 928)]),             # Pfosten rechts
    ]),
}


STEIN, STEIN_DUNKEL, BODEN, NISCHE = (200, 185, 160), (150, 135, 115), (175, 168, 155), (60, 48, 36)


def _stall_acht() -> tuple[tuple[int, int], list]:
    """Prachtstall mit acht Boxen unter Rundbögen (Kern: Steinstall, 8 Boxen) als breites Panorama."""
    breite, hoehe, n = 3328, 928, 8
    flaechen = [(STEIN, [(0, 0), (breite, 0), (breite, hoehe), (0, hoehe)]),
                (BODEN, [(0, 720), (breite, 720), (breite, hoehe), (0, hoehe)])]
    feld = breite / n
    for i in range(n):
        x0, x1 = round(i * feld + 0.14 * feld), round((i + 1) * feld - 0.14 * feld)
        mitte, r = (x0 + x1) / 2, (x1 - x0) / 2
        bogen = [(mitte + r * math.cos(a / 20 * math.pi), 300 - r * math.sin(a / 20 * math.pi))
                 for a in range(0, 21)]
        flaechen.append((NISCHE, [(x1, 300), *bogen, (x0, 300), (x0, 700), (x1, 700)]))
        flaechen.append((STROH, [(x0, 610), (x1, 610), (x1, 705), (x0, 705)]))
        # halbhohe Boxentüren aus Eiche an beiden Seiten der Öffnung
        flaechen.append((HOLZ, [(x0, 520), (x0 + 0.16 * (x1 - x0), 520), (x0 + 0.16 * (x1 - x0), 710), (x0, 710)]))
        flaechen.append((HOLZ, [(x1 - 0.16 * (x1 - x0), 520), (x1, 520), (x1, 710), (x1 - 0.16 * (x1 - x0), 710)]))
    for i in range(n + 1):
        x = round(i * feld)
        flaechen.append((STEIN_DUNKEL, [(x - 0.14 * feld, 230), (x + 0.14 * feld, 230), (x + 0.14 * feld, 715),
                                        (x - 0.14 * feld, 715)]))
    return (breite, hoehe), flaechen


SKIZZEN["stall-acht"] = _stall_acht()


def main() -> None:
    ROH.mkdir(parents=True, exist_ok=True)
    for name, (groesse, flaechen) in SKIZZEN.items():
        bild = Image.new("RGB", groesse, (0, 0, 0))
        z = ImageDraw.Draw(bild)
        for farbe, punkte in flaechen:
            z.polygon(punkte, fill=farbe)
        bild = bild.filter(ImageFilter.GaussianBlur(2))
        ziel = ROH / f"skizze-{name}.png"
        bild.save(ziel)
        print(ziel)


if __name__ == "__main__":
    main()
