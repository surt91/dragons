"""Stadt: den neu aufgebauten Abschnitt Drachenhändler (Drachenmaß) in die umgezeichnete Stadt setzen.

Teilneubau aus der Maßstabs-Durchsicht (layout.STADT_HAENDLER): Der linke Abschnitt x 0–993 entsteht nach der Skizze
`skizze-stadt-haendler` (Katalog `stadt-haendler`), die über der umgezeichneten Stadt liegt. Das Ergebnis wird auf
Bühnengröße gebracht, am unveränderten rechten Teil (x 790–990) per Phasenkorrelation auf die umgezeichnete Stadt
geschoben und zwischen x 690 und 745 weich eingeblendet. Ergebnis: `roh/papier/umzeichnen/stadt/stadt/<basis>-haendler-
s<seed>.webp` mit Herkunft (beide Quellen); geliefert wird es mit `umzeichnen.py liefern stadt/stadt=<stem>`.

Aufruf: python3 -I werkzeuge/raeume/stadt_haendler.py <seed> [--bogen=/tmp/vergleich.jpg]
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

sys.path.insert(0, str(Path(__file__).resolve().parent))
from bausteine import PAPIER  # noqa: E402
from layout import STADT_HAENDLER as ST  # noqa: E402

ORDNER = PAPIER / "umzeichnen" / "stadt" / "stadt"
BLENDE = (690, 745)        # weicher Übergang (Bühnenpixel)
VERGLEICH = (790, 990)     # rechter, unveränderter Teil des Ausschnitts: daran wird ausgerichtet


def _versatz(a: np.ndarray, b: np.ndarray) -> tuple[int, int]:
    """Verschiebung (dy, dx), um b auf a zu legen (Phasenkorrelation auf Graustufen)."""
    fa, fb = np.fft.fft2(a - a.mean()), np.fft.fft2(b - b.mean())
    r = fa * np.conj(fb)
    korr = np.abs(np.fft.ifft2(r / (np.abs(r) + 1e-9)))
    dy, dx = np.unravel_index(np.argmax(korr), korr.shape)
    h, w = a.shape
    return (dy - h if dy > h // 2 else dy), (dx - w if dx > w // 2 else dx)


def zusammensetzen(seed: int) -> str:
    basis_stem = ST["basis"]
    basis = Image.open(ORDNER / f"{basis_stem}.webp").convert("RGB")
    B = ST["ausschnitt"]
    neu = Image.open(PAPIER / f"stadt-haendler-s{seed}.png").convert("RGB").resize((B, basis.height), Image.LANCZOS)
    grau = lambda im: np.asarray(im.convert("L")).astype(np.float32)  # noqa: E731
    v0, v1 = VERGLEICH
    dy, dx = _versatz(grau(basis.crop((v0, 0, v1, basis.height))), grau(neu.crop((v0, 0, v1, basis.height))))
    neu_a = np.asarray(neu).astype(np.float32)
    # verschieben mit Randwiederholung (np.roll trüge die obersten Zeilen an den unteren Rand)
    neu_a = ndimage.shift(neu_a, (dy, dx, 0), order=0, mode="nearest")
    aus = np.asarray(basis).astype(np.float32).copy()
    b0, b1 = BLENDE
    t = np.clip((np.arange(B) - b0) / (b1 - b0), 0, 1)[None, :, None]   # 0 = neu, 1 = umgezeichnet
    aus[:, :B] = neu_a * (1 - t) + aus[:, :B] * t
    stem = f"{basis_stem}-haendler-s{seed}"
    Image.fromarray(aus.clip(0, 255).astype(np.uint8)).save(ORDNER / f"{stem}.webp", quality=92, method=6)
    meta_basis = json.loads((ORDNER / f"{basis_stem}.json").read_text())
    meta_neu = json.loads((PAPIER / f"stadt-haendler-s{seed}.json").read_text())
    meta = {**{k: v for k, v in meta_basis.items() if k != "messung"}, "messung": meta_basis.get("messung", {}),
            "urteil": "ansehen",
            "teilneubau": {"werkzeug": "werkzeuge/raeume/stadt_haendler.py", "abschnitt": [0, B], "blende": list(BLENDE),
                           "versatz": [int(dy), int(dx)], "quelle": {k: meta_neu[k] for k in (
                               "stem", "seed", "breite", "hoehe", "referenzen", "stil", "modell", "prompt") if k in meta_neu}}}
    (ORDNER / f"{stem}.json").write_text(json.dumps(meta, indent=1, ensure_ascii=False))
    print(f"{stem}: Versatz dy {dy}, dx {dx}")
    return stem


def main() -> None:
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if not args:
        raise SystemExit(__doc__)
    stem = zusammensetzen(int(args[0]))
    bogen = next((a.split("=", 1)[1] for a in sys.argv if a.startswith("--bogen=")), None)
    if bogen:
        Image.open(ORDNER / f"{stem}.webp").convert("RGB").crop((0, 0, 1300, 900)).save(bogen, quality=85)


if __name__ == "__main__":
    main()
