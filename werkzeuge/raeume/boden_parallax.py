"""Nahtlos horizontal kachelbare Parallax-Ebenen der Rennen: Bodenrennen (I3, ADR 0044) und Renn-Proben je Ort (P8).

Ein Ort einer Renn-Probe ist ein Satz von Einträgen in `EBENEN` (Präfix des Orts, etwa `spalte-…`); die App wählt den
Satz je Probe in `PROBEN_STRECKE` (`packages/app/src/minispiele/proben.ts`).

Verfahren (identisch zu den 4 Flugrennen-Ebenen in `minispiele/flug-*.herkunft.json`):
1. Rohbild per Qwen-Image 2.1 Turbo im Papiertheater-/Federaquarell-Stil (`SATZ["aussen"]`).
2. Horizontal um 50 % verschieben (`np.roll`), sodass die alte Außennaht in die Bildmitte wandert.
3. Mittelnaht per Qwen-Image-Edit nahtlos übermalen (ohne Motivsprung an den äußeren Rändern).
4. Weiche Überblendung der unveränderten äußeren Ränder mit dem geheilten Mittelstreifen (garantiert
   exakte Kachelbarkeit ohne Kante).
5. Bei Ebenen mit transparentem Himmel oben: Freistellen per Schlüsselfarbe (`freistellen.py`, Grün),
   anschließend Zuschnitt/Skalierung auf Zielmaß, WebP + `.herkunft.json` + Manifest-Eintrag.

Aufruf (aus dem Projektwurzelverzeichnis):
    python3 -I werkzeuge/raeume/boden_parallax.py erzeugen [ebene …]
    python3 -I werkzeuge/raeume/boden_parallax.py liefern [ebene …]
"""

from __future__ import annotations

import json
import sys
import time
from dataclasses import asdict, dataclass
from datetime import date
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

HIER = Path(__file__).resolve().parent
sys.path.insert(0, str(HIER))
sys.path.insert(0, str(HIER.parent / "comfyui"))
from bausteine import PAPIER, SATZ, VERWEIS, WURZEL  # noqa: E402
import ebenen_nacharbeit as nacharbeit  # noqa: E402
from ebenen_nacharbeit import Insel, Papier  # noqa: E402
import freistellen as fs  # noqa: E402
import qwen  # noqa: E402

ORDNER = PAPIER / "boden-parallax"
APP_BILDER = WURZEL / "packages" / "app" / "src" / "raeume" / "bilder"
WERKZEUG = "werkzeuge/raeume/boden_parallax.py"
LIEFER_GUETE = 84
LIEFER_ALPHA = 90


@dataclass(frozen=True)
class Ebene:
    id: str
    schluessel: str
    art: str                       # "hintergrund" | "sprite"
    roh_groesse: tuple[int, int]   # Erzeugungsgröße (Vielfache von 16)
    ziel_groesse: tuple[int, int]  # Liefergröße (b, h)
    seeds: tuple[int, int]         # (t2i_seed, naht_seed)
    transparent_oben: bool         # Himmel oben freistellen?
    was_freistellen: str           # Objektbeschreibung für Key-Bild (leer = Weiß-Flood-Fill von oben)
    beschreibung: str              # deutsche Kurzbeschreibung für Herkunft
    prompt: str                    # englischer Motiv-Prompt
    stil_aussen: bool = True       # SATZ["aussen"] voranstellen? (False bei reinem Himmel)
    stil: str = ""                 # eigener Stil-Vorsatz statt SATZ["aussen"]/HIMMEL_STIL (Orte der Renn-Proben)
    frei_von: str = "oben"         # "oben" | "unten": Seite, von der der weiße Grund freigestellt wird (Decke: "unten");
                                   # "nebel": weißer Dunst auf Schwarz, Alpha aus der Helligkeit (`_nebel_rgba`)
    naht_zusatz: str = ""          # Zusatz zum Heilen der Naht (etwa: einen Pfad über die Naht hinweg verbinden)
    luecke: tuple[int, int] | None = None            # (Breite, seed): Das Heilen ließ die Naht stehen; eine leere Lücke dieser
                                   # Breite um die Naht wird stattdessen neu gemalt (`_luecke_malen`)
    kachelbar: bool = True         # False: Einzelstück (Ziel-Element eines Satzes wie der Kutter), ohne Naht-Heilen,
                                   # Grün-Key mit `was_freistellen`, ringsum auf den Inhalt beschnitten
    key: str = "gruen"             # Freistellen bei `was_freistellen`: "gruen" = Grün-Key über den Bildserver; "papier" =
                                   # ohne Bildserver aus dem Abstand zum Papiergrund (`fs.alpha_papier`), für Einzelstücke
                                   # mit Grün im Motiv oder hellen Flächen, die der Key verliert (Wiese, Sand, Glaskugeln)
    # Nacharbeit (`ebenen_nacharbeit.py`), wo das Freistellen nicht reicht; ihr Ergebnis `kachel-nacharbeit.png` wird geliefert
    inseln: tuple[Insel, ...] = ()
    wolke_seeds: tuple[int, int] | None = None      # Fels ohne Wolken, Wolke davor
    papier: Papier | None = None                    # Papier aus Farn, Gras und Wurzeln gerechnet (ohne Bildserver)
    zeilen: tuple[int, int] | None = None           # fester Beschnitt (Rohbild-Zeilen), damit die Lage in `ebenen.ts` stimmt
    ausschnitt: tuple[int, int, int, int] | None = None      # dasselbe für ein Einzelstück (x0, y0, x1, y1)
    wasser_unten_ab: int = 0       # > 0: Wasser am Fuß (kühle/weiße Töne) ab dieser Rohbild-Zeile von unten her
                                   # freistellen und leere Zeilen unten abschneiden, damit die ferne Ebene auf dem
                                   # Meer des Himmels steht statt einen eigenen hellen Wasserstreifen zu zeichnen (Q4)
    weich: tuple[float, float, float] = (0.0, 0.0, 0.0)
                                   # Einzelstück: Alpha läuft (links, rechts, oben) über diesen Anteil der Breite bzw.
                                   # Höhe weich aus, damit es ohne harte Kante in die Ebenen dahinter übergeht (Q9)
    vorne_teil: tuple[tuple[int, int], ...] = ()
                                   # Einzelstück: Vieleck im Rohbild (px), dessen Inhalt als zweites Stück
                                   # `<schluessel>-vorne` gleicher Größe geliefert wird (vor dem Drachen gezeichnet,
                                   # etwa der vordere Torpfeiler); im Hauptbild bleibt die Stelle leer (Q9)

    @property
    def nachgearbeitet(self) -> bool:
        return bool(self.inseln or self.wolke_seeds or self.papier)


HIMMEL_STIL = (
    "Delicate hand-painted watercolour wash with very subtle vintage paper texture, soft alpine daylight palette, "
    "illustrated storybook sky background."
)

EBENEN: dict[str, Ebene] = {
    "boden-himmel": Ebene(
        id="boden-himmel",
        schluessel="minispiele/boden-himmel",
        art="hintergrund",
        roh_groesse=(1280, 720),
        ziel_groesse=(1280, 720),
        seeds=(45, 55),
        transparent_oben=False,
        was_freistellen="",
        beschreibung="Hochgebirgshimmel für das Bodenrennen (horizontal nahtlos kachelbar)",
        prompt=(
            "Full-frame empty alpine sky from top edge to bottom edge: soft cool slate-blue and pale glacier-blue at "
            "the top transitioning smoothly into warm sunlit cream and very pale golden-ochre mist at the bottom, "
            "with a few faint, delicate wispy cirrus clouds drifting horizontally. Strictly sky and clouds only across "
            "the entire frame, zero horizon, zero mountains, zero ground, zero buildings, zero trees, zero text."
        ),
        stil_aussen=False,
    ),
    "boden-grate-fern": Ebene(
        id="boden-grate-fern",
        schluessel="minispiele/boden-grate-fern",
        art="sprite",
        roh_groesse=(1920, 384),
        ziel_groesse=(1920, 260),
        seeds=(42, 52),
        transparent_oben=True,
        was_freistellen="",
        beschreibung="Ferne gezackte Berggrate für Bodenrennen-Parallax (transparent, nahtlos kachelbar)",
        prompt=(
            "Wide horizontal side-view strip of distant jagged rocky alpine mountain ridges and craggy peaks stretching "
            "all the way from the left edge to the right edge at even height, pale dusty blue-grey and cool stone "
            "watercolour wash with delicate ink hatching on rocky slopes, resting solidly along the bottom edge, "
            "against a completely plain flat pure white empty sky above. No clouds, no trees, no buildings, no text."
        ),
    ),
    "boden-hang": Ebene(
        id="boden-hang",
        schluessel="minispiele/boden-hang",
        art="sprite",
        roh_groesse=(1920, 768),
        ziel_groesse=(1920, 640),
        seeds=(43, 53),
        transparent_oben=True,
        was_freistellen="",
        beschreibung="Begehbarer Geröllhang für das Bodenrennen (oben gezackte Hangkante, nahtlos kachelbar)",
        papier=Papier(heller_fels=((0, 0, 1920, 768),), zart=((340, 89, 495, 115), (1395, 130, 1500, 153))),
        zeilen=(89, 768),
        prompt=(
            "Wide horizontal side-view of a broad, open sunlit alpine mountain scree slope filling the lower 85 percent "
            "of the image from edge to edge, with a slightly jagged rocky ridge line along the top border against a "
            "plain flat pure white empty sky strip in the very top 15 percent. The slope itself is a calm, even, "
            "passable ochre-sandstone and warm dusty earth hillside with subtle slanted geological rock strata lines, "
            "fine inked hatching, small scattered pebbles, and occasional tiny tufts of dry mountain grass. Calm, "
            "uncluttered surface without large boulders, without paths, without trees, without animals, without text."
        ),
    ),
    "boden-rand-nah": Ebene(
        id="boden-rand-nah",
        schluessel="minispiele/boden-rand-nah",
        art="sprite",
        roh_groesse=(1920, 256),
        ziel_groesse=(1920, 140),
        seeds=(44, 54),
        transparent_oben=True,
        was_freistellen="the foreground strip of dark rocky ledges, low stones and dry mountain grass along the bottom",
        beschreibung="Naher Felskanten- und Grasstreifen für Bodenrennen-Parallax (transparent, nahtlos kachelbar)",
        prompt=(
            "Wide horizontal foreground border strip along the bottom edge showing low weathered dark slate rock ledges, "
            "angled stone edges, and small tufts of dry golden-olive mountain grass stretching cleanly from left edge "
            "to right edge, against a completely plain flat pure white empty upper background. Keep the rocks low and "
            "hugging the bottom half so the upper half stays completely empty white. No animals, no trees, no text."
        ),
    ),
}

# Kristallspalte (Renn-Probe `kristallspalte`, P8a): enge, eisglatte Felsschlucht im Dämmerlicht. Die Mitte bleibt ein
# helles Lichtband, damit die Bahn des Drachen lesbar ist; Decke und Grund rahmen sie oben und unten.
SPALTE_STIL = (
    "Delicate hand-painted watercolour wash with fine ink pen lines and very subtle vintage paper texture, cool dim "
    "dusk palette of pale ice blue, cold blue-grey granite and blue-white, strictly no warm colours, no brown, no "
    "ochre, no sand, illustrated storybook style."
)

EBENEN |= {
    "spalte-tiefe": Ebene(
        id="spalte-tiefe",
        schluessel="minispiele/spalte-tiefe",
        art="hintergrund",
        roh_groesse=(1280, 720),
        ziel_groesse=(1280, 720),
        seeds=(102, 112),
        transparent_oben=False,
        was_freistellen="",
        beschreibung="Tiefe der Kristallspalte: ferne vereiste Felswände, helles Lichtband in der Mitte (nahtlos kachelbar)",
        prompt=(
            "Completely empty, deserted full-frame backdrop: the far back wall of a narrow icy mountain cleft at dusk, "
            "faint misty pale blue-grey frozen granite with soft vertical ice ribs and frost, darker slate blue towards "
            "the top and bottom edges, and a wide soft horizontal band of pale cold blue-white light running through "
            "the middle from the left edge to the right edge. Soft, hazy, low contrast, evenly spread across the "
            "width, no focal point, no foreground. No creatures, no animals, no deer, no people, no sky, no text."
        ),
        stil=SPALTE_STIL,
    ),
    "spalte-rippen-fern": Ebene(
        id="spalte-rippen-fern",
        schluessel="minispiele/spalte-rippen-fern",
        stil=SPALTE_STIL,
        art="sprite",
        roh_groesse=(1920, 384),
        ziel_groesse=(1920, 376),
        seeds=(103, 113),
        luecke=(240, 1),
        transparent_oben=True,
        was_freistellen="the band of frozen, ice-glazed rocks and crags along the bottom, including all white ice and snow on them",
        zeilen=(8, 384),
        beschreibung="Ferne vereiste Felsrippen der Kristallspalte (unten, transparent, nahtlos kachelbar)",
        prompt=(
            "Wide horizontal side-view strip of a continuous band of distant frozen rock ribs and jagged ice-glazed "
            "crags rising from the bottom edge, unbroken and filling the full width from the very left edge to the "
            "very right edge, cut off by both side edges, at uneven but similar height, "
            "pale misty blue-grey stone washed with smooth clear ice, a few short pale blue icicles and faint frost "
            "glitter, delicate ink hatching, resting solidly along the bottom edge, against a completely plain flat "
            "pure white empty background above. No sky colour, no trees, no buildings, no animals, no text."
        ),
    ),
    "spalte-decke": Ebene(
        id="spalte-decke",
        schluessel="minispiele/spalte-decke",
        stil=SPALTE_STIL,
        art="sprite",
        roh_groesse=(1920, 384),
        ziel_groesse=(1920, 268),
        seeds=(101, 111),
        transparent_oben=True,
        frei_von="unten",
        was_freistellen="",
        beschreibung="Überhängende Felsdecke der Kristallspalte mit Eiszapfen (oben, transparent, nahtlos kachelbar)",
        prompt=(
            "Wide horizontal side-view strip of an overhanging dark slate-grey rock ceiling hanging down from the top "
            "edge, stretching all the way from the left edge to the right edge, glazed with smooth clear ice, with "
            "rows of short pale blue icicles and frozen drips hanging down from its uneven lower rim, delicate ink "
            "hatching, the rock attached solidly along the top edge, against a completely plain flat pure white empty "
            "background below. No sky colour, no ground, no trees, no animals, no text."
        ),
    ),
    "spalte-grund-nah": Ebene(
        id="spalte-grund-nah",
        schluessel="minispiele/spalte-grund-nah",
        stil=SPALTE_STIL,
        art="sprite",
        roh_groesse=(1920, 256),
        ziel_groesse=(1920, 120),
        seeds=(102, 112),
        luecke=(260, 3),
        transparent_oben=True,
        was_freistellen="",
        zeilen=(137, 256),
        beschreibung="Naher vereister Felsgrund der Kristallspalte (unten, transparent, nahtlos kachelbar)",
        prompt=(
            "Wide horizontal foreground border strip along the bottom edge showing low dark slate rock ledges glazed "
            "with slick clear ice, frozen puddles, small frost-covered stones and short pale blue icicles, stretching "
            "cleanly from left edge to right edge, against a completely plain flat pure white empty upper background. "
            "Keep the rocks low and hugging the bottom half so the upper half stays completely empty white. "
            "No animals, no trees, no text."
        ),
    ),
}

# Zielstück der Kristallspalte (Q6, `StreckenStueck` in `rennen/ebenen.ts`): der vereiste Felsabsatz, auf dem der
# erstarrte Handschuh liegt (dunkles Leder wie im Fundbild `ausfluege/handschuh-fund`). Das Leder ist die einzige warme
# Farbe; der Prompt nimmt es ausdrücklich vom kalten Stil-Vorsatz aus.
EBENEN |= {
    "spalte-absatz": Ebene(
        id="spalte-absatz",
        schluessel="minispiele/spalte-absatz",
        stil=SPALTE_STIL,
        art="sprite",
        roh_groesse=(1024, 1024),
        ziel_groesse=(640, 0),
        seeds=(181, 191),
        transparent_oben=True,
        kachelbar=False,
        was_freistellen="the icy rock ledge together with the leather glove lying on top of it",
        beschreibung="Felsabsatz am Ende der Kristallspalte, auf dem der erstarrte Handschuh liegt (Zielstück, freigestellt)",
        prompt=(
            "A single solid, stepped outcrop of dark blue-grey slate rock seen exactly from the side, rooted firmly in "
            "the bottom edge and rising as a broad rock mass to about two thirds of the height, wider at its foot, "
            "its sides cracked and glazed with smooth clear ice, short pale blue icicles and frost on its edges, and "
            "a small flat shelf on its top; on this shelf lies one small old weathered dragon-rider gauntlet of dark "
            "brown leather with a wide cuff, dusted with white hoarfrost, small compared to the rock, about a sixth "
            "of the rock's width. The dark brown leather is the only warm colour in the picture. Ink pen contour "
            "lines and delicate hatching, the whole outcrop fully visible and centred with space around it, on a "
            "completely plain flat pure white empty background. Not floating, no icicles beneath it. No other "
            "objects, no jug, no animals, no people, no sky colour, no text."
        ),
    ),
}

# Windscharte (Renn-Probe `windscharte`, P8b): schmaler Felsdurchlass hoch über den Wolken in hellem Licht. Das
# Wolkenmeer liegt im Hintergrund und zieht mit `drift` (weiße Wolken lassen sich vom weißen Grund nicht freistellen);
# steile Felsflanken ragen von unten auf (Q7: nichts hängt von oben), die obere Hälfte bleibt offene Luft für die Bahn.
SCHARTE_STIL = (
    "Delicate hand-painted watercolour wash with fine ink pen lines and very subtle vintage paper texture, bright "
    "high-altitude daylight palette of cool silver-grey granite, blue-grey shadows and brilliant white snow, strictly "
    "no warm colours, no beige, no brown, no ochre, no sand, illustrated storybook style."
)

EBENEN |= {
    "scharte-himmel": Ebene(
        id="scharte-himmel",
        schluessel="minispiele/scharte-himmel",
        art="hintergrund",
        roh_groesse=(1280, 720),
        ziel_groesse=(1280, 720),
        seeds=(241, 251),
        luecke=(300, 3),
        transparent_oben=False,
        was_freistellen="",
        beschreibung="Himmel der Windscharte: klares Licht über einem weiten Wolkenmeer mit ziehenden Fetzen (nahtlos kachelbar)",
        prompt=(
            "Completely empty full-frame high-altitude skyscape far above the clouds in brilliant clear daylight: a "
            "clear pale sky blue upper half, and in the lower third a wide, flat, endless sea of soft white clouds "
            "stretching evenly from the left edge to the right edge, with long thin horizontal wisps and torn shreds of "
            "cloud streaming sideways in a strong wind through the middle. Evenly spread across the width, no focal "
            "point, no sun disc. No mountains, no rocks, no birds, no creatures, no animals, no people, no text."
        ),
        stil=SCHARTE_STIL,
    ),
    "scharte-gipfel-fern": Ebene(
        id="scharte-gipfel-fern",
        schluessel="minispiele/scharte-gipfel-fern",
        stil=SCHARTE_STIL,
        art="sprite",
        roh_groesse=(1920, 384),
        ziel_groesse=(1920, 273),
        seeds=(242, 252),
        luecke=(200, 3),
        transparent_oben=True,
        was_freistellen="the whole mountain range along the bottom, including all white snow fields and snowy slopes between the summits",
        zeilen=(111, 384),
        beschreibung="Ferne Gipfelspitzen der Windscharte (unten, transparent, nahtlos kachelbar)",
        prompt=(
            "Wide horizontal side-view strip of a continuous row of distant sharp pale blue-grey granite mountain "
            "summits and needle peaks rising from the bottom edge, unbroken and filling the full width from the very "
            "left edge to the very right edge, cut off by both side edges, at uneven but similar height, misty and "
            "faint with thin snow streaks and delicate ink hatching, resting solidly along the bottom edge, against a "
            "completely plain flat pure white empty background above. No sky colour, no clouds, no trees, no "
            "buildings, no animals, no text."
        ),
    ),
    "scharte-flanken": Ebene(
        id="scharte-flanken",
        schluessel="minispiele/scharte-flanken",
        stil=SCHARTE_STIL,
        art="sprite",
        roh_groesse=(1920, 640),
        ziel_groesse=(1920, 0),
        seeds=(262, 272),
        transparent_oben=True,
        was_freistellen="the grey granite rock spires and crags",
        beschreibung="Steile Felsflanken der Windscharte, von unten aufragend, im Wechsel hoch und tief (transparent, nahtlos kachelbar)",
        prompt=(
            "Wide horizontal side-view strip of a few slender, steep, jagged cool blue-grey granite rock spires and "
            "narrow sheer crag walls rising from the bottom edge to sharp pointed tips, like the sides of a narrow "
            "mountain pass, alternating along the width: a tall needle-sharp spire, then a wide empty gap where the "
            "rock dips down low to the bottom edge, then a shorter cluster of crags, then another tall spire, with "
            "wide areas of empty white between them. Cold silver-grey stone, sunlit on their left edges, deep blue-grey "
            "shadowed faces, thin streaks of snow and frost in the cracks, fine ink outlines and delicate ink "
            "hatching, painted like a storybook watercolour, not a photograph. All rock attached solidly along the "
            "bottom edge, the row continuing past the very left and very right edge, against a completely plain flat "
            "pure white empty background above. No snow caps on the tips. Nothing hangs from the top. No sky colour, "
            "no clouds, no trees, no animals, no birds, no text."
        ),
    ),
    "scharte-zacken-nah": Ebene(
        id="scharte-zacken-nah",
        schluessel="minispiele/scharte-zacken-nah",
        stil=SCHARTE_STIL,
        art="sprite",
        roh_groesse=(1920, 256),
        ziel_groesse=(1920, 115),
        seeds=(234, 244),
        transparent_oben=True,
        was_freistellen="",
        beschreibung="Nahe Felszacken der Windscharte (unten, transparent, nahtlos kachelbar)",
        prompt=(
            "Wide horizontal foreground border strip along the bottom edge showing low jagged cool dark slate-grey "
            "granite rock teeth and sharp wind-scoured ledges with thin frost on their edges, stretching cleanly from "
            "left edge to right edge, against a completely plain flat pure white empty upper background. Keep the rocks "
            "low and hugging the bottom half so the upper half stays completely empty white. No grass, no animals, "
            "no birds, no trees, no text."
        ),
    ),
}

# Zielstück der Windscharte (Q6): der stille, sonnige Kessel hinter der Scharte – eine geschützte Felsmulde mit
# sonniger Bergwiese und kleinem See zwischen zwei Felsrücken. Kein Firnfeld: Weißer Schnee verschwindet beim
# Freistellen mit dem weißen Grund. Grüne Wiese: Freistellen über den Papiergrund (`key="papier"`).
EBENEN |= {
    "scharte-kessel": Ebene(
        id="scharte-kessel",
        schluessel="minispiele/scharte-kessel",
        stil=SCHARTE_STIL,
        art="sprite",
        roh_groesse=(1344, 768),
        ziel_groesse=(900, 0),
        seeds=(281, 291),
        transparent_oben=True,
        kachelbar=False,
        key="papier",
        was_freistellen="the whole mountain basin with its rock ridges, the green meadow, the boulders and the small lake",
        beschreibung="Der stille, sonnige Kessel hinter der Windscharte: Felsmulde mit Bergwiese und kleinem See (Zielstück, freigestellt)",
        prompt=(
            "A single wide, sheltered high mountain cirque seen from the side: two steep cool blue-grey granite rock "
            "ridges rising from the bottom edge at the left and at the right, with thin snow streaks in their gullies, "
            "and between them a calm, sunlit bowl of soft fresh green alpine meadow, a small still mountain tarn of "
            "clear pale blue water reflecting the light, and a few scattered rounded silver-grey boulders, everything "
            "bathed in bright, calm, gentle sunshine with soft blue-grey shadows, ink pen contour lines and delicate hatching, the whole cirque fully visible and "
            "centred with space around it, on a completely plain flat pure white empty background. No sky colour, no "
            "clouds, no trees, no buildings, no animals, no birds, no people, no text."
        ),
    ),
}

# Klamm am Wolkenkamm (Renn-Probe `schlucht`, P8b): enge, kühle Felsklamm, durch die der Wind pfeift. Kühler
# Gebirgston mit etwas Moos statt der früheren ockerfarbenen Sandsteinkulisse; ein helles Band in der Mitte hält die
# Bahn lesbar.
KLAMM_STIL = (
    "Delicate hand-painted watercolour wash with fine ink pen lines and very subtle vintage paper texture, cool "
    "overcast mountain palette of blue-grey slate, cold granite grey, misty white and muted dark moss green, strictly "
    "no warm colours, no brown, no ochre, no sand, illustrated storybook style."
)

EBENEN |= {
    "klamm-tiefe": Ebene(
        id="klamm-tiefe",
        schluessel="minispiele/klamm-tiefe",
        art="hintergrund",
        roh_groesse=(1280, 720),
        ziel_groesse=(1280, 720),
        seeds=(331, 341),
        transparent_oben=False,
        was_freistellen="",
        beschreibung="Tiefe der Klamm am Wolkenkamm: ferne kühle Felswände, heller Windnebel in der Mitte (nahtlos kachelbar)",
        prompt=(
            "Completely empty, deserted full-frame backdrop: the far back wall of a narrow, deep mountain gorge on a "
            "cold windy day, misty blue-grey slate rock with vertical cracks and faint patches of dark moss, darker "
            "towards the top and bottom edges, and a wide soft horizontal band of pale misty white light with thin "
            "streaks of wind-blown mist running through the middle from the left edge to the right edge. Soft, hazy, "
            "low contrast, evenly spread across the width, no focal point, no foreground. No creatures, no animals, "
            "no deer, no birds, no people, no sky, no text."
        ),
        stil=KLAMM_STIL,
    ),
    "klamm-pfeiler-fern": Ebene(
        id="klamm-pfeiler-fern",
        schluessel="minispiele/klamm-pfeiler-fern",
        stil=KLAMM_STIL,
        art="sprite",
        roh_groesse=(1920, 384),
        ziel_groesse=(1920, 278),
        seeds=(342, 352),
        transparent_oben=True,
        was_freistellen="",
        beschreibung="Ferne Felspfeiler der Klamm am Wolkenkamm (unten, transparent, nahtlos kachelbar)",
        papier=Papier(
            anteil=0.3, heller_fels=((0, 230, 150, 384), (155, 212, 207, 384), (300, 140, 468, 384), (1442, 260, 1482, 384)),
            zart=((470, 230, 562, 335), (1050, 200, 1165, 310), (1330, 150, 1385, 350), (1482, 150, 1540, 365)),
            weg=(((1310, 130), (1316, 168), (1327, 180), (1333, 195), (1336, 215), (1337, 245), (1334, 262), (1331, 285), (1331, 298), (1354, 298),
                  (1364, 200), (1350, 130)),
                 ((1480, 150), (1540, 150), (1539, 185), (1534, 200), (1532, 215), (1534, 225), (1530, 240), (1522, 246), (1520, 262), (1519, 276),
                  (1517, 292), (1512, 302), (1510, 318), (1506, 335), (1502, 352), (1494, 345), (1491, 330), (1490, 312), (1484, 300)))),
        zeilen=(106, 384),
        prompt=(
            "Wide horizontal side-view strip of a continuous band of distant weathered slate rock pillars and craggy "
            "gorge ledges rising from the bottom edge, unbroken and filling the full width from the very left edge to "
            "the very right edge, cut off by both side edges, at uneven but similar height, misty cool blue-grey stone "
            "with small tufts of dark moss and a few tiny wind-bent dark pines, delicate ink hatching, resting solidly "
            "along the bottom edge, against a completely plain flat pure white empty background above. No sky colour, "
            "no buildings, no animals, no birds, no text."
        ),
    ),
    "klamm-decke": Ebene(
        id="klamm-decke",
        schluessel="minispiele/klamm-decke",
        stil=KLAMM_STIL,
        art="sprite",
        roh_groesse=(1920, 384),
        ziel_groesse=(1920, 366),
        seeds=(343, 353),
        transparent_oben=True,
        frei_von="unten",
        was_freistellen="",
        beschreibung="Überhängende Felskante der Klamm mit Moos und Wurzeln (oben, transparent, nahtlos kachelbar)",
        papier=Papier(fest=40, heller_fels=((0, 0, 100, 384), (890, 0, 1920, 384))),
        zeilen=(0, 366),
        prompt=(
            "Wide horizontal side-view strip of an overhanging dark blue-grey slate rock ledge hanging down from the "
            "top edge, stretching all the way from the left edge to the right edge, with dark moss, small ferns and "
            "thin dangling roots hanging down from its uneven lower rim, delicate ink hatching, the rock attached "
            "solidly along the top edge, against a completely plain flat pure white empty background below. No sky "
            "colour, no ground, no animals, no birds, no text."
        ),
    ),
    "klamm-grund-nah": Ebene(
        id="klamm-grund-nah",
        schluessel="minispiele/klamm-grund-nah",
        stil=KLAMM_STIL,
        art="sprite",
        roh_groesse=(1920, 256),
        ziel_groesse=(1920, 127),
        seeds=(344, 354),
        transparent_oben=True,
        was_freistellen="",
        beschreibung="Naher Felsgrund der Klamm am Wolkenkamm (unten, transparent, nahtlos kachelbar)",
        papier=Papier(
            heller_fels=((275, 150, 440, 256), (485, 145, 730, 256), (1330, 190, 1497, 256), (1490, 208, 1522, 256),
                         (1690, 212, 1800, 226)),
            zart=((730, 150, 810, 222), (1497, 150, 1700, 211), (1800, 150, 1900, 220))),
        zeilen=(129, 256),
        prompt=(
            "Wide horizontal foreground border strip along the bottom edge showing low dark slate rock ledges, "
            "rounded wet grey boulders, dark moss and small tufts of wind-bent cold green grass, stretching cleanly "
            "from left edge to right edge, against a completely plain flat pure white empty upper background. Keep the "
            "rocks low and hugging the bottom half so the upper half stays completely empty white. No animals, no "
            "trees, no text."
        ),
    ),
}

# Start- und Zielstück der Klamm (Q6, `StreckenStueck` in `rennen/ebenen.ts`): Einzelstücke wie der Kutter. Am Start
# der Wolkenkamm, hinter dem der Drache in die Klamm einfliegt; am Ziel der alte Horst auf einem Felspfeiler.
EBENEN |= {
    "klamm-einflug": Ebene(
        id="klamm-einflug",
        schluessel="minispiele/klamm-einflug",
        stil=KLAMM_STIL,
        art="sprite",
        roh_groesse=(896, 1152),
        ziel_groesse=(720, 0),
        seeds=(361, 371),
        wolke_seeds=(3, 1),
        transparent_oben=True,
        kachelbar=False,
        was_freistellen="the tall rock ridge together with the white clouds and mist pouring over it",
        beschreibung="Der Wolkenkamm am Eingang der Klamm: Felsgrat mit überquellenden Wolken (Startstück, freigestellt)",
        prompt=(
            "A single tall jagged mountain ridge crest of dark blue-grey slate rock seen exactly from the side, rising "
            "from the bottom edge almost to the top edge, its steep right flank forming the mouth of a narrow gorge, "
            "with a thick bank of soft white clouds pouring over its crest and spilling down its right flank in "
            "wind-blown wisps, small tufts of dark moss and a few tiny wind-bent dark pines on the ledges, ink pen "
            "contour lines and delicate hatching, the whole ridge fully visible and centred, on a completely plain "
            "flat pure white empty background. No sky colour, no other mountains, no animals, no birds, no people, "
            "no text."
        ),
    ),
    "klamm-horst": Ebene(
        id="klamm-horst",
        schluessel="minispiele/klamm-horst",
        stil=KLAMM_STIL,
        art="sprite",
        roh_groesse=(1024, 1024),
        ziel_groesse=(640, 0),
        seeds=(362, 372),
        transparent_oben=True,
        kachelbar=False,
        was_freistellen="the rock spire together with the big nest of branches on top of it",
        beschreibung="Der alte Horst am Ende der Klamm: Felsnadel mit großem Nest aus alten Ästen (Zielstück, freigestellt)",
        papier=Papier(heller_fels=((300, 560, 1024, 1024),)),
        ausschnitt=(241, 108, 748, 1024),
        prompt=(
            "A single natural, irregular, craggy spire of dark blue-grey slate rock seen exactly from the side, rising "
            "from the bottom edge to about two thirds of the height, with cracked weathered ledges, small tufts of dark "
            "moss and one tiny wind-bent dark pine on its flank, not carved, not a column, no straight edges; on its "
            "broken flat top sits a huge old abandoned eyrie: a wide, shallow nest of tangled weathered silver-grey "
            "branches, dry twigs and dark moss with a few long old branches sticking out sideways, ink pen contour "
            "lines and delicate hatching, the whole spire and nest fully visible and centred with space around it, on "
            "a completely plain flat pure white empty background. No eggs, no birds, no animals, no people, no other "
            "rocks, no sky colour, no text."
        ),
    ),
}

# Nebelschlucht (Renn-Probe `nebelschlucht`, Bodenrennen der Kette „Die stumme Glocke“, P8b): kalte Schlucht mit
# bereiften Sandsteinwänden im gedämpften Licht; der Drache eilt mit der Glocke über den bereiften Grund. Der Grund ist
# ein begehbarer Hang wie `boden-hang` (das Gelände des Kerns liegt darauf); Nebelschwaden ziehen per `drift` darüber.
NEBEL_STIL = (
    "Delicate hand-painted watercolour wash with fine ink pen lines and very subtle vintage paper texture, cold hushed "
    "misty palette of pale frost-dusted sandstone, muted greyish rose-beige, cool blue-grey shadows and silver-white "
    "hoarfrost, soft diffuse light, strictly no sunshine, no saturated orange, no green grass, illustrated storybook "
    "style."
)

EBENEN |= {
    "nebel-tiefe": Ebene(
        id="nebel-tiefe",
        schluessel="minispiele/nebel-tiefe",
        art="hintergrund",
        roh_groesse=(1280, 720),
        ziel_groesse=(1280, 720),
        seeds=(401, 411),
        transparent_oben=False,
        was_freistellen="",
        beschreibung="Tiefe der Nebelschlucht: ferne bereifte Sandsteinwände, die in dichten Nebelbänken verschwimmen (nahtlos kachelbar)",
        prompt=(
            "Completely empty, deserted full-frame backdrop: deep inside a cold narrow sandstone canyon on a still "
            "frosty morning, the faint far canyon walls of pale frost-dusted sandstone with vertical cracks fade into "
            "thick soft banks of cool grey-white fog that drift horizontally from the left edge to the right edge, a "
            "dim pale grey light high above. Soft, hazy, evenly spread across the width, no focal point. No path, no "
            "ground, no birds, no creatures, no animals, no people, no text."
        ),
        stil=NEBEL_STIL,
    ),
    "nebel-waende-fern": Ebene(
        id="nebel-waende-fern",
        schluessel="minispiele/nebel-waende-fern",
        stil=NEBEL_STIL,
        art="sprite",
        roh_groesse=(1920, 384),
        ziel_groesse=(1920, 311),
        seeds=(401, 411),
        transparent_oben=True,
        was_freistellen="",
        beschreibung="Ferne bereifte Sandsteinwände der Nebelschlucht (unten, transparent, nahtlos kachelbar)",
        prompt=(
            "Wide horizontal side-view strip of a continuous row of tall weathered pale sandstone canyon cliffs and "
            "rock towers rising from the bottom edge, unbroken and filling the full width from the very left edge to "
            "the very right edge, cut off by both side edges, at uneven but similar height, misty and faint, dusted "
            "with white hoarfrost on every ledge, delicate ink hatching, resting solidly along the bottom edge, "
            "against a completely plain flat pure white empty background above. No sky colour, no trees, no "
            "buildings, no animals, no text."
        ),
    ),
    "nebel-hang": Ebene(
        id="nebel-hang",
        schluessel="minispiele/nebel-hang",
        stil=NEBEL_STIL,
        art="sprite",
        roh_groesse=(1920, 768),
        ziel_groesse=(1920, 631),
        seeds=(421, 461),
        transparent_oben=True,
        was_freistellen="",
        beschreibung="Begehbarer bereifter Grund der Nebelschlucht mit Pfad (oben die Wandkante, nahtlos kachelbar)",
        prompt=(
            "Wide horizontal side-view of the broad, open, gently sloping floor of a cold sandstone canyon filling the "
            "lower 85 percent of the image from edge to edge, with a low uneven line of frosted sandstone rock along "
            "the top border against a plain flat pure white empty strip in the very top 15 percent. The floor itself "
            "is a calm, even, passable surface of pale packed sand and flat weathered sandstone with thin white "
            "hoarfrost, subtle horizontal rock strata lines, fine inked hatching and small scattered pebbles, with a "
            "faint trodden footpath of frosted sand running horizontally across from the left edge to the right "
            "edge. Calm, uncluttered surface without large boulders, without trees, without grass, without animals, "
            "without text."
        ),
        # Ohne Zusatz ließ das Heilen den Reifpfad an der Naht auf zwei Höhen abbrechen
        naht_zusatz=(
            "The band of white hoarfrost on the left and the band of white hoarfrost on the right are one and the "
            "same frosted footpath: join them in the middle into a single unbroken band that bends smoothly from one "
            "height to the other."
        ),
    ),
    "nebel-schwaden": Ebene(
        id="nebel-schwaden",
        schluessel="minispiele/nebel-schwaden",
        stil=(
            "Soft hand-painted watercolour mist study, smooth airy brush washes without any outlines, monochrome "
            "white on pure black."
        ),
        art="sprite",
        roh_groesse=(1920, 512),
        ziel_groesse=(1920, 370),
        seeds=(401, 411),
        transparent_oben=True,
        frei_von="nebel",
        was_freistellen="",
        beschreibung="Ziehende Nebelschwaden der Nebelschlucht (halbtransparent, nahtlos kachelbar)",
        prompt=(
            "Wide horizontal strip of soft, thin, drifting white mist banks and long torn wisps of fog floating "
            "horizontally through the middle of the image, evenly spread from the left edge to the right edge, "
            "with gaps of black between the wisps, on a completely plain flat pure black background. Nothing else: "
            "no ground, no rocks, no landscape, no creatures, no text."
        ),
    ),
    "nebel-rand-nah": Ebene(
        id="nebel-rand-nah",
        schluessel="minispiele/nebel-rand-nah",
        stil=NEBEL_STIL,
        art="sprite",
        roh_groesse=(1920, 256),
        ziel_groesse=(1920, 146),
        seeds=(421, 431),
        luecke=(240, 1),
        transparent_oben=True,
        was_freistellen="",
        zeilen=(110, 256),
        beschreibung="Naher bereifter Sandsteinrand der Nebelschlucht (unten, transparent, nahtlos kachelbar)",
        prompt=(
            "Wide horizontal foreground border strip along the bottom edge showing low weathered sandstone ledges, "
            "rounded frosted stones and a few tufts of dry, frozen pale grass covered in white hoarfrost, stretching "
            "cleanly from left edge to right edge, against a completely plain flat pure white empty upper background. "
            "Keep the rocks low and hugging the bottom half so the upper half stays completely empty white. No "
            "animals, no trees, no text."
        ),
    ),
}

# Start- und Zielstück der Nebelschlucht (Q6): am Start der alte bereifte Torbogen, durch den der Drache mit der Glocke
# in die Schlucht tritt; am Ziel das letzte Felstor, hinter dem die Wiesen im hellen Licht liegen. Die Wiesen sind grün
# (gegen den Stil-Vorsatz ausdrücklich erlaubt), deshalb Freistellen über den Papiergrund (`key="papier"`).
EBENEN |= {
    "nebel-torbogen": Ebene(
        id="nebel-torbogen",
        schluessel="minispiele/nebel-torbogen",
        stil=NEBEL_STIL,
        art="sprite",
        roh_groesse=(1024, 1024),
        ziel_groesse=(640, 0),
        seeds=(524, 491),
        transparent_oben=True,
        kachelbar=False,
        vorne_teil=((150, 340), (450, 340), (450, 1024), (150, 1024)),  # der nahe Pfeiler links samt Kämpfer
        was_freistellen="the stone archway with its two pillars and the ground under it",
        beschreibung="Der alte bereifte Torbogen am Eingang der Nebelschlucht, quer über dem Weg, schräg von der Seite "
                     "(Startstück, freigestellt; der vordere Pfeiler als eigenes Stück vor dem Drachen)",
        prompt=(
            "An old weathered round archway of pale frost-dusted sandstone blocks drawn in a steep perspective, seen "
            "obliquely from its side and from slightly above: its near pillar is large in the lower left of the "
            "picture with its foot near the bottom, its far pillar is much smaller and stands far behind in the upper "
            "right, and the arch is strongly foreshortened, receding diagonally from the near pillar to the far "
            "pillar like the first arch of a vanishing colonnade. Under it a narrow sandy path crosses through the "
            "arch from the left side of the picture to the right side. Cracks, a few fallen stones and white "
            "hoarfrost on every ledge. Ink pen contour lines and delicate hatching, the whole archway fully visible "
            "with space around it, on a completely plain flat "
            "pure white empty background. No door, no gate leaves, no walls beside it, no other buildings, no "
            "animals, no people, no sky colour, no text."
        ),
    ),
    "nebel-ausgang": Ebene(
        id="nebel-ausgang",
        schluessel="minispiele/nebel-ausgang",
        stil=NEBEL_STIL,
        art="hintergrund",
        roh_groesse=(1344, 768),
        ziel_groesse=(1120, 0),
        seeds=(515, 492),
        transparent_oben=False,
        kachelbar=False,
        was_freistellen="",
        weich=(0.45, 0.0, 0.0),
        beschreibung="Ausgang der Nebelschlucht: die bereiften Wände weichen auseinander, der Nebel geht in helles, "
                     "warmes Licht über, dahinter weich die Wiesen (Zielstück, links weich ausgeblendet)",
        prompt=(
            "The end of a misty canyon seen from the side, full frame: on the left the last pale frost-dusted "
            "sandstone walls of the canyon recede and part to both sides, and the cold grey mist between them "
            "gradually turns into a wide bright opening of soft warm golden morning light towards the right. In the "
            "light, far behind and softly veiled by haze, gentle pale green meadows with a few tiny flowers roll "
            "away. The canyon floor in the foreground is a pale frosted sandy path that slowly becomes soft fresh "
            "grass towards the right. Everything soft and luminous, no hard edges, ink pen contour lines and "
            "delicate hatching only in the near rocks. No trees, no buildings, no animals, no people, no text."
        ),
    ),
}

# Küste (Renn-Proben `brandung` des Netzdiebs und `hafenausfahrt` der Drachenpost, P8b): warmes Küstenlicht über
# türkisgrüner See, Sandsteinklippen, weiße Gischt. Gischt und Wellenkämme ziehen per `drift`; keine Möwen (Qwen malt
# sie ungefragt, deshalb in jedem Auftrag ausgeschlossen).
KUESTE_STIL = (
    "Delicate hand-painted watercolour wash with fine ink pen lines and very subtle vintage paper texture, fresh "
    "seaside daylight palette of warm pale sandstone, weathered grey-brown rock, soft turquoise and teal sea green and "
    "bright white foam, illustrated storybook style."
)
# Hintergründe ohne Fels im Stil-Vorsatz: Mit „rock“ darin malte Qwen Felsblöcke in den Vordergrund der See
MEER_STIL = (
    "Delicate hand-painted watercolour wash with fine ink pen lines and very subtle vintage paper texture, fresh "
    "seaside daylight palette of soft turquoise and teal sea green and bright white foam, illustrated storybook style."
)
OHNE_TIERE = "No seagulls, no birds, no fish, no creatures, no animals, no people, no boats, no text."

EBENEN |= {
    "brandung-himmel": Ebene(
        id="brandung-himmel",
        schluessel="minispiele/brandung-himmel",
        art="hintergrund",
        roh_groesse=(1280, 720),
        ziel_groesse=(1280, 720),
        seeds=(1561, 1571),
        transparent_oben=False,
        was_freistellen="",
        beschreibung="Himmel und offene See der Brandung: helle Wolken, weiter türkiser Meereshorizont (nahtlos kachelbar)",
        prompt=(
            "Completely empty full-frame seascape on a fresh breezy day: a soft pale blue sky with light drifting "
            "white clouds in the upper half, and below a flat horizon line at about sixty percent of the height the "
            "wide open turquoise sea with gentle rolling swell lines and small white wave crests stretching evenly "
            "from the left edge to the right edge. Evenly spread across the width, no focal point, no sun disc, no "
            "land, no cliffs, no rocks, no stones, no beach: only open water down to the very bottom edge. " + OHNE_TIERE
        ),
        stil=MEER_STIL,
    ),
    "brandung-klippen-fern": Ebene(
        id="brandung-klippen-fern",
        schluessel="minispiele/brandung-klippen-fern",
        stil=KUESTE_STIL,
        art="sprite",
        roh_groesse=(1920, 384),
        ziel_groesse=(1920, 0),  # Höhe aus dem beschnittenen Inhalt (Wasser am Fuß freigestellt)
        seeds=(502, 512),
        transparent_oben=True,
        # Nah: a, c, e; fern: b und d laufen hinter der nächsten Insel weiter
        inseln=(Insel("a", (0, 140, 400, 330), 1), Insel("b", (380, 150, 840, 330), 2, hinter="c"),
                Insel("c", (740, 140, 1400, 345), 1), Insel("d", (1380, 200, 1600, 310), 1, hinter="e"),
                Insel("e", (1540, 150, 1920, 345), 1)),
        zeilen=(158, 330),
        was_freistellen="",
        beschreibung="Ferne Sandsteinklippen und Landzungen der Brandung (unten, transparent, nahtlos kachelbar)",
        prompt=(
            "Wide horizontal side-view strip of a continuous row of distant pale sandstone sea cliffs, headlands and "
            "low rocky islets rising from the bottom edge, unbroken and filling the full width from the very left edge "
            "to the very right edge, cut off by both side edges, at uneven but similar low height, misty and faint, "
            "with small patches of dry green scrub on top and thin white surf at their feet, delicate ink hatching, "
            "resting solidly along the bottom edge, against a completely plain flat pure white empty background "
            "above. No sky colour, no clouds, no buildings. " + OHNE_TIERE
        ),
    ),
    "brandung-gischt": Ebene(
        id="brandung-gischt",
        schluessel="minispiele/brandung-gischt",
        stil=(
            "Soft hand-painted watercolour sea foam study, smooth airy brush washes and fine splashes without any "
            "outlines, monochrome white on pure black."
        ),
        art="sprite",
        roh_groesse=(1920, 512),
        ziel_groesse=(1920, 331),
        seeds=(503, 513),
        transparent_oben=True,
        frei_von="nebel",
        was_freistellen="",
        beschreibung="Ziehende Gischt und Schaumkronen der Brandung (halbtransparent, nahtlos kachelbar)",
        prompt=(
            "Wide horizontal strip of white sea spray and foam: a long band of churning white surf foam and breaking "
            "wave crests along the bottom half, with fine plumes of flying spray and droplets rising from it, evenly "
            "spread from the left edge to the right edge, with gaps of black between the plumes, on a completely "
            "plain flat pure black background, the upper third almost empty black. Nothing else: no rocks, no land, "
            "no sky, no creatures, no text."
        ),
    ),
    "brandung-felsen-nah": Ebene(
        id="brandung-felsen-nah",
        schluessel="minispiele/brandung-felsen-nah",
        stil=KUESTE_STIL,
        art="sprite",
        roh_groesse=(1920, 256),
        ziel_groesse=(1920, 135),
        seeds=(2504, 2514),
        transparent_oben=True,
        was_freistellen="",
        beschreibung="Nahe nasse Küstenfelsen mit Schaum der Brandung (unten, transparent, nahtlos kachelbar)",
        prompt=(
            "Wide horizontal foreground border strip along the bottom edge showing low dark wet weathered coastal "
            "rocks and boulders with strands of seaweed, washed by turquoise water and frothy foam, stretching cleanly "
            "from left edge to right edge, against a completely plain flat pure white empty upper background. Keep the "
            "rocks low and hugging the bottom half so the upper half stays completely empty white. " + OHNE_TIERE
        ),
    ),
    # Hafenausfahrt von Salzhafen (Drachenpost): der Drache fliegt dem auslaufenden Kutter nach; die Stadt mit dem
    # Leuchtfeuer bleibt in der Ferne, vorn die Hafenmole. Am Ende steht der Kutter im Bild (Ziel-Element des Satzes).
    "hafen-himmel": Ebene(
        id="hafen-himmel",
        schluessel="minispiele/hafen-himmel",
        art="hintergrund",
        roh_groesse=(1280, 720),
        ziel_groesse=(1280, 720),
        seeds=(2581, 2591),
        transparent_oben=False,
        was_freistellen="",
        beschreibung="Himmel und ruhige See vor Salzhafen: helle Wolken, glitzernde Hafenausfahrt (nahtlos kachelbar)",
        prompt=(
            "Completely empty full-frame seascape on a calm bright morning: a soft pale blue sky with a few small "
            "light white clouds in the upper half, and below a flat horizon line at about fifty-five percent of the "
            "height the calm turquoise sea with gentle ripples and soft glittering light reflections stretching "
            "evenly from the left edge to the right edge. Evenly spread across the width, no focal point, no sun "
            "disc, no land, no buildings, no rocks, no stones, no beach: only open water down to the very bottom edge. "
            + OHNE_TIERE
        ),
        stil=MEER_STIL,
    ),
    "hafen-stadt-fern": Ebene(
        id="hafen-stadt-fern",
        schluessel="minispiele/hafen-stadt-fern",
        stil=KUESTE_STIL,
        art="sprite",
        roh_groesse=(1920, 384),
        ziel_groesse=(1920, 0),  # Höhe aus dem beschnittenen Inhalt (Wasser am Fuß freigestellt)
        seeds=(1522, 1532),
        transparent_oben=True,
        wasser_unten_ab=270,
        was_freistellen="",
        beschreibung="Salzhafen in der Ferne: Fachwerkgiebel, Hafenmauer und ein Leuchtturm (unten, transparent, nahtlos kachelbar)",
        prompt=(
            "Wide horizontal side-view strip of a small distant old harbour town seen across the water: a continuous "
            "row of narrow gabled half-timbered houses with red and grey tiled roofs and chimneys along a low stone "
            "harbour wall at the waterline, and one slender white and red striped stone lighthouse with a lantern "
            "standing on a rocky point among them, filling the full width from the very left edge to the very right "
            "edge, cut off by both side edges, misty and faint, delicate ink hatching, resting solidly along the "
            "bottom edge, against a completely plain flat pure white empty background above. No sky colour, no "
            "clouds, no trees. " + OHNE_TIERE
        ),
    ),
    "hafen-mole-nah": Ebene(
        id="hafen-mole-nah",
        schluessel="minispiele/hafen-mole-nah",
        stil=KUESTE_STIL,
        art="sprite",
        roh_groesse=(1920, 256),
        ziel_groesse=(1920, 144),
        seeds=(523, 533),
        transparent_oben=True,
        was_freistellen="",
        beschreibung="Nahe Hafenmole von Salzhafen: Steinkante mit Pollern, Holzpfählen und Tauen (unten, transparent, nahtlos kachelbar)",
        prompt=(
            "Wide horizontal foreground border strip along the bottom edge showing the low top of an old stone harbour "
            "mole made of large weathered grey-brown blocks, with a few short wooden mooring posts, iron bollards and "
            "coiled ropes, small turquoise waves splashing white foam against it, stretching cleanly from left edge to "
            "right edge, against a completely plain flat pure white empty upper background. Keep everything low and "
            "hugging the bottom half so the upper half stays completely empty white. " + OHNE_TIERE
        ),
    ),
    "hafen-kutter": Ebene(
        id="hafen-kutter",
        schluessel="minispiele/hafen-kutter",
        stil=KUESTE_STIL,
        art="sprite",
        roh_groesse=(1024, 1024),
        ziel_groesse=(560, 0),  # Höhe aus dem beschnittenen Seitenverhältnis
        seeds=(2541, 2551),
        transparent_oben=True,
        kachelbar=False,
        was_freistellen="the wooden sailing boat with its sails, mast, rigging and the water right under its hull",
        beschreibung="Der Kutter der Kapitänin Wiebke Strand unter Segeln (Seitenansicht, freigestellt, Ziel der Hafenausfahrt)",
        prompt=(
            "A single small old wooden fishing cutter sailing to the right, seen exactly from the side: a sturdy dark "
            "brown wooden hull with a pale stripe, one wooden mast with two weathered tan and ochre gaff sails and a "
            "small jib, a little pennant at the masthead, ropes and rigging, a short wake of white foam on a little "
            "patch of turquoise water at the waterline, the whole boat centred and fully visible with space around it, "
            "on a completely plain flat pure white empty background. No other boats, no land, no sky colour, no "
            "seagulls, no birds, no people, no text."
        ),
    ),
}

# Start- und Zielstück der Brandung (Q6): am Start der Strand mit der nassen Schleifspur, die in die Brandung führt;
# am Ziel die Klippe mit dem Eingang der Gezeitengrotte, vor der die grünen Glaskugeln im Wasser tanzen.
EBENEN |= {
    "brandung-strand": Ebene(
        id="brandung-strand",
        schluessel="minispiele/brandung-strand",
        stil=KUESTE_STIL,
        art="sprite",
        roh_groesse=(1344, 768),
        ziel_groesse=(1000, 0),
        seeds=(1606, 1591),
        transparent_oben=True,
        kachelbar=False,
        was_freistellen="",
        weich=(0.0, 0.4, 0.12),
        beschreibung="Strand im Morgengrauen mit nasser Schleifspur, die in die Brandung führt; läuft nach rechts "
                     "weich unter Schaum und Wasser aus (Startstück, freigestellt)",
        prompt=(
            "A wide sandy beach seen from the side at dawn, the smooth pale sand filling the lower left of the image "
            "and reaching right to the left edge and the bottom edge, sloping gently and very flatly down towards the "
            "right, where the wet glistening sand runs flat beneath thin sheets of white foam and the shallow "
            "foaming surf of the breaking waves, with no edge or step: across the sand runs one long dark wet drag "
            "trail, as if a heavy net had been dragged, from the left down to the right straight into the white "
            "foam, a few small pebbles and strands of seaweed beside it, soft cool dawn light. Ink pen contour lines "
            "and delicate hatching, above the beach and the surf a completely plain flat pure white empty "
            "background. No sky colour, no cliffs, no rocks, no footprints of people, no net, " + OHNE_TIERE
        ),
    ),
    "brandung-grotte": Ebene(
        id="brandung-grotte",
        schluessel="minispiele/brandung-grotte",
        stil=KUESTE_STIL,
        art="sprite",
        roh_groesse=(1024, 1024),
        ziel_groesse=(640, 0),
        seeds=(1584, 1592),
        transparent_oben=True,
        kachelbar=False,
        key="papier",  # grüne Glaskugeln und Wasser verliert der Grün-Key
        was_freistellen="the sea cliff with the cave entrance, the sea water at its foot and the green glass floats",
        beschreibung="Klippe mit dem Eingang der Gezeitengrotte, davor grüne Glaskugeln im Wasser (Zielstück, freigestellt)",
        prompt=(
            "A single tall sea cliff of weathered grey-brown and pale sandstone rock seen exactly from the side, "
            "rising from a small patch of turquoise sea with white foam at the bottom edge, with a large dark arched "
            "cave entrance of a tidal grotto at the waterline in its lower half, the sea flowing into it; in the "
            "water in front of the cave float four round old fishing floats of translucent green glass, wrapped in "
            "thin rope netting, bobbing on the small waves. Ink pen contour lines and delicate hatching, the whole "
            "cliff fully visible and centred with space around it, on a completely plain flat pure white empty "
            "background. No sky colour, no other rocks, no boats, no seagulls, no birds, no fish, no creatures, no "
            "animals, no people, no text."
        ),
    ),
}

# Eisbrocken der Firn-Probe (P6): keine Parallax-Ebenen, sondern Einzelstücke wie der Kutter, die das Zielschießen
# auf den Firn der Kulisse `kulisse-probe-firn` legt (`EIS_BROCKEN` in `zielschiessen/eis.ts`). Der Schatten auf dem
# Firn kommt aus dem Canvas, damit er auf jedem Grund sitzt; gemalt ist nur das Eis mit Licht- und Schattenseite.
FIRN_STIL = (
    "Delicate hand-painted watercolour wash with fine ink pen outlines and very subtle vintage paper texture, bright "
    "high-mountain daylight palette of pale ice blue, clear turquoise-blue and blue-white with soft blue-grey shading, "
    "light from the upper left, illustrated storybook style."
)
_FIRN_EIS = (
    "seen from the front at eye level, drawn with clear dark fine ink pen contour lines around its outline and its "
    "facet edges like a storybook illustration, clear glassy translucent ice with a deep glowing blue core in its "
    "middle, irregular rough broken faces, crisp facets with bright white highlights on the upper left and cool blue shade on the right, a few fine inner "
    "cracks, the whole block centred and fully visible with plenty of space around it, standing on nothing, on a "
    "completely plain flat pure white empty background. No snow, no ground, no shadow, no rocks, no mountains, no sky "
    "colour, no other objects, no animals, no people, no text."
)
_FIRN_FREI = "the single block of ice with all its facets, edges and highlights"
EBENEN |= {
    f"firn-eis-{n}": Ebene(
        id=f"firn-eis-{n}",
        schluessel=f"minispiele/firn-eis-{n}",
        stil=FIRN_STIL,
        art="sprite",
        roh_groesse=(1024, 1024),
        ziel_groesse=(320, 0),  # Höhe aus dem beschnittenen Seitenverhältnis; gezeigt etwa 100 px breit
        seeds=seeds,
        transparent_oben=True,
        kachelbar=False,
        was_freistellen=_FIRN_FREI,
        beschreibung=f"Eisbrocken der Firn-Probe, {form_de} (freigestellt, ohne Schatten)",
        prompt=f"A single {form_en}, {_FIRN_EIS}",
    )
    for n, seeds, form_de, form_en in (
        (1, (3150, 3160), "hoher Zacken",
         "rough irregular chunk of glacier ice, only a little taller than wide, chunky and solid, with a jagged "
         "pointed top slightly left of centre"),
        (2, (3257, 3267), "breiter Block",
         "broad irregular boulder of glacier ice, a bit wider than tall, rough and uneven, no straight edges, "
         "with a broken sloping top"),
        (3, (3350, 3360), "schiefer Splitter",
         "chunky leaning wedge of glacier ice, about as wide as it is tall, tilted to the right, with a sharp "
         "broken top edge"),
    )
}

NAHT_PROMPT = (
    "Seamlessly heal and blend the vertical seam running down the exact center of this horizontal panoramic strip "
    "so the landscape flows naturally and continuously across the middle without any vertical line, cut, or abrupt "
    "change. Keep the left third and right third of the image completely unchanged. " + VERWEIS
)


def _qwen_mit_wiederholung(prompt: str, ziel: Path, *, breite: int, hoehe: int, seed: int,
                           refs: list[Path] | None = None) -> float:
    for versuch in range(4):
        try:
            return qwen.erzeugen(prompt, ziel, breite=breite, hoehe=hoehe, seed=seed, turbo=True, referenzen=refs)
        except Exception as fehler:  # noqa: BLE001
            print(f"  {ziel.name}: Versuch {versuch + 1}: {fehler}", flush=True)
            time.sleep(15)
    raise SystemExit("Bildserver antwortet nicht – abgebrochen")


LUECKE_PROMPT = (
    "The vertical band in the middle of <image 1> has been erased to flat magenta. Paint the missing part so that the band "
    "disappears completely: {was} on the left side continues through the middle and joins the right side naturally, with the "
    "same drawing style, colours, ink lines and light, at matching heights on both sides, without any vertical edge or cut. "
    "Keep everything left and right of the band exactly as it is. No magenta. " + VERWEIS
)


def _luecke_malen(eb: Ebene, kachel: Image.Image, seeds: tuple[int, ...]) -> dict[int, Image.Image]:
    """Je Seed die Kachel mit neu gemalter Außennaht. Der Lauf sieht nur ein Stück um die Naht, doppelt so groß; übernommen
    wird die Lücke mit weichem Rand, im Ton an die alten Nachbarn angeglichen."""
    breite, _ = eb.luecke
    ganz = np.roll(np.asarray(kachel.convert("RGB"), np.float32), kachel.width // 2, 1)
    h, halb = kachel.height, min(384, kachel.width // 2) if kachel.height <= 384 else 480
    m = kachel.width // 2
    stueck = ganz[:, m - halb:m + halb]
    mal = 2 if h <= 384 else 1
    leer = stueck.copy()
    leer[:, halb - breite // 2:halb + breite // 2] = (255, 0, 255)
    o = ORDNER / eb.id
    ref = o / "luecke-ref.png"
    Image.fromarray(leer.astype(np.uint8)).resize((2 * halb * mal, h * mal), Image.LANCZOS).save(ref)
    was = "the sky with its clouds and the sea of clouds" if eb.art == "hintergrund" else "the rock along the bottom and the empty background above it"
    x = np.abs(np.arange(2 * halb) - halb + 0.5)
    w = np.clip((breite / 2 + 12 - x) / 24, 0, 1)[None, :, None]        # 1 in der Lücke, weicher Rand
    aussen = (w[0, :, 0] == 0) & (x < breite / 2 + 110)
    fertig = {}
    for seed in seeds:
        ziel = o / f"luecke-s{seed}.png"
        if not ziel.exists():
            _qwen_mit_wiederholung(f"{LUECKE_PROMPT.format(was=was)} {eb.stil}", ziel, breite=2 * halb * mal, hoehe=h * mal, seed=seed, refs=[ref])
        neu = np.asarray(Image.open(ziel).convert("RGB").resize((2 * halb, h), Image.LANCZOS), np.float32)
        neu = neu + (stueck[:, aussen] - neu[:, aussen]).mean((0, 1))
        erg = ganz.copy()
        erg[:, m - halb:m + halb] = stueck * (1 - w) + neu * w
        fertig[seed] = Image.fromarray(np.roll(erg, -m, 1).clip(0, 255).round().astype(np.uint8))
    return fertig


def _naht_blenden(gerollt: Image.Image, geheilt: Image.Image) -> Image.Image:
    """Nimmt die geheilte Mitte und blendet weich in die unveränderten Ränder von `gerollt` zurück."""
    a = np.asarray(gerollt.convert("RGB"), np.float32)
    b = np.asarray(geheilt.convert("RGB").resize(gerollt.size, Image.LANCZOS), np.float32)
    breite = a.shape[1]
    x = np.linspace(0.0, 1.0, breite, dtype=np.float32)
    # 1 in der Mitte (0.35..0.65), weicher Übergang zu 0 an den Rändern (0..0.15 und 0.85..1.0)
    d = np.abs(x - 0.5)
    w = np.clip((0.35 - d) / 0.20, 0.0, 1.0)
    w = w * w * (3.0 - 2.0 * w)
    gemischt = a * (1.0 - w[None, :, None]) + b * w[None, :, None]
    # Zurückrollen um 50 %, damit die geheilte Stelle an der Außennaht liegt
    zurueck = np.roll(gemischt, breite // 2, axis=1)
    return Image.fromarray(zurueck.clip(0, 255).astype(np.uint8))


def _himmel_kachel(bild: Image.Image) -> Image.Image:
    """Macht einen weichen Himmel exakt periodisch durch weiche Überblendung mit seiner 50%-Verschiebung."""
    a = np.asarray(bild.convert("RGB"), np.float32)
    b = np.roll(a, a.shape[1] // 2, axis=1)
    x = np.linspace(0.0, 2.0 * np.pi, a.shape[1], endpoint=False, dtype=np.float32)
    w = 0.5 * (1.0 - np.cos(x))  # 0 an den Rändern (nimmt b), 1 in der Mitte (nimmt a) -> 100 % nahtlos
    gemischt = b * (1.0 - w[None, :, None]) + a * w[None, :, None]
    return Image.fromarray(gemischt.clip(0, 255).astype(np.uint8))


def _weiss_oben_alpha(bild: Image.Image) -> np.ndarray:
    """Stellt rein weißen/cremeweißen Himmel oberhalb einer gezackten Kante per Flood-Fill von y=0 frei."""
    from scipy import ndimage  # noqa: PLC0415
    rgb = np.asarray(bild.convert("RGB"), np.float32)
    mittel = rgb.mean(axis=2)
    saettigung = rgb.max(axis=2) - rgb.min(axis=2)
    # Weiß, dazu warmes Papiercreme (das Heilen der Naht malt den Grund oft cremig); kühles Eis (B > R) bleibt stehen
    creme = (mittel > 215.0) & (saettigung < 34.0) & (rgb[..., 0] >= rgb[..., 2])
    hell = ((mittel > 235.0) & (saettigung < 28.0)) | creme
    # Nur zusammenhängender heller Bereich ab der obersten Bildzeile
    saat = np.zeros_like(hell)
    saat[0, :] = hell[0, :]
    himmel = ndimage.binary_propagation(saat, mask=hell)
    # Weicher 1,5-px-Übergang an der Kante ohne weißen Saum
    abstand = ndimage.distance_transform_edt(~himmel)
    a = np.clip(abstand / 1.5, 0.0, 1.0)
    return a


WASSER_REST_PX = 600  # kleinere deckende Reste unterhalb der Wasserkante (Schaumflecken) fallen mit weg


def _wasser_unten_alpha(rgba: np.ndarray, ab: int) -> np.ndarray:
    """Stellt Wasser und Schaum am Fuß einer fernen Ebene per Flood-Fill von der untersten Zeile frei.

    Wasser ist kühl (Blau mindestens so stark wie Rot) oder weißer Schaum; warmer Fels, Mauerwerk und Häuser bleiben
    stehen. Oberhalb von `ab` bleibt alles unberührt, damit Himmelsreste zwischen Giebeln nicht ausfransen.
    """
    from scipy import ndimage  # noqa: PLC0415
    rgb = rgba[..., :3].astype(np.float32)
    mittel = rgb.mean(axis=2)
    saettigung = rgb.max(axis=2) - rgb.min(axis=2)
    wasser = (rgb[..., 2] >= rgb[..., 0] - 4.0) | ((mittel > 215.0) & (saettigung < 34.0))
    wasser[:ab] = False
    saat = np.zeros_like(wasser)
    saat[-1] = wasser[-1]
    frei = ndimage.binary_propagation(saat, mask=wasser)
    # Kleine stehengebliebene Inseln unterhalb der Kante (Schaumflecken) mit freistellen
    rest = (rgba[..., 3] > 12) & ~frei
    rest[:ab] = False
    marken, n = ndimage.label(rest)
    if n:
        groessen = ndimage.sum(rest, marken, index=np.arange(1, n + 1))
        klein = np.isin(marken, np.where(groessen < WASSER_REST_PX)[0] + 1)
        beruehrt_kante = np.isin(marken, np.unique(marken[ab]))
        frei |= klein & ~beruehrt_kante
    weich = np.clip(ndimage.distance_transform_edt(~frei) / 3.0, 0.0, 1.0)
    return np.minimum(rgba[..., 3].astype(np.float32), weich * 255.0)


NEBEL_FARBE = (234, 237, 242)  # kühles Weiß der Nebelschwaden
NEBEL_DECKKRAFT = 0.7           # dichtester Nebel bleibt durchscheinend


def _nebel_rgba(bild: Image.Image) -> np.ndarray:
    """Weißer Dunst auf schwarzem Grund: Helligkeit wird Deckkraft, die Farbe ein einheitliches kühles Weiß."""
    hell = np.asarray(bild.convert("L"), np.float32) / 255.0
    a = np.clip((hell - 0.06) / 0.75, 0.0, 1.0) * NEBEL_DECKKRAFT
    rgb = np.broadcast_to(np.array(NEBEL_FARBE, np.float32), (*hell.shape, 3))
    return np.dstack([rgb, a * 255.0]).clip(0, 255).astype(np.uint8)


def _erzeuge_ebene(eb: Ebene) -> None:
    o = ORDNER / eb.id
    o.mkdir(parents=True, exist_ok=True)
    roh = o / f"roh-s{eb.seeds[0]}.png"
    gerollt_pfad = o / f"gerollt-s{eb.seeds[0]}.png"
    geheilt_pfad = o / f"geheilt-s{eb.seeds[1]}.png"
    kachel_pfad = o / "kachel.png"
    key_pfad = o / "kachel-key.png"
    frei_pfad = o / "kachel-frei.png"

    b, h = eb.roh_groesse
    if not roh.exists():
        print(f"Erzeuge {eb.id} Rohbild ({b}×{h}, s{eb.seeds[0]}) …", flush=True)
        vorsatz = eb.stil or (SATZ["aussen"] if eb.stil_aussen else HIMMEL_STIL)
        voll_prompt = f"{vorsatz} {eb.prompt}"
        t = _qwen_mit_wiederholung(voll_prompt, roh, breite=b, hoehe=h, seed=eb.seeds[0])
        print(f"  Rohbild fertig ({t:.1f} s)", flush=True)

    img_roh = Image.open(roh).convert("RGB")
    if not eb.kachelbar:
        if not kachel_pfad.exists():
            img_roh.save(kachel_pfad)
    elif not eb.stil_aussen:
        if not kachel_pfad.exists():
            _himmel_kachel(img_roh).save(kachel_pfad)
    else:
        if not gerollt_pfad.exists():
            arr = np.roll(np.asarray(img_roh), img_roh.width // 2, axis=1)
            Image.fromarray(arr).save(gerollt_pfad)

        if not geheilt_pfad.exists():
            print(f"Heile Mittelnaht {eb.id} (s{eb.seeds[1]}) …", flush=True)
            # Eigener Stil-Vorsatz auch beim Heilen, sonst malt das Modell die Naht im warmen Grundstil (ocker) zu
            naht = " ".join(t for t in (NAHT_PROMPT, eb.naht_zusatz, eb.stil) if t)
            t = _qwen_mit_wiederholung(naht, geheilt_pfad, breite=b, hoehe=h, seed=eb.seeds[1], refs=[gerollt_pfad])
            print(f"  Naht geheilt ({t:.1f} s)", flush=True)

        if not kachel_pfad.exists():
            kachel = _naht_blenden(Image.open(gerollt_pfad), Image.open(geheilt_pfad))
            kachel.save(kachel_pfad)

    if eb.luecke:
        fertig = o / "kachel-luecke.png"
        if not fertig.exists():
            print(f"Male die Naht von {eb.id} neu (s{eb.luecke[1]}) …", flush=True)
            _luecke_malen(eb, Image.open(kachel_pfad), (eb.luecke[1],))[eb.luecke[1]].save(fertig)
        kachel_pfad, key_pfad, frei_pfad = fertig, o / "luecke-key.png", o / "luecke-frei.png"

    if eb.nachgearbeitet:
        print(f"Arbeite {eb.id} nach …", flush=True)
        (nacharbeit.inseln(o, eb.inseln) if eb.inseln else
         nacharbeit.papier_loesen(Image.open(kachel_pfad), eb.papier, eb.frei_von) if eb.papier else
         nacharbeit.wolke_vor_fels(o, roh.name, eb.wolke_seeds)
         ).save(o / "kachel-nacharbeit.png")
        return

    if eb.transparent_oben and not frei_pfad.exists():
        print(f"Stelle {eb.id} frei …", flush=True)
        bild = Image.open(kachel_pfad).convert("RGB")
        if eb.frei_von == "nebel":
            Image.fromarray(_nebel_rgba(bild)).save(frei_pfad)
            return
        if eb.was_freistellen:
            if eb.key == "papier":
                a = fs.alpha_papier(bild)
            else:
                fs.key_erzeugen(kachel_pfad, key_pfad, eb.was_freistellen, farbe="gruen", seed=eb.seeds[1])
                # Einzelstück (Kutter): Lücken zwischen Segeln und Takelage bleiben offen, nur kleine Löcher füllen
                a = fs.alpha(bild.size, key_pfad, farbe="gruen", loecher="alle" if eb.kachelbar else "klein")
        else:
            a = _weiss_oben_alpha(bild.transpose(Image.FLIP_TOP_BOTTOM))[::-1] if eb.frei_von == "unten" else _weiss_oben_alpha(bild)
        if eb.luecke:       # nur um die Lücke gilt der neue Umriss, sonst der bisherige
            alt = np.asarray(Image.open(o / "kachel-frei.png"), np.float32)[..., 3] / 255
            x = np.minimum(np.arange(bild.width), np.arange(bild.width)[::-1])
            w = np.clip((eb.luecke[0] / 2 + 12 - x) / 12, 0, 1)
            a = alt * (1 - w) + a * w
        rgba = np.dstack([np.asarray(bild, np.float32), a * 255.0]).clip(0, 255).astype(np.uint8)
        Image.fromarray(rgba).save(frei_pfad)
        print(f"  Freistellung fertig: {frei_pfad.name}", flush=True)


def _liefere_ebene(eb: Ebene, manifest: dict) -> None:
    o = ORDNER / eb.id
    quelle = o / ("kachel-nacharbeit.png" if eb.nachgearbeitet else f"{'luecke' if eb.luecke else 'kachel'}-frei.png" if eb.transparent_oben
                   else "kachel-luecke.png" if eb.luecke else "kachel.png")
    if not quelle.exists():
        raise SystemExit(f"Fehlt: {quelle} – zuerst `erzeugen` ausführen")

    img = Image.open(quelle)
    beschnitt = (0, 0, img.width, img.height)
    if eb.transparent_oben:
        img = img.convert("RGBA")
        if eb.wasser_unten_ab:
            arr = np.asarray(img).copy()
            arr[..., 3] = _wasser_unten_alpha(arr, eb.wasser_unten_ab).clip(0, 255).astype(np.uint8)
            img = Image.fromarray(arr)
        # Oben leere transparente Zeilen etwas beschneiden, aber Breite exakt beibehalten!
        arr = np.asarray(img)
        maske = arr[..., 3] > 12
        zeilen = np.where(maske.any(axis=1))[0]
        spalten = np.where(maske.any(axis=0))[0]
        if eb.zeilen:
            img = img.crop((0, eb.zeilen[0], img.width, eb.zeilen[1]))
        elif eb.ausschnitt:
            img = img.crop(eb.ausschnitt)
            beschnitt = eb.ausschnitt
        elif not eb.kachelbar and len(zeilen):
            # Einzelstück: ringsum auf den Inhalt beschneiden; die Liefergröße folgt dem Seitenverhältnis
            box = (max(0, int(spalten[0]) - 4), max(0, int(zeilen[0]) - 4),
                   min(img.width, int(spalten[-1]) + 5), min(img.height, int(zeilen[-1]) + 5))
            img = img.crop(box)
            beschnitt = box
        elif len(zeilen) and eb.frei_von == "unten":
            y1 = min(img.height, int(zeilen[-1]) + 7)
            img = img.crop((0, 0, img.width, y1))
        elif len(zeilen):
            y0 = max(0, int(zeilen[0]) - 6)
            # Freigestelltes Wasser am Fuß: auch unten auf den Inhalt beschneiden
            y1 = min(img.height, int(zeilen[-1]) + 3) if eb.wasser_unten_ab else img.height
            img = img.crop((0, y0, img.width, y1))
    else:
        img = img.convert("RGBA" if any(eb.weich) else "RGB")

    zb, zh = eb.ziel_groesse
    if zh == 0:
        zh = round(zb * img.height / img.width)
    img = img.resize((zb, zh), Image.LANCZOS)
    if any(eb.weich):
        img = _weich_auslaufen(img, eb.weich)
    if not eb.vorne_teil:
        _speichere(eb, img, eb.schluessel, eb.beschreibung, manifest)
        return
    # Beide Teile aus demselben beschnittenen, skalierten Bild, damit sie im Spiel genau aufeinanderpassen
    vorne, hinten = _teilen(img, eb.vorne_teil, beschnitt, eb.roh_groesse)
    _speichere(eb, hinten, eb.schluessel, eb.beschreibung, manifest)
    _speichere(eb, vorne, f"{eb.schluessel}-vorne", f"{eb.beschreibung} – vorderer Teil, vor dem Drachen", manifest)


def _speichere(eb: Ebene, img: Image.Image, schluessel: str, beschreibung: str, manifest: dict) -> None:
    zb, zh = img.size
    ziel_webp = APP_BILDER / f"{schluessel}.webp"
    ziel_webp.parent.mkdir(parents=True, exist_ok=True)
    img.save(ziel_webp, "WEBP", quality=LIEFER_GUETE, alpha_quality=LIEFER_ALPHA, method=6)

    herkunft = {
        "art": "minispiel-parallax",
        "schluessel": schluessel,
        "stil": "papier-federaquarell",
        "modell": qwen.MODELL_TURBO,
        "werkzeug": WERKZEUG,
        "seeds": list(eb.seeds),
        "verfahren": (_verfahren_einzelstueck(eb)
                      if not eb.kachelbar else
                      "t2i -> 50% np.roll -> Qwen-Edit Mittelnaht-Heilung -> weiche Überblendung"
                      + (" -> Lücke um die Naht neu gemalt" if eb.luecke else "")
                      + (" -> Freistellen" if eb.transparent_oben else "")),
        **({"luecke": {"breite": eb.luecke[0], "seed": eb.luecke[1], "prompt": LUECKE_PROMPT}} if eb.luecke else {}),
        **({"nacharbeit": {"werkzeug": "werkzeuge/raeume/ebenen_nacharbeit.py",
                           **({"inseln": [asdict(i) for i in eb.inseln], "prompt": nacharbeit.INSEL_PROMPT} if eb.inseln else
                              {"papier": asdict(eb.papier)} if eb.papier else
                              {"seeds": list(eb.wolke_seeds or ()), "prompts": [nacharbeit.FELS_PROMPT, nacharbeit.WOLKEN_PROMPT]})}}
           if eb.nachgearbeitet else {}),
        "beschreibung": beschreibung,
        "prompt": f"{eb.stil or (SATZ['aussen'] if eb.stil_aussen else HIMMEL_STIL)} {eb.prompt}",
        "datum": date.today().isoformat(),
        "groesse": [zb, zh],
    }
    (APP_BILDER / f"{schluessel}.herkunft.json").write_text(
        json.dumps(herkunft, ensure_ascii=False, indent=2) + "\n", encoding="utf-8",
    )

    eintrag: dict = {
        "datei": f"{schluessel}.webp",
        "art": eb.art,
        "breite": zb,
        "hoehe": zh,
        "quelle": f"{WERKZEUG}: {eb.id} s{eb.seeds[0]}/s{eb.seeds[1]}" + (" (nahtlos kachelbar)" if eb.kachelbar else ""),
        "vorladen": "bedarf",
    }
    if eb.art == "sprite":
        eintrag["fuss"] = [0.5, 1.0]
        eintrag["stand"] = [0.0, 1.0]
        eintrag["schwerpunkt"] = [0.5, 0.6]
    manifest[schluessel] = eintrag
    kb = ziel_webp.stat().st_size / 1024
    print(f"Geliefert: {schluessel} ({zb}×{zh}, {kb:.1f} KB)", flush=True)


def _teilen(img: Image.Image, vieleck: tuple[tuple[int, int], ...], beschnitt: tuple[int, int, int, int],
            roh: tuple[int, int]) -> tuple[Image.Image, Image.Image]:
    """Teilt das gelieferte Bild (RGBA) entlang des Vielecks (Rohbild-px; `beschnitt` = Box des Zuschnitts im Rohbild)
    in (vorne, hinten): gleiche Größe, Alpha mit einer Maske und ihrem Gegenstück, so dass beide zusammen genau das
    ungeteilte Bild ergeben."""
    maske = Image.new("L", roh, 0)
    ImageDraw.Draw(maske).polygon(list(vieleck), fill=255)
    m = np.asarray(maske.crop(beschnitt).resize(img.size, Image.LANCZOS), np.float32) / 255
    arr = np.asarray(img.convert("RGBA")).astype(np.float32)
    vorne, hinten = arr.copy(), arr.copy()
    vorne[..., 3] *= m
    hinten[..., 3] *= 1 - m
    return (Image.fromarray(vorne.round().clip(0, 255).astype(np.uint8)),
            Image.fromarray(hinten.round().clip(0, 255).astype(np.uint8)))


def _weich_auslaufen(img: Image.Image, weich: tuple[float, float, float]) -> Image.Image:
    """Alpha läuft links, rechts und oben über den jeweiligen Anteil weich (geglättete Rampe) aus."""
    arr = np.asarray(img.convert("RGBA")).copy()
    h, b = arr.shape[:2]
    x = (np.arange(b) + 0.5) / b
    y = (np.arange(h) + 0.5) / h
    def rampe(t: np.ndarray, anteil: float) -> np.ndarray:
        if anteil <= 0:
            return np.ones_like(t)
        u = np.clip(t / anteil, 0, 1)
        return u * u * (3 - 2 * u)
    faktor = (rampe(x, weich[0]) * rampe(1 - x, weich[1]))[None, :] * rampe(y, weich[2])[:, None]
    arr[..., 3] = (arr[..., 3].astype(np.float32) * faktor).astype(np.uint8)
    return Image.fromarray(arr)


def _verfahren_einzelstueck(eb: Ebene) -> str:
    frei = ("Papiergrund" if eb.key == "papier" else "Grün-Key") if eb.was_freistellen else "Weiß von oben"
    schritte = ["t2i"] + ([frei, "Freistellen", "beschnitten"] if eb.transparent_oben else [])
    if eb.vorne_teil:
        schritte.append("vorderer Teil per Vieleck abgetrennt")
    if any(eb.weich):
        schritte.append("Ränder weich ausgeblendet")
    return " -> ".join(schritte)


def main() -> None:
    if len(sys.argv) < 2 or sys.argv[1] not in ("erzeugen", "liefern"):
        raise SystemExit("Aufruf: boden_parallax.py erzeugen|liefern [ebene …]")
    aktion = sys.argv[1]
    auswahl = sys.argv[2:] or list(EBENEN.keys())
    for name in auswahl:
        if name not in EBENEN:
            raise SystemExit(f"Unbekannte Ebene: {name} (bekannt: {', '.join(EBENEN)})")

    if aktion == "erzeugen":
        for name in auswahl:
            _erzeuge_ebene(EBENEN[name])
    else:
        mpfad = APP_BILDER / "manifest.json"
        manifest = json.loads(mpfad.read_text(encoding="utf-8"))
        for name in auswahl:
            _liefere_ebene(EBENEN[name], manifest)
        mpfad.write_text(json.dumps(dict(sorted(manifest.items())), ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
