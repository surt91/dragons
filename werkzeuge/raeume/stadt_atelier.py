"""Stadt: Anbau des Ateliers der Malerin rechts neben dem Krämerladen (H4, 2026-12-06).

Verlängert die drei Jahreszeiten-Panoramen der Stadt (`stadt`, `stadt-herbst`, `stadt-winter`, bisher 2607 × 900) um
ANBAU px nach rechts auf 3163 × 900:
1. `erzeugen` baut den rechten Ausschnitt (x 1707..2607 + 556 px grau = 1456 × 900) für den Sommer an: der angeschnittene
   Krämerladen wird vervollständigt, daneben steht das Atelier der Malerin.
2. `jahreszeiten <sommer-seed>` überträgt den gewählten Sommer-Anbau in die Herbst- und Winter-Stimmung (Referenz:
   der gewählte Sommer-Ausschnitt + die echten linken 900 px von Herbst/Winter).
3. `liefern <sommer-seed> <herbst-seed> <winter-seed>` richtet jeweils den linken Bereich (Verbandshaus + Krämer)
   per Phasenkorrelation auf die Grundlage, setzt die Grundlage links der Naht (x 2560..2600) exakt ein, liefert alle
   drei Panoramen samt Herkunft in `packages/app/src/raeume/bilder/stadt/` und aktualisiert das Manifest.

Aufruf:
    python3 -I werkzeuge/raeume/stadt_atelier.py erzeugen [--seeds=3,4,5,6]
    python3 -I werkzeuge/raeume/stadt_atelier.py jahreszeiten <sommer-seed> [--seeds=3,4]
    python3 -I werkzeuge/raeume/stadt_atelier.py liefern <sommer-seed> <herbst-seed> <winter-seed>
"""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

HIER = Path(__file__).resolve().parent
sys.path.insert(0, str(HIER))
sys.path.insert(0, str(HIER.parent / "comfyui"))
from bausteine import PAPIER, PROBEBILDER, VERWEIS, WURZEL, herkunft_schreiben  # noqa: E402
import qwen  # noqa: E402

APP_BILDER = WURZEL / "packages" / "app" / "src" / "raeume" / "bilder"
ORDNER = PAPIER / "anbauen" / "stadt-atelier"
BASIS_B = 2607
AUSSCHNITT_X0 = 1707
ANBAU = 556
NEU_B = BASIS_B + ANBAU          # 3163
FENSTER_B = NEU_B - AUSSCHNITT_X0  # 1456 (Vielfaches von 16)
HOEHE = 900
NAHT_X0 = 2560
NAHT_X1 = 2600

PROMPT_SOMMER = (
    "This picture shows the right end of a picturesque village market square on the left (a classical stone guild hall "
    "and the left half of a half-timbered general store), with a plain grey empty area on the right. Extend the picture "
    "seamlessly into the grey area so the village square continues naturally to the right at the exact same scale, "
    "perspective, horizon line, lighting and drawing technique; the grey area disappears completely. Keep the left part "
    "up to the general store exactly as it is. Finish the right half of the half-timbered general store neatly, and "
    "directly beside it to the right draw a charming painter's studio house (Atelier) in the same rustic half-timbered "
    "style and height: warm cream plaster walls with dark oak timber framing, a steeply pitched clay-tiled roof with "
    "a large north-facing studio skylight window, a wooden arched front door with a small flower pot beside it, and a "
    "large ground-floor window displaying a wooden easel and framed paintings inside; above the door hangs a small "
    "wrought-iron bracket with a tiny carved wooden palette sign. The cobblestone square continues straight and level "
    "in front, with lush green summer trees and a soft pale blue sky behind the roofs. No people, no animals, no text, "
    "no letters, no numbers. " + VERWEIS
)

PROMPT_ZEIT = {
    "herbst": (
        "Image 1 shows the right end of a village market square in autumn (golden-orange and rust-brown autumn trees, "
        "warm autumn light, fallen leaves on the cobblestones) with a plain grey area on the right. Image 2 shows the "
        "exact same village square already extended with the finished general store and the painter's studio house "
        "beside it, but in summer. Paint the complete scene of Image 2 in the exact autumn season, colours and light "
        "of Image 1: keep every building, roof, window, door, cobblestone and position from Image 2 identical, keep "
        "the left part identical to Image 1, and turn the trees behind the painter's studio into golden-orange and "
        "ochre autumn foliage with a few fallen leaves on the cobblestones and warm autumn sunlight. No people, no "
        "animals, no text. " + VERWEIS
    ),
    "winter": (
        "Image 1 shows the right end of a village market square in winter (snow on the roofs and cobblestones, bare "
        "snow-dusted trees, crisp pale winter sky) with a plain grey area on the right. Image 2 shows the exact same "
        "village square already extended with the finished general store and the painter's studio house beside it, but "
        "in summer. Paint the complete scene of Image 2 in the exact winter season, colours and light of Image 1: keep "
        "every building, roof, window, door, cobblestone and position from Image 2 identical, keep the left part "
        "identical to Image 1, and cover the roofs of the general store and painter's studio with snow, snow patches "
        "on the cobblestones, bare winter trees and pale winter sky behind. No people, no animals, no text. " + VERWEIS
    ),
}


def _basis(schluessel: str) -> Image.Image:
    ORDNER.mkdir(parents=True, exist_ok=True)
    name = schluessel.split("/")[-1]
    kopie = ORDNER / f"basis-{name}.webp"
    if not kopie.exists():
        im = Image.open(APP_BILDER / f"{schluessel}.webp").convert("RGB")
        if im.size != (BASIS_B, HOEHE):
            raise SystemExit(f"{schluessel}: erwartet {BASIS_B}x{HOEHE}, ist {im.size}")
        im.save(kopie, lossless=True)
    return Image.open(kopie).convert("RGB")


def _leinwand(basis: Image.Image) -> Image.Image:
    im = Image.new("RGB", (FENSTER_B, HOEHE), (185, 185, 185))
    im.paste(basis.crop((AUSSCHNITT_X0, 0, BASIS_B, HOEHE)), (0, 0))
    return im


def _versatz(a: np.ndarray, b: np.ndarray) -> tuple[int, int]:
    fa, fb = np.fft.fft2(a - a.mean()), np.fft.fft2(b - b.mean())
    r = fa * np.conj(fb)
    korr = np.abs(np.fft.ifft2(r / (np.abs(r) + 1e-9)))
    dy, dx = np.unravel_index(np.argmax(korr), korr.shape)
    h, w = a.shape
    return (dy - h if dy > h // 2 else dy), (dx - w if dx > w // 2 else dx)


def _zusammensetzen(basis: Image.Image, roh_pfad: Path) -> Image.Image:
    neu = Image.open(roh_pfad).convert("RGB").resize((FENSTER_B, HOEHE), Image.LANCZOS)
    grau = lambda im: np.asarray(im.convert("L"), np.float32)  # noqa: E731
    # Ausrichten an Verbandshaus + linkem Krämer (x 1800..2500 -> lokal 93..793)
    dy, dx = _versatz(
        grau(basis.crop((1800, 50, 2500, 850))),
        grau(neu.crop((1800 - AUSSCHNITT_X0, 50, 2500 - AUSSCHNITT_X0, 850))),
    )
    neu_a = ndimage.shift(np.asarray(neu, np.float32), (dy, dx, 0), order=1, mode="nearest")
    aus = np.zeros((HOEHE, NEU_B, 3), np.float32)
    aus[:, :BASIS_B] = np.asarray(basis, np.float32)
    aus[:, AUSSCHNITT_X0:] = neu_a
    # Grundlage links von NAHT_X1 exakt einsetzen, über 40 px weich blenden
    aus[:, :NAHT_X0] = np.asarray(basis, np.float32)[:, :NAHT_X0]
    w = np.linspace(1.0, 0.0, NAHT_X1 - NAHT_X0)[None, :, None]
    aus[:, NAHT_X0:NAHT_X1] = (
        np.asarray(basis, np.float32)[:, NAHT_X0:NAHT_X1] * w
        + neu_a[:, NAHT_X0 - AUSSCHNITT_X0:NAHT_X1 - AUSSCHNITT_X0] * (1.0 - w)
    )
    return Image.fromarray(aus.clip(0, 255).astype(np.uint8))


def erzeugen(seeds: list[int]) -> None:
    basis = _basis("stadt/stadt")
    ref = ORDNER / "leinwand-sommer.png"
    _leinwand(basis).save(ref)
    for s in seeds:
        ziel = ORDNER / f"sommer-s{s}.png"
        if not ziel.exists():
            d = qwen.erzeugen(PROMPT_SOMMER, ziel, breite=FENSTER_B, hoehe=HOEHE, seed=s, turbo=True, referenzen=[ref])
            print(f"sommer-s{s}: {d:.1f} s", flush=True)
    # Kontaktbogen der rechten Hälfte (x 1900..3163)
    tiles = []
    for s in seeds:
        comp = _zusammensetzen(basis, ORDNER / f"sommer-s{s}.png").crop((1900, 0, NEU_B, HOEHE))
        dr = ImageDraw.Draw(comp)
        dr.rectangle([0, 0, 140, 32], fill=(0, 0, 0))
        dr.text((8, 8), f"sommer s{s}", fill=(255, 255, 255))
        tiles.append(comp)
    out = Image.new("RGB", (tiles[0].width * 2, tiles[0].height * ((len(tiles) + 1) // 2)))
    for i, t in enumerate(tiles):
        out.paste(t, ((i % 2) * t.width, (i // 2) * t.height))
    out.thumbnail((1800, 1400))
    bogen = PROBEBILDER / "stadt-atelier-sommer.jpg"
    bogen.parent.mkdir(parents=True, exist_ok=True)
    out.save(bogen, quality=88)
    print(f"Bogen: {bogen}")


def jahreszeiten(sommer_seed: int, seeds: list[int]) -> None:
    sommer_basis = _basis("stadt/stadt")
    sommer_fertig = _zusammensetzen(sommer_basis, ORDNER / f"sommer-s{sommer_seed}.png")
    sommer_ref = ORDNER / f"sommer-s{sommer_seed}-ausschnitt.png"
    sommer_fertig.crop((AUSSCHNITT_X0, 0, NEU_B, HOEHE)).save(sommer_ref)

    tiles = []
    for zeit in ("herbst", "winter"):
        basis = _basis(f"stadt/stadt-{zeit}")
        ref = ORDNER / f"leinwand-{zeit}.png"
        _leinwand(basis).save(ref)
        for s in seeds:
            ziel = ORDNER / f"{zeit}-s{s}.png"
            if not ziel.exists():
                d = qwen.erzeugen(PROMPT_ZEIT[zeit], ziel, breite=FENSTER_B, hoehe=HOEHE, seed=s, turbo=True,
                                  referenzen=[ref, sommer_ref])
                print(f"{zeit}-s{s}: {d:.1f} s", flush=True)
            comp = _zusammensetzen(basis, ziel).crop((1900, 0, NEU_B, HOEHE))
            dr = ImageDraw.Draw(comp)
            dr.rectangle([0, 0, 160, 32], fill=(0, 0, 0))
            dr.text((8, 8), f"{zeit} s{s}", fill=(255, 255, 255))
            tiles.append(comp)
    out = Image.new("RGB", (tiles[0].width * 2, tiles[0].height * ((len(tiles) + 1) // 2)))
    for i, t in enumerate(tiles):
        out.paste(t, ((i % 2) * t.width, (i // 2) * t.height))
    out.thumbnail((1800, 1400))
    bogen = PROBEBILDER / "stadt-atelier-jahreszeiten.jpg"
    out.save(bogen, quality=88)
    print(f"Bogen: {bogen}")


def liefern(sommer_seed: int, herbst_seed: int, winter_seed: int) -> None:
    wahl = [("stadt/stadt", "sommer", sommer_seed), ("stadt/stadt-herbst", "herbst", herbst_seed),
            ("stadt/stadt-winter", "winter", winter_seed)]
    for schluessel, zeit, s in wahl:
        basis = _basis(schluessel)
        fertig = _zusammensetzen(basis, ORDNER / f"{zeit}-s{s}.png")
        ziel = APP_BILDER / f"{schluessel}.webp"
        fertig.save(ziel, quality=80, method=6)
        herkunft_schreiben(ziel, {
            "art": "anbau", "werkzeug": "werkzeuge/raeume/stadt_atelier.py",
            "schluessel": schluessel, "seed": s, "breite": NEU_B, "hoehe": HOEHE,
            "anbau_px": ANBAU, "naht": [NAHT_X0, NAHT_X1],
            "prompt": PROMPT_SOMMER if zeit == "sommer" else PROMPT_ZEIT[zeit],
        })
        print(f"geliefert: {schluessel} ({fertig.size}, {ziel.stat().st_size // 1024} KB)")
    subprocess.run([sys.executable, "-I", str(WURZEL / "packages/app/werkzeuge/raumbilder.py")], check=True)


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else ""
    seeds_arg = [int(x) for a in sys.argv[2:] if a.startswith("--seeds=") for x in a.split("=")[1].split(",")]
    pos = [a for a in sys.argv[2:] if not a.startswith("--")]
    if cmd == "erzeugen":
        erzeugen(seeds_arg or [3, 4, 5, 6])
    elif cmd == "jahreszeiten":
        jahreszeiten(int(pos[0]), seeds_arg or [3, 4])
    elif cmd == "liefern":
        liefern(int(pos[0]), int(pos[1]), int(pos[2]))
    else:
        raise SystemExit("Befehl: erzeugen | jahreszeiten <sommer-seed> | liefern <sommer> <herbst> <winter>")
