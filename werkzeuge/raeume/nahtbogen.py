"""Nahtbogen: legt bei jedem kachelbaren Bild den rechten an den linken Rand, so wie es im Spiel beim Scrollen steht.

Am einzelnen Bild sieht man eine offene Kachelnaht nicht. Der Bogen zeigt den Stoß jeweils genau in der Mitte (kleine
Marke am oberen Rand), transparente Bilder auf einem Karomuster. Kachelbar ist, was in seiner Herkunft „kachelbar“ nennt,
dazu dessen Winterfassung (`…-winter`).

Aufruf: python3 -I werkzeuge/raeume/nahtbogen.py [muster …]      # etwa: 'minispiele/scharte-*'; ohne Muster alle
Ergebnis: werkzeuge/raeume/probebilder/naehte-<n>.jpg (nicht versioniert), auffällige Stöße zuerst.

Die Zahl hinter dem Namen ist der Sprung am Stoß im Verhältnis zu den stärksten Sprüngen im Bild selbst. Sie sortiert nur
vor: Eine gerade Felskante hatte 0,7 und lag damit hinter unauffälligen Bildern. Das Urteil braucht den Blick auf den Bogen.
"""

from __future__ import annotations

import sys
from fnmatch import fnmatch
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

HIER = Path(__file__).resolve().parent
sys.path.insert(0, str(HIER))
from bausteine import WURZEL  # noqa: E402
from kontaktbogen import karo  # noqa: E402

BILDER = WURZEL / "packages" / "app" / "src" / "raeume" / "bilder"
ZIEL = HIER / "probebilder"
HALB = 390            # so viele Bildpixel links und rechts des Stoßes
JE_BOGEN = 12         # zwei Spalten; mehr wird beim Ansehen zu klein
HOCH = 330            # höhere Bilder werden verkleinert


def kachelbare(muster: list[str]) -> list[str]:
    namen = []
    for pfad in sorted(BILDER.rglob("*.herkunft.json")):
        name = str(pfad.relative_to(BILDER)).removesuffix(".herkunft.json")
        haupt = pfad.with_name(pfad.name.replace("-winter.herkunft", ".herkunft"))
        if any("kachelbar" in p.read_text(encoding="utf-8") for p in {pfad, haupt} if p.exists()):
            if (BILDER / f"{name}.webp").exists() and (not muster or any(fnmatch(name, m) for m in muster)):
                namen.append(name)
    return namen


def sprung(bild: Image.Image) -> float:
    a = np.asarray(bild, np.float32)
    a = np.dstack([a[..., :3] * a[..., 3:] / 255, a[..., 3]])
    innen = np.abs(np.diff(a, axis=1)).sum(-1).mean(0)
    return float(np.abs(a[:, 0] - a[:, -1]).sum(-1).mean() / max(np.percentile(innen, 99), 1e-3))


def stoss(bild: Image.Image) -> Image.Image:
    halb = min(HALB, bild.width // 2)
    paar = karo((2 * halb, bild.height))
    for x, teil in ((0, bild.crop((bild.width - halb, 0, bild.width, bild.height))), (halb, bild.crop((0, 0, halb, bild.height)))):
        paar.alpha_composite(teil, (x, 0))
    if paar.height > HOCH:
        paar = paar.resize((round(paar.width * HOCH / paar.height), HOCH), Image.LANCZOS)
    return paar


def main() -> None:
    muster = sys.argv[1:]
    bilder = {n: Image.open(BILDER / f"{n}.webp").convert("RGBA") for n in kachelbare(muster)}
    if not bilder:
        raise SystemExit(f"Kein kachelbares Bild zu {' '.join(muster) or 'allen Mustern'}")
    folge = sorted(((sprung(b), n) for n, b in bilder.items()), reverse=True)
    ZIEL.mkdir(exist_ok=True)
    for alt in ZIEL.glob("naehte-*.jpg"):
        alt.unlink()
    for nr, start in enumerate(range(0, len(folge), JE_BOGEN), 1):
        teil = [(f"{n}  {s:.2f}", stoss(bilder[n])) for s, n in folge[start:start + JE_BOGEN]]
        zeilen = [teil[i:i + 2] for i in range(0, len(teil), 2)]
        hoehen = [max(b.height for _, b in z) + 24 for z in zeilen]
        bogen = Image.new("RGB", (4 * HALB + 10, sum(hoehen)), "white")
        stift = ImageDraw.Draw(bogen)
        y = 0
        for zeile, hoehe in zip(zeilen, hoehen):
            for spalte, (titel, b) in enumerate(zeile):
                x = spalte * (2 * HALB + 10)
                stift.text((x + 2, y + 2), titel, fill="black")
                stift.line([(x + b.width // 2, y + 12), (x + b.width // 2, y + 18)], fill="red", width=2)
                bogen.paste(b.convert("RGB"), (x, y + 19))
            y += hoehe
        pfad = ZIEL / f"naehte-{nr}.jpg"
        bogen.save(pfad, quality=90)
        print(pfad)
    print(f"{len(folge)} Bilder")


if __name__ == "__main__":
    main()
