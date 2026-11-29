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


# ---------------------------------------------------------------- Händlerhof in Drachenmaß (2026-11-08, abgelöst)
# Abgelöst durch HAENDLERHOF_KOPPEL (2026-11-13): Koppel, Gatter, Tränke und Heu waren hier in Menschenmaß. Bleibt
# für die Skizze skizze-haendlerhof-drachenmass der alten Rohbilder; die App nutzt diese Werte nicht mehr.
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
    # Anker (gleich in daten/haendlerhof.ts): zwei vorn, einer hinten vor Tränke und Gatter, der vierte hinten vor der
    # Scheune (hinter Rieke) – so steht auch bei vier großen Drachen keiner verdeckt hinter einem anderen (2026-11-14)
    "plaetze": [(1340, 842, 1.0), (1760, 700, 0.9), (2150, 846, 1.0), (560, 700, 0.9)],
    "haendlerin": (800, 868, 244),
    # gemessen am gewählten Bild haendlerhof-koppel-innen-s9 (2607 × 900, Bühnenpixel)
    "gemessen": {"scheune": (58, 0, 1005, 640), "tor": (265, 58, 800, 635), "gatter": (2018, 78, 2492, 640),
                 "zaun_pfosten": (340, 640), "zaun_riegel_oben": 360, "heu": (1010, 358, 1265, 655),
                 "traenke": (1320, 535, 1680, 655), "fluegel": (1728, 348, 1975, 640)},
}

# Händlerhof v2 (Sichtprüfung 2026-11-28): realistischer Maßstab zur Drachenhändlerin Rieke (244 px vorn, ≈ 200 px an
# der Scheune). Scheune mit sichtbarem Schiefer-Satteldach, menschlichen Maßstabsankern (Sprossenfenster, Laterne,
# Seitentür), Drachentor ≈ 3,5 m hoch, Koppelzaun ≈ 1,5 m (statt 2,5 m), Heu ≈ 1,15 m, Tränke ≈ 0,75 m, offenes
# Koppelgatter ohne 5-m-Balken.
HAENDLERHOF_KOPPEL_V2 = {
    "breite": 2600,
    "horizont": -560, "bezug": 840,
    "boden": 640,
    "scheune": (40, 195, 980, 640),      # rote Holzscheune mit sichtbarem Schiefer-Satteldach bis y ≈ 20
    "dach_spitze": (510, 18),
    "tor": (220, 245, 680, 640),         # Drachentor: 460 × 395 px (≈ 4,0 × 3,45 m)
    "tor_rahmen": 22,
    "seitentuer": (765, 425, 880, 640),  # schmale Holztür für Menschen (≈ 1,0 × 1,9 m) als Maßstabsanker
    "fenster": (775, 275, 875, 365),     # kleines Sprossenfenster im Obergeschoss
    "zaun": (980, 470, 2600, 640),       # realistischer Koppelzaun: 170 px ≈ 1,5 m hoch
    "riegel": (482, 540, 594),
    "pfosten": (990, 1220, 1450, 1680, 2440, 2585),
    "gatter": (1960, 445, 2430, 640),    # offener Koppeldurchgang (470 px breit, ohne riesigen Querbalken)
    "gatter_pfosten": 34,
    "fluegel": (1715, 470, 1945, 640),   # offener Holzgatter-Flügel an den Zaun geklappt
    "heu": (1015, 515, 1190, 650),       # realistischer Stroh-/Heuhaufen (135 px ≈ 1,15 m)
    "traenke": (1270, 560, 1515, 648),   # hüfthohe steinerne Tränke (88 × 245 px ≈ 0,75 × 2,1 m)
    "plaetze": [(1340, 842, 1.0), (1760, 700, 0.9), (2150, 846, 1.0), (560, 700, 0.9)],
    "haendlerin": (800, 868, 244),
}


def hof_px_je_meter(y: float, hh: dict = HAENDLERHOF_KOPPEL) -> float:
    """Bühnenpixel je Meter in der Tiefe der Fußlinie y (Händlerhof mit Koppel)."""
    return MENSCH / 1.75 * (y - hh["horizont"]) / (hh["bezug"] - hh["horizont"])


# ---------------------------------------------------------------- Händlerhof (Nahraum beim Drachenhändler, abgelöst)
# Erste Fassung (2026-11-07), nur noch für die Skizze skizze-haendlerhof der alten Rohbilder.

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


# ---------------------------------------------------------------- Bruthaus als Panorama mit Kinderstube (2026-11-13)
# Neuaufbau (Arbeitspaket 4, Spieltest-Befund 14): links der Brutbereich wie bisher (Eierkiste, Wandbord, Feuerbecken,
# Thermometer, Nester, Pult), rechts die eingerichtete Kinderstube; man scrollt hinüber wie im Stall. Drachenmaß:
# 1 E ≈ 1 cm, Weltmaßstab 1,5, ein Mensch ist vorn (y 870) 260 px hoch. Hohe Kamera (Nester von oben): Horizont
# y −100, Bühnenpixel je Meter in der Tiefe der Fußlinie y:
#     px_je_meter(y) = MENSCH_BRUT / 1,75 · (y − HORIZONT) / (BEZUG − HORIZONT)
# An der Rückwand (y 540) ≈ 98 px/m, vorn ≈ 149 px/m. Größtes Tier, das hinaus muss: erwachsener Glutdrache der
# Raumklasse `brut` (900 × 555 px vorn, an der Rückwand ≈ 366 px hoch); das Tor der Kinderstube ist ≈ 4,6 m hoch.
MENSCH_BRUT = 260
BRUTHAUS_PANORAMA = {
    "breite": 2900,
    "horizont": -100, "bezug": 870,
    "rueckwand": 540,                    # Fuß der Rückwand
    "decke": 40,                         # Unterkante der Balkenlage bzw. des Gewölbes
    # Brutbereich (x 0–1600)
    "bord": (190, 412, 410, 428),        # Wandbord der Schierlampe, ≈ 1,2 m über dem Boden
    "eierkiste": (110, 760, 440, 870),   # Kiste für ungebrütete Eier, ≈ 0,7 m, oben offen mit Stroh
    "feuerbecken": (655, 525, 945, 625), # gemauertes Feuerbecken, ≈ 0,9 m hoch, 2,6 m breit, nur Glut
    "thermometer": (990, 330, 1050, 500),  # freie Wandstelle für das Thermometer (setzt die App)
    "pult": (1300, 690, 1500, 862),      # Stehpult des Paarungsbuchs, ≈ 1,2 m
    "grenze": 1640,                      # niedriger Zaun zwischen Brutbereich und Kinderstube
    # Kinderstube (x 1650–2900)
    "tor": (1760, 90, 2150, 540),        # Drachentor in der Rückwand, geschlossen: 390 × 450 px ≈ 4,0 × 4,6 m
    "kletterbalken": (2230, 430, 2620, 610),
    "strohlager": (2560, 600, 2890, 680),   # Strohlager ≈ 0,6 m
    "lampe": (2420, 120, 2480, 230),     # warme Laterne am Balken
    "spielzeug": (1880, 690, 1960, 760), # Ball
    # Anker der Jungtiere und des Schilds (gleich in daten/bruthaus.ts)
    "kinderstube_plaetze": [(2120, 790, 0.92), (2460, 870, 1.0)],
    "kinderstube_schild": (2430, 330),
}


def brut_px_je_meter(y: float, bh: dict = BRUTHAUS_PANORAMA) -> float:
    """Bühnenpixel je Meter in der Tiefe der Fußlinie y (Bruthaus-Panorama)."""
    return MENSCH_BRUT / 1.75 * (y - bh["horizont"]) / (bh["bezug"] - bh["horizont"])


# ---------------------------------------------------------------- Stadt, Abschnitt Drachenhändler (2026-11-13)
# Teilneubau (Maßstabs-Durchsicht): Scheune und Gehege des Drachenhändlers (x 0–760) in Drachenmaß, der Rest der Stadt
# umgezeichnet (umzeichnen.py, Fassung c). Menschenmaß der Stadt: Menschen 165–180 px bei y 650–712, Horizont y −175:
#     px_je_meter(y) = (y − HORIZONT) / 8,75      (an der Scheune y 612 ≈ 90 px/m, am vorderen Zaun y 848 ≈ 117 px/m)
# Drachen, die durch Scheune und Gehege in den Händlerhof gehen: aufrechter Wyvern ≈ 3,85 m.
STADT_HAENDLER = {
    "horizont": -175,
    "basis": "c-s3",                     # Stem der umgezeichneten Stadt (roh/papier/umzeichnen/stadt/stadt/)
    "ausschnitt": 993,                   # Arbeitsausschnitt x 0–993 (→ 1024 × 928)
    "naht": 745,                         # dort wird der neue Abschnitt in die umgezeichnete Stadt geblendet
    "boden": 612,                        # Fuß der Scheune
    "scheune": (30, 140, 700, 612),      # Giebelwand, Traufe bei y 140, Giebel über den Bildrand
    "tor": (175, 195, 545, 612),         # offenes Tor, Inneres im Halbschatten: 370 × 417 px ≈ 4,1 × 4,6 m
    "zaun_vorn": (0, 480, 848),          # Gehegezaun vorn von x 0 bis 480 bei y 848, ≈ 2 m
    "zaun_seite": ((480, 848), (705, 640)),
}


def stadt_px_je_meter(y: float, st: dict = STADT_HAENDLER) -> float:
    return (y - st["horizont"]) / 8.75


# gemessen an den gewählten Bildern (Bühnenpixel, 2902 × 900) – dieselben Werte stehen in daten/bruthaus.ts
BRUTHAUS_GEMESSEN = {
    1: {"bild": "bruthaus/bruthaus-panorama-1", "bord": (330, 416), "kiste": (122, 690, 538, 870),
        "becken": (665, 505, 950, 632), "pult": (1305, 650, 1515, 870), "thermometer": 1080,
        "nester": [(760, 800), (1110, 800)], "kinderstube": [(2120, 790, 0.92)]},
    2: {"bild": "bruthaus/bruthaus-panorama-2", "bord": (315, 415), "kiste": (122, 705, 505, 870),
        "becken": (668, 505, 955, 628), "pult": (1305, 655, 1505, 870), "thermometer": 1160,
        "nester": [(720, 790), (1060, 790), (890, 878), (1230, 878)], "kinderstube": [(2120, 790, 0.92)]},
    3: {"bild": "bruthaus/bruthaus-panorama-3", "bord": (324, 416), "kiste": (120, 678, 512, 842),
        "becken": (680, 508, 965, 632), "pult": (1305, 665, 1500, 860), "thermometer": 1148,
        "nester": [(640, 790), (930, 790), (1220, 790), (785, 880), (1075, 880), (1365, 880)],
        "kinderstube": [(2120, 790, 0.92), (2460, 870, 1.0)]},
}


# Trainingsplatz (ADR 0022): Panorama im Freien in Menschenmaß (App: daten/trainingsplatz.ts, Weltmaßstab 0,36, ein
# Mensch ≈ 200 px an der Fußlinie der Coaches y 850). Vier leere Stellplätze, Mitte der Vorderkante bei `mitten` und
# `fuss`, je `stellplatz_breite` breit; die Anlagen setzt die App als Bildteile ein (insitu.py, Aufträge `tp-…`).
# Gezeichnet wird in `zeichen_breite` (Breite nach dem Aufbereiten der Erzeugungsgröße 2896 × 928), geliefert werden
# die linken `breite` Pixel (katalog.ZIELE: Panorama mit Zielbreite). Gleiche Werte: daten/trainingsplatz.ts.
TRAININGSPLATZ = {
    "breite": 2800, "zeichen_breite": 2809,
    "mitten": (470, 1110, 1750, 2390), "fuss": 760, "stellplatz_breite": 560, "stellplatz_hoehe": 400,
    "zaun": (330, 440),            # Oberkante der Pfosten, Fuß des Zauns (hinterer Rand der Wiese)
    "riegel": (350, 395),          # Oberkanten der beiden Riegel
    "pfosten_abstand": 230,
    "baeume": 230,                 # Baumkronen hinter dem Zaun reichen bis etwa hierher hinauf
    "weg": 862,                    # Oberkante des Wegs vorn (Fläche `ausgang` y 870–900)
}


# Trophäenzimmer (ADR 0023, ADR 0026): feierlicher Raum in Menschenmaß (App: daten/trophaeenzimmer.ts, Weltmaßstab 1,0)
# aus Abschnitten gleicher Höhe, die nahtlos aneinander anschließen; je Abschnitt und Kontor-Stufe ein eigenes Bild
# `trophaeenzimmer/<abschnitt>-<stufe>` in der Breite des Abschnitts × 900. An jeder Abschnittsgrenze laufen Decke,
# Täfelung und Fußleiste auf derselben Höhe durch (`anschluss`), und `rand` Pixel je Seite bleiben neutrale Wand.
# Keine Plätze im Bild: keine leeren Rahmen, Haken, hellen Stellen oder Felder (die App zeigt freie Plätze beim Zeigen).
# Möbel stehen leer im gemalten Abschnitt; Rahmen, Trophäen, Fundstücke und Wandstücke setzt die App als Ebenen darüber.
# x je Abschnitt relativ zu seinem linken Rand. Gleiche Werte: daten/trophaeenzimmer.ts (test/trophaeenzimmer.test.ts).
TROPHAEENZIMMER = {
    "hoehe": 900,
    "anschluss": {"decke": 46, "taefelung": 520, "fussleiste": 790, "rand": 60},
    "zelle": {"pokalschrank": (100, 130), "vitrine": (80, 80)},
    "oberfach": {"pokalschrank": 2, "vitrine": 1},    # Höhe des obersten Fachs in Zellhöhen
    "podest": (170, 240),                              # Breite, Höhe (Boden bis Oberkante)
    "wandplatz": (150, 140),                           # Breite, Höhe eines Wandplatzes
    "rahmen": {"b": 120, "h": 148, "abstand": 140, "reihe_h": 175},
    # Spalten × Zeilen je Stufe wie TROPHAEENZIMMER_STUFEN im Kern; Zahl der Rahmen und Ehrenplätze je Stufe
    "stufen": {1: {"pokalschrank": (4, 2), "vitrine": (4, 2), "rahmen": 4, "ehrenplaetze": 1, "wandplaetze": 2},
               2: {"pokalschrank": (4, 3), "vitrine": (5, 3), "rahmen": 6, "ehrenplaetze": 2, "wandplaetze": 3},
               3: {"pokalschrank": (5, 4), "vitrine": (6, 4), "rahmen": 8, "ehrenplaetze": 4, "wandplaetze": 5}},
    "abschnitte": [
        ("eingang", 1000, {"tuer": (60, 230, 240, 800), "pokalschrank": (620, 740),
                           "wandstuecke": {"gruendungsurkunde": (330, 420, 140)}}),
        ("ehrenhalle", 1000, {"podeste": ([[502], [406, 598], [400, 600, 170, 830]], 820),
                              "wandstuecke": {"meisterurkunde": (500, 330, 170)},
                              "wandplaetze": [(3, 3, 285, 395), (4, 3, 715, 395)]}),
        ("vitrine", 800, {"vitrine": (400, 700),
                          "wandplaetze": [(0, 1, 190, 300), (1, 1, 610, 300)]}),
        ("erinnerungen", 1000, {"erinnerungswand": (340, 440), "schubladenschrank": (80, 600, 580, 800),
                                "truhe": (660, 690, 880, 810),
                                "wandplaetze": [(2, 2, 795, 440)]}),
        ("nische", 1000, {"sockel": ([152, 268, 384, 500, 616, 732, 848], 810)}),
        ("halle", 1000, {"sockel": ([152, 268, 384, 500, 616, 732, 848], 810), "schrein": (230, 125, 770, 500)}),
    ],
    # Abschnitte, die einander am selben Platz ersetzen (gleiches globales x für nahtlosen Anschluss an `erinnerungen`)
    "ersetzt": {"halle": "nische"},
}


def tz_abschnitte() -> list[str]:
    """Namen der Abschnitte des Grundzimmers, von links (die eine Liste für Skizzen, Platzhalter und Prüfung)."""
    return [a[0] for a in TROPHAEENZIMMER["abschnitte"]]


def tz_bilder() -> list[tuple[str, int]]:
    """Alle Bilder des Trophäenzimmers als (Abschnitt, Stufe): je Abschnitt und Kontor-Stufe eines."""
    return [(a, s) for a in tz_abschnitte() for s in TROPHAEENZIMMER["stufen"]]


def tz_abschnitt(name: str) -> tuple[int, int, dict]:
    """Linker Rand, Breite und Möbel eines Abschnitts des Grundzimmers."""
    ersetzt = TROPHAEENZIMMER.get("ersetzt", {})
    if name in ersetzt:
        x_basis, _, _ = tz_abschnitt(ersetzt[name])
        for n, breite, moebel in TROPHAEENZIMMER["abschnitte"]:
            if n == name:
                return x_basis, breite, moebel
    x = 0
    for n, breite, moebel in TROPHAEENZIMMER["abschnitte"]:
        if n == name:
            return x, breite, moebel
        if n not in ersetzt:
            x += breite
    raise KeyError(name)


def tz_zeilen(moebel: str, zeilen: int) -> list[int]:
    """Höhe jeder Zeile des Rasters von oben (das oberste Fach des Pokalschranks ist höher)."""
    zh = TROPHAEENZIMMER["zelle"][moebel][1]
    return [zh * (TROPHAEENZIMMER["oberfach"][moebel] if z == 0 else 1) for z in range(zeilen)]


def tz_raster(moebel: str, stufe: int, abschnitt: str) -> tuple[float, float, float, float]:
    """Raster eines Möbels (x0, y0, x1, y1) relativ zum Abschnitt; Mitte und Unterkante bleiben über die Stufen stehen."""
    mitte, unten = tz_abschnitt(abschnitt)[2][moebel]
    zb = TROPHAEENZIMMER["zelle"][moebel][0]
    spalten, zeilen = TROPHAEENZIMMER["stufen"][stufe][moebel]
    return mitte - spalten * zb / 2, unten - sum(tz_zeilen(moebel, zeilen)), mitte + spalten * zb / 2, unten


def tz_rahmen(stufe: int, mitte: float, unten: float) -> list[tuple[float, float]]:
    """Unterkanten-Mitten der Rahmenplätze: zwei Reihen, oben die größere Hälfte (wie rahmenLagen in der App)."""
    r, zahl = TROPHAEENZIMMER["rahmen"], TROPHAEENZIMMER["stufen"][stufe]["rahmen"]
    oben = (zahl + 1) // 2

    def reihe(n: int, y: float) -> list[tuple[float, float]]:
        return [(mitte + (i - (n - 1) / 2) * r["abstand"], y) for i in range(n)]

    return reihe(oben, unten - r["reihe_h"]) + reihe(zahl - oben, unten)


# Labor-Werkecke (Teil 3 der Abenteuer): rechte Fortsetzung des Laborbilds, 700 × 900, schließt bei Bild-x 1944
# (Welt-x 1600) an `labor/labor-<stufe>` an. Bodenlinie der Rückwand je Stufe wie im Laborbild; Fuß der Werkbank in der
# Werkecke (x relativ zu Welt-x 1600) wie der Anker `werkbank` in packages/app/src/raeume/daten/labor.ts.
LABOR_WERKECKE = {
    "breite": 700, "anschluss_bild_x": 1944,
    "rueckwand": {1: 560, 2: 570, 3: 690},
    "werkbank": {1: (350, 800, 440), 2: (350, 805, 440), 3: (350, 850, 360)},   # Fuß x, y, Breite
}


# Arbeitswand im Kontor (ADR 0030): an der Stelle des früheren Schranks (gemalt x 1306 … 1572, y 96 … 722) oben die
# Pinnwand (Korkfläche im Holzrahmen, ohne eingemalte Zettel – die setzt die App an `zettel`), darunter der Aktenschrank
# (Fuß auf dem Boden vor der Fußleiste); gemalt mit umbau.py. Bühnen-x im Kern (Bild-x = Kern-x + 344), je Stufe um
# `versatz` verschoben wie der frühere Schrank. `zettel`: Fußpunkte (unten Mitte) der Zettelplätze, dringendster zuerst; `zettelformen`: Größe je Form (b, h)
# in Bühnenpixeln. Gleiche Werte: ARBEITSWAND und ZETTEL in packages/app/src/raeume/daten/kontor.ts
# (test/raeume.test.ts gleicht ab).
KONTOR_ARBEITSWAND = {
    "pinnwand": (1318, 112, 1554, 410),
    "aktenschrank": (1336, 432, 1536, 722),
    "zettel": [(1376, 190), (1440, 196), (1502, 186), (1366, 288), (1432, 294), (1498, 284), (1440, 386)],
    "versatz": {1: 0, 2: -3, 3: 2},
    "zettelformen": {"zettel": (40, 52), "ausschnitt": (56, 38), "brief": (46, 60)},
}


# Wandkarte im Kontor (Fenster `karte`): Lage der Ausflugsziele, des Gestüts und der Stadt als Anteil des Bildes (u, v;
# Norden oben). Dieselben Werte in packages/app/src/lib/karte.ts (`ZIEL_LAGE`, `GESTUET_LAGE`, `STADT_LAGE`), der Test
# test/karte-bild.test.ts gleicht ab. Erzeugt in 1216 × 912 (Vielfache von 16), geliefert in 1200 × 900.
KARTE = {
    "breite": 1200, "hoehe": 900, "erzeugung": (1216, 912),
    "lagen": {"wald": (0.33, 0.42), "kueste": (0.17, 0.7), "bergsee": (0.63, 0.27), "ruinen": (0.74, 0.56),
              "wolkenkamm": (0.86, 0.16), "nebelinseln": (0.08, 0.2), "gestuet": (0.48, 0.6), "stadt": (0.58, 0.78)},
}
