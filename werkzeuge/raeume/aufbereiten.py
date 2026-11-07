"""Ausgewählte Rohbilder für den Export aufbereiten (Vorbild: Spike bilder_aufbereiten.py).

- Hintergründe: auf die Bühne 1600 × 900 skalieren und mittig zuschneiden; Panoramen auf Höhe 900. WebP q80.
- Sprites: Alpha bereinigen (Farbmüll unter transparenten Pixeln auf null, winzige Inseln entfernen), auf den
  Umriss zuschneiden, auf die Kantenlänge aus katalog.ZIELE verkleinern, WebP mit Alpha. Fußpunkt (unterster Punkt
  der Silhouette), Standfläche und Schwerpunkt kommen aus dem Alphakanal.
- Texturen: quadratisch verkleinert.
Ergebnis: export/<ziel>.webp und export/bilder.json (Manifest aller Bilder; Grundlage für raeume.py).

Mit --aufraeumen werden ausgewählte Rohbilder in roh/ als WebP (q72) behalten und die übrigen Seeds derselben
Ziele nach roh/verworfen/ verschoben (nicht versioniert). Ziele ohne Auswahl bleiben unangetastet.

Aufruf: python3 -I werkzeuge/raeume/aufbereiten.py [--aufraeumen] [--nur=praefix,…]
"""

from __future__ import annotations

import json
import shutil
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

sys.path.insert(0, str(Path(__file__).resolve().parent))
from bausteine import BUEHNE, EXPORT, ROH, VERWORFEN, auswahl_laden, rohpfad  # noqa: E402
from katalog import BILDER, ZIELE  # noqa: E402


def standflaeche(alpha: np.ndarray) -> dict:
    """Fußpunkt (u, v), Breite der Standfläche (u0, u1) und Schwerpunkt aus dem Alphakanal, normiert auf 0–1."""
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


def buehne_bild(bild: Image.Image, panorama: bool = False) -> Image.Image:
    """Auf Bühnenhöhe skalieren; ohne Panorama zusätzlich mittig auf 1600 px zuschneiden (wie insitu.buehne)."""
    bild = bild.convert("RGB")
    f = BUEHNE[1] / bild.height if panorama else max(BUEHNE[0] / bild.width, BUEHNE[1] / bild.height)
    bild = bild.resize((round(bild.width * f), round(bild.height * f)), Image.LANCZOS)
    breite = bild.width if panorama else BUEHNE[0]
    x0, y0 = (bild.width - breite) // 2, (bild.height - BUEHNE[1]) // 2
    return bild.crop((x0, y0, x0 + breite, y0 + BUEHNE[1]))


def hintergrund(quelle: Path, ziel: Path, panorama: bool = False) -> dict:
    bild = buehne_bild(Image.open(quelle), panorama)
    bild.save(ziel, quality=80, method=6)
    return {"breite": bild.width, "hoehe": bild.height}


def alpha_bereinigen(rgba: np.ndarray) -> np.ndarray:
    """Farbmüll unter (fast) transparenten Pixeln auf null, winzige lose Inseln (< 24 px) entfernen."""
    rgba = rgba.copy()
    a = rgba[..., 3]
    rgba[a < 3] = 0
    lab, n = ndimage.label(a > 24)
    if n > 1:
        groessen = ndimage.sum(np.ones_like(a), lab, range(1, n + 1))
        klein = np.isin(lab, [i + 1 for i, g in enumerate(groessen) if g < 24])
        # Saum der Inseln mitnehmen
        klein = ndimage.binary_dilation(klein, iterations=2) & (a < 200) | klein
        rgba[klein] = 0
    return rgba


def sprite(quelle: Path, ziel: Path, kante: int) -> dict:
    rgba = alpha_bereinigen(np.array(Image.open(quelle).convert("RGBA")))
    bild = Image.fromarray(rgba)
    rahmen = Image.fromarray((rgba[..., 3] > 8).astype(np.uint8) * 255).getbbox()
    bild = bild.crop(rahmen)
    f = min(1.0, kante / max(bild.size))
    if f < 1:
        bild = bild.resize((round(bild.width * f), round(bild.height * f)), Image.LANCZOS)
    # nach dem Skalieren erneut: Lanczos erzeugt Farbsäume in transparenten Pixeln
    bild = Image.fromarray(alpha_bereinigen(np.array(bild)))
    bild.save(ziel, quality=86, alpha_quality=90, method=6)
    return {"breite": bild.width, "hoehe": bild.height, **standflaeche(np.array(bild)[..., 3])}


def textur(quelle: Path, ziel: Path, kante: int) -> dict:
    bild = Image.open(quelle).convert("RGB").resize((kante, kante), Image.LANCZOS)
    bild.save(ziel, quality=82, method=6)
    return {"breite": kante, "hoehe": kante}


def main() -> None:
    nur = next((a.split("=", 1)[1].split(",") for a in sys.argv if a.startswith("--nur=")), [])
    auswahl = auswahl_laden()
    manifest_pfad = EXPORT / "bilder.json"
    manifest: dict[str, dict] = json.loads(manifest_pfad.read_text()) if manifest_pfad.exists() and nur else {}
    for ziel, stem in auswahl.items():
        if nur and not any(ziel.startswith(p) for p in nur):
            continue
        if ziel not in ZIELE:
            print(f"{ziel}: kein Eintrag in katalog.ZIELE – übersprungen")
            continue
        art, kante = ZIELE[ziel]
        try:
            quelle = rohpfad(stem)
        except FileNotFoundError:
            print(f"{ziel}: Rohbild {stem} fehlt – übersprungen")
            continue
        datei = EXPORT / f"{ziel}.webp"
        datei.parent.mkdir(parents=True, exist_ok=True)
        if art in ("hintergrund", "panorama"):
            info = hintergrund(quelle, datei, panorama=art == "panorama")
        elif art == "hintergrund-klein":   # Fensterausblick o. Ä.: deckend, 2 × Anzeigegröße
            bild = Image.open(quelle).convert("RGB").resize((472, 612), Image.LANCZOS)
            bild.save(datei, quality=82, method=6)
            info = {"breite": bild.width, "hoehe": bild.height}
        elif art == "textur":
            info = textur(quelle, datei, kante)
        else:
            info = sprite(quelle, datei, kante)
        manifest[ziel] = {"datei": f"{ziel}.webp", "art": art, "quelle": stem, **info,
                          "kb": round(datei.stat().st_size / 1024, 1)}
        print(f"{ziel}: {info['breite']} × {info['hoehe']}  ← {stem}  ({manifest[ziel]['kb']} KB)")
    EXPORT.mkdir(parents=True, exist_ok=True)
    manifest_pfad.write_text(json.dumps(dict(sorted(manifest.items())), indent=1, ensure_ascii=False))
    gesamt = sum(p.stat().st_size for p in EXPORT.rglob("*.webp"))
    print(f"Manifest: {len(manifest)} Bilder, Export gesamt {gesamt / 1e6:.1f} MB")
    if "--aufraeumen" in sys.argv:
        aufraeumen(auswahl)


def aufraeumen(auswahl: dict[str, str]) -> None:
    """Ausgewählte Rohbilder als WebP behalten, übrige Seeds derselben Ziele nach roh/verworfen/."""
    VERWORFEN.mkdir(parents=True, exist_ok=True)
    gewaehlt = {s for s in auswahl.values() if not s.startswith("spike:")}
    ziele_mit_auswahl = set(auswahl)
    # Rohbilder, die als Referenz einer Bearbeitung dienen, bleiben ebenfalls erhalten
    referenzen = set()
    for js in ROH.glob("*.json"):
        referenzen.update(json.loads(js.read_text()).get("referenzen", []))
    for png in sorted(ROH.glob("*.png")):
        name = png.stem.rsplit("-s", 1)[0]
        b = BILDER.get(name)
        if png.stem in gewaehlt or png.stem in referenzen:
            Image.open(png).save(png.with_suffix(".webp"), quality=72, alpha_quality=85, method=6)
            png.unlink()
        elif b is not None and b.ziel in ziele_mit_auswahl:
            shutil.move(png, VERWORFEN / png.name)
            js = png.with_suffix(".json")
            if js.exists():
                shutil.move(js, VERWORFEN / js.name)
    print("Aufgeräumt: Auswahl und Referenzen als WebP behalten, übrige Seeds nach roh/verworfen/")


if __name__ == "__main__":
    main()
