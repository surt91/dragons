"""Objekt- und Schatten-Ebene: ein Ebenenpaar für jede Requisite, gleich für Sprites (B) und In-situ-Ausschnitte (A).

- **Objekt-Ebene** (`bild`): nur Pixel des Objekts mit Alpha. Bei Sprites ist das das Sprite selbst; bei In-situ-
  Ausschnitten eine enge Maske ohne Hintergrund (insitu.py).
- **Schatten-Ebene** (`schatten`): Abdunklungsfaktor als Bild (Weiß = unverändert), das die Bühne vor dem Objekt
  **multiplikativ** aufträgt (`mix-blend-mode: multiply`). Der Schatten eines vorderen Objekts darf dabei ein
  dahinter stehendes Objekt abdunkeln; ein Ausschnitt trägt keinen Hintergrund mehr mit sich.

Für Sprites entsteht die Schatten-Ebene je Raum aus dem Alphakanal und der Lichtrichtung des Raums (projizierter
Schlagschatten + Kontaktschatten, wie im Spike per CSS). Sie wird relativ zum Sprite abgelegt (`x`, `y`, `b`, `h` in
Bruchteilen von Sprite-Breite bzw. -Höhe) und skaliert mit dem Sprite. Drachen und Eier kommen zur Laufzeit aus dem
Renderer; für sie berechnet die Bühne denselben Schatten mit `schatten_faktor()` (Formel siehe unten).
"""

from __future__ import annotations

import math

import numpy as np
from PIL import Image, ImageFilter

KONTAKTFARBE = [25, 14, 4]


def schatten_faktor(alpha: np.ndarray, fuss: tuple[float, float], stand: tuple[float, float], licht: dict,
                    skala: float = 1.0, drache: bool = False) -> tuple[np.ndarray, int, int]:
    """Abdunklungsfaktor (h × w × 3, 0–1) für eine Silhouette.

    alpha: Alphakanal 0–1 in Pixeln des Bilds; fuss: Fußpunkt (px); stand: Standfläche (u0, u1 normiert);
    skala: Bildpixel je Bühnenpixel (für Weichzeichnung in Bühnenpixeln). Rückgabe: Faktorbild und Versatz (ox, oy)
    seiner linken oberen Ecke relativ zur linken oberen Ecke des Bilds.

    Schlagschatten: Punkt (dx, dy) relativ zum Fuß → (dx − tan(scher)·st·dy, ∓st·dy) (vorn: nach unten geklappt,
    hinten: gestaucht nach oben), weich mit `weich`, Faktor 1 − deckung·maske·(1 − farbe/255).
    Kontaktschatten: Ellipse unter der Standfläche (Breite w·Standfläche, Höhe h·Breite), radial weich.
    """
    h, w = alpha.shape
    s, k = licht["schlag"], licht["kontakt"]
    t, st, sgn = math.tan(math.radians(s["scher"])), s["stauchung"], (1 if s.get("hinten") else -1)
    weich = max(0.5, s.get("weich", 3) * skala)
    rand = int(3 * weich + 6)
    breite = int(w + abs(t) * st * h + 2 * rand)
    hoehe = int(h + st * h + 2 * rand) if sgn < 0 else int(h + 2 * rand)
    ox, oy = -rand, -rand
    fu, fv = fuss
    fx, fy = fu - ox, fv - oy          # Fuß in Leinwandkoordinaten
    b_ = t / sgn
    e_ = 1 / (sgn * st)
    koeff = (1, b_, fu - fx - b_ * fy, 0, e_, fv - e_ * fy)
    maske = Image.fromarray((np.clip(alpha, 0, 1) * 255).astype(np.uint8))
    proj = maske.transform((breite, hoehe), Image.AFFINE, koeff, resample=Image.BILINEAR, fillcolor=0)
    proj = np.asarray(proj.filter(ImageFilter.GaussianBlur(weich)), np.float32) / 255
    deckung = s["deckung"] * (0.75 if drache else 1.0)
    farbe = np.asarray(s.get("farbe", [70, 40, 16]), np.float32) / 255
    faktor = 1 - (deckung * proj)[..., None] * (1 - farbe)
    # Kontaktschatten
    sw = k["w"] * (0.62 * w if drache else (stand[1] - stand[0]) * w)
    sh = max(4 * skala, k["h"] * sw * (0.6 if drache else 1))
    cx = (stand[0] + stand[1]) / 2 * w + k.get("dx", 0.03) * w - ox
    cy = fv + k.get("dy", -0.02) * h * 0.3 - oy
    yy, xx = np.ogrid[0:hoehe, 0:breite]
    r = np.sqrt(((xx - cx) / max(1, sw / 2)) ** 2 + ((yy - cy) / max(1, sh / 2)) ** 2)
    kontakt = np.clip(1 - r, 0, 1) ** 1.3
    faktor = faktor * (1 - (k["deckung"] * kontakt)[..., None] * (1 - np.asarray(KONTAKTFARBE, np.float32) / 255))
    # auf den wirksamen Bereich zuschneiden
    wirk = (faktor < 0.996).any(axis=2)
    if not wirk.any():
        return np.ones((1, 1, 3), np.float32), 0, 0
    ys, xs = np.where(wirk)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    return faktor[y0:y1, x0:x1], int(ox + x0), int(oy + y0)


def faktor_bild(faktor: np.ndarray) -> Image.Image:
    return Image.fromarray((np.clip(faktor, 0, 1) * 255).round().astype(np.uint8))


def wand_schatten(alpha: np.ndarray, wand: dict, skala: float = 1.0) -> tuple[np.ndarray, int, int]:
    """Schatten eines Gegenstands, der an der Wand hängt (Aushang, Tafel, Kalender, Thermometer): die Silhouette um
    (dx, dy) Bühnenpixel versetzt und weich auf die Wand geworfen – ohne Kontakt- und Bodenschatten."""
    h, w = alpha.shape
    weich = max(0.5, wand.get("weich", 4) * skala)
    dx, dy = round(wand.get("dx", 6) * skala), round(wand.get("dy", 8) * skala)
    rand = int(3 * weich + 4)
    leinwand = Image.new("L", (w + 2 * rand + abs(dx), h + 2 * rand + abs(dy)), 0)
    maske = Image.fromarray((np.clip(alpha, 0, 1) * 255).astype(np.uint8))
    leinwand.paste(maske, (rand + max(0, dx), rand + max(0, dy)))
    proj = np.asarray(leinwand.filter(ImageFilter.GaussianBlur(weich)), np.float32) / 255
    farbe = np.asarray(wand.get("farbe", [60, 40, 20]), np.float32) / 255
    faktor = 1 - (wand.get("deckung", 0.45) * proj)[..., None] * (1 - farbe)
    return faktor, -rand - min(0, dx), -rand - min(0, dy)


# Papiertheater (ADR 0015): Jedes Papierteil wirft nur einen leichten Schatten, den die Bühne zeichnet – wie
# SCHATTEN_LEICHT der Drachen in packages/darstellung/src/figur/papierfigur.ts (rgba(50, 32, 10, 0.28), weich 5 px,
# Versatz 1,5 / 2,5 px). Werte in Bühnenpixeln; `weich` ist die Standardabweichung (CSS-Unschärfe 5 px ≈ σ 2,5).
# `papier`: Hängendes und Liegendes (Schild, Trog, Rosette, Tafel, Buch); `papier-boden`: Stehendes (Personen,
# Möbel) zusätzlich mit einem flachen Kontaktschatten unter der Standfläche, wie die Bühne ihn unter Drachen legt.
PAPIER = {"papier": {"dx": 1.5, "dy": 2.5, "weich": 2.5, "deckung": 0.28, "farbe": [50, 32, 10]}}
LICHT_PAPIER = {
    "papier": PAPIER,
    "papier-boden": {**PAPIER, "kontakt": {"w": 0.9, "h": 0.14, "deckung": 0.3}},
    # Kleines, das frei am Boden liegt (Ball, Buch): Seine Standfläche ist nur ein Punkt, der Schatten geht darum von
    # der ganzen Breite aus und ragt unter dem Umriss hervor
    "papier-liegend": {**PAPIER, "kontakt": {"w": 1.05, "h": 0.3, "deckung": 0.6, "hoch": 0.2, "flaeche": "ganz"}},
    # Personen: je Fuß ein eigener Kontaktschatten, auch wenn einer weiter hinten steht
    "papier-figur": {**PAPIER, "kontakt": {"w": 1.25, "h": 0.32, "deckung": 0.5, "hoch": 0.15, "flaeche": "fuesse"}},
}


def standflaechen(alpha: np.ndarray, fuss: tuple[float, float], stand: tuple[float, float],
                  art: str) -> list[tuple[float, float, float]]:
    """Wo ein Kontaktschatten liegt, als (links, rechts, Bodenlinie) in Bildpixeln: `stand` – die Standfläche aus dem
    Manifest; `ganz` – die ganze Breite, am untersten Rand ohne dünne Anhängsel (Lesebändchen); `fuesse` – jeder Fuß
    für sich, ohne Dünnes wie eine Gerte."""
    h, w = alpha.shape
    deckt = alpha > 0.5
    if art == "stand":
        mitte, halb = (stand[0] + stand[1]) / 2 * w, max(0.05, stand[1] - stand[0]) * w / 2
        return [(mitte - halb, mitte + halb, fuss[1])]
    if art == "ganz":
        return [(0.0, float(w), float(np.where(deckt.sum(axis=1) > 0.25 * w)[0].max() + 1))]
    if art == "fuesse":
        # Spalten, in denen das unterste Zwölftel deckt, in Abschnitte zerlegt; schmale (Gerte) zählen nicht
        ab = int(h * 11 / 12)
        spalten = np.concatenate([[False], (deckt[ab:].sum(axis=0) > 0.02 * h), [False]])
        grenzen = np.flatnonzero(np.diff(spalten.astype(int)))
        fuesse = [(int(a), int(b)) for a, b in zip(grenzen[::2], grenzen[1::2]) if b - a > 0.08 * w]
        return [(float(a), float(b), float(ab + np.where(deckt[ab:, a:b].any(axis=1))[0].max() + 1)) for a, b in fuesse]
    raise ValueError(f"unbekannte Standfläche: {art}")


def papier_schatten(alpha: np.ndarray, fuss: tuple[float, float], stand: tuple[float, float], licht: dict,
                    skala: float = 1.0) -> tuple[np.ndarray, int, int]:
    """Leichter Schatten eines Papierteils: die Silhouette leicht versetzt und weich (wie die Drachen), bei
    `kontakt` dazu eine flache Ellipse unter der Standfläche. Rückgabe wie `schatten_faktor`."""
    faktor, ox, oy = wand_schatten(alpha, licht["papier"], skala)
    k = licht.get("kontakt")
    if k:
        for links, rechts, boden in standflaechen(alpha, fuss, stand, k.get("flaeche", "stand")):
            sw = k["w"] * (rechts - links)
            sh = max(4 * skala, k["h"] * sw)
            # Leinwand nach unten erweitern, damit die Ellipse unter dem Fuß Platz hat
            unten = int(boden - oy + sh) + 2
            if unten > faktor.shape[0]:
                faktor = np.concatenate([faktor, np.ones((unten - faktor.shape[0], *faktor.shape[1:]), np.float32)])
            cx, cy = (links + rechts) / 2 - ox, boden - oy - k.get("hoch", 0) * sh
            yy, xx = np.ogrid[0:faktor.shape[0], 0:faktor.shape[1]]
            r = np.sqrt(((xx - cx) / max(1, sw / 2)) ** 2 + ((yy - cy) / max(1, sh / 2)) ** 2)
            kontakt = np.clip(1 - r, 0, 1) ** 1.3
            faktor = faktor * (1 - (k["deckung"] * kontakt)[..., None] * (1 - np.asarray(licht["papier"]["farbe"],
                                                                                        np.float32) / 255))
    wirk = (faktor < 0.996).any(axis=2)
    if not wirk.any():
        return np.ones((1, 1, 3), np.float32), 0, 0
    ys, xs = np.where(wirk)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    return faktor[y0:y1, x0:x1], int(ox + x0), int(oy + y0)


def sprite_schatten(pfad, meta: dict, licht: dict, anzeige_hoehe: float) -> tuple[Image.Image, dict]:
    """Schatten-Ebene eines Sprites für einen Raum; Lage relativ zum Sprite (Bruchteile von Breite/Höhe)."""
    bild = Image.open(pfad).convert("RGBA")
    alpha = np.asarray(bild, np.float32)[..., 3] / 255
    w, h = bild.size
    skala = h / max(1.0, anzeige_hoehe)
    if "papier" in licht:
        faktor, ox, oy = papier_schatten(alpha, (meta["fuss"][0] * w, meta["fuss"][1] * h), meta["stand"], licht,
                                         skala)
    elif "wand" in licht:
        faktor, ox, oy = wand_schatten(alpha, licht["wand"], skala)
    else:
        faktor, ox, oy = schatten_faktor(alpha, (meta["fuss"][0] * w, meta["fuss"][1] * h), meta["stand"], licht,
                                         skala)
    lage = {"x": round(ox / w, 4), "y": round(oy / h, 4), "b": round(faktor.shape[1] / w, 4),
            "h": round(faktor.shape[0] / h, 4), "blend": "multiply"}
    return faktor_bild(faktor), lage
