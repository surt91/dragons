"""Szenenbild des Hoffests (`feste/hoffest`, ADR 0049): die gemalten Drachen heraus, damit im Spiel Drachen vom eigenen Hof dort stehen.

Vorlage ist das Bild des Auftraggebers (Nano Banana, 2026-12-28). Der Bildserver malt die Wiese ohne Drachen und Pfleger; übernommen wird davon
nur der Bereich `BEREICH`, alles andere bleibt die Vorlage. Das Modell dehnt das Bild um einige Pixel (`VERSATZ`): vor dem
Einsetzen zurückgerechnet.

    python3 -I werkzeuge/raeume/hoffest.py erzeugen [--seeds=1,2,3,4]
    python3 -I werkzeuge/raeume/hoffest.py liefern          # danach python3 packages/app/werkzeuge/raumbilder.py

Die Plätze der Drachen stehen in `packages/app/src/raeume/hoffest.ts`; nach einem neuen Bild dort nachmessen.
"""

from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps
from scipy import ndimage

HIER = Path(__file__).resolve().parent
sys.path.insert(0, str(HIER))
from bausteine import PAPIER, WURZEL, herkunft_schreiben  # noqa: E402

VORLAGE = WURZEL / "input/hoffest.jpeg"
ROH = PAPIER / "hoffest"
ZIEL = WURZEL / "packages/app/src/raeume/bilder/feste/hoffest.webp"
ARBEIT = (1536, 1152)
SEED = 3
# Um so viel muss das Ergebnis nach rechts, je Bild-x (gemessen an Tisch, Zaun, Stalltor und Gast), dazu überall 1 Pixel nach oben
VERSATZ = ((430, 4), (755, 5), (1070, 7), (1240, 9), (1296, 10))
GROESSE = (1500, 1000)
#: Umriss um Drachen und Pfleger, Pixel in `ARBEIT`
BEREICH = ((664, 885), (700, 852), (745, 826), (800, 826), (862, 796), (866, 744), (912, 744), (930, 768), (1012, 768), (1060, 792), (1180, 792),
           (1240, 822), (1260, 846), (1260, 960), (1262, 1036), (1200, 1074), (1010, 1076), (850, 1076), (700, 1064), (668, 1004))
PROMPT = (
    "Edit the attached picture: remove the red dragon, the green dragon and the man in the brown leather apron who strokes the green dragon. "
    "Where they were there is only open meadow: short green grass with a few trodden sandy patches, and behind it the complete rope fence of the "
    "small show ring with its wooden posts and hanging ropes. Keep EVERYTHING else exactly as it is, at exactly the same position, size, colour "
    "and crop: both half-timbered houses, garlands, lanterns, tables with food, the two boys, all guests on the left and the three guests on the "
    "right, stone, flowers, sky and the soft paper edge. No dragons, no animals, no new objects, no text."
)


def erzeugen(seeds: list[int]) -> None:
    sys.path.insert(0, str(HIER.parent / "comfyui"))
    import qwen  # noqa: PLC0415
    ROH.mkdir(parents=True, exist_ok=True)
    vorlage = ROH / "hoffest-vorlage.png"
    Image.open(VORLAGE).convert("RGB").resize(ARBEIT, Image.LANCZOS).save(vorlage)
    for seed in seeds:
        dauer = qwen.erzeugen(PROMPT, ROH / f"hoffest-s{seed}.png", breite=ARBEIT[0], hoehe=ARBEIT[1], seed=seed, referenzen=[vorlage])
        print(f"hoffest s{seed}: {dauer:.0f} s", flush=True)


def liefern() -> None:
    alt = Image.open(VORLAGE).convert("RGB")
    f = alt.width / ARBEIT[0]
    roh = np.asarray(Image.open(ROH / f"hoffest-s{SEED}.png").convert("RGB"), np.float32)
    y, x = np.mgrid[0:roh.shape[0], 0:roh.shape[1]].astype(np.float32)
    quelle = (y + 1, x - np.interp(x, *zip(*VERSATZ, strict=True)))
    neu = np.stack([ndimage.map_coordinates(roh[..., k], quelle, order=3, mode="nearest") for k in range(3)], -1).clip(0, 255).astype(np.uint8)
    maske = Image.new("L", alt.size, 0)
    ImageDraw.Draw(maske).polygon([(x * f, y * f) for x, y in BEREICH], fill=255)
    alt.paste(Image.fromarray(neu).resize(alt.size, Image.LANCZOS), (0, 0), maske.filter(ImageFilter.GaussianBlur(3)))
    bild = ImageOps.fit(alt, GROESSE, method=Image.LANCZOS, centering=(0.5, 0.62))
    ZIEL.parent.mkdir(exist_ok=True)
    bild.save(ZIEL, "WEBP", quality=85, method=6)
    herkunft_schreiben(ZIEL, {
        "art": "szenenbild", "schluessel": "feste/hoffest", "werkzeug": "werkzeuge/raeume/hoffest.py", "groesse": list(GROESSE),
        "vorlage": "input/hoffest.jpeg (Nano Banana über die Weboberfläche, Auftraggeber 2026-12-28; Prompt im Git-Log von design/grafik/bilder-offen.md)",
        "modell": "Qwen-Image 2.1", "seed": SEED, "prompt": PROMPT, "nachbearbeitung": "nur der Bereich der Drachen übernommen, Zuschnitt auf 3:2",
    })
    print(f"{ZIEL.name}: {ZIEL.stat().st_size // 1024} KB")


if __name__ == "__main__":
    if sys.argv[1:2] == ["erzeugen"]:
        erzeugen([int(s) for s in next((a.split("=")[1] for a in sys.argv if a.startswith("--seeds=")), "1,2,3,4").split(",")])
    elif sys.argv[1:2] == ["liefern"]:
        liefern()
    else:
        raise SystemExit(__doc__)
