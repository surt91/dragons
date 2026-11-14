"""Spike „Kiefergelenk“: das Maulinnere vom lokalen Bildserver zeichnen lassen und als zwei Teile ablegen.

Aus dem Projektwurzelverzeichnis (nach teilen.py):
    python3 -I prototypen/spikes/kiefergelenk/maulinneres.py [--fassung fest|grau] [--seeds 3,4,5] [--waehle 4] [--frisch]
    python3 -I prototypen/spikes/kiefergelenk/maulinneres.py rueckfall [--seeds 3,4,5]

Verfahren (Maulinneres):
1. Den Kopf aus den geteilten Teilen mit 25° geöffnetem Kiefer zusammensetzen (Kehle, gedrehter Unterkiefer,
   Oberkopf) und den Spalt zwischen Ober- und Unterlippe – den Keil zwischen Maullinie P und ihrer Drehung R25(P) –
   mit flachem Grau füllen.
2. Das Bild mit Qwen-Image-Bearbeitung (Turbo) umzeichnen lassen: „zeichne das Innere des offenen Mauls“.
3. Aus dem Ergebnis nur den Keil nehmen (um ein paar Pixel erweitert, damit er unter die Lippen reicht) und in zwei
   Teile schneiden: `maul-oben` (Rachen und Gaumen, 0 … 14°, hängt am Oberkopf) und `maul-unten` (Zunge und untere
   Zähne, 11 … 25°, hängt am Kiefer und wird dafür um −25° in die Ruhelage zurückgedreht). Bei kleinerem Winkel liegt
   `maul-unten` über `maul-oben`, was über den Keil hinausragt, deckt der Oberkopf; vorn schneidet die Bühne am Keil ab.
   Wo das Modell vorn zwischen den Zahnreihen Hintergrund stehen lässt (Luft vor dem Maul), wird das Teil durchsichtig.

Rohbilder und Bögen liegen in aufnahmen/ (nicht im Repo), die beiden Teile mit Herkunft in teile/.

`rueckfall`: der Rückfall ohne Gelenk – der ganze Kopf vom Bildserver mit offenem Maul neu gezeichnet (wie das
geschlossene Auge ein zweites Kopfbild). Nur zum Vergleich in aufnahmen/, nicht im Repo.
"""

from __future__ import annotations

import json
import math
import sys
import tempfile
import time
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

HIER = Path(__file__).resolve().parent
WURZEL = HIER.parents[2]
sys.path.insert(0, str(HIER))
sys.path.insert(0, str(WURZEL / "werkzeuge" / "comfyui"))
import qwen  # noqa: E402
import teilen  # noqa: E402

KOPF = "kopf-kraeftig"
WINKEL = 25.0
GRAU = 205            # Grund wie in teile_umzeichnen.py
ROH = HIER / "aufnahmen" / "roh"
ERWEITERN = 6         # Pixel, um die die Teile des Maulinneren unter die Lippen reichen
TEILUNG = (14.0, 11.0)  # maul-oben reicht bis 14°, maul-unten ab 11° (Überlappung gegen eine Fuge)

# Fassungen der Vorlage: Füllung des Spalts und Prompt. „grau“ war der erste Versuch: Das Modell zeichnete ein
# schönes Maul, setzte den Unterkiefer aber höher (etwa 15° statt 25°) – im Keil lag dann unten Hintergrund.
FASSUNGEN: dict[str, tuple[int, str]] = {
    "grau": (120, "This is a pen-and-ink drawing of a dragon head in strict side view with its jaws wide open; the inside of "
                  "the open mouth is still an empty flat grey area. Draw the inside of the open mouth in exactly the same "
                  "pen-and-ink technique with the same fine lines: the dark throat deep inside at the back, the ribbed roof "
                  "of the mouth under the upper jaw, a thick tongue lying in the lower jaw, a row of sharp pointed teeth "
                  "standing up along the edge of the lower jaw and a row of pointed teeth hanging down from the upper jaw. "
                  "Keep everything outside the mouth exactly as it is, same position, size and proportions. Neutral "
                  "grayscale only, no colour. The background stays plain light grey."),
    "fest": (40, "This is a pen-and-ink drawing of a dragon head in strict side view. Its lower jaw hangs wide open and "
                 "the open mouth is a dark area. Do not move, close or redraw the jaws: the upper jaw and the lower jaw "
                 "stay exactly where they are, the gap between them keeps exactly its shape and size. Only fill the dark "
                 "gap: inside it draw, in the same pen-and-ink technique with the same fine lines, the dark throat at "
                 "the back, a tongue lying along the lower jaw, a row of sharp teeth standing up along the edge of the "
                 "lower jaw and a row of teeth hanging down from the upper jaw. Neutral grayscale only, no colour. The "
                 "background stays plain light grey."),
    # Wie „fest“, aber als Inpainting: nur der Spalt (plus Rand) wird neu gerauscht (SetLatentNoiseMask), der Rest des
    # Bildes bleibt Vorlage. So kann das Modell den Kiefer nicht verschieben.
    "maske": (40, "This is a pen-and-ink drawing of a dragon head in strict side view with its lower jaw hanging wide "
                  "open. Draw the inside of the open mouth in exactly the same pen-and-ink technique with the same fine "
                  "lines: the dark throat at the back, the ribbed roof of the mouth, a tongue lying along the lower jaw, "
                  "a row of sharp teeth standing up along the edge of the lower jaw and a row of teeth hanging down "
                  "from the upper jaw. Neutral grayscale only, no colour."),
}
MASKIERT = {"maske"}


def fassung() -> str:
    return next((sys.argv[i + 1] for i, a in enumerate(sys.argv) if a == "--fassung"), "fest")


PROMPT_RUECKFALL = ("This is a pen-and-ink drawing of a dragon head in strict side view with its mouth closed. Redraw it "
                    "with the mouth wide open, as if roaring or breathing fire: the lower jaw swings down about 25 "
                    "degrees at the jaw joint below the cheek spikes, showing the dark throat, a tongue and rows of "
                    "sharp teeth in the upper and lower jaw. Everything else stays exactly the same: same head, eye, "
                    "horns, spikes, neck, same position, size and the same pen-and-ink technique. Neutral grayscale "
                    "only, no colour. The background stays plain light grey.")


def drehe(p: tuple[float, float], m: tuple[float, float], grad: float) -> tuple[float, float]:
    """Um m drehen; positiver Winkel = im Bild im Uhrzeigersinn (Kiefer öffnet nach unten)."""
    w = math.radians(grad)
    dx, dy = p[0] - m[0], p[1] - m[1]
    return (m[0] + dx * math.cos(w) - dy * math.sin(w), m[1] + dx * math.sin(w) + dy * math.cos(w))


def laden(name: str) -> Image.Image:
    return Image.open(teilen.ZIEL / f"{KOPF}-{name}.png").convert("LA").convert("RGBA")


def keil(maul: list, m: tuple, von: float, bis: float) -> list[tuple[float, float]]:
    return [drehe(p, m, von) for p in maul] + [drehe(p, m, bis) for p in reversed(maul)]


def maske(groesse: tuple[int, int], vieleck: list, erweitern: int = 0) -> Image.Image:
    m = Image.new("L", groesse, 0)
    d = ImageDraw.Draw(m)
    d.polygon(vieleck, fill=255)
    if erweitern:
        d.line(vieleck + [vieleck[0]], fill=255, width=2 * erweitern, joint="curve")
    return m


def offen(winkel: float, rand_unten: int) -> tuple[Image.Image, tuple, list]:
    """Kopf aus den Teilen mit geöffnetem Kiefer (RGBA, unten erweitert), Drehpunkt und Maullinie in Pixeln."""
    d = teilen.KOEPFE[KOPF]
    original = Image.open(teilen.TEILE / f"{KOPF}.png").convert("LA")
    grau = np.asarray(original.getchannel("L"), np.float64)
    alpha = np.asarray(original.getchannel("A"), np.float64) / 255
    maul = teilen.linie(grau, alpha, d["maullinie"])
    m = d["drehpunkt"]
    w, h = original.size
    bild = Image.new("RGBA", (w, h + rand_unten), (0, 0, 0, 0))
    gross = lambda t: (lambda c: (c.paste(t, (0, 0)), c)[1])(Image.new("RGBA", bild.size, (0, 0, 0, 0)))  # noqa: E731
    bild.alpha_composite(gross(laden("kehle")))
    kiefer = gross(laden("unterkiefer")).rotate(-winkel, resample=Image.BICUBIC, center=m)
    bild.alpha_composite(kiefer)
    bild.alpha_composite(gross(laden("oberkopf")))
    return bild, m, maul


def vorlage(bild: Image.Image, spalt: list) -> tuple[Path, tuple]:
    ab, ah, b, h = format_fuer(*bild.size)
    flach = Image.new("RGB", bild.size, (GRAU,) * 3)
    flach.paste(bild, (0, 0), bild)
    if spalt:
        hinten = maske(bild.size, spalt)
        flach.paste((FASSUNGEN[fassung()][0],) * 3, (0, 0), Image.composite(hinten, Image.new("L", bild.size, 0),
                                                       Image.eval(bild.getchannel("A"), lambda a: 255 - a)))
    arbeit = Image.new("RGB", (ab, ah), (GRAU,) * 3)
    x0, y0 = (ab - b) // 2, (ah - h) // 2
    arbeit.paste(flach.resize((b, h), Image.LANCZOS), (x0, y0))
    datei = Path(tempfile.gettempdir()) / f"kiefergelenk-vorlage-{len(spalt)}.png"
    arbeit.save(datei)
    return datei, (ab, ah, b, h, x0, y0)


def format_fuer(breite: int, hoehe: int, lang: int = 1344) -> tuple[int, int, int, int]:
    """Arbeitsgröße wie in teile_umzeichnen.py: längere Seite `lang`, Vielfache von 16."""
    f = lang / max(breite, hoehe)
    b, h = round(breite * f), round(hoehe * f)
    return -(-b // 16) * 16, -(-h // 16) * 16, b, h


def maskiert_erzeugen(prompt: str, ziel: Path, referenz: Path, maske_datei: Path, ab: int, ah: int, seed: int) -> float:
    """Bearbeitung wie qwen.erzeugen, aber nur unter der Maske neu gerauscht (Inpainting über SetLatentNoiseMask)."""
    namen = [qwen.comfy.bild_hochladen(referenz), qwen.comfy.bild_hochladen(maske_datei)]
    wf = qwen.workflow(prompt, ab, ah, seed, True, namen[:1])
    wf["maske_bild"] = {"class_type": "LoadImage", "inputs": {"image": namen[1]}}
    wf["maske"] = {"class_type": "ImageToMask", "inputs": {"image": ["maske_bild", 0], "channel": "red"}}
    wf["kodiert"] = {"class_type": "VAEEncode", "inputs": {"pixels": ["ref1", 0], "vae": ["vae", 0]}}
    wf["rauschmaske"] = {"class_type": "SetLatentNoiseMask", "inputs": {"samples": ["kodiert", 0], "mask": ["maske", 0]}}
    wf["sampler"]["inputs"]["latent_image"] = ["rauschmaske", 0]
    start = time.time()
    bilder = qwen.comfy.ausfuehren(wf)
    if not bilder:
        raise RuntimeError("Kein Bild zurückbekommen")
    ziel.write_bytes(bilder[0])
    return time.time() - start


def zeichnen(prompt: str, referenz: Path, fmt: tuple, ziel: Path, seed: int, maske_datei: Path | None = None) -> float:
    ab, ah = fmt[0], fmt[1]
    if ziel.exists() and "--frisch" not in sys.argv:
        return 0.0
    for versuch in range(4):                       # der Bildserver ist geteilt: Zeitüberschreitungen wiederholen
        try:
            if maske_datei is not None:
                return maskiert_erzeugen(prompt, ziel, referenz, maske_datei, ab, ah, seed)
            return qwen.erzeugen(prompt, ziel, breite=ab, hoehe=ah, seed=seed, turbo=True, referenzen=[referenz])
        except Exception as fehler:  # noqa: BLE001
            print(f"  Versuch {versuch + 1} fehlgeschlagen: {fehler}")
            if versuch == 3:
                raise
            time.sleep(15)
    return 0.0


def zurueck(roh: Path, fmt: tuple, groesse: tuple[int, int]) -> Image.Image:
    ab, ah, b, h, x0, y0 = fmt
    return Image.open(roh).convert("L").resize((ab, ah), Image.LANCZOS).crop((x0, y0, x0 + b, y0 + h)).resize(groesse, Image.LANCZOS)


def seeds() -> list[int]:
    for a in sys.argv:
        if a.startswith("--seeds"):
            return [int(s) for s in sys.argv[sys.argv.index(a) + 1].split(",")]
    return [3, 4, 5]


def bogen(bilder: list[tuple[str, Image.Image]], ziel: Path) -> None:
    w, h = bilder[0][1].size
    b = Image.new("RGB", (w * len(bilder), h + 24), (240, 236, 228))
    d = ImageDraw.Draw(b)
    for i, (titel, bild) in enumerate(bilder):
        b.paste(bild.convert("RGB"), (i * w, 24))
        d.text((i * w + 8, 6), titel, fill=(40, 30, 20))
    b.save(ziel)


def maulinneres() -> None:
    rand = 160
    bild, m, maul = offen(WINKEL, rand)
    spalt = keil(maul, m, 0, WINKEL)
    referenz, fmt = vorlage(bild, spalt)
    ab, ah, b, h, x0, y0 = fmt
    maske_datei = None
    if fassung() in MASKIERT:
        mk = Image.new("L", (ab, ah), 0)
        mk.paste(maske(bild.size, spalt, 3 * ERWEITERN).resize((b, h), Image.LANCZOS), (x0, y0))
        maske_datei = Path(tempfile.gettempdir()) / "kiefergelenk-maske.png"
        mk.convert("RGB").save(maske_datei)
    ROH.mkdir(parents=True, exist_ok=True)
    kandidaten = []
    for seed in seeds():
        roh = ROH / f"maulinneres-{fassung()}-s{seed}.png"
        dauer = zeichnen(FASSUNGEN[fassung()][1], referenz, fmt, roh, seed, maske_datei)
        print(f"Seed {seed}: {dauer:.1f} s")
        kandidaten.append((f"Seed {seed}", zurueck(roh, fmt, bild.size)))
    bogen([("Vorlage", zurueck(referenz, fmt, bild.size))] + kandidaten, HIER / "aufnahmen" / f"maulinneres-{fassung()}-kandidaten.png")
    waehle = next((int(sys.argv[i + 1]) for i, a in enumerate(sys.argv) if a == "--waehle"), None)
    if waehle is None:
        print("Kandidaten in aufnahmen/maulinneres-kandidaten.png; mit --waehle <seed> ablegen.")
        return
    grau = zurueck(ROH / f"maulinneres-{fassung()}-s{waehle}.png", fmt, bild.size)
    g = np.asarray(grau, np.float64)
    im_keil = np.asarray(maske(bild.size, spalt)) > 0
    # Luft: Das Modell lässt vorn zwischen den Zahnreihen Hintergrund stehen (der Blick geht dort am Maul vorbei).
    # Flaches Grau, das mit dem Hintergrund des ganzen Bildes zusammenhängt, wird durchsichtig.
    flach = np.abs(ndimage.median_filter(g, 5) - GRAU) < 9
    teile_, _ = ndimage.label(flach)
    luft = teile_ == teile_[-1, -1]
    luft = ndimage.binary_opening(luft, iterations=2)
    luft_weich = np.asarray(Image.fromarray((luft * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.0)), np.float64) / 255
    # Helligkeit wie die Teile: Papier → 245, Tinte → 10 (Perzentile im Keil, ohne Luft)
    lo, hi = np.percentile(g[im_keil & ~luft], [1, 99.5])
    g = np.clip((g - lo) / max(1.0, hi - lo), 0, 1) * 235 + 10
    grau = Image.fromarray(g.astype(np.uint8))
    w, h = Image.open(teilen.TEILE / f"{KOPF}.png").size
    herkunft = {
        "kopf": KOPF, "winkel": WINKEL, "werkzeug": "prototypen/spikes/kiefergelenk/maulinneres.py",
        "aufruf": f"python3 -I prototypen/spikes/kiefergelenk/maulinneres.py --fassung {fassung()} --seeds {waehle} --waehle {waehle}",
        "modell": qwen.MODELL_TURBO, "seed": waehle, "fassung": fassung(), "prompt": FASSUNGEN[fassung()][1], "arbeitsgroesse": list(fmt[:2]),
        "vorlage": f"Kopf aus teilen.py mit {WINKEL:g}° geöffnetem Kiefer, Spalt mit Grau {FASSUNGEN[fassung()][0]} gefüllt, Grund {GRAU}",
        "erweitert": ERWEITERN, "drehpunkt": [m[0] / w, m[1] / h],
    }
    for teil, (von, bis), zurueckdrehen in (("maul-oben", (0, TEILUNG[0]), 0.0), ("maul-unten", (TEILUNG[1], WINKEL), WINKEL)):
        mk = maske(bild.size, keil(maul, m, von, bis), ERWEITERN)
        mk = np.asarray(mk) & np.asarray(maske(bild.size, spalt, ERWEITERN))
        mk = Image.fromarray((mk * (1 - luft_weich)).astype(np.uint8))
        # Grau nur um das Teil herum behalten (wie in teilen.py), sonst wird die Datei groß
        nah = np.asarray(mk.filter(ImageFilter.MaxFilter(2 * 12 + 1))) > 0
        stueck = Image.merge("LA", [Image.fromarray(np.where(nah, np.asarray(grau), 0).astype(np.uint8)), mk])
        if zurueckdrehen:
            stueck = stueck.convert("RGBA").rotate(zurueckdrehen, resample=Image.BICUBIC, center=m).convert("LA")
        stueck = stueck.crop((0, 0, w, h))   # gleiche Maße wie der Kopf, Ruhelage
        stueck.save(teilen.ZIEL / f"{KOPF}-{teil}.png", optimize=True)
        (teilen.ZIEL / f"{KOPF}-{teil}.json").write_text(json.dumps(
            {**herkunft, "teil": teil, "keil_grad": [von, bis], "haengt_an": "unterkiefer" if zurueckdrehen else "oberkopf"},
            ensure_ascii=False, indent=1) + "\n")
    print("abgelegt:", f"{KOPF}-maul-oben.png, {KOPF}-maul-unten.png (Seed {waehle})")


def rueckfall() -> None:
    original = Image.open(teilen.TEILE / f"{KOPF}.png").convert("LA").convert("RGBA")
    rand = 160
    bild = Image.new("RGBA", (original.width, original.height + rand), (0, 0, 0, 0))
    bild.paste(original, (0, 0))
    referenz, fmt = vorlage(bild, [])
    ROH.mkdir(parents=True, exist_ok=True)
    kandidaten = [("Original", zurueck(referenz, fmt, bild.size))]
    for seed in seeds():
        roh = ROH / f"rueckfall-s{seed}.png"
        dauer = zeichnen(PROMPT_RUECKFALL, referenz, fmt, roh, seed)
        print(f"Seed {seed}: {dauer:.1f} s")
        kandidaten.append((f"Seed {seed}", zurueck(roh, fmt, bild.size)))
    bogen(kandidaten, HIER / "aufnahmen" / "rueckfall-kandidaten.png")
    (HIER / "aufnahmen" / "rueckfall.json").write_text(json.dumps(
        {"modell": qwen.MODELL_TURBO, "seeds": seeds(), "prompt": PROMPT_RUECKFALL, "arbeitsgroesse": list(fmt[:2])},
        ensure_ascii=False, indent=1) + "\n")


if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "rueckfall":
        rueckfall()
    else:
        maulinneres()
