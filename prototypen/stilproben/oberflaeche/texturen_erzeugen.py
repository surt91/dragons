"""Texturen, Rahmen, Schmuckstücke und Mauszeiger für die Oberflächen-Proben erzeugen (Qwen-Image 2.1 Turbo, lokal
über ComfyUI) und für das Web zuschneiden.

Jedes Stück ist ein Eintrag in STUECKE: Prompt, Arbeitsgröße, Seed und die Zielbreite der fertigen Datei. Rohbilder
landen in `prototypen/stilproben/roh/oberflaeche/` (nicht versioniert), die fertigen Dateien in `texturen/`
(WebP, Mauszeiger als PNG) mit einem JSON daneben (Prompt, Seed, Modell). Text steht nie im Bild: Das Modell schreibt
unzuverlässig, Beschriftung ist immer HTML.

Aufruf (aus dem Projektwurzelverzeichnis):
    python3 -I prototypen/stilproben/oberflaeche/texturen_erzeugen.py [kennung,…|alle] [--seed=N] [--neu] [--liste]
    python3 -I prototypen/stilproben/oberflaeche/texturen_erzeugen.py --bogen      # Kontaktbogen der Rohbilder
Vorhandene Rohbilder werden übersprungen (`--neu` überschreibt); der Zuschnitt läuft immer. Mit `--seed=N` entsteht
ein weiterer Versuch (`<kennung>-s<N>.png`); welcher Seed in `texturen/` landet, steht im Eintrag.
"""

from __future__ import annotations

import json
import sys
import time
from dataclasses import dataclass
from pathlib import Path

from PIL import Image

HIER = Path(__file__).resolve().parent
WURZEL = HIER.parents[2]
sys.path.insert(0, str(WURZEL / "werkzeuge" / "comfyui"))
import qwen  # noqa: E402

ROH = WURZEL / "prototypen" / "stilproben" / "roh" / "oberflaeche"
TEXTUREN = HIER / "texturen"

# Druckbild des gewählten Stils (5c, werkzeuge/stile/stile.py, „papier-federaquarell“), für Einzelstücke gefasst
STIL = ("Drawn as a hand-coloured pen drawing like a naturalist's study: firm, lively line work in warm brown ink "
        "with fine parallel hatching in the shadows, washed over with transparent watercolour in natural colours so "
        "that the ink lines show through everywhere, on cream paper; no opaque paint, no smooth digital shading, "
        "not a photo. Completely flat, seen exactly from the front, evenly lit.")
OHNE_TEXT = "Completely blank: no text, no letters, no numbers, no writing, no signature, no stamp."
EINZELN = "A single isolated object, centred with a clear margin all around, nothing else in the picture."


@dataclass(frozen=True)
class Stueck:
    kennung: str
    zweck: str
    prompt: str
    breite: int = 1024
    hoehe: int = 1024
    transparent: bool = True
    seed: int = 2
    zielbreite: int = 512          # Breite der fertigen Datei in Pixeln
    beschneiden: bool = True       # freigestellte Stücke auf den deckenden Bereich zuschneiden
    png: bool = False              # Mauszeiger: PNG statt WebP
    weissrand: bool = False        # deckende Stücke: weißen Rand um das Motiv abschneiden
    quelle: str = ""               # abgeleitetes Stück: Rohbild dieser Kennung nehmen statt selbst zu erzeugen
    lasur: tuple[float, float, float] | None = None   # abgeleitetes Stück: Farbe aufmultiplizieren (0–1 je Kanal)


STUECKE: dict[str, Stueck] = {s.kennung: s for s in (
    # ---------------------------------------------------------------- Mauszeiger (alle Richtungen)
    Stueck("zeiger-feder", "Mauszeiger: Schreibfeder, Spitze oben links",
           f"A goose feather quill pen lying diagonally: its cut nib, dark with brown ink, points exactly to the top "
           f"left corner of the image, the white feather vane runs towards the bottom right. {STIL} {EINZELN}",
           zielbreite=96, png=True),
    Stueck("zeiger-feder-dunkel", "Mauszeiger: dunkle Schreibfeder (die weiße verschwindet auf Papier)",
           f"A quill pen made from a dark feather, lying diagonally: its cut nib, dark with brown ink, points exactly "
           f"to the top left corner of the image, the vane of the feather is dark grey-brown with a paler tip and "
           f"runs towards the bottom right. {STIL} {EINZELN}",
           zielbreite=96, png=True),
    Stueck("zeiger-hand", "Mauszeiger: zeigende Hand (Druckerfaust), Finger oben links",
           f"A pointing hand as used in old printed books (a manicule): a hand with a short white shirt cuff, the "
           f"index finger stretched out straight and pointing exactly to the top left corner of the image, the other "
           f"fingers curled in. The skin is washed in pale warm watercolour. {STIL} {EINZELN}",
           zielbreite=96, png=True),
    Stueck("zeiger-pfeil", "Mauszeiger: Pfeil aus Papier, Spitze oben links",
           f"A classic mouse pointer arrow cut from thick paper: a slim arrowhead with a short straight tail, its tip "
           f"pointing exactly to the top left corner of the image, washed in warm golden ochre watercolour with a "
           f"brown ink outline and a few hatching strokes along one side. {STIL} {EINZELN}",
           zielbreite=96, png=True),
    Stueck("zeiger-lupe", "Mauszeiger „Ansehen“: Lupe",
           f"A small round magnifying glass with a thin brass rim and a short turned wooden handle that points to the "
           f"bottom right; the lens is clear with a pale blue wash. {STIL} {EINZELN}",
           zielbreite=96, png=True),

    # ---------------------------------------------------------------- Richtung A: Papier und Karton
    Stueck("a-bogen", "A: Fensterbogen (Büttenpapier), 9-teilig als border-image",
           f"A blank sheet of thick cream-coloured handmade watercolour paper seen exactly from above, a clean "
           f"rectangle with straight cut edges and sharp corners that fills most of the image. Fine paper grain, the "
           f"faintest warm watercolour tint near the edges. Flat and evenly lit, no shadow, no curl, no fold. "
           f"{OHNE_TEXT} {EINZELN}",
           1344, 1024, zielbreite=900),
    Stueck("a-karton", "A: Graupappe für Leiste und Bühnenrand",
           "A flat texture of grey-brown bookbinder's cardboard seen exactly from above, filling the whole image from "
           "edge to edge: fine fibrous grain and tiny darker flecks, soft and even, without any objects, edges, folds "
           f"or shadows. {OHNE_TEXT}",
           transparent=False, zielbreite=512),
    Stueck("a-knopf-glut", "A: Knopf (Hauptaktion), rotes Papierstück",
           f"A blank rectangular tag cut from thick paper with slightly rounded corners, three times as wide as high, "
           f"evenly washed in warm terracotta red watercolour with soft visible brush streaks and paper grain. No "
           f"outline, no hole, no string. Flat, seen exactly from above, evenly lit, no shadow. {OHNE_TEXT} {EINZELN}",
           1344, 768, zielbreite=360),
    Stueck("a-knopf-leise", "A: Knopf (Nebenaktion), ockerfarbenes Papierstück",
           f"A blank rectangular tag cut from thick paper with slightly rounded corners, three times as wide as high, "
           f"evenly washed in pale golden ochre watercolour with soft visible brush streaks and paper grain. No "
           f"outline, no hole, no string. Flat, seen exactly from above, evenly lit, no shadow. {OHNE_TEXT} {EINZELN}",
           1344, 768, zielbreite=360),
    Stueck("a-klammer", "A: Musterbeutelklammer (Schließen-Knopf, Gelenk der Gliederfigur)",
           f"The round domed head of a small brass paper fastener (split pin) seen exactly from above, a simple "
           f"golden disc with one small highlight. {STIL} {EINZELN}",
           zielbreite=96),

    # ---------------------------------------------------------------- Richtung B: Zuchtbuch
    Stueck("b-buch", "B: aufgeschlagenes Zuchtbuch als Fenster",
           f"An open blank account book seen exactly from above, lying flat and filling almost the whole image: two "
           f"large empty cream pages with slightly yellowed edges, a soft hatched shadow in the gutter in the middle, "
           f"the stacked page edges visible at the left and right, and around the pages a narrow border of the dark "
           f"green cloth cover with brown leather corners. The pages are unruled and completely empty. {STIL} "
           f"{OHNE_TEXT} {EINZELN}",
           1664, 1024, zielbreite=1400),
    Stueck("b-marmor", "B: Marmorpapier (Vorsatz) für die Leiste",
           "Traditional hand-marbled paper as used for the endpapers and covers of 19th-century account books, "
           "filling the whole image from edge to edge: a combed feather pattern in muted brown, ochre, dull "
           f"blue-green and cream. Flat, evenly lit, no objects, no edges. {OHNE_TEXT}",
           transparent=False, zielbreite=640),
    Stueck("b-leinen", "B: Buchleinen für Einband und Bühnenrand",
           "A flat texture of dark bottle-green bookbinding cloth seen exactly from above, filling the whole image "
           "from edge to edge: fine woven linen structure, slightly worn and faded in places, without any objects, "
           f"edges, folds or shadows. {OHNE_TEXT}",
           transparent=False, zielbreite=512),
    Stueck("b-etikett", "B: Etikett (Titel, Knöpfe)",
           f"A blank old paper label as glued on the cover of a ledger: cream paper, a wide rectangle with clipped "
           f"corners, three times as wide as high, with an ornamental double-line border in dark brown ink close to "
           f"its edge and a tiny flourish in each corner; the inside of the label is completely empty. {STIL} "
           f"{OHNE_TEXT} {EINZELN}",
           1344, 768, zielbreite=480),
    Stueck("b-etikett-rot", "B: Etikett für die Hauptaktion, aus b-etikett mit roter Lasur abgeleitet", "",
           quelle="b-etikett", lasur=(0.66, 0.24, 0.16), zielbreite=480),
    Stueck("b-etikett-gruen", "B: Etikett für bestätigende Aktionen (heute .moos), aus b-etikett mit grüner Lasur", "",
           quelle="b-etikett", lasur=(0.30, 0.42, 0.20), zielbreite=480),
    Stueck("b-stempel", "B: Stempelabdruck (Siegel des Gestüts)",
           "The imprint of a round rubber stamp in faded brick-red ink on nothing: a double ring, and in its centre "
           "the simple silhouette of a small standing dragon with raised wings in side view. Uneven, worn ink "
           f"coverage as from a real stamp, only red ink. {OHNE_TEXT} {EINZELN}",
           zielbreite=220),

    # ---------------------------------------------------------------- Fensterarten (Richtung B, Arbeitspaket 6)
    Stueck("b-blatt", "Fensterart Blatt: einzelnes Geschäftspapier (Listen, Formulare, schmale Fenster)",
           "A single blank sheet of good cream writing paper as used for ledgers and business letters in the 19th "
           "century, seen exactly from above, lying flat and filling most of the image: a clean rectangle with "
           "straight cut edges and sharp corners, the faintest warm yellowing towards the edges and fine paper "
           "grain. The sheet is unruled and completely empty. Flat and evenly lit, no shadow, no curl, no fold. "
           f"{OHNE_TEXT} {EINZELN}",
           1344, 1024, zielbreite=1100),
    Stueck("b-pergament", "Fensterart Pergament: Urkunden, Briefe, Einladungen",
           "A blank sheet of old parchment seen exactly from above, lying flat and filling most of the image: "
           "warm ivory colour with a soft, light, mottled tone, slightly darker honey-coloured edges and gently "
           "uneven cut borders, fine natural texture. The sheet is completely empty, nothing written or drawn on "
           f"it. Flat and evenly lit, no shadow, no curl, no rolled ends, no fold. {OHNE_TEXT} {EINZELN}",
           1024, 1344, zielbreite=900),
    Stueck("b-siegel", "Fensterart Pergament: Wachssiegel mit Bändern (Urkunde, Brief)",
           "A pen drawing of a wax seal seen exactly from above: a round blob of sealing wax with an irregular, "
           "wavy pressed rim, a raised ring and in its centre the embossed profile of a dragon's head, all drawn "
           "with brown ink lines and hatching and washed in dull brick-red watercolour, matt, without any gloss or "
           "highlights. Below the seal two short ribbon ends, one washed in dull indigo blue and one in dull red, "
           f"hang down in a V shape. {STIL} No letters, no writing, no numbers. {EINZELN}",
           zielbreite=240),
    Stueck("b-siegel-gold", "Wachssiegel in Gold für Ehrungen (Arbeitspaket 6)",
           "A pen drawing of a wax seal seen exactly from above: a round blob of sealing wax with an irregular, "
           "wavy pressed rim, a raised ring and in its centre the embossed profile of a dragon's head, all drawn "
           "with brown ink lines and hatching and washed in warm golden ochre and honey-yellow watercolour, matt, "
           "without any gloss or metallic highlights. Below the seal two short ribbon ends, one washed in dull "
           "indigo blue and one in dull red, hang down in a V shape. "
           f"{STIL} No letters, no writing, no numbers. {EINZELN}",
           zielbreite=240),

    # ---------------------------------------------------------------- Füllung neben der Bühne (Arbeitspaket 6, Auflage 5c)
    Stueck("f-ornament", "Füllung neben der Bühne: Vorsatzpapier mit gezeichnetem Rankenornament",
           "A traditional 19th-century book endpaper, filling the whole image from edge to edge: a dense repeating "
           "all-over pattern of curling vine scrolls, small leaves, berries and tiny winged dragons, drawn with fine "
           "brown ink lines and hatching on warm cream paper, with a light wash of muted olive green and faded "
           f"brick red. Flat, seen exactly from above, evenly lit, no objects, no edges, no border. {OHNE_TEXT}",
           transparent=False, zielbreite=1024, seed=4),
    Stueck("f-einband", "Füllung neben der Bühne: Buchdeckel aus Leinen mit Blindprägung",
           "The front cover of an old ledger bound in dull oxblood-red bookcloth, filling the whole image from edge "
           "to edge, seen exactly from above: fine woven cloth texture, a blind-tooled (embossed, no gold) double "
           "ruled frame running close along all four edges, and an ornamental fleuron of scrolls and leaves pressed "
           "into each corner; the large middle area is plain cloth. Flat, evenly lit, no shadow. "
           f"{OHNE_TEXT}",
           1664, 928, transparent=False, zielbreite=1664),

    # ---------------------------------------------------------------- Mauszeiger der App (Arbeitspaket 6)
    Stueck("zeiger-sanduhr", "Mauszeiger „Warten“: Sanduhr",
           f"A small hourglass standing upright: two clear glass bulbs with pale sand, a little sand in the upper "
           f"bulb and a heap in the lower one, held by a simple turned wooden frame at top and bottom. {STIL} "
           f"{EINZELN}", zielbreite=96, png=True),
    Stueck("zeiger-hand-offen", "Mauszeiger „Ziehen“: offene Hand",
           f"An open human hand seen from the back, fingers slightly spread and pointing upwards, with a short "
           f"white shirt cuff at the wrist. The skin is washed in pale warm watercolour. {STIL} {EINZELN}",
           zielbreite=96, png=True),
    Stueck("zeiger-hand-greift", "Mauszeiger „Ziehen“ (gedrückt): greifende Hand",
           f"A human hand seen from the back, closed into a loose grip as if holding something, fingers curled "
           f"in, with a short white shirt cuff at the wrist. The skin is washed in pale warm watercolour. {STIL} "
           f"{EINZELN}", zielbreite=96, png=True),
    Stueck("zeiger-wegweiser", "Mauszeiger „Gehen“: Wegweiser",
           f"A single small wooden signpost arm shaped like an arrow pointing to the right, on a short post, "
           f"plain wood with drawn grain, washed in warm ochre. The board is blank. {STIL} {OHNE_TEXT} {EINZELN}",
           zielbreite=96, png=True),
    Stueck("zeiger-sprechen", "Mauszeiger „Sprechen“: Sprechblase",
           f"A small round speech bubble with a short pointed tail at its lower left, drawn with a firm brown ink "
           f"outline and washed inside with pale cream, completely empty inside. {STIL} {OHNE_TEXT} {EINZELN}",
           zielbreite=96, png=True),

    # ---------------------------------------------------------------- Richtung C: Bühnenrahmen
    Stueck("c-rahmen", "C: Proszenium um die Bühne",
           f"The proscenium front of a 19th-century paper toy theatre, a flat frame around a large empty opening: "
           f"slim wooden pilasters on the left and right, a straight wooden beam across the top, a gathered dull red "
           f"curtain valance hanging along the top edge and narrow red curtains tied back at both sides. The frame "
           f"reaches the edges of the image. The large rectangular stage opening in the middle takes up most of the "
           f"picture and is completely empty and transparent: no stage, no floor, no backdrop, no figures. {STIL} "
           f"{OHNE_TEXT}",
           1664, 928, zielbreite=1600, beschneiden=False),
    Stueck("c-rampe", "C: Bühnenrampe als Leiste",
           f"The front board of the stage of a paper toy theatre: one long horizontal wooden panel that fills the "
           f"whole image from edge to edge, with a simple moulding along its top edge and plain rectangular panel "
           f"fields, pale warm wood with drawn grain. {STIL} {OHNE_TEXT}",
           1664, 416, transparent=False, zielbreite=1600, weissrand=True),
    Stueck("c-zettel", "C: Theaterzettel als Fenster, 9-teilig als border-image",
           f"A blank playbill sheet of a 19th-century theatre: a cream paper sheet, a clean rectangle that fills most "
           f"of the image, with a printed ornamental border close to its edge made of one thick and one thin rule in "
           f"dark brown ink and a small ornament in each corner. The whole inside of the border is completely "
           f"empty. {STIL} {OHNE_TEXT} {EINZELN}",
           1344, 1024, zielbreite=900),
    Stueck("c-schild", "C: Holzschild (Nebenaktion, Felder der Leiste)",
           f"A blank small wooden signboard: a wide rectangle with slightly notched corners, three times as wide as "
           f"high, pale warm wood with drawn grain, a thin drawn frame line just inside its edge, washed in light "
           f"ochre. No nails, no chains, no hooks. {STIL} {OHNE_TEXT} {EINZELN}",
           1344, 768, zielbreite=360),
    Stueck("c-schild-dunkel", "C: Holzschild für die Hauptaktion, aus c-schild-rot abgedunkelt (helle Schrift)", "",
           quelle="c-schild-rot", lasur=(0.70, 0.36, 0.36), zielbreite=360),
    Stueck("c-schild-rot", "C: Holzschild (Hauptaktion), rot lasiert",
           f"A blank small wooden signboard: a wide rectangle with slightly notched corners, three times as wide as "
           f"high, wood with drawn grain, a thin drawn frame line just inside its edge, washed all over in "
           f"transparent dull crimson red. No nails, no chains, no hooks. {STIL} {OHNE_TEXT} {EINZELN}",
           1344, 768, zielbreite=360),
)}


def prompt(s: Stueck) -> str:
    return qwen.transparent(s.prompt) if s.transparent else s.prompt


def roh_pfad(s: Stueck, seed: int) -> Path:
    return ROH / f"{s.kennung}-s{seed}.png"


def erzeuge(s: Stueck, seed: int, neu: bool) -> None:
    ziel = roh_pfad(s, seed)
    if s.quelle or (ziel.exists() and not neu):
        return
    for versuch in range(1, 5):
        try:
            dauer = qwen.erzeugen(prompt(s), ziel, breite=s.breite, hoehe=s.hoehe, seed=seed, turbo=True)
            print(f"{ziel.name}: {dauer:.1f} s", flush=True)
            return
        except Exception as fehler:  # noqa: BLE001 – die GPU ist geteilt, Zeitüberschreitungen wiederholen
            print(f"{ziel.name}: Versuch {versuch} gescheitert ({fehler})", flush=True)
            time.sleep(20)
    print(f"{ziel.name}: aufgegeben", flush=True)


def zuschneiden(s: Stueck) -> None:
    """Rohbild des gewählten Seeds zuschneiden, verkleinern und in texturen/ ablegen."""
    herkunft = STUECKE[s.quelle] if s.quelle else s
    quelle = roh_pfad(herkunft, herkunft.seed)
    if not quelle.exists():
        return
    bild = Image.open(quelle)
    s_eigen, s = s, herkunft      # Zuschnitt wie das Herkunftsstück, Name und Lasur vom abgeleiteten
    if s.transparent:
        bild = bild.convert("RGBA")
        if s.beschneiden:
            # schwache Schleier am Rand zählen nicht zum Stück
            kasten = bild.getchannel("A").point(lambda a: 255 if a > 40 else 0).getbbox()
            if kasten:
                bild = bild.crop(kasten)
    else:
        bild = bild.convert("RGB")
        if s.weissrand:
            kasten = bild.convert("L").point(lambda v: 255 if v < 244 else 0).getbbox()
            if kasten:
                bild = bild.crop((kasten[0] + 4, kasten[1] + 4, kasten[2] - 4, kasten[3] - 4))
    s = s_eigen
    if s.lasur:
        r, g, b, *rest = bild.split()
        kanaele = [k.point(lambda v, f=f: round(v * f)) for k, f in zip((r, g, b), s.lasur)]
        bild = Image.merge(bild.mode, kanaele + rest)
    hoehe = round(bild.height * s.zielbreite / bild.width)
    bild = bild.resize((s.zielbreite, hoehe), Image.LANCZOS)
    TEXTUREN.mkdir(exist_ok=True)
    ziel = TEXTUREN / f"{s.kennung}.{'png' if s.png else 'webp'}"
    if s.png:
        bild.save(ziel, optimize=True)
    else:
        bild.save(ziel, quality=90, method=6)
    meta = {"zweck": s.zweck, "seed": s.seed, "arbeitsgroesse": [s.breite, s.hoehe], "groesse": list(bild.size),
            "modell": qwen.MODELL_TURBO, "prompt": prompt(herkunft)}
    if s.quelle:
        meta["abgeleitet_von"] = s.quelle
        meta["lasur"] = list(s.lasur or ())
    ziel.with_suffix(".json").write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n")


def kontaktbogen() -> None:
    """Alle Rohbilder auf einem Blatt (grauer Grund, damit Freistellung und helle Bögen zu sehen sind)."""
    dateien = sorted(ROH.glob("*.png"))
    spalten, feld = 5, 300
    zeilen = -(-len(dateien) // spalten)
    blatt = Image.new("RGB", (spalten * feld, zeilen * feld), (120, 124, 130))
    from PIL import ImageDraw  # noqa: PLC0415
    stift = ImageDraw.Draw(blatt)
    for i, d in enumerate(dateien):
        bild = Image.open(d).convert("RGBA")
        bild.thumbnail((feld - 12, feld - 26))
        x, y = (i % spalten) * feld + 6, (i // spalten) * feld + 20
        blatt.paste(bild, (x, y), bild)
        stift.text((x, y - 16), d.stem, fill=(255, 255, 255))
    ziel = ROH / "kontaktbogen.jpg"
    blatt.save(ziel, quality=85)
    print(ziel)


def main() -> None:
    if "--bogen" in sys.argv:
        kontaktbogen()
        return
    argumente = [a for a in sys.argv[1:] if not a.startswith("--")]
    namen = list(STUECKE) if not argumente or argumente[0] == "alle" else argumente[0].split(",")
    seed_arg = next((int(a.split("=", 1)[1]) for a in sys.argv if a.startswith("--seed=")), None)
    for n in namen:
        s = STUECKE[n]
        if "--liste" in sys.argv:
            print(f"--- {n} ({s.zweck})\n{prompt(s)}\n")
            continue
        erzeuge(s, seed_arg if seed_arg is not None else s.seed, "--neu" in sys.argv)
        zuschneiden(s)


if __name__ == "__main__":
    main()
