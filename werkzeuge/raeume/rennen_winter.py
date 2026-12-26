"""Winterfassung der Festtagsrennen (A1): die gemalten Ebenen und das Gelände, umgemalt aus den grünen Bildern.

Jeder Eintrag in `WINTER` ist eine Bearbeitung eines gelieferten Bilds, kein neues Motiv: Umriss und Alphakanal kommen
unverändert vom Grundbild, denn die Schichten sind aufeinander abgestimmt (Lage und Maß: `packages/app/src/minispiele/
rennen/ebenen.ts`) und das Gelände liegt dort, wo der Kern es wertet.

Verfahren:
1. Vorlage: Grundbild auf einfarbigem blassem Grund. Kachelbare Ebenen werden links und rechts um `RAND` Pixel mit
   ihrer eigenen Fortsetzung verlängert, damit das Modell über die Kachelkante hinweg malt.
2. Bearbeitung per Qwen-Image-Edit mit festem Seed, danach auf die Vorlage ausgerichtet (Phasenkorrelation).
3. Kachel: Die beiden Fassungen desselben Randstreifens werden überblendet; die Kante ist dadurch genau periodisch.
4. Ton (`ton`): Schnee gegen das Papierweiß abdunkeln, damit helle Drachen und Beschriftungen sich abheben.
5. Alphakanal des Grundbilds; Randpixel bekommen die Farbe des nächsten deckenden Pixels (kein Saum vom Grund).

Rohbilder liegen in `roh/papier/rennen-winter/` (außerhalb von Git), Kopie in `input/rennen-winter-2026-12-26/`.

Aufruf (aus dem Projektwurzelverzeichnis):
    python3 -I werkzeuge/raeume/rennen_winter.py erzeugen [bild …]
    python3 -I werkzeuge/raeume/rennen_winter.py liefern [bild …]      (WebP, Herkunft, Manifest)
"""

from __future__ import annotations

import json
import sys
from dataclasses import dataclass
from datetime import date
from pathlib import Path

import numpy as np
from PIL import Image

HIER = Path(__file__).resolve().parent
sys.path.insert(0, str(HIER))
sys.path.insert(0, str(HIER.parent / "comfyui"))
from bausteine import PAPIER  # noqa: E402
from boden_parallax import APP_BILDER, LIEFER_ALPHA, LIEFER_GUETE, _qwen_mit_wiederholung  # noqa: E402
import qwen  # noqa: E402

ORDNER = PAPIER / "rennen-winter"
WERKZEUG = "werkzeuge/raeume/rennen_winter.py"
RAND = 160                       # Verlängerung kachelbarer Ebenen je Seite, px
GRUND = (206, 220, 232)          # einfarbiger Grund der Vorlage: hebt sich von Schnee und Tusche ab
DRIFT_MAX = 12                   # größter hingenommener Versatz der Bearbeitung, px

RAHMEN = (
    "Repaint this very same picture in deep winter. Overlay-exact edit: every contour, tree, stone and ink line stays "
    "at exactly the same position, size and shape; the outline against the plain pale blue background does not change "
    "and the background stays plain and empty. {motiv} The snow is not paper white: it is a soft pale blue-grey "
    "watercolour wash with calm blue-grey shadows and fine ink hatching, only the crests are lighter. No green and no "
    "yellow anywhere. Same hand-coloured pen drawing technique: warm brown ink outlines, fine hatching, transparent "
    "watercolour. No new objects, no animals, no people, no text."
)


@dataclass(frozen=True)
class Winterbild:
    grundbild: str                       # Schlüssel des grünen Bilds; das Winterbild heißt `<grundbild>-winter`
    seed: int
    beschreibung: str
    motiv: str                           # was der Winter an diesem Motiv ändert (englisch, für `RAHMEN`)
    kachelbar: bool = True
    skala: int = 1                       # Vergrößerung der Vorlage (kleine Einzelstücke)
    ton: tuple[float, float, float] = (1.0, 1.0, 1.0)   # Faktor je Farbkanal


WINTER: dict[str, Winterbild] = {
    "flug-huegel-mittel": Winterbild(
        "minispiele/flug-huegel-mittel", 71, "Verschneite Hügel und Baumgruppen für das Flugrennen im Winter",
        "The rolling hills are completely covered with snow. The leafy trees and bushes keep their round silhouettes but "
        "are leafless and thickly frosted, in grey-brown and blue-grey with snow on top; the firs are dark blue-green "
        "with snow on their branches.",
        ton=(0.81, 0.83, 0.84),
    ),
    "flug-wiese-nah": Winterbild(
        "minispiele/flug-wiese-nah", 72, "Naher verschneiter Wiesenstreifen für das Flugrennen im Winter",
        "The meadow lies under snow; single dry straw-brown grass blades and stalks poke through it. The bushes are bare "
        "brown twigs loaded with snow, the wooden posts wear small snow caps.",
        ton=(0.92, 0.915, 0.895),
    ),
    "boden-grate-fern": Winterbild(
        "minispiele/boden-grate-fern", 90, "Ferne verschneite Berggrate für das Bodenrennen im Winter",
        "The distant mountains are cool blue-grey rock with snow fields. In front of them the ground lies under snow; the "
        "leafy trees and bushes keep their round silhouettes but are leafless and thickly frosted in grey-brown and "
        "blue-grey, the firs are dark blue-green with snow on their branches; the path is snowed in.",
        ton=(0.95, 0.92, 0.90),
    ),
    "boden-hang": Winterbild(
        "minispiele/boden-hang", 73, "Verschneiter Geröllhang für das Bodenrennen im Winter",
        "The whole slope is covered with calm, even, trodden snow; the slanted strata lines remain as faint blue-grey "
        "shadow lines and hatching, a few small stones and dry brown grass tufts poke through. The rocky ridge at the "
        "top is bare grey rock with snow on its ledges. Keep the slope calm and uncluttered.",
        ton=(0.91, 0.913, 0.90),
    ),
    "boden-rand-nah": Winterbild(
        "minispiele/boden-rand-nah", 74, "Naher verschneiter Felskanten- und Grasstreifen für das Bodenrennen im Winter",
        "The grass tufts are dry, frosted and straw-brown with snow lying on and between them; the dark slate ledges stay "
        "dark grey with a layer of snow on their upper edges.",
    ),
    "boden-brocken-1": Winterbild(
        "minispiele/boden-brocken-1", 86, "Felsbrocken mit Schneehaube für das Bodenrennen im Winter",
        "The big boulder is dark grey bare rock with strong ink lines: its left front face and its right face are both "
        "clearly dark stone without snow. Only a thin snow cap lies along the very top edge. The grass at its foot is dry brown and frosted.",
        kachelbar=False, skala=4,
    ),
    "boden-brocken-2": Winterbild(
        "minispiele/boden-brocken-2", 76, "Breiter Felsbrocken mit Schneehaube für das Bodenrennen im Winter",
        "The wide boulder stays dark grey rock with strong ink lines on all its side faces, a snow cap lies only on its "
        "top. The grass at its foot is dry brown and frosted.",
        kachelbar=False, skala=4,
    ),
    "boden-geroell": Winterbild(
        "minispiele/boden-geroell", 77, "Geröllfeld mit Schneeresten für das Bodenrennen im Winter",
        "The loose scree stones stay clearly visible as dark grey and brown-grey stones with strong ink outlines; a "
        "little snow lies in the gaps between them and on a few stones. Any grass is dry brown.",
        kachelbar=False, skala=4,
    ),
    "boden-felsplatte": Winterbild(
        "minispiele/boden-felsplatte", 78, "Freigewehte Felsplatte für das Bodenrennen im Winter",
        "The flat rock slab has been swept clear by the wind: its smooth top stays bare warm grey stone, a little snow "
        "lies only along its edges. Any grass is dry brown.",
        kachelbar=False, skala=4,
    ),
}


def _grundbild(w: Winterbild) -> Image.Image:
    return Image.open(APP_BILDER / f"{w.grundbild}.webp").convert("RGBA")


def _auf16(n: int) -> int:
    return -(-n // 16) * 16


def _vorlage(w: Winterbild) -> tuple[Image.Image, tuple[int, int]]:
    """Vorlage auf einfarbigem Grund (Maße als Vielfache von 16) und die Lage des Grundbilds darin."""
    bild = _grundbild(w)
    if w.skala != 1:
        bild = bild.resize((bild.width * w.skala, bild.height * w.skala), Image.LANCZOS)
    rand = RAND if w.kachelbar else 32
    b, h = _auf16(bild.width + 2 * rand), _auf16(bild.height + 32)
    # Ebenen stehen auf der Unterkante, Einzelstücke bekommen ringsum Luft
    y = h - bild.height if w.kachelbar else (h - bild.height) // 2
    vorlage = Image.new("RGB", (b, h), GRUND)
    for x in ((rand - bild.width, rand, rand + bild.width) if w.kachelbar else (rand,)):
        vorlage.paste(bild, (x, y), bild)
    return vorlage, (rand, y)


def _manifest_eintrag(name: str, w: Winterbild) -> None:
    """Eintrag des Grundbilds mit anderer Datei und Quelle (gleicher Umriss, gleiche Maße), geladen erst bei Bedarf."""
    pfad = APP_BILDER / "manifest.json"
    manifest = json.loads(pfad.read_text(encoding="utf-8"))
    schluessel = f"{w.grundbild}-winter"
    manifest[schluessel] = {**manifest[w.grundbild], "datei": f"{schluessel}.webp", "quelle": f"{WERKZEUG}: {name} s{w.seed}",
                             "vorladen": "bedarf"}
    pfad.write_text(json.dumps(dict(sorted(manifest.items())), ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def _ausgerichtet(vorlage: Image.Image, bearbeitet: Image.Image) -> tuple[np.ndarray, tuple[int, int]]:
    """Bearbeitung auf die Vorlage geschoben (Phasenkorrelation der Kanten)."""
    e = np.asarray(bearbeitet.convert("RGB").resize(vorlage.size, Image.LANCZOS), np.float32)

    def kanten(a: np.ndarray) -> np.ndarray:
        gy, gx = np.gradient(a.mean(axis=2))
        k = np.hypot(gx, gy)
        return k - k.mean()

    f = np.fft.rfft2(kanten(np.asarray(vorlage, np.float32))) * np.conj(np.fft.rfft2(kanten(e)))
    korrelation = np.fft.irfft2(f / np.maximum(np.abs(f), 1e-6), s=e.shape[:2])
    dy, dx = np.unravel_index(int(korrelation.argmax()), korrelation.shape)
    dy, dx = (int(d) if d < n // 2 else int(d) - n for d, n in zip((dy, dx), e.shape[:2]))
    if max(abs(dx), abs(dy)) > DRIFT_MAX:
        raise SystemExit(f"Bearbeitung um {dx}/{dy} px verschoben – anderen Seed nehmen")
    return np.roll(e, (dy, dx), axis=(0, 1)), (dx, dy)


def _kachel(e: np.ndarray, rand: int, breite: int) -> np.ndarray:
    """Schneidet die Kachel aus und blendet am linken Rand aus der gemalten Fortsetzung rechts hinüber."""
    kachel = e[:, rand:rand + breite].copy()
    u = np.linspace(0.0, 1.0, rand, dtype=np.float32)
    w = (u * u * (3.0 - 2.0 * u))[None, :, None]
    kachel[:, :rand] = e[:, rand + breite:rand + breite + rand] * (1.0 - w) + kachel[:, :rand] * w
    return kachel


def _ohne_saum(rgb: np.ndarray, alpha: np.ndarray) -> np.ndarray:
    """Halbdeckende Randpixel bekommen die Farbe des nächsten deckenden Pixels."""
    from scipy import ndimage  # noqa: PLC0415
    _, naechster = ndimage.distance_transform_edt(alpha < 250, return_indices=True)
    return rgb[naechster[0], naechster[1]]


def _pfade(name: str, w: Winterbild) -> tuple[Path, Path]:
    return ORDNER / name / "vorlage.png", ORDNER / name / f"winter-s{w.seed}.png"


def erzeugen(name: str) -> None:
    w = WINTER[name]
    vorlage_pfad, roh_pfad = _pfade(name, w)
    vorlage_pfad.parent.mkdir(parents=True, exist_ok=True)
    vorlage, _ = _vorlage(w)
    vorlage.save(vorlage_pfad)
    if roh_pfad.exists():
        print(f"{name}: s{w.seed} liegt schon vor", flush=True)
        return
    t = _qwen_mit_wiederholung(RAHMEN.format(motiv=w.motiv), roh_pfad, breite=vorlage.width, hoehe=vorlage.height,
                               seed=w.seed, refs=[vorlage_pfad])
    print(f"{name}: s{w.seed} fertig ({t:.1f} s)", flush=True)


def liefern(name: str) -> None:
    w = WINTER[name]
    _, roh_pfad = _pfade(name, w)
    if not roh_pfad.exists():
        raise SystemExit(f"Fehlt: {roh_pfad} – zuerst `erzeugen` ausführen")
    grund = _grundbild(w)
    vorlage, (x, y) = _vorlage(w)
    e, drift = _ausgerichtet(vorlage, Image.open(roh_pfad))
    h = grund.height * w.skala
    e = e[y:y + h]
    rgb = _kachel(e, x, grund.width) if w.kachelbar else e[:, x:x + grund.width * w.skala]
    rgb = (rgb * np.array(w.ton, np.float32)).clip(0, 255).astype(np.uint8)
    if w.skala != 1:
        rgb = np.asarray(Image.fromarray(rgb).resize(grund.size, Image.LANCZOS))
    alpha = np.asarray(grund.getchannel("A"))
    bild = Image.fromarray(np.dstack([_ohne_saum(rgb, alpha), alpha]))

    schluessel = f"{w.grundbild}-winter"
    ziel = APP_BILDER / f"{schluessel}.webp"
    bild.save(ziel, "WEBP", quality=LIEFER_GUETE, alpha_quality=LIEFER_ALPHA, method=6)
    herkunft = {
        "art": "minispiel-parallax" if w.kachelbar else "minispiel-gelaende",
        "schluessel": schluessel,
        "stil": "papier-federaquarell",
        "modell": qwen.MODELL_TURBO,
        "werkzeug": WERKZEUG,
        "seed": w.seed,
        "verfahren": "Bearbeitung des Grundbilds (Qwen-Edit) -> ausgerichtet"
                     + (" -> Kachelrand überblendet" if w.kachelbar else "") + " -> Ton -> Alphakanal des Grundbilds",
        "ton": list(w.ton),
        "beschreibung": w.beschreibung,
        "grundbild": w.grundbild,
        "prompt": RAHMEN.format(motiv=w.motiv),
        "datum": date.today().isoformat(),
        "groesse": list(bild.size),
    }
    ziel.with_suffix(".herkunft.json").write_text(json.dumps(herkunft, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    _manifest_eintrag(name, w)
    print(f"Geliefert: {schluessel} {bild.size}, Versatz {drift}, {ziel.stat().st_size / 1024:.0f} KB", flush=True)


def main() -> None:
    aktionen = {"erzeugen": erzeugen, "liefern": liefern}
    if len(sys.argv) < 2 or sys.argv[1] not in aktionen:
        raise SystemExit("Aufruf: rennen_winter.py erzeugen|liefern [bild …]")
    namen = sys.argv[2:] or list(WINTER)
    for name in namen:
        if name not in WINTER:
            raise SystemExit(f"Unbekanntes Bild: {name} (bekannt: {', '.join(WINTER)})")
    for name in namen:
        aktionen[sys.argv[1]](name)


if __name__ == "__main__":
    main()
