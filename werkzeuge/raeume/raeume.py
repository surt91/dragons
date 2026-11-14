"""Raumbeschreibungen als Daten → export/<raum>.json (Struktur nach prototypen/spikes/raumansicht/raeume.js).

Koordinaten sind Bühnenpixel (1600 × 900, Panoramen breiter), Ursprung oben links. Ein Objekt steht mit seinem
**Fußpunkt** (unterster Punkt der Silhouette, `fuss` im Bildmanifest) auf dem Anker (x, y). Größen gibt es in
**Welteinheiten (E)** der Drachen: 200 E ≈ 1 m, ein erwachsener Glutdrache ist ≈ 600 E lang, ein Mensch ≈ 340 E
groß. Jeder Anker trägt `massstab` = Bühnenpixel je E an seiner Stelle; Anzeigehöhe = Welthöhe × massstab. So
wirken Drachen, Figuren und Requisiten in allen Räumen gleich groß. `tiefe` beschreibt den Maßstab für frei
platzierte Dinge auf dem Boden (linear in y zwischen zwei Bezugspunkten).

Aufruf: python3 -I werkzeuge/raeume/raeume.py   (nach aufbereiten.py und insitu.py ausschneiden)
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from bausteine import EXPORT  # noqa: E402
from layout import BRUTHAUS_GEMESSEN, HAENDLERHOF_KOPPEL, MENSCH, STALL_FRONT_GEMESSEN, STALL_FRONT_MASSE, stall_front_anker  # noqa: E402

WELT = {
    "einheit": "Welteinheit (E) des Drachen-Renderers (DrachenRenderer.bild: massstab = Pixel je E)",
    "e_je_meter": 200,
    "bezug": "erwachsener Glutdrache ≈ 600 E lang (Rumpf, Hals, Schwanz), Mensch ≈ 340 E, Tischhöhe ≈ 180 E",
}


DARSTELLUNG = {
    "reihenfolge": "Anker nach z aufsteigend zeichnen (z = ebene · 10000 + Fuß-y; vorn steht vor hinten). Je Objekt "
                   "zuerst die Schatten-Ebene multiplizieren, dann die Objekt-Ebene darüberlegen. Der Schatten eines "
                   "vorderen Objekts darf ein hinteres abdunkeln.",
    "ebenen": "ebenen[sprite] = {bild, schatten: {datei, x, y, b, h (Bruchteile der Sprite-Größe), blend}}; In-situ-"
              "Anker: anker.insitu = {bild: {datei, x, y, b, h}, schatten: {datei, x, y, b, h, blend}} in "
              "Bühnenpixeln. Schatten-Bild: Weiß = unverändert, blend 'multiply'.",
    "masken": "Prioritätsmasken: Hintergrund im Polygon erneut über alle Objekte der Ebene ≥ 2 legen, deren Fuß-y "
              "kleiner als maske.z ist.",
    "groesse": "Anzeigehöhe = welt.h × anker.massstab (bzw. Breite = welt.b × massstab; Gebäude: anker.b je Stufe). "
               "Fußpunkt des Sprites (bilder[…].fuss) auf (anker.x, anker.y).",
    "drachen": "Drachen und Eier aus dem Renderer mit massstab = anker.massstab; Schatten wie ebenen.schatten_faktor "
               "(Schlag + Kontakt, Deckung des Schlagschattens × 0,75, Kontaktbreite 0,62 × Bildbreite).",
}


def rechteck(x0: float, y0: float, x1: float, y1: float) -> list[list[float]]:
    return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]


def tiefe(y1: float, m1: float, y2: float, m2: float):
    """Maßstab am Boden linear in y: (y1, m1) hinten, (y2, m2) vorn."""
    def m(y: float) -> float:
        return round(m1 + (y - y1) * (m2 - m1) / (y2 - y1), 3)
    m.daten = {"y": [y1, y2], "massstab": [m1, m2]}  # type: ignore[attr-defined]
    return m


# ---------------------------------------------------------------- Licht je Raum
# schlag: projizierter Schlagschatten aus der Sprite-Silhouette (wie spiel.js im Spike): am Fußpunkt um
#   `stauchung` gestaucht, um `scher` Grad geschert, `weich` px weichgezeichnet, mit `deckung` multiplikativ in
#   `farbe`; hinten=true → Schatten fällt nach hinten (auf dem Bildschirm nach oben), sonst nach vorn (nach unten).
#   Positive Scherung = Schatten nach rechts.
# kontakt: weiche Ellipse unter der Standfläche (Breite w × Standfläche, Höhe h × Breite).
# angleichung: Farbfilter für Sprites (CSS: saturate, sepia, contrast, brightness).
# overlay: gemeinsames Licht über allem (radial, Position normiert) und Vignette.
SCHATTENFARBE = [70, 40, 16]
ANGLEICHUNG = {"saettigung": 0.92, "sepia": 0.08, "kontrast": 0.97, "helligkeit": 1.0}
ANGLEICHUNG_DRACHE = {"saettigung": 0.9, "sepia": 0.12, "kontrast": 0.95, "helligkeit": 0.97}

LICHT = {
    "hof": {"quelle": "Sonne oben links", "schlag": {"stauchung": 0.38, "scher": 48, "weich": 3, "deckung": 0.38,
                                                     "hinten": True, "farbe": [40, 50, 20]},
            "kontakt": {"w": 0.95, "h": 0.42, "dx": 0.08, "dy": -0.1, "deckung": 0.4},
            "angleichung": ANGLEICHUNG, "overlay": {"x": 0.1, "y": 0.0, "farbe": [255, 232, 180], "staerke": 0.14,
                                                    "vignette": 0.25}},
    "labor": {"quelle": "Fenster in der Rückwand – Schatten fallen nach vorn rechts",
              "schlag": {"stauchung": 0.18, "scher": 60, "weich": 3, "deckung": 0.5, "hinten": False,
                         "farbe": SCHATTENFARBE},
              "kontakt": {"w": 0.95, "h": 0.15, "dx": 0.03, "dy": -0.02, "deckung": 0.6},
              "angleichung": ANGLEICHUNG, "overlay": {"x": 0.3, "y": 0.2, "farbe": [255, 228, 170], "staerke": 0.16,
                                                      "vignette": 0.35}},
    "stall": {"quelle": "von vorn links – Schatten fallen nach hinten rechts",
              "schlag": {"stauchung": 0.4, "scher": 55, "weich": 3.5, "deckung": 0.4, "hinten": True,
                         "farbe": SCHATTENFARBE},
              "kontakt": {"w": 0.85, "h": 0.16, "dx": 0.03, "dy": -0.01, "deckung": 0.55},
              "angleichung": ANGLEICHUNG, "overlay": {"x": 0.12, "y": 0.0, "farbe": [255, 228, 170],
                                                      "staerke": 0.2, "vignette": 0.35}},
}


# ---------------------------------------------------------------- Requisiten (Sprites mit Weltgröße)
# welt: Höhe `h` oder Breite `b` in E (bei Varianten für die Grundfassung; die übrigen behalten die Breite, außer
# `je_variante` ist gesetzt).
REQUISITEN: dict[str, dict] = {
    "messstand": {"sprite": "labor/messstand", "welt": {"h": 300}, "text": "Messstand"},
    "pigmentprisma": {"sprite": "labor/pigmentprisma", "welt": {"h": 150}, "text": "Pigmentprisma"},
    "blutprobenkasten": {"sprite": "labor/blutprobenkasten", "welt": {"h": 100}, "text": "Blutprobenkasten"},
    "erbfolgeAbakus": {"sprite": "labor/erbfolgeAbakus", "welt": {"h": 140}, "text": "Erbfolge-Abakus"},
}

FIGUREN = {
    # Personal aus packages/kern/src/spiel/daten/wirtschaft.ts (STALLBURSCHE, PERSONAL_KANDIDATEN)
    "jost": {"name": "Stallbursche Jost", "kern": "stallbursche", "welt": {"h": 330}},
    "rudi": {"name": "Talentspäher Rudi (Anfänger)", "kern": "talentspaeher-rudi", "welt": {"h": 345}},
    "marga": {"name": "Talentspäherin Marga (Expertin)", "kern": "talentspaeherin-marga", "welt": {"h": 335}},
    "hella": {"name": "Tierärztin Hella (Gesellin)", "kern": "tieraerztin-hella", "welt": {"h": 335}},
    "ammerland": {"name": "Schau-Handlerin Ammerland", "kern": "handlerin-ammerland", "welt": {"h": 340}},
    "wendel": {"name": "Flugjockey Wendel", "kern": "flugjockey-wendel", "welt": {"h": 315}},
    "drachenhaendler": {"name": "Drachenhändler", "kern": None, "welt": {"h": 360}},
    "geraetehaendler": {"name": "Feinmechaniker (Gerätehändler)", "kern": None, "welt": {"h": 330}},
    "haendlerin": {"name": "Drachenhändlerin Rieke", "kern": None, "welt": {"h": 340}},
}

RAEUME: dict[str, dict] = {}

# ================================================================ Labor
# Stellplätze des Slice (GERAETE in wirtschaft.ts): Blutprobenkasten, Pigmentprisma, Erbfolge-Abakus auf den
# Tischen, Messstand am Boden; Wissenschaftler an festen Plätzen (Tierärztin Mitte, Talentspäher rechts).
# Zwei weitere Plätze bleiben für spätere Geräte frei. Die Schierlampe steht im Bruthaus.
_L1 = tiefe(665, 0.89, 880, 1.19)
_L2 = tiefe(662, 0.84, 880, 1.15)
_L3 = tiefe(775, 0.61, 890, 0.75)


def _labor_anker(tisch_y, tisch_m, boden, plaetze):
    a = {}
    for aid, (x, y, art) in plaetze.items():
        if art == "tisch":
            a[aid] = {"x": x, "y": tisch_y, "massstab": tisch_m, "ebene": 2, "flaeche": "tisch"}
        else:
            a[aid] = {"x": x, "y": y, "massstab": boden(y), "ebene": 3, "flaeche": "boden"}
    return a


def _labor_zuordnung(a):
    """Welche Requisite bzw. Figur gehört auf welchen Anker."""
    for aid, a_ in a.items():
        if aid in REQUISITEN:
            a_.update(art="geraet", requisite=aid)
        elif aid == "wissenschaftler-tieraerztin":
            a_.update(art="figur", figuren=["hella"])
        elif aid == "wissenschaftler-talentspaeher":
            a_.update(art="figur", figuren=["rudi", "marga"])
        else:
            a_.update(art="frei")
    return a


_LABOR_PLAETZE = {
    1: dict(blutprobenkasten=(232, 0, "tisch"), pigmentprisma=(565, 0, "tisch"), **{"frei-tisch": (1045, 0, "tisch")},
            erbfolgeAbakus=(1350, 0, "tisch"), messstand=(215, 805, "boden"),
            **{"wissenschaftler-tieraerztin": (801, 842, "boden"), "frei-boden": (1150, 870, "boden"),
               "wissenschaftler-talentspaeher": (1432, 852, "boden")}),
    2: dict(blutprobenkasten=(252, 0, "tisch"), pigmentprisma=(570, 0, "tisch"), **{"frei-tisch": (1045, 0, "tisch")},
            erbfolgeAbakus=(1330, 0, "tisch"), messstand=(220, 808, "boden"),
            **{"wissenschaftler-tieraerztin": (801, 845, "boden"), "frei-boden": (1150, 872, "boden"),
               "wissenschaftler-talentspaeher": (1432, 855, "boden")}),
    3: dict(blutprobenkasten=(300, 0, "tisch"), pigmentprisma=(590, 0, "tisch"), **{"frei-tisch": (1010, 0, "tisch")},
            erbfolgeAbakus=(1320, 0, "tisch"), messstand=(250, 862, "boden"),
            **{"wissenschaftler-tieraerztin": (800, 870, "boden"), "frei-boden": (1150, 885, "boden"),
               "wissenschaftler-talentspaeher": (1450, 878, "boden")}),
}

RAEUME["labor"] = {
    "titel": "Labor",
    "kern": "stand.geraete, GERAETE[g].stellplaetze, gebaeudeInfo(stand, 'labor'), stand.personal",
    "licht": LICHT["labor"],
    "hintergruende": {
        "1": {"bild": "labor/labor-1", "name": "Laborkammer", "weltmassstab": 0.89, "tiefe": _L1.daten,
              "bezug": "Tischhöhe 0,9 m (180 E) = 160 px an der Tischvorderkante; Dielenbreite vorn/hinten 1,33",
              "anker": _labor_zuordnung(_labor_anker(482, 0.89, _L1, _LABOR_PLAETZE[1])),
              "hotspots": [{"id": "regal", "punkte": rechteck(125, 120, 330, 320), "text": "Archivregal – Stammbaum",
                            "aktion": "stammbaum"}],
              "masken": []},
        "2": {"bild": "labor/labor-2", "name": "Werkstatt", "weltmassstab": 0.84, "tiefe": _L2.daten,
              "bezug": "Tischhöhe 0,9 m = 152 px an der Tischvorderkante",
              "anker": _labor_zuordnung(_labor_anker(495, 0.84, _L2, _LABOR_PLAETZE[2])),
              "hotspots": [
                  {"id": "regal", "punkte": rechteck(130, 95, 330, 470), "text": "Archivregal – Stammbaum",
                   "aktion": "stammbaum"},
                  {"id": "tafel", "punkte": rechteck(610, 150, 985, 425), "text": "Tafel – Prognose",
                   "aktion": "prognose"}],
              "masken": []},
        "3": {"bild": "labor/labor-3", "name": "Turmlabor", "weltmassstab": 0.61, "tiefe": _L3.daten,
              "bezug": "Tischhöhe 0,9 m = 110 px an der Tischvorderkante (größerer Raum, weiter weg)",
              "anker": _labor_zuordnung(_labor_anker(640, 0.61, _L3, _LABOR_PLAETZE[3])),
              "hotspots": [
                  {"id": "regal", "punkte": rechteck(235, 330, 385, 600), "text": "Archivregal – Stammbaum",
                   "aktion": "stammbaum"},
                  {"id": "tafel", "punkte": rechteck(650, 345, 962, 580), "text": "Tafel – Prognose",
                   "aktion": "prognose"},
                  {"id": "galerie", "punkte": [[0, 60], [230, 60], [230, 760], [0, 760]],
                   "text": "Wendeltreppe zur Galerie (weitere Stellplätze, später)", "aktion": "galerie"}],
              "masken": []},
    },
    "requisiten": {k: REQUISITEN[k] for k in ("messstand", "pigmentprisma", "blutprobenkasten", "erbfolgeAbakus")},
}
for _hg in RAEUME["labor"]["hintergruende"].values():
    _hg["hotspots"].append({"id": "ausgang", "punkte": rechteck(0, 872, 1600, 900), "text": "Hinaus auf den Hof",
                            "aktion": "hof"})

# Verfahren A (in situ) für die festen Labor-Stellplätze: Beschreibung für den Prompt
INSITU = {
    "labor": {
        "blutprobenkasten": {"desc": "a blood sample case: an open wooden box with brass corners and a dark red "
                             "velvet lining holding a row of small glass vials with dark red liquid",
                             "kurz": "open blood sample case with the vials"},
        "pigmentprisma": {"desc": "a pigment prism: a clear crystal prism held in an ornate brass stand on a small "
                          "wooden base, splitting a beam of light into a fan of rainbow colours",
                          "kurz": "crystal prism on its brass stand"},
        "erbfolgeAbakus": {"desc": "an inheritance abacus: an upright wooden abacus frame with five rows of "
                           "coloured glass beads and small brass labels, standing on a wooden base",
                           "kurz": "wooden abacus"},
        "messstand": {"desc": "a measuring station for dragons: a brass platform scale with a big round dial next to "
                      "a tall wooden measuring pole with painted markings", "kurz": "brass scale with the pole"},
        "wissenschaftler-tieraerztin": {"figur": "hella", "desc": "a friendly veterinarian woman in her forties in a "
                                        "practical brown dress with a leather apron, holding a leather medicine bag",
                                        "kurz": "veterinarian woman"},
        "wissenschaftler-talentspaeher": {"figur": "rudi", "desc": "a young talent scout in a green waistcoat over a "
                                          "white shirt and a flat cap, holding a notebook",
                                          "kurz": "young talent scout"},
    },
}



# ================================================================ weitere Lichtarten
LICHT.update({
    "bruthaus": {"quelle": "Fenster links, dazu das Feuer in der Mitte – Schatten nach hinten rechts",
                 "schlag": {"stauchung": 0.35, "scher": 50, "weich": 4, "deckung": 0.38, "hinten": True,
                            "farbe": SCHATTENFARBE},
                 "kontakt": {"w": 0.9, "h": 0.22, "dx": 0.02, "dy": -0.02, "deckung": 0.55},
                 "angleichung": ANGLEICHUNG, "overlay": {"x": 0.08, "y": 0.3, "farbe": [255, 225, 170],
                                                         "staerke": 0.12, "vignette": 0.4}},
    "kontor": {"quelle": "Fenster in der Rückwand – Schatten fallen nach vorn rechts",
               "schlag": {"stauchung": 0.16, "scher": 55, "weich": 2.5, "deckung": 0.45, "hinten": False,
                          "farbe": SCHATTENFARBE},
               "kontakt": {"w": 0.95, "h": 0.16, "dx": 0.03, "dy": -0.02, "deckung": 0.55},
               "angleichung": ANGLEICHUNG, "overlay": {"x": 0.42, "y": 0.25, "farbe": [255, 232, 180],
                                                       "staerke": 0.14, "vignette": 0.35}},
    "box": {"quelle": "kleines Fenster in der Rückwand – Schatten fallen nach vorn, leicht nach rechts",
            "schlag": {"stauchung": 0.22, "scher": 25, "weich": 4, "deckung": 0.4, "hinten": False,
                       "farbe": SCHATTENFARBE},
            "kontakt": {"w": 0.9, "h": 0.18, "dx": 0.0, "dy": -0.01, "deckung": 0.6},
            "angleichung": ANGLEICHUNG, "overlay": {"x": 0.5, "y": 0.25, "farbe": [255, 228, 170],
                                                    "staerke": 0.14, "vignette": 0.4}},
    "stadt": {"quelle": "Sonne oben links – Schatten fallen nach hinten rechts",
              "schlag": {"stauchung": 0.3, "scher": 60, "weich": 3, "deckung": 0.4, "hinten": True,
                         "farbe": [60, 45, 25]},
              "kontakt": {"w": 0.9, "h": 0.2, "dx": 0.03, "dy": -0.01, "deckung": 0.5},
              "angleichung": ANGLEICHUNG, "overlay": {"x": 0.05, "y": 0.0, "farbe": [255, 236, 190],
                                                      "staerke": 0.12, "vignette": 0.2}},
    # Gegenstände an der Wand (Aushänge, Schiefertafel, Abreißkalender, Thermometer): versetzter weicher Schatten
    "wand": {"quelle": "Licht von vorn oben links – Schatten leicht nach rechts unten auf die Wand",
             "wand": {"dx": 5, "dy": 7, "weich": 4, "deckung": 0.42, "farbe": [60, 40, 20]}},
})

REQUISITEN.update({
    # Bruthaus
    "nest": {"sprite": "bruthaus/nest", "welt": {"b": 220}, "text": "Nest",
             "ei_versatz": [0.0, -0.32], "hinweis": "ei_versatz: Fußpunkt des Eis relativ zum Nest-Fuß, in "
             "Nesthöhen (x, y); Ei-Welthöhe 70 E"},
    "feuerbecken": {"varianten": {"schwach": "bruthaus/feuerbecken-schwach", "mittel": "bruthaus/feuerbecken-mittel",
                                  "stark": "bruthaus/feuerbecken-stark"}, "welt": {"b": 300},
                    "temperatur": {"schwach": [26, 28.9], "mittel": [29, 31.9], "stark": [32, 36]},
                    "feuerlicht": {"schwach": 0.06, "mittel": 0.14, "stark": 0.24},
                    "text": "Feuerbecken – Flammen folgen der Bruttemperatur (Bereiche wie BRUT.brutdauer)"},
    "ofen": {"varianten": {"schwach": "bruthaus/ofen-schwach", "mittel": "bruthaus/ofen-mittel",
                           "stark": "bruthaus/ofen-stark"}, "welt": {"h": 300},
             "temperatur": {"schwach": [26, 28.9], "mittel": [29, 31.9], "stark": [32, 36]},
             "feuerlicht": {"schwach": 0.06, "mittel": 0.14, "stark": 0.24},
             "text": "Brutofen (Brutgewölbe) – Flammen folgen der Bruttemperatur"},
    "thermometer": {"sprite": "bruthaus/thermometer", "welt": {"h": 240}, "schatten": False,
                    "text": "Thermometer – Bruttemperatur"},
    "schierlampe": {"sprite": "bruthaus/schierlampe", "welt": {"h": 150}, "text": "Schierlampe"},
    # Kontor
    "post": {"varianten": {"wenig": "kontor/post-wenig", "mittel": "kontor/post-mittel", "viel": "kontor/post-viel"},
             "welt": {"b": 75}, "stufen_briefe": {"wenig": [1, 2], "mittel": [3, 7], "viel": [8, 999]},
             "text": "Poststapel – Höhe nach ungelesenen Briefen"},
    "pokal": {"varianten": {"gold": "kontor/pokal-gold", "silber": "kontor/pokal-silber",
                            "bronze": "kontor/pokal-bronze"}, "welt": {"h": 70},
              "welt_varianten": {"gold": {"h": 70}, "silber": {"h": 62}, "bronze": {"h": 56}}, "text": "Pokal"},
    "rosette": {"varianten": {"blau": "kontor/rosette-blau", "rot": "kontor/rosette-rot", "gelb": "kontor/rosette-gelb"},
                "welt": {"h": 60}, "schatten": False, "text": "Rosette (1. blau, 2. rot, 3. gelb)"},
    "kalender": {"sprite": "kontor/kalender", "welt": {"h": 140}, "schatten": False, "text": "Wandkalender (Ersatz, falls der gemalte "
                 "nicht genügt)"},
    # Boxansicht
    "trog": {"varianten": {f: f"gemeinsam/trog-{f}" for f in ("leer", "hammel", "fisch", "kohle", "erz", "beeren")},
             "welt": {"b": 190}, "text": "Trog mit dem Futter laut Plan (planVon)"},
    "buerste": {"sprite": "box/buerste", "welt": {"b": 70}, "text": "Bürste – Pflegen"},
    "spielzeug": {"sprite": "box/spielzeug", "welt": {"b": 90}, "text": "Spielzeug – Spielen"},
    "leckerbissen": {"sprite": "box/leckerbissen", "welt": {"b": 80}, "text": "Leckerbissen – Lieblingsfutter, "
                     "Bindung"},
    "sattel": {"sprite": "box/sattel", "welt": {"h": 210}, "text": "Sattel – Selbst trainieren"},
})

# ================================================================ Gestütsübersicht (Hof)
# Bauplätze aus dem Spike (Farbsegmentierung Erde gegen Gras: Mitte und vorderste Ecke); alle vier Jahreszeiten
# sind deckungsgleich, ein Satz Anker gilt für alle. Gebäude sind Sprites mit fester Anzeigebreite je Stufe
# (Kartenmaßstab); Drachen und Figuren nutzen den Weltmaßstab (Gebäude etwa maßstäblich: Holzstall ≈ 15 m).
_PLAETZE = {
    "kontor": {"mitte": [572, 499], "unten": [568, 586]},
    "stall": {"mitte": [1029, 552], "unten": [1029, 639]},
    "labor": {"mitte": [482, 300], "unten": [468, 364]},
    "bruthaus": {"mitte": [1029, 259], "unten": [1034, 324]},
    # Sonnenwiese auf dem hinteren Platz am Wegende (dort verdeckt kein großes Gebäude die Ruheständler)
    "sonnenwiese": {"mitte": [752, 182], "unten": [767, 259]},
    "frei": {"mitte": [1173, 385], "unten": [1178, 456]},
}
_GEBAEUDE_B = {"stall": [250, 290, 345], "labor": [215, 265, 300], "bruthaus": [190, 225, 275],
               "kontor": [225, 250, 285], "sonnenwiese": [250, 272]}
_HOF_M = 0.09


def _auf_platz(platz: str, anteil: float = 0.3) -> list[int]:
    m, u = _PLAETZE[platz]["mitte"], _PLAETZE[platz]["unten"]
    return [round(u[0] + (m[0] - u[0]) * anteil), round(u[1] + (m[1] - u[1]) * anteil)]


def _hof_anker() -> dict:
    a: dict = {}
    for g, breiten in _GEBAEUDE_B.items():
        x, y = _auf_platz(g, 0.3) if g != "sonnenwiese" else (771, 277)
        a[f"gebaeude-{g}"] = {"x": x, "y": y, "ebene": 2, "art": "gebaeude", "requisite": g,
                              "b": {str(i + 1): b for i, b in enumerate(breiten)}, "massstab": _HOF_M}
    for platz, d in _PLAETZE.items():
        if platz == "sonnenwiese":
            continue
        a[f"bauplatz-{platz}"] = {"x": d["mitte"][0] + 10, "y": d["mitte"][1] + 22, "ebene": 2, "art": "bauplatz",
                                  "requisite": "bauplatz", "b": 92, "massstab": _HOF_M}
    # Ruheständler liegen auf der Sonnenwiese (Stufe 1: 2 Plätze, Stufe 2: 4)
    for i, (x, y) in enumerate([(704, 197), (807, 209), (751, 165), (729, 237)], start=1):
        a[f"ruhe-{i}"] = {"x": x, "y": y, "ebene": 2, "art": "drache", "pose": "liegend", "stufeAb": 1 if i <= 2 else 2,
                          "gebaeude": "sonnenwiese", "massstab": _HOF_M, "z_nach": "gebaeude-sonnenwiese"}
    a["tor"] = {"x": 792, "y": 838, "ebene": 3, "art": "requisite", "requisite": "tor", "b": 175, "massstab": _HOF_M}
    # Lieblingsdrache (Seelenband) streift über das Gelände; Besucher (Postbote, Händlerkarren) auf dem Weg
    for i, (x, y) in enumerate([(330, 650), (560, 705), (960, 725), (1330, 620), (1385, 430), (250, 480)], start=1):
        a[f"streifen-{i}"] = {"x": x, "y": y, "ebene": 2, "art": "drache", "pose": "laufend", "massstab": _HOF_M}
    for i, (x, y) in enumerate([(808, 560), (790, 700), (815, 420)], start=1):
        a[f"besucher-{i}"] = {"x": x, "y": y, "ebene": 2, "art": "figur", "massstab": _HOF_M}
    return a


def _hof_requisiten() -> dict:
    r: dict = {}
    for g, breiten in _GEBAEUDE_B.items():
        stufen = {str(i + 1): f"hof/{g}-{i + 1}" for i in range(len(breiten))}
        r[g] = {"stufen": stufen, "winter": {v: f"{v}-winter" for v in stufen.values()}, "text": g}
    r["bauplatz"] = {"sprite": "hof/bauplatz", "winter": {"hof/bauplatz": "hof/bauplatz-winter"},
                     "text": "Bauplatz-Schild (gebaeudeInfo: naechsteStufe, ausbauGrund)"}
    r["tor"] = {"sprite": "hof/tor", "winter": {"hof/tor": "hof/tor-winter"}, "text": "Tor – zur Stadt"}
    return r


RAEUME["hof"] = {
    "titel": "Gestütsübersicht",
    "kern": "stand.gebaeude, gebaeudeInfo, ruhestaendler, bindungsstufe, ungelesenePost, kalender().jahreszeit",
    "licht": LICHT["hof"],
    "hintergruende": {"1": {
        "bild": "hof/hof-sommer", "name": "Gestüt",
        "jahreszeiten": {"fruehling": "hof/hof-fruehling", "sommer": "hof/hof-sommer", "herbst": "hof/hof-herbst",
                         "winter": "hof/hof-winter"},
        "weltmassstab": _HOF_M, "bezug": "Holzstall-Sprite (250 px) ≈ 15 m; Drachen ≈ 50 px, Menschen ≈ 30 px",
        "anker": _hof_anker(),
        "hotspots": [{"id": "weg-stadt", "punkte": [[690, 900], [712, 790], [868, 790], [886, 900]],
                      "text": "Zum Tor – Reise in die Stadt", "aktion": "reisekarte"}],
        "masken": []}},
    "requisiten": _hof_requisiten(),
    "hinweise": ["Gebäude: Anker x/y = Fußpunkt (vorderste Ecke des Sprites), Anzeigebreite `b` je Stufe.",
                 "Winter: Sprite-Name + „-winter“ (requisiten.*.winter).",
                 "Ruheständler und Streifpunkte erwarten Posen aus dem Renderer (liegend, laufend)."],
}

# ================================================================ Stall
def _stall_front_hg(stufe: int) -> dict:
    """Stall von vorn (Entscheidung 2026-11-08) mit den am Bild gemessenen Türen (layout.STALL_FRONT_GEMESSEN) und den
    Ankern der App (layout.stall_front_anker). Größen in Bühnenpixeln (`massstab` 1); Drachen in der Boxtür-Pose
    (`boxtuer`: Kopf und Hals über der Türkante, darunter verdeckt die Halbtür) im Darstellungsmaßstab der Art."""
    g = STALL_FRONT_GEMESSEN[stufe]
    m = STALL_FRONT_MASSE
    a: dict = {}
    for aid, x in stall_front_anker(g).items():
        art = aid.rsplit("-", 1)[0]
        i = int(aid.rsplit("-", 1)[1])
        if art in ("tuer", "fressen"):
            a[aid] = {**x, "massstab": 1.0, "ebene": 2, "art": "drache", "pose": "boxtuer", "box": i,
                      "kante": g["kante"], "tuer": list(g["tueren"][i - 1])}
        elif art == "trog":
            a[aid] = {**x, "massstab": 1.0, "ebene": 2, "art": "requisite", "requisite": "tuertrog", "box": i,
                      "flaeche": "wand"}
        elif art == "schild":
            a[aid] = {**x, "massstab": 1.0, "ebene": 2, "art": "requisite", "requisite": "namensschild", "box": i,
                      "flaeche": "wand"}
        else:   # Rosetten nebeneinander auf der Tür
            for j in range(3):
                a[f"rosette-{i}-{j + 1}"] = {"x": x["x"] + j * m["rosetten_abstand"], "y": x["y"], "massstab": 1.0,
                                             "ebene": 2, "art": "requisite", "requisite": "rosette-tuer", "box": i,
                                             "flaeche": "wand"}
    for j, x in enumerate(g["not"], start=1):
        a[f"not-{j}"] = {"x": x, "y": 884, "massstab": 1.0, "ebene": 2, "art": "drache", "pose": "liegend"}
    for aid, (x, y) in (("tafel", g["tafel"]), ("warnschild", g["warnschild"])):
        a[aid] = {"x": x, "y": y, "massstab": 1.0, "ebene": 2, "art": "requisite",
                  "requisite": "schiefertafel" if aid == "tafel" else "warnschild", "flaeche": "wand"}
    for j, x in enumerate(g["personen"], start=1):
        a[f"person-{j}"] = {"x": x, "y": g["wandfuss"], "massstab": round(MENSCH / 330, 3), "ebene": 2, "art": "figur",
                            "figuren": ["jost"]}
    hotspots = [{"id": f"tuer-{i}", "punkte": rechteck(x0, g["sturz"], x1, g["schwelle"]),
                 "text": "Box betreten (Boxansicht) bzw. freie Box", "aktion": "box"}
                for i, (x0, x1) in enumerate(g["tueren"], start=1)]
    hotspots.append({"id": "ausgang", "punkte": rechteck(0, 872, g["breite"], 900), "text": "Hinaus auf den Hof",
                     "aktion": "hof"})
    return {"bild": g["bild"], "name": ["Holzstall (3 Boxen)", "Fachwerkstall (5 Boxen)", "Steinstall (8 Boxen)"][stufe - 1],
            "breite": g["breite"], "weltmassstab": 1.36, "drachen": "nah",
            "bezug": f"Drachenmaß: Menschen ≈ {MENSCH} px (1,8 m), Türöffnung ≈ 4,3 m, Halbtür ≈ 1,6 m; Drachen im "
                     "Darstellungsmaßstab der Art (Raumklasse nah), Kopf und Hals über der Halbtür",
            "anker": a, "masken": [], "hotspots": hotspots}


RAEUME["stall"] = {
    "titel": "Stall",
    "kern": "unterbringung(stand).boxen, sichtbareInfo, planVon (Trog), pokale (Rosetten), aussehenVon",
    "licht": LICHT["stall"],
    "hintergruende": {str(s): _stall_front_hg(s) for s in (1, 2, 3)},
    "requisiten": {
        "tuertrog": {"varianten": {f: f"stall/tuertrog-{f}" for f in ("leer", "hammel", "fisch", "kohle", "erz",
                                                                      "beeren")},
                     "welt": {"b": STALL_FRONT_MASSE["trog"]}, "licht": "wand",
                     "text": "Trog außen an der Halbtür mit dem Futter laut Plan (planVon)"},
        "namensschild": {"sprite": "stall/namensschild", "welt": {"b": STALL_FRONT_MASSE["schild"]}, "licht": "wand",
                         "text": "Namensschild am Sturz (Gravur setzt die App)"},
        "rosette-tuer": {"varianten": {"gold": "kontor/rosette-gold", "silber": "kontor/rosette-silber",
                                       "bronze": "kontor/rosette-bronze"},
                         "welt": {"h": STALL_FRONT_MASSE["rosette"]}, "schatten": False,
                         "text": "Rosetten der Titel auf der Halbtür (höchstens drei)"},
        "warnschild": {"sprite": "stall/warnschild", "welt": {"h": STALL_FRONT_MASSE["warnschild"]}, "licht": "wand",
                       "text": "Warnschild der Notunterbringung (Text setzt die App)"},
        "schiefertafel": {"sprite": "stall/schiefertafel", "welt": {"h": STALL_FRONT_MASSE["tafel"]}, "licht": "wand",
                          "text": "Schiefertafel – Wochenprogramm (Kreideschrift setzt die App)"}},
    "hinweise": ["Stall von vorn: Boxfronten mit Halbtür, Drachen in der Boxtür-Pose (Kopf und Hals über der Tür). "
                 "Keine Masken: Was vom Hals unter der Türkante liegt, schneidet die Bühne weg.",
                 "Belegung `boxtuer`: Kopf-Ausschnitt des Drachen-Exports (Platzhalter für die Pose der Darstellung), "
                 "Unterkante auf der Türkante."],
}

# ================================================================ Händlerhof
_HH = HAENDLERHOF_KOPPEL
RAEUME["haendlerhof"] = {
    "titel": "Händlerhof",
    "kern": "stand.markt.angebot (2–4 Drachen), Händler-Fenster",
    "licht": LICHT["stadt"],
    "hintergruende": {"1": {
        "bild": "haendlerhof/haendlerhof-koppel", "name": "Koppel der Drachenhändlerin (Drachenmaß, 2026-11-13)",
        "breite": 2607, "weltmassstab": 1.36, "drachen": "nah",
        "bezug": f"Drachenmaß: Rieke ≈ {MENSCH} px (1,75 m); an der Koppel ≈ 119 px/m: Scheunentor ≈ 4,8 m, "
                 "Gatteröffnung ≈ 4,7 m, Zaun ≈ 2,5 m, Heu ≈ 2,5 m, Tränke ≈ 1 m",
        "anker": {
            **{f"platz-{i}": {"x": x, "y": y, "massstab": t, "ebene": 2, "art": "drache", "spiegeln": i % 2 == 0}
               for i, (x, y, t) in enumerate(_HH["plaetze"], start=1)},
            "haendlerin": {"x": _HH["haendlerin"][0], "y": _HH["haendlerin"][1],
                           "massstab": round(_HH["haendlerin"][2] / 340, 3), "ebene": 2, "art": "figur",
                           "figuren": ["haendlerin"]},
        },
        "masken": [],
        "hotspots": [{"id": "scheune", "punkte": rechteck(50, 0, 1005, 645), "text": "Drachenscheune der Händlerin",
                      "aktion": "haendler"},
                     {"id": "ausgang", "punkte": rechteck(0, 872, 2607, 900), "text": "Zurück auf den Markt",
                      "aktion": "stadt"}]}},
    "requisiten": {},
    "hinweise": ["Angebotene Drachen: 1 und 3 vorn, 2 hinten vor Tränke und Gatter, 4 hinten vor der Scheune (Tiefe "
                 "0,9), jeder zweite gespiegelt."],
}

# ================================================================ Boxansicht
_B1 = tiefe(585, 1.36, 880, 1.84)


def _box_hg(stufe: int, d: tuple[int, int] = (0, 0), regal_y: int = 399) -> dict:
    dx, dy = d
    t = _B1
    anker = {
        "drache": {"x": 800 + dx, "y": 762 + dy, "massstab": t(762), "ebene": 2, "art": "drache"},
        "trog": {"x": 1215 + dx, "y": 852 + dy, "massstab": t(852), "ebene": 3, "art": "requisite", "requisite": "trog"},
        "hort": {"x": 430 + dx, "y": 640 + dy, "massstab": t(640), "ebene": 1, "art": "hort",
                 "flaeche_punkte": [[270 + dx, 588 + dy], [640 + dx, 588 + dy], [620 + dx, 690 + dy], [205 + dx, 700 + dy]]},
        "buerste": {"x": 140 + dx, "y": regal_y, "massstab": 1.5, "ebene": 1, "art": "requisite", "requisite": "buerste",
                    "flaeche": "regal"},
        "spielzeug": {"x": 430 + dx, "y": 868 + dy, "massstab": t(868), "ebene": 3, "art": "requisite",
                      "requisite": "spielzeug"},
        "leckerbissen": {"x": 175 + dx, "y": 852 + dy, "massstab": t(852), "ebene": 3, "art": "requisite",
                         "requisite": "leckerbissen"},
        "sattel": {"x": 1300 + dx, "y": 612 + dy, "massstab": t(612), "ebene": 1, "art": "requisite",
                   "requisite": "sattel"},
    }
    return {"bild": f"box/box-{stufe}", "name": f"Box (Stall Stufe {stufe})", "weltmassstab": t(762),
            "tiefe": t.daten, "bezug": "Boxbreite an der Rückwand ≈ 4 m = 1090 px; Bodenbreite vorn/hinten 1,35",
            "anker": anker, "masken": [
                {"id": "pfosten-links", "punkte": rechteck(28, 0, 66, 900), "z": 900},
                {"id": "pfosten-rechts", "punkte": rechteck(1532, 0, 1572, 900), "z": 900}],
            "hotspots": [
                {"id": "namensschild", "punkte": rechteck(600 + dx, 40 + dy, 1000 + dx, 112 + dy),
                 "text": "Namensschild – umbenennen", "aktion": "umbenennen"},
                {"id": "steckbrief", "punkte": rechteck(330 + dx, 190 + dy, 600 + dx, 400 + dy),
                 "text": "Steckbrief und Lebensbuch", "aktion": "steckbrief"},
                {"id": "ausgang", "punkte": rechteck(0, 880, 1600, 900), "text": "Zurück in den Stall",
                 "aktion": "stall"}]}


RAEUME["box"] = {
    "titel": "Boxansicht",
    "kern": "sichtbareInfo (Steckbrief, Lebensbuch, Bindung), moeglicheTagewerke, benenneDrache, planVon",
    "licht": LICHT["box"],
    "hintergruende": {"1": _box_hg(1), "2": _box_hg(2, (0, 12), 392), "3": _box_hg(3, (0, 12), 392)},
    "requisiten": {k: REQUISITEN[k] for k in ("trog", "buerste", "spielzeug", "leckerbissen", "sattel")},
    "hinweise": ["Hintergrund je Stall-Stufe; Stufe 1 aus einer Blockout-Skizze (breite Box), 2 und 3 als "
                 "Bearbeitung der Stufe 1.", "hort.flaeche_punkte: Fläche für Hortschätze (Haufen je Größe)."],
}

# ================================================================ Bruthaus
_BR = tiefe(480, 0.62, 780, 0.89)
_NESTER = [(430, 600), (1140, 600), (280, 735), (1290, 735), (625, 728), (960, 728)]


def _bruthaus_hg(stufe: int, herd: tuple[int, int], tisch: tuple[int, int], feuer: str, nester: int,
                 d: tuple[int, int] = (0, 0), regal: tuple = (318, 200, 545, 345)) -> dict:
    dx, dy = d
    a = {"feuer": {"x": herd[0], "y": herd[1], "massstab": _BR(herd[1]), "ebene": 2, "art": "requisite",
                   "requisite": feuer, "flaeche": "herd"},
         "thermometer": {"x": 1010 + dx, "y": 405 + dy, "massstab": 0.62, "ebene": 1, "art": "requisite",
                         "requisite": "thermometer", "flaeche": "wand"},
         "schierlampe": {"x": tisch[0], "y": tisch[1], "massstab": 0.6, "ebene": 1, "art": "geraet",
                         "requisite": "schierlampe", "flaeche": "tisch", "nur_wenn": "stand.geraete.includes('schierlampe')"}}
    for i, (x, y) in enumerate(_NESTER[:nester], start=1):
        a[f"nest-{i}"] = {"x": x + dx, "y": y + dy, "massstab": _BR(y + dy), "ebene": 2, "art": "requisite",
                          "requisite": "nest", "nest": i}
    return {"bild": f"bruthaus/bruthaus-{stufe}", "name": ["Brutschuppen", "Bruthaus", "Brutgewölbe"][stufe - 1],
            "weltmassstab": _BR(640), "tiefe": _BR.daten,
            "bezug": "Beistelltisch 0,7 m = 90 px an der Rückwand; Bodenbreite vorn/hinten 1,44",
            "anker": a, "masken": [],
            "feuerlicht": {"x": herd[0] / 1600, "y": (herd[1] - 60) / 900, "farbe": [255, 170, 80]},
            "hotspots": [
                {"id": "regal", "punkte": rechteck(*regal),
                 "text": "Paarungsbuch – Verpaarung planen", "aktion": "paarungsbuch"},
                {"id": "ausgang", "punkte": rechteck(0, 872, 1600, 900), "text": "Hinaus auf den Hof",
                 "aktion": "hof"}]}


# Hintergründe der App: Panorama mit Kinderstube (Neuaufbau 2026-11-13) mit den Ankern aus daten/bruthaus.ts
# (layout.BRUTHAUS_GEMESSEN)
def _bruthaus_app_hg(stufe: int) -> dict:
    g = BRUTHAUS_GEMESSEN[stufe]
    b0, b1, b2, _ = g["becken"]
    k0, k1, k2, _ = g["kiste"]
    a = {"feuer": {"x": round((b0 + b2) / 2), "y": b1 + 32, "massstab": 1.0, "ebene": 2, "art": "requisite",
                   "requisite": "flammen", "flaeche": "herd"},
         "thermometer": {"x": g["thermometer"], "y": 505, "massstab": round(200 / 296, 3), "ebene": 1,
                         "art": "requisite", "requisite": "thermometer-gemalt", "flaeche": "wand"},
         "schierlampe": {"x": g["bord"][0], "y": g["bord"][1], "massstab": round(120 / 150, 3), "ebene": 1,
                         "art": "geraet", "requisite": "schierlampe", "flaeche": "tisch"}}
    for i, (x, y) in enumerate(g["nester"], start=1):
        a[f"nest-{i}"] = {"x": x, "y": y, "massstab": round(170 / 220, 3), "ebene": 2, "art": "requisite",
                          "requisite": "nest", "nest": i}
    for i in range(4):
        a[f"lager-{i + 1}"] = {"x": round(k0 + (k2 - k0) * (0.2 + 0.2 * i)), "y": k1 + 45, "massstab": 1.5,
                               "ebene": 2, "art": "ei"}
    for i, (x, y, t) in enumerate(g["kinderstube"], start=1):
        a[f"kinderstube-{i}"] = {"x": x, "y": y, "massstab": t, "ebene": 2, "art": "drache"}
    return {"bild": g["bild"], "name": ["Brutschuppen", "Bruthaus", "Brutgewölbe"][stufe - 1],
            "breite": 2902, "weltmassstab": 1.5, "drachen": "brut",
            "bezug": "Drachenmaß: Mensch vorn 260 px, Rückwand ≈ 98 px/m (layout.BRUTHAUS_PANORAMA)",
            "anker": a, "masken": [],
            "hotspots": [{"id": "kinderstube", "punkte": rechteck(1700, 60, 2902, 878), "text": "Kinderstube",
                          "aktion": "kinderstube"},
                         {"id": "ausgang", "punkte": rechteck(0, 880, 2902, 900), "text": "Hinaus auf den Hof",
                          "aktion": "hof"}]}


REQUISITEN.update({
    "flammen": {"varianten": {v: f"bruthaus/flammen-{v}" for v in ("schwach", "mittel", "stark")},
                "welt": {"h": 240}, "welt_varianten": {"schwach": {"h": 101}, "mittel": {"h": 168}, "stark": {"h": 240}},
                "schatten": False, "text": "Gemalte Flammen je Temperaturbereich (Einzelbilder -2, -3 flackern darüber)"},
    "thermometer-gemalt": {"sprite": "bruthaus/thermometer-leer", "welt": {"h": 296}, "licht": "wand",
                           "text": "Thermometer mit gemaltem Gehäuse; die Säule (-voll) zeigt die App bis zur Temperatur"},
})

RAEUME["bruthaus"] = {
    "titel": "Bruthaus",
    "kern": "bruthausInfo, unterbringung(stand).nester/.gelagerteEier, eiInfo, stand.geraete (Schierlampe), "
            "setzeBruttemperatur (Thermometer)",
    "licht": LICHT["bruthaus"],
    "hintergruende": {str(s): _bruthaus_app_hg(s) for s in (1, 2, 3)},
    "requisiten": {k: REQUISITEN[k] for k in ("nest", "flammen", "thermometer-gemalt", "schierlampe")},
    "hinweise": ["Panorama 2902 px mit Kinderstube rechts (bruthaus-panorama-<stufe>); das Feuer steht im gemalten Feuerbecken.",
                 "ei-* und schluepfling-* hängen an den Nestern (aus Nestgröße berechnet)."],
}

# ================================================================ Kontor
def _kontor_hg(stufe: int, d: tuple[int, int], schrank_dx: int = 0, tafel: tuple = (1035, 128, 1285, 358),
               kalender=(828, 125, 1000, 330), karte=(230, 90, 540, 380), truhe=(15, 570, 275, 810),
               regal=(0, 90, 135, 600), tisch_y: int = 505) -> dict:
    dx, dy = d
    a = {"post": {"x": 560 + dx, "y": tisch_y + dy, "massstab": 1.7, "ebene": 2, "art": "requisite",
                  "requisite": "post", "flaeche": "tisch"},
         "abreisskalender": {"x": round((kalender[0] + kalender[2]) / 2), "y": kalender[1] - 30 + 360,
                             "massstab": 1.0, "ebene": 1, "art": "requisite", "requisite": "abreisskalender",
                             "flaeche": "wand"}}
    for f, y in enumerate((223, 333, 438), start=1):
        for j, x in enumerate((1385, 1445, 1505), start=1):
            a[f"pokal-{f}-{j}"] = {"x": x + schrank_dx, "y": y, "massstab": 1.25, "ebene": 1, "art": "pokal",
                                   "fach": f, "flaeche": "regal"}
    x0, y0, x1, y1 = tafel
    for r, y in enumerate((y0 + 0.47 * (y1 - y0), y1 - 12), start=1):
        for j in range(4):
            a[f"rosette-{r}-{j + 1}"] = {"x": round(x0 + (j + 0.5) * (x1 - x0) / 4), "y": round(y), "massstab": 1.25,
                                         "ebene": 1, "art": "rosette", "flaeche": "wand"}
    return {"bild": f"kontor/kontor-{stufe}", "name": ["Stube", "Arbeitszimmer", "Bibliothek"][stufe - 1],
            "weltmassstab": 1.27, "tiefe": {"y": [690, 880], "massstab": [1.27, 1.9]},
            "bezug": "Wandtäfelung 0,9 m = 225 px an der Rückwand; Schreibtisch 0,78 m = 285 px an der Vorderkante",
            "anker": a, "masken": [],
            "hotspots": [
                {"id": "kalender", "punkte": rechteck(*kalender), "text": "Wandkalender – Woche beenden, Termine",
                 "aktion": "woche-beenden"},
                {"id": "wandkarte", "punkte": rechteck(*karte), "text": "Wandkarte – Reisekarte", "aktion": "reisekarte"},
                {"id": "truhe", "punkte": rechteck(*truhe), "text": "Truhe – Finanzen", "aktion": "finanzen"},
                {"id": "regal", "punkte": rechteck(*regal), "text": "Bücherregal – Codex und Zuchtnotizbuch",
                 "aktion": "codex"},
                {"id": "rosettenwand", "punkte": rechteck(*tafel), "text": "Rosettenwand", "aktion": "titel"},
                {"id": "pokalschrank", "punkte": rechteck(1310 + schrank_dx, 100, 1562 + schrank_dx, 720),
                 "text": "Pokalschrank", "aktion": "pokale"},
                {"id": "ausgang", "punkte": rechteck(0, 872, 1600, 900), "text": "Hinaus auf den Hof",
                 "aktion": "hof"}]}


RAEUME["kontor"] = {
    "titel": "Kontor",
    "kern": "stand.post (Poststapel), pokale(stand), kalenderVorschau, bericht.finanzen",
    "licht": LICHT["kontor"],
    "hintergruende": {
        "1": _kontor_hg(1, (0, 0)),
        "2": _kontor_hg(2, (13, 8), schrank_dx=-3, tafel=(1045, 130, 1287, 358), kalender=(848, 128, 1015, 328),
                        karte=(245, 93, 543, 380), truhe=(30, 565, 285, 805), regal=(0, 95, 110, 600)),
        "3": _kontor_hg(3, (2, 11), schrank_dx=2, tafel=(1040, 130, 1284, 360), kalender=(840, 124, 1010, 324),
                        karte=(256, 94, 530, 380), truhe=(0, 570, 270, 800), regal=(0, 10, 250, 580)),
    },
    "requisiten": {**{k: REQUISITEN[k] for k in ("post", "pokal", "rosette", "kalender")},
                   "abreisskalender": {"sprite": "kontor/abreisskalender", "welt": {"b": 196}, "licht": "wand",
                                       "text": "Abreißkalender über dem gemalten Monatskalender (Woche setzt die App)"}},
    "hinweise": ["Pokalschrank: drei Fächer zu je drei Plätzen (pokal-<fach>-<platz>); Rosettenwand: zwei Reihen "
                 "zu vier (rosette-<reihe>-<platz>). Poststapel: Variante nach ungelesenen Briefen."],
}

# ================================================================ Stadt / Markt (Panorama)
_ST = tiefe(640, 0.45, 880, 0.6)
RAEUME["stadt"] = {
    "titel": "Stadt",
    "kern": "Markt-Angebot (Drachen), Geräte (GERAETE), PERSONAL_KANDIDATEN (Bewerber), Aufträge, Verband",
    "licht": LICHT["stadt"],
    "hintergruende": {"1": {
        "bild": "stadt/markt", "name": "Marktplatz", "breite": 2607, "weltmassstab": _ST(700), "tiefe": _ST.daten,
        "bezug": "Bank der Gesindebörse 1,8 m = 170 px, Anschlagbrett ≈ 2,8 m = 270 px an der Hausflucht",
        "anker": {
            **{f"plakat-{i}": {"x": x, "y": y, "massstab": 1.0, "ebene": 2, "art": "requisite", "requisite": "aushang",
                               "flaeche": "wand"}
               for i, (x, y) in enumerate([(1614, 604), (1685, 598), (1756, 606)], start=1)},
            "drachenhaendler": {"x": 760, "y": 712, "massstab": _ST(712), "ebene": 3, "art": "figur",
                                "figuren": ["drachenhaendler"]},
            "geraetehaendler": {"x": 1085, "y": 668, "massstab": _ST(668), "ebene": 3, "art": "figur",
                                "figuren": ["geraetehaendler"]},
            **{f"schaufenster-{i}": {"x": x, "y": y, "massstab": 0.3, "ebene": 1, "art": "geraet", "flaeche": "regal",
                                     "hinweis": "Gerät im Schaufenster (verkleinert, hinter Glas)"}
               for i, (x, y) in enumerate([(850, 598), (935, 598), (1010, 598), (880, 548), (980, 548)], start=1)},
            **{f"bewerber-{i}": {"x": x, "y": y, "massstab": _ST(y), "ebene": 3, "art": "figur",
                                 "hinweis": "PERSONAL_KANDIDATEN"}
               for i, (x, y) in enumerate([(1185, 655), (1305, 650), (1430, 658)], start=1)},
        },
        "masken": [
            {"id": "zaun-vorn", "z": 840, "punkte": [[0, 710], [505, 703], [505, 742], [0, 750]]},
            {"id": "zaun-vorn-unten", "z": 840, "punkte": [[0, 770], [505, 766], [505, 806], [0, 812]]},
            {"id": "pfosten-1", "z": 840, "punkte": rechteck(18, 700, 52, 840)},
            {"id": "pfosten-2", "z": 840, "punkte": rechteck(280, 700, 312, 838)},
            {"id": "pfosten-3", "z": 840, "punkte": rechteck(476, 690, 510, 835)},
            {"id": "zaun-seite", "z": 840, "punkte": [[505, 690], [688, 588], [690, 625], [505, 735]]},
            {"id": "zaun-seite-unten", "z": 840, "punkte": [[505, 760], [688, 650], [690, 680], [505, 790]]},
        ],
        "hotspots": [
            {"id": "drachenhaendler", "punkte": rechteck(10, 0, 720, 600), "text": "Drachenhändler – Drachen "
             "kaufen und verkaufen", "aktion": "markt-drachen"},
            {"id": "gehege", "punkte": [[0, 600], [705, 600], [705, 640], [495, 838], [0, 840]],
             "text": "Gehege – angebotene Drachen ansehen", "aktion": "markt-drachen"},
            {"id": "geraetehaendler", "punkte": rechteck(735, 170, 1125, 640), "text": "Feinmechaniker – Geräte",
             "aktion": "markt-geraete"},
            {"id": "gesindeboerse", "punkte": rechteck(1125, 80, 1510, 662), "text": "Gesindebörse – Personal",
             "aktion": "personal"},
            {"id": "anschlagbrett", "punkte": rechteck(1548, 448, 1822, 705), "text": "Anschlagbrett – Aufträge und "
             "Turniere", "aktion": "anschlagbrett"},
            {"id": "verbandshaus", "punkte": rechteck(1810, 100, 2400, 668), "text": "Verbandshaus – Register und "
             "Rasse-Anerkennung", "aktion": "verband"},
            {"id": "ausgang", "punkte": rechteck(0, 872, 2607, 900), "text": "Zurück zum Gestüt", "aktion": "hof"}],
    }},
    "requisiten": {"aushang": {"varianten": {"schau": "stadt/aushang-schau", "rennen": "stadt/aushang-rennen"},
                               "welt": {"h": 104}, "licht": "wand", "text": "Gemalter Aushang (Druck setzt die App)"}},
    "hinweise": ["Panorama 2607 px, scrollt. Das Gehege bleibt leer: Die angebotenen Drachen stehen im Händlerhof. "
                 "Das Anschlagbrett ist in der App leer geflickt (app_liefern.FLICKEN), hier noch mit gemalten Zetteln.",
                 "Schaufenster: Geräte-Sprites mit massstab 0,3 (hinter Glas, ohne Schlagschatten)."],
}


# ---------------------------------------------------------------- Export

def bilder_von(raum: dict) -> set[str]:
    ids: set[str] = set()
    for hg in raum["hintergruende"].values():
        ids.add(hg["bild"])
        ids.update(hg.get("jahreszeiten", {}).values())
    for r in raum.get("requisiten", {}).values():
        if "sprite" in r:
            ids.add(r["sprite"])
        ids.update(r.get("varianten", {}).values())
        ids.update(r.get("stufen", {}).values())
        for jz in r.get("winter", {}).values():
            ids.add(jz)
    return ids


def nester_ergaenzen(hg: dict, raum: dict, manifest: dict) -> None:
    """Je Nest einen Anker für das Ei (in der Mulde) und den Schlüpfling (im Nest) aus der Nestgröße berechnen."""
    nest = raum.get("requisiten", {}).get("nest")
    if not nest or nest["sprite"] not in manifest:
        return
    meta = manifest[nest["sprite"]]
    for aid, a in list(hg["anker"].items()):
        if a.get("requisite") != "nest":
            continue
        b = nest["welt"]["b"] * a["massstab"]
        h = b * meta["hoehe"] / meta["breite"]
        dx, dy = nest["ei_versatz"]
        i = a["nest"]
        hg["anker"][f"ei-{i}"] = {"x": round(a["x"] + dx * h), "y": round(a["y"] + dy * h), "massstab": a["massstab"],
                                  "ebene": 2, "art": "ei", "nest": i, "welt": {"h": 70}, "z_nach": aid}
        hg["anker"][f"schluepfling-{i}"] = {"x": a["x"], "y": round(a["y"] - 0.22 * h), "massstab": a["massstab"],
                                            "ebene": 2, "art": "drache", "pose": "liegend", "nest": i, "z_nach": aid}


def sprites_der_requisite(req: dict) -> list[str]:
    ids = ([req["sprite"]] if "sprite" in req else []) + list(req.get("varianten", {}).values()) + \
        list(req.get("stufen", {}).values())
    return ids + [req["winter"][i] for i in list(ids) if i in req.get("winter", {})]


def schatten_ebenen(rid: str, raum: dict, manifest: dict) -> dict:
    """Schatten-Ebene je Sprite des Raums (Verfahren B) aus Alphakanal und Lichtrichtung → export/<raum>/schatten/.
    Die Weichzeichnung richtet sich nach der größten Anzeigehöhe des Sprites an einem Anker dieses Raums."""
    from ebenen import sprite_schatten  # noqa: PLC0415
    anzeige: dict[str, float] = {}
    lichtart: dict[str, str] = {}

    def merken(sid: str, h: float, licht: str | None = None) -> None:
        if sid in manifest:
            anzeige[sid] = max(anzeige.get(sid, 0), h)
            if licht:
                lichtart[sid] = licht

    reqs = raum.get("requisiten", {})
    for hg in raum["hintergruende"].values():
        for a in hg["anker"].values():
            m = a.get("massstab", 1)
            if a.get("requisite") in reqs:
                req = reqs[a["requisite"]]
                if req.get("schatten") is False:
                    continue
                for sid in sprites_der_requisite(req):
                    if sid not in manifest:
                        continue
                    seiten = manifest[sid]["hoehe"] / manifest[sid]["breite"]
                    b = a.get("b")
                    licht = req.get("licht")
                    if isinstance(b, dict):
                        merken(sid, max(b.values()) * seiten, licht)
                    elif b:
                        merken(sid, b * seiten, licht)
                    elif "h" in req.get("welt", {}):
                        merken(sid, req["welt"]["h"] * m, licht)
                    else:
                        merken(sid, req.get("welt", {}).get("b", 100) * m * seiten, licht)
            if a.get("art") == "figur":
                for fid in a.get("figuren", list(FIGUREN)):
                    merken(f"figuren/{fid}", FIGUREN[fid]["welt"]["h"] * m)
    ziel = EXPORT / rid / "schatten"
    ziel.mkdir(parents=True, exist_ok=True)
    ebenen = {}
    for sid, h in sorted(anzeige.items()):
        meta = manifest[sid]
        bild, lage = sprite_schatten(EXPORT / meta["datei"], meta, LICHT[lichtart[sid]] if sid in lichtart else raum["licht"], h)
        datei = f"{rid}/schatten/{sid.replace('/', '-')}.webp"
        bild.save(EXPORT / datei, quality=85, method=6)
        ebenen[sid] = {"bild": meta["datei"], "schatten": {"datei": datei, **lage}}
    return ebenen


def reihenfolge(hg: dict) -> None:
    """Zeichenreihenfolge: z = ebene · 10000 + Fuß-y; Eier/Schlüpflinge direkt nach ihrem Nest."""
    for a in hg["anker"].values():
        a["z"] = a.get("ebene", 2) * 10000 + round(a["y"])
    for a in hg["anker"].values():
        if a.get("z_nach") in hg["anker"]:
            a["z"] = hg["anker"][a["z_nach"]]["z"] + (1 if a.get("art") == "ei" else 2) + round(a["y"]) % 1000 / 1000


def exportieren() -> None:
    manifest = json.loads((EXPORT / "bilder.json").read_text())
    insitu_pfad = EXPORT / "insitu.json"
    insitu = json.loads(insitu_pfad.read_text()) if insitu_pfad.exists() else {}
    fehlend = []
    for rid, raum in RAEUME.items():
        ids = bilder_von(raum)
        bilder = {i: manifest[i] for i in sorted(ids) if i in manifest}
        fehlend += [f"{rid}: {i}" for i in sorted(ids) if i not in manifest]
        hintergruende = {}
        for hid, hg in raum["hintergruende"].items():
            hg = json.loads(json.dumps(hg))
            meta = manifest.get(hg["bild"], {})
            hg.setdefault("breite", meta.get("breite", 1600))
            hg.setdefault("hoehe", meta.get("hoehe", 900))
            nester_ergaenzen(hg, raum, manifest)
            reihenfolge(hg)
            # in situ gemalte Ausschnitte (Verfahren A) an ihre Anker hängen; ohne Ausschnitt gilt das Sprite
            for aid, a in hg.get("anker", {}).items():
                eintrag = insitu.get(f"{rid}/{hid}/{aid}")
                if eintrag:
                    a["insitu"] = eintrag
            hintergruende[hid] = hg
        daten = {"id": rid, "titel": raum["titel"], "welt": WELT, "kern": raum.get("kern", ""),
                 "darstellung": DARSTELLUNG, "licht": raum["licht"], "hintergruende": hintergruende,
                 "requisiten": raum.get("requisiten", {}), "ebenen": schatten_ebenen(rid, raum, manifest),
                 "bilder": bilder}
        for k in ("figuren", "drachen", "hinweise"):
            if k in raum:
                daten[k] = raum[k]
        (EXPORT / f"{rid}.json").write_text(json.dumps(daten, indent=1, ensure_ascii=False))
        print(f"{rid}.json: {len(hintergruende)} Hintergründe, {len(bilder)} Bilder")
    # Figuren und gemeinsame Sprites (Tröge, Personal) für alle Räume
    gemeinsam = {
        "figuren": {fid: {**f, "figur": f"figuren/{fid}", "portraet": f"figuren/{fid}-portraet"}
                    for fid, f in FIGUREN.items()},
        "troege": {f: f"gemeinsam/trog-{f}" for f in ("leer", "hammel", "fisch", "kohle", "erz", "beeren")},
        "trog_welt": {"b": 190},
        "bilder": {i: m for i, m in manifest.items() if i.startswith(("figuren/", "gemeinsam/", "ui/"))},
    }
    (EXPORT / "gemeinsam.json").write_text(json.dumps(gemeinsam, indent=1, ensure_ascii=False))
    print(f"gemeinsam.json: {len(gemeinsam['bilder'])} Bilder")
    if fehlend:
        print("Noch ohne Bild:", ", ".join(fehlend))


if __name__ == "__main__":
    exportieren()
