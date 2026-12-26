"""Schatten-Ebenen der Gebäude auf der Übersicht: dunkler Kontakt rund um den Sockel und ein kurzer Schlagschatten nach
rechts, wie ihn Büsche und Bäume der gemalten Wiese werfen (Licht von links oben).

    python3 -I werkzeuge/raeume/gebaeudeschatten.py                    # alle Gebäude: Schatten-Ebene und Manifest
    python3 -I werkzeuge/raeume/gebaeudeschatten.py --probe=/tmp/b.png # nur ansehen: alle auf ihrer Wiese

Die Gebäude stehen schräg von oben gesehen. Der gemeinsame Schatten aus `ebenen.py` legt eine Ellipse unter den tiefsten
Punkt; bei einem Haus ist das nur die vordere Ecke, und die Ellipse verschwindet dahinter. Hier kommt der Schatten aus dem
**Grundriss**: Die Unterkante der Silhouette von der vorderen Ecke bis zu den beiden seitlichen (Dachüberstände zählen
nicht), die hintere Ecke gespiegelt ergänzt. Muss nach jedem neuen Gebäudebild neu laufen.
"""

from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, gaussian_filter1d

sys.path.insert(0, str(Path(__file__).resolve().parent))
import insitu  # noqa: E402
from ebenen import faktor_bild  # noqa: E402

WERKZEUG = "werkzeuge/raeume/gebaeudeschatten.py"
# Breite auf der Bühne (`b` der Anker in packages/app/src/raeume/daten/hof.ts): macht Weichheit und Länge überall gleich
BREITE = {
    "stall-1": 287, "stall-2": 307, "stall-3": 313, "labor-1": 215, "labor-2": 265, "labor-3": 300,
    "bruthaus-1": 190, "bruthaus-2": 225, "bruthaus-3": 275, "kontor-1": 225, "kontor-2": 250, "kontor-3": 285,
    "sonnenwiese-unterstand": 140,
}
# Farbe des vollen Schattens als Faktor auf die Wiese, an den gemalten Schatten der Büsche gemessen; im Schnee bläulich
FARBE = {"": (0.50, 0.55, 0.47), "-winter": (0.60, 0.66, 0.76)}
LAENGE = 0.24          # Schlagschatten nach rechts, Anteil der Gebäudebreite
GEFAELLE = 0.16        # und so viel davon nach unten
RAND = 40              # Leinwand um das Gebäude, Bühnenpixel


def grundriss(alpha: np.ndarray) -> list[tuple[float, float]]:
    """Vieleck der Standfläche in Bildpixeln."""
    h, w = alpha.shape
    da = alpha > 0.5
    unten = np.where(da.any(axis=0), h - 1 - da[::-1].argmax(axis=0), -1)
    vorn = int(np.median(np.where(unten >= unten.max() - 1)[0]))
    fy = int(unten[vorn])

    def seite(schritt: int) -> int:
        x = vorn
        while 0 <= x + schritt < w:
            n = x + schritt
            hoch = fy - unten[n]
            if unten[n] < 0 or unten[x] - unten[n] > 0.12 * h or hoch > 0.8 * abs(n - vorn) + 0.06 * h:
                break
            x = n
        return x

    links, rechts = seite(-1), seite(1)
    kante = [(x, float(unten[x])) for x in range(links, rechts + 1, 2)]
    (lx, ly), (rx, ry) = kante[0], kante[-1]
    return [*kante, (rx, ry), (lx + rx - vorn, ly + ry - fy)]


def schatten(k: str, breite: float, winter: str) -> tuple[Image.Image, list[int]]:
    alpha = np.asarray(Image.open(insitu.APP_BILDER / f"{k}.webp").convert("RGBA"), np.float32)[..., 3] / 255
    h, w = alpha.shape
    s = w / breite                                     # Bildpixel je Bühnenpixel
    rand = round(RAND * s)
    lang = LAENGE * w
    form = (h + 2 * rand, w + 2 * rand + round(lang))
    ecken = [(x + rand, y + rand) for x, y in grundriss(alpha)]

    def flaeche(dx: float, dy: float) -> np.ndarray:
        b = Image.new("L", (form[1], form[0]))
        ImageDraw.Draw(b).polygon([(x + dx, y + dy) for x, y in ecken], fill=255)
        return np.asarray(b, np.float32) / 255

    # Schlagschatten: der Grundriss nach rechts gezogen, zur Spitze hin blasser
    schlag = np.zeros(form, np.float32)
    for t in np.linspace(0, 1, max(8, round(lang / 3))):
        schlag = np.maximum(schlag, flaeche(t * lang, t * lang * GEFAELLE) * (0.80 - 0.35 * t))
    schlag = gaussian_filter(schlag, 2.6 * s)
    # Kontakt: schmaler dunkler Saum direkt am Sockel, dazu ein weicher Hof
    eng = np.clip(gaussian_filter(flaeche(0, 1.5 * s), 2.0 * s) * 1.5, 0, 1)
    hof = gaussian_filter(flaeche(1 * s, 3 * s), 6.5 * s)
    # Federschraffur: feine, leicht fallende Striche wie auf der Wiese
    rausch = np.random.default_rng(7).normal(size=form).astype(np.float32)
    yy, xx = np.indices(form)
    strich = gaussian_filter1d(gaussian_filter1d(rausch, 14 * s, axis=1), 0.45 * s, axis=0)
    strich = strich[(yy + (xx * 0.35).astype(int)) % form[0], xx]
    strich = 1 + 0.16 * np.clip(strich / strich.std(), -1.6, 1.6)
    d = 1 - (1 - np.clip(schlag * strich, 0, 1)) * (1 - 0.45 * hof * strich) * (1 - 0.55 * eng)
    d = np.clip(d, 0, 1)
    faktor = 1 - d[..., None] * (1 - np.asarray(FARBE[winter], np.float32))
    ys, xs = np.where((faktor < 0.99).any(axis=2))
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    return faktor_bild(faktor[y0:y1, x0:x1]), [int(x0 - rand), int(y0 - rand)]


def probe(ziel: str, fertig: dict[str, tuple[Image.Image, list[int]]]) -> None:
    bogen = Image.new("RGB", (6 * 420, 5 * 420))
    for i, (k, (bild, (vx, vy))) in enumerate(fertig.items()):
        wiese = Image.open(insitu.APP_BILDER / ("hof/hof-winter.webp" if k.endswith("winter") else "hof/hof-herbst.webp")).convert("RGB")
        wiese = wiese.crop((1050, 190, 1330, 470)).resize((420, 420))
        haus = Image.open(insitu.APP_BILDER / f"{k}.webp").convert("RGBA")
        f = 420 / 280 * BREITE[k.removeprefix("hof/").removesuffix("-winter")] / haus.width * 0.8
        sch = bild.resize((round(bild.width * f), round(bild.height * f)))
        haus = haus.resize((round(haus.width * f), round(haus.height * f)))
        x, y = 30, 395 - haus.height
        lage = Image.new("RGB", wiese.size, "white")
        lage.paste(sch, (x + round(vx * f), y + round(vy * f)))
        aus = Image.fromarray((np.asarray(wiese, np.float32) * np.asarray(lage, np.float32) / 255).astype(np.uint8))
        aus.paste(haus, (x, y), haus)
        bogen.paste(aus, (i % 6 * 420, i // 6 * 420))
    bogen.save(ziel)


def main() -> None:
    fertig = {f"hof/{g}{z}": schatten(f"hof/{g}{z}", b, z) for z in FARBE for g, b in BREITE.items()}
    ansehen = next((a.partition("=")[2] for a in sys.argv[1:] if a.startswith("--probe=")), None)
    if ansehen:
        probe(ansehen, fertig)
        return
    for k, (bild, _) in fertig.items():
        bild.save(insitu.APP_BILDER / f"{k}-schatten.webp", quality=80, method=6)
    insitu._manifest_eintraege(list(fertig), {k: v for k, (_, v) in fertig.items()}, {})


if __name__ == "__main__":
    main()
