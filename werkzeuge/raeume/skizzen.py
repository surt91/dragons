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

# ---------------------------------------------------------------- breite Ställe (Drachen als Hauptdarsteller)
# Geometrie aus layout.py in Bühnenpixeln (Höhe 900); gezeichnet in Bühnenpixeln und auf die Erzeugungsgröße
# (Höhe 928, Breite ein Vielfaches von 16) skaliert. Stil je Ausbaustufe wie bisher: 1 Holz, 2 Fachwerk, 3 Stein.

PUTZ, PUTZ_DUNKEL, ERDE, PFLASTER, BANNER, LATERNE = (226, 214, 188), (120, 108, 86), (150, 118, 78), \
    (176, 170, 158), (40, 70, 150), (250, 220, 140)
HIMMEL, BAUM, ROT, DACH, SAND = (170, 205, 230), (90, 120, 60), (150, 60, 40), (80, 70, 70), (196, 168, 112)


def _erzeugungsgroesse(breite: int, hoehe: int = 900) -> tuple[int, int]:
    return round(breite * 928 / hoehe / 16) * 16, 928


def _stall_breit(stufe: int, boxen: int | None = None, tueren: bool = True) -> tuple[tuple[int, int], list, tuple[int, int]]:
    """Blockout eines breiten Stalls der Stufe 1–3 (optional mit anderer Boxzahl, z. B. für Hälften, und ohne Türen)."""
    from dataclasses import replace  # noqa: PLC0415
    from layout import STALL  # noqa: PLC0415
    L = STALL[stufe] if boxen is None else replace(STALL[stufe], boxen=boxen)
    B, H = L.breite, 900
    holz, stein, fachwerk = stufe == 1, stufe == 3, stufe == 2
    wand = STEIN if stein else (PUTZ if fachwerk else HOLZ)
    f: list = [(wand, [(0, 0), (B, 0), (B, H), (0, H)])]
    # Decke bzw. Balkenlage
    f.append((HOLZ_DUNKEL if not stein else STEIN_DUNKEL, [(0, 0), (B, 0), (B, 40), (0, 40)]))
    if holz:
        for x in range(60, B, 380):
            f.append((HOLZ_DUNKEL, [(x, 0), (x + 46, 0), (x + 46, 100), (x, 100)]))
    if fachwerk:
        for x in range(0, B, 260):   # Fachwerk über den Boxen: helle Gefache zwischen dunklen Balken
            f.append((HOLZ_DUNKEL, [(x, 40), (x + 26, 40), (x + 26, 100), (x, 100)]))
    # Gasse vorn
    f.append((PFLASTER if stein else ERDE, [(0, L.box_vorn), (B, L.box_vorn), (B, H), (0, H)]))
    # Stirnwände: Holz bzw. Putz mit Balken
    for x0, x1 in ((0, L.rand_links), (B - L.rand_rechts, B)):
        f.append((PUTZ if not stein else STEIN, [(x0, 40), (x1, 40), (x1, L.box_vorn), (x0, L.box_vorn)]))
        if not stein:
            f.append((HOLZ_DUNKEL, [(x0, 430), (x1, 430), (x1, 450), (x0, 450)]))
            f.append((HOLZ, [(x0, 450), (x1, 450), (x1, L.box_vorn), (x0, L.box_vorn)]))
    for i in range(L.boxen):
        x0, x1 = L.box_x(i)
        mitte = (x0 + x1) / 2
        if stein:   # flacher Korbbogen von Pfeiler zu Pfeiler
            r = (x1 - x0) / 2
            bogen = [(mitte + r * math.cos(a / 30 * math.pi), 300 - 150 * math.sin(a / 30 * math.pi)) for a in range(31)]
            f.append((NISCHE, [(x1, 300), *bogen, (x0, 300), (x0, L.rueckwand_unten), (x1, L.rueckwand_unten)]))
            f.append((STEIN_DUNKEL, [(mitte - 30, 135), (mitte + 30, 135), (mitte + 22, 175), (mitte - 22, 175)]))
        else:
            f.append((NISCHE if fachwerk else HOLZ_DUNKEL,
                      [(x0, L.oeffnung_oben), (x1, L.oeffnung_oben), (x1, L.rueckwand_unten), (x0, L.rueckwand_unten)]))
            if holz:   # Bretter der Rückwand
                for y in range(L.oeffnung_oben + 50, L.rueckwand_unten, 70):
                    f.append((HOLZ, [(x0, y), (x1, y), (x1, y + 6), (x0, y + 6)]))
        # Stroh im Boxboden
        f.append((STROH, [(x0, L.rueckwand_unten), (x1, L.rueckwand_unten), (x1 + 10, L.box_vorn),
                          (x0 - 10, L.box_vorn)]))
        if not holz:   # Laterne mitten in der Öffnung
            f.append((LATERNE, [(mitte - 18, 175), (mitte + 18, 175), (mitte + 18, 240), (mitte - 18, 240)]))
    # Balken bzw. Mauerband über den Boxen (dort hängen die Namensschilder)
    if not stein:
        f.append((HOLZ_DUNKEL, [(L.rand_links - 20, L.balken[0]), (B - L.rand_rechts + 20, L.balken[0]),
                                (B - L.rand_rechts + 20, L.balken[1]), (L.rand_links - 20, L.balken[1])]))
    for i in range(L.boxen + 1):
        p0, p1 = L.pfeiler_x(i)
        f.append((STEIN_DUNKEL if stein else HOLZ_DUNKEL, [(p0, 40 if not stein else 270), (p1, 40 if not stein else 270),
                                                           (p1, L.box_vorn + 8), (p0, L.box_vorn + 8)]))
        if stein:
            f.append((STEIN, [(p0 - 8, 255), (p1 + 8, 255), (p1 + 8, 290), (p0 - 8, 290)]))   # Kämpfer
            f.append((BANNER, [(p0 + 18, 310), (p1 - 18, 310), (p1 - 18, 430), ((p0 + p1) / 2, 458), (p0 + 18, 430)]))
        # halbhohe Boxentüren, aufgeklappt vor dem Pfeiler (ohne Türen: Pfeilersockel)
        t = L.tuer_ueberstand
        if tueren:
            f.append((HOLZ, [(p0 - t, L.tuer_oben), (p1 + t, L.tuer_oben), (p1 + t, L.box_vorn + 10),
                             (p0 - t, L.box_vorn + 10)]))
        elif stein:
            f.append((STEIN, [(p0 - 10, L.box_vorn - 70), (p1 + 10, L.box_vorn - 70), (p1 + 10, L.box_vorn + 10),
                              (p0 - 10, L.box_vorn + 10)]))
    # Heu an der rechten Stirnwand (Holzstall wie bisher)
    if holz:
        for k, (bx, by) in enumerate(((B - 210, 640), (B - 120, 560), (B - 150, 700))):
            f.append((STROH, [(bx, by), (bx + 150 - 20 * k, by), (bx + 150 - 20 * k, by + 95), (bx, by + 95)]))
    return _erzeugungsgroesse(B), f, (B, H)


def _haendlerhof() -> tuple[tuple[int, int], list, tuple[int, int]]:
    """Gehege der Drachenhändlerin: Scheune links, Zaun hinten, weiter Sandplatz vorn (Plätze für 2–4 Drachen)."""
    from layout import HAENDLERHOF as HH  # noqa: PLC0415
    B, H = HH["breite"], 900
    f: list = [(HIMMEL, [(0, 0), (B, 0), (B, H), (0, H)])]
    for x in range(-100, B, 230):   # Baumkronen und Häuser hinter dem Zaun
        f.append((BAUM, [(x, 330), (x + 60, 170), (x + 170, 140), (x + 260, 230), (x + 280, 470), (x, 470)]))
    for x in (1300, 1900, 2250):
        f.append((PUTZ, [(x, 300), (x + 200, 300), (x + 200, 470), (x, 470)]))
        f.append((DACH, [(x - 20, 300), (x + 100, 200), (x + 220, 300)]))
    f.append(((120, 150, 80), [(0, 470), (B, 470), (B, HH["boden"]), (0, HH["boden"])]))   # Wiese hinter dem Zaun
    f.append((SAND, [(0, HH["boden"]), (B, HH["boden"]), (B, H), (0, H)]))
    x0, y0, x1, y1 = HH["scheune"]
    f.append((ROT, [(x0, 230), (x1, 230), (x1, y1), (x0, y1)]))
    f.append((DACH, [(x0 - 30, 250), ((x0 + x1) / 2, y0), (x1 + 30, 250)]))
    f.append((PUTZ, [(330, 160), (470, 160), (470, 220), (330, 220)]))   # Schild mit Drachen
    tx0, ty0, tx1, ty1 = HH["tor"]
    f.append((NISCHE, [(tx0, ty0), (tx1, ty0), (tx1, ty1), (tx0, ty1)]))
    zx0, zy0, zx1, zy1 = HH["zaun"]
    for y in (zy0 + 40, zy0 + 120):   # zwei Riegel
        f.append((HOLZ, [(zx0, y), (zx1, y), (zx1, y + 26), (zx0, y + 26)]))
    for x in range(zx0, zx1 + 1, 260):
        f.append((HOLZ_DUNKEL, [(x, zy0), (x + 30, zy0), (x + 30, zy1), (x, zy1)]))
    f.append(((110, 150, 190), [(2290, 600), (2460, 600), (2450, 650), (2300, 650)]))   # Wassertrog am Zaun
    f.append((STROH, [(2120, 560), (2270, 560), (2270, 640), (2120, 640)]))             # Heuballen
    return _erzeugungsgroesse(B), f, (B, H)


for _s in (1, 2, 3):
    SKIZZEN[f"stall-breit-{_s}"] = _stall_breit(_s)
# Steinstall als zwei Hälften (je 4 Boxen und beide Stirnwände), falls 8 Boxen am Stück zu groß sind
SKIZZEN["stall-breit-3-haelfte"] = _stall_breit(3, boxen=4)
# v2 ohne Türen: Die Türen der ersten Fassung ragten ≈ 100 px in die Boxen und verdeckten die Drachen
SKIZZEN["stall-breit-3-offen"] = _stall_breit(3, boxen=4, tueren=False)
SKIZZEN["haendlerhof"] = _haendlerhof()


def main() -> None:
    ROH.mkdir(parents=True, exist_ok=True)
    for name, (groesse, flaechen, *zeichnung) in SKIZZEN.items():
        flaeche_groesse = zeichnung[0] if zeichnung else groesse
        bild = Image.new("RGB", flaeche_groesse, (0, 0, 0))
        z = ImageDraw.Draw(bild)
        for farbe, punkte in flaechen:
            z.polygon(punkte, fill=farbe)
        bild = bild.filter(ImageFilter.GaussianBlur(2))
        if bild.size != groesse:
            bild = bild.resize(groesse, Image.LANCZOS)
        ziel = ROH / f"skizze-{name}.png"
        bild.save(ziel)
        print(ziel, bild.size)


if __name__ == "__main__":
    main()
