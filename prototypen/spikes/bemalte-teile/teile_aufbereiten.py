"""Spike „Bemalte Teile“: Rohbilder freistellen, zuschneiden, nahtlos machen und als teile-daten.js einbetten.

Aufruf (aus prototypen/spikes):
    python3 -I bemalte-teile/teile_aufbereiten.py [--kontrolle]

Die Teile werden als Data-URLs eingebettet, damit die Seite auch per file:// in WebGL funktioniert
(Bilder aus file:// würden die WebGL-Textur sonst als fremde Quelle sperren).
"""

import base64
import io
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

HIER = Path(__file__).resolve().parent
ROH, TEILE = HIER / "roh", HIER / "teile"

# Metadaten (normierte Koordinaten im zugeschnittenen Bild), per Kontrollbild bestimmt
META = {
    "koerper": {"bauchAb": 0.70},
    "kopf-kraeftig": {"halsSchnitt": 0.78, "verhaeltnis": 0.514, "auge": [0.6, 0.36, 0.07]},
    "kopf-schlank": {"halsSchnitt": 0.72, "verhaeltnis": 0.43, "auge": [0.66, 0.37, 0.065]},
    "spaten": {},
    "giftstachel": {},
    "stachel": {},
    "horn": {},
    "membran": {},
}
MAX_GROESSE = {"koerper": (1536, 360), "membran": (768, 768)}


def freistellen(bild: Image.Image) -> np.ndarray:
    """Grüner Chroma-Key → RGBA (Graustufe + Alpha), mit Entfärbung von Grünsäumen."""
    a = np.asarray(bild.convert("RGB")).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    gruen = g - np.maximum(r, b)
    alpha = 1.0 - np.clip((gruen - 25.0) / 70.0, 0.0, 1.0)
    grau = (r + b) / 2.0  # Grün ist verunreinigt, Rot und Blau tragen die Helligkeit
    return np.dstack([grau, grau, grau, alpha * 255.0])


def normieren(rgba: np.ndarray) -> np.ndarray:
    maske = rgba[..., 3] > 128
    werte = rgba[..., 0][maske] if maske.any() else rgba[..., 0].ravel()
    lo, hi = np.percentile(werte, 1.5), np.percentile(werte, 98.5)
    grau = np.clip((rgba[..., 0] - lo) / max(1.0, hi - lo), 0, 1) * 235 + 10
    out = rgba.copy()
    out[..., 0] = out[..., 1] = out[..., 2] = grau
    return out


def zuschneiden(rgba: np.ndarray, rand: int = 4) -> np.ndarray:
    ys, xs = np.where(rgba[..., 3] > 20)
    y0, y1 = max(0, ys.min() - rand), min(rgba.shape[0], ys.max() + rand + 1)
    x0, x1 = max(0, xs.min() - rand), min(rgba.shape[1], xs.max() + rand + 1)
    return rgba[y0:y1, x0:x1]


def nahtlos_x(rgba: np.ndarray, anteil: float = 0.18) -> np.ndarray:
    w = rgba.shape[1]
    o = int(w * anteil)
    rampe = np.linspace(0, 1, o)[None, :, None]
    kern = rgba[:, : w - o].copy()
    kern[:, :o] = rgba[:, w - o:] * (1 - rampe) + rgba[:, :o] * rampe
    return kern


def verarbeiten(name: str) -> tuple[np.ndarray, dict]:
    roh = Image.open(ROH / f"{name}.png")
    meta = dict(META.get(name, {}))
    if name == "membran":
        a = np.asarray(roh.convert("RGB")).astype(np.float32)
        g = a.mean(axis=2)
        rgba = np.dstack([g, g, g, np.full_like(g, 255.0)])
        rgba = nahtlos_x(rgba)
        rgba = np.transpose(nahtlos_x(np.transpose(rgba, (1, 0, 2))), (1, 0, 2))
    else:
        rgba = freistellen(roh)
        if name == "koerper":
            zeilen = rgba[..., 3].mean(axis=1)
            band = np.where(zeilen > 0.25 * 255)[0]
            rgba = rgba[band.min(): band.max() + 1, 20:-20]
            rgba = nahtlos_x(rgba)
        elif name.startswith("kopf"):
            rgba = zuschneiden(rgba)
            schnitt = int(rgba.shape[0] * meta["halsSchnitt"])
            rgba = rgba[:schnitt]
            # Halsmitte an der Schnittkante → Ankerpunkt
            unten = np.where(rgba[-3, :, 3] > 128)[0]
            meta["hals"] = [round(float(unten.mean()) / rgba.shape[1], 4), 1.0]
            meta["halsBreite"] = round(float(unten.max() - unten.min()) / rgba.shape[1], 4)
            spalten = np.where(rgba[..., 3].max(axis=0) > 128)[0]
            meta["nase"] = round(float(spalten.max()) / rgba.shape[1], 4)
        else:
            rgba = zuschneiden(rgba)
            if name in ("spaten", "giftstachel"):
                erste = int(np.where(rgba[..., 3].max(axis=0) > 128)[0].min()) + 3
                links = np.where(rgba[:, erste, 3] > 128)[0]
                meta["ankerV"] = round(float(links.mean()) / rgba.shape[0], 4)
    rgba = normieren(rgba)
    bild = Image.fromarray(np.clip(rgba, 0, 255).astype(np.uint8), "RGBA")
    grenze = MAX_GROESSE.get(name, (900, 900))
    bild.thumbnail(grenze, Image.LANCZOS)
    return np.asarray(bild), meta


def kontrollbild(name: str, rgba: np.ndarray, meta: dict) -> None:
    bild = Image.fromarray(rgba, "RGBA")
    hg = Image.new("RGBA", bild.size, (236, 233, 228, 255))
    hg.alpha_composite(bild)
    z = ImageDraw.Draw(hg)
    w, h = hg.size
    for i in range(1, 10):
        z.line([(w * i / 10, 0), (w * i / 10, h)], fill=(0, 120, 255, 255), width=1)
        z.line([(0, h * i / 10), (w, h * i / 10)], fill=(0, 120, 255, 255), width=1)
    if "bauchAb" in meta:
        z.line([(0, h * meta["bauchAb"]), (w, h * meta["bauchAb"])], fill=(255, 0, 0, 255), width=3)
    if "hals" in meta:
        x, y = meta["hals"][0] * w, h - 4
        z.ellipse([x - 8, y - 8, x + 8, y + 8], outline=(255, 0, 0, 255), width=3)
    hg.convert("RGB").save(f"/tmp/turing/kontrolle-{name}.png")


def main() -> None:
    TEILE.mkdir(exist_ok=True)
    daten = {}
    for name in META:
        rgba, meta = verarbeiten(name)
        Image.fromarray(rgba, "RGBA").save(TEILE / f"{name}.png")
        puffer = io.BytesIO()
        Image.fromarray(rgba, "RGBA").save(puffer, "PNG", optimize=True)
        daten[name] = {"url": "data:image/png;base64," + base64.b64encode(puffer.getvalue()).decode(), "meta": meta}
        if "--kontrolle" in sys.argv:
            kontrollbild(name, rgba, meta)
        print(name, rgba.shape[1], "x", rgba.shape[0], meta)
    (HIER / "teile-daten.js").write_text("// Erzeugt von teile_aufbereiten.py – nicht von Hand bearbeiten.\nwindow.TEILE = "
                                         + json.dumps(daten) + ";\n")


if __name__ == "__main__":
    main()
