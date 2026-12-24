"""Grobe Blockout-Skizzen als Referenzbilder, um Proportionen zu erzwingen (Empfehlung 3 des Spikes).

Qwen ignoriert Proportionsangaben im Text („twice as wide as high“), folgt aber der Komposition eines
Referenzbilds. Eine Skizze aus wenigen Flächen legt deshalb Raumaufteilung und Seitenverhältnis fest; die
Bearbeitung malt sie aus. Ergebnis: roh/papier/skizze-<name>.png (nicht versioniert; wird wie ein Rohbild referenziert:
"skizze-box", bausteine.rohpfad findet sie vor der älteren WebP in roh/).

Aufruf: python3 -I werkzeuge/raeume/skizzen.py
"""

from __future__ import annotations

import math
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, str(Path(__file__).resolve().parent))
from bausteine import PAPIER  # noqa: E402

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


TUER, TUER_DUNKEL, EISEN, MESSING = (132, 92, 54), (92, 62, 36), (60, 58, 56), (196, 160, 70)


def _stall_front(stufe: int) -> tuple[tuple[int, int], list, tuple[int, int]]:
    """Stall von vorn (layout.STALL_FRONT): Boxfronten mit hoher Türöffnung und Halbtür, darüber der Sturz, vorn der
    Gang. Stil je Stufe wie bisher: 1 rohes Holz, 2 Fachwerk mit Laternen, 3 Stein mit Rundbögen und Bannern."""
    from layout import STALL_FRONT  # noqa: PLC0415
    L = STALL_FRONT[stufe]
    B, H = L.breite, 900
    holz, fachwerk, stein = stufe == 1, stufe == 2, stufe == 3
    f: list = []
    # Boxfront als Wand: Bretter (Holz), Gefache (Fachwerk), Quader (Stein)
    f.append((STEIN if stein else (PUTZ if fachwerk else HOLZ), [(0, 0), (B, 0), (B, L.schwelle), (0, L.schwelle)]))
    if holz:   # senkrechte Bretterfugen
        for x in range(0, B, 46):
            f.append((HOLZ_DUNKEL, [(x, L.decke), (x + 5, L.decke), (x + 5, L.schwelle), (x, L.schwelle)]))
    if fachwerk:   # Riegel und Streben über den Türen
        f.append((HOLZ_DUNKEL, [(0, L.decke + 20), (B, L.decke + 20), (B, L.decke + 34), (0, L.decke + 34)]))
        for x in range(0, B, 250):
            f.append((HOLZ_DUNKEL, [(x, L.decke), (x + 22, L.decke), (x + 22, L.sturz[0]), (x, L.sturz[0])]))
    if stein:   # Quaderfugen
        for y in range(L.decke + 40, L.schwelle, 64):
            f.append((STEIN_DUNKEL, [(0, y), (B, y), (B, y + 4), (0, y + 4)]))
    # Decke bzw. Balkenlage
    f.append((STEIN_DUNKEL if stein else HOLZ_DUNKEL, [(0, 0), (B, 0), (B, L.decke), (0, L.decke)]))
    if not stein:
        for x in range(30, B, 330):
            f.append((HOLZ_DUNKEL, [(x - 10, 0), (x + 50, 0), (x + 40, L.decke + 14), (x, L.decke + 14)]))
    # Sturz über allen Türen (Holz, Fachwerk) – dort hängen die Namensschilder
    if not stein:
        f.append((HOLZ_DUNKEL, [(L.rand_links, L.sturz[0]), (B - L.rand_rechts, L.sturz[0]),
                                (B - L.rand_rechts, L.sturz[1]), (L.rand_links, L.sturz[1])]))
    for i in range(L.boxen):
        x0, x1 = L.tuer_x(i)
        mitte = (x0 + x1) / 2
        oben = L.sturz[1]
        if stein:   # Rundbogen mit Schlussstein
            r = (x1 - x0) / 2
            bogen = [(mitte + r * math.cos(a / 24 * math.pi), oben + r * 0.55 - r * 0.55 * math.sin(a / 24 * math.pi))
                     for a in range(25)]
            f.append((STEIN_DUNKEL, [(x1 + 16, oben + r * 0.55), *[(mitte + (p[0] - mitte) * 1.12, p[1] - 16)
                                                                   for p in bogen], (x0 - 16, oben + r * 0.55)]))
            f.append((NISCHE, [(x1, oben + r * 0.55), *bogen, (x0, oben + r * 0.55), (x0, L.tuer_oben),
                               (x1, L.tuer_oben)]))
            f.append((STEIN, [(mitte - 22, oben - 20), (mitte + 22, oben - 20), (mitte + 16, oben + 18),
                              (mitte - 16, oben + 18)]))
        else:
            f.append((NISCHE, [(x0, oben), (x1, oben), (x1, L.tuer_oben), (x0, L.tuer_oben)]))
        # Halbtür: Rahmen, Füllung mit Strebe, kräftige Oberkante (die Türkante)
        f.append((TUER_DUNKEL, [(x0, L.tuer_oben), (x1, L.tuer_oben), (x1, L.schwelle), (x0, L.schwelle)]))
        f.append((TUER, [(x0 + 14, L.tuer_oben + 26), (x1 - 14, L.tuer_oben + 26), (x1 - 14, L.schwelle - 12),
                         (x0 + 14, L.schwelle - 12)]))
        for y in range(L.tuer_oben + 60, L.schwelle - 12, 44):   # Bretter
            f.append((TUER_DUNKEL, [(x0 + 14, y), (x1 - 14, y), (x1 - 14, y + 3), (x0 + 14, y + 3)]))
        f.append((TUER_DUNKEL, [(x0 + 14, L.schwelle - 30), (x0 + 40, L.schwelle - 12), (x1 - 14, L.tuer_oben + 44),
                                (x1 - 40, L.tuer_oben + 26)]))
        f.append((HOLZ_DUNKEL, [(x0 - 4, L.tuer_oben - 6), (x1 + 4, L.tuer_oben - 6), (x1 + 4, L.tuer_oben + 16),
                                (x0 - 4, L.tuer_oben + 16)]))
        beschlag = MESSING if not holz else EISEN
        for y in (L.tuer_oben + 50, L.schwelle - 50):   # Bänder
            f.append((beschlag, [(x0, y), (x0 + 70, y), (x0 + 70, y + 10), (x0, y + 10)]))
        f.append((beschlag, [(x1 - 34, L.tuer_oben + 80), (x1 - 22, L.tuer_oben + 80), (x1 - 22, L.tuer_oben + 104),
                             (x1 - 34, L.tuer_oben + 104)]))   # Riegel
    # Pfosten bzw. Pfeiler zwischen den Türen (bis zum Sturz bzw. zur Decke)
    for i in range(L.boxen + 1):
        p0, p1 = L.pfosten_x(i)
        if stein:
            f.append((STEIN, [(p0, L.decke), (p1, L.decke), (p1, L.schwelle), (p0, L.schwelle)]))
            f.append((STEIN_DUNKEL, [(p0 - 6, L.schwelle - 60), (p1 + 6, L.schwelle - 60), (p1 + 6, L.schwelle),
                                     (p0 - 6, L.schwelle)]))   # Sockel
            f.append((BANNER, [(p0 + 22, 250), (p1 - 22, 250), (p1 - 22, 400), ((p0 + p1) / 2, 428), (p0 + 22, 400)]))
            f.append((LATERNE, [((p0 + p1) / 2 - 15, 180), ((p0 + p1) / 2 + 15, 180), ((p0 + p1) / 2 + 15, 228),
                                ((p0 + p1) / 2 - 15, 228)]))
        else:
            f.append((HOLZ_DUNKEL, [(p0, L.decke), (p1, L.decke), (p1, L.schwelle + 6), (p0, L.schwelle + 6)]))
            if fachwerk:
                f.append((LATERNE, [((p0 + p1) / 2 - 14, 250), ((p0 + p1) / 2 + 14, 250), ((p0 + p1) / 2 + 14, 300),
                                    ((p0 + p1) / 2 - 14, 300)]))
    # Stirnwände: links Putz über Täfelung (Schiefertafel), rechts Heu bzw. Sattelkammer
    for x0, x1 in ((0, L.rand_links), (B - L.rand_rechts, B)):
        wand = STEIN if stein else PUTZ
        f.append((wand, [(x0, L.decke), (x1, L.decke), (x1, L.schwelle), (x0, L.schwelle)]))
        if not stein:
            f.append((HOLZ_DUNKEL, [(x0, 470), (x1, 470), (x1, 490), (x0, 490)]))
            f.append((HOLZ, [(x0, 490), (x1, 490), (x1, L.schwelle), (x0, L.schwelle)]))
    # Gang vorn: Lehm (Holz, Fachwerk) bzw. Steinplatten, etwas Stroh an der Boxfront
    f.append((PFLASTER if stein else ERDE, [(0, L.schwelle), (B, L.schwelle), (B, H), (0, H)]))
    if stein:
        for y in (760, 835):
            f.append((STEIN_DUNKEL, [(0, y), (B, y), (B, y + 3), (0, y + 3)]))
    f.append((STROH, [(0, L.schwelle), (B, L.schwelle), (B, L.schwelle + 10), (0, L.schwelle + 10)]))
    if holz:   # Heuballen an der rechten Stirnwand
        bx = B - L.rand_rechts + 10
        for k, (dx, y) in enumerate(((0, 610), (40, 520))):
            f.append((STROH, [(bx + dx, y), (B - 10, y), (B - 10, y + 95), (bx + dx, y + 95)]))
    return _erzeugungsgroesse(B), f, (B, H)


def _haendlerhof_drachenmass() -> tuple[tuple[int, int], list, tuple[int, int]]:
    """Händlerhof in Drachenmaß (2026-11-08, abgelöst durch `_haendlerhof_koppel`): große Drachenscheune mit hohem Tor
    links, Zaun hinten, weiter Sandplatz vorn. Bleibt für die alten Rohbilder."""
    from layout import HAENDLERHOF_DRACHENMASS as HH  # noqa: PLC0415
    B, H = HH["breite"], 900
    f: list = [(HIMMEL, [(0, 0), (B, 0), (B, H), (0, H)])]
    for x in range(800, B, 260):   # Baumkronen hinter dem Zaun
        f.append((BAUM, [(x, 380), (x + 60, 200), (x + 170, 170), (x + 260, 250), (x + 290, 470), (x, 470)]))
    for x in (1500, 2150):          # ferne Fachwerkhäuser (klein, weit weg)
        f.append((PUTZ, [(x, 360), (x + 160, 360), (x + 160, 470), (x, 470)]))
        f.append((DACH, [(x - 16, 360), (x + 80, 290), (x + 176, 360)]))
    f.append(((120, 150, 80), [(0, 470), (B, 470), (B, HH["boden"]), (0, HH["boden"])]))   # Wiese hinter dem Zaun
    f.append((SAND, [(0, HH["boden"]), (B, HH["boden"]), (B, H), (0, H)]))
    x0, y0, x1, y1 = HH["scheune"]
    f.append((ROT, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]))
    for x in range(x0, x1, 48):    # senkrechte Bretter
        f.append(((120, 48, 32), [(x, y0), (x + 5, y0), (x + 5, y1), (x, y1)]))
    f.append((DACH, [(x0 - 40, 0), (x1 + 40, 0), (x1 + 40, 40), (x0 - 40, 40)]))   # Traufe am oberen Rand
    tx0, ty0, tx1, ty1 = HH["tor"]
    f.append((HOLZ_DUNKEL, [(tx0 - 30, ty0 - 30), (tx1 + 30, ty0 - 30), (tx1 + 30, ty1), (tx0 - 30, ty1)]))   # Torrahmen
    f.append((NISCHE, [(tx0, ty0), (tx1, ty0), (tx1, ty1), (tx0, ty1)]))
    sx0, sy0, sx1, sy1 = HH["schild"]
    f.append((PUTZ, [(sx0, sy0), (sx1, sy0), (sx1, sy1), (sx0, sy1)]))
    zx0, zy0, zx1, zy1 = HH["zaun"]
    for y in (zy0 + 30, zy0 + 100):   # zwei Riegel
        f.append((HOLZ, [(zx0, y), (zx1, y), (zx1, y + 24), (zx0, y + 24)]))
    for x in range(zx0, zx1 + 1, 300):
        f.append((HOLZ_DUNKEL, [(x, zy0), (x + 30, zy0), (x + 30, zy1), (x, zy1)]))
    f.append(((110, 150, 190), [(2280, 590), (2560, 590), (2550, 650), (2290, 650)]))   # großer Wassertrog
    f.append((STROH, [(2080, 540), (2250, 540), (2250, 630), (2080, 630)]))             # Heuballen
    return _erzeugungsgroesse(B), f, (B, H)


SCHEUNE, SCHEUNE_FUGE, WIESE, TRAENKE, WASSER = (172, 112, 92), (128, 80, 62), (130, 160, 90), (176, 168, 152), \
    (150, 185, 205)
INNEN, INNEN_FUGE = (150, 122, 92), (112, 88, 64)


def _haendlerhof_koppel(innen: bool = False) -> tuple[tuple[int, int], list, tuple[int, int]]:
    """Händlerhof mit Koppel in Drachenmaß (layout.HAENDLERHOF_KOPPEL): Scheunentor und Gatter höher als der größte
    Drache, Koppelzaun ≈ 2,4 m, Heuhaufen und Tränke in Drachenmaß. Bildaufbau wie bisher. Das Scheunenrot ist
    gedämpft (in der Probe aus Arbeitspaket 1 war es zu kräftig). `innen`: Durch das Tor sieht man das Innere der
    Scheune im Halbschatten statt einer schwarzen Öffnung (die machte 13 % des Bilds dunkel)."""
    from layout import HAENDLERHOF_KOPPEL as HH  # noqa: PLC0415
    B, H = HH["breite"], 900
    boden = HH["boden"]
    f: list = [(HIMMEL, [(0, 0), (B, 0), (B, H), (0, H)])]
    for x in range(900, B, 250):   # Baumkronen hinter der Koppel
        f.append((BAUM, [(x, 400), (x + 50, 230), (x + 160, 190), (x + 250, 260), (x + 280, 470), (x, 470)]))
    f.append((WIESE, [(0, 460), (B, 460), (B, boden), (0, boden)]))           # Wiese hinter dem Zaun
    f.append((SAND, [(0, boden), (B, boden), (B, H), (0, H)]))                # Sandplatz der Koppel
    # Zaun: Riegel, Pfosten
    zx0, zy0, zx1, zy1 = HH["zaun"]
    for y in HH["riegel"]:
        f.append((HOLZ, [(zx0, y), (zx1, y), (zx1, y + 24), (zx0, y + 24)]))
    for x in HH["pfosten"]:
        f.append((HOLZ_DUNKEL, [(x, zy0 - 12), (x + 36, zy0 - 12), (x + 36, zy1), (x, zy1)]))
    # Gatter: offene Öffnung zwischen zwei hohen Pfosten mit Torbalken, linker Flügel an den Zaun geklappt
    gx0, gy0, gx1, gy1 = HH["gatter"]
    p = HH["gatter_pfosten"]
    f.append((WIESE, [(gx0, zy0 - 12), (gx1, zy0 - 12), (gx1, gy1), (gx0, gy1)]))   # keine Riegel in der Öffnung
    f.append((SAND, [(gx0 + 20, gy1 - 6), (gx1 - 20, gy1 - 6), (gx1 - 60, 470), (gx0 + 60, 470)]))   # Weg hinaus
    fx0, fy0, fx1, fy1 = HH["fluegel"]
    f.append((HOLZ_HELL, [(fx0, fy0), (fx0 + 20, fy0), (fx0 + 20, fy1), (fx0, fy1)]))
    f.append((HOLZ_HELL, [(fx1 - 20, fy0), (fx1, fy0), (fx1, fy1), (fx1 - 20, fy1)]))
    for y in (fy0 + 10, (fy0 + fy1) // 2, fy1 - 40):
        f.append((HOLZ_HELL, [(fx0, y), (fx1, y), (fx1, y + 22), (fx0, y + 22)]))
    f.append((HOLZ_HELL, [(fx0, fy1 - 30), (fx0 + 26, fy1 - 30), (fx1, fy0 + 30), (fx1 - 26, fy0 + 30)]))   # Strebe
    for x0 in (gx0 - p, gx1):
        f.append((HOLZ_DUNKEL, [(x0, gy0 - 30), (x0 + p, gy0 - 30), (x0 + p, gy1), (x0, gy1)]))
    bx0, by0, bx1, by1 = HH["gatter_balken"]
    f.append((HOLZ_DUNKEL, [(bx0, by0), (bx1, by0), (bx1, by1), (bx0, by1)]))
    # Heuhaufen und Tränke vor dem Zaun
    hx0, hy0, hx1, hy1 = HH["heu"]
    f.append((STROH, [(hx0, hy1), *[((hx0 + hx1) / 2 - (hx1 - hx0) / 2 * math.cos(a / 16 * math.pi),
                                     hy1 - 0.25 * (hy1 - hy0) - 0.75 * (hy1 - hy0) * math.sin(a / 16 * math.pi))
                                    for a in range(17)], (hx1, hy1)]))
    tx0, ty0, tx1, ty1 = HH["traenke"]
    f.append((TRAENKE, [(tx0, ty0), (tx1, ty0), (tx1, ty1), (tx0, ty1)]))
    f.append((WASSER, [(tx0 + 14, ty0 + 6), (tx1 - 14, ty0 + 6), (tx1 - 14, ty0 + 22), (tx0 + 14, ty0 + 22)]))
    f.append((STEIN_DUNKEL, [(tx0, ty0 + 30), (tx1, ty0 + 30), (tx1, ty0 + 34), (tx0, ty0 + 34)]))
    # Drachenscheune: Giebelseite aus gedämpft roten Brettern, Tor mit schwerem Rahmen
    sx0, sy0, sx1, sy1 = HH["scheune"]
    f.append((SCHEUNE, [(sx0, sy0), (sx1, sy0), (sx1, sy1), (sx0, sy1)]))
    for x in range(sx0, sx1, 48):
        f.append((SCHEUNE_FUGE, [(x, sy0), (x + 5, sy0), (x + 5, sy1), (x, sy1)]))
    tx0, ty0, tx1, ty1 = HH["tor"]
    r = HH["tor_rahmen"]
    f.append((HOLZ_DUNKEL, [(tx0 - r, ty0 - r), (tx1 + r, ty0 - r), (tx1 + r, ty1), (tx0 - r, ty1)]))
    if innen:   # Rückwand aus Brettern, Querbalken, zwei Pfosten, Stroh auf dem Boden – im Halbschatten
        f.append((INNEN, [(tx0, ty0), (tx1, ty0), (tx1, ty1), (tx0, ty1)]))
        for x in range(tx0 + 30, tx1, 60):
            f.append((INNEN_FUGE, [(x, ty0), (x + 4, ty0), (x + 4, ty1 - 90), (x, ty1 - 90)]))
        f.append((INNEN_FUGE, [(tx0, ty0 + 150), (tx1, ty0 + 150), (tx1, ty0 + 172), (tx0, ty0 + 172)]))
        for x in (tx0 + 150, tx1 - 170):
            f.append((INNEN_FUGE, [(x, ty0), (x + 26, ty0), (x + 26, ty1 - 80), (x, ty1 - 80)]))
        f.append((STROH, [(tx0, ty1 - 90), (tx1, ty1 - 90), (tx1, ty1), (tx0, ty1)]))
    else:
        f.append((NISCHE, [(tx0, ty0), (tx1, ty0), (tx1, ty1), (tx0, ty1)]))
    f.append((STROH, [(tx0, ty1 - 14), (tx1, ty1 - 14), (tx1 + 20, ty1 + 4), (tx0 - 20, ty1 + 4)]))   # Stroh an der Schwelle
    return _erzeugungsgroesse(B), f, (B, H)


def _haendlerhof_koppel_v2() -> tuple[tuple[int, int], list, tuple[int, int]]:
    """Händlerhof v2 (Sichtprüfung 2026-11-28): realistischer Maßstab zur Drachenhändlerin Rieke (244 px).
    Scheune mit sichtbarem Schiefer-Satteldach, schmaler Menschentür + Fenster neben dem Drachentor, Koppelzaun ≈ 1,5 m,
    Heuhaufen ≈ 1,15 m, hüfthohe Steintränke ≈ 0,75 m, offenes Koppelgatter ohne 5-m-Balken, lebendige Baumgruppen
    und ferne Fachwerkgiebel hinter der Wiese."""
    from layout import HAENDLERHOF_KOPPEL_V2 as HH  # noqa: PLC0415
    rect = lambda x0, y0, x1, y1: [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
    B, H = HH["breite"], 900
    boden = HH["boden"]
    f: list = [(HIMMEL, [(0, 0), (B, 0), (B, H), (0, H)])]
    # sanfte Hügel in der Ferne
    f.append(((170, 192, 145), [(940, 415), (1280, 365), (1680, 395), (2120, 355), (B, 385), (B, 520), (940, 520)]))
    # unregelmäßige, organische Baumgruppen hinter der Koppel (auch links hinter der Scheune)
    f.append((BAUM, [(0, 495), (0, 210), (45, 165), (90, 220), (110, 495)]))
    for x, b, top in ((950, 240, 275), (1240, 390, 165), (1790, 210, 290), (2020, 380, 185), (2420, 230, 245)):
        f.append((BAUM, [(x, 510), (x + b * 0.08, top + 90), (x + b * 0.25, top + 30), (x + b * 0.48, top),
                         (x + b * 0.72, top + 25), (x + b * 0.9, top + 80), (x + b, 510)]))
    # zwei ferne kleine Fachwerkhäuser am Stadtrand hinter der Wiese (Mitte rechts)
    for hx, hb, hh in ((1630, 115, 85), (1765, 95, 72)):
        hy = 480
        f.append((PUTZ, rect(hx, hy - hh, hx + hb, hy)))
        f.append(((168, 92, 76), [(hx - 10, hy - hh), (hx + hb / 2, hy - hh - 48), (hx + hb + 10, hy - hh)]))
    # Wiese hinter dem Zaun + sonniger Sandplatz der Koppel
    f.append((WIESE, [(0, 495), (B, 495), (B, boden), (0, boden)]))
    f.append((SAND, [(0, boden), (B, boden), (B, H), (0, H)]))
    # Koppelzaun (≈ 1,5 m hoch, drei solide Riegel)
    zx0, zy0, zx1, zy1 = HH["zaun"]
    for y in HH["riegel"]:
        f.append((HOLZ, [(zx0, y), (zx1, y), (zx1, y + 18), (zx0, y + 18)]))
    for x in HH["pfosten"]:
        f.append((HOLZ_DUNKEL, [(x, zy0 - 10), (x + 26, zy0 - 10), (x + 26, zy1), (x, zy1)]))
    # Offenes Koppelgatter ohne riesigen Querbalken
    gx0, gy0, gx1, gy1 = HH["gatter"]
    p = HH["gatter_pfosten"]
    f.append((WIESE, [(gx0, zy0 - 12), (gx1, zy0 - 12), (gx1, gy1), (gx0, gy1)]))
    f.append((SAND, [(gx0 + 18, gy1 - 4), (gx1 - 18, gy1 - 4), (gx1 - 70, 500), (gx0 + 55, 500)]))
    fx0, fy0, fx1, fy1 = HH["fluegel"]
    f.append((HOLZ_HELL, rect(fx0, fy0, fx0 + 16, fy1)))
    f.append((HOLZ_HELL, rect(fx1 - 16, fy0, fx1, fy1)))
    for y in (fy0 + 10, (fy0 + fy1) // 2, fy1 - 30):
        f.append((HOLZ_HELL, rect(fx0, y, fx1, y + 16)))
    f.append((HOLZ_HELL, [(fx0, fy1 - 24), (fx0 + 20, fy1 - 24), (fx1, fy0 + 20), (fx1 - 20, fy0 + 20)]))
    for x0 in (gx0 - p, gx1):
        f.append((HOLZ_DUNKEL, rect(x0, gy0 - 18, x0 + p, gy1)))
    # Realistischer Heuhaufen und hüfthohe Steintränke vor dem Zaun
    hx0, hy0, hx1, hy1 = HH["heu"]
    f.append((STROH, [(hx0, hy1), *[((hx0 + hx1) / 2 - (hx1 - hx0) / 2 * math.cos(a / 16 * math.pi),
                                     hy1 - 0.25 * (hy1 - hy0) - 0.75 * (hy1 - hy0) * math.sin(a / 16 * math.pi))
                                    for a in range(17)], (hx1, hy1)]))
    tx0, ty0, tx1, ty1 = HH["traenke"]
    f.append((TRAENKE, rect(tx0, ty0, tx1, ty1)))
    f.append((WASSER, rect(tx0 + 10, ty0 + 5, tx1 - 10, ty0 + 17)))
    f.append((STEIN_DUNKEL, rect(tx0, ty0 + 22, tx1, ty0 + 26)))
    # Drachenscheune mit sichtbarem Schiefer-Satteldach, gedämpft roten Holzbrettern, Drachentor + kleiner Menschentür
    sx0, sy0, sx1, sy1 = HH["scheune"]
    dx, dy = HH["dach_spitze"]
    # Giebeldreieck + Wand
    f.append((SCHEUNE, [(sx0, sy0), (dx, dy + 22), (sx1, sy0), (sx1, sy1), (sx0, sy1)]))
    for x in range(sx0, sx1, 40):
        f.append((SCHEUNE_FUGE, [(x, sy0), (x + 4, sy0), (x + 4, sy1), (x, sy1)]))
    # Steiles dunkles Schieferdach mit Überstand
    f.append((DACH, [(sx0 - 38, sy0 + 18), (dx, dy), (sx1 + 38, sy0 + 18), (sx1 + 24, sy0 + 36), (dx, dy + 26), (sx0 - 24, sy0 + 36)]))
    # Heubodenluke im Giebel
    f.append((HOLZ_DUNKEL, rect(dx - 45, dy + 72, dx + 45, dy + 150)))
    f.append((HOLZ_HELL, rect(dx - 37, dy + 80, dx + 37, dy + 142)))
    # Großes offenes Drachentor (3,45 m hoch) mit hellem Scheuneninneren
    tx0, ty0, tx1, ty1 = HH["tor"]
    r = HH["tor_rahmen"]
    f.append((HOLZ_DUNKEL, rect(tx0 - r, ty0 - r, tx1 + r, ty1)))
    f.append((INNEN, rect(tx0, ty0, tx1, ty1)))
    for x in range(tx0 + 28, tx1, 56):
        f.append((INNEN_FUGE, rect(x, ty0, x + 4, ty1 - 75)))
    f.append((INNEN_FUGE, rect(tx0, ty0 + 125, tx1, ty0 + 145)))
    f.append((STROH, rect(tx0, ty1 - 75, tx1, ty1)))
    f.append((STROH, [(tx0, ty1 - 12), (tx1, ty1 - 12), (tx1 + 18, ty1 + 4), (tx0 - 18, ty1 + 4)]))
    # Menschliche Maßstabsanker rechts neben dem Drachentor: kleine Holztür (≈ 1,9 m) + kleines Fenster
    mx0, my0, mx1, my1 = HH["seitentuer"]
    f.append((HOLZ_DUNKEL, rect(mx0 - 10, my0 - 10, mx1 + 10, my1)))
    f.append((HOLZ, rect(mx0, my0, mx1, my1)))
    fx0_, fy0_, fx1_, fy1_ = HH["fenster"]
    f.append((HOLZ_DUNKEL, rect(fx0_ - 8, fy0_ - 8, fx1_ + 8, fy1_ + 8)))
    f.append((WASSER, rect(fx0_, fy0_, fx1_, fy1_)))
    return _erzeugungsgroesse(B), f, (B, H)


ZIEGEL, ZIEGEL_FUGE, STROH_HELL, DECKE, KISSEN, TEPPICH, BALL = (190, 140, 115), (160, 112, 90), (218, 196, 140), \
    (150, 160, 178), (186, 120, 104), (178, 140, 112), (184, 96, 76)


def _bruthaus_panorama(stufe: int) -> tuple[tuple[int, int], list, tuple[int, int]]:
    """Bruthaus als Panorama (layout.BRUTHAUS_PANORAMA): links der Brutbereich, rechts die Kinderstube hinter einem
    niedrigen Zaun, mit Drachentor (geschlossen, hell – keine schwarze Öffnung), Kletterbalken, Strohlager, Ball und
    warmer Laterne. Stufe 1 Holz, 2 Ziegel mit Fachwerkständern, 3 heller Stein mit Bögen; je Stufe ist die Kinderstube
    reicher eingerichtet. Boden und Nester bleiben leer (Nester, Eier, Feuer, Thermometer, Schierlampe setzt die App)."""
    from layout import BRUTHAUS_PANORAMA as BH, brut_px_je_meter  # noqa: PLC0415
    B, H = BH["breite"], 900
    w, d = BH["rueckwand"], BH["decke"]
    holz, ziegel, stein = stufe == 1, stufe == 2, stufe == 3
    f: list = [(HOLZ_HELL if holz else (ZIEGEL if ziegel else STEIN), [(0, 0), (B, 0), (B, w), (0, w)])]
    if holz:      # senkrechte Bretter
        for x in range(0, B, 52):
            f.append((HOLZ, [(x, d), (x + 4, d), (x + 4, w), (x, w)]))
    if ziegel:    # Ziegelfugen und Fachwerkständer
        for y in range(d + 30, w, 34):
            f.append((ZIEGEL_FUGE, [(0, y), (B, y), (B, y + 3), (0, y + 3)]))
        for x in range(0, B, 540):
            f.append((HOLZ_DUNKEL, [(x, d), (x + 34, d), (x + 34, w), (x, w)]))
    if stein:     # Quaderfugen und flache Bögen
        for y in range(d + 40, w, 58):
            f.append((STEIN_DUNKEL, [(0, y), (B, y), (B, y + 3), (0, y + 3)]))
        for x0 in (40, 600, 1180):
            x1 = x0 + 480
            m, r = (x0 + x1) / 2, (x1 - x0) / 2
            bogen = [(m + r * math.cos(a / 24 * math.pi), 300 - 200 * math.sin(a / 24 * math.pi)) for a in range(25)]
            f.append((STEIN_DUNKEL, [(x1, w), (x1, 300), *bogen, (x0, 300), (x0, w), (x0 + 10, w),
                                     (x0 + 10, 300), *[(m + (p[0] - m) * 0.96, p[1] + 10) for p in bogen][::-1],
                                     (x1 - 10, 300), (x1 - 10, w)]))
    # Balkenlage bzw. Gewölbeband
    f.append((STEIN_DUNKEL if stein else HOLZ_DUNKEL, [(0, 0), (B, 0), (B, d), (0, d)]))
    if not stein:
        for x in range(60, B, 420):
            f.append((HOLZ_DUNKEL, [(x - 12, 0), (x + 40, 0), (x + 30, d + 16), (x - 2, d + 16)]))
    # Strohboden (hell)
    f.append((STROH_HELL, [(0, w), (B, w), (B, H), (0, H)]))
    # --- Brutbereich: Wandbord, Eierkiste, Feuerbecken, Pult
    x0, y0, x1, y1 = BH["bord"]
    f.append((HOLZ_DUNKEL, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]))
    for x in (x0 + 30, x1 - 40):
        f.append((HOLZ_DUNKEL, [(x, y1), (x + 10, y1), (x + 10, y1 + 34), (x, y1 + 34)]))
    x0, y0, x1, y1 = BH["eierkiste"]
    f.append((HOLZ, [(x0 + 24, y0 - 28), (x1 - 24, y0 - 28), (x1, y0), (x0, y0)]))       # Oberseite (offen)
    f.append((STROH, [(x0 + 34, y0 - 22), (x1 - 34, y0 - 22), (x1 - 12, y0 - 4), (x0 + 12, y0 - 4)]))
    f.append((HOLZ, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]))
    for y in (y0 + 36, y0 + 72):
        f.append((HOLZ_DUNKEL, [(x0, y), (x1, y), (x1, y + 4), (x0, y + 4)]))
    x0, y0, x1, y1 = BH["feuerbecken"]
    f.append((STEIN if not stein else STEIN_DUNKEL, [(x0, y0 + 22), (x1, y0 + 22), (x1 - 8, y1), (x0 + 8, y1)]))
    f.append(((120, 92, 78), [(x0 + 14, y0), (x1 - 14, y0), (x1, y0 + 22), (x0, y0 + 22)]))   # Glut (gedämpft)
    x0, y0, x1, y1 = BH["pult"]
    f.append((HOLZ, [(x0 + 30, y0 + 30), (x1 - 30, y0 + 30), (x1 - 30, y1), (x0 + 30, y1)]))
    f.append((HOLZ_DUNKEL, [(x0, y0 + 10), (x1, y0 - 10), (x1, y0 + 30), (x0, y0 + 40)]))     # schräge Platte
    f.append(((130, 70, 52), [(x0 + 50, y0 - 4), (x1 - 60, y0 - 18), (x1 - 60, y0 + 8), (x0 + 50, y0 + 22)]))  # Buch
    # --- Grenze: niedriger Zaun (≈ 1 m), schräg von vorn (x grenze − 90) bis an die Rückwand (x grenze + 70)
    gx = BH["grenze"]
    def zaun_x(y: float) -> float:
        return gx - 90 + 160 * (900 - y) / (900 - w)
    for y in (900, 800, 712, 636, 572):
        x, h = zaun_x(y), brut_px_je_meter(y)
        f.append((HOLZ_DUNKEL, [(x - 11, y - h), (x + 11, y - h), (x + 11, y), (x - 11, y)]))
    for anteil in (0.45, 0.95):
        ya, yb = 900, 572
        f.append((HOLZ, [(zaun_x(ya), ya - brut_px_je_meter(ya) * anteil),
                         (zaun_x(yb), yb - brut_px_je_meter(yb) * anteil),
                         (zaun_x(yb), yb - brut_px_je_meter(yb) * anteil + 12),
                         (zaun_x(ya), ya - brut_px_je_meter(ya) * anteil + 18)]))
    # --- Kinderstube: Tor, Kletterbalken, Strohlager, Spielzeug, Laterne
    x0, y0, x1, y1 = BH["tor"]
    if stein:
        m, r = (x0 + x1) / 2, (x1 - x0) / 2
        bogen = [(m + (r + 30) * math.cos(a / 24 * math.pi), y0 + 90 - 120 * math.sin(a / 24 * math.pi)) for a in range(25)]
        f.append((STEIN_DUNKEL, [(x1 + 30, y1), (x1 + 30, y0 + 90), *bogen, (x0 - 30, y0 + 90), (x0 - 30, y1)]))
    else:
        f.append((HOLZ_DUNKEL, [(x0 - 28, y0 - 28), (x1 + 28, y0 - 28), (x1 + 28, y1), (x0 - 28, y1)]))
    tor_oben = y0 + (60 if stein else 0)
    f.append((HOLZ_HELL, [(x0, tor_oben), (x1, tor_oben), (x1, y1), (x0, y1)]))
    for x in range(x0, x1, 44):
        f.append((HOLZ, [(x, tor_oben), (x + 4, tor_oben), (x + 4, y1), (x, y1)]))
    m = (x0 + x1) // 2
    f.append((HOLZ_DUNKEL, [(m - 4, tor_oben), (m + 4, tor_oben), (m + 4, y1), (m - 4, y1)]))
    for y in (tor_oben + 70, y1 - 90):
        f.append((HOLZ_DUNKEL, [(x0, y), (x1, y), (x1, y + 16), (x0, y + 16)]))
    for (a0, a1) in ((x0, m), (m, x1)):
        f.append((HOLZ_DUNKEL, [(a0 + 6, y1 - 90), (a0 + 26, y1 - 90), (a1 - 6, tor_oben + 86), (a1 - 26, tor_oben + 86)]))
    x0, y0, x1, y1 = BH["kletterbalken"]
    for x in (x0 + 20, x1 - 20):   # zwei Böcke
        f.append((HOLZ_DUNKEL, [(x - 40, y1), (x - 26, y1), (x + 6, y0 + 10), (x - 6, y0 + 10)]))
        f.append((HOLZ_DUNKEL, [(x + 26, y1), (x + 40, y1), (x + 6, y0 + 10), (x - 6, y0 + 10)]))
    f.append((HOLZ, [(x0 - 20, y0), (x1 + 20, y0), (x1 + 20, y0 + 26), (x0 - 20, y0 + 26)]))   # Balken
    if stufe >= 2:   # Rampe vom Boden auf den Balken
        f.append((HOLZ_HELL, [(x0 - 150, y1 + 60), (x0 - 100, y1 + 70), (x0 + 60, y0 + 26), (x0 + 20, y0 + 20)]))
        f.append((DECKE, [(x0 + 150, y1 - 60), (x0 + 220, y1 - 60), (x0 + 220, y1 - 20), (x0 + 150, y1 - 20)]))  # Seilring
    if stufe >= 3:   # Plattform am rechten Bock
        f.append((HOLZ, [(x1 - 90, y0 - 70), (x1 + 50, y0 - 70), (x1 + 50, y0 - 50), (x1 - 90, y0 - 50)]))
        for x in (x1 - 80, x1 + 40):
            f.append((HOLZ_DUNKEL, [(x, y0 - 50), (x + 10, y0 - 50), (x + 10, y1), (x, y1)]))
    x0, y0, x1, y1 = BH["strohlager"]
    f.append((STROH, [(x0, y1), (x0 + 40, y0 + 10), (x0 + 160, y0 - 8), (x1 - 40, y0), (x1, y1 - 10), (x1, y1)]))
    if stufe >= 2:   # Decke auf dem Stroh
        f.append((DECKE, [(x0 + 70, y0 + 20), (x1 - 80, y0 + 14), (x1 - 50, y1 - 16), (x0 + 50, y1 - 10)]))
    if stufe >= 3:   # Kissen
        for k in range(2):
            f.append((KISSEN, [(x0 + 100 + 110 * k, y0 + 6), (x0 + 190 + 110 * k, y0), (x0 + 196 + 110 * k, y0 + 40),
                               (x0 + 96 + 110 * k, y0 + 44)]))
        f.append((TEPPICH, [(1900, 720), (2700, 720), (2760, 830), (1860, 830)]))
    x0, y0, x1, y1 = BH["spielzeug"]
    m, r = ((x0 + x1) / 2, (y0 + y1) / 2), (x1 - x0) / 2
    f.append((BALL, [(m[0] + r * math.cos(a / 12 * math.pi), m[1] + r * math.sin(a / 12 * math.pi)) for a in range(24)]))
    if stufe >= 2:   # Holzklötze
        f.append((HOLZ_HELL, [(2020, 770), (2070, 770), (2070, 810), (2020, 810)]))
        f.append((HOLZ, [(2075, 780), (2115, 780), (2115, 812), (2075, 812)]))
    lampen = [BH["lampe"]] + ([(2820, 130, 2870, 220)] if stufe >= 3 else [])
    for x0, y0, x1, y1 in lampen:
        mx = (x0 + x1) / 2
        f.append((EISEN, [(mx - 2, d), (mx + 2, d), (mx + 2, y0), (mx - 2, y0)]))
        f.append((LATERNE, [(x0, y0 + 14), (x1, y0 + 14), (x1, y1), (x0, y1)]))
        f.append((EISEN, [(x0 - 4, y0), (x1 + 4, y0), (x1 + 4, y0 + 14), (x0 - 4, y0 + 14)]))
    return _erzeugungsgroesse(B), f, (B, H)


for _s in (1, 2, 3):
    SKIZZEN[f"stall-front-{_s}"] = _stall_front(_s)
    SKIZZEN[f"bruthaus-panorama-{_s}"] = _bruthaus_panorama(_s)
SKIZZEN["haendlerhof-drachenmass"] = _haendlerhof_drachenmass()
SKIZZEN["haendlerhof-koppel"] = _haendlerhof_koppel()
SKIZZEN["haendlerhof-koppel-innen"] = _haendlerhof_koppel(innen=True)
SKIZZEN["haendlerhof-koppel-v2"] = _haendlerhof_koppel_v2()

for _s in (1, 2, 3):
    SKIZZEN[f"stall-breit-{_s}"] = _stall_breit(_s)
# Steinstall als zwei Hälften (je 4 Boxen und beide Stirnwände), falls 8 Boxen am Stück zu groß sind
SKIZZEN["stall-breit-3-haelfte"] = _stall_breit(3, boxen=4)
# v2 ohne Türen: Die Türen der ersten Fassung ragten ≈ 100 px in die Boxen und verdeckten die Drachen
SKIZZEN["stall-breit-3-offen"] = _stall_breit(3, boxen=4, tueren=False)
SKIZZEN["haendlerhof"] = _haendlerhof()


def _stadt_haendler() -> tuple[tuple[int, int], list, tuple[int, int], Image.Image] | None:
    """Stadt, Abschnitt Drachenhändler in Drachenmaß (layout.STADT_HAENDLER): Blockout über der umgezeichneten Stadt
    (Ausschnitt x 0–993), damit der umgezeichnete Rest als Stilvorbild im selben Bild steht. Fehlt die Umzeichnung,
    entfällt die Skizze."""
    from layout import STADT_HAENDLER as ST, stadt_px_je_meter  # noqa: PLC0415
    basis = PAPIER / "umzeichnen" / "stadt" / "stadt" / f"{ST['basis']}.webp"
    if not basis.exists():
        return None
    B, H = ST["ausschnitt"], 900
    grund = Image.open(basis).convert("RGB").crop((0, 0, B, H))
    f: list = []
    boden = ST["boden"]
    x0, y0, x1, y1 = ST["scheune"]
    zx0, zx1, zy = ST["zaun_vorn"]
    (ax, ay), (bx, by) = ST["zaun_seite"]
    f.append((SAND, [(0, boden), (bx + 15, boden), (bx + 15, by), (ax, zy + 8), (0, zy + 8)]))   # Gehegeboden
    f.append((SCHEUNE, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]))
    for x in range(x0, x1, 40):
        f.append((SCHEUNE_FUGE, [(x, y0 - 40), (x + 4, y0 - 40), (x + 4, y1), (x, y1)]))
    m = (x0 + x1) / 2
    f.append((SCHEUNE, [(x0, y0), (m, -60), (x1, y0)]))                        # Giebel über den Bildrand
    f.append((DACH, [(x0 - 30, y0 + 10), (m, -90), (m, -50), (x0 + 10, y0 + 20)]))
    f.append((DACH, [(x1 + 30, y0 + 10), (m, -90), (m, -50), (x1 - 10, y0 + 20)]))
    tx0, ty0, tx1, ty1 = ST["tor"]
    f.append((HOLZ_DUNKEL, [(tx0 - 26, ty0 - 26), (tx1 + 26, ty0 - 26), (tx1 + 26, ty1), (tx0 - 26, ty1)]))
    f.append((INNEN, [(tx0, ty0), (tx1, ty0), (tx1, ty1), (tx0, ty1)]))
    for x in range(tx0 + 30, tx1, 60):
        f.append((INNEN_FUGE, [(x, ty0), (x + 4, ty0), (x + 4, ty1 - 70), (x, ty1 - 70)]))
    f.append((INNEN_FUGE, [(tx0, ty0 + 120), (tx1, ty0 + 120), (tx1, ty0 + 138), (tx0, ty0 + 138)]))
    f.append((STROH, [(tx0, ty1 - 70), (tx1, ty1 - 70), (tx1, ty1), (tx0, ty1)]))
    # Gehegezaun ≈ 2 m aus Pfosten und drei Riegeln (durchsichtig)
    def pfosten(x: float, y: float) -> None:
        h = stadt_px_je_meter(y) * 2.0
        f.append((HOLZ_DUNKEL, [(x - 13, y - h), (x + 13, y - h), (x + 13, y), (x - 13, y)]))
    for x in range(zx0 + 20, zx1 + 1, 115):
        pfosten(x, zy)
    for k in range(1, 4):
        pfosten(ax + (bx - ax) * k / 3, ay + (by - ay) * k / 3)
    for anteil in (0.33, 0.66, 0.98):
        hv, hb = stadt_px_je_meter(zy) * 2.0 * anteil, stadt_px_je_meter(by) * 2.0 * anteil
        f.append((HOLZ, [(zx0, zy - hv), (ax, zy - hv), (ax, zy - hv + 16), (zx0, zy - hv + 16)]))
        f.append((HOLZ, [(ax, ay - hv), (bx, by - hb), (bx, by - hb + 13), (ax, ay - hv + 16)]))
    return _erzeugungsgroesse(B), f, (B, H), grund


def _trainingsplatz() -> tuple[tuple[int, int], list, tuple[int, int]]:
    """Trainingsplatz (layout.TRAININGSPLATZ): Himmel, Bäume und Hügel hinter einem Holzzaun, davor eine weite, leere
    Wiese (die Stellplätze bleiben unmarkiert – die Anlagen setzt die App ein), vorn ein Sandweg."""
    from layout import TRAININGSPLATZ as TP  # noqa: PLC0415
    B, H = TP["zeichen_breite"], 900
    zy0, zy1 = TP["zaun"]
    f: list = [(HIMMEL, [(0, 0), (B, 0), (B, H), (0, H)]),
               ((150, 175, 120), [(0, 300), (500, 250), (1100, 285), (1700, 240), (2300, 280), (B, 250), (B, zy1),
                                  (0, zy1)])]                                  # Hügel in der Ferne
    # Baumgruppen hinter dem Zaun, unregelmäßig (eine gleichmäßige Reihe malte das Modell als Allee aus Kugeln)
    for x, b, top in ((-40, 420, 170), (520, 260, 250), (980, 520, 150), (1700, 300, 240), (2080, 460, 180),
                      (2600, 260, 230)):
        f.append((BAUM, [(x, zy1 - 20), (x + b * 0.1, top + 70), (x + b * 0.35, top), (x + b * 0.7, top + 20),
                         (x + b * 0.95, top + 80), (x + b, zy1 - 20)]))
    sx0, sx1 = 1390, 1630                                                      # Geräteschuppen hinter dem Zaun
    f.append((HOLZ, [(sx0, 300), (sx1, 300), (sx1, zy1 - 25), (sx0, zy1 - 25)]))
    f.append((DACH, [(sx0 - 20, 305), ((sx0 + sx1) / 2, 225), (sx1 + 20, 305)]))
    f.append((WIESE, [(0, zy1 - 30), (B, zy1 - 30), (B, H), (0, H)]))         # Wiese bis vorn
    for y in TP["riegel"]:
        f.append((HOLZ, [(0, y), (B, y), (B, y + 14), (0, y + 14)]))
    for x in range(40, B, TP["pfosten_abstand"]):
        f.append((HOLZ_DUNKEL, [(x, zy0), (x + 16, zy0), (x + 16, zy1), (x, zy1)]))
    # große Linde links vor dem Zaun, außerhalb der Stellplätze (der erste beginnt bei x 190)
    f.append((HOLZ_DUNKEL, [(70, 300), (115, 300), (125, 600), (60, 600)]))
    f.append((BAUM, [(-30, 380), (0, 120), (80, 40), (170, 90), (190, 330), (120, 400)]))
    w = TP["weg"]
    f.append((SAND, [(0, w + 10), (900, w), (1900, w + 4), (B, w - 4), (B, H), (0, H)]))   # Sandweg vorn
    return _erzeugungsgroesse(B), f, (B, H)


SKIZZEN["trainingsplatz"] = _trainingsplatz()

WEINROT, WEINROT_HELL, NUSS, NUSS_DUNKEL, GOLD, SAMT, DIELE = (150, 62, 58), (186, 112, 100), (100, 64, 40), \
    (74, 46, 26), (200, 160, 80), (52, 64, 110), (160, 112, 66)
MOEBEL = (142, 92, 52)   # Möbel heller als die Täfelung, sonst verschwinden sie vor ihr


def _rechteck(x0: float, y0: float, x1: float, y1: float) -> list[tuple[float, float]]:
    return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


# Tapete je Stufe (ADR 0026): Rot ist der Ausgangston, mit dem Ausbau tiefer und reicher (zur Abnahme)
_TZ_TAPETE = {1: WEINROT, 2: (132, 44, 48), 3: (116, 30, 42)}


TZ_FELD = 200   # Raster der Täfelungsfelder und Deckenkassetten (globales x): Stöße bei Vielfachen davon, so liegt
                # jede Abschnittsgrenze (0, 1000, 2000, 2800, 3800 …) mitten auf einem Stoß zwischen zwei Feldern


# Kronleuchter je Abschnitt und Stufe (x im Abschnitt): nicht über dem Wandstück der Ehrenhalle (x 500, y 160–330) und
# den Rahmen der Erinnerungswand (x 70–610, y 117–440); im Eingang der Stufe 3 reicht der Pokalschrank bis unter die
# Decke, dort hängt keiner. Gilt für alle Stufen gleich, wo nichts anderes steht.
TZ_LEUCHTER = {
    "eingang": {1: [312], 2: [312], 3: []},
    "ehrenhalle": {1: [210, 790], 2: [210, 790], 3: [210, 790]},
    "vitrine": {1: [400], 2: [400], 3: [400]},
    "erinnerungen": {1: [790], 2: [790], 3: [790]},
    "waechtertuer": {1: [502], 2: [502], 3: [502]},
    "nische": {1: [500], 2: [500], 3: [500]},
    "halle": {1: [165, 835], 2: [165, 835], 3: [165, 835]},
    "anbau-probe": {1: [300], 2: [300], 3: [300]},
}


def _tz_wand(stufe: int, x0: int, B: int) -> list:
    """Die Wand des Trophäenzimmers ohne Möbel und Leuchter zwischen globalem x0 und x0 + B: Tapete, Täfelung mit Feldern
    im Raster TZ_FELD, vergoldete Leiste, Deckenbalken mit Goldkranz, Fußleiste, Dielen; ab Stufe 2 ein Fries, ab
    Stufe 3 Kassetten an der Decke. Periodisch in x – daraus entsteht die Wandvorlage (abschnitte.py), die an allen
    Abschnittsgrenzen dieselbe ist."""
    from layout import TROPHAEENZIMMER as TZ  # noqa: PLC0415
    H = TZ["hoehe"]
    an = TZ["anschluss"]
    d, t, b = an["decke"], an["taefelung"], an["fussleiste"]
    f: list = [(_TZ_TAPETE[stufe], _rechteck(0, 0, B, t)), (NUSS, _rechteck(0, t, B, b)), (DIELE, _rechteck(0, b, B, H))]
    erste = (x0 // TZ_FELD) * TZ_FELD
    for c in range(erste, x0 + B + TZ_FELD, TZ_FELD):                          # Felder der Täfelung zwischen den Stößen
        fx0, fx1 = c - x0 + 24, c - x0 + TZ_FELD - 24
        for r in (_rechteck(fx0, t + 40, fx1, t + 44), _rechteck(fx0, b - 44, fx1, b - 40),
                  _rechteck(fx0, t + 40, fx0 + 4, b - 40), _rechteck(fx1 - 4, t + 40, fx1, b - 40)):
            f.append((NUSS_DUNKEL, r))
    f += [(GOLD, _rechteck(0, t - 4, B, t + 8)), (NUSS_DUNKEL, _rechteck(0, 0, B, d)), (GOLD, _rechteck(0, d, B, d + 10)),
          (NUSS_DUNKEL, _rechteck(0, b - 6, B, b + 6))]
    for y in range(b + 30, H, 36):                                             # Dielenfugen
        f.append((NUSS, _rechteck(0, y, B, y + 3)))
    if stufe >= 2:                                                             # Fries unter der Decke
        f.append((GOLD, _rechteck(0, d + 30, B, d + 36)))
    if stufe >= 3:                                                             # Kassettendecke im selben Raster
        for c in range(erste, x0 + B + TZ_FELD, TZ_FELD):
            kx0, kx1 = c - x0 + 20, c - x0 + TZ_FELD - 20
            f += [(GOLD, _rechteck(kx0, 6, kx1, 10)), (GOLD, _rechteck(kx0, 36, kx1, 40)),
                  (GOLD, _rechteck(kx0, 6, kx0 + 4, 40)), (GOLD, _rechteck(kx1 - 4, 6, kx1, 40))]
    return f


def _trophaeenzimmer(abschnitt: str, stufe: int, breite: int = 0, nur_moebel: bool = False
                     ) -> tuple[tuple[int, int], list, tuple[int, int]]:
    """Ein Abschnitt des Trophäenzimmers (layout.TROPHAEENZIMMER) bei dieser Kontor-Stufe: Tapete über Nussbaumtäfelung,
    Dielen; Decke, Täfelung und Fußleiste auf den Höhen von `anschluss`, an beiden Rändern `rand` Pixel neutrale Wand.
    Möbel leer; **keine** Plätze im Bild (keine Rahmen, Haken, hellen Stellen). Ab Stufe 2 vergoldete Pilaster und ein
    Fries, ab Stufe 3 Kassetten an der Decke – je Stufe epischer (zur Abnahme). Die Fachböden des Pokalschranks liegen
    so, dass ein Pokal 8 px über der Zellunterkante steht (App: stueckFuss); das oberste Fach ist doppelt so hoch."""
    from layout import TROPHAEENZIMMER as TZ, tz_abschnitt, tz_rahmen, tz_raster, tz_zeilen  # noqa: PLC0415
    # ein Abschnitt, den es im Grundzimmer nicht gibt (Anbau-Probe): leere Wand der Breite `breite` rechts vom Grundzimmer
    gx, B, moebel = tz_abschnitt(abschnitt) if not breite else (sum(a[1] for a in TZ["abschnitte"]), breite, {})
    H = TZ["hoehe"]
    an = TZ["anschluss"]
    d, t, b, rand = an["decke"], an["taefelung"], an["fussleiste"], an["rand"]
    wand = _tz_wand(stufe, gx, B)
    f: list = []
    # Pilaster-Blöcke weggelassen, wenn `nur_moebel` (die Wandvorlage hat keine, und bei `eingang` schnitt der linke
    # Pilaster bei x 70–90 durch den Türgiebel und hinterließ einen goldenen Stummel über dem Türsturz)
    if stufe >= 2 and not nur_moebel:                                          # Pilaster innerhalb der Ränder
        for px in (rand + 10, B - rand - 30):
            f.append((GOLD, _rechteck(px, d + 36, px + 20, t - 4)))
    if "tuer" in moebel:
        x0, y0, x1, y1 = moebel["tuer"]
        mx = (x0 + x1) / 2
        f += [(NUSS_DUNKEL, _rechteck(x0 - 22, y0 - 26, x1 + 22, y1)),
              # symmetrischer Türgiebel / Bekrönung im Block, damit nichts abgeschnitten wird
              (NUSS_DUNKEL, [(x0 - 26, y0 - 26), (mx - 36, y0 - 44), (mx, y0 - 54), (mx + 36, y0 - 44), (x1 + 26, y0 - 26)]),
              (GOLD, [(mx - 26, y0 - 28), (mx, y0 - 48), (mx + 26, y0 - 28)]),
              (MOEBEL, _rechteck(x0, y0, x1, y1)),
              (NUSS_DUNKEL, _rechteck(x0 + 22, y0 + 24, x1 - 22, y0 + 250)), (NUSS_DUNKEL, _rechteck(x0 + 22, y0 + 290, x1 - 22, y1 - 30)),
              (GOLD, _rechteck(x1 - 40, (y0 + y1) / 2 - 8, x1 - 24, (y0 + y1) / 2 + 8))]
    if "pokalschrank" in moebel:                                               # offener Schrank, Fachböden je Zeile
        x0, y0, x1, y1 = tz_raster("pokalschrank", stufe, abschnitt)
        # In Stufe 3 (y0 = 90) bleibt das Gesims unterhalb der Kassettendecke (y >= 50), statt hineinzuwachsen
        gesims_oben = y0 - 38 if y0 <= 100 else y0 - 52
        gesims_unten = y0 - 18 if y0 <= 100 else y0 - 22
        f += [(MOEBEL, _rechteck(x0 - 22, gesims_unten, x1 + 22, b + 4)),
              (NUSS_DUNKEL, _rechteck(x0 - 34, gesims_oben, x1 + 34, gesims_unten)),
              (GOLD, _rechteck(x0 - 28, gesims_unten - 8, x1 + 28, gesims_unten - 2)),
              (NUSS_DUNKEL, _rechteck(x0, y0, x1, y1))]
        y = y0
        for h in tz_zeilen("pokalschrank", TZ["stufen"][stufe]["pokalschrank"][1]):
            y += h
            f.append((MOEBEL, _rechteck(x0, y - 8, x1, y + 6)))
        f.append((NUSS_DUNKEL, _rechteck(x0 + 10, y1 + 16, x1 - 10, b - 8)))
    if "vitrine" in moebel:                                                    # Glaskasten, Samt, Untergestell
        x0, y0, x1, y1 = tz_raster("vitrine", stufe, abschnitt)
        # Samt 16 px über das Raster hinaus: Das Modell malt den Glasrahmen innen breiter als den Block, sonst lagen
        # die Felder am Rand halb auf dem Glas (Deckung des Samts misst abschnitte.py)
        f += [(MOEBEL, _rechteck(x0 - 34, y0 - 34, x1 + 34, y1 + 20)),
              (NUSS_DUNKEL, _rechteck(x0 - 46, y0 - 54, x1 + 46, y0 - 34)), (GOLD, _rechteck(x0 - 40, y0 - 40, x1 + 40, y0 - 36)),
              (SAMT, _rechteck(x0 - 16, y0 - 16, x1 + 16, y1 + 6)), (NUSS_DUNKEL, _rechteck(x0 - 40, y1 + 20, x1 + 40, y1 + 40))]
        for lx in (x0 - 28, x1 + 12):
            f.append((NUSS_DUNKEL, _rechteck(lx, y1 + 40, lx + 16, b + 20)))
    if "podeste" in moebel:                                                    # Podeste der Ehrenplätze
        mitten, boden = moebel["podeste"]
        pb, ph = TZ["podest"]
        for mx in mitten[stufe - 1]:
            f += [(NUSS_DUNKEL, _rechteck(mx - pb / 2, boden - 24, mx + pb / 2, boden)),
                  (MOEBEL, _rechteck(mx - pb / 2 + 14, boden - ph + 20, mx + pb / 2 - 14, boden - 24)),
                  (NUSS_DUNKEL, _rechteck(mx - pb / 2, boden - ph, mx + pb / 2, boden - ph + 20)),
                  (GOLD, _rechteck(mx - pb / 2 + 4, boden - ph + 16, mx + pb / 2 - 4, boden - ph + 20))]
    if "sockel" in moebel:                                                     # sieben Sockel der Bannstücke (ADR 0032)
        mitten, boden = moebel["sockel"]
        sb, sh = 84, 160
        for mx in mitten:
            f += [(NUSS_DUNKEL, _rechteck(mx - sb / 2, boden - 18, mx + sb / 2, boden)),
                  (MOEBEL, _rechteck(mx - sb / 2 + 8, boden - sh + 16, mx + sb / 2 - 8, boden - 18)),
                  (NUSS_DUNKEL, _rechteck(mx - sb / 2, boden - sh, mx + sb / 2, boden - sh + 16)),
                  (GOLD, _rechteck(mx - sb / 2 + 3, boden - sh + 12, mx + sb / 2 - 3, boden - sh + 16))]
    if "schrein" in moebel:                                                    # Gedenkschrein von Grauschwinge (Halle des Wächters)
        x0, y0, x1, y1 = moebel["schrein"]
        mx = (x0 + x1) / 2
        f += [
            (NUSS_DUNKEL, [(x0, y1), (x0, y0 + 70), (x0 + 60, y0 + 22), (mx, y0), (x1 - 60, y0 + 22), (x1, y0 + 70), (x1, y1)]),
            (GOLD, [(x0 + 12, y1 - 12), (x0 + 12, y0 + 76), (x0 + 68, y0 + 32), (mx, y0 + 14), (x1 - 68, y0 + 32), (x1 - 12, y0 + 76), (x1 - 12, y1 - 12)]),
            ((48, 56, 74), [(x0 + 26, y1 - 24), (x0 + 26, y0 + 84), (x0 + 76, y0 + 44), (mx, y0 + 28), (x1 - 76, y0 + 44), (x1 - 26, y0 + 84), (x1 - 26, y1 - 24)]),
            # blasse Silhouette des schlafenden/ruhenden Skelettdrachen mit ausgebreiteten Schwingen im Bogenfeld
            ((224, 222, 212), [(mx - 190, y0 + 170), (mx - 110, y0 + 100), (mx - 35, y0 + 135), (mx, y0 + 95),
                               (mx + 35, y0 + 135), (mx + 110, y0 + 100), (mx + 190, y0 + 170),
                               (mx + 145, y0 + 245), (mx + 50, y0 + 265), (mx, y0 + 310), (mx - 50, y0 + 265), (mx - 145, y0 + 245)]),
            (NUSS_DUNKEL, _rechteck(x0 - 16, y1 - 14, x1 + 16, y1 + 8)),
            (GOLD, _rechteck(x0 - 10, y1 - 8, x1 + 10, y1)),
        ]
    if "schubladenschrank" in moebel:
        x0, y0, x1, y1 = moebel["schubladenschrank"]
        f += [(NUSS_DUNKEL, _rechteck(x0, y0, x1, y1 - 14)), (MOEBEL, _rechteck(x0 - 12, y0 - 10, x1 + 12, y0 + 8))]
        for i in range(3):
            dy = y0 + 26 + i * 52
            for dx0, dx1 in ((x0 + 20, (x0 + x1) / 2 - 8), ((x0 + x1) / 2 + 8, x1 - 20)):
                f += [(NUSS, _rechteck(dx0, dy, dx1, dy + 42)), (GOLD, _rechteck((dx0 + dx1) / 2 - 12, dy + 18, (dx0 + dx1) / 2 + 12, dy + 24))]
        for fx in (x0 + 10, x1 - 34):
            f.append((NUSS_DUNKEL, _rechteck(fx, y1 - 14, fx + 24, y1)))
    if "truhe" in moebel:                                                      # an der Wand: Rückseite an der Fußleiste
        x0, y0, x1, y1 = moebel["truhe"]
        # Tonnendeckel über die ganze Breite: senkrechte Enden (22 px), darüber ein flacher Bogen. Der frühere reine
        # Sinusbogen (an den Enden Höhe 0) malte das Modell als Beule auf flachem Deckel (Spieltest 2, Nr. 10).
        f += [(MOEBEL, _rechteck(x0, y0 + 50, x1, y1)),
              (MOEBEL, [(x0 - 4, y0 + 50), *[(x0 - 4 + (x1 - x0 + 8) * a / 16, y0 + 28 - 26 * math.sin(a / 16 * math.pi)) for a in range(17)],
                        (x1 + 4, y0 + 50)]),
              (NUSS_DUNKEL, _rechteck(x0 - 4, y0 + 48, x1 + 4, y0 + 53)),
              (GOLD, _rechteck(x0 + 20, y0 + 10, x0 + 34, y1)), (GOLD, _rechteck(x1 - 34, y0 + 10, x1 - 20, y1)),
              (GOLD, _rechteck((x0 + x1) / 2 - 14, y0 + 60, (x0 + x1) / 2 + 14, y0 + 92))]
    # Licht: Kronleuchter innerhalb der Ränder, deutlich unterhalb des Frieses (y >= 90), damit Kerzen nie abgeschnitten werden
    for lx in TZ_LEUCHTER[abschnitt][stufe]:
        if stufe >= 3:
            ly = 160
            kristall = (225, 220, 232)
            f += [(GOLD, _rechteck(lx - 4, 0, lx + 4, ly - 10)),
                  (kristall, [(lx - 26, ly - 24), (lx + 26, ly - 24), (lx + 72, ly + 8), (lx + 54, ly + 56),
                              (lx, ly + 86), (lx - 54, ly + 56), (lx - 72, ly + 8)]),
                  (GOLD, [(lx - 70, ly), (lx + 70, ly), (lx + 58, ly + 16), (lx - 58, ly + 16)])]
            for kx in (lx - 60, lx - 36, lx - 14, lx + 14, lx + 36, lx + 60):
                f.append((LICHT, _rechteck(kx - 3, ly - 32, kx + 3, ly)))
        else:
            ly = 146 if stufe == 2 else 136
            halb = 52 if abschnitt == "eingang" else 66
            arm = 34 if abschnitt == "eingang" else 42
            f += [(GOLD, _rechteck(lx - 4, 0, lx + 4, ly)),
                  (GOLD, [(lx - halb, ly), (lx + halb, ly), (lx + arm, ly + 26), (lx - arm, ly + 26)]),
                  (GOLD, _rechteck(lx - 8, ly + 24, lx + 8, ly + 40))]
            kerzen = (lx - 42, lx - 18, lx + 18, lx + 42) if abschnitt == "eingang" else (lx - 54, lx - 27, lx, lx + 27, lx + 54)
            for kx in kerzen:
                f.append((LICHT, _rechteck(kx - 3, ly - 30, kx + 3, ly)))
    _ = tz_rahmen                                                              # Rahmenplätze bleiben unsichtbar
    return _erzeugungsgroesse(B), f if nur_moebel else wand + f, (B, H)


def _tz_bilder() -> list[tuple[str, int]]:
    from layout import tz_bilder  # noqa: PLC0415
    return tz_bilder()


for _a, _s in _tz_bilder():
    SKIZZEN[f"trophaeenzimmer-{_a}-{_s}"] = _trophaeenzimmer(_a, _s)


def _tz_panorama(stufe: int) -> tuple[tuple[int, int], list, tuple[int, int]]:
    """Alle Abschnitte des Grundzimmers einer Stufe nebeneinander (Vorlage für ein durchgehendes Panorama, das an den
    Abschnittsgrenzen geschnitten wird: abschnitte.py). Die Flächen der Abschnitte werden um ihren linken Rand
    verschoben; Breite = Summe der Abschnitte."""
    from layout import tz_abschnitt, tz_abschnitte  # noqa: PLC0415
    f: list = []
    for a in tz_abschnitte():
        x0 = tz_abschnitt(a)[0]
        f += [(farbe, [(x + x0, y) for x, y in punkte]) for farbe, punkte in _trophaeenzimmer(a, stufe)[1]]
    B = sum(tz_abschnitt(a)[1] for a in tz_abschnitte())
    return _erzeugungsgroesse(B), f, (B, 900)


for _s in (1, 2, 3):
    SKIZZEN[f"trophaeenzimmer-panorama-{_s}"] = _tz_panorama(_s)
    # Anbau-Probe (abschnitte.py): leere Wand rechts neben den Erinnerungen, prüft den Anschluss eines künftigen Abschnitts
    SKIZZEN[f"trophaeenzimmer-anbau-probe-{_s}"] = _trophaeenzimmer("anbau-probe", _s, breite=600)
    # Wandvorlage (abschnitte.py): 1800 px Wand ohne Möbel, daraus wird eine Kachel mit Periode 1600
    SKIZZEN[f"trophaeenzimmer-wand-{_s}"] = (_erzeugungsgroesse(1800), _tz_wand(_s, 0, 1800), (1800, 900))

def _werkecke(stufe: int) -> tuple[tuple[int, int], list, tuple[int, int]]:
    """Labor-Werkecke (layout.LABOR_WERKECKE): Putzwand mit Deckenbalken, ein kleines Fenster links, rechts über der
    Esse der Werkbank ein gemauerter Rauchabzug an der Wand, Dielen; die Mitte des Bodens bleibt frei für die Werkbank
    (ein eigenes Bild)."""
    from layout import LABOR_WERKECKE as WE  # noqa: PLC0415
    B, H = WE["breite"], 900
    rw = WE["rueckwand"][stufe]
    fx, fy, fb = WE["werkbank"][stufe]
    oben = fy - fb * 420 / 560                                                  # Oberkante der Werkbank mit Esse
    f: list = [(PUTZ, _rechteck(0, 0, B, rw)), (DIELE, _rechteck(0, rw, B, H)),
               (HOLZ_DUNKEL, _rechteck(0, 0, B, 34)), (HOLZ_DUNKEL, _rechteck(0, rw - 8, B, rw + 4))]
    # keine Dielenfugen: Das Laborbild zeichnet sie schräg in die Tiefe; waagrechte Fugen der Skizze malte das Modell
    # als Streifen, die an der Naht abbrachen
    f += [(HOLZ_DUNKEL, _rechteck(50, rw - 360, 200, rw - 160)), (LICHT, _rechteck(62, rw - 348, 188, rw - 172))]
    ex = fx + fb * 0.32                                                         # Mitte der Esse (rechter Teil)
    f += [(STEIN_DUNKEL, [(ex - 50, 34), (ex + 50, 34), (ex + 90, oben - 30), (ex - 90, oben - 30)]),
          (NUSS_DUNKEL, _rechteck(ex - 96, oben - 38, ex + 96, oben - 26))]
    return _erzeugungsgroesse(B), f, (B, H)


for _s in (1, 2, 3):
    SKIZZEN[f"labor-werkecke-{_s}"] = _werkecke(_s)

PERGAMENT, MEER, WALD, BERG, SCHNEE, SEE, HUEGEL, DACH_ROT, FELD, FLUSS = (232, 214, 170), (164, 188, 176), \
    (112, 140, 82), (150, 128, 98), (236, 232, 222), (150, 182, 184), (196, 172, 118), (160, 84, 58), (212, 200, 140), \
    (150, 182, 184)


def _kreis(x: float, y: float, rx: float, ry: float, n: int = 24) -> list[tuple[float, float]]:
    return [(x + rx * math.cos(2 * math.pi * i / n), y + ry * math.sin(2 * math.pi * i / n)) for i in range(n)]


def _karte() -> tuple[tuple[int, int], list, tuple[int, int]]:
    """Wandkarte im Kontor (layout.KARTE, Lagen wie lib/karte.ts): Meer im Westen mit Küste und Bucht, Nebelinseln
    im Nordwesten, Wald, Bergsee zwischen Bergen, Wolkenkamm als Kette im Nordosten, Hügel mit Ruine, Gestüt, Stadt, ein
    Fluss vom See zum Meer, Weg Gestüt–Stadt, Windrose unten rechts. Keine Schrift (die App beschriftet)."""
    from layout import KARTE  # noqa: PLC0415
    B, H = KARTE["breite"], KARTE["hoehe"]

    def p(name: str) -> tuple[float, float]:
        u, v = KARTE["lagen"][name]
        return u * B, v * H

    kueste = [(260, 0), (250, 120), (285, 210), (250, 330), (175, 450), (140, 560), (205, 650), (215, 730),
              (180, 820), (210, H)]
    f: list = [(PERGAMENT, _rechteck(0, 0, B, H)), (MEER, [(0, 0), *kueste, (0, H)])]
    for (x, y), r in ((p("nebelinseln"), 46), ((156, 280), 26), ((60, 300), 18)):     # Inseln im Nebel
        f.append((PERGAMENT, _kreis(x, y, r * 1.4, r)))
    for dx, dy in ((-60, -30), (-20, -50), (25, -28), (-45, 10), (5, 0), (50, 15), (-15, 40), (30, 45), (-70, 35)):
        x, y = p("wald")[0] + dx, p("wald")[1] + dy                                 # Wald aus kleinen Bäumen
        f.append((WALD, _kreis(x, y, 22, 18)))
    bx, by = p("bergsee")
    for dx, dy in ((-90, -30), (-40, -60), (60, -55), (100, -20)):                 # Berge um den See
        f.append((BERG, [(bx + dx - 45, by + dy + 40), (bx + dx, by + dy - 40), (bx + dx + 45, by + dy + 40)]))
    f.append((SEE, _kreis(bx, by, 52, 28)))
    for i, (u, v) in enumerate(((0.74, 0.2), (0.8, 0.13), (0.86, 0.1), (0.92, 0.14), (0.97, 0.2), (0.9, 0.22))):
        x, y = u * B, v * H                                                         # Wolkenkamm
        f += [(BERG, [(x - 50, y + 40), (x, y - 50), (x + 50, y + 40)]), (SCHNEE, [(x - 14, y - 22), (x, y - 50), (x + 14, y - 22)])]
    rx, ry = p("ruinen")
    f += [(HUEGEL, [(rx - 80, ry + 30), (rx - 30, ry - 30), (rx + 30, ry - 34), (rx + 80, ry + 30)]),
          (BERG, _rechteck(rx - 14, ry - 60, rx + 8, ry - 24)), (BERG, _rechteck(rx + 14, ry - 44, rx + 30, ry - 26))]
    fluss = [(bx - 20, by + 26), (bx - 60, by + 120), (640, 420), (650, 520), (620, 640), (520, 760), (330, 830),
             (195, 860)]
    for (x0, y0), (x1, y1) in zip(fluss, fluss[1:]):
        f.append((FLUSS, [(x0 - 5, y0), (x1 - 5, y1), (x1 + 5, y1), (x0 + 5, y0)]))
    gx, gy = p("gestuet")
    f += [(FELD, _rechteck(gx - 60, gy - 30, gx + 60, gy + 40)), (DACH_ROT, _rechteck(gx - 22, gy - 14, gx + 22, gy + 10)),
          (DACH_ROT, _rechteck(gx + 26, gy - 4, gx + 46, gy + 14))]
    sx, sy = p("stadt")
    f.append((BERG, _kreis(sx, sy, 50, 36)))
    for dx, dy in ((-22, -10), (0, -18), (20, -6), (-10, 12), (16, 14)):
        f.append((DACH_ROT, _rechteck(sx + dx - 9, sy + dy - 7, sx + dx + 9, sy + dy + 7)))
    for t in range(12):                                                              # Weg Gestüt – Stadt
        a, b = t / 12, (t + 0.5) / 12
        f.append((BERG, [(gx + (sx - gx) * a - 3, gy + (sy - gy) * a), (gx + (sx - gx) * b - 3, gy + (sy - gy) * b),
                         (gx + (sx - gx) * b + 3, gy + (sy - gy) * b), (gx + (sx - gx) * a + 3, gy + (sy - gy) * a)]))
    wx, wy = 1100, 800                                                               # Windrose ohne Buchstaben
    f += [(BERG, [(wx, wy - 60), (wx + 10, wy), (wx, wy + 60), (wx - 10, wy)]),
          (BERG, [(wx - 60, wy), (wx, wy - 10), (wx + 60, wy), (wx, wy + 10)])]
    f.append((BERG, _rechteck(10, 10, B - 10, 16)))                                  # Rahmenlinie
    f += [(BERG, _rechteck(10, H - 16, B - 10, H - 10)), (BERG, _rechteck(10, 10, 16, H - 10)), (BERG, _rechteck(B - 16, 10, B - 10, H - 10))]
    return KARTE["erzeugung"], f, (B, H)


SKIZZEN["karte"] = _karte()

_STADT = _stadt_haendler()
if _STADT:
    SKIZZEN["stadt-haendler"] = _STADT


# Skizzen, die zusätzlich halb mit Papierweiß gemischt als `skizze-<name>-licht` entstehen: Das Modell übernimmt die
# Farbe der Vorlage; mit der satten Skizze malte es das Trophäenzimmer glatt und digital statt als Federzeichnung mit
# Aquarell (wie `umzeichnen.py --licht`).
AUFGEHELLT = ("trophaeenzimmer-panorama-",)
PAPIERWEISS = (250, 244, 228)


def main() -> None:
    """Aufruf: skizzen.py [--nur=praefix,…] – ohne --nur alle Skizzen (ältere liegen außerdem als WebP in roh/)."""
    nur = next((a.split("=", 1)[1].split(",") for a in sys.argv if a.startswith("--nur=")), [])
    PAPIER.mkdir(parents=True, exist_ok=True)
    for name, (groesse, flaechen, *zeichnung) in SKIZZEN.items():
        if nur and not any(name.startswith(p) for p in nur):
            continue
        flaeche_groesse = zeichnung[0] if zeichnung else groesse
        # mit Grundbild (z. B. umgezeichnete Stadt): Flächen auf eigener Ebene weichzeichnen, das Grundbild bleibt scharf
        ebene = Image.new("RGBA", flaeche_groesse, (0, 0, 0, 0 if len(zeichnung) > 1 else 255))
        z = ImageDraw.Draw(ebene)
        for farbe, punkte in flaechen:
            z.polygon(punkte, fill=(*farbe, 255))
        ebene = ebene.filter(ImageFilter.GaussianBlur(2))
        grund = zeichnung[1].convert("RGBA") if len(zeichnung) > 1 else Image.new("RGBA", flaeche_groesse, (0, 0, 0, 255))
        bild = Image.alpha_composite(grund, ebene).convert("RGB")
        if bild.size != groesse:
            bild = bild.resize(groesse, Image.LANCZOS)
        ziel = PAPIER / f"skizze-{name}.png"
        bild.save(ziel)
        print(ziel, bild.size)
        if name.startswith(AUFGEHELLT):
            hell = Image.blend(bild, Image.new("RGB", bild.size, PAPIERWEISS), 0.5)
            hell.save(PAPIER / f"skizze-{name}-licht.png")


if __name__ == "__main__":
    main()
