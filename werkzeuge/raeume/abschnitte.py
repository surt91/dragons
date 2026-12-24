"""Räume aus Abschnitten: Bilder, die an festen Grenzen nahtlos aneinander anschließen.

Gebraucht für das Trophäenzimmer (ADR 0026: je Abschnitt und Kontor-Stufe ein Bild `trophaeenzimmer/<abschnitt>-
<stufe>`, kachelbar für spätere Anbauten) und für die Werkecke rechts vom Labor. Zwei Verfahren:

**Wandvorlage** (Trophäenzimmer; `Raum.wand`): Je Stufe entsteht zuerst eine leere Wand nach ihrer Skizze (Tapete,
Täfelung mit Feldern im festen Raster, Gesims, Fußleiste, Dielen; keine Möbel, keine Leuchter) und wird zur Kachel mit
der Periode `WAND_PERIODE` gemacht (Überblendung der Enden, Stoß der Täfelung auf Vielfachen des Feldrasters). Diese
Kachel ist **die eine Wand** aller Abschnitte der Stufe, in globalem x (W(x) = Kachel[x mod Periode]). Jeder Abschnitt
entsteht für sich: Die Leinwand ist die Wand an seiner Stelle, darauf flache Farbblöcke der Möbel und Leuchter aus der
Skizze (`skizzen.py`, `nur_moebel`); das Modell malt die Möbel hinein und lässt die Wand stehen (Bearbeitung mit dem
Verweis des Stils, ~1 MP: In dieser Größe folgt es den Blöcken auf wenige Pixel). Danach: affin auf die Leinwand richten
(`richten.py`; das Modell staucht senkrecht um 2–3 %), Ton je Zeile an die Wand angleichen (`farbe_uebertragen`, gemessen
in den Randzonen), und in den Randzonen (`rand` px je Seite) die Wand der Vorlage exakt einsetzen; über die folgenden
`NAHT` px geht sie mit einem Schnitt minimaler Abweichung ins Gemalte über (`schnitt`). So zeigen beide Seiten jeder
Abschnittsgrenze dieselbe Wand – auch für einen künftigen Anbau an beliebiger Stelle, solange er dieselbe Kachel nimmt.
Verworfen (Versuch 2026-11-17): ein durchgehendes Panorama je Stufe (3920 × 928, Einträge `tz-panorama-*` in
`katalog.py`: eigene Möbel, digitaler Glanz) und die Kette mit dem Nachbarrand (Tapetenmuster, Gesimsfarbe und
Täfelungsfelder sprangen an jeder Naht; ein Nachmalen der Naht änderte nichts).

**Nachbarrand** (Labor-Werkecke; `Raum.links`): Der Abschnitt setzt ein vorhandenes Bild fort. Die Leinwand zeigt links
die rechten `kontext` px des Nachbarn und rechts die Skizze; das Ergebnis wird über den Nachbarrand gerichtet, im Ton je
Zeile angeglichen und an seinem linken Rand an den Nachbarn angeschlossen (`angleichen`). Der Nachbar bleibt, wie er ist.

Aufträge sind Daten (`RAEUME`); geprüft wird je Kandidat die Lage der Möbel gegen `layout.py` (`messen`, Kanten auf
Sollhöhe ± `TOLERANZ`, Papierrand an den Bildkanten) und je Naht der Farb- und Helligkeitssprung (`naht_sprung`,
Schwellen `NAHT_KANTE_FAKTOR`, `NAHT_HELL_MAX`, `NAHT_SPALTE_MAX`; auch die Naht zur Anbau-Probe, einem leeren Abschnitt rechts vom Grundzimmer).

    python3 -I werkzeuge/raeume/abschnitte.py wand trophaeenzimmer 1 [--seeds=3,4,5,6]   # Wandvorlage: Kandidaten
    python3 -I werkzeuge/raeume/abschnitte.py wand-waehlen trophaeenzimmer 1 s5          # Kachel → vorlagen/
    python3 -I werkzeuge/raeume/abschnitte.py erzeugen trophaeenzimmer 1 eingang [--seeds=3,4,5,6]
    python3 -I werkzeuge/raeume/abschnitte.py bogen trophaeenzimmer 1 eingang        # Kandidaten mit Messung
    python3 -I werkzeuge/raeume/abschnitte.py waehlen trophaeenzimmer 1 eingang=s4
    python3 -I werkzeuge/raeume/abschnitte.py naehte trophaeenzimmer 1                # Panorama, Nahtbogen, Messwerte
    python3 -I werkzeuge/raeume/abschnitte.py liefern trophaeenzimmer 1               # in die App, mit Herkunft

Rohbilder und Kandidaten: roh/papier/abschnitte/<raum>-<stufe>/<abschnitt>/ (nicht versioniert), Wahl in
roh/papier/abschnitte/<raum>-<stufe>/auswahl.json, Bögen in probebilder/. Die gewählte Wandkachel liegt versioniert in
`werkzeuge/raeume/vorlagen/<raum>-wand-<stufe>.webp` (mit Herkunft): Ein Anbau braucht genau diese Wand.
"""

from __future__ import annotations

import json
import sys
import time
from dataclasses import dataclass, field
from pathlib import Path
from typing import Callable

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

HIER = Path(__file__).resolve().parent
sys.path.insert(0, str(HIER))
sys.path.insert(0, str(HIER.parent / "comfyui"))
from bausteine import GEWAEHLT, PAPIER, PROBEBILDER, SATZ, VERWEIS, WURZEL, blob_sha1, herkunft_schreiben  # noqa: E402
import layout  # noqa: E402
import qwen  # noqa: E402

ORDNER = PAPIER / "abschnitte"
VORLAGEN = HIER / "vorlagen"
APP_BILDER = WURZEL / "packages" / "app" / "src" / "raeume" / "bilder"
WERKZEUG = "werkzeuge/raeume/abschnitte.py"
HOEHE = 900
WAND_PERIODE = 1600        # Periode der Wandkachel (Vielfaches des Feldrasters skizzen.TZ_FELD)
WAAGRECHT_GRENZE = 4.5     # Zeilen mit so wenig waagrechtem Wechsel (Grauwert je Spalte) sind reine Leisten
WAND_UEBERLAPPUNG = 200    # so viel länger wird die Wand gemalt; über diese Breite werden die Enden überblendet
LEUCHTER_ABSTAND = 18     # im Kasten eines Leuchters bleibt, was in der Zeichnung (ohne weichen Schein) um mehr als so
                          # viel (Grauwert) von der Wand abweicht
# (früher: so weit um die Blöcke blieb das Gemalte, weich überblendet – mit 30 px lagen gemalte und vorgegebene Wand mit
# einige Pixel versetzten Linien übereinander: waagrecht verschmierte Leisten neben den Möbeln, 2026-11-17, Stufe 3;
# jetzt `moebel_saum`)
WAND_ABSTAND = 8
BODEN_SCHATTEN = 16       # so weit läuft der gemalte Kontaktschatten unter einem Möbel auf den Dielen aus
AUFSATZ_FARBE = 20.0       # Aufsatz über einem Möbel: geglättet so viel (mittlerer RGB-Abstand) anders als die Wand
SAUM = 28                  # so weit um die Blöcke der Möbel sucht `moebel_saum` überstehende gemalte Teile
SAUM_FARBE = 22.0          # … die sich um mehr als so viel (mittlerer RGB-Abstand, geglättet) von der Wand abheben
NAHT = 40                  # weiche Überblendung (px) zwischen eingesetzter Wand bzw. Nachbar und Neuem
NAHT_HELL_MAX = 4.0        # Naht: Helligkeit der beiden Randzonen (Grauwert, je 60 Spalten, ganze Höhe) höchstens verschieden
NAHT_SPALTE_MAX = 0.15     # Naht: Anteil der Zeilen mit einer einzeln abweichenden Spalte an der Grenze höchstens so
                           # viel über dem Wert innerhalb der Ränder (Muster)
NAHT_KANTE_FAKTOR = 1.5    # Naht: harte Kante (je 4 Spalten) höchstens so viel stärker als die Körnung daneben
TOLERANZ = 6               # Kante eines Möbels höchstens so weit (px) von der Sollhöhe aus layout.py
FARBFLAECHE_MIN = 0.85     # so viel einer Farbfläche (Samt über dem Raster der Vitrine) muss die Farbe tragen
PAPIERRAND_MAX = 15.0      # Wand an der Bildkante höchstens so viel heller/dunkler als 30–60 px innen (Grauwerte)
WAND_GLEICHMASS_MAX = 12.0  # Wandvorlage: Helligkeit der Tapete über die Breite höchstens so weit gestreut (max − min)
SKIZZE = "Turn this rough blockout sketch into a detailed drawing with exactly the same layout and proportions: "
WAND = ("{skizze}a long, straight stretch of the bare back wall of {raum}. The panelling is divided into regular, "
        "identical rectangular panels exactly where the sketch shows them. The whole wall is evenly lit by warm "
        "candle light from the room, equally bright from the left edge to the right edge of the picture. There is no "
        "furniture, no lamp, no chandelier, no door, no window, no pictures, no frames, no hooks, no objects, no "
        "people, no lettering: only wallpaper, mouldings, panelling, skirting and floor. ")
MOEBEL = ("This picture shows the bare wall of {raum}, already finished, with a few rough flat blocks of colour in "
          "front of it. Turn the blocks into finished furniture and lamps with exactly the layout and proportions of "
          "the blocks, drawn in exactly the same technique, colours and light as the wall. {inhalt} Keep the wall "
          "exactly as it is, with exactly the same colours and brightness: the wallpaper, the ceiling, the mouldings, "
          "the panelling and the floor stay unchanged; only add soft contact shadows where furniture stands. ")
WEITER = ("Image 1 shows on the left a finished drawing of {raum}, and on the right a rough blockout sketch of how the "
          "room continues. Continue the finished drawing to the right over the whole sketch, with exactly the layout "
          "and proportions of the sketch: walls, floor and ceiling continue straight and level from the finished part "
          "at exactly the same heights, in exactly the same colours, light and drawing technique, without any visible "
          "border. Keep the finished part on the left exactly as it is. In the new part: {inhalt} ")


# ================================================================ Aufträge

@dataclass
class Raum:
    """Ein Raum aus Abschnitten (von links nach rechts); je Stufe eigene Bilder."""
    abschnitte: list[tuple[str, int, int]]              # (Name, globales x, Breite); Höhe immer HOEHE
    stufen: tuple[int, ...]
    schluessel: Callable[[str, int], str]               # App-Schlüssel eines Abschnitts
    raum: Callable[[int], str]                          # wie der Raum heißt („a solemn trophy hall …“)
    inhalt: Callable[[str, int], str]                   # was im Abschnitt steht (Möbel, leer)
    farben: Callable[[int], str]                        # benannte Farben für den Stil-Satz der Vorlage
    skizze: Callable[[str, int], str] | None = None     # Stem der Skizze (Nachbarrand-Verfahren)
    moebel: Callable[[str, int], list] | None = None    # Farbblöcke der Möbel (Wandvorlage-Verfahren)
    wand: Callable[[int], tuple[str, str]] | None = None  # Wandvorlage: (Skizze, Beschreibung der Wand)
    links: Callable[[int], Image.Image] | None = None    # Nachbarbild links vom ersten Abschnitt (Labor)
    kontext: int = 240                                  # so viel vom Nachbarn steht links auf der Leinwand
    rand: int = 60                                      # neutrale Wand an jeder Grenze (nur Tapete, Täfelung, Dielen)
    pruefpunkte: Callable[[str, int], list[tuple[str, int, int, int]]] = lambda a, s: []
    linien: dict[str, int] = field(default_factory=dict)   # Linien der Wandvorlage: Name → Soll-y der Kante
    # weitere Flächen, in denen das Gemalte bleibt (Leuchter: Das Modell malt sie breiter als den Block der Skizze)
    gemalt: Callable[[str, int], list] = lambda a, s: []
    boden: int = HOEHE                                  # ab dieser Zeile beginnt der Boden (Möbelschatten, `moebel_saum`)
    # Flächen, die eine Farbe tragen müssen: (Name, (x0, y0, x1, y1), „blau“) – der Samt unter allen Feldern der Vitrine
    farbflaechen: Callable[[str, int], list] = lambda a, s: []
    nur_probe: tuple[str, ...] = ()                     # Abschnitte nur für die Anbau-Probe (nie geliefert)
    lage: dict[str, tuple[int, int]] = field(default_factory=dict)

    def __post_init__(self) -> None:
        self.lage = {n: (x, b) for n, x, b in self.abschnitte}


def stil(farben: str) -> str:
    """Druckbild ohne Bühne mit benannten Farben (wie Bruthaus: Der Bühnen-Satz malt Neuaufbauten als Papiermodell)."""
    s = SATZ["aussen"].replace(
        "meadows in fresh light green, trees in soft greens, earth and paths in warm ochre, roofs, walls and wood in "
        "their natural colours, the sky a very pale blue wash", farben)
    assert s != SATZ["aussen"]
    return s


# ---------------------------------------------------------------- Trophäenzimmer (ADR 0026)
# Stimmung je Stufe (Bildliste in design/beobachtungen/raeume-und-bilder.md): Rot ist der Ausgangston, jede Stufe
# prächtiger, aber derselbe Ort (Grundriss und Möbel aus layout.TROPHAEENZIMMER). Stufe 1 Weinrot mit dunkel gezeichnetem
# Damast, Stufe 2 dunkles Karmin mit goldenem Damast, Fries und vergoldeten Feldrahmen, Stufe 3 Karmin-Purpur mit
# goldenen Palmetten und Kassettendecke. Stufe 2 v1 (Seeds 3–6, „rich crimson … on a deep crimson ground“) wurde hell
# scharlachrot (Helligkeit 177, Sättigung 0,68) und stand heller da als Stufe 1 und 3.
TZ_RAUM = {
    1: "a solemn, festive trophy hall in an old manor house",
    2: "a grand, festive trophy hall in a noble manor house",
    3: "a magnificent royal trophy hall in a palace",
}
TZ_WAND = {
    1: ("The upper wall is covered with wine-red damask wallpaper: a clearly drawn, regular damask pattern of darker "
        "red leaves and flowers in fine ink lines on a lighter red ground; the lower wall with walnut panelling under "
        "a gilded rail; at the top a dark ceiling beam with a gilded moulding; a floor of honey-coloured wooden "
        "boards."),
    2: ("The upper wall is covered with rich crimson damask wallpaper: a clearly drawn, regular damask pattern of "
        "golden leaves and flowers in fine lines on a deep, dark crimson ground, darker than ripe cherries; under the dark ceiling beam a gilded frieze "
        "of carved leaves runs along the whole wall; the lower wall with walnut panelling under a gilded rail, the "
        "panels framed with thin gilded mouldings; a floor of honey-coloured wooden boards."),
    3: ("The upper wall is covered with very deep crimson silk damask: a clearly drawn, regular pattern of large golden "
        "palmettes and scrolls in fine lines on a deep crimson-purple ground; the ceiling at the top is a coffered "
        "ceiling of dark wood with gilded mouldings, the coffers in the same regular rhythm as the panels; below it a "
        "gilded frieze; the lower wall with richly carved walnut panelling under a broad gilded rail, the panels "
        "framed with gilded mouldings; a floor of honey-coloured wooden boards."),
}
TZ_FARBEN = {
    1: ("the wallpaper in transparent washes of wine red, wood in warm honey and walnut browns, brass and gilding "
        "in warm ochre-gold"),
    2: ("the wallpaper in transparent washes of deep, dark crimson red (not orange, not scarlet) with golden lines, wood in warm honey and walnut browns, "
        "brass and gilding in warm ochre-gold"),
    3: ("the wallpaper in transparent washes of deep crimson-purple with golden lines, wood in warm honey and walnut "
        "browns, brass and gilding in warm ochre-gold"),
}
TZ_LEUCHTER = {
    1: "a symmetrical antique brass chandelier with glowing white candles hanging on a slender brass chain well below the ceiling moulding",
    2: "a grand symmetrical ornate brass chandelier with many glowing white candles hanging on a slender brass chain well below the gilded frieze",
    3: "a grand symmetrical multi-tiered crystal chandelier with sparkling hanging crystal drops, gilded arms and many glowing white candles hanging on a slender gilded chain well below the frieze",
}
TZ_FAECHER = {1: "only two open compartments: a tall upper compartment and below it a lower one half as tall",
              2: "three open compartments: a tall upper compartment and below it two lower ones, each half as tall",
              3: "four open compartments: a tall upper compartment and below it three lower ones, each half as tall"}
TZ_PODESTE = {1: "a single tall square pedestal of dark walnut with a gilded top edge",
              2: "two tall square pedestals of dark walnut with gilded mouldings",
              3: "four tall square pedestals of dark polished walnut with gilded mouldings and a gilded top edge, each "
                 "standing on a low plinth of grey-white marble"}
# (Stufe 3 v1 „pedestals of dark walnut on bases of pale veined marble“: ganz aus rosa Marmor, Oberkante daneben)
# Wandvorlage enthält keine Pilaster; sie im Prompt zu fordern erzeugte nur goldene Stummel an Tür- und Bildrändern
TZ_PILASTER = {1: "", 2: "", 3: ""}
TZ_LEER = (" The wall above the furniture stays bare wallpaper: no pictures, no frames, no hooks, no lighter patches. "
           "Everything is empty: no trophies, no cups, no objects, no candlesticks on the furniture, no people, no "
           "animals, no signs, no lettering.")


def _tz_leuchter(a: str, s: int) -> str:
    import skizzen  # noqa: PLC0415
    n = len(skizzen.TZ_LEUCHTER[a][s])
    if n == 0:
        return ""
    art = TZ_LEUCHTER[s] if n == 1 else TZ_LEUCHTER[s].replace("a ", "two ", 1).replace("chandelier", "chandeliers")
    return f" {art[0].upper()}{art[1:]} {'hangs' if n == 1 else 'hang'} from the ceiling exactly where the blocks show."


def _tz_inhalt(a: str, s: int) -> str:
    teile = {
        "eingang": (f"On the far left a tall panelled walnut door in a heavy moulded frame crowned by a complete, "
                    f"symmetrical carved wooden pediment with a small gilded central finial, well below the ceiling and chandelier. On "
                    f"the right a straight, perfectly upright tall open display cabinet of walnut without doors standing flat and level against the wall, its "
                    f"back wall dark, with {TZ_FAECHER[s]}, above a closed plinth; its plain horizontal shelf boards run straight and level across "
                    f"the whole width exactly where the blocks show them; a straight horizontal moulded cornice on top with a small "
                    f"carved and gilded crest in its middle, fitting cleanly below the ceiling; completely empty."),
        "ehrenhalle": (f"{TZ_PODESTE[s][0].upper()}{TZ_PODESTE[s][1:]}, standing on the floor in front of the wall "
                       f"exactly where the blocks show them, each with a flat, empty top. The wall in the middle above "
                       f"stays free."),
        "vitrine": ("In the middle a glass display case on a low wooden stand with four legs. Inside, deep blue "
                    "velvet fills the whole case exactly where the blue block is: one large velvet board like a "
                    "jeweller's display, gently tilted towards the viewer, seen almost straight from the front, so "
                    "that it appears as a rectangle: its upper edge is as wide as its lower edge and it reaches from "
                    "the left glass to the right glass and from the bottom to the top of the case. The case is "
                    "seen exactly from the front and perfectly symmetrical left and right: a plain rectangular box with "
                    "a thin, even brass frame, vertical sides and a horizontal top. The stand is a straight wooden "
                    "table with upright legs of equal length whose feet stand firmly on the floorboards. The case is "
                    "completely empty."),
        # (v1 „rising from the front glass at the bottom to the back of the case at the top“: ein Trapez, das sich nach
        # oben verjüngt – die Felder oben links und rechts lagen auf dem Glas statt auf dem Samt)
        "erinnerungen": ("Below on the left a long, low chest of drawers of dark wood with brass handles, its top "
                         "completely empty; on the right a wooden treasure chest with a rounded barrel lid spanning its whole width and brass bands "
                         "standing on the floor with its back against the wall panelling. The wall above the chest of "
                         "drawers stays free."),
        "nische": ("A solemn row of seven slender, matching square pedestals of dark walnut with gilded top edges, "
                   "standing evenly spaced on the floor in front of the wall exactly where the seven blocks show them, "
                   "each with a flat, completely empty top. The wall above the pedestals stays free."),
        "halle": ("Below, a solemn row of seven slender, matching square pedestals of dark walnut with gilded top edges, "
                  "standing evenly spaced on the floor in front of the wall exactly where the seven blocks show them, "
                  "each with a flat, completely empty top. Centered on the upper wall above the pedestals, exactly where "
                  "the arched memorial block sits, is a dignified arched wooden and gilded memorial shrine mounted flat "
                  "against the wallpaper: inside its deep midnight-blue arched recess rests a delicately carved pale "
                  "ivory-white relief sculpture of an ancient skeletal dragon with peacefully folded head and wide "
                  "graceful skeletal wings spread across the arch, resting in serene memorial majesty, framed by carved "
                  "walnut and gilded laurel mouldings and a small carved walnut sill underneath."),
        "anbau-probe": "Only the bare wall.",
    }
    leer = TZ_LEER.replace("The wall above the furniture stays bare wallpaper: ", "") if a == "halle" else TZ_LEER
    return teile[a] + _tz_leuchter(a, s) + TZ_PILASTER[s] + leer


def _tz_moebel(a: str, s: int) -> list:
    import skizzen  # noqa: PLC0415
    breite = 0 if a in layout.tz_abschnitte() else TZ_PROBE_BREITE
    return skizzen._trophaeenzimmer(a, s, breite=breite, nur_moebel=True)[1]


def _tz_leuchter_flaechen(a: str, s: int) -> list:
    """Kasten um jeden Kronleuchter (Mitte x, von der Decke bis unter die Kerzen), in dem das Gemalte bleibt."""
    import skizzen  # noqa: PLC0415
    # Stufe 3: große Kristallleuchter, deutlich tiefer als der Block; Stufe 1–2 hängen jetzt ebenfalls unter dem Fries
    h = 285 if s >= 3 else 240
    # ±120 px: breit genug für alle Arme und Kerzen; über dem Fries (y < 84) nur die schlanke Kette (±9 px)
    return [(None, [(x - 9, 0), (x + 9, 0), (x + 9, 84), (x + 120, 84), (x + 120, h), (x - 120, h), (x - 120, 84),
                    (x - 9, 84)]) for x in skizzen.TZ_LEUCHTER[a][s]]


def _tz_pruefpunkte(a: str, s: int) -> list[tuple[str, int, int, int]]:
    """Kanten, die auf Sollhöhe liegen müssen: (Name, x0, x1, y) im Abschnitt, aus layout.TROPHAEENZIMMER."""
    # Nur Möbel: Die Linien der Wand (Gesims, Leiste, Fußleiste) kommen an den Rändern aus der Wandvorlage und werden
    # dort gemessen (`wand_messen`).
    tz = layout.TROPHAEENZIMMER
    p: list[tuple[str, int, int, int]] = []
    if a not in layout.tz_abschnitte():
        return p
    moebel = layout.tz_abschnitt(a)[2]
    if "pokalschrank" in moebel:
        x0, y0, x1, y1 = layout.tz_raster("pokalschrank", s, a)
        y = y0
        for i, h in enumerate(layout.tz_zeilen("pokalschrank", tz["stufen"][s]["pokalschrank"][1])):
            y += h
            p.append((f"Fachboden {i + 1}", int(x0) + 30, int(x1) - 30, int(y) - 8))
    if "podeste" in moebel:
        mitten, boden = moebel["podeste"]
        for i, mx in enumerate(mitten[s - 1]):
            p.append((f"Podest {i + 1} oben", mx - 50, mx + 50, boden - tz["podest"][1]))
    if "schubladenschrank" in moebel:
        x0, y0, x1, _ = moebel["schubladenschrank"]
        p.append(("Schubladenschrank Platte", x0 + 40, x1 - 40, y0))
    return p


TZ_PROBE_BREITE = 600
_TZ_AN = layout.TROPHAEENZIMMER["anschluss"]
_TZ_ENDE = sum(b for n, b, _ in layout.TROPHAEENZIMMER["abschnitte"] if n not in layout.TROPHAEENZIMMER.get("ersetzt", {}))

# ---------------------------------------------------------------- Labor-Werkecke (Teil 3 der Abenteuer)
def _labor_links(s: int) -> Image.Image:
    """Das gelieferte Laborbild bis zur Anschlusskante (Bild-x 1944 = Welt-x 1600)."""
    b = Image.open(APP_BILDER / f"labor/labor-{s}.webp").convert("RGB")
    return b.crop((0, 0, layout.LABOR_WERKECKE["anschluss_bild_x"], HOEHE))


LABOR_INHALT = ("plain plastered wall continues to the right; on the left a small window; on the right, high on the "
                "wall, a funnel-shaped smoke hood of soot-darkened brick that narrows upwards into a chimney, its "
                "lower edge open and empty above the floor; the floorboards continue exactly like those on the left, running "
                "into the depth; in the middle the floor stays completely empty and free. No picture frames on the "
                "wall. No furniture, no tables, no tools, no fire, no people, no animals, no lettering.")

RAEUME: dict[str, Raum] = {
    "trophaeenzimmer": Raum(
        abschnitte=[*((a, *layout.tz_abschnitt(a)[:2]) for a in layout.tz_abschnitte()),
                    ("anbau-probe", _TZ_ENDE, TZ_PROBE_BREITE)],
        stufen=tuple(layout.TROPHAEENZIMMER["stufen"]),
        schluessel=lambda a, s: f"trophaeenzimmer/{a}-{s}",
        raum=lambda s: TZ_RAUM[s], inhalt=_tz_inhalt, farben=lambda s: TZ_FARBEN[s],
        moebel=_tz_moebel, wand=lambda s: (f"skizze-trophaeenzimmer-wand-{s}", TZ_WAND[s]),
        rand=layout.TROPHAEENZIMMER["anschluss"]["rand"], pruefpunkte=_tz_pruefpunkte, nur_probe=("anbau-probe",),
        gemalt=_tz_leuchter_flaechen, boden=layout.TROPHAEENZIMMER["anschluss"]["fussleiste"], farbflaechen=lambda a, s: (
            [("Samt unter dem Raster", layout.tz_raster("vitrine", s, a), "blau")] if a == "vitrine" else []),
        # Kanten „dunkel oben, hell unten“: Goldkranz unter dem Deckenbalken, vergoldete Leiste über der Täfelung,
        # Dielen unter der Fußleiste (layout.TROPHAEENZIMMER["anschluss"])
        linien={"Goldkranz": _TZ_AN["decke"], "Leiste": _TZ_AN["taefelung"] - 4, "Dielen": _TZ_AN["fussleiste"] + 6}),
    # Nachbarrand: Die Werkecke setzt das gelieferte Laborbild rechts fort (Bildliste in raeume-und-bilder.md)
    "labor-werkecke": Raum(
        abschnitte=[("werkecke", 0, layout.LABOR_WERKECKE["breite"])], stufen=(1, 2, 3),
        schluessel=lambda a, s: f"labor/werkecke-{s}", skizze=lambda a, s: f"skizze-labor-werkecke-{s}",
        raum=lambda s: "a bright laboratory room with plastered walls, a dark timber ceiling beam and wooden floorboards",
        inhalt=lambda a, s: LABOR_INHALT,
        farben=lambda s: ("plaster in warm cream, wood in warm honey and chestnut browns, brick in soot-darkened red "
                          "and grey"),
        links=_labor_links),
}


# ================================================================ Bausteine

def arbeit(breite: int) -> tuple[int, int]:
    """Arbeitsgröße des Modells zu einer Leinwand der Höhe 900 (Vielfache von 16, Höhe 928)."""
    return round(breite * 928 / HOEHE / 16) * 16, 928


def ordner(raum: str, stufe: int, abschnitt: str = "") -> Path:
    o = ORDNER / f"{raum}-{stufe}" / abschnitt
    o.mkdir(parents=True, exist_ok=True)
    return o


def auswahl(raum: str, stufe: int) -> dict[str, str]:
    p = ordner(raum, stufe) / "auswahl.json"
    return json.loads(p.read_text()) if p.exists() else {}


def abschnitt_bild(raum: str, stufe: int, abschnitt: str, stem: str | None = None) -> Image.Image:
    stem = stem or auswahl(raum, stufe)[abschnitt]
    return Image.open(ordner(raum, stufe, abschnitt) / f"{stem}.png").convert("RGB")


def _qwen(text: str, ziel: Path, groesse: tuple[int, int], seed: int, ref: Path, basis: bool = False) -> float:
    for versuch in range(4):
        try:
            return qwen.erzeugen(text, ziel, breite=groesse[0], hoehe=groesse[1], seed=seed, turbo=not basis,
                                 referenzen=[ref])
        except Exception as fehler:  # noqa: BLE001 – GPU geteilt: Zeitüberschreitungen wiederholen
            print(f"  Versuch {versuch + 1}: {fehler}", flush=True)
            time.sleep(15)
    raise SystemExit("Bildserver antwortet nicht – abgebrochen")


def _flaechen_bild(flaechen: list, groesse: tuple[int, int], grund: Image.Image | None) -> Image.Image:
    """Farbblöcke (wie skizzen.py, leicht weichgezeichnet) auf einen Grund."""
    ebene = Image.new("RGBA", groesse, (0, 0, 0, 0))
    z = ImageDraw.Draw(ebene)
    for farbe, punkte in flaechen:
        z.polygon(punkte, fill=(*farbe, 255))
    ebene = ebene.filter(ImageFilter.GaussianBlur(2))
    bild = (grund or Image.new("RGB", groesse)).convert("RGBA")
    bild.alpha_composite(ebene)
    return bild.convert("RGB")


# ---------------------------------------------------------------- Wandvorlage

def wand_kachel(raum: str, stufe: int) -> np.ndarray:
    pfad = VORLAGEN / f"{raum}-wand-{stufe}.webp"
    if not pfad.exists():
        raise SystemExit(f"Wandvorlage fehlt: {pfad} (abschnitte.py wand / wand-waehlen)")
    return np.asarray(Image.open(pfad).convert("RGB"), np.float32)


def wand_an(kachel: np.ndarray, x0: int, breite: int) -> np.ndarray:
    """Die Wand zwischen globalem x0 und x0 + breite (Kachel periodisch fortgesetzt)."""
    return kachel[:, np.arange(x0, x0 + breite) % kachel.shape[1]]


def schnitt(links: np.ndarray, rechts: np.ndarray, sperre: np.ndarray | None = None, rand: int = 20
            ) -> tuple[np.ndarray, dict]:
    """Zwei Fassungen desselben Streifens (gleich groß) mit einem Schnitt von oben nach unten zusammensetzen: links vom
    Schnitt `links`, rechts `rechts`. Der Schnitt läuft dort, wo beide am wenigsten voneinander abweichen (kürzester
    Weg, je Zeile höchstens eine Spalte seitlich, wie beim Zusammensetzen von Texturen), mit 4 px weichem Übergang;
    `sperre` (0–1) verteuert Stellen, an denen er nicht laufen soll (Möbel). Rückgabe: Gewicht von `rechts` (Zeilen ×
    Spalten) und Kennzahlen. Ein flächiges Überblenden ließ Damastmuster, Dielenfugen und Rahmen doppelt durchscheinen."""
    breite = links.shape[1]
    fehler = ndimage.gaussian_filter(((links - rechts) ** 2).sum(axis=2), 1.5)
    if sperre is not None:
        fehler = fehler + sperre * 1e6
    kosten = fehler.copy()
    for y in range(1, kosten.shape[0]):
        vor = kosten[y - 1]
        kosten[y] += np.minimum(vor, np.minimum(np.r_[np.inf, vor[:-1]], np.r_[vor[1:], np.inf]))
    rand = min(rand, breite // 3)
    weg = np.zeros(kosten.shape[0], int)
    weg[-1] = int(np.argmin(kosten[-1, rand:breite - rand])) + rand
    for y in range(kosten.shape[0] - 2, -1, -1):
        x = weg[y + 1]
        weg[y] = min((kosten[y, xx], xx) for xx in (x - 1, x, x + 1) if rand <= xx < breite - rand)[1]
    w = np.clip((np.arange(breite)[None, :] - weg[:, None] + 2) / 4, 0, 1)
    return w, {"spalten": [int(weg.min()), int(weg.max())],
               "abweichung": round(float(np.sqrt(fehler[np.arange(len(weg)), weg].clip(0, 1e5).mean())), 1)}


def kachel_aus(roh: np.ndarray) -> tuple[np.ndarray, dict]:
    """Aus einer Wand der Breite PERIODE + UEBERLAPPUNG eine Kachel mit der Periode PERIODE. In den ersten UEBERLAPPUNG
    Spalten liegen zwei Fassungen derselben Wand übereinander: die Fortsetzung (roh[PERIODE + x]) und der Anfang
    (roh[x]). Links vom Schnitt gilt die Fortsetzung, rechts der Anfang – so schließt Spalte PERIODE − 1 an Spalte 0
    an wie roh[PERIODE − 1] an roh[PERIODE]."""
    P, O = WAND_PERIODE, WAND_UEBERLAPPUNG
    # Das Modell hält das Feldraster nicht ganz genau: Die Täfelung wiederholt sich nach P' = P ± ein paar Pixeln.
    # P' aus der Kantenkorrelation des Täfelungsbands suchen und die Wand waagrecht auf genau P strecken, sonst stehen
    # am Schnitt zwei Rahmenkanten nebeneinander.
    from richten import kantenstaerke  # noqa: PLC0415
    band = kantenstaerke(roh[540:780].mean(axis=2), 2.0)
    vorn = band[:, 20:O - 20]
    guete = {d: float((vorn * band[:, P + d + 20:P + d + O - 20]).sum()) for d in range(-30, 31)
             if P + d + O - 20 <= band.shape[1]}
    d = max(guete, key=guete.get)
    if d:
        breite = roh.shape[1]
        neu_b = round(breite * P / (P + d))
        roh = np.asarray(Image.fromarray(np.clip(roh, 0, 255).astype(np.uint8)).resize((neu_b, roh.shape[0]),
                                                                                        Image.LANCZOS), np.float32)
    O = min(O, roh.shape[1] - P)               # gestreckt kann die Wand etwas kürzer als P + UEBERLAPPUNG sein
    # Ton des Anfangs an die Fortsetzung angleichen (je Zeile und Kanal, über O px voll, dann über O px auslaufend):
    # Der Bildrand ist oft heller oder dunkler, und `licht_ebnen` erreicht ihn nicht ganz – am Schnitt stand sonst
    # eine Helligkeitsstufe.
    from scipy.ndimage import uniform_filter1d  # noqa: PLC0415
    faktor = (uniform_filter1d(roh[:, P:P + O].mean(axis=1), 31, axis=0)
              / np.maximum(uniform_filter1d(roh[:, :O].mean(axis=1), 31, axis=0), 8)).clip(0.8, 1.25)
    rampe = np.clip(2 - np.arange(2 * O) / O, 0, 1)[None, :, None]
    roh = roh.copy()
    roh[:, :2 * O] *= 1 + (faktor[:, None, :] - 1) * rampe
    a, b = roh[:, P:P + O], roh[:, :O]
    # Die Linien (Gesims, Fries, Leiste) liegen in Anfang und Fortsetzung bis zu einigen Pixeln verschieden hoch; am
    # Schnitt stand dann eine Stufe. Versatz je Zeilenband messen und beide über die Überlappung aufeinander zuziehen:
    # links die Fortsetzung unverändert (schließt an Spalte P − 1 an), rechts der Anfang unverändert.
    versatz = senkrechter_versatz(a, b)
    t = np.arange(O, dtype=np.float32)[None, :] / max(1, O - 1)
    yy, xx = np.mgrid[0:a.shape[0], 0:O].astype(np.float32)
    dy = versatz[:, None]
    a = np.stack([ndimage.map_coordinates(a[..., c], [yy - t * dy, xx], order=1, mode="nearest") for c in range(3)], 2)
    b = np.stack([ndimage.map_coordinates(b[..., c], [yy + (1 - t) * dy, xx], order=1, mode="nearest") for c in range(3)],
                 2)
    w, info = schnitt(a, b)
    # Zeilen mit nur waagrechten Linien (Decke, Gesims, Leisten, Fußleiste): dort weich über die ganze Überlappung
    # überblenden statt zu schneiden – ein Schnitt ließ an einer etwas dickeren Leiste eine Stufe stehen
    quer = ndimage.gaussian_filter(np.abs(np.diff(a.mean(axis=2), axis=1)), (2, 6)).mean(axis=1)
    flach = ndimage.gaussian_filter1d((quer < WAAGRECHT_GRENZE).astype(np.float32), 3)[:, None]
    w = w * (1 - flach) + np.linspace(0, 1, O, dtype=np.float32)[None, :] * flach
    k = roh[:, :P].copy()
    k[:, :O] = a * (1 - w[..., None]) + b * w[..., None]
    return k, {**info, "periode_gemalt": P + d, "waagrechte_zeilen": int((flach > 0.5).sum()), "linienversatz": [round(float(versatz.min()), 1),
                                                                    round(float(versatz.max()), 1)]}


def senkrechter_versatz(a: np.ndarray, b: np.ndarray, suche: int = 12) -> np.ndarray:
    """Senkrechter Versatz je Zeile (b gegen a: b(y) ≈ a(y − dy)), aus dem senkrechten Gradienten der Spaltenmittel in
    Fenstern von 60 Zeilen, Median-geglättet. Fenster ohne Struktur bekommen den Wert der Nachbarn."""
    ga = np.diff(ndimage.gaussian_filter1d(a.mean(axis=(1, 2)), 1.0))
    gb = np.diff(ndimage.gaussian_filter1d(b.mean(axis=(1, 2)), 1.0))
    mitten, werte = [], []
    for m in range(40, len(ga) - 40, 20):
        ref = ga[m - 30:m + 30]
        if np.abs(ref).max() < 3:
            continue
        guete = [(float(np.dot(ref, gb[m - 30 + dd:m + 30 + dd])), dd) for dd in range(-suche, suche + 1)
                 if m - 30 + dd >= 0 and m + 30 + dd <= len(gb)]
        mitten.append(m)
        werte.append(max(guete)[1])
    if not mitten:
        return np.zeros(a.shape[0], np.float32)
    werte_g = ndimage.median_filter(np.array(werte, np.float32), 3)
    return ndimage.gaussian_filter1d(np.interp(np.arange(a.shape[0]), mitten, werte_g), 6).astype(np.float32)


def wand_messen(bild: np.ndarray, linien: dict[str, int] | None = None) -> dict:
    """Gleichmaß der Wand: Helligkeitsverlauf der Tapete über die Breite (Spaltenmittel über 100 px geglättet, max −
    min); Höhe der Linien (`linien`: Name → Soll-y,
    gemessen als stärkste Kante „dunkel oben, hell unten“ ±10 px, Median über 200-px-Streifen)."""
    g = bild.mean(axis=2)
    hoehen = {}
    for name, y in (linien or {}).items():
        ist = [kantenhoehe(g, x, x + 100, y) for x in range(0, g.shape[1] - 100, 200)]
        hoehen[name] = {"soll": y, "ist": int(np.median([v for v in ist if v is not None]))}
    verlauf = ndimage.gaussian_filter1d(g[80:480].mean(axis=0), 100, mode="nearest")[100:-100]   # ohne das Muster
    streuung = float(verlauf.max() - verlauf.min())
    hsv = np.asarray(Image.fromarray(np.clip(bild, 0, 255).astype(np.uint8)).resize((160, 90)).convert("HSV"), np.float32) / 255
    return {"streuung": round(streuung, 1), "ok": streuung <= WAND_GLEICHMASS_MAX, "linien": hoehen,
            "saettigung": round(float(hsv[..., 1].mean()), 3), "helligkeit": round(float(hsv[..., 2].mean()) * 255, 1)}


def linien_richten(bild: np.ndarray, linien: dict[str, int]) -> tuple[np.ndarray, dict]:
    """Die waagrechten Linien der Wand genau waagrecht und auf ihre Sollhöhen legen. Gemessen wird jede Linie in
    Streifen von 100 px (alle 200 px, Kante „dunkel oben, hell unten“ ±25 px); angepasst wird y_ist = a·y_soll + c·x + b
    (das Modell staucht senkrecht um 2–3 % und malt leicht schräg). Ein allgemeiner affiner Ausgleich gegen die Skizze
    (richten.py) ließ die Linien um 4 px über 1600 px kippen; am Stoß der Kachel sprangen sie dann."""
    g = bild.mean(axis=2)
    zeilen, ziele = [], []
    for y in linien.values():
        for x in range(0, g.shape[1] - 100, 200):
            ist = kantenhoehe(g, x, x + 100, y, suche=25)
            if ist is not None:
                zeilen.append((y, x + 50, 1.0))
                ziele.append(ist)
    a_, z_ = np.array(zeilen), np.array(ziele, np.float32)
    koeff = np.linalg.lstsq(a_, z_, rcond=None)[0]
    rest = np.abs(a_ @ koeff - z_)
    gut = rest <= max(3.0, 2.5 * float(np.median(rest)))           # Ausreißer (Fehltreffer im Muster) heraus
    koeff = np.linalg.lstsq(a_[gut], z_[gut], rcond=None)[0]
    yy, xx = np.mgrid[0:bild.shape[0], 0:bild.shape[1]].astype(np.float32)
    quelle_y = koeff[0] * yy + koeff[1] * xx + koeff[2]
    aus = np.stack([ndimage.map_coordinates(bild[..., c], [quelle_y, xx], order=1, mode="mirror") for c in range(3)],
                   axis=2)
    return aus, {"massstab_y": round(float(koeff[0]), 4), "neigung_px_je_1000": round(float(koeff[1]) * 1000, 2),
                 "versatz": round(float(koeff[2]), 2), "messpunkte": int(gut.sum())}


def licht_ebnen(bild: np.ndarray, sigma: float = 200) -> np.ndarray:
    """Waagrechten Helligkeitsverlauf aus der Wand nehmen: je Zeile durch die stark geglättete Helligkeit teilen (Zeilen
    vorher senkrecht über 31 px gemittelt; ein Faktor für alle Kanäle – je Kanal färbte er dunkle Linien grün). Die Wand wird gleichmäßig hell – kein Lichtkegel, keine
    dunkleren Enden; sonst stünde am Schnitt der Kachel (`kachel_aus`) ein Helligkeitssprung."""
    hell = ndimage.uniform_filter1d(bild.mean(axis=2), 31, axis=0)
    verlauf = ndimage.gaussian_filter1d(hell, sigma, axis=1, mode="nearest")
    faktor = np.clip(verlauf.mean(axis=1, keepdims=True) / np.maximum(verlauf, 8), 0.8, 1.25)
    return bild * faktor[..., None]


def wand(raum: str, stufe: int, seeds: list[int]) -> None:
    r = RAEUME[raum]
    assert r.wand is not None
    skizze, beschreibung = r.wand(stufe)
    o = ordner(raum, stufe, "wand")
    breite = WAND_PERIODE + WAND_UEBERLAPPUNG
    ref = PAPIER / f"{skizze}.png"
    text = WAND.format(skizze=SKIZZE, raum=r.raum(stufe)) + beschreibung + " " + stil(r.farben(stufe))
    for seed in seeds:
        roh = o / f"s{seed}-roh.png"
        if not roh.exists():
            dauer = _qwen(text, roh, arbeit(breite), seed, ref)
            (o / f"s{seed}.json").write_text(json.dumps({
                "raum": raum, "stufe": stufe, "seed": seed, "skizze": skizze, "stil": GEWAEHLT, "modell": qwen.MODELL_TURBO,
                "prompt": text,
                "arbeitsgroesse": list(arbeit(breite)), "dauer": round(dauer, 1), "werkzeug": WERKZEUG},
                ensure_ascii=False, indent=2) + "\n")
        bild = np.asarray(Image.open(roh).convert("RGB").resize((breite, HOEHE), Image.LANCZOS), np.float32)
        bild, ausgleich = linien_richten(bild, r.linien)
        meta = json.loads((o / f"s{seed}.json").read_text())
        vorher = wand_messen(bild)["streuung"]
        bild = licht_ebnen(bild)
        meta["messung"] = {**wand_messen(bild, r.linien), "streuung_roh": vorher, "ausgleich": ausgleich}
        (o / f"s{seed}.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n")
        Image.fromarray(np.clip(bild, 0, 255).astype(np.uint8)).save(o / f"s{seed}.png")
        print(f"{raum}-{stufe} Wand s{seed}: {meta['messung']}", flush=True)


def wand_waehlen(raum: str, stufe: int, stem: str) -> None:
    """Kachel aus dem gewählten Kandidaten → vorlagen/<raum>-wand-<stufe>.webp (versioniert, mit Herkunft)."""
    o = ordner(raum, stufe, "wand")
    roh = np.asarray(Image.open(o / f"{stem}.png").convert("RGB"), np.float32)
    kachel, schnitt = kachel_aus(roh)
    VORLAGEN.mkdir(parents=True, exist_ok=True)
    ziel = VORLAGEN / f"{raum}-wand-{stufe}.webp"
    Image.fromarray(np.clip(kachel, 0, 255).astype(np.uint8)).save(ziel, quality=85, method=6)   # ≈ 320 KB
    meta = json.loads((o / f"{stem}.json").read_text())
    herkunft_schreiben(ziel, {**meta, "stem": stem, "kachel": {"periode": WAND_PERIODE, "ueberlappung":
                                                                WAND_UEBERLAPPUNG, **schnitt},
                              "geliefert": time.strftime("%Y-%m-%d %H:%M")})
    # Probe der Periode: Kachel zweimal nebeneinander, Ausschnitt um den Stoß in voller Auflösung
    zwei = np.concatenate([kachel, kachel], axis=1)[:, WAND_PERIODE - 300:WAND_PERIODE + 300]
    PROBEBILDER.mkdir(parents=True, exist_ok=True)
    Image.fromarray(np.clip(zwei, 0, 255).astype(np.uint8)).save(PROBEBILDER / f"abschnitte-{raum}-wand-{stufe}-stoss.png")
    print(ziel, f"{ziel.stat().st_size // 1024} KB", schnitt)


# ---------------------------------------------------------------- Abschnitt malen und einpassen

def kontext_bild(raum: str, stufe: int, abschnitt: str) -> Image.Image | None:
    """Nachbarrand-Verfahren: die rechten `kontext` px des gewählten Vorgängers bzw. des Nachbarbilds."""
    r = RAEUME[raum]
    namen = [n for n, _, _ in r.abschnitte if n not in r.nur_probe]
    vor = namen[-1] if abschnitt in r.nur_probe else (namen[namen.index(abschnitt) - 1] if namen.index(abschnitt) else None)
    if vor is not None:
        b = abschnitt_bild(raum, stufe, vor)
    elif r.links is not None:
        b = r.links(stufe)
    else:
        return None
    return b.crop((b.width - r.kontext, 0, b.width, HOEHE))


def ausrichten(roh: np.ndarray, soll: np.ndarray, spalten: slice, suche: int = 24) -> tuple[np.ndarray, tuple[int, int]]:
    """Rohbild so verschieben, dass es in den Spalten `spalten` auf `soll` liegt (Median der Kantenkorrelation)."""
    from richten import kantenstaerke, verschiebung  # noqa: PLC0415
    so = kantenstaerke(soll[:, spalten].mean(axis=2), 2.0)
    se = kantenstaerke(roh[:, spalten].mean(axis=2), 2.0)
    w = so.shape[1]
    dxs, dys = [], []
    for y in range(120, HOEHE - 100, 110):
        dx, dy, guete, struktur = verschiebung(so, se, w // 2, y, halb=(max(20, w // 2 - suche - 6), 50), suche=suche)
        if guete >= 0.5 and struktur > 1:
            dxs.append(dx)
            dys.append(dy)
    if len(dxs) < 3:
        return roh, (0, 0)
    dx, dy = int(np.median(dxs)), int(np.median(dys))
    return ndimage.shift(roh, (-dy, -dx, 0), order=1, mode="nearest"), (dx, dy)


def farbe_uebertragen(bild: np.ndarray, soll: np.ndarray, spalten: list[slice],
                      moebel: np.ndarray | None = None, glaette: float = 12) -> tuple[np.ndarray, dict]:
    """Ton je Zeile angleichen: Verhältnis soll ÷ bild je Zeile und Kanal in den Spalten `spalten` (neutrale Wand),
    senkrecht geglättet. Das Modell malt einen Abschnitt etwas dunkler oder anders getönt als die Vorlage; so bekommt
    die Wand Zeile für Zeile (Tapete, Täfelung, Dielen je für sich) ihren Ton. Auf Möbeln (`moebel`, 0–1) gilt der
    mittlere Faktor: Ein Faktor je Zeile zeichnete über dem Schrank waagrechte Streifen, wo er an der Leiste wechselt."""
    s = np.concatenate([soll[:, sp] for sp in spalten], axis=1).mean(axis=1)
    i = np.concatenate([bild[:, sp] for sp in spalten], axis=1).mean(axis=1)
    faktor = ndimage.gaussian_filter1d(s, glaette, axis=0) / np.maximum(ndimage.gaussian_filter1d(i, glaette, axis=0), 1)
    faktor = np.clip(faktor, 0.7, 1.4)
    mittel = faktor.mean(axis=0)
    f = np.broadcast_to(faktor[:, None, :], bild.shape)
    if moebel is not None:
        f = f * (1 - moebel[..., None]) + mittel[None, None, :] * moebel[..., None]
    return bild * f, {"faktor_mittel": [round(float(v), 3) for v in mittel],
                      "faktor_spanne": [round(float(faktor.min()), 3), round(float(faktor.max()), 3)]}


def moebel_saum(flaechen: list, bild: np.ndarray, wand: np.ndarray, boden: int) -> np.ndarray:
    """Wo das Gemalte bleibt (0–1): im Block jedes Möbels (2 px erweitert), auf dem Boden darunter mit einem Schatten,
    der über BODEN_SCHATTEN px ausläuft, und seitlich auf dem Boden (unterhalb von `boden`) im Saum von SAUM px dort,
    wo sich das Gemalte deutlich von der Vorlage abhebt (Füße, Schatten). An der Wand gilt außerhalb des Blocks die
    Vorlage, hart am Umriss: Dort lagen die Linien der gemalten Wand einige Pixel anders, jede Überblendung oder jeder
    Saum ließ doppelte, verschmierte Leisten stehen (2026-11-17, Stufe 3). Aufsätze über dem Block (Giebel, Zier) fängt
    `aufsaetze`. Schmale hohe Blöcke (Pilaster, ≤ 24 px) zählen nicht: Das Modell malt sie selten an die Stelle, und die
    Wand der Vorlage hat keine."""
    groesse = (bild.shape[1], bild.shape[0])
    bloecke = [f for f in flaechen if not (max(q[0] for q in f[1]) - min(q[0] for q in f[1]) <= 24
                                           and max(q[1] for q in f[1]) - min(q[1] for q in f[1]) > 300)]
    kern = (moebel_maske(bloecke, groesse, 2, 0) > 0.5).astype(np.float32)
    # Schatten unter dem Möbel: je Spalte unterhalb des untersten Blockpixels auslaufend
    unten = np.where(kern.any(axis=0), kern.shape[0] - 1 - np.argmax(kern[::-1], axis=0), -1)
    yy = np.arange(kern.shape[0])[:, None]
    abstand = yy - unten[None, :]
    schatten = np.where((unten[None, :] >= boden - 20) & (abstand > 0), np.clip(1 - abstand / BODEN_SCHATTEN, 0, 1), 0)
    saum = (moebel_maske(bloecke, groesse, SAUM, 0) > 0.5) & (kern < 0.5) & (yy >= boden)
    farbe = np.abs(ndimage.gaussian_filter(bild, (4, 4, 0)) - ndimage.gaussian_filter(wand, (4, 4, 0))).mean(axis=2)
    seitlich = ndimage.binary_opening(saum & (farbe > SAUM_FARBE), iterations=2).astype(np.float32)
    weit = np.maximum(np.maximum(kern, schatten), ndimage.gaussian_filter(seitlich, 3))
    return np.maximum(ndimage.gaussian_filter(kern, 0.8), np.minimum(weit, 1.0))


def aufsaetze(flaechen: list, hoehe: int = 60) -> list:
    """Streifen über jedem großen Block der Skizze (über 80 px breit), in dem das Modell Aufsätze malt."""
    aus = []
    for _, punkte in flaechen:
        xs, ys = [p[0] for p in punkte], [p[1] for p in punkte]
        if max(xs) - min(xs) > 80 and max(ys) - min(ys) > 80:
            x0, x1, y0 = min(xs) - 10, max(xs) + 10, min(ys)
            aus.append((None, [(x0, y0 - hoehe), (x1, y0 - hoehe), (x1, y0 + 4), (x0, y0 + 4)]))
    return aus


def moebel_maske(flaechen: list, groesse: tuple[int, int], erweiterung: int = 12, weich: float = 8) -> np.ndarray:
    """Wo Möbel und Leuchter stehen (Blöcke der Skizze, `erweiterung` px erweitert, weich), 0–1."""
    m = Image.new("L", groesse, 0)
    z = ImageDraw.Draw(m)
    for _, punkte in flaechen:
        z.polygon(punkte, fill=255)
    m = m.filter(ImageFilter.MaxFilter(2 * erweiterung + 1)).filter(ImageFilter.GaussianBlur(weich))
    return np.asarray(m, np.float32) / 255


def raender_einsetzen(bild: np.ndarray, wandstueck: np.ndarray, rand: int, links: bool = True,
                      moebel: np.ndarray | None = None) -> tuple[np.ndarray, dict]:
    """In den Randzonen die Wand der Vorlage exakt einsetzen; zwischen `rand` und `rand + NAHT` px von der Kante geht
    sie mit einem Schnitt minimaler Abweichung (`schnitt`) ins Gemalte über. Möbel (`moebel`) sperren den Schnitt – er
    läuft dann davor, im Rand selbst steht nie ein Möbel. Ohne `links` nur rechts (erster Abschnitt: Seine linke Kante
    ist das Ende des Raums, dort steht die Tür)."""
    B = bild.shape[1]
    aus = bild.copy()
    info = {}
    seiten = (("links", slice(0, rand + NAHT)), ("rechts", slice(B - rand - NAHT, B))) if links else \
        (("rechts", slice(B - rand - NAHT, B)),)
    for seite, sp in seiten:
        w_ = wandstueck[:, sp]
        b_ = bild[:, sp]
        # Sperre bis an das Möbel heran: Der Schnitt soll zwischen Rand und Möbel laufen, nie auf dessen Innenseite
        sperre = None if moebel is None else (np.maximum.accumulate(moebel[:, sp], axis=1) if seite == "rechts" else
                                              np.maximum.accumulate(moebel[:, sp][:, ::-1], axis=1)[:, ::-1])
        if seite == "links":                  # links vom Schnitt die Wand, rechts das Gemalte
            gewicht, info[seite] = schnitt(w_[:, rand - 10:], b_[:, rand - 10:], None if sperre is None else
                                           sperre[:, rand - 10:], rand=2)
            teil = w_.copy()
            teil[:, rand - 10:] = w_[:, rand - 10:] * (1 - gewicht[..., None]) + b_[:, rand - 10:] * gewicht[..., None]
        else:                                 # links vom Schnitt das Gemalte, rechts die Wand
            gewicht, info[seite] = schnitt(b_[:, :NAHT + 10], w_[:, :NAHT + 10], None if sperre is None else
                                           sperre[:, :NAHT + 10], rand=2)
            teil = w_.copy()
            teil[:, :NAHT + 10] = b_[:, :NAHT + 10] * (1 - gewicht[..., None]) + w_[:, :NAHT + 10] * gewicht[..., None]
        aus[:, sp] = teil
    return aus, info


def angleichen(neu: np.ndarray, kontext: np.ndarray, roh_kontext: np.ndarray) -> np.ndarray:
    """Nachbarrand-Verfahren: linken Rand des Neuen an den Nachbarn anschließen (Rest an den letzten 6 Spalten,
    senkrecht geglättet, über NAHT px ausgeblendet)."""
    rest = ndimage.gaussian_filter1d((kontext[:, -6:] - roh_kontext[:, -6:]).mean(axis=1), 6, axis=0)
    w = np.clip(1 - np.arange(neu.shape[1]) / NAHT, 0, 1) ** 1.5
    return neu + rest[:, None, :] * w[None, :, None]


def kantenhoehe(g: np.ndarray, x0: int, x1: int, y: int, suche: int = 10) -> int | None:
    """Zeile der stärksten waagrechten Kante „dunkel oben, hell unten“ zwischen x0 und x1 nahe y (geglättetes Grau):
    Oberkante eines Fachbodens vor der dunklen Rückwand, vergoldete Leiste unter der Tapete, Dielen unter der
    Fußleiste, Platte eines Möbels vor der Täfelung."""
    y0, y1 = max(1, y - suche), min(g.shape[0] - 2, y + suche)
    if y1 <= y0:
        return None
    w = ndimage.gaussian_filter(g[:, x0:x1], (1.2, 3))
    profil = np.diff(w, axis=0).mean(axis=1)
    return int(y0 + np.argmax(profil[y0:y1]) + 1)


def messen(r: Raum, abschnitt: str, stufe: int, bild: Image.Image) -> dict:
    """Lage der Prüfkanten gegen die Sollhöhen; `aus_raster`: Kanten weiter als TOLERANZ daneben, Papierrand."""
    g = np.asarray(bild.convert("L"), np.float32)
    punkte = {}
    for name, x0, x1, y in r.pruefpunkte(abschnitt, stufe):
        ist = kantenhoehe(g, x0, x1, y)
        punkte[name] = {"soll": y, "ist": ist, "abweichung": None if ist is None else ist - y}
    daneben = [n for n, p in punkte.items() if p["abweichung"] is None or abs(p["abweichung"]) > TOLERANZ]
    # Flächen, die eine Farbe tragen müssen (Samt der Vitrine über dem ganzen Raster): Anteil der Pixel, die blau sind
    rgb = np.asarray(bild.convert("RGB"), np.float32)
    flaechen = {}
    for name, (x0, y0, x1, y1), art in r.farbflaechen(abschnitt, stufe):
        teil = rgb[int(y0):int(y1), int(x0):int(x1)]
        treffer = (teil[..., 2] > teil[..., 0] + 25) if art == "blau" else np.ones(teil.shape[:2], bool)
        flaechen[name] = round(float(treffer.mean()), 3)
        if flaechen[name] < FARBFLAECHE_MIN:
            daneben.append(name)
    # Papierrand: Das Modell lässt die Wand an den Bildkanten manchmal in helles Papier auslaufen (Vignette).
    wand_ = g[60:200]
    rand = {"links": round(float(wand_[:, :8].mean() - wand_[:, 30:60].mean()), 1),
            "rechts": round(float(wand_[:, -8:].mean() - wand_[:, -60:-30].mean()), 1)}
    daneben += [f"Papierrand {s}" for s, v in rand.items() if abs(v) > PAPIERRAND_MAX]
    hsv = np.asarray(bild.resize((160, 90)).convert("HSV"), np.float32) / 255
    return {"kanten": punkte, "aus_raster": daneben, "papierrand": rand, "farbflaechen": flaechen,
            "saettigung": round(float(hsv[..., 1].mean()), 3), "helligkeit": round(float(hsv[..., 2].mean()) * 255, 1)}


def naht_sprung(links: Image.Image, rechts: Image.Image, rand: int = 60, band: int = 30) -> dict:
    """Wie sichtbar ist eine Naht? Zwei Werte:
    - `kante`: RGB-Abstand der Mittel der letzten 4 Spalten links und der ersten 4 rechts, je waagrechtem Band von 30
      Zeilen, gemittelt – eine harte Kante. Zum Vergleich derselbe Wert zwischen zwei 4er-Gruppen innerhalb des linken
      Bilds (`koernung`; das gezeichnete Damastmuster allein gibt 6–8).
    - `hell`: Helligkeitsunterschied (Grauwert) der beiden Randzonen (je `rand` Spalten über die ganze Höhe, nur Wand) –
      ein Ton- oder Lichtsprung der Fläche.
    Unauffällig (`ok`), wenn die Kante höchstens NAHT_KANTE_FAKTOR-mal so stark ist wie die Körnung und der Ton höchstens
    NAHT_HELL_MAX springt."""
    a = np.asarray(links.convert("RGB"), np.float32)
    b = np.asarray(rechts.convert("RGB"), np.float32)

    def je_band(p: np.ndarray, q: np.ndarray) -> np.ndarray:
        n = p.shape[0] // band
        pm = p[:n * band].reshape(n, band, -1, 3).mean(axis=(1, 2))
        qm = q[:n * band].reshape(n, band, -1, 3).mean(axis=(1, 2))
        return np.linalg.norm(pm - qm, axis=1)

    kante, koernung = je_band(a[:, -4:], b[:, :4]), je_band(a[:, -12:-8], a[:, -8:-4])
    # einzelne dunkle (oder helle) Spalte an der Grenze: Anteil der Zeilen, in denen eine der Spalten ±2 um die Naht
    # um mehr als 15 Grauwerte von ihren Nachbarn 3 px links und rechts abweicht (wie die Bildschirmprüfung in
    # packages/app/pruefung/grafik.pw.ts); das Mittel über Bänder sah eine 1-px-Linie nicht
    def spalten(g: np.ndarray, xs: range) -> float:
        return max(float((np.abs(g[:, x] - (g[:, x - 3] + g[:, x + 3]) / 2) > 15).mean()) for x in xs)

    spalte = spalten(np.concatenate([a[:, -8:], b[:, :8]], axis=1).mean(axis=2), range(6, 11))
    # Vergleich: dieselbe Größe innerhalb beider Ränder (das gezeichnete Muster allein gibt 0,2–0,5)
    spalte_innen = max(spalten(a[:, -60:-20].mean(axis=2), range(3, 37)), spalten(b[:, 20:60].mean(axis=2), range(3, 37)))
    w = {"kante": float(kante.mean()), "koernung": float(koernung.mean()),
         "hell": float(abs(a[:, -rand:].mean() - b[:, :rand].mean())), "spalte": spalte, "spalte_innen": spalte_innen}
    w = {k: round(v, 2) for k, v in w.items()}
    w["ok"] = bool(w["kante"] <= NAHT_KANTE_FAKTOR * w["koernung"] and w["hell"] <= NAHT_HELL_MAX
                   and w["spalte"] <= w["spalte_innen"] + NAHT_SPALTE_MAX)
    return w


# ================================================================ Befehle

def erzeugen(raum: str, stufe: int, abschnitt: str, seeds: list[int], neu: bool = False, basis: bool = False) -> None:
    r = RAEUME[raum]
    o = ordner(raum, stufe, abschnitt)
    gx, B = r.lage[abschnitt]
    if r.wand is not None:                       # Wandvorlage: Möbelblöcke auf die Wand an dieser Stelle
        assert r.moebel is not None
        wandstueck = wand_an(wand_kachel(raum, stufe), gx, B)
        leinwand = _flaechen_bild(r.moebel(abschnitt, stufe), (B, HOEHE), Image.fromarray(wandstueck.astype(np.uint8)))
        k, kontext = 0, None
        text = MOEBEL.format(raum=r.raum(stufe), inhalt=r.inhalt(abschnitt, stufe)) + VERWEIS
    else:                                        # Nachbarrand: links der Nachbar, rechts die Skizze
        assert r.skizze is not None
        kontext = kontext_bild(raum, stufe, abschnitt)
        k = 0 if kontext is None else r.kontext
        leinwand = Image.new("RGB", (k + B, HOEHE))
        if kontext is not None:
            leinwand.paste(kontext, (0, 0))
        skizze = Image.open(PAPIER / f"{r.skizze(abschnitt, stufe)}.png").convert("RGB").resize((B, HOEHE),
                                                                                                Image.LANCZOS)
        leinwand.paste(skizze, (k, 0))
        text = ((WEITER.format(raum=r.raum(stufe), inhalt=r.inhalt(abschnitt, stufe)) if kontext is not None else
                 SKIZZE + r.raum(stufe) + ". " + r.inhalt(abschnitt, stufe)) + " " + stil(r.farben(stufe)))
    groesse = arbeit(k + B)
    ref = o / "ref.png"
    leinwand.resize(groesse, Image.LANCZOS).save(ref)
    for seed in seeds:
        stem = f"b{seed}" if basis else f"s{seed}"
        roh = o / f"{stem}-roh.png"
        alt = json.loads((o / f"{stem}.json").read_text()) if (o / f"{stem}.json").exists() else {}
        if roh.exists() and not neu and alt.get("prompt") == text:
            dauer = alt.get("dauer", 0)          # Rohbild vorhanden: nur neu auswerten
            beim_malen = alt.get("wandvorlage_beim_malen") or (alt.get("wandvorlage") or {}).get("blob")
        else:
            dauer = _qwen(text, roh, groesse, seed, ref, basis=basis)
            beim_malen = None
        bild = np.asarray(Image.open(roh).convert("RGB").resize((k + B, HOEHE), Image.LANCZOS), np.float32)
        info: dict = {}
        if r.wand is not None:
            rnd = r.rand + NAHT
            erster = abschnitt == r.abschnitte[0][0]
            # Affiner Ausgleich auf die Vorlage (Wand und Blöcke; richten.py): Das Modell staucht einen 1000 px breiten
            # Abschnitt senkrecht um etwa 2,5 % (Gesims 9 px tiefer, Fußleiste 10 px höher als in der Vorlage)
            from richten import richten  # noqa: PLC0415
            gerichtet, werte = richten(leinwand, Image.open(roh))
            bild = np.asarray(gerichtet, np.float32)
            info["ausgleich"] = {"matrix": werte.get("ausgleich", {}).get("matrix"),
                                 "rest": werte.get("gerichtet", {}).get("rest"), "nieten": werte["nieten"]}
            maske = moebel_maske(r.moebel(abschnitt, stufe), (B, HOEHE))
            bild, info["farbe"] = farbe_uebertragen(bild, wandstueck, ([] if erster else [slice(0, rnd)]) +
                                                    [slice(B - rnd, B)], maske)
            fertig, info["schnitt"] = raender_einsetzen(bild, wandstueck, r.rand, links=not erster, moebel=maske)
            # Abseits der Möbel gilt überall die Wand der Vorlage: Das Modell malt die Wand im Innern eines Abschnitts
            # mit anderem Muster und Ton (Stufe 2: golden statt dunkel gezeichneter Damast), im Spiel als Stufe
            # sichtbar, auch wenn die Grenze selbst stimmt. Gemalt bleiben Möbel, Leuchter und ihr Kontaktschatten
            # (Blöcke um WAND_ABSTAND px erweitert, weich überblendet).
            weit = moebel_saum(r.moebel(abschnitt, stufe), fertig, wandstueck, r.boden)
            # Leuchter und Aufsätze (Giebel über der Tür, Zier auf dem Gesims, ragen über den Block der Skizze): In
            # ihrem Kasten bleibt nur, was sich in der Zeichnung deutlich von der Wand abhebt (sonst stand um die
            # Kristallleuchter ein hellerer Kasten); Schwelle LEUCHTER_ABSTAND im Grauwert, etwas erweitert, weich
            kasten = moebel_maske(r.gemalt(abschnitt, stufe), (B, HOEHE), 0, 0) > 0.5
            # ohne die Streifen der Pilaster (schmale hohe Blöcke): Das Modell malt dort Stümpfe, die Vorlage hat keine
            pilaster = [f for f in r.moebel(abschnitt, stufe) if max(q[0] for q in f[1]) - min(q[0] for q in f[1]) <= 24
                        and max(q[1] for q in f[1]) - min(q[1] for q in f[1]) > 300]
            oben = ((moebel_maske(aufsaetze(r.moebel(abschnitt, stufe), hoehe=75), (B, HOEHE), 0, 0) > 0.5)
                    & ~(moebel_maske(pilaster, (B, HOEHE), 6, 0) > 0.5))
            d = (fertig - wandstueck).mean(axis=2)
            d = d - ndimage.gaussian_filter(d, 12)            # nur Zeichnung, kein weicher Lichtschein
            unterschied = ndimage.binary_dilation(ndimage.gaussian_filter(np.abs(d), 1.5) > LEUCHTER_ABSTAND,
                                                  iterations=4)
            # Im oberen Ketten-Bereich (y < 84) nur echte scharfe Kontraste behalten, keinen hellen Nebel auf der Decke
            kette_oben = np.zeros_like(unterschied)
            kette_oben[:84, :] = ndimage.binary_dilation(ndimage.gaussian_filter(np.abs(d[:84, :]), 1.0) > 26, iterations=2)
            unterschied[:84, :] = kette_oben[:84, :]
            # Aufsätze nur, wenn sie am Möbel hängen (sonst blieben Flecken gemalter Tapete über der Tür stehen)
            # (nur Holz/Gold vor Tapete, d. h. ein deutlicher Farbunterschied der geglätteten Bilder, nicht versetztes Muster)
            farbe = np.abs(ndimage.gaussian_filter(fertig, (3, 3, 0)) - ndimage.gaussian_filter(wandstueck, (3, 3, 0)))
            holz = ndimage.binary_dilation(farbe.mean(axis=2) > AUFSATZ_FARBE, iterations=3)
            lab, _ = ndimage.label((unterschied & holz & oben) | (weit > 0.5))
            am_moebel = np.isin(lab, np.unique(lab[weit > 0.5])) & (lab > 0) & oben
            # sanftes Opening (2 statt 10), damit feine geschnitzte Giebel und Voluten über der Tür nicht abrasiert werden
            am_moebel = ndimage.binary_opening(am_moebel, iterations=2)
            leuchter = (unterschied & kasten) | am_moebel
            weit = np.maximum(weit, ndimage.gaussian_filter(leuchter.astype(np.float32), 2))[..., None]
            fertig = wandstueck * (1 - weit) + fertig * weit
        elif kontext is not None:
            kt = np.asarray(kontext, np.float32)
            bild, info["versatz"] = ausrichten(bild, np.pad(kt, ((0, 0), (0, B), (0, 0))), slice(0, k))
            bild, info["farbe"] = farbe_uebertragen(bild, np.pad(kt, ((0, 0), (0, B), (0, 0))),
                                                    [slice(k - r.rand, k - 4)], glaette=60)
            # (glaette 60: Im Nachbarrand stehen Möbel und Bilder; ein Faktor je 12 Zeilen zeichnete Querstreifen)
            fertig = angleichen(bild[:, k:], kt, bild[:, :k])
        else:
            fertig = bild
        ergebnis = Image.fromarray(np.clip(fertig, 0, 255).astype(np.uint8))
        ergebnis.save(o / f"{stem}.png")
        meta = {"raum": raum, "stufe": stufe, "abschnitt": abschnitt, "seed": seed, "stem": stem,
                "verfahren": "wandvorlage" if r.wand is not None else "nachbarrand",
                "wandvorlage": None if r.wand is None else {
                    "datei": f"werkzeuge/raeume/vorlagen/{raum}-wand-{stufe}.webp",
                    "blob": blob_sha1(VORLAGEN / f"{raum}-wand-{stufe}.webp"), "x": gx},
                **({"wandvorlage_beim_malen": beim_malen} if beim_malen and r.wand is not None and beim_malen !=
                   blob_sha1(VORLAGEN / f"{raum}-wand-{stufe}.webp") else {}),
                "kontext": None if kontext is None else {"px": k},
                "arbeitsgroesse": list(groesse), "stil": GEWAEHLT, "modell": qwen.MODELL_BASIS if basis else qwen.MODELL_TURBO,
                "prompt": text, "dauer": round(dauer, 1), "werkzeug": WERKZEUG, **info,
                "messung": messen(r, abschnitt, stufe, ergebnis)}
        if kontext is not None:
            meta["messung"]["naht"] = naht_sprung(kontext, ergebnis, r.rand)
        (o / f"{stem}.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n")
        m = meta["messung"]
        print(f"{raum}-{stufe} {abschnitt} {stem}: {dauer:.0f} s · Ausgleich {info.get('ausgleich', {}).get('nieten')} · "
              f"Farbe {info.get('farbe', {}).get('faktor_mittel')} · daneben {m['aus_raster']} · "
              f"Sättigung {m['saettigung']} · Helligkeit {m['helligkeit']}", flush=True)


def bogen(raum: str, stufe: int, abschnitt: str) -> Path:
    """Kandidaten (je zwei nebeneinander, halbe Größe) mit Sollhöhen (cyan) und gefundenen Kanten (rot)."""
    r = RAEUME[raum]
    o = ordner(raum, stufe, abschnitt)
    teile = []
    for js in sorted(o.glob("s*.json")):
        meta = json.loads(js.read_text())
        g = Image.open(js.with_suffix(".png")).convert("RGB")
        d = ImageDraw.Draw(g)
        for name, x0, x1, y in r.pruefpunkte(abschnitt, stufe):
            ist = meta["messung"]["kanten"][name]["ist"]
            d.line([(x0, y), (x1, y)], fill=(0, 220, 220), width=1)
            if ist is not None:
                d.line([(x0, ist), (x0 + 20, ist)], fill=(230, 0, 0), width=2)
        d.rectangle([0, 0, 700, 24], fill=(255, 255, 255))
        d.text((6, 6), f"{meta['stem']}: daneben {meta['messung']['aus_raster']}", fill=(0, 0, 0))
        teile.append(g.resize((g.width // 2, HOEHE // 2)))
    w, h = max(t.width for t in teile), max(t.height for t in teile)
    blatt = Image.new("RGB", (2 * w, h * ((len(teile) + 1) // 2)), (255, 255, 255))
    for i, t in enumerate(teile):
        blatt.paste(t, ((i % 2) * w, (i // 2) * h))
    PROBEBILDER.mkdir(parents=True, exist_ok=True)
    ziel = PROBEBILDER / f"abschnitte-{raum}-{stufe}-{abschnitt}.jpg"
    blatt.save(ziel, quality=85)
    print(ziel)
    return ziel


def waehlen(raum: str, stufe: int, paare: list[str]) -> None:
    a = auswahl(raum, stufe)
    for p in paare:
        k, _, stem = p.partition("=")
        if not (ordner(raum, stufe, k) / f"{stem}.png").exists():
            raise SystemExit(f"{k}: {stem} fehlt")
        a[k] = stem
    (ordner(raum, stufe) / "auswahl.json").write_text(json.dumps(a, ensure_ascii=False, indent=2) + "\n")
    print(a)


def kette(raum: str, stufe: int, mit_probe: bool = False) -> list[tuple[str, Image.Image]]:
    r = RAEUME[raum]
    a = auswahl(raum, stufe)
    return [(n, abschnitt_bild(raum, stufe, n)) for n, _, _ in r.abschnitte
            if (mit_probe or n not in r.nur_probe) and n in a]


def naehte(raum: str, stufe: int) -> dict:
    """Gewählte Abschnitte aneinanderreihen: Panorama, Nahtbogen in voller Auflösung (je Naht 240 px links und rechts),
    Messwerte je Naht; mit gewählter Anbau-Probe auch deren Naht."""
    teile = kette(raum, stufe, mit_probe=True)
    werte = {}
    streifen = []
    for (na, a), (nb, b) in zip(teile, teile[1:]):
        werte[f"{na}|{nb}"] = naht_sprung(a, b, RAEUME[raum].rand)
        s = Image.new("RGB", (480, HOEHE))
        s.paste(a.crop((a.width - 240, 0, a.width, HOEHE)), (0, 0))
        s.paste(b.crop((0, 0, 240, HOEHE)), (240, 0))
        d = ImageDraw.Draw(s)
        d.line([(240, 0), (240, 10)], fill=(0, 220, 0), width=2)
        d.line([(240, HOEHE - 10), (240, HOEHE)], fill=(0, 220, 0), width=2)
        d.rectangle([0, 0, 330, 18], fill=(255, 255, 255))
        d.text((4, 4), f"{na} | {nb}: Kante {werte[f'{na}|{nb}']['kante']} (Körnung {werte[f'{na}|{nb}']['koernung']}), hell {werte[f'{na}|{nb}']['hell']}", fill=(0, 0, 0))
        streifen.append(s)
    PROBEBILDER.mkdir(parents=True, exist_ok=True)
    if streifen:
        blatt = Image.new("RGB", (len(streifen) * 490 - 10, HOEHE), (255, 255, 255))
        for i, s in enumerate(streifen):
            blatt.paste(s, (i * 490, 0))
        blatt.save(PROBEBILDER / f"abschnitte-{raum}-{stufe}-naehte.png")
    gesamt = Image.new("RGB", (sum(b.width for _, b in teile), HOEHE))
    x = 0
    for _, b in teile:
        gesamt.paste(b, (x, 0))
        x += b.width
    gesamt.save(PROBEBILDER / f"abschnitte-{raum}-{stufe}-panorama.jpg", quality=90)
    (ordner(raum, stufe) / "naehte.json").write_text(json.dumps(werte, ensure_ascii=False, indent=2) + "\n")
    for k_, v in werte.items():
        print(f"{raum}-{stufe} {k_}: {v}")
    return werte


def liefern(raum: str, stufe: int, quali: int = 82, nur: list[str] | None = None) -> None:
    """Gewählte Abschnitte als WebP mit Herkunft in die App; Manifest nur für diese Schlüssel (andere Sitzungen liefern
    gleichzeitig). Die Platzhalter-Skizze bleibt liegen, bis `platzhalter.py` und das Manifest aufgeräumt sind.
    `nur`: nur diese Abschnitte (die übrigen bleiben, wie sie geliefert sind; Nähte dann mit `pruefen.py --naehte`)."""
    sys.path.insert(0, str(WURZEL / "packages" / "app" / "werkzeuge"))
    import raumbilder  # noqa: PLC0415
    r = RAEUME[raum]
    a = auswahl(raum, stufe)
    manifest = APP_BILDER / "manifest.json"
    daten = json.loads(manifest.read_text())
    np_ = ordner(raum, stufe) / "naehte.json"
    naht = json.loads(np_.read_text()) if np_.exists() else {}
    for n, _, _ in r.abschnitte:
        if n in r.nur_probe or (nur is not None and n not in nur):
            continue
        k = r.schluessel(n, stufe)
        meta = json.loads((ordner(raum, stufe, n) / f"{a[n]}.json").read_text())
        ziel = APP_BILDER / f"{k}.webp"
        ziel.parent.mkdir(parents=True, exist_ok=True)
        abschnitt_bild(raum, stufe, n).save(ziel, quality=quali, method=6)
        herkunft_schreiben(ziel, {**meta, "naehte": {kk: v for kk, v in naht.items() if n in kk.split("|")},
                                  "geliefert": time.strftime("%Y-%m-%d %H:%M"), "webp_qualitaet": quali})
        e = raumbilder.eintrag(ziel)
        e["quelle"] = f"{WERKZEUG}: {raum}-{stufe} {n} {a[n]}"
        daten[k] = e
        print(f"{k}: {ziel.stat().st_size // 1024} KB")
    manifest.write_text(json.dumps(dict(sorted(daten.items())), indent=2, ensure_ascii=False) + "\n")


if __name__ == "__main__":
    befehl, *rest = [a for a in sys.argv[1:] if not a.startswith("--")]
    seeds_arg = next((a.split("=", 1)[1] for a in sys.argv if a.startswith("--seeds=")), "3,4,5,6")
    seeds_ = [int(s) for s in seeds_arg.split(",")]
    if befehl == "wand":
        wand(rest[0], int(rest[1]), seeds_)
    elif befehl == "wand-waehlen":
        wand_waehlen(rest[0], int(rest[1]), rest[2])
    elif befehl == "erzeugen":
        erzeugen(rest[0], int(rest[1]), rest[2], seeds_, "--neu" in sys.argv, "--basis" in sys.argv)
    elif befehl == "bogen":
        bogen(rest[0], int(rest[1]), rest[2])
    elif befehl == "waehlen":
        waehlen(rest[0], int(rest[1]), rest[2:])
    elif befehl == "naehte":
        naehte(rest[0], int(rest[1]))
    elif befehl == "liefern":
        nur_ = next((a.split("=", 1)[1].split(",") for a in sys.argv if a.startswith("--nur=")), None)
        liefern(rest[0], int(rest[1]), nur=nur_)
    else:
        raise SystemExit(__doc__)
