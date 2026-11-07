"""Ausgewählte Rohbilder für die Spike-Seite aufbereiten.

- Hintergründe: auf die Bühne 1600 × 900 skalieren und zuschneiden, als WebP speichern.
- Sprites: auf den Alpha-Umriss zuschneiden, verkleinern, als WebP mit Alpha speichern. Fußpunkt (unterster
  Punkt der Silhouette) und Breite der Standfläche werden aus dem Alphakanal bestimmt und stehen im Manifest
  assets/sprites.js (ES-Modul, damit die Seite auch ohne fetch auskommt).
- Drachen: aus assets/drachen/*.webp (drachen_exportieren.py) – nur das Manifest wird ergänzt.
- Ausgewählte Rohbilder werden als WebP (q 80) in roh/ behalten, die PNGs aller übrigen nach roh/verworfen/
  verschoben (nicht versioniert).

Aufruf: python3 -I prototypen/spikes/raumansicht/bilder_aufbereiten.py [--aufraeumen]
"""

from __future__ import annotations

import json
import shutil
import sys
from pathlib import Path

import numpy as np
from PIL import Image

HIER = Path(__file__).resolve().parent
ROH = HIER / "roh"
VERWORFEN = ROH / "verworfen"
ASSETS = HIER / "assets"
BUEHNE = (1600, 900)

# Zielname: (Rohbild, Art, größte Kante in Pixeln)
#   Art: "hintergrund" (Bühne 1600 × 900) | "panorama" (Höhe 900, breiter) | "sprite" | "textur"
AUSWAHL: dict[str, tuple[str, str, int]] = {
    # Gestütsübersicht
    "hof/hof-sommer": ("hof-s2", "hintergrund", 0),
    "hof/hof-herbst": ("hof-herbst-s1", "hintergrund", 0),
    "hof/hof-winter": ("hof-winter-s1", "hintergrund", 0),
    "hof/stall-1": ("stall-1-s2", "sprite", 520),
    "hof/stall-2": ("stall-2-ref-s1", "sprite", 560),
    "hof/stall-2-winter": ("stall-2-winter-v2-s3", "sprite", 560),
    "hof/stall-3": ("stall-3-ref2-s3", "sprite", 640),
    "hof/stall-3-winter": ("stall-3-winter-v2-s1", "sprite", 640),
    "hof/stall-1-winter": ("stall-1-winter-s1", "sprite", 520),
    "hof/labor-1": ("labor-1-s1", "sprite", 520),
    "hof/labor-2": ("labor-2-ref-s1", "sprite", 600),
    "hof/labor-2-winter": ("labor-2-winter-v2-s3", "sprite", 600),
    "hof/labor-1-winter": ("labor-1-winter-v2-s3", "sprite", 520),
    "hof/bruthaus-1": ("bruthaus-s1", "sprite", 520),
    "hof/bruthaus-1-winter": ("bruthaus-winter-v2-s3", "sprite", 520),
    "hof/kontor-1": ("kontor-s1", "sprite", 520),
    "hof/kontor-1-winter": ("kontor-winter-v2-s3", "sprite", 520),
    "hof/bauplatz": ("bauplatz-v2-s2", "sprite", 300),
    # Labor
    "labor/labor-1": ("labor-innen-s2", "hintergrund", 0),
    "labor/labor-2": ("labor-innen-2-s1", "hintergrund", 0),
    "labor/messstand": ("messstand-s1", "sprite", 460),
    "labor/schierlampe": ("schierlampe-s1", "sprite", 360),
    "labor/pigmentprisma": ("pigmentprisma-s1", "sprite", 380),
    "labor/musterlinse": ("musterlinse-s1", "sprite", 380),
    "labor/abakus": ("abakus-s1", "sprite", 360),
    "labor/kartentisch": ("kartentisch-s1", "sprite", 480),
    "labor/tieraerztin": ("tieraerztin-s1", "sprite", 640),
    "labor/farbkundler": ("farbkundler-s1", "sprite", 640),
    # Nachauftrag, Verfahren B: neue Sprites mit dem Blickwinkel der Tische (Kamera-Baustein v3)
    "labor/neu-schierlampe": ("neu2-schierlampe-s2", "sprite", 360),
    "labor/neu-pigmentprisma": ("neu2-pigmentprisma-s2", "sprite", 380),
    "labor/neu-musterlinse": ("neu2-musterlinse-s2", "sprite", 380),
    "labor/neu-abakus": ("neu2-abakus-s1", "sprite", 360),
    "labor/neu-messstand": ("neu2-messstand-s2", "sprite", 460),
    "labor/neu-kartentisch": ("neu2-kartentisch-s1", "sprite", 480),
    "labor/neu-tieraerztin": ("neu2-tieraerztin-s1", "sprite", 640),
    "labor/neu-farbkundler": ("neu2-farbkundler-s1", "sprite", 640),
    # Stall
    "stall/stall-1": ("stall-innen-1-v2-s2", "hintergrund", 0),
    "stall/stall-2": ("stall-innen-2-s1", "hintergrund", 0),
    "stall/stall-3": ("stall-innen-3-pano-s3", "panorama", 0),
    "stall/trog-leer": ("trog-leer-ref-s1", "sprite", 340),
    "stall/trog-hammel": ("trog-hammel-s2", "sprite", 340),
    "stall/trog-fisch": ("trog-fisch-ref-s1", "sprite", 340),
    "stall/trog-kohle": ("trog-kohle-ref-s1", "sprite", 340),
    "stall/trog-beeren": ("trog-beeren-ref-s1", "sprite", 340),
    "stall/trog-erz": ("trog-erz-ref-s1", "sprite", 340),
    # Rahmen und Fenster
    "ui/ecke": ("ecke-s1", "sprite", 200),
    "ui/holz": ("holz-v2-s1", "textur", 512),
    "ui/pergament": ("pergament-v2-s1", "textur", 600),
}


# Rohbilder, die nicht selbst aufbereitet werden, aber als Referenz für Bearbeitungen dienen
BEHALTEN = {"tischblick"}


def rohpfad(name: str) -> Path:
    for p in (ROH / f"{name}.png", ROH / f"{name}.webp", VERWORFEN / f"{name}.png"):
        if p.exists():
            return p
    raise FileNotFoundError(name)


def standflaeche(alpha: np.ndarray) -> dict:
    """Fußpunkt (u, v), Breite der Standfläche (u0, u1) und Schwerpunkt aus dem Alphakanal, normiert."""
    h, w = alpha.shape
    deckend = alpha > 128
    zeilen = np.where(deckend.any(axis=1))[0]
    unten = zeilen.max()
    band = deckend[max(0, unten - int(h * 0.12)):unten + 1]
    spalten = np.where(band.any(axis=0))[0]
    unterste = np.where(deckend[max(0, unten - 3):unten + 1].any(axis=0))[0]
    gewicht = alpha.astype(float)
    schwerpunkt = [round(float((gewicht.sum(axis=0) * np.arange(w)).sum() / gewicht.sum()) / w, 4),
                   round(float((gewicht.sum(axis=1) * np.arange(h)).sum() / gewicht.sum()) / h, 4)]
    return {"fuss": [round(float(unterste.mean()) / w, 4), round((unten + 1) / h, 4)],
            "stand": [round(spalten.min() / w, 4), round((spalten.max() + 1) / w, 4)], "schwerpunkt": schwerpunkt}


def hintergrund(quelle: Path, ziel: Path, panorama: bool = False) -> dict:
    """Auf Bühnenhöhe skalieren; ohne Panorama zusätzlich mittig auf 1600 Pixel Breite zuschneiden."""
    bild = Image.open(quelle).convert("RGB")
    f = BUEHNE[1] / bild.height if panorama else max(BUEHNE[0] / bild.width, BUEHNE[1] / bild.height)
    bild = bild.resize((round(bild.width * f), round(bild.height * f)), Image.LANCZOS)
    breite = bild.width if panorama else BUEHNE[0]
    x0, y0 = (bild.width - breite) // 2, (bild.height - BUEHNE[1]) // 2
    bild = bild.crop((x0, y0, x0 + breite, y0 + BUEHNE[1]))
    bild.save(ziel, quality=80, method=6)
    return {"breite": breite, "hoehe": BUEHNE[1]}


def sprite(quelle: Path, ziel: Path, kante: int) -> dict:
    bild = Image.open(quelle).convert("RGBA")
    a = np.array(bild)[..., 3]
    # transparente Pixel enthalten Farbmüll (Purpur) – auf neutral setzen, damit Kantenfilter nichts einschleppen
    rgba = np.array(bild)
    rgba[a < 2] = 0
    bild = Image.fromarray(rgba)
    rahmen = Image.fromarray((a > 8).astype(np.uint8) * 255).getbbox()
    bild = bild.crop(rahmen)
    f = min(1.0, kante / max(bild.size))
    if f < 1:
        bild = bild.resize((round(bild.width * f), round(bild.height * f)), Image.LANCZOS)
    bild.save(ziel, quality=86, alpha_quality=90, method=6)
    return {"breite": bild.width, "hoehe": bild.height, **standflaeche(np.array(bild)[..., 3])}


def textur(quelle: Path, ziel: Path, kante: int) -> dict:
    bild = Image.open(quelle).convert("RGB").resize((kante, kante), Image.LANCZOS)
    bild.save(ziel, quality=82, method=6)
    return {"breite": kante, "hoehe": kante}


def main() -> None:
    manifest: dict[str, dict] = {}
    benutzt: set[str] = set()
    for name, (roh, art, kante) in AUSWAHL.items():
        try:
            quelle = rohpfad(roh)
        except FileNotFoundError:
            print(f"{name}: Rohbild {roh} fehlt – übersprungen")
            continue
        benutzt.add(roh)
        ziel = ASSETS / f"{name}.webp"
        ziel.parent.mkdir(parents=True, exist_ok=True)
        if art in ("hintergrund", "panorama"):
            info = hintergrund(quelle, ziel, panorama=art == "panorama")
        elif art == "textur":
            info = textur(quelle, ziel, kante)
        else:
            info = sprite(quelle, ziel, kante)
        manifest[name] = {"datei": f"assets/{name}.webp", "quelle": roh, **info}
        print(f"{name}: {info.get('breite')} × {info.get('hoehe')}  ← {roh}")

    # Drachen aus dem Renderer
    drachen = json.loads((ASSETS / "drachen" / "drachen.json").read_text())
    for kennung, meta in drachen.items():
        pfad = ASSETS / "drachen" / meta["datei"]
        a = np.array(Image.open(pfad).convert("RGBA"))[..., 3]
        manifest[f"drachen/{kennung}"] = {**meta, "datei": f"assets/drachen/{meta['datei']}", **standflaeche(a)}

    (ASSETS / "sprites.js").write_text(
        "// Erzeugt von bilder_aufbereiten.py – nicht von Hand bearbeiten.\n"
        "// fuss: unterster Punkt der Silhouette (u, v normiert), stand: Breite der Standfläche (u0, u1).\n"
        f"export const SPRITES = {json.dumps(manifest, indent=2, ensure_ascii=False)};\n")
    print(f"Manifest: {len(manifest)} Einträge")

    if "--aufraeumen" in sys.argv:
        VERWORFEN.mkdir(parents=True, exist_ok=True)
        for png in sorted(ROH.glob("*.png")):
            if png.stem in benutzt or png.stem in BEHALTEN:
                Image.open(png).save(png.with_suffix(".webp"), quality=80, alpha_quality=90, method=6)
                png.unlink()
            else:
                shutil.move(png, VERWORFEN / png.name)
                json_datei = png.with_suffix(".json")
                if json_datei.exists():
                    shutil.move(json_datei, VERWORFEN / json_datei.name)
        print("Aufgeräumt: ausgewählte Rohbilder als WebP behalten, übrige nach roh/verworfen/")


if __name__ == "__main__":
    main()
