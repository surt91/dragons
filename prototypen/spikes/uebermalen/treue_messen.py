"""Spike „Übermalen“: Silhouetten-Treue (IoU) zwischen Vorlage und Übermalung messen.

Aufruf (aus prototypen/spikes):
    python3 -I uebermalen/treue_messen.py
Schreibt treue.json und Differenzbilder nach differenzen/ (grün = nur Vorlage, magenta = nur Übermalung).
"""

import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

HIER = Path(__file__).resolve().parent
HG = np.array([236, 233, 228], dtype=np.float32)


def maske_vorlage(name: str) -> np.ndarray:
    a = np.asarray(Image.open(HIER / "masken" / f"{name}.png").convert("L"))
    return a < 128


def maske_ergebnis(pfad: Path) -> np.ndarray:
    a = np.asarray(Image.open(pfad).convert("RGB").resize((1536, 1024))).astype(np.float32)
    # Hintergrund aus den Bildrändern schätzen (das Modell trifft #ECE9E4 nicht exakt)
    rand = np.concatenate([a[:12].reshape(-1, 3), a[-12:].reshape(-1, 3), a[:, :12].reshape(-1, 3), a[:, -12:].reshape(-1, 3)])
    hg = np.median(rand, axis=0)
    m = np.abs(a - hg).sum(axis=2) > 30
    bild = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(5))
    return np.asarray(bild) > 128


def ausrichten(e: np.ndarray, v: np.ndarray) -> np.ndarray:
    def box(m):
        ys, xs = np.where(m)
        return ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    ey0, ey1, ex0, ex1 = box(e)
    vy0, vy1, vx0, vx1 = box(v)
    teil = Image.fromarray((e[ey0:ey1, ex0:ex1] * 255).astype(np.uint8)).resize((vx1 - vx0, vy1 - vy0), Image.NEAREST)
    aus = np.zeros_like(v)
    aus[vy0:vy1, vx0:vx1] = np.asarray(teil) > 128
    return aus


def main() -> None:
    (HIER / "differenzen").mkdir(exist_ok=True)
    ergebnis = {}
    for pfad in sorted((HIER / "ergebnisse").glob("*.png")):
        name = pfad.stem
        basis = name.split("-")[0]
        v, e = maske_vorlage(basis), maske_ergebnis(pfad)
        iou = float((v & e).sum() / max(1, (v | e).sum()))
        # nach Ausrichtung: Übermalung per Bounding Box auf die Vorlage skalieren und verschieben
        ea = ausrichten(e, v)
        iou_a = float((v & ea).sum() / max(1, (v | ea).sum()))
        ergebnis[name] = {"roh": round(iou, 3), "ausgerichtet": round(iou_a, 3)}
        e = ea
        diff = np.full(v.shape + (3,), 245, np.uint8)
        diff[v & e] = (150, 150, 150)
        diff[v & ~e] = (40, 170, 60)
        diff[~v & e] = (200, 40, 160)
        Image.fromarray(diff).resize((768, 512)).save(HIER / "differenzen" / f"{name}.png")
        print(f"{name:16s} IoU roh {iou:.3f}  ausgerichtet {iou_a:.3f}")
    (HIER / "treue.json").write_text(json.dumps(ergebnis, indent=2))


if __name__ == "__main__":
    main()
