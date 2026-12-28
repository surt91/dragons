"""Nacharbeit an freigestellten Ebenen der Minispiele (`boden_parallax.py`), wo das Freistellen des Rohbilds nicht reicht.

- `inseln`: Eine Reihe von Inseln wird aus der Kachel einzeln vor Grün neu gezeichnet und wieder zusammengesetzt. Deckend bis
  zur Wasserlinie, mit eigener Gischtkante; Lage, Größe und Ton jeder Insel bleiben die der Kachel.
- `wolke_vor_fels`: Der Fels wird ohne Wolken vor Grün gemalt, danach die Wolke weich davor. So scheint das Grün durch die
  Schleier und lässt sich herausrechnen (ein Grün-Key auf eine Wolke vor Weiß schneidet sie hart ab).
- `papier_loesen`: Das Weiß des Papiers wird aus Farnen, Wurzeln, Gras und Nadeln herausgerechnet, ohne Bildserver. Das
  Freistellen per Flutfüllung lässt dort Papier in den Lücken und einen hellen Saum um jeden Halm stehen.

Die beiden gemalten Schritte rechnen das fertige `kachel-nacharbeit.png` der Ebene; ihre Zwischenstände bleiben im Rohordner
und werden wiederverwendet. Ebenen ohne aufbewahrte Kachel (`GELIEFERT`) werden einmalig am gelieferten Bild nachgearbeitet:

    python3 -I werkzeuge/raeume/ebenen_nacharbeit.py flug-wiese-nah
"""

from __future__ import annotations

import json
import sys
from dataclasses import asdict, dataclass
from datetime import date
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "comfyui"))
import qwen  # noqa: E402

VOR_GRUEN = "one completely flat, uniform pure green (#00FF00)"


def gruen_frei(bild: Image.Image) -> np.ndarray:
    """RGBA (float) aus einem Bild vor reinem Grün: weiche Kante, grüner Schein entfernt."""
    k = np.asarray(bild.convert("RGB"), np.float32)
    r, g, b = k[..., 0], k[..., 1], k[..., 2]
    ueber = g - np.maximum(r, b)
    grund = np.percentile(ueber, 90)          # das Modell trifft #00FF00 nicht genau
    a = 1 - np.clip((ueber - 14) / (0.75 * grund - 14), 0, 1)
    # Farbe am Rand aus dem deckenden Inneren holen statt aus der Mischung mit Grün
    sicher = a > 0.97
    _, (iy, ix) = ndimage.distance_transform_edt(~sicher, return_indices=True)
    rgb = np.where(sicher[..., None], k, k[iy, ix])
    rgb[..., 1] = np.minimum(rgb[..., 1], np.maximum(rgb[..., 0], rgb[..., 2]) + 14)
    return np.dstack([rgb, a * 255])


# ---------------------------------------------------------------- Inseln

@dataclass(frozen=True)
class Insel:
    name: str
    kasten: tuple[int, int, int, int]      # Ausschnitt der Kachel
    seed: int
    hinter: str | None = None              # diese Insel steht davor und verdeckt den angeschnittenen Rand


INSEL_PROMPT = (
    "Redraw this small picture of pale sandstone sea cliffs as a clean, crisp, high-resolution hand-drawn illustration: delicate "
    "continuous warm brown ink contour lines, fine hatching and smooth transparent watercolour washes of warm pale sandstone and "
    "grey-brown, dry green scrub on top. No dots, no halftone screen, no pixel pattern, no noise. The rocks keep exactly their "
    "shape, size, position and colours, with one clean outline on top. Remove the faint ghostly pale duplicate shapes behind the "
    "hills. The rocks are completely solid down to the waterline, where each one ends in a short, narrow, uneven line of white surf "
    f"foam. Remove the sea and the sky completely: everything around the rocks, above, below and between them, is {VOR_GRUEN}. "
    "No shadow, no glow, no haze.")


def _male(prompt: str, ziel: Path, refs: list[Path], seed: int) -> None:
    if not ziel.exists():
        b, h = Image.open(refs[0]).size
        dauer = qwen.erzeugen(prompt, ziel, breite=b, hoehe=h, seed=seed, referenzen=refs)
        print(f"  {ziel.name}: {dauer:.0f} s", flush=True)


def inseln(ordner: Path, stuecke: tuple[Insel, ...]) -> Image.Image:
    """Zeichnet die Inseln neu und setzt sie an ihre Stelle der Kachel; `hinter` bestimmt, wer wen verdeckt."""
    kachel = Image.open(ordner / "kachel.png").convert("RGB")
    ebenen: dict[str, np.ndarray] = {}
    for i in stuecke:
        x0, y0, x1, y1 = i.kasten
        b, h = x1 - x0, y1 - y0
        f = (1408 if b > 2 * h else 1280) / max(b, h)
        ref = ordner / f"insel-{i.name}-ref.png"
        kachel.crop(i.kasten).resize((round(b * f / 16) * 16, round(h * f / 16) * 16), Image.LANCZOS).save(ref)
        ziel = ordner / f"insel-{i.name}-s{i.seed}.png"
        _male(INSEL_PROMPT, ziel, [ref], i.seed)
        frei = gruen_frei(Image.open(ziel))
        vor = frei.copy()
        vor[..., :3] *= vor[..., 3:] / 255                       # vormultipliziert verkleinern
        klein = np.stack([np.asarray(Image.fromarray(vor[..., k].astype(np.float32)).resize((b, h), Image.LANCZOS)) for k in range(4)], -1)
        a = klein[..., 3:].clip(0, 255)
        rgb = klein[..., :3] / np.maximum(a / 255, 1e-3)
        # Ton der Insel in der Kachel übernehmen: Ferne bleibt blass
        alt = np.asarray(kachel.crop(i.kasten), np.float32)
        innen = ndimage.binary_erosion(a[..., 0] > 250, iterations=4)
        rgb = rgb + (alt[innen].mean(0) - rgb[innen].mean(0))
        voll = np.zeros((kachel.height, kachel.width, 4), np.float32)
        voll[y0:y1, x0:x1] = np.dstack([rgb.clip(0, 255), a])
        ebenen[i.name] = voll
    for i in stuecke:
        if i.hinter:       # alles ab der Kante der vorderen Insel gehört ihr
            davor = ebenen[i.hinter][..., 3] > 200
            rechts = np.maximum.accumulate(davor, axis=1)
            weg = np.zeros_like(rechts)
            weg[:, 3:] = rechts[:, :-3]
            zeilen = davor.any(1)
            weg[:np.argmax(zeilen)] = False
            ebenen[i.name][..., 3] *= ~weg
    c, a = np.zeros((kachel.height, kachel.width, 3), np.float32), np.zeros((kachel.height, kachel.width, 1), np.float32)
    for i in sorted(stuecke, key=lambda i: i.hinter is None):    # Hintere zuerst
        e = ebenen[i.name]
        ea = e[..., 3:] / 255
        c, a = e[..., :3] * ea + c * (1 - ea), ea + a * (1 - ea)
    return Image.fromarray(np.dstack([c / np.maximum(a, 1e-3), a * 255]).round().clip(0, 255).astype(np.uint8))


# ---------------------------------------------------------------- Wolke vor Fels

FELS_PROMPT = (
    "Remove all clouds, mist and smoke from this picture. Where they were, the steep right flank of the dark blue-grey slate rock is "
    "now fully visible, falling from the peak down to the small pine trees at the lower right in one craggy, irregular outline, drawn "
    "with the same ink contour lines, cracks and delicate hatching as the rest of the rock. Everything that is not cloud stays "
    "exactly unchanged: the peak, the left flank, the moss, all pine trees, position, size and colours. The background is "
    f"{VOR_GRUEN} right up to the crisp outline of the rock and between the pine branches. No shadow, no glow, no haze, no white.")
WOLKEN_PROMPT = (
    "Add soft white clouds to this picture, like in the second picture: a loose bank of cloud drifts in front of the right flank of "
    "the rock, from below the peak down to the pine trees, in three billowing swells painted in soft white and pale blue-grey "
    "watercolour. Towards the right the cloud dissolves completely into thin, airy, translucent wisps and feathery veils with no "
    "outline at all, so that the flat green background shines through more and more until nothing is left. The pine trees stand "
    "clearly in front of the cloud. Everything else stays exactly unchanged: the rock with its peak, its left flank, cracks and moss, "
    "all pine trees, position and size, and the completely flat, uniform pure green (#00FF00) background. No hard edge on the cloud, "
    "no ink outline around the cloud, no white border.")


def wolke_vor_fels(ordner: Path, roh_name: str, seeds: tuple[int, int]) -> Image.Image:
    """Erst der nackte Fels vor Grün, dann die Wolke wieder davor gemalt; ihre Schleier werden aus dem Grün herausgerechnet."""
    roh_pfad = ordner / roh_name
    fels_pfad, ziel = ordner / f"fels-s{seeds[0]}.png", ordner / f"wolke-s{seeds[1]}.png"
    _male(FELS_PROMPT, fels_pfad, [roh_pfad], seeds[0])
    _male(WOLKEN_PROMPT, ziel, [fels_pfad, roh_pfad], seeds[1])
    k = np.asarray(Image.open(ziel).convert("RGB"), np.float32)
    grund = np.median(k[:k.shape[0] // 6, :k.shape[1] // 5].reshape(-1, 3), 0)
    ueber = k[..., 1] - np.maximum(k[..., 0], k[..., 2])
    a = 1 - np.clip((ueber - 4) / (grund[1] - max(grund[0], grund[2]) - 10), 0, 1)
    a = np.clip((a - 0.06) / 0.94, 0, 1)       # das gemalte Grün ist nicht ganz gleichmäßig
    marken, _ = ndimage.label(ndimage.binary_dilation(a > 0.04, iterations=3))      # Flecken fern von Fels und Wolke
    a = np.where(marken == marken[a.shape[0] * 3 // 4, a.shape[1] // 2], a, 0)
    fels = ndimage.binary_erosion(gruen_frei(Image.open(fels_pfad))[..., 3] > 250, iterations=2)
    a = np.where(fels, 1, a)[..., None]
    c = ((k - grund * (1 - a)) / np.maximum(a, 0.02)).clip(0, 255)
    # Schleier sind neutral bis leicht bläulich, nicht grün; Moos und Nadeln sind dunkler und behalten ihre Farbe
    hell = c @ np.array((0.45, 0.2, 0.35), np.float32)
    schleier = np.clip((c.max(-1) - 120) / 60, 0, 1) * np.clip((c[..., 1] - c[..., 0]) / 6, 0, 1)
    durchsichtig = np.clip((1 - a[..., 0]) * 1.5, 0, 1) * np.clip((c.max(-1) - 90) / 60, 0, 1)      # dünner Dunst wird hell, nicht grau
    neutral = np.maximum(hell, hell + (232 - hell) * durchsichtig)[..., None] * np.array((0.985, 1.0, 1.02), np.float32)
    w = np.maximum(schleier, durchsichtig)[..., None]
    c = c * (1 - w) + neutral * w
    # Der Fels bekommt den Ton des Rohbilds zurück (vor Grün malt ihn das Modell grünlich), auch am Rand
    roh = np.asarray(Image.open(roh_pfad).convert("RGB"), np.float32)
    innen = ndimage.binary_erosion(fels, iterations=4).astype(np.float32)
    unschaerfe = ndimage.gaussian_filter(innen, 18)[..., None] + 1e-4
    ton = ndimage.gaussian_filter((roh - c) * innen[..., None], (18, 18, 0)) / unschaerfe
    c = c + ton * (1 - w) * np.clip(unschaerfe * 8, 0, 1)
    c[..., 1] = np.minimum(c[..., 1], np.maximum(c[..., 0], c[..., 2]) + 2)
    return Image.fromarray(np.dstack([c, a * 255]).round().clip(0, 255).astype(np.uint8))


# ---------------------------------------------------------------- Papier aus feinen Pflanzen

@dataclass(frozen=True)
class Papier:
    """Wo eine Ebene fest ist und wo Papier durch feine Striche scheint; Farbabstände 0–255 zum Papiergrund daneben."""
    fest: int = 25                 # ab diesem Abstand gilt eine Fläche als Fels statt als Papier
    anteil: float = 0.4            # und mindestens dieser Anteil der dunkelsten Tusche daneben (Lücken im Farn sind heller)
    heller_fels: tuple[tuple[int, int, int, int], ...] = ()     # Kästen (Kachel-px): blasser Fels, dort gilt nur HELL_FEST
    zart: tuple[tuple[int, int, int, int], ...] = ()            # Kästen: Kiefern oder ferner Dunst, dort gelten ZART_FEST, ZART_ANTEIL
    weg: tuple[tuple[tuple[int, int], ...], ...] = ()           # Vielecke: blasse Geisterfelsen am Umriss, gelten ganz als Papier


HELL_FEST = 15
ZART_FEST, ZART_ANTEIL = 60, 0.6
TUSCHE = 190        # Abstand satter Tusche zum Papier; ein blasser Strich ist ein dünner dunkler, kein breiter grauer
PAPIER_TIEFE = 25   # px: weiter innen wird nichts mehr angerührt
UMLAUF = 64         # px: Kacheln werden seitlich mit ihrer Fortsetzung gerechnet, damit die Naht hält


def _scheibe(r: int) -> np.ndarray:
    y, x = np.ogrid[-r:r + 1, -r:r + 1]
    return x * x + y * y <= r * r + 0.5


def _papierfarbe(c: np.ndarray) -> np.ndarray:
    """Farbe des Papiers an jeder Stelle, aus dem freien Grund ab der obersten Zeile fortgesetzt (Kacheln: links cremig, rechts weiß)."""
    hell = (c.min(2) > 205) & (np.ptp(c, axis=2) < 42)
    saat = np.zeros_like(hell)
    saat[0] = hell[0]
    frei = ndimage.binary_erosion(ndimage.binary_propagation(saat, mask=hell), iterations=4, border_value=1).astype(np.float32)
    summe, gewicht = 0.0, 1e-6
    for weite, g in ((12, 1.0), (60, 0.02)):        # nah am Grund genau, tiefer im Bild aus der weiten Umgebung
        summe = summe + g * np.stack([ndimage.gaussian_filter(c[..., k] * frei, weite) for k in range(3)], -1)
        gewicht = gewicht + g * ndimage.gaussian_filter(frei, weite)[..., None]
    return summe / gewicht


def papier_loesen(bild: Image.Image, p: Papier, frei_von: str = "oben") -> Image.Image:
    """RGBA aus einer Kachel auf Papier: Fels bleibt deckend, in Farn, Gras und Wurzeln wird das Papier herausgerechnet."""
    c = np.asarray(bild.convert("RGB"), np.float32)
    h = c.shape[0]
    if p.weg:
        geist = Image.new("L", bild.size, 0)
        for vieleck in p.weg:
            ImageDraw.Draw(geist).polygon(vieleck, fill=255)
        c = np.where(np.asarray(geist)[..., None] > 0, _papierfarbe(c), c).astype(np.float32)
    fest = np.full(c.shape[:2], float(p.fest), np.float32)
    anteil = np.full(c.shape[:2], p.anteil, np.float32)
    for x0, y0, x1, y1 in p.heller_fels:
        fest[y0:y1, x0:x1], anteil[y0:y1, x0:x1] = HELL_FEST, 0
    for x0, y0, x1, y1 in p.zart:
        fest[y0:y1, x0:x1], anteil[y0:y1, x0:x1] = ZART_FEST, ZART_ANTEIL
    if frei_von == "unten":
        c, fest, anteil = c[::-1], fest[::-1], anteil[::-1]

    def rand(a: np.ndarray) -> np.ndarray:           # seitlich umlaufend, am Fuß verlängert
        rest = ((0, 0),) * (a.ndim - 2)
        return np.pad(np.pad(a, ((0, 0), (UMLAUF, UMLAUF), *rest), mode="wrap"), ((0, 16), (0, 0), *rest), mode="edge")

    c, fest, anteil = rand(c), rand(fest), rand(anteil)
    papier = _papierfarbe(c)
    abstand = np.clip(papier - c, 0, 255).max(2)

    # Freier Grund ab der obersten Zeile, dazu eingeschlossene Papierflecken nahe am Umriss
    leer = ndimage.gaussian_filter(abstand, 0.6) < 9
    saat = np.zeros_like(leer)
    saat[0] = True
    aussen = ndimage.binary_propagation(saat, mask=leer | saat)
    marken, n = ndimage.label(leer & ~aussen)
    nr = np.arange(1, n + 1)
    nah = ndimage.minimum(ndimage.distance_transform_edt(~aussen), marken, nr) < PAPIER_TIEFE
    frei = aussen | np.isin(marken, nr[nah & (ndimage.sum(leer, marken, nr) >= 3)])

    # Fester Fels: Hier passt eine Scheibe hinein, ohne dass Papier durchscheint; was er umschließt, gehört dazu
    fels = (abstand > np.maximum(fest, anteil * ndimage.maximum_filter(abstand, 9))) & ~frei
    fels = ~ndimage.binary_propagation(frei, mask=~ndimage.binary_opening(fels, _scheibe(4)))
    innen = (ndimage.distance_transform_edt(fels) > 1.5) | (~frei & (ndimage.distance_transform_edt(~frei) > PAPIER_TIEFE))

    # Deckung = Abstand zum Papier, gemessen an der Tusche daneben bzw. (Felskante) am Fels dahinter
    tusche = np.maximum(ndimage.gaussian_filter(ndimage.maximum_filter(abstand, 7), 1), TUSCHE)
    a = np.clip((abstand - 5) / (tusche * 0.85 - 5), 0, 1)
    iy, ix = ndimage.distance_transform_edt(~innen, return_distances=False, return_indices=True)
    kante = np.clip((abstand - 4) / (np.maximum(abstand[iy, ix], 20) * 0.95 - 4), 0, 1)
    a = np.where(innen, 1, np.where(fels, np.maximum(a, kante), a))
    farbe = np.clip(papier - (papier - c) / np.maximum(a, 0.05)[..., None], 0, 255)
    a = a ** 0.75                                    # feine Striche bleiben auch vor mittlerem Grund lesbar
    aus = np.dstack([farbe, a * 255])[:h, UMLAUF:-UMLAUF]
    return Image.fromarray((aus[::-1] if frei_von == "unten" else aus).round().clip(0, 255).astype(np.uint8))


# Ebenen aus der Zeit vor `boden_parallax.py`: Ihre Kachel auf Papier gibt es nicht mehr, nur das gelieferte Bild
GELIEFERT = {"flug-wiese-nah": Papier(fest=45, anteil=0.35)}
PAPIERTON = (252, 247, 230)
BILDER = Path(__file__).resolve().parents[2] / "packages/app/src/raeume/bilder/minispiele"


def geliefert_nacharbeiten(name: str) -> None:
    """Legt das gelieferte Bild wieder auf seinen Papierton und löst das Papier heraus; nur einmal je Bild."""
    pfad, herkunft = BILDER / f"{name}.webp", BILDER / f"{name}.herkunft.json"
    meta = json.loads(herkunft.read_text(encoding="utf-8"))
    if "nacharbeit" in meta:
        raise SystemExit(f"{name} ist schon nachgearbeitet; zuerst das Bild von davor aus Git holen")
    x = np.asarray(Image.open(pfad).convert("RGBA"))
    auf_papier = np.where(x[..., 3:] > 8, x[..., :3], np.uint8(PAPIERTON))      # der Rand trägt noch die Farbe samt Papier
    papier_loesen(Image.fromarray(auf_papier), GELIEFERT[name]).save(pfad, "WEBP", quality=84, alpha_quality=90, method=6)
    meta["nacharbeit"] = {"werkzeug": "werkzeuge/raeume/ebenen_nacharbeit.py", "papier": asdict(GELIEFERT[name]),
                          "datum": date.today().isoformat()}
    herkunft.write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    for ebene in sys.argv[1:]:
        geliefert_nacharbeiten(ebene)
