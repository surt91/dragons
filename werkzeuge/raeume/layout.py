"""Gemeinsame Geometrie der breiten Ställe und des Händlerhofs (Bühnenpixel, Höhe 900).

Die Drachen sind die Hauptdarsteller (design/oberflaeche/raumansichten.md, „Darstellung der Drachen im Raum“): Ein
erwachsener Funkendrache ist in Nahräumen ≈ 500 px lang, die größte Art (Himmelsdrache) gedämpft ≈ 650 px, große
Einzeltiere bis ≈ 730 px. Deshalb ist jede Box so breit, dass der größte Drache hineinpasst (Öffnung 700 px, Pfeiler
90 px); mehr Boxen ergeben ein längeres Panorama.

Die geplante Geometrie (StallLayout) dient der Blockout-Skizze (skizzen.py), aus der das Bild gemalt wird. Gemalt
weichen Pfosten und Türen ab: STALL_GEMESSEN hält die am gewählten Bild gemessenen Öffnungen, Masken und Anker für die
Raumbeschreibung der Pipeline (raeume.py, probeszenen.py); dieselben Werte stehen in
packages/app/src/raeume/daten/stall.ts.
"""

from __future__ import annotations

from dataclasses import dataclass

HOEHE = 900


@dataclass(frozen=True)
class StallLayout:
    boxen: int
    rand_links: int = 240      # Stirnwand links (Stallbursche, Schiefertafel)
    rand_rechts: int = 240     # Stirnwand rechts (Heu, Coach)
    pfeiler: int = 90
    oeffnung: int = 700
    balken: tuple[int, int] = (100, 150)   # Balken bzw. Mauerband über den Boxen (Namensschilder)
    oeffnung_oben: int = 150
    rueckwand_unten: int = 575              # hintere Bodenlinie in der Box
    box_vorn: int = 715                     # Vorderkante des Boxbodens = Beginn der Stallgasse
    tuer_oben: int = 470                    # halbhohe Boxentüren, aufgeklappt an den Pfeilern
    tuer_ueberstand: int = 22               # so weit ragt die Tür in die Öffnung

    @property
    def raster(self) -> int:
        return self.pfeiler + self.oeffnung

    @property
    def breite(self) -> int:
        return self.rand_links + self.boxen * self.raster + self.pfeiler + self.rand_rechts

    def pfeiler_x(self, i: int) -> tuple[int, int]:
        """Pfeiler i (0 … boxen): linke und rechte Kante."""
        x0 = self.rand_links + i * self.raster
        return x0, x0 + self.pfeiler

    def box_x(self, i: int) -> tuple[int, int]:
        """Öffnung der Box i (0-basiert): linke und rechte Kante."""
        return self.pfeiler_x(i)[1], self.pfeiler_x(i + 1)[0]

    def box_mitte(self, i: int) -> float:
        x0, x1 = self.box_x(i)
        return (x0 + x1) / 2


STALL = {1: StallLayout(3), 2: StallLayout(5), 3: StallLayout(8)}


# ---------------------------------------------------------------- Darstellungsmaßstab der Drachen (wie die App)
# Spiegel von packages/app/src/raeume/drachenmassstab.ts (dort maßgeblich und getestet): Länge eines erwachsenen
# Funkendrachen je Raumklasse, Dämpfung größerer Arten mit dem Exponenten DAEMPFUNG, Obergrenze des Referenztiers.
DRACHEN_ZIEL = {"nah": (500, 800), "box": (720, 1000), "brut": (640, 900)}
DAEMPFUNG = 0.6
REFERENZ_LAENGE = {"funkendrache": 392, "wyvern": 514, "lindwurm": 482, "glutdrache": 546, "himmelsdrache": 613}


def drachen_massstab(raum: str, art: str) -> float:
    """Bühnenpixel je Welteinheit für das Referenztier einer Art (reine Art)."""
    ziel, hoechstens = DRACHEN_ZIEL[raum]
    l_funke, l_art = REFERENZ_LAENGE["funkendrache"], REFERENZ_LAENGE[art]
    return min(ziel / l_funke * (l_art / l_funke) ** (DAEMPFUNG - 1), hoechstens / l_art)


# ---------------------------------------------------------------- gemessen an den gemalten Ställen
# Nutzbare Öffnung je Box (zwischen Pfosten bzw. aufgeklappten Halbtüren), Fußlinie, Trogkante, Schildhöhe und
# Prioritätsmasken (Pfosten samt Türen) – dieselben Werte stehen in packages/app/src/raeume/daten/stall.ts.
def _pfosten(mitte: float, halb: float, oben: float, tuer: float, tuer_halb: float, unten: float) -> list:
    return [[mitte - halb, oben], [mitte + halb, oben], [mitte + halb, tuer], [mitte + tuer_halb, tuer],
            [mitte + tuer_halb, unten], [mitte - tuer_halb, unten], [mitte - tuer_halb, tuer], [mitte - halb, tuer]]


_PFOSTEN_2 = [290, 1072, 1858, 2649, 3440, 4221]
_OEFFNUNGEN_3 = [(362, 1028), (1159, 1808), (1916, 2576), (2707, 3369), (3526, 4192), (4323, 4972), (5080, 5740),
                 (5871, 6533)]
STALL_GEMESSEN = {
    1: {"bild": "stall/stall-breit-1", "breite": 2933, "boden": 690, "vorn": 748, "schild": 92,
        "boxen": [(352, 1012), (1150, 1751), (1928, 2600)],
        "masken": [[[252, 120], [318, 120], [318, 478], [355, 478], [355, 738], [252, 738]],
                   [[1048, 120], [1110, 120], [1110, 465], [1150, 465], [1150, 740], [1012, 740], [1012, 470],
                    [1048, 470]],
                   [[1820, 120], [1895, 120], [1895, 465], [1928, 465], [1928, 738], [1751, 738], [1751, 465],
                    [1820, 465]],
                   [[2618, 120], [2698, 120], [2698, 740], [2600, 740], [2600, 478], [2618, 478]]],
        "not": [1080, 1858, 560], "tafel": (128, 452, 236), "personen": (118, 2840)},
    2: {"bild": "stall/stall-breit-2", "breite": 4516, "boden": 682, "vorn": 738, "schild": 128,
        "boxen": [(p + 62, q - 62) for p, q in zip(_PFOSTEN_2, _PFOSTEN_2[1:])],
        "masken": [_pfosten(p, 42, 0, 386, 80, 738) for p in _PFOSTEN_2],
        "not": [1072, 2649, 1858], "tafel": (152, 448, 236), "personen": (110, 4410)},
    3: {"bild": "stall/stall-breit-3", "breite": 6888, "boden": 685, "vorn": 736, "schild": 100,
        "boxen": [(a + 8, b - 8) for a, b in _OEFFNUNGEN_3],
        "masken": [[[a - 4, 250], [b + 4, 250], [b + 4, 735], [a - 4, 735]]
                   for a, b in [(230, 362), *[(_OEFFNUNGEN_3[i][1], _OEFFNUNGEN_3[i + 1][0]) for i in range(7)],
                                (6533, 6660)]],
        "not": [1093, 2641, 4257], "tafel": (122, 452, 236), "personen": (110, 6790)},
}


# ---------------------------------------------------------------- Händlerhof (Nahraum beim Drachenhändler)

HAENDLERHOF = {
    "breite": 2480,
    # Stall der Händlerin links, Gehege mit Zaun hinten, Boden ab y ≈ 600
    "scheune": (40, 70, 760, 610),
    "tor": (250, 300, 590, 610),
    "zaun": (700, 400, 2480, 640),
    "boden": 600,
    # Plätze der angebotenen Drachen: 1 und 3 vorn, 2 und 4 hinten (Tiefe 0,9) – wie daten/haendlerhof.ts
    "plaetze": [(1010, 815, 1.0), (1420, 668, 0.9), (1860, 830, 1.0), (2190, 672, 0.9)],
    "haendlerin": (520, 870, 410),
}
