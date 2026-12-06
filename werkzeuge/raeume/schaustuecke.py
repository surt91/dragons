"""Schaustücke als Einzelbild in hoher Auflösung (Verfahren B; Versuch 2026-11-17 in
design/beobachtungen/bild-pipeline.md): Trophäen und Fundstücke für das Trophäenzimmer.

Ablauf je Stück:
1. **Einzelbild** auf Papiergrund (Text zu Bild, Turbo, ~1,2–1,6 MP), Stil-Satz `schaustueck` (ohne Papierbühne) und
   Kamera nach Art: `schaustueck` (Pokale und stehende Stücke, wie auf einem Regalbrett), `fundstueck` (liegt oder steht
   ohne Sockel auf der geneigten Samtablage der Vitrine), `wandstueck` (flach von vorn). Seitenverhältnis des Rohbilds
   nach dem Kasten, in den die App das Stück einpasst (`stueckMass`: Pokal ein Platz, großer Pokal zwei Plätze und das
   hohe Fach, Fundstück seine Felder der Vitrine) – so füllt es ihn.
2. **Varianten** (Messing und Zinn einer Pokalform, Bronze-Rosette) als Bearbeitung des gewählten Einzelbilds mit
   ausdrücklich beschriebener Farbe („nur das Metall“): Einzeln gemalt wich die Form ab und Messing sah aus wie Gold.
3. **Freistellen** mit Grün bzw. Magenta (`freistellen.py`; Pokale: nur kleine Löcher füllen, die Henkel bleiben offen).
4. **Sichten** am Bogen (`bogen`): je Kandidat im Pokalschrank bzw. in der Vitrine des gemalten Zimmers (Pixeldichte 1
   und 2), groß wie im Ansichtsfenster, daneben das bisherige Bild.
5. **Liefern** (`liefern`): lange Kante höchstens LIEFER_KANTE px, WebP Güte LIEFER_GUETE (Alpha LIEFER_ALPHA), Schatten-
   Ebene `papier-boden` (ebenen.py) gerechnet, Herkunft daneben, Manifest nur für diese Schlüssel.

Aufträge sind Daten (`STUECKE`); Schlüssel der App `trophaeenzimmer/trophaee-<id>` bzw. `trophaeenzimmer/fundstueck-<id>`,
dazu die Plakette der Stapel (`trophaeenzimmer/plakette`) und die Zettel der Pinnwand im Kontor (`kontor/zettel-<form>`,
`kontor/nadel-neu`, ADR 0030). **Zettel** haben eine feste Ausgabe (`ausgabe`: doppelte Darstellungsgröße der App, `ZETTEL`
in raeume/daten/kontor.ts) mit eingerechnetem leichtem Schatten (`ZETTEL_SCHATTEN`; die App zeichnet keinen, und
gespiegelt fiele ein seitlicher Schatten falsch – er fällt deshalb gerade nach unten). Die gemalte Messing-Reißzwecke wird
gesucht und waagrecht in die Mitte gesetzt (die App spiegelt jeden zweiten Zettel, die rote Nadel eines neuen Zettels
liegt genau darüber); ihre Höhe steht als Anteil in der Herkunft (`nadel`) und muss `ZETTEL.<form>.nadel` sein.
Die frühere kleine Fassung im Kontor (`kontor/trophaee-<id>`) ist entfallen (ADR 0030): Die Trophäen stehen nur im Trophäenzimmer.

    python3 -I werkzeuge/raeume/schaustuecke.py erzeugen [muster …] [--seeds=3,4,5,6]
    python3 -I werkzeuge/raeume/schaustuecke.py bogen <id> …           # probebilder/schaustueck-<id>.jpg
    python3 -I werkzeuge/raeume/schaustuecke.py waehlen <id>=s4 …
    python3 -I werkzeuge/raeume/schaustuecke.py reihe <basis-id>       # Gold, Messing, Zinn nebeneinander
    python3 -I werkzeuge/raeume/schaustuecke.py liefern [muster …]

Rohbilder, Schlüsselbilder und Kandidaten: roh/papier/schaustuecke/<id>/ (nicht versioniert), Wahl in auswahl.json dort.
"""

from __future__ import annotations

import fnmatch
import json
import sys
import time
from dataclasses import dataclass
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFont

HIER = Path(__file__).resolve().parent
sys.path.insert(0, str(HIER))
sys.path.insert(0, str(HIER.parent / "comfyui"))
from bausteine import GEWAEHLT, KAMERA, PAPIER, PROBEBILDER, SATZ, VERWEIS, WURZEL, herkunft_schreiben  # noqa: E402
import freistellen as fs  # noqa: E402
import qwen  # noqa: E402

ORDNER = PAPIER / "schaustuecke"
APP_BILDER = WURZEL / "packages" / "app" / "src" / "raeume" / "bilder"
WERKZEUG = "werkzeuge/raeume/schaustuecke.py"
LIEFER_KANTE = 600         # lange Kante: doppelte Größe des doppelt hohen Fachs (Versuch: 50–84 KB je Stück)
LIEFER_GUETE = 82
LIEFER_ALPHA = 90
KEIN_TEXT = " It carries no letters, numbers, symbols or writing of any kind."
ZELLE = {"pokal": (100, 130), "feld": (80, 80)}   # wie ZELLE in raeume/daten/trophaeenzimmer.ts (Test gleicht ab)
RAND = 8

# Metalle der Pokalreihen (Liga: Dorf Zinn, Regional Messing, Königlich Gold mit Krone)
MESSING = ("warm, slightly brownish yellow brass, clearly darker, duller and less golden than gold, with olive-brown "
           "shadows")
ZINN = "dull, matt grey pewter with soft grey shading, not shiny like chrome or silver"
METALL = ("Change only the metal of the {was}: it is now made of {metall} instead of gold, and the small crown on it is "
          "gone. Keep its shape, every other part, the base, {weiteres}the outline, the size and position, the lines "
          "and the paper exactly the same. " + VERWEIS)
FARBE = ("Change only the colour of the {was}: {wie} Keep its shape, every part, the outline, the size and position, "
         "the lines and the paper exactly the same. " + VERWEIS)


@dataclass
class Stueck:
    schluessel: str                 # App-Schlüssel
    kamera: str                     # schaustueck | fundstueck | wandstueck
    was: str                        # kurz, für das Schlüsselbild („trophy“, „helmet“ …)
    kasten: tuple[int, int]         # Kasten in Bühnenpixeln, in den die App das Stück einpasst (stueckMass)
    beschreibung: str = ""          # Einzelbild: was gemalt wird
    basis: str = ""                 # Variante: Bearbeitung des gewählten Bilds dieses Stücks
    aenderung: str = ""             # Variante: Text der Bearbeitung
    schluesselfarbe: str = "gruen"
    loecher: str = "klein"
    kante: int = 0                  # lange Kante der Lieferung (0: LIEFER_KANTE)
    schatten_ebene: bool = True     # Schatten-Ebene `papier-boden` mitliefern (Plakette, Zettel: nein)
    ausgabe: tuple[int, int] | None = None   # Zettel: genaue Bildgröße (doppelte Darstellungsgröße), Schatten eingerechnet
    nadel: float | None = None      # Zettel: Höhe der Reißzwecke (Anteil der Ausgabehöhe von oben), dort sitzt sie
    licht: str = "papier-boden"     # Lichtart der Schatten-Ebene (ebenen.LICHT_PAPIER); `papier` für Hängendes

    @property
    def groesse(self) -> tuple[int, int]:
        """Arbeitsgröße im Seitenverhältnis des Kastens (~1,3 MP, Vielfache von 16)."""
        b, h = self.kasten
        f = (1.3e6 / (b * h)) ** 0.5
        return max(512, round(b * f / 16) * 16), max(512, round(h * f / 16) * 16)


def _pokal(gross: bool = False) -> tuple[int, int]:
    b, h = ZELLE["pokal"]
    return (2 * b - 2 * RAND, 2 * h - 2 * RAND) if gross else (b - 2 * RAND, h - 2 * RAND)


def _felder(breite: int, hoehe: int) -> tuple[int, int]:
    b, h = ZELLE["feld"]
    return breite * b - 2 * RAND, hoehe * h - 2 * RAND


def _t(k: str) -> str:
    return f"trophaeenzimmer/trophaee-{k}"


def _f(k: str) -> str:
    return f"trophaeenzimmer/fundstueck-{k}"


# Erkennungszeichen wie die früheren Bilder im Kontor (insitu.py `kontor-trophaee-*`, entfallen): Schau ein Kelch mit Schleife (golden),
# Rennen ein geflügelter Drache auf einer Säule, Zielschießen eine Scheibe auf einer Säule; Gold trägt eine Krone.
STUECKE: dict[str, Stueck] = {
    "schau-gold": Stueck(_t("schau-gold"), "schaustueck", "trophy", _pokal(), (
        "A sturdy gilded loving cup trophy with a broad, wide bowl and two big ear-shaped handles, a lid topped by a "
        "clearly visible small royal crown with points, a big golden ribbon bow tied around its short stem, standing "
        "on a square dark wooden base; the cup is almost as wide as it is tall.")),
    # (s3–s6 mit „a gilded goblet trophy with two elegant handles and a lid with a small crown on top“: schlanke Kelche,
    # im Fach schmaler als die alten, die Krone nur ein Knauf)
    "rennen-gold": Stueck(_t("rennen-gold"), "schaustueck", "trophy", _pokal(), (
        "A gilded statuette of a small winged dragon with spread wings standing on top of a slender column, a small "
        "crown at the dragon's feet, the column standing on a square dark wooden base.")),
    "zielschiessen-gold": Stueck(_t("zielschiessen-gold"), "schaustueck", "trophy", _pokal(), (
        "A large gilded round target disc with raised concentric rings and a small flame-shaped boss in its centre, "
        "held upright in a gilded ring on a short, sturdy column, a small crown on top of the disc, the column standing "
        "on a broad square dark wooden base; the disc is the biggest part of the trophy and takes up its upper two "
        "thirds.")),
    # (s3–s6 mit „on top of a slender column“: lange Säule, kleine Scheibe – im Fach kaum zu erkennen; s4 noch am besten)
    # Kampf (ADR 0028, Bänderkampf): zwei Drachen, die sich im Ring gegenüberstehen, mit wehenden Bändern
    "kampf-gold": Stueck(_t("kampf-gold"), "schaustueck", "trophy", _pokal(), (
        "A gilded trophy of two small dragons rearing up on their hind legs face to face, their front claws raised "
        "against each other as in a sporting bout, each with a long fluttering gilded ribbon tied around its neck; "
        "the two dragons stand on a low round gilded plinth on a square dark wooden base, and on the plinth between "
        "their feet sits a clearly visible small golden royal crown with points; the pair of dragons is the biggest "
        "part of the trophy.")),
    # (s3–s6 mit „a small royal crown … floats on a short rod between their heads“: in keinem Seed eine Krone)
    "meisterpokal": Stueck(_t("meisterpokal"), "schaustueck", "cup", _pokal(gross=True), (
        "A large, splendid silver challenge cup with two big curved handles and a domed lid with a finial, on a round "
        "stepped black base with a band of small plain, smooth round silver medallions without any marks.")),
    # Meisterpokal der Regionalliga (groß, Silber). In der Dorfliga ist er klein und je Disziplin eigen, in der
    # Königlichen Liga golden und prächtiger (Auftraggeber, Spieltest 2, Nr. 26; Schlüssel `meisterpokal-<liga>[-<disziplin>]`).
    "meisterpokal-koeniglich": Stueck(_t("meisterpokal-koeniglich"), "schaustueck", "cup", _pokal(gross=True), (
        "A large, magnificent gilded challenge cup with two big curved handles shaped like dragon wings, a laurel "
        "garland around its wide bowl and a domed lid crowned by a clearly visible small golden royal crown with "
        "points, on a high round stepped black base with a band of small plain, smooth round gold medallions without "
        "any marks.")),
    "championpokal": Stueck(_t("championpokal"), "schaustueck", "cup", _pokal(gross=True), (
        "A tall, grand gilded champion's cup with two big curved handles and a lid crowned by a small golden dragon "
        "with spread wings, a laurel wreath around its body, on a high round black base with a gilded band.")),
    "ehrenteller": Stueck(_t("ehrenteller"), "schaustueck", "plate and its stand", _pokal(), (
        "A round silver honour plate with a richly embossed rim, standing upright on a small dark wooden plate stand, "
        "its face turned to the viewer.")),
    "rosette-silber": Stueck(_t("rosette-silber"), "schaustueck", "rosette and its stand", _pokal(), (
        "A round pleated ribbon rosette of pale silver-grey satin with a silver centre button and two long ribbon "
        "tails, propped upright on a small dark wooden stand.")),
    "holzdrache": Stueck(_f("holzdrache"), "fundstueck", "carved dragon", _felder(1, 1), (
        "A small carved figure of a sitting dragon with folded wings and a curled tail, carved from oak and darkened "
        "almost black-brown by smoke, the knife marks still visible, sitting on its own flat underside.")),
    "kompass": Stueck(_f("kompass"), "fundstueck", "compass and its lid", _felder(2, 1), (
        "An old round brass ship's compass lying flat, its hinged lid opened all the way back and lying flat beside it "
        "on the right, so that compass and lid lie side by side as two round discs; the brass tarnished with patches "
        "of green verdigris, a fine engraved sailing ship on the inside of the lid, a thin needle on the pale dial."),
        schluesselfarbe="magenta"),
    "reiterhelm": Stueck(_f("reiterhelm"), "fundstueck", "helmet", _felder(2, 2), (
        "An old, dented steel helmet of a dragon rider with a tall crest shaped like a folded dragon wing, a small "
        "embossed dragon's head on the brow and worn leather cheek guards, standing on its own lower rim.")),
    "nebelkrone": Stueck(_f("nebelkrone"), "fundstueck", "crown", _felder(3, 2), (
        "A delicate, airy silver crown of fine filigree arches and tall points, set with pale, milky, mist-coloured "
        "moonstones, standing on its own lower rim.")),
    "wilddrachenhorn": Stueck(_f("wilddrachenhorn"), "fundstueck", "horn", _felder(2, 2), (
        "The huge horn of an ancient wild dragon lying on its side: long, ridged and spirally twisted, ivory-coloured "
        "with dark brown streaks and a worn tip; it curves in a wide arc, its thick base resting on the left and its "
        "tip curving up and over to the right, so that the whole horn fits into a square.")),
    "gletscherkristall": Stueck(_f("gletscherkristall"), "fundstueck", "ice flower", _felder(2, 1), (
        "An ice flower from a sky glacier lying on its side: a blossom made entirely of clear, pale blue-white ice "
        "crystal, with sharp translucent petals and a short crystal stem pointing to the left, faint frost on its "
        "edges and a cold glitter in its heart.")),
}
# Plakette mit der Anzahl gleicher Trophäen (die Zahl setzt die App in PLAKETTE_FLAECHE, raeume/trophaeen.ts; 27 px
# hoch neben dem Fuß des Pokals, ohne Schatten-Ebene). Früher in situ im Schrank des Kontors gemalt (entfallen, ADR 0030).
STUECKE["plakette"] = Stueck("trophaeenzimmer/plakette", "schaustueck", "plaque", (32, 27), (
    "A small blank brass plaque shaped like a lying oval, clearly wider than tall (landscape), with a thin raised rim, "
    "held upright in a small, low dark wooden stand with a flat base that is as wide as the oval; the face is smooth, "
    "plain and empty and takes up most of the object."),
    kante=160, schatten_ebene=False)

# Zettel an der Pinnwand im Kontor (ADR 0030; Bildliste in design/beobachtungen/raeume-und-bilder.md): klein gemalte
# Teile mit Messing-Reißzwecke oben in der Mitte, ohne lesbaren Text. Kasten = Darstellungsgröße der App (`ZETTEL`).
ZETTEL_SCHATTEN = {"versatz": 0.06, "weich": 0.035, "deckung": 0.38}   # Anteile der Ausgabehöhe; gerade nach unten
_ZEILEN = (" Any lines on it are only a few faint, thin grey wavy strokes that suggest handwriting or print from afar; "
           "there are no readable letters, numbers or symbols.")
_PIN = "a small round brass drawing pin pressed in at the top centre"
STUECKE["zettel-zettel"] = Stueck("kontor/zettel-zettel", "wandstueck", "note", (40, 52), (
    f"A small note of cream writing paper, a little taller than wide, gently wavy, one lower corner slightly curled, "
    f"held by {_PIN}; four or five short faint lines of handwriting across it." + _ZEILEN),
    loecher="alle", schatten_ebene=False, ausgabe=(80, 104), nadel=0.07)
STUECKE["zettel-ausschnitt"] = Stueck("kontor/zettel-ausschnitt", "wandstueck", "newspaper clipping", (56, 38), (
    f"A small newspaper clipping in landscape format, half again as wide as it is tall, like a short wide strip, cut "
    f"out by hand with slightly uneven edges, of pale greyish newsprint: along the top one thick dark bar as the "
    f"headline, below it the text in three short columns of fine grey lines; held by {_PIN}." + _ZEILEN),
    loecher="alle", schatten_ebene=False, ausgabe=(112, 76), nadel=0.12)
STUECKE["zettel-brief"] = Stueck("kontor/zettel-brief", "wandstueck", "letter", (46, 60), (
    f"An unfolded letter of thick cream paper, taller than wide, with the creases of its folds still visible across "
    f"it, a few faint lines of handwriting and at the bottom a round red wax seal; held by {_PIN}." + _ZEILEN),
    loecher="alle", schatten_ebene=False, ausgabe=(92, 120), nadel=0.03)
STUECKE["nadel-neu"] = Stueck("kontor/nadel-neu", "wandstueck", "drawing pin", (10, 10), (
    "The round domed head of a single red drawing pin seen from the front, drawn in brown ink with a bright red "
    "watercolour wash, a small highlight at the upper left left as bare paper and a thin darker red rim; nothing else."),
    loecher="alle", schatten_ebene=False, ausgabe=(20, 20))

# Rahmen der Erinnerungswand im Trophäenzimmer und des Bildes in der Box (`requisiten/bilderrahmen`, Kasten wie
# `RAHMEN` der App, 120 × 148). Bis 2026-11-17 in situ aus der Box (insitu.py `box-bilderrahmen`): oben blieb ein Rest
# der Wand, unten war der Rahmen abgeschnitten (Spieltest 2, Nr. 10). Die lichte Weite (`RAHMEN.innen`) am Bild messen.
STUECKE["bilderrahmen"] = Stueck("requisiten/bilderrahmen", "wandstueck", "picture frame", (120, 148), (
    "A carved dark walnut picture frame, taller than wide, with all four sides complete and equally wide and a small "
    "carved leaf ornament in each of the four corners; inside it the canvas is plain, pale cream and completely empty. "
    "The whole frame is visible with free paper around it on all sides." + KEIN_TEXT), licht="papier",
    loecher="leinwand")   # die Leinwand bleibt: Bildnisse sind freigestellt und brauchen sie als Grund
# Labor (Teil 3 der Abenteuer): Werkbank mit Esse als Sprite (560 × 420, im Raum 440 bzw. 360 px breit); der Rauchabzug
# hängt in der gemalten Werkecke über der Esse, deshalb hier ohne Kamin
STUECKE["werkbank"] = Stueck("labor/werkbank", "objekt", "workbench and forge", (560, 420), (
    "A blacksmith's corner of a laboratory: on the left a sturdy wooden workbench with a heavy iron vice, a few hammers, "
    "tongs and files lying on it; on the right, directly beside it, a small square forge built of red brick about as "
    "high as the workbench, with glowing orange embers in its open hearth and a leather bellows on its side. The top of "
    "the forge is open: no chimney, no hood, no pipe. Both stand on their feet on one level line."), loecher="klein")
# Verband eines geschonten Drachen (Blessur nach dem Kampf, ADR 0028; 2026-11-16): Anhänger mit weißer Binde, den die
# App an die Boxtür und in die Box hängt und mit „geschont“ beschriftet (obere Hälfte frei). In situ auf der Halbtür
# (insitu.py, vier Seeds) malte das Modell den Stall zu einem Schrank um, das Freistellen nahm dunkle Flecken mit.
# (s3–s6 hochkant: schmale Anhänger, auf der Tür ≈ 40 px breit – zu schmal für die Schrift; jetzt quer)
STUECKE["verband"] = Stueck("stall/verband", "wandstueck", "tag with its bandage", (100, 76), (
    "A small wide rectangular board of pale planed wood, clearly wider than tall, with slightly rounded corners, "
    "hanging from a short loop of brown string fixed at its two upper corners; a strip of clean white linen bandage "
    "is wound twice around its left end and tied in a little knot, its two short ends hanging down. The rest of the "
    "board, its middle and right part, is plain, blank pale wood."), licht="papier")
for _k, _m, _w in (("messing", MESSING, ""), ("zinn", ZINN, "")):
    for _d, _weiteres in (("schau", "the ribbon bow, "), ("rennen", "the column, "), ("zielschiessen", "the column, "),
                            ("kampf", "the ribbons, ")):
        STUECKE[f"{_d}-{_k}"] = Stueck(_t(f"{_d}-{_k}"), "schaustueck", "trophy", _pokal(), basis=f"{_d}-gold",
                                       aenderung=METALL.format(was="trophy", metall=_m, weiteres=_weiteres))
# Meisterpokale der Dorfliga (Spieltest 2, Nr. 26): klein wie ein Pokal, schlichtes Silber wie der große Meisterpokal
# (Familie: glatte Medaillons am gestuften schwarzen Fuß), oben das Zeichen der Disziplin wie bei ihren Pokalen.
_MEISTER_DORF = ("A small, simple silver master's cup: a plain round goblet with a low lid, two small curved handles and a short "
                 "stem, on a round stepped black base with a band of small plain, smooth round silver medallions without "
                 "any marks; {zeichen} The whole trophy is clearly taller than wide.")
for _d, _zeichen in (
        ("schau", "a big silver ribbon bow is tied around its stem, and a small silver rosette sits on its lid."),
        ("rennen", "on its lid stands a small silver figure of a winged dragon with spread wings, as if in flight."),
        ("zielschiessen", "on its lid stands a small round silver target disc with raised concentric rings, held "
                          "upright like a coin on its edge."),
        ("kampf", "on its lid two tiny silver dragons rear up face to face, their front claws raised against each "
                  "other, each with a fluttering ribbon around its neck.")):
    STUECKE[f"meisterpokal-dorf-{_d}"] = Stueck(_t(f"meisterpokal-dorf-{_d}"), "schaustueck", "trophy", _pokal(),
                                                _MEISTER_DORF.format(zeichen=_zeichen))
STUECKE["rosette-bronze"] = Stueck(_t("rosette-bronze"), "schaustueck", "rosette and its stand", _pokal(),
                                   basis="rosette-silber", aenderung=FARBE.format(
                                       was="rosette", wie="its ribbons, its pleats and its centre button are now warm "
                                                         "bronze-brown satin instead of silver-grey."))

# Hort-Andenken (D1, 2026-12-06): alle 20 Einträge aus packages/kern/src/spiel/daten/hortstuecke.ts,
# quadratischer Kasten, 320 px Kante ohne Bodenschatten (für die Hort-Seite im Lebensbuch).
for _hid, _hwas, _hfarbe, _hdesc in (
    ("bachglas", "piece of green glass", "magenta",
     "a small smooth, water-worn pebble of translucent emerald-green river glass with softly frosted edges and light "
     "catching inside it."),
    ("kuestenmuschel", "sea shell", "gruen",
     "a pearlescent fluted sea shell from the coast, cream and soft rose inside with fine natural ridges and warm "
     "brown ink hatching."),
    ("bergkristall", "quartz crystal", "gruen",
     "a clear pointed rock crystal cluster with three sharp hexagonal quartz points growing from a tiny piece of pale "
     "grey mountain stone."),
    ("messingnadel", "brass pin", "gruen",
     "a small antique brass cloak pin with a tiny twisted spiral head and warm golden-brown patina."),
    ("drachenmuenze", "old coin", "gruen",
     "an old thick round hammered bronze-gold coin showing the embossed silhouette of a horned dragon (winged lizard "
     "with snout and horns, NOT a human face) in relief, slightly worn at the rim."),
    ("mosaikzeichnung", "parchment drawing", "gruen",
     "a hand-drawn parchment sheet with slightly curled corners showing a neat ink-and-watercolour sketch of a "
     "colourful tiled dragon mosaic."),
    ("gruenesKupfer", "piece of green copper", "magenta",
     "a weathered fragment of roof copper sheet from an old chapel, richly coated in blue-green verdigris patina "
     "with tiny hammered rivet holes."),
    ("alteDrachenschuppe", "large dragon scale", "gruen",
     "a single huge, ancient overlapping dragon scale the size of a hand, warm deep bronze and amber with fine "
     "curved growth ridges."),
    ("flaschenpost", "glass bottle with note", "magenta",
     "a small hand-blown pale green glass bottle sealed with a worn cork stopper, containing a tightly rolled cream "
     "paper scroll tied with twine inside."),
    ("eisschuppe", "blue ice scale", "gruen",
     "a delicate shimmering dragon scale made of translucent pale glacier-blue crystal ice with fine frosty facets."),
    ("wyvernfeder", "wyvern crest feather", "gruen",
     "a long, striking crest feather of a wild wyvern, banded in warm russet, ochre and dark charcoal-brown with a "
     "curved quill."),
    ("chronikAbschrift", "parchment scroll", "gruen",
     "a neatly folded parchment sheet tied with a narrow red ribbon, covered in tiny faint decorative lines and a "
     "small red wax seal (no readable letters)."),
    ("bannstueckZeichnung", "parchment drawing", "gruen",
     "a rectangular sheet of aged cream parchment paper with slightly curled edges, bearing a neat hand-drawn brown "
     "ink sketch of seven small relics (bell, lantern, harp, glove, egg, ribbon, wooden ball) arranged in a circle."),
    ("uhufeder", "owl feather", "gruen",
     "a soft, broad mottled brown and cream eagle-owl feather with fine barred markings and downy fluff at the base "
     "of the quill."),
    ("glasprisma", "glass prism", "gruen",
     "a small triangular optical glass prism mounted in a tiny brass end-cap, splitting a faint delicate rainbow "
     "glint along one edge."),
    ("glaskugel", "green glass float", "magenta",
     "a round hand-blown sea-green fisherman's glass float ball enclosed in a loose net of coarse knotted hemp twine."),
    ("leuchtmuschel", "glowing sea shell", "gruen",
     "a spiral sea shell with a soft pale golden-turquoise iridescent glow shimmering from its open pearly mouth."),
    ("eischale", "speckled eggshell", "gruen",
     "two neatly nested curved fragments of a thick pale-grey dragon eggshell speckled with dark slate-brown spots."),
    ("kerzenstumpf", "candle stub", "gruen",
     "a short melted stub of warm honey-coloured beeswax candle with solidified wax drips down the sides and a "
     "charred wick."),
    ("kinderzeichnung", "child's drawing", "gruen",
     "a slightly creased square of cream paper with a charming naive child's crayon-and-ink drawing of a friendly "
     "white snow dragon in a snowy meadow."),
):
    STUECKE[f"hort-{_hid}"] = Stueck(
        f"hort/{_hid}", "fundstueck", _hwas, (160, 160), _hdesc,
        schluesselfarbe=_hfarbe, kante=320, schatten_ebene=False,
    )

# Glücksbringer für die Hort-Seite (D1, 2026-12-06): alle 4 Einträge aus GLUECKSBRINGER.
for _gid, _gwas, _gfarbe, _gdesc in (
    ("kleeblatt", "pressed clover charm", "magenta",
     "a small hand-stitched warm brown leather amulet pouch with a dried green four-leaf clover pressed visibly "
     "under a tiny stitched frame on its front."),
    ("kristallsplitter", "glowing crystal shard", "gruen",
     "a slender translucent pale blue-violet crystal shard from a mountain cave, softly shimmering with inner light."),
    ("sturmglas", "storm glass", "gruen",
     "a small sealed cylindrical glass storm-glass phial capped in brass, filled with clear liquid and delicate "
     "feathery white crystals inside."),
    ("hufeisen", "iron horseshoe", "gruen",
     "a single unbroken U-shaped hand-forged dark wrought-iron horseshoe in one solid curved piece with nail holes "
     "and subtle weathered rust patina."),
):
    STUECKE[f"hort-glueck-{_gid}"] = Stueck(
        f"hort/glueck-{_gid}", "fundstueck", _gwas, (160, 160), _gdesc,
        schluesselfarbe=_gfarbe, kante=320, schatten_ebene=False,
    )

# Flugrennen-Torpfosten (I1, 2026-12-06): gemalte Wimpelstange im Papiertheater-Stil; `durch` und `verfehlt`
# als Farbbearbeitung desselben Pfostens, damit Form und Größe exakt übereinstimmen.
STUECKE["flug-tor-offen"] = Stueck(
    "minispiele/flug-tor-offen", "wandstueck", "wooden flag post with pennant", (110, 180),
    "A single upright turned wooden race-gate post with a round gilded brass finial ball at the very bottom end, "
    "a straight slender dark-oak pole rising straight up, and a long triangular cloth pennant flag in warm terracotta "
    "and ochre-gold fluttering cleanly to the right from the top of the pole. Straight vertical post on the left "
    "third of the image, pennant streaming horizontally to the right.",
    schluesselfarbe="gruen", kante=260, schatten_ebene=False,
)
STUECKE["flug-tor-durch"] = Stueck(
    "minispiele/flug-tor-durch", "wandstueck", "wooden flag post with pennant", (110, 180),
    basis="flug-tor-offen",
    aenderung=FARBE.format(
        was="pennant flag on the wooden post",
        wie="the cloth pennant flag is now fresh bright moss-green with a golden trim and a soft warm glow around the brass ball.",
    ),
    schluesselfarbe="magenta", kante=260, schatten_ebene=False,
)
STUECKE["flug-tor-verfehlt"] = Stueck(
    "minispiele/flug-tor-verfehlt", "wandstueck", "wooden flag post with pennant", (110, 180),
    basis="flug-tor-offen",
    aenderung=FARBE.format(
        was="pennant flag on the wooden post",
        wie="the cloth pennant flag is now muted dusty crimson-red and dark grey-brown, slightly dulled and weathered.",
    ),
    schluesselfarbe="gruen", kante=260, schatten_ebene=False,
)

# Bodenrennen-Gelände-Sprites (I3, ADR 0044, 2026-12-06): vier Gelände-Elemente für den Geröllhang im
# Papiertheater-Stil (zwei Felsbrocken-Varianten als Hindernisse, loses Geröllfeld, glatte Felsplatte, Sonnenstein).
STUECKE["boden-brocken-1"] = Stueck(
    "minispiele/boden-brocken-1", "fundstueck", "large angular mountain boulder", (140, 120),
    "A single massive, angular mountain boulder of dark grey-brown granite with sharp faceted rock faces, fine ink "
    "crosshatching, weathered cracks, and tiny tufts of dry moss along one crevice. Solid heavy obstacle rock, "
    "compact silhouette, viewed slightly from above in three-quarter side view.",
    schluesselfarbe="gruen", kante=240, schatten_ebene=False,
)
STUECKE["boden-brocken-2"] = Stueck(
    "minispiele/boden-brocken-2", "fundstueck", "wide rugged mountain boulder", (150, 115),
    "A single wide, craggy slate-grey and warm umber mountain boulder with slanted layered rock strata, jagged "
    "upper ridge, and deep inked shadow facets. Heavy solid obstacle stone, compact silhouette, viewed slightly "
    "from above in three-quarter side view.",
    schluesselfarbe="gruen", kante=240, schatten_ebene=False,
)
STUECKE["boden-geroell"] = Stueck(
    "minispiele/boden-geroell", "fundstueck", "flat patch of loose scree and gravel stones", (260, 130),
    "A single flat, compact oval patch of loose mountain scree, tumbled grey and dusty ochre gravel stones, and "
    "broken shale chips packed tightly together into one cohesive low ground mound. Clearly loose, rough, "
    "unsteady scree terrain seen slightly from above, with clean outer edge and no scattered loose pebbles "
    "detached from the patch.",
    schluesselfarbe="gruen", kante=360, schatten_ebene=False,
)
STUECKE["boden-felsplatte"] = Stueck(
    "minispiele/boden-felsplatte", "fundstueck", "wide flat smooth sandstone rock slab", (260, 120),
    "A single wide, flat, smooth-topped pale sandstone and warm limestone rock slab embedded low to the ground, "
    "with clean stepped edges, subtle parallel stone grain, and a crisp sunlit smooth running surface. Looks "
    "solid, firm, and fast to run across, viewed slightly from above.",
    schluesselfarbe="gruen", kante=360, schatten_ebene=False,
)
STUECKE["boden-sonnenstein"] = Stueck(
    "minispiele/boden-sonnenstein", "fundstueck", "warm sun-heated golden flat stone slab", (240, 130),
    "A single flat, rounded warm honey-ochre and amber-gold sun-baked stone slab glowing gently with absorbed "
    "sunlight, with fine warm terracotta veins and a soft golden-apricot sheen across its smooth top surface. "
    "Natural sunlit boulder slab, viewed slightly from above.",
    schluesselfarbe="gruen", kante=340, schatten_ebene=False,
)


def ordner(sid: str) -> Path:
    o = ORDNER / sid
    o.mkdir(parents=True, exist_ok=True)
    return o


def auswahl() -> dict[str, str]:
    p = ORDNER / "auswahl.json"
    return json.loads(p.read_text()) if p.exists() else {}


def prompt(st: Stueck) -> str:
    return " ".join([SATZ["schaustueck"], KAMERA[st.kamera], st.beschreibung + KEIN_TEXT])


def _erzeugen(text: str, ziel: Path, groesse: tuple[int, int], seed: int, refs: list[Path] | None) -> float:
    for versuch in range(4):
        try:
            return qwen.erzeugen(text, ziel, breite=groesse[0], hoehe=groesse[1], seed=seed, turbo=True,
                                 referenzen=refs)
        except Exception as fehler:  # noqa: BLE001 – GPU geteilt: Zeitüberschreitungen wiederholen
            print(f"  {ziel.name}: Versuch {versuch + 1}: {fehler}", flush=True)
            time.sleep(15)
    raise SystemExit("Bildserver antwortet nicht – abgebrochen")


def erzeugen(sid: str, seeds: list[int]) -> None:
    st = STUECKE[sid]
    o = ordner(sid)
    if st.basis:
        basis_stem = auswahl().get(st.basis)
        if not basis_stem:
            print(f"{sid}: übersprungen – für {st.basis} ist noch nichts gewählt", flush=True)
            return
        refs, text, groesse = [ORDNER / st.basis / f"{basis_stem}.png"], st.aenderung, Image.open(
            ORDNER / st.basis / f"{basis_stem}.png").size
    else:
        refs, text, groesse = None, prompt(st), st.groesse
    for seed in seeds:
        stem = f"s{seed}" if not st.basis else f"{basis_stem}-s{seed}"
        roh = o / f"{stem}.png"
        if not roh.exists():
            dauer = _erzeugen(text, roh, groesse, seed, refs)
            (o / f"{stem}.json").write_text(json.dumps({
                "stueck": sid, "schluessel": st.schluessel, "seed": seed, "stem": stem, "groesse": list(groesse),
                "kamera": st.kamera, "basis": f"{st.basis}:{basis_stem}" if st.basis else None, "stil": GEWAEHLT,
                "modell": qwen.MODELL_TURBO, "prompt": text, "dauer": round(dauer, 1), "werkzeug": WERKZEUG},
                ensure_ascii=False, indent=2) + "\n")
        key = o / f"{stem}-key.png"
        info = fs.key_erzeugen(roh, key, st.was, farbe=st.schluesselfarbe)
        frei = fs.freistellen(roh, key, st.schluesselfarbe, st.loecher)
        frei.save(o / f"{stem}.webp", lossless=True)
        meta = json.loads((o / f"{stem}.json").read_text())
        meta["freistellen"] = {**info, "loecher": st.loecher, "werkzeug": "werkzeuge/raeume/freistellen.py"}
        meta["freigestellt"] = list(frei.size)
        (o / f"{stem}.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n")
        print(f"{sid} {stem}: {frei.size}", flush=True)


# ================================================================ Zettel

def reisszwecke(frei: Image.Image) -> tuple[float, float] | None:
    """Mitte der gemalten Messing-Reißzwecke (gesättigtes Gelb bis Ocker im oberen Drittel), Pixel des Bilds."""
    hsv = np.asarray(frei.convert("RGB").convert("HSV"), np.float32)
    a = np.asarray(frei, np.float32)[..., 3]
    h, s, v = hsv[..., 0] * 360 / 255, hsv[..., 1] / 255, hsv[..., 2] / 255
    messing = (h > 25) & (h < 60) & (s > 0.4) & (v > 0.3) & (a > 128)
    messing[int(frei.height * 0.35):] = False
    from scipy import ndimage  # noqa: PLC0415
    lab, n = ndimage.label(messing)
    if not n:
        return None
    groesse = ndimage.sum(messing, lab, range(1, n + 1))
    k = int(np.argmax(groesse)) + 1
    ys, xs = np.where(lab == k)
    return float(xs.mean()), float(ys.mean())


def zettel_bild(st: Stueck, frei: Image.Image) -> tuple[Image.Image, dict]:
    """Zettel in seine feste Ausgabe (`st.ausgabe`) setzen: so groß wie möglich, die Reißzwecke waagrecht in der Mitte
    und auf der Höhe `st.nadel` (falls gefunden), darunter ein leichter Schatten gerade nach unten (eingerechnet)."""
    from PIL import ImageFilter  # noqa: PLC0415
    W, H = st.ausgabe
    versatz, weich = ZETTEL_SCHATTEN["versatz"] * H, ZETTEL_SCHATTEN["weich"] * H
    rand_s, rand_u = 1 + 1.5 * weich, versatz + 1.5 * weich
    fw, fh = frei.size
    pin = reisszwecke(frei) if st.nadel is not None else None
    px, py = pin if pin else (fw / 2, 0.0)
    grenzen = [(W / 2 - rand_s) / max(px, fw - px), (H - 1 - rand_u) / fh]
    if pin:
        grenzen.append((st.nadel * H - 1) / max(py, 1))
    f = min(grenzen)
    x0 = W / 2 - px * f
    y0 = (st.nadel * H - py * f) if pin else (H - rand_u - fh * f)
    if y0 + fh * f > H - rand_u:                    # unten kein Platz für den Schatten: höher setzen (Nadel rückt mit)
        y0 = H - rand_u - fh * f
    # auf ganze Pixel: in 4-facher Größe setzen und verkleinern (weiche Kanten bleiben)
    z = 4
    gross = Image.new("RGBA", (W * z, H * z), (0, 0, 0, 0))
    teil = frei.resize((max(1, round(fw * f * z)), max(1, round(fh * f * z))), Image.LANCZOS)
    a = teil.getchannel("A")
    schatten = Image.new("L", gross.size, 0)
    schatten.paste(a, (round(x0 * z), round((y0 + versatz) * z)))
    schatten = schatten.filter(ImageFilter.GaussianBlur(weich * z)).point(lambda v: round(v * ZETTEL_SCHATTEN["deckung"]))
    gross.paste(Image.merge("RGBA", (*[Image.new("L", gross.size, 30)] * 2, Image.new("L", gross.size, 18), schatten)))
    gross.alpha_composite(teil, (round(x0 * z), round(y0 * z)))
    bild = gross.resize((W, H), Image.LANCZOS)
    info = {"ausgabe": [W, H], "massstab": round(f, 4), "schatten": ZETTEL_SCHATTEN}
    if pin:
        info["nadel"] = round((y0 + py * f) / H, 3)
        info["nadel_x"] = round((x0 + px * f) / W, 3)
    elif st.nadel is not None:
        info["nadel"] = None
    return bild, info


# ================================================================ Sichten

def _schrift(groesse: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    try:
        return ImageFont.truetype("/usr/share/fonts/TTF/DejaVuSans.ttf", groesse)
    except OSError:
        return ImageFont.load_default()


def _einpassen(bild: Image.Image, b: float, h: float) -> Image.Image:
    f = min(b / bild.width, h / bild.height)
    return bild.resize((max(1, round(bild.width * f)), max(1, round(bild.height * f))), Image.LANCZOS)


def _setzen(grund: Image.Image, st: Image.Image, fx: float, fy: float, dpr: float) -> None:
    """Stück mit dem Fuß (Mitte unten) auf (fx, fy), darunter die Schatten-Ebene `papier-boden` wie in der App."""
    from ebenen import LICHT_PAPIER, faktor_bild, papier_schatten  # noqa: PLC0415
    a = np.asarray(st, np.float32)[..., 3] / 255
    h, w = a.shape
    zeilen = np.where(a.max(axis=1) > 0.5)[0]
    unten = zeilen.max() if len(zeilen) else h - 1
    sp = np.where(a[max(0, unten - max(2, h // 40)):unten + 1].max(axis=0) > 0.5)[0]
    stand = (sp.min() / w, sp.max() / w) if len(sp) else (0.3, 0.7)
    faktor, ox, oy = papier_schatten(a, (w / 2, unten), stand, LICHT_PAPIER["papier-boden"], dpr)
    x0, y0 = round(fx - w / 2), round(fy - unten)
    sb = faktor_bild(faktor).convert("RGB")
    teil = grund.crop((x0 + ox, y0 + oy, x0 + ox + sb.width, y0 + oy + sb.height))
    grund.paste(ImageChops.multiply(teil, sb), (x0 + ox, y0 + oy))
    grund.paste(st, (x0, y0), st)


def szene(st: Stueck, bild: Image.Image, dpr: int, stufe: int = 1) -> Image.Image:
    """Das Stück an seinem Platz im gemalten Zimmer (Ausschnitt, Pixeldichte `dpr`): Pokale im Pokalschrank (große im
    hohen obersten Fach), Fundstücke unten links in der Vitrine."""
    import layout  # noqa: PLC0415
    b, h = st.kasten
    if st.ausgabe:                               # Zettel an der Pinnwand des Kontors (Platz 1), wie in der App
        aw = layout.KONTOR_ARBEITSWAND
        px0, py0, px1, py1 = aw["pinnwand"]
        fx, fy = aw["zettel"][0]
        box = (px0 + 344 - 10, py0 - 10, px0 + 344 + 150, py0 + 130)
        hg = Image.open(APP_BILDER / f"kontor/kontor-{stufe}.webp").convert("RGB")
        g = hg.crop(box).resize(((box[2] - box[0]) * dpr, (box[3] - box[1]) * dpr), Image.LANCZOS)
        z = bild.resize((b * dpr, h * dpr), Image.LANCZOS)
        g.paste(z, (round((fx + 344 - box[0]) * dpr - z.width / 2), round((fy - box[1]) * dpr - z.height)), z)
        return g
    if st.kamera == "fundstueck":
        hg = Image.open(APP_BILDER / f"trophaeenzimmer/vitrine-{stufe}.webp").convert("RGB")
        x0, _, _, y1 = layout.tz_raster("vitrine", stufe, "vitrine")
        fx, fy = x0 + (b + 2 * RAND) / 2, y1 - RAND
        box = (int(x0) - 40, int(y1) - 230, int(x0) + 320, int(y1) + 40)
    else:
        hg = Image.open(APP_BILDER / f"trophaeenzimmer/eingang-{stufe}.webp").convert("RGB")
        x0, y0, x1, y1 = layout.tz_raster("pokalschrank", stufe, "eingang")
        oben = y0 + layout.tz_zeilen("pokalschrank", 2)[0]       # Unterkante des obersten (hohen) Fachs
        fy = (oben if b > ZELLE["pokal"][0] else y1) - RAND
        fx = x0 + (b + 2 * RAND) / 2
        box = (int(x0) - 30, int(fy) - 300, int(x0) + 280, int(fy) + 30)
    g = hg.crop(box).resize(((box[2] - box[0]) * dpr, (box[3] - box[1]) * dpr), Image.LANCZOS)
    _setzen(g, _einpassen(bild, b * dpr, h * dpr), (fx - box[0]) * dpr, (fy - box[1]) * dpr, dpr)
    return g


def ansicht(bild: Image.Image, hoehe: int = 450) -> Image.Image:
    g = Image.new("RGB", (round(hoehe * 1.25), hoehe + 40), (241, 232, 212))
    s = _einpassen(bild, g.width - 40, hoehe)
    _setzen(g, s, g.width / 2, hoehe + 20, 2)
    return g


def _beschriftet(bild: Image.Image, text: str) -> Image.Image:
    b = Image.new("RGB", (bild.width, bild.height + 28), (238, 229, 210))
    b.paste(bild, (0, 28))
    ImageDraw.Draw(b).text((4, 5), text, fill=(30, 20, 10), font=_schrift(17))
    return b


def _zeile(teile: list[Image.Image]) -> Image.Image:
    z = Image.new("RGB", (sum(t.width + 12 for t in teile), max(t.height for t in teile)), (238, 229, 210))
    x = 0
    for t in teile:
        z.paste(t, (x, 0))
        x += t.width + 12
    return z


def _stapeln(zeilen: list[Image.Image]) -> Image.Image:
    b = Image.new("RGB", (max(z.width for z in zeilen), sum(z.height + 12 for z in zeilen)), (238, 229, 210))
    y = 0
    for z in zeilen:
        b.paste(z, (0, y))
        y += z.height + 12
    return b


def alt_bild(st: Stueck) -> Image.Image | None:
    """Bisheriges Bild: die gelieferte Fassung (bei der Plakette die frühere unter `kontor/`, bei Zetteln die Skizze)."""
    for p in (APP_BILDER / f"{st.schluessel}.webp", APP_BILDER / "kontor/plakette.webp" if st.schluessel.endswith(
            "/plakette") else None, APP_BILDER / "platzhalter" / f"{st.schluessel}.svg"):
        if p is not None and p.exists() and p.suffix == ".webp":
            return Image.open(p).convert("RGBA")
    return None


def bogen(sid: str) -> Path:
    st = STUECKE[sid]
    o = ordner(sid)
    kandidaten = [("bisher", alt_bild(st))] + [(p.stem, Image.open(p).convert("RGBA"))
                                                for p in sorted(o.glob("*.webp"))]
    if st.ausgabe:                               # Zettel: so, wie sie geliefert würden
        kandidaten = [(n, b if n == "bisher" or b is None else zettel_bild(st, b)[0]) for n, b in kandidaten]
    zeilen = []
    for name, bild in kandidaten:
        if bild is None:
            continue
        zeilen.append(_zeile([_beschriftet(szene(st, bild, 1), f"{name}: im Zimmer ×1"),
                              _beschriftet(szene(st, bild, 2), "×2"),
                              _beschriftet(ansicht(bild), f"groß ({bild.width} × {bild.height})")]))
    PROBEBILDER.mkdir(parents=True, exist_ok=True)
    ziel = PROBEBILDER / f"schaustueck-{sid}.jpg"
    _stapeln(zeilen).save(ziel, quality=86)
    print(ziel)
    return ziel


def waehlen(paare: list[str]) -> None:
    a = auswahl()
    for p in paare:
        k, _, stem = p.partition("=")
        if not (ORDNER / k / f"{stem}.webp").exists():
            raise SystemExit(f"{k}: {stem} fehlt")
        a[k] = stem
    ORDNER.mkdir(parents=True, exist_ok=True)
    (ORDNER / "auswahl.json").write_text(json.dumps(dict(sorted(a.items())), ensure_ascii=False, indent=2) + "\n")
    print(a)


def reihe(basis: str) -> Path:
    """Gold, Messing, Zinn einer Pokalform nebeneinander: im Schrank (×2) und groß; Deckung der Silhouette mit Gold."""
    a = auswahl()
    ids = [basis] + [k for k, s in STUECKE.items() if s.basis == basis]
    bilder = [(k, Image.open(ORDNER / k / f"{a[k]}.webp").convert("RGBA")) for k in ids if k in a]

    def maske(b: Image.Image) -> np.ndarray:
        return np.asarray(b.resize((300, 450)))[..., 3] > 128

    gold = maske(bilder[0][1])
    teile = []
    for k, b in bilder:
        m = maske(b)
        deckung = (gold & m).sum() / max(1, (gold | m).sum())
        teile.append(_beschriftet(_zeile([szene(STUECKE[k], b, 2), ansicht(b, 360)]), f"{k} (Deckung {deckung:.2f})"))
    ziel = PROBEBILDER / f"schaustueck-reihe-{basis}.jpg"
    _stapeln(teile).save(ziel, quality=86)
    print(ziel)
    return ziel


# ================================================================ Liefern

def liefern(ids: list[str]) -> None:
    import insitu  # noqa: PLC0415
    a = auswahl()
    versaetze: dict[str, list[int]] = {}
    quellen: dict[str, str] = {}
    for sid in ids:
        st = STUECKE[sid]
        stem = a[sid]
        bild = Image.open(ORDNER / sid / f"{stem}.webp").convert("RGBA")
        kante = st.kante or LIEFER_KANTE
        lieferung: dict = {"kante": kante, "guete": LIEFER_GUETE, "alpha": LIEFER_ALPHA}
        if st.ausgabe:
            bild, lieferung["zettel"] = zettel_bild(st, bild)
            lieferung.pop("kante")
        else:
            f = kante / max(bild.size)
            if f < 1:
                bild = bild.resize((round(bild.width * f), round(bild.height * f)), Image.LANCZOS)
        ziel = APP_BILDER / f"{st.schluessel}.webp"
        ziel.parent.mkdir(parents=True, exist_ok=True)
        bild.save(ziel, quality=LIEFER_GUETE, alpha_quality=LIEFER_ALPHA, method=6)
        if st.loecher == "leinwand":
            lieferung["innen"] = lichte_weite(bild)
        meta = json.loads((ORDNER / sid / f"{stem}.json").read_text())
        herkunft_schreiben(ziel, {**meta, "geliefert": time.strftime("%Y-%m-%d %H:%M"), "lieferung": lieferung})
        # Schatten-Ebene für die Anzeigegröße (Bildpixel je Bühnenpixel)
        if st.schatten_ebene:
            anzeige = min(st.kasten[0] * bild.height / bild.width, st.kasten[1])
            v = insitu.schatten_ebene(st.schluessel, st.licht, bild.height / anzeige)
            if v is not None:
                versaetze[st.schluessel] = v
        else:
            (APP_BILDER / f"{st.schluessel}-schatten.webp").unlink(missing_ok=True)
        quellen[st.schluessel] = f"{WERKZEUG}: {sid} {stem}"
        print(f"{st.schluessel}: {bild.size}, {ziel.stat().st_size // 1024} KB", flush=True)
    insitu._manifest_eintraege([STUECKE[s].schluessel for s in ids], versaetze, quellen)


def lichte_weite(bild: Image.Image) -> list[float]:
    """Leinwand eines Rahmens als Anteile (u0, v0, u1, v1): Zeilen und Spalten, die zu mehr als der Hälfte hell und
    deckend sind. Die App gleicht `RAHMEN.innen` damit ab (test/trophaeenzimmer.test.ts)."""
    a = np.asarray(bild.convert("RGBA"), np.float32)
    hell = (a[..., :3].mean(axis=2) > 200) & (a[..., 3] > 200)
    xs, ys = np.where(hell.mean(axis=0) > 0.5)[0], np.where(hell.mean(axis=1) > 0.5)[0]
    h, w = hell.shape
    return [round(xs.min() / w, 3), round(ys.min() / h, 3), round((xs.max() + 1) / w, 3), round((ys.max() + 1) / h, 3)]


def _auswaehlen(muster: list[str]) -> list[str]:
    if not muster:
        return list(STUECKE)
    return [k for k in STUECKE if any(fnmatch.fnmatch(k, m) for m in muster)]


if __name__ == "__main__":
    befehl, *rest = [x for x in sys.argv[1:] if not x.startswith("--")]
    seeds_ = [int(s) for s in next((x.split("=", 1)[1] for x in sys.argv if x.startswith("--seeds=")),
                                   "3,4,5,6").split(",")]
    if befehl == "erzeugen":
        for k in _auswaehlen(rest):
            erzeugen(k, seeds_)
    elif befehl == "bogen":
        for k in _auswaehlen(rest):
            bogen(k)
    elif befehl == "waehlen":
        waehlen(rest)
    elif befehl == "reihe":
        reihe(rest[0])
    elif befehl == "liefern":
        liefern(_auswaehlen(rest))
    else:
        raise SystemExit(__doc__)
