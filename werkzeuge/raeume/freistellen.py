"""Freistellen per Schlüsselfarbe: gemeinsamer Baustein für Figuren (figuren_freistellen.py) und Schaustücke
(schaustuecke.py).

Ein Rohbild auf Papiergrund wird ein zweites Mal bearbeitet („alles außer dem Gegenstand in reinem Grün“); aus dem
Grün-Bild entsteht das Alpha, die Farben kommen aus dem Rohbild. Für grüne Gegenstände gibt es Magenta (wie
`insitu.SCHLUESSEL`). Das Grün-Bild entsteht in der Größe des Rohbilds (ein quadratisches Grün-Bild zu einem hohen
Rohbild schnitt beim Zurückskalieren die Arme ab). Löcher: Figuren werden ganz gefüllt, Pokale nur kleine Löcher –
sonst schließt sich der Raum zwischen Henkel und Kelch.
"""

from __future__ import annotations

import time
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

KEY = ("Keep the {was} exactly as {wer}, with all its parts, colours and lines. Paint everything else in the picture "
       "– the background, the paper, the ground and any shadow – in one flat, uniform pure {farbe} without any "
       "texture, lines or shading. Nothing else changes.")
# Schlüsselfarbe: Name im Prompt und Kanal-Ausdruck „wie sehr ist dieses Pixel Schlüssel“
SCHLUESSEL = {"gruen": "green colour (#00FF00)", "magenta": "magenta colour (#FF00FF)"}
LOECHER = ("alle", "klein")


def key_erzeugen(roh: Path, key: Path, was: str, wer: str = "it is", farbe: str = "gruen", seed: int = 3) -> dict:
    """Grün- bzw. Magenta-Bild zum Rohbild (gleiche Größe); nur, wenn es noch fehlt. Rückgabe: Prompt und Seed."""
    import qwen  # noqa: PLC0415
    prompt = KEY.format(was=was, wer=wer, farbe=SCHLUESSEL[farbe])
    breite, hoehe = Image.open(roh).size
    if not key.exists():
        for versuch in range(4):
            try:
                qwen.erzeugen(prompt, key, breite=breite, hoehe=hoehe, seed=seed, turbo=True, referenzen=[roh])
                break
            except Exception as fehler:  # noqa: BLE001 – GPU geteilt: Zeitüberschreitungen wiederholen
                print(f"  {key.name}: Versuch {versuch + 1}: {fehler}", flush=True)
                time.sleep(15)
        else:
            raise SystemExit("Bildserver antwortet nicht – abgebrochen")
    return {"prompt": prompt, "seed": seed, "farbe": farbe}


def alpha(roh_groesse: tuple[int, int], key: Path, farbe: str = "gruen", loecher: str = "alle") -> np.ndarray:
    """Alpha (0–1) aus dem Schlüsselbild: Abstand zur Schlüsselfarbe, nur die großen zusammenhängenden Teile, Löcher
    gefüllt (`alle`) oder nur kleine (`klein`: bis 150 px bzw. 0,3 % der Fläche), Saum leicht nach innen. `leinwand`:
    alle Löcher gefüllt und dort voll deckend, auch wo das Schlüsselbild sie grün malte (leere Leinwand eines
    Bilderrahmens, 2026-11-17; bei `alle` bliebe sie durchsichtig)."""
    k = np.asarray(Image.open(key).convert("RGB").resize(roh_groesse, Image.LANCZOS), np.float32)
    r, g, b = k[..., 0], k[..., 1], k[..., 2]
    schluessel = g - np.maximum(r, b) if farbe == "gruen" else np.minimum(r, b) - g
    a = np.clip((90 - schluessel) / 60, 0, 1)
    fest = a > 0.5
    lab, n = ndimage.label(fest)
    if n:
        fl = ndimage.sum(fest, lab, range(1, n + 1))
        fest = np.isin(lab, [i + 1 for i, f in enumerate(fl) if f >= 0.05 * fl.max()])
    if loecher in ("alle", "leinwand"):
        fest = ndimage.binary_fill_holes(fest)
    else:
        luecken = ndimage.binary_fill_holes(fest) & ~fest
        lab, n = ndimage.label(luecken)
        if n:
            fl = ndimage.sum(luecken, lab, range(1, n + 1))
            fest = fest | np.isin(lab, [i + 1 for i, f in enumerate(fl) if f <= max(150, 0.003 * fest.sum())])
    a = np.where(ndimage.binary_dilation(fest, iterations=1), np.maximum(a, fest * 1.0) if loecher in ("klein", "leinwand") else a, 0)
    return np.minimum(a, ndimage.grey_erosion(a, size=(3, 3)) * 0.5 + a * 0.5)


def freistellen(roh: Path, key: Path, farbe: str = "gruen", loecher: str = "alle") -> Image.Image:
    """Rohbild mit dem Alpha aus dem Schlüsselbild, auf den Umriss zugeschnitten (RGBA)."""
    bild = Image.open(roh).convert("RGB")
    a = alpha(bild.size, key, farbe, loecher)
    rgba = np.dstack([np.asarray(bild, np.float32), a * 255]).clip(0, 255).astype(np.uint8)
    frei = Image.fromarray(rgba)
    return frei.crop(Image.fromarray((a > 0.05).astype(np.uint8) * 255).getbbox())


def alpha_papier(bild: Image.Image, schwelle: float = 29, saum: int = 3) -> np.ndarray:
    """Alpha (0–1) ohne Bildserver für Bilder auf hellem, ruhigem Papiergrund (Nano-Banana-Porträts, H2 2026-12-07):
    Papierfarbe als Median des Randstreifens, Abstand jedes Pixels dazu (leicht geglättet, damit die Papierstruktur
    nicht zählt), nur die großen zusammenhängenden Teile, Löcher ganz gefüllt (die Lichter im Gesicht sind offenes
    Papier), Saum `saum` px nach innen und weich. Falle: Haarsträhnen, die Papier einschließen, behalten diese Inseln
    als hellen Hof – auf dem hellen Porträtrahmen unsichtbar, auf dunklem Grund nicht."""
    x = np.asarray(bild.convert("RGB"), np.float32)
    rand = np.concatenate([x[:20].reshape(-1, 3), x[-20:].reshape(-1, 3), x[:, :20].reshape(-1, 3), x[:, -20:].reshape(-1, 3)])
    abstand = ndimage.uniform_filter(np.sqrt(((x - np.median(rand, 0)) ** 2).sum(-1)), 5)
    fest = abstand > schwelle
    lab, n = ndimage.label(fest)
    if n:
        fl = ndimage.sum(fest, lab, range(1, n + 1))
        fest = np.isin(lab, [i + 1 for i, f in enumerate(fl) if f >= 0.05 * fl.max()])
    fest = ndimage.binary_erosion(ndimage.binary_fill_holes(fest), iterations=saum)
    return ndimage.gaussian_filter(fest.astype(np.float32), 1.5)


def papier_freistellen(roh: Path, blass: tuple[int, int] | None = None, rahmen: tuple[int, int, int, int] | None = None) -> Image.Image:
    """Rohbild auf Papiergrund mit `alpha_papier`, auf den Umriss zugeschnitten (RGBA). `blass` (Schwelle, ab Zeile) rettet blassen Stoff auf
    reinweißem Grund; darüber gilt die übliche Schwelle, sonst füllen sich die Lücken zwischen Haar und Blumen. `rahmen` ist ein fester
    Zuschnitt im Rohbild, damit Bildmaß und Kopflage eines gelieferten Porträts bleiben."""
    bild = Image.open(roh).convert("RGB")
    a = alpha_papier(bild)
    if blass:
        a[blass[1]:] = np.maximum(a, alpha_papier(bild, blass[0]))[blass[1]:]
    rgba = np.dstack([np.asarray(bild, np.float32), a * 255]).clip(0, 255).astype(np.uint8)
    return Image.fromarray(rgba).crop(rahmen or Image.fromarray((a > 0.05).astype(np.uint8) * 255).getbbox())


def aquarell_loesen(bild: Image.Image, rauschen: float = 9, tiefe: float = 0.035) -> Image.Image:
    """Papiergrund aus einer Aquarell-Vignette lösen, deren Ränder weich ins Papier auslaufen.

    Blasse Farbe am Rand wird durchscheinend (auf Papier gelegt ergibt sie wieder den gemalten Ton). Was vom Rand aus
    nicht über Papier erreichbar ist, wird nach innen hin deckend (`tiefe`: Anteil der Bildbreite), damit weiße Drachen
    weiß bleiben. Das Papier ist nicht gleichmäßig hell: Sein Ton wird als glatte Fläche an die freien Stellen angepasst.
    """
    c = np.asarray(bild.convert("RGB")).astype(float)
    h, w = c.shape[:2]
    y, x = np.mgrid[-1:1:h * 1j, -1:1:w * 1j]
    basis = np.stack([np.ones_like(x), x, y, x * x, x * y, y * y], axis=-1)
    saum = np.ones((h, w), bool)
    rand = max(4, w // 60)
    saum[rand:-rand, rand:-rand] = False
    frei = saum & (np.abs(c - np.median(c[saum], axis=0)).max(axis=2) < 2 * rauschen)
    for _ in range(4):
        faktoren, *_rest = np.linalg.lstsq(basis[frei], c[frei], rcond=None)
        papier = np.clip(basis @ faktoren, 1, 255)
        glatt = ndimage.gaussian_filter(c - papier, (1.5, 1.5, 0))
        nah = np.abs(glatt).max(axis=2) < rauschen
        marken, _anzahl = ndimage.label(nah)
        aussen = np.unique(marken[saum & nah])
        frei = np.isin(marken, aussen[aussen > 0])
    weg = np.clip(ndimage.distance_transform_edt(~frei) / (tiefe * w), 0, 1)
    innen = weg * weg * (3 - 2 * weg)
    # Kleinste Deckung, mit der sich der Ton aus Papier und einer Farbe mischen lässt; Papierkorn zählt nicht
    unterschied = np.clip((papier - c) / papier, 0, 1).max(axis=2)
    korn = np.clip(np.abs(glatt).max(axis=2) / rauschen - 0.5, 0, 1)
    a = np.maximum(unterschied * korn, innen)
    a[frei & (korn == 0)] = 0
    # Lose Spritzer abseits des Motivs (Farbtupfer, Signaturreste) gehören zum Papier
    marken, anzahl = ndimage.label(ndimage.binary_dilation(a > 0.03, iterations=2))
    flaechen = ndimage.sum_labels(a > 0.03, marken, np.arange(anzahl + 1))
    a[(flaechen < 0.0004 * w * h)[marken]] = 0
    farbe = np.where(a[..., None] > 0.004, papier + (c - papier) / np.maximum(a, 0.004)[..., None], papier)
    return Image.fromarray(np.dstack([np.clip(farbe, 0, 255), a * 255]).round().astype(np.uint8), "RGBA")


def auf_motiv(bild: Image.Image, groesse: tuple[int, int], luft: float = 0.01) -> Image.Image:
    """Freigestelltes Bild auf sein Motiv zuschneiden, im Seitenverhältnis von `groesse`."""
    maske = ndimage.binary_opening(np.asarray(bild)[..., 3] > 20, iterations=2)
    zeilen, spalten = np.where(maske.any(axis=1))[0], np.where(maske.any(axis=0))[0]
    x0, x1, y0, y1 = spalten[0], spalten[-1] + 1, zeilen[0], zeilen[-1] + 1
    breite = max(x1 - x0, (y1 - y0) * groesse[0] / groesse[1]) * (1 + 2 * luft)
    hoehe = breite * groesse[1] / groesse[0]
    links, oben = (x0 + x1 - breite) / 2, (y0 + y1 - hoehe) / 2
    ecken = tuple(round(v) for v in (links, oben, links + breite, oben + hoehe))
    return bild.crop(ecken).resize(groesse, Image.Resampling.LANCZOS)


def weiss_freistellen(roh: Path, glas: tuple[int, int, int] | None = None, kleinstes: int = 12) -> Image.Image:
    """Gerät mit Tuschekontur auf reinweißem Grund, samt offenen Zwischenräumen (RGBA, zugeschnitten). `glas` (x, y, Radius im Rohbild) ist
    eine Glaskugel: Ihre Lichter sind so weiß wie der Grund und bleiben stehen. Der Rand wird entmischt, sonst bleibt ein weißer Saum."""
    x = np.asarray(Image.open(roh).convert("RGB"), np.float32)
    dunkel = 255 - x.min(-1)
    lab, n = ndimage.label(dunkel < 12)
    groesse = ndimage.sum_labels(np.ones_like(lab), lab, np.arange(n + 1))
    grund = (lab > 0) & (groesse[lab] >= kleinstes)
    if glas:
        ys, xs = np.mgrid[0:x.shape[0], 0:x.shape[1]]
        grund &= (xs - glas[0]) ** 2 + (ys - glas[1]) ** 2 > glas[2] ** 2
    rand = ndimage.binary_dilation(grund, iterations=3) & ~grund
    a = np.where(grund, 0, 1).astype(np.float32)
    a[rand] = np.clip(dunkel / np.maximum(ndimage.maximum_filter(dunkel, 7), 30), 0, 1)[rand]
    farbe = (x - 255 * (1 - a[..., None])) / np.maximum(a[..., None], 0.05)
    rgba = np.dstack([farbe, a * 255]).clip(0, 255).astype(np.uint8)
    return Image.fromarray(rgba).crop(Image.fromarray((a > 0.05).astype(np.uint8) * 255).getbbox())
