"""Freigestellte Einzelbilder für Minispiele und Übersicht, über den lokalen Bildserver (Bildversuch 2026-12-26).

Verfahren: Qwen-Image Turbo gibt über die Prompt-Hülle selbst RGBA aus; ein Schlüsselbild ist nicht nötig. Ein Bild der App
hängt als `stilbild` an, damit Kontur und Schraffur übernommen werden – ohne Vorbild malt Qwen Metall und Holz glatt.
Beim Liefern (`freigestellt`) fallen die hellen Randpixel weg. Zwei Zustände desselben Gegenstands (`umriss_von`): Der
zweite ist eine Bearbeitung des ersten, wird auf dessen Rahmen gelegt und bekommt dessen Alphakanal, ist also deckungsgleich.

    python3 -I werkzeuge/raeume/einzelbilder.py erzeugen <name> [--seeds=1,2,3]    # Rohbilder (RGBA aus Qwen)
    python3 -I werkzeuge/raeume/einzelbilder.py bogen <name> [--seeds=1,2,3]       # probebilder/einzelbild-<name>.png

Rohbilder: roh/papier/einzelbilder/<name>-s<seed>.png (nicht versioniert).

    python3 -I werkzeuge/raeume/einzelbilder.py liefern <name> …                   # gewählter Seed; WebP, Herkunft, Manifest
"""

from __future__ import annotations

import json
import subprocess
import sys
import time
from dataclasses import dataclass
from datetime import date
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

HIER = Path(__file__).resolve().parent
sys.path.insert(0, str(HIER))
sys.path.insert(0, str(HIER.parent / "comfyui"))
import gebaeudeschatten  # noqa: E402
from ebenen import faktor_bild  # noqa: E402
from bausteine import PAPIER, PROBEBILDER, SATZ, VERWEIS, WURZEL, herkunft_schreiben, transparent_huelle  # noqa: E402

APP_BILDER = WURZEL / "packages" / "app" / "src" / "raeume" / "bilder"
ORDNER = PAPIER / "einzelbilder"
WERKZEUG = "werkzeuge/raeume/einzelbilder.py"
GUETE = 88
SCHATTEN = (0.55, 0.3)                      # Schlagschatten: Anteil der Höhe nach rechts und nach unten
SAUM = 1                                     # Pixel des Rohbilds, die am Rand wegfallen
GRUENDE = ((244, 236, 214), (34, 30, 44))    # heller und dunkler Grund der Bögen


@dataclass(frozen=True)
class Lieferung:
    schluessel: str          # Schlüssel in der App
    seed: int                # gewählter Seed
    breite: int              # Breite des WebP (Pixel)
    beschreibung: str
    umriss_von: str = ""     # Name des Bilds, dessen Rahmen und Alphakanal gelten
    ton: tuple[float, float, float] = (1.0, 1.0, 1.0)    # Farbfaktor (rot, grün, blau)
    rand: int = 4            # Breite des Randstreifens, der die Tuschekontur schließt (Pixel des Rohbilds)
    schatten: tuple[float, float, float] | None = None   # Schlagschatten auf den Boden (nur Übersicht): Farbe des vollen
                                                         # Schattens als Faktor, wie `gebaeudeschatten.FARBE`


@dataclass(frozen=True)
class Einzelbild:
    groesse: tuple[int, int]                 # Rohbild, Vielfache von 16
    prompt: str
    vorlage: tuple[str, int] | None = None   # Bearbeitung eines anderen Rohbilds (Name, Seed) statt Text zu Bild
    stilbild: str = ""                       # App-Bild, dessen Zeichentechnik übernommen wird (Schlüssel im Manifest)
    lieferung: Lieferung | None = None       # `None`: nur Vorstufe


_FREI = (" The object is centred and completely visible with clear margins on all sides. Nothing else in the picture: no "
         "ground, no cast shadow, no scenery, no person, no animal, no lettering, no numbers.")

BILDER: dict[str, Einzelbild] = {
    "laterne-kalt": Einzelbild(
        lieferung=Lieferung("minispiele/laterne-kalt", 13, 240, "Laterne der Laternen-Probe, erloschen und bereift",
                            # im Dunkeln: auch in Graustufen klar von der brennenden zu unterscheiden
                            ton=(0.62, 0.69, 0.78)),
        groesse=(832, 1216), stilbild="trophaeenzimmer/bannstueck-laterne-geloest",
        prompt="Draw a new, different lantern in exactly the same drawing technique as the attached picture: lively dark "
               "brown ink outlines of varying width, clearly visible cross-hatching and parallel pen strokes in all "
               "shadows, thin transparent watercolour washes, bare paper for the lights, no smooth metallic gradients. "
               "The new lantern hangs and is seen exactly from the front at eye level, flat, symmetrical and upright: at "
               "the top one upright round ring, below it a low pointed brass roof with a small overhang, then a "
               "rectangular housing a little taller than wide, with one brass corner post on the left and one on the right "
               "and one large glass pane between them, and a flat base plate. No side face is visible. Inside, "
               "exactly in the middle, a thick white candle reaches up to half the height of the pane, with a short black wick "
               "and no flame. The lantern is cold and dark: the pane is pale grey-blue frosted glass with white ice "
               "flowers in its corners, the brass is dull dark brown with a little rime on the roof." + _FREI),
    "laterne-brennend": Einzelbild(
        lieferung=Lieferung("minispiele/laterne-brennend", 4, 240, "Laterne der Laternen-Probe, brennend",
                            umriss_von="laterne-kalt"),
        groesse=(832, 1216), vorlage=("laterne-kalt", 13),
        prompt="Light the candle in this lantern. Keep the lantern itself exactly as it is, at exactly the same position and "
               "size, with the same ring, roof, posts, base plate, candle and ink lines. Changes: a tall bright flame with "
               "a white-yellow core and an orange tip burns on the wick; the whole glass pane is lit from inside in bright "
               "warm golden yellow, brightest around the flame and amber towards its edges, still transparent watercolour "
               "with a few fine pen strokes; all ice flowers and all rime have melted and are gone; the brass is a warmer, "
               "lighter golden brown. No glow, no rays and no light outside of the lantern."),
    # Vorstufe: Form und Holz stimmen, ist aber zu kurz für die Bühne
    "schiessstand-kurz": Einzelbild(
        groesse=(1536, 512), stilbild="minispiele/kulisse-zielschiessen-scheiben",
        prompt="Draw only one single object in exactly the same drawing technique, wood colours and daylight as the wooden "
               "fences in the attached picture: the low front barrier of a shooting stand at a country fair, seen exactly "
               "from the front at eye level, straight and flat, about seven times as wide as it is high. Three broad "
               "weathered horizontal oak planks lie one above the other without gaps, nailed to upright posts behind "
               "them; on top runs one thick, slightly overhanging hand rail along the whole length; at the right end "
               "stands one strong square post, a little higher than the hand rail, with a flat cap. The left end is cut "
               "off straight and vertical. Warm medium brown wood with grain, knots and nail heads, lively dark brown ink "
               "outlines, hatching in the shadows." + _FREI),
    "schiessstand": Einzelbild(
        lieferung=Lieferung("minispiele/schiessstand", 14, 1000, "Brüstung des Schießstands"),
        groesse=(1792, 448), vorlage=("schiessstand-kurz", 3),
        prompt="Turn this wooden barrier into a much longer one, seen exactly from the front, straight and flat, about six "
               "times as wide as it is high: the planks lie directly on top of each other without any gaps, so that the "
               "front is one closed wall of boards and one cannot see through anywhere. Keep the thick hand rail on top "
               "along the whole length, the strong square post with its flat cap at the right end, the nail heads, "
               "the wood colour, the grain and the bold dark brown ink outlines." + _FREI),
    "richterpult": Einzelbild(
        lieferung=Lieferung("minispiele/richterpult", 14, 520, "Richterpult für Schau und Kampf"),
        groesse=(1536, 640), stilbild="trophaeenzimmer/bannstueck-laterne-geloest",
        prompt="Draw a completely different object in exactly the same drawing technique as the attached picture: lively "
               "dark brown ink outlines of varying width, clearly visible cross-hatching and parallel pen strokes in all "
               "shadows, thin transparent watercolour washes, bare paper for the lights, no smooth gradients. The object is "
               "the front of a judge's desk at a country fair, no lantern: seen exactly from the front at eye level, flat "
               "and symmetrical, three and a half times as wide as it is high. A thick overhanging desk top of warm "
               "medium brown oak forms the straight upper edge; below it hangs a narrow scalloped valance of red cloth "
               "with a golden braid; below that the closed front of plain, low wooden panels with visible grain; a skirting "
               "board forms the straight lower edge. The upper side of the desk top is not visible. No legs, no chair, "
               "nothing lies on the desk." + _FREI),
    "gatter": Einzelbild(
        lieferung=Lieferung("hof/gatter", 4, 520, "Gatter der Sonnenwiese",
                            schatten=gebaeudeschatten.FARBE[""]),
        groesse=(1536, 640), stilbild="hof/stall-1",
        prompt="Draw only one single new object in exactly the same drawing technique, from the same elevated three-quarter "
               "bird's-eye viewpoint and in the same light as the barn in the attached picture, but no barn: a straight "
               "piece of rustic pasture fence made of light weathered wood, running horizontally from left to right. In "
               "its middle is one wide wooden field gate with two horizontal bars and one diagonal brace, standing half "
               "open towards the viewer between two strong, taller gate posts; on the left and on the right of the gate "
               "the fence continues with three thin upright posts and two horizontal rails each and simply ends. One can "
               "see through between all rails. Few, thick, clearly separated parts with bold dark brown ink outlines, because "
               "the object is shown very small." + _FREI),
    "gatter-winter": Einzelbild(
        # ohne Randstreifen: Der Schnee läuft bis an den Umriss
        lieferung=Lieferung("hof/gatter-winter", 3, 520, "Gatter der Sonnenwiese, verschneit", rand=0,
                            schatten=gebaeudeschatten.FARBE["-winter"]),
        groesse=(1536, 640), vorlage=("gatter", 4),
        prompt="Winter version of this pasture fence with its gate: soft white snow lies in a thin, uneven layer on top of "
               "every rail, on the diagonal brace and as small caps on every post, drawn with fine blue-grey ink outlines "
               "and pale blue shading. Keep the fence itself exactly as it is, at exactly the same position and size, with "
               "the same posts, rails, gate and bold dark brown ink outlines. No snow on the ground, no ground, no shadow."),
}


def rohbild(name: str, seed: int) -> Path:
    return ORDNER / f"{name}-s{seed}.png"


def _auf_papier(schluessel: str) -> Path:
    """App-Bild als Referenz auf Papiergrund (Qwen sieht Durchsichtiges sonst schwarz)."""
    ziel = ORDNER / f"stil-{schluessel.replace('/', '-')}.png"
    bild = Image.open(APP_BILDER / f"{schluessel}.webp").convert("RGBA")
    papier = Image.new("RGB", (bild.width + 80, bild.height + 80), GRUENDE[0])
    papier.paste(bild, (40, 40), bild)
    papier.save(ziel)
    return ziel


def auftrag(b: Einzelbild) -> str:
    """Vollständiger Prompt: Bearbeitungen verweisen auf den Stil der Vorlage, Neues trägt den Stil-Satz selbst."""
    return transparent_huelle(f"{b.prompt} {VERWEIS}" if b.vorlage or b.stilbild else f"{SATZ['schaustueck']} {b.prompt}")


def erzeugen(name: str, seeds: list[int]) -> None:
    import qwen  # noqa: PLC0415
    b = BILDER[name]
    ORDNER.mkdir(parents=True, exist_ok=True)
    referenzen = [rohbild(*b.vorlage)] if b.vorlage else []
    if b.stilbild:
        referenzen.append(_auf_papier(b.stilbild))
    for seed in seeds:
        ziel = rohbild(name, seed)
        if ziel.exists():
            continue
        t = time.time()
        qwen.erzeugen(auftrag(b), ziel, breite=b.groesse[0], hoehe=b.groesse[1], seed=seed,
                      referenzen=referenzen)
        a = np.asarray(Image.open(ziel).convert("RGBA"))[..., 3]
        print(f"{ziel.name}: {time.time() - t:.0f} s, durchsichtig {(a == 0).mean():.0%}, voll {(a == 255).mean():.0%}", flush=True)


def bogen(name: str, seeds: list[int], hoehe: int = 520) -> Path:
    """Alle Seeds nebeneinander, oben auf hellem, unten auf dunklem Grund."""
    bilder = [Image.open(rohbild(name, s)).convert("RGBA") for s in seeds]
    bilder = [b.resize((round(b.width * hoehe / b.height), hoehe), Image.LANCZOS) for b in bilder]
    blatt = Image.new("RGB", (sum(b.width for b in bilder), hoehe * 2))
    for zeile, grund in enumerate(GRUENDE):
        blatt.paste(grund, (0, zeile * hoehe, blatt.width, (zeile + 1) * hoehe))
        x = 0
        for b in bilder:
            blatt.paste(b, (x, zeile * hoehe), b)
            x += b.width
    PROBEBILDER.mkdir(parents=True, exist_ok=True)
    ziel = PROBEBILDER / f"einzelbild-{name}.png"
    blatt.save(ziel)
    return ziel


def _rahmen(x: np.ndarray) -> tuple[int, int, int, int]:
    ys, xs = np.where(x[..., 3] >= 128)
    return int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1


def freigestellt(name: str) -> Image.Image:
    """Rohbild ohne hellen Saum, auf den Inhalt zugeschnitten. Qwen mischt am Rand Weiß ein; nur abzutragen fräße aber die
    Tuschekontur an. Deshalb nimmt der Randstreifen die dunkelste Farbe der Nachbarschaft an."""
    b = BILDER[name]
    assert b.lieferung
    x = np.asarray(Image.open(rohbild(name, b.lieferung.seed)).convert("RGBA"))
    form = x
    if b.lieferung.umriss_von:
        vorbild = b.lieferung.umriss_von
        form = np.asarray(Image.open(rohbild(vorbild, BILDER[vorbild].lieferung.seed)).convert("RGBA"))
        ziel, eigen = _rahmen(form), _rahmen(x)
        gelegt = Image.new("RGBA", (form.shape[1], form.shape[0]))
        gelegt.paste(Image.fromarray(x).crop(eigen).resize((ziel[2] - ziel[0], ziel[3] - ziel[1]), Image.LANCZOS), ziel[:2])
        x = np.asarray(gelegt)
    fest = form[..., 3] >= 200
    kern = ndimage.binary_erosion(fest, iterations=SAUM)
    alpha = ndimage.gaussian_filter(kern.astype(np.float32), 0.8)
    # Farbe nur aus sicherem Inneren (auch beim übernommenen Umriss nie aus dem Leeren)
    sicher = kern & (ndimage.minimum_filter(x[..., 3], 3) >= 200)
    _, (zy, zx) = ndimage.distance_transform_edt(~sicher, return_indices=True)
    farbe = x[..., :3][zy, zx]
    # Randstreifen: dunkelste Farbe der Umgebung, damit die Tuschekontur auch dort schließt, wo der helle Saum lag
    h, w = kern.shape
    hell = np.where(sicher, farbe.astype(np.int32).sum(-1), 9999)
    r = b.lieferung.rand
    versatz = [(dy, dx) for dy in range(-r, r + 1) for dx in range(-r, r + 1) if dy * dy + dx * dx <= r * r]
    beste, dunkel = hell.copy(), farbe.copy()
    for dy, dx in versatz:
        vy, vx = np.clip(np.arange(h) + dy, 0, h - 1)[:, None], np.clip(np.arange(w) + dx, 0, w - 1)[None]
        besser = hell[vy, vx] < beste
        beste, dunkel = np.where(besser, hell[vy, vx], beste), np.where(besser[..., None], farbe[vy, vx], dunkel)
    streifen = ~ndimage.binary_erosion(kern, iterations=r - 1) if r > 1 else np.zeros_like(kern)
    rgba = np.dstack([np.where(streifen[..., None], dunkel, farbe), (alpha * 255).round().astype(np.uint8)])
    rgba[..., :3] = (rgba[..., :3] * np.array(b.lieferung.ton)).round()
    x0, y0, x1, y1 = _rahmen(rgba)
    return Image.fromarray(rgba[max(0, y0 - 2):y1 + 2, max(0, x0 - 2):x1 + 2])


def zaunschatten(bild: Image.Image, farbe: tuple[float, float, float]) -> tuple[Image.Image, list[int]]:
    """Schatten eines schmalen, stehenden Bildteils auf der Übersicht: die Silhouette um den Fuß nach rechts unten auf den
    Boden geklappt (Licht von links oben, wie bei den Gebäuden). Rückgabe: Faktorbild und Versatz zum Objektbild."""
    a = np.asarray(bild.getchannel("A"), np.float32) / 255
    h, w = a.shape
    seite, tief = round(h * SCHATTEN[0]) + 12, round(h * SCHATTEN[1]) + 12
    feld = np.zeros((h + tief, w + seite), np.float32)
    # Fuß je Spalte aus der geglätteten Unterkante: Das Gatter steht etwas schräg im Bild
    unten = np.where(a.max(0) > 0.5, h - 1 - np.argmax(a[::-1] > 0.5, axis=0), 0)
    fuss = ndimage.gaussian_filter1d(ndimage.maximum_filter1d(unten, 121).astype(np.float32), 30)
    ys, xs = np.where(a > 0.5)
    hoch = np.maximum(0, fuss[xs] - ys)
    feld[(fuss[xs] - 2 + hoch * SCHATTEN[1]).astype(int), (xs + hoch * SCHATTEN[0]).astype(int)] = 1
    d = np.clip(ndimage.gaussian_filter(ndimage.grey_closing(feld, 3), 1.6) * 0.9, 0, 1)[..., None]
    faktor = 1 - d * (1 - np.asarray(farbe, np.float32))
    belegt = (faktor < 0.99).any(axis=2)
    zeilen, spalten = np.where(belegt.any(1))[0], np.where(belegt.any(0))[0]
    y0, x0 = int(zeilen[0]), int(spalten[0])
    return faktor_bild(faktor[y0:zeilen[-1] + 1, x0:spalten[-1] + 1]), [x0, y0]


def liefern(name: str) -> None:
    b = BILDER[name]
    if not b.lieferung:
        raise SystemExit(f"{name} ist nur eine Vorstufe")
    li = b.lieferung
    bild = freigestellt(name)
    roh_groesse = bild.size
    # Vormultipliziert verkleinern, sonst zieht die Farbe des Leeren in die Ränder
    bild = bild.convert("RGBa").resize((li.breite, round(li.breite * bild.height / bild.width)), Image.LANCZOS).convert("RGBA")
    ziel = APP_BILDER / f"{li.schluessel}.webp"
    bild.save(ziel, quality=GUETE, alpha_quality=95, method=6)
    herkunft_schreiben(ziel, {
        "art": "einzelbild", "schluessel": li.schluessel, "stil": "papier-federaquarell", "modell": "qwen_image_2.1_turbo_int8_convrot.safetensors",
        "werkzeug": WERKZEUG, "seed": li.seed, "vorlage": f"{b.vorlage[0]} s{b.vorlage[1]}" if b.vorlage else None, "stilbild": b.stilbild or None,
        "umriss_von": li.umriss_von or None, "ton": list(li.ton), "beschreibung": li.beschreibung, "prompt": auftrag(b),
        "datum": date.today().isoformat(), "groesse": list(bild.size), "zuschnitt_roh": list(roh_groesse)})
    versatz = None
    if li.schatten:
        schatten, versatz = zaunschatten(bild, li.schatten)
        schatten.save(APP_BILDER / f"{li.schluessel}-schatten.webp", quality=80, method=6)
    subprocess.run([sys.executable, "-I", str(WURZEL / "packages/app/werkzeuge/raumbilder.py"), f"--nur={li.schluessel}"], check=True,
                   stdout=subprocess.DEVNULL)
    manifest = json.loads((APP_BILDER / "manifest.json").read_text())
    manifest[li.schluessel]["quelle"] = f"{WERKZEUG}: {name} s{li.seed}"
    if versatz:
        # Mitte statt tiefster Pixel, damit Sommer und Winter am selben Fleck stehen
        manifest[li.schluessel] |= {"schattenVersatz": versatz, "fuss": [0.5, manifest[li.schluessel]["fuss"][1]]}
    if li.schluessel.startswith("minispiele/"):
        manifest[li.schluessel]["vorladen"] = "bedarf"
    (APP_BILDER / "manifest.json").write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n")
    print(f"{li.schluessel}: {bild.size}, {ziel.stat().st_size / 1024:.0f} KB")


def main() -> None:
    if len(sys.argv) < 3:
        raise SystemExit(__doc__)
    befehl, name, *rest = sys.argv[1:]
    if befehl == "liefern":
        for n in (name, *rest):
            liefern(n)
        return
    seeds = next(([int(s) for s in r.split("=")[1].split(",")] for r in rest if r.startswith("--seeds=")), [1, 2, 3, 4])
    if befehl == "erzeugen":
        erzeugen(name, seeds)
    elif befehl == "bogen":
        print(bogen(name, seeds))
    else:
        raise SystemExit(__doc__)


if __name__ == "__main__":
    main()
