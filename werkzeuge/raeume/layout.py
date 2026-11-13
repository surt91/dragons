"""Gemeinsame Geometrie der Ställe und des Händlerhofs (Bühnenpixel, Höhe 900).

Die Drachen sind die Hauptdarsteller (design/oberflaeche/raumansichten.md, „Darstellung der Drachen im Raum“).

- **Stall von vorn** (Entscheidung 2026-11-08, aktuell): `FrontStall`/`STALL_FRONT` plant Boxfronten mit hoher
  Türöffnung und Halbtür für die Blockout-Skizze (skizzen.py); der Drache schaut in der Boxtür-Pose über die Tür.
  Gemalt weichen Pfosten und Türen ab: `STALL_FRONT_GEMESSEN` hält die am gewählten Bild gemessenen Türen
  (anker.py tueren) für die Raumbeschreibung der Pipeline (raeume.py, probeszenen.py); dieselben Werte stehen in
  packages/app/src/raeume/daten/stall.ts.
- **Weltbild „Drachen größer als Menschen“:** Menschen in Drachenräumen ≈ 245 px (`MENSCH`), Architektur in
  Drachenmaß (Türöffnung ≈ 4,3 m, Scheunentor im Händlerhof ≈ 4 m).
- Frühere Fassung (2026-11-07, abgelöst): breite Seiten-Ställe `StallLayout`/`STALL` mit Boxöffnungen von 700 px;
  bleibt für die Skizzen der alten Rohbilder.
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


# ---------------------------------------------------------------- Stall von vorn (Entscheidung 2026-11-08)
# Boxen frontal nebeneinander, jede mit einer hohen Türöffnung und einer Halbtür. Der Drache schaut mit Hals und Kopf
# über die Halbtür (Boxtür-Pose der Darstellung); den ganzen Drachen zeigt die Boxansicht. Weltbild „Drachen größer
# als Menschen“: Menschen im Gang ≈ 245 px (1,8 m → ≈ 128 px/m), Türöffnung ≈ 4,3 m, Halbtür ≈ 1,45 m, etwa vier
# Boxen je Bildschirmbreite.

@dataclass(frozen=True)
class FrontStall:
    boxen: int
    rand_links: int          # Stirnwand links (Schiefertafel, Stallbursche)
    rand_rechts: int         # Stirnwand rechts (Heu, Coach)
    pfosten: int             # Wandstück bzw. Pfeiler zwischen zwei Türen
    tuer: int                # lichte Breite der Türöffnung
    decke: int = 50          # Unterkante der Decke bzw. Balkenlage
    sturz: tuple[int, int] = (95, 150)   # Sturz über den Türen (Namensschild); Unterkante = Oberkante der Öffnung
    tuer_oben: int = 515     # Oberkante der Halbtür: die Türkante, über die der Drache schaut
    schwelle: int = 700      # Fuß der Boxfront = Beginn des Gangs

    @property
    def raster(self) -> int:
        return self.pfosten + self.tuer

    @property
    def breite(self) -> int:
        return self.rand_links + self.boxen * self.tuer + (self.boxen + 1) * self.pfosten + self.rand_rechts

    def pfosten_x(self, i: int) -> tuple[int, int]:
        """Pfosten i (0 … boxen): linke und rechte Kante."""
        x0 = self.rand_links + i * self.raster
        return x0, x0 + self.pfosten

    def tuer_x(self, i: int) -> tuple[int, int]:
        """Türöffnung der Box i (0-basiert): linke und rechte Kante."""
        return self.pfosten_x(i)[1], self.pfosten_x(i + 1)[0]


STALL_FRONT = {
    1: FrontStall(3, rand_links=230, rand_rechts=140, pfosten=90, tuer=290),     # 1600 px, kein Panorama
    2: FrontStall(5, rand_links=240, rand_rechts=160, pfosten=100, tuer=300),    # 2500 px
    3: FrontStall(8, rand_links=240, rand_rechts=170, pfosten=110, tuer=300),    # 3800 px, kurzes Panorama
}


# ---------------------------------------------------------------- Darstellungsmaßstab der Drachen (wie die App)
# Spiegel von packages/app/src/raeume/drachenmassstab.ts (dort maßgeblich und getestet): Länge eines erwachsenen
# Funkendrachen je Raumklasse, Dämpfung größerer Arten mit dem Exponenten DAEMPFUNG, Obergrenze des Referenztiers.
# Weltbild „Drachen größer als Menschen“ (2026-11-08): Funkendrache im Nahraum 560 px, schwache Dämpfung, Obergrenzen
# für Länge und Höhe des Referenztiers (der aufrechte Wyvern passt unter die Decke der Boxansicht).
DRACHEN_ZIEL = {"nah": (560, 900, 600), "box": (800, 1300, 660), "brut": (640, 900, 600)}
DAEMPFUNG = 0.85
MENSCH = 244   # Menschen in Drachenräumen (Bühnenpixel)
REFERENZ_LAENGE = {"funkendrache": 343, "wyvern": 418, "lindwurm": 440, "glutdrache": 516, "himmelsdrache": 521}
REFERENZ_HOEHE = {"funkendrache": 212, "wyvern": 329, "lindwurm": 155, "glutdrache": 318, "himmelsdrache": 213}


def drachen_massstab(raum: str, art: str) -> float:
    """Bühnenpixel je Welteinheit für das Referenztier einer Art (reine Art)."""
    ziel, hoechstens, hoehe = DRACHEN_ZIEL[raum]
    l_funke, l_art = REFERENZ_LAENGE["funkendrache"], REFERENZ_LAENGE[art]
    return min(ziel / l_funke * (l_art / l_funke) ** (DAEMPFUNG - 1), hoechstens / l_art, hoehe / REFERENZ_HOEHE[art])


# ---------------------------------------------------------------- gemessen am gemalten Stall von vorn
# Türöffnungen (anker.py tueren), Sturz, Türkante und Fuß der Boxfront, Notunterbringung, Tafel, Warnschild, Personal
# (am Wandfuß der Boxfront, `wandfuss`; Maßstabs-Durchsicht 2026-11-13) – dieselben Werte stehen in
# packages/app/src/raeume/daten/stall.ts (dort maßgeblich, getestet). Die übrigen Anker leiten beide gleich ab
# (stall_front_anker).
STALL_FRONT_GEMESSEN = {
    1: {"bild": "stall/stall-front-1", "breite": 1598, "sturz": 145, "kante": 515, "schwelle": 735,
        "tueren": [(327, 610), (699, 982), (1082, 1352)],
        "not": [760, 1200, 430], "tafel": (118, 440), "warnschild": (118, 628),
        "personen": (290, 1415), "wandfuss": 742},
    2: {"bild": "stall/stall-front-2", "breite": 2498, "sturz": 150, "kante": 508, "schwelle": 715,
        "tueren": [(350, 651), (747, 1047), (1146, 1446), (1540, 1843), (1937, 2237)],
        "not": [1290, 1900, 690], "tafel": (135, 425), "warnschild": (135, 612),
        "personen": (315, 2420), "wandfuss": 726},
    3: {"bild": "stall/stall-front-3", "breite": 3802, "sturz": 140, "kante": 519, "schwelle": 712,
        "tueren": [(395, 667), (800, 1069), (1203, 1471), (1603, 1881), (2009, 2285), (2413, 2685), (2815, 3086),
                   (3220, 3492)],
        "not": [1440, 2240, 3040], "tafel": (130, 440), "warnschild": (130, 625),
        "personen": (340, 3715), "wandfuss": 724},
}
# Gemalte Größen (Bühnenpixel) wie STALL_MASSE in daten/stall.ts
STALL_FRONT_MASSE = {"schild": 170, "trog": 130, "rosette": 70, "rosetten_abstand": 38, "tafel": 170,
                     "warnschild": 150}


def stall_front_anker(g: dict) -> dict:
    """Anker je Box wie in der App (daten/stall.ts): Türkante, Trog an der Tür, Fressplatz, Namensschild, Rosetten."""
    m = STALL_FRONT_MASSE
    a: dict = {}
    for i, (x0, x1) in enumerate(g["tueren"], start=1):
        mitte = round((x0 + x1) / 2)
        trog_x = x1 - round(m["trog"] / 2) - 10
        a[f"tuer-{i}"] = {"x": mitte, "y": g["kante"], "b": x1 - x0, "tuer": [x0, x1]}
        a[f"trog-{i}"] = {"x": trog_x, "y": g["kante"] + 58, "b": m["trog"]}
        a[f"fressen-{i}"] = {"x": trog_x - 35, "y": g["kante"]}
        a[f"schild-{i}"] = {"x": mitte, "y": g["sturz"] + 6, "b": m["schild"]}
        a[f"rosette-{i}"] = {"x": x0 + 30, "y": g["kante"] + 108, "h": m["rosette"]}
    return a


# ---------------------------------------------------------------- Händlerhof in Drachenmaß (2026-11-08)
# Weltbild „Drachen größer als Menschen“: Rieke ≈ 245 px, die Scheune hat ein Drachentor (≈ 4 m), der Zaun ≈ 1,5 m.
HAENDLERHOF_DRACHENMASS = {
    "breite": 2600,
    "boden": 600,                       # Fuß von Scheune und Zaun (hinterer Rand des Sandplatzes)
    "scheune": (60, 0, 960, 600),       # Giebelseite der Drachenscheune, reicht über den oberen Bildrand
    "tor": (300, 205, 720, 600),        # Drachentor (offen, dunkel)
    "schild": (420, 120, 600, 185),     # geschnitztes Drachenschild über dem Tor
    "zaun": (960, 430, 2600, 610),
    # gemessen am gewählten Bild (2607 px) – wie daten/haendlerhof.ts
    "plaetze": [(1290, 818, 1.0), (1720, 682, 0.9), (2120, 836, 1.0), (2250, 690, 0.9)],
    "haendlerin": (800, 868, 244),
}


# ---------------------------------------------------------------- Händlerhof mit Koppel in Drachenmaß (2026-11-13)
# Neuaufbau nach der Maßstabs-Durchsicht (prototypen/stilproben/massstab/README.md): Koppel, Gatter, Tränke und Heu
# waren in Menschenmaß. Kamera und Bildaufbau bleiben (Scheune links, Rieke davor, Koppel rechts), nur die Maße
# stimmen jetzt. Perspektive bewusst flach wie bisher (Theaterbühne): Horizont weit über dem Bild, Maßstab 1 auf der
# Bezugszeile, Tiefe 0,9 an den hinteren Plätzen. Bühnenpixel je Meter in der Tiefe der Fußlinie y:
#     px_je_meter(y) = MENSCH / 1,75 · (y − HORIZONT) / (BEZUG − HORIZONT)
# An der Koppel (Fuß y 640) sind das ≈ 119 px/m, vorn bei Rieke (y 868) ≈ 142 px/m.
# Größter Drache im Nahraum: aufrechter Wyvern 521 px vorn, an der Koppel ≈ 447 px. Gatteröffnung und Scheunentor
# sind höher als der Wyvern selbst vorn.
HAENDLERHOF_KOPPEL = {
    "breite": 2600,
    "horizont": -560, "bezug": 840,     # Perspektive (siehe oben)
    "boden": 640,                       # Fuß von Scheune, Zaun und Gatter (hinterer Rand des Sandplatzes)
    "scheune": (40, 0, 1000, 640),      # Giebelseite der Drachenscheune, reicht über den oberen Bildrand
    "tor": (250, 60, 790, 640),         # Scheunentor offen: 540 × 580 px ≈ 4,5 × 4,85 m
    "tor_rahmen": 30,
    "zaun": (1000, 353, 2600, 640),     # Koppelzaun ≈ 2,4 m, drei Riegel
    "riegel": (359, 449, 544),          # Oberkanten der Riegel (≈ 2,35 / 1,6 / 0,8 m)
    "pfosten": (1000, 1330, 1660, 2550),
    "gatter": (2020, 78, 2500, 640),    # lichte Öffnung 480 × 562 px ≈ 4,0 × 4,7 m
    "gatter_pfosten": 50,
    "gatter_balken": (1950, 40, 2570, 78),   # Torbalken über dem Gatter
    "fluegel": (1730, 353, 1970, 640),  # linker Gatterflügel, offen an den Zaun geklappt
    "heu": (1010, 355, 1260, 655),      # Heuhaufen ≈ 2,5 m hoch, vor dem Zaun
    "traenke": (1320, 535, 1680, 655),  # steinerne Tränke ≈ 3 m lang, 1 m hoch
    # Anker (gleich in daten/haendlerhof.ts): vorn wie bisher, hinten vor Zaun, Tränke und Gatter (Fuß 640–655)
    "plaetze": [(1290, 818, 1.0), (1720, 700, 0.9), (2120, 836, 1.0), (2250, 704, 0.9)],
    "haendlerin": (800, 868, 244),
    # gemessen am gewählten Bild haendlerhof-koppel-innen-s9 (2607 × 900, Bühnenpixel)
    "gemessen": {"scheune": (58, 0, 1005, 640), "tor": (265, 58, 800, 635), "gatter": (2018, 78, 2492, 640),
                 "zaun_pfosten": (340, 640), "zaun_riegel_oben": 360, "heu": (1010, 358, 1265, 655),
                 "traenke": (1320, 535, 1680, 655), "fluegel": (1728, 348, 1975, 640)},
}


def hof_px_je_meter(y: float, hh: dict = HAENDLERHOF_KOPPEL) -> float:
    """Bühnenpixel je Meter in der Tiefe der Fußlinie y (Händlerhof mit Koppel)."""
    return MENSCH / 1.75 * (y - hh["horizont"]) / (hh["bezug"] - hh["horizont"])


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
