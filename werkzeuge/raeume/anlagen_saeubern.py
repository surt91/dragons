"""Anlagen des Trainingsplatzes säubern: grüne Säume der Sommerwiese lösen und angefressene Teile ergänzen.

Die Ausschnitte aus `insitu.py` saßen schlecht: Am hinteren Zaun fehlten die Bretter, die Wiese dazwischen war stehen
geblieben; Masten, Streben und Fahnen waren angefressen, am Umriss hing ein gelbgrüner Rand. Vor Herbstlaub und Schnee
fiel das auf (Kontaktbogen 2026-12-28). Rohbilder gab es keine mehr, Ausgang ist deshalb die gelieferte 2×-Fassung.

1. `entsaeumen` trägt den Wiesenton von den durchsichtigen Flächen her ab (Farbton, nicht Schlüsselfarbe).
2. Das Bild kommt auf reines Magenta mit `RAND`; Qwen-Image ergänzt nach `was`, was fehlt, der Rest bleibt.
3. Freistellen am Magenta, Farbe am Rand zurückgerechnet; Maß und Lage der alten Bilder bleiben, 1× ist die Verkleinerung.

    python3 -I werkzeuge/raeume/anlagen_saeubern.py erzeugen <name|muster> … [--seeds=1,2,3]
    python3 -I werkzeuge/raeume/anlagen_saeubern.py bogen <name|muster> …      # probebilder/anlagen-<name>.jpg
    python3 -I werkzeuge/raeume/anlagen_saeubern.py liefern <name|muster> …    # nur mit gewähltem `seed`

`liefern` leitet auch den Schatten neu ab. Der Fußpunkt im Manifest bleibt: Daran hängt das Bild im Raum, und Maß und Lage sind gleich.
"""

from __future__ import annotations

import fnmatch
import json
import subprocess
import sys
import time
from dataclasses import dataclass
from io import BytesIO
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

HIER = Path(__file__).resolve().parent
sys.path.insert(0, str(HIER))
sys.path.insert(0, str(HIER.parent / "comfyui"))
from bausteine import PAPIER, PROBEBILDER, WURZEL, herkunft_schreiben  # noqa: E402
import richten  # noqa: E402

ORDNER = PAPIER / "anlagen"
BILDER = Path("packages/app/src/raeume/bilder/trainingsplatz")
WERKZEUG = "werkzeuge/raeume/anlagen_saeubern.py"
VORHER = "817193f8"             # Stand mit den Säumen; ein zweiter Lauf säubert deshalb nicht doppelt
RAND = 48                       # Pixel Magenta um das 2×-Bild
MAGENTA = (255, 0, 255)
PROMPT = (
    "Repair this cut-out drawing on its flat magenta background. {was} Close every gap and bite in the objects with the same "
    "material, so that each part is complete with clean, continuous ink outlines. Remove leftover yellow-green grass fringes "
    "along the outlines. Everything else stays exactly the same: same objects, same positions, same sizes, same colours, same "
    "ink and watercolour drawing style. Add no new objects. The background, also between boards, posts and legs, is one flat, "
    "uniform pure magenta colour (#FF00FF) without shadow, texture or lines."
)


Kasten = tuple[int, int, int, int]


@dataclass(frozen=True)
class Anlage:
    was: str                                            # was am Bild fehlt
    seed: int | None = None                             # gewählter Lauf; ohne ihn wird nicht geliefert
    gruen: Kasten | None = None                         # 2×-Pixel: gemaltes Grün, das kein Rasen ist
    violett: bool = False                               # echtes Violett im Bild (Schnüre): Fliederreste nur am Rand lösen
    leeren: tuple[Kasten, ...] = ()                     # 2×-Pixel: Trümmer, die vorab wegkommen
    kopien: tuple[tuple[Kasten, int, int], ...] = ()    # heile Stücke desselben Bilds: Kasten, dx, dy
    vorher: str = VORHER                                # Git-Stand der Vorlage
    sauber: bool = False                                # Vorlage ist schon gesäubert: nur noch umbauen, was `was` verlangt


_ZAUN = ("The wooden fence at the back of the sand ring has three long horizontal boards one above the other between the posts; "
         "the boards are broken by holes: draw each board as one solid, continuous brown plank from post to post.")
ANLAGEN: dict[str, Anlage] = {
    "praesentationsring-1": Anlage(_ZAUN, seed=1),
    "praesentationsring-2": Anlage(_ZAUN + " The posts and slanted braces under the striped canvas roof are frayed: draw them "
                                           "as clean straight wooden beams.", seed=1),
    "flugparcours-1": Anlage("The three tall wooden masts have frayed edges: each mast is one straight round pole of even "
                             "thickness from the ground to its knob.", seed=2),
    # Zweiter Gang auf dem gesäuberten Stand vom 2026-12-28 (der erste steht in der Git-Geschichte dieser Tabelle)
    "flugparcours-2": Anlage("The mound of boulders lies directly on the flat gravel bed: fill the two thin wedge-shaped gaps between the foot "
                             "of the mound and the gravel bed, at the far left and at the far right, with the same grey gravel and small stones, "
                             "so that mound and bed are one connected piece of ground.", seed=14, vorher="633e1ab8", sauber=True),
    "schiessstand-1": Anlage("The easel legs, the jug handles and the bench have frayed edges.", seed=1),
    "schiessstand-2": Anlage("CORRECT ONE MISTAKE: the wall of upright planks at the back floats in the air. Extend its planks straight down "
                             "by a hand's width, so that the lower edge of the wall stands on the ground exactly at the height of the feet of the "
                             "four small targets in front of it, with four short sturdy wooden posts carrying it. Draw the "
                             "black, over-sharpened outlines of targets, jugs and bench a little softer, as fine brown ink lines.",
                             seed=13, vorher="633e1ab8", sauber=True),
    "kampfring-1": Anlage("The coloured cloth ribbons and the log kerb have frayed edges.", seed=1, violett=True),
    "kampfring-2": Anlage("The coloured cloth ribbons, the posts of the green tent and the log kerb have frayed edges.",
                          seed=2, violett=True, gruen=(660, 0, 1420, 140)),
}


def vorlage(name: str) -> Image.Image:
    roh = subprocess.run(["git", "show", f"{ANLAGEN[name].vorher}:{BILDER}/{name}@2x.webp"], cwd=WURZEL, check=True, capture_output=True).stdout
    return Image.open(BytesIO(roh)).convert("RGBA")


def entsaeumen(bild: Image.Image, gruen: Kasten | None = None, f: int = 2) -> Image.Image:
    """Wiesenreste lösen, die an durchsichtige Flächen grenzen. `f`: Maßstab der Umgebungsgrößen (2 = 2×-Fassung)."""
    a = np.asarray(bild, np.float32)
    deckt = a[..., 3] / 255
    r, g, b = (ndimage.gaussian_filter(a[..., k], 0.7) for k in range(3))
    frei = deckt < 0.12
    offen = frei | ((g - r > 3) & (g - b > 38) & (g > 105) & (r > 0.72 * g))
    # dunkle Grashalme mitten im Wiesenrest gehören dazu
    offen |= ndimage.binary_closing(offen, iterations=f) & (ndimage.uniform_filter(offen.astype(np.float32), 4 * f + 1) > 0.6)
    teile, _ = ndimage.label(offen, np.ones((3, 3)))
    weg = np.isin(teile, np.setdiff1d(np.unique(teile[frei]), [0]))
    weg |= ndimage.binary_dilation(weg) & (a[..., 1] - a[..., 0] > -6)
    if gruen:
        x0, y0, x1, y1 = gruen
        weg[y0:y1, x0:x1] = frei[y0:y1, x0:x1]
    fest = ~weg & (deckt > 0.5)
    teile, n = ndimage.label(fest)
    fest &= ndimage.sum(fest, teile, range(n + 1))[teile] > 30 * f * f
    return Image.fromarray(np.dstack([a[..., :3], fest * 255.0]).astype(np.uint8))


def auf_magenta(name: str) -> Image.Image:
    teil = vorlage(name) if ANLAGEN[name].sauber else entsaeumen(vorlage(name), ANLAGEN[name].gruen)
    heil = teil.copy()
    for x0, y0, x1, y1 in ANLAGEN[name].leeren:
        teil.paste((0, 0, 0, 0), (x0, y0, x1, y1))
    for kasten, dx, dy in ANLAGEN[name].kopien:
        teil.alpha_composite(heil.crop(kasten), (kasten[0] + dx, kasten[1] + dy))
    b, h = ((n + 2 * RAND + 15) // 16 * 16 for n in teil.size)
    grund = Image.new("RGBA", (b, h), (*MAGENTA, 255))
    grund.alpha_composite(teil, (RAND, RAND))
    return grund.convert("RGB")


def freigestellt(name: str, gemalt: Image.Image) -> Image.Image:
    """Alpha aus dem Magentaanteil, die Farbe am Rand ohne Magenta; auf das Maß der alten Fassung geschnitten."""
    x = np.asarray(gemalt.convert("RGB"), np.float32)
    magenta = np.minimum(x[..., 0], x[..., 2]) - x[..., 1]
    # Das Modell malt den Grund blasser als bestellt: am Randstreifen messen
    grund = np.median(np.concatenate([magenta[:RAND // 2].ravel(), magenta[-RAND // 2:].ravel()]))
    anteil = np.clip((magenta / grund - 0.12) / 0.6, 0, 1)
    # In Zwickeln (Krughenkel, Zaunlücken) malt es den Grund dunkler; dort zählt die Sättigung statt der Helligkeit
    satt = magenta / np.maximum(x.max(-1), 40)
    zwickel = ndimage.binary_opening((satt > 0.33) & (magenta > 28), iterations=1)
    anteil = np.where(zwickel, np.maximum(anteil, np.clip((satt - 0.2) / 0.2, 0, 1)), anteil)
    if not ANLAGEN[name].violett:
        anteil = np.where((satt > 0.1) & (magenta > 14), np.maximum(anteil, np.clip((satt - 0.08) / 0.12, 0, 1)), anteil)
    # nur der Übergang zum Grund ist halb durchsichtig, nicht Violett mitten im Gegenstand
    nah = ndimage.binary_dilation(zwickel | (anteil > 0.8), iterations=5)
    a = np.where(nah, 1 - anteil, 1)
    teile, n = ndimage.label(a > 0.4)
    gross = ndimage.sum(a > 0.4, teile, range(n + 1)) > 150
    gross[0] = False
    a = np.where(ndimage.binary_dilation(gross[teile], iterations=2), a, 0)
    # Randpixel bekommen die Farbe des nächsten ganz deckenden Pixels
    kern = ndimage.binary_erosion(a > 0.98) & ~(nah & (satt > 0.06))
    naechstes = ndimage.distance_transform_edt(~kern, return_distances=False, return_indices=True)
    x = np.where(kern[..., None], x, x[naechstes[0], naechstes[1]])
    b, h = vorlage(name).size
    aus = Image.fromarray(np.dstack([x, a * 255]).round().astype(np.uint8))
    return aus.crop((RAND, RAND, RAND + b, RAND + h))


def erzeugen(name: str, seeds: list[int]) -> None:
    import qwen  # noqa: PLC0415
    o = ORDNER / name
    o.mkdir(parents=True, exist_ok=True)
    ref = auf_magenta(name)
    ref.save(o / "ref.png")
    prompt = PROMPT.format(was=ANLAGEN[name].was)
    for seed in seeds:
        dauer = qwen.erzeugen(prompt, o / f"s{seed}.png", breite=ref.width, hoehe=ref.height, seed=seed, referenzen=[o / "ref.png"])
        (o / f"s{seed}.json").write_text(json.dumps(
            {"seed": seed, "modell": qwen.MODELL_TURBO, "prompt": prompt, "dauer": round(dauer, 1)}, ensure_ascii=False, indent=2) + "\n")
        print(f"{name} s{seed}: {dauer:.0f} s", flush=True)


def bogen(name: str) -> None:
    teile = [("vorher", vorlage(name))]
    teile += [(p.stem, freigestellt(name, Image.open(p))) for p in sorted((ORDNER / name).glob("s*.png"))]
    b, h = teile[0][1].size
    blatt = Image.new("RGB", (2 * (b + 8), -(-len(teile) // 2) * (h + 30)), (246, 242, 232))
    for i, (text, t) in enumerate(teile):
        x, y = i % 2 * (b + 8), i // 2 * (h + 30)
        blatt.paste(t, (x, y + 26), t)
        ImageDraw.Draw(blatt).text((x + 4, y + 2), text, fill="black", font=richten.schrift(20))
    PROBEBILDER.mkdir(parents=True, exist_ok=True)
    ziel = PROBEBILDER / f"anlagen-{name}.jpg"
    blatt.save(ziel, quality=90)
    print(ziel, blatt.size)


def schatten(schluessel: str) -> None:
    import insitu  # noqa: PLC0415
    versatz = insitu.schatten_ebene(schluessel, "papier", 1.5)
    pfad = WURZEL / BILDER.parent / "manifest.json"
    manifest = json.loads(pfad.read_text())
    manifest[schluessel]["schattenVersatz"] = versatz
    ebene = manifest[f"{schluessel}-schatten"]
    ebene["breite"], ebene["hoehe"] = Image.open(pfad.parent / ebene["datei"]).size
    pfad.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n")


def liefern(name: str) -> None:
    seed = ANLAGEN[name].seed
    if seed is None:
        raise SystemExit(f"{name}: kein Lauf gewählt")
    lauf = ORDNER / name / f"s{seed}"
    doppelt = freigestellt(name, Image.open(lauf.with_suffix(".png")))
    ziel = WURZEL / BILDER / f"{name}.webp"
    einfach = doppelt.convert("RGBa").resize(Image.open(ziel).size, Image.LANCZOS).convert("RGBA")
    einfach.save(ziel, quality=88, alpha_quality=95, method=6)
    doppelt.save(ziel.with_name(f"{name}@2x.webp"), quality=80, alpha_quality=90, method=6)
    herkunft = json.loads(ziel.with_suffix(".herkunft.json").read_text())
    herkunft["gesaeubert"] = {"werkzeug": WERKZEUG, "vorlage": ANLAGEN[name].vorher, "datum": time.strftime("%Y-%m-%d"),
                              **json.loads(lauf.with_suffix(".json").read_text())}
    herkunft_schreiben(ziel, herkunft)
    schatten(f"trainingsplatz/{name}")
    print(ziel.relative_to(WURZEL), einfach.size, doppelt.size)


def main() -> None:
    if len(sys.argv) < 3 or sys.argv[1] not in ("erzeugen", "bogen", "liefern"):
        raise SystemExit(__doc__)
    seeds = next((a.split("=")[1] for a in sys.argv if a.startswith("--seeds=")), "1,2,3")
    muster = [a for a in sys.argv[2:] if not a.startswith("--")]
    namen = [n for n in ANLAGEN if any(fnmatch.fnmatch(n, m) for m in muster)]
    if not namen:
        raise SystemExit(f"keine Anlage passt auf {muster}")
    for name in namen:
        if sys.argv[1] == "erzeugen":
            erzeugen(name, [int(s) for s in seeds.split(",")])
        else:
            {"bogen": bogen, "liefern": liefern}[sys.argv[1]](name)


if __name__ == "__main__":
    main()
