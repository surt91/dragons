"""Probebilder: Raum aus dem Export zusammensetzen (Hintergrund + Requisiten, Figuren, Drachen an den Ankern).

Zum Beurteilen von Perspektive, Maßstab und Schatten, bevor die Bühne der App die Daten übernimmt. Das Verfahren
entspricht dem Spike (spiel.js/stil.css) und ist die Referenz für die App:
- Größe: Welthöhe bzw. -breite der Requisite × `massstab` des Ankers; Fußpunkt des Sprites auf dem Anker.
- Je Objekt zuerst die exportierte Schatten-Ebene multiplizieren (Sprites: export/<raum>/schatten/, In-situ:
  …-schatten.webp), dann die Objekt-Ebene darüber; Reihenfolge nach `z` aus der Export-JSON.
- Farbangleichung der Sprites, Prioritätsmasken (Hintergrund über Objekten, deren Fuß hinter der Maske liegt),
  Licht-Overlay und Vignette.
Drachen-Sprites werden optional aus `DRACHEN_ORDNER` (Umgebungsvariable, Standard `export/drachen/`, Maßstab
1,6 px/E) geladen und sonst ausgelassen (für echte Spielansichten im Papierstil dient `packages/app/werkzeuge/aufnehmen.sh`).
Eier sind Platzhalter (Ellipse in Schalenfarbe; im Spiel kommen sie aus DrachenRenderer.eiBild).

Aufruf: python3 -I werkzeuge/raeume/probebild.py [szene …] [--debug]   → werkzeuge/raeume/probebilder/<szene>.jpg
"""

from __future__ import annotations

import json
import os
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

sys.path.insert(0, str(Path(__file__).resolve().parent))
from aufbereiten import standflaeche  # noqa: E402
from bausteine import EXPORT, PROBEBILDER  # noqa: E402
from ebenen import faktor_bild, schatten_faktor  # noqa: E402

DRACHEN = Path(os.environ["DRACHEN_ORDNER"]) if "DRACHEN_ORDNER" in os.environ else EXPORT / "drachen"
DRACHEN_MASSSTAB = 1.6  # px je E im optionalen Drachen-Export
EI_WELT_H = 60


def schrift(groesse: int) -> ImageFont.ImageFont:
    for name in ("DejaVuSans.ttf", "/usr/share/fonts/TTF/DejaVuSans.ttf"):
        try:
            return ImageFont.truetype(name, groesse)
        except OSError:
            continue
    return ImageFont.load_default()


# ------------------------------------------------------------------ Bildoperationen

def angleichen(bild: Image.Image, a: dict) -> Image.Image:
    """Sättigung, Sepia, Kontrast, Helligkeit wie die CSS-Filter der Bühne."""
    rgba = np.asarray(bild.convert("RGBA"), np.float32)
    rgb = rgba[..., :3] / 255
    grau = (rgb * [0.299, 0.587, 0.114]).sum(axis=2, keepdims=True)
    rgb = grau + (rgb - grau) * a.get("saettigung", 1)
    sep = np.stack([(rgb * [0.393, 0.769, 0.189]).sum(2), (rgb * [0.349, 0.686, 0.168]).sum(2),
                    (rgb * [0.272, 0.534, 0.131]).sum(2)], axis=2)
    rgb = rgb + (sep - rgb) * a.get("sepia", 0)
    rgb = (rgb - 0.5) * a.get("kontrast", 1) + 0.5
    rgb = rgb * a.get("helligkeit", 1)
    rgba[..., :3] = np.clip(rgb, 0, 1) * 255
    return Image.fromarray(rgba.astype(np.uint8))


def ei_bild(farbe, h: int) -> Image.Image:
    """Platzhalter-Ei: Eiform in Schalenfarbe mit Glanz und Sprenkeln."""
    w = round(h * 0.74)
    bild = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    a = np.zeros((h, w), np.float32)
    rgb = np.zeros((h, w, 3), np.float32)
    yy, xx = np.mgrid[0:h, 0:w]
    v = (yy + 0.5) / h * 2 - 1
    u = (xx + 0.5) / w * 2 - 1
    breite = np.sqrt(np.clip(1 - v * v, 0, 1)) * (1 - 0.18 * (-v))  # oben schmaler
    innen = np.abs(u) <= breite
    a[innen] = 1
    licht = np.clip(1.15 - 0.55 * np.hypot(u + 0.35, v + 0.4), 0.45, 1.2)
    rgb[:] = np.asarray(farbe, np.float32)[None, None, :] / 255
    rgb *= licht[..., None]
    rng = np.random.default_rng(7)
    for _ in range(14):
        cx, cy, r = rng.uniform(-0.6, 0.6), rng.uniform(-0.6, 0.7), rng.uniform(0.04, 0.09)
        flecken = np.hypot(u - cx, v - cy) < r
        rgb[flecken] *= 0.7
    rgba = np.dstack([np.clip(rgb, 0, 1) * 255, a * 255]).astype(np.uint8)
    return Image.fromarray(rgba).filter(ImageFilter.SMOOTH)


# ------------------------------------------------------------------ Laden

class Export:
    def __init__(self) -> None:
        self.gemeinsam = json.loads((EXPORT / "gemeinsam.json").read_text())
        self.alle = json.loads((EXPORT / "bilder.json").read_text())
        self._raeume: dict[str, dict] = {}

    def raum(self, rid: str) -> dict:
        if rid not in self._raeume:
            self._raeume[rid] = json.loads((EXPORT / f"{rid}.json").read_text())
        return self._raeume[rid]

    def bild(self, raum: dict, ziel: str) -> tuple[Image.Image, dict]:
        meta = raum["bilder"].get(ziel) or self.gemeinsam["bilder"].get(ziel) or self.alle.get(ziel)
        if meta is None:
            raise KeyError(ziel)
        return Image.open(EXPORT / meta["datei"]).convert("RGBA"), meta


def _schatten_laden(datei: str, b: float, h: float) -> Image.Image:
    return Image.open(EXPORT / datei).convert("RGB").resize((max(1, round(b)), max(1, round(h))), Image.BILINEAR)


def boxtuer_bauen(bild: Image.Image, anker: dict, spiegeln: bool) -> dict:
    """Boxtür-Pose als Platzhalter (wie in der App, bis die Darstellung die Pose liefert): Kopf und oberer Hals des
    stehenden Drachen (vorderes Drittel, obere 60 % der Silhouette), die Unterkante sitzt auf der Türkante, die Mitte
    des Halses an der Unterkante auf dem Anker. Ohne Schatten: Der Kopf schaut über die Tür."""
    a = np.asarray(bild)[..., 3]
    ys, xs = np.where(a > 128)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    kopf = bild.crop((int(x1 - 0.36 * (x1 - x0)), int(y0), int(x1), int(y0 + 0.6 * (y1 - y0))))
    if spiegeln:
        kopf = kopf.transpose(Image.FLIP_LEFT_RIGHT)
    unten = np.where(np.asarray(kopf)[-3:, :, 3].max(axis=0) > 128)[0]
    hals = float(unten.mean()) if len(unten) else kopf.width / 2
    kante = anker.get("kante", anker["y"])
    return {"bild": kopf, "x0": anker["x"] - hals, "y0": kante - kopf.height, "y": anker["y"], "drache": True}


def objekt_bauen(ex: Export, raum: dict, anker: dict, inhalt: dict) -> dict | None:
    """Objekt-Ebene (skaliert, Lage) und Schatten-Ebene (Faktorbild, Lage in Bühnenpixeln) für einen Anker."""
    m = anker.get("massstab", 1.0)
    welt: dict = {}
    ohne_schatten = inhalt.get("ohne_schatten") or anker.get("flaeche") == "wand"
    if "insitu" in inhalt and anker.get("insitu"):
        ins = anker["insitu"]
        o = ins["bild"]
        s = ins["schatten"]
        return {"bild": Image.open(EXPORT / o["datei"]).convert("RGBA"), "x0": o["x"], "y0": o["y"],
                "y": ins["fuss_y"], "fest": True, "schatten": (_schatten_laden(s["datei"], s["b"], s["h"]), s["x"], s["y"])}
    sprite_id = None
    if "drache" in inhalt or "ei" in inhalt:
        if "drache" in inhalt:
            drachen_pfad = DRACHEN / f"{inhalt['drache']}.webp"
            if not drachen_pfad.exists():
                raise KeyError(f"drache:{inhalt['drache']}")
            bild = Image.open(drachen_pfad).convert("RGBA")
            f = m / DRACHEN_MASSSTAB * inhalt.get("faktor", 1)
            bild = bild.resize((max(1, round(bild.width * f)), max(1, round(bild.height * f))), Image.LANCZOS)
            if anker.get("pose") == "boxtuer":
                return boxtuer_bauen(bild, anker, bool(inhalt.get("spiegeln") or anker.get("spiegeln")))
            if inhalt.get("spiegeln") or anker.get("spiegeln"):
                bild = bild.transpose(Image.FLIP_LEFT_RIGHT)
        else:
            bild = ei_bild(inhalt["ei"], max(4, round(EI_WELT_H * m * inhalt.get("faktor", 1))))
        st = standflaeche(np.asarray(bild)[..., 3])
        fu = st["schwerpunkt"][0] * bild.width if "drache" in inhalt else bild.width / 2
        fv = st["fuss"][1] * bild.height
        x0 = anker["x"] - fu
        if "grenzen" in anker:   # wie die App: Drache bleibt in seiner Box (inGrenzen)
            g0, g1 = anker["grenzen"]
            x0 = (g0 + g1 - bild.width) / 2 if bild.width >= g1 - g0 else min(max(x0, g0), g1 - bild.width)
            fu = anker["x"] - x0
        o = {"bild": bild, "x0": x0, "y0": anker["y"] - fv, "y": anker["y"], "drache": "drache" in inhalt}
        if not ohne_schatten:
            # zur Laufzeit wie in der App: ebenen.schatten_faktor auf der Silhouette
            faktor, ox, oy = schatten_faktor(np.asarray(bild, np.float32)[..., 3] / 255, (fu, fv), st["stand"],
                                             raum["licht"], 1.0, drache="drache" in inhalt)
            o["schatten"] = (faktor_bild(faktor), o["x0"] + ox, o["y0"] + oy)
        return o
    if "figur" in inhalt:
        sprite_id = ex.gemeinsam["figuren"][inhalt["figur"]]["figur"]
        welt = ex.gemeinsam["figuren"][inhalt["figur"]]["welt"]
    elif "requisite" in inhalt:
        req = raum["requisiten"][inhalt["requisite"]]
        sprite_id = req.get("varianten", {}).get(inhalt.get("variante"), req.get("sprite"))
        if "stufen" in req:
            sprite_id = req["stufen"][str(inhalt.get("stufe", 1))]
        if inhalt.get("winter") and "winter" in req:
            sprite_id = req["winter"].get(sprite_id, sprite_id)
        welt = req.get("welt", {})
        if "welt_varianten" in req and inhalt.get("variante") in req["welt_varianten"]:
            welt = req["welt_varianten"][inhalt["variante"]]
    elif "sprite" in inhalt:
        sprite_id = inhalt["sprite"]
        welt = inhalt.get("welt", {})
    else:
        return None
    bild, meta = ex.bild(raum, sprite_id)
    if "b" in inhalt:            # feste Anzeigebreite (Gebäude im Hof)
        b = inhalt["b"]
        h = b * bild.height / bild.width
    elif "h" in welt:
        h = welt["h"] * m * inhalt.get("faktor", 1)
        b = h * bild.width / bild.height
    else:
        b = welt.get("b", 100) * m * inhalt.get("faktor", 1)
        h = b * bild.height / bild.width
    bild = bild.resize((max(1, round(b)), max(1, round(h))), Image.LANCZOS)
    x0 = anker["x"] - meta["fuss"][0] * bild.width
    y0 = anker["y"] - meta["fuss"][1] * bild.height
    o = {"bild": bild, "x0": x0, "y0": y0, "y": anker["y"]}
    ebene = raum.get("ebenen", {}).get(sprite_id)
    if ebene and not ohne_schatten:
        s = ebene["schatten"]
        o["schatten"] = (_schatten_laden(s["datei"], s["b"] * bild.width, s["h"] * bild.height),
                         x0 + s["x"] * bild.width, y0 + s["y"] * bild.height)
    return o


def _einfuegen(groesse, bild: Image.Image, x: float, y: float, leer) -> np.ndarray:
    ebene = Image.new(bild.mode, groesse, leer)
    ebene.paste(bild, (round(x), round(y)), bild if bild.mode == "RGBA" else None)
    return np.asarray(ebene, np.float32)


def zusammensetzen(ex: Export, rid: str, hg_id: str, belegung: dict, jahreszeit: str | None = None,
                   debug: bool = False, titel: str = "", extra_licht: list | None = None,
                   objekte_aus: list | None = None) -> Image.Image:
    raum = ex.raum(rid)
    hg = raum["hintergruende"][hg_id]
    bild_id = hg.get("jahreszeiten", {}).get(jahreszeit, hg["bild"]) if jahreszeit else hg["bild"]
    grund_bild, _ = ex.bild(raum, bild_id)
    grund_bild = grund_bild.convert("RGB")
    groesse = grund_bild.size
    licht = {**raum["licht"], **hg.get("licht", {})}
    grund = np.asarray(grund_bild, np.float32)
    leinwand = grund.copy()
    objekte = []
    for anker_id, inhalt in belegung.items():
        anker = inhalt if anker_id.startswith("@") else hg["anker"][anker_id]
        try:
            o = objekt_bauen(ex, raum, anker, inhalt)
        except KeyError as fehler:
            print(f"  {anker_id}: Bild {fehler} fehlt – ausgelassen")
            continue
        if o is None:
            continue
        o.update(anker=anker, inhalt=inhalt, id=anker_id)
        objekte.append(o)
    # Reihenfolge wie in der App: z aus dem Export (ebene · 10000 + Fuß-y, Eier direkt nach ihrem Nest)
    objekte.sort(key=lambda o: o["anker"].get("z", o["anker"].get("ebene", 2) * 10000 + o["y"]))
    if objekte_aus is not None:
        objekte_aus.extend(objekte)
    masken = sorted(hg.get("masken", []), key=lambda m: m["z"])
    angewandt = set()

    def maske_anwenden(m: dict) -> None:
        mb = Image.new("L", groesse, 0)
        ImageDraw.Draw(mb).polygon([tuple(p) for p in m["punkte"]], fill=255)
        mk = np.asarray(mb.filter(ImageFilter.GaussianBlur(1)), np.float32)[..., None] / 255
        leinwand[:] = leinwand * (1 - mk) + grund * mk

    for o in objekte:
        for i, m in enumerate(masken):
            if i not in angewandt and m["z"] <= o["y"] and o["anker"].get("ebene", 2) >= 2:
                maske_anwenden(m)
                angewandt.add(i)
        # 1. Schatten-Ebene multiplizieren, 2. Objekt-Ebene darüber
        if o.get("schatten"):
            sbild, sx, sy = o["schatten"]
            leinwand *= _einfuegen(groesse, sbild, sx, sy, (255, 255, 255)) / 255
        spr = o["bild"]
        if not o.get("fest"):
            a = licht.get("angleichung", {})
            spr = angleichen(spr, a if not o.get("drache") else {**a, "sepia": a.get("sepia", 0) + 0.04})
        e = _einfuegen(groesse, spr, o["x0"], o["y0"], (0, 0, 0, 0))
        al = e[..., 3:4] / 255
        leinwand[:] = leinwand * (1 - al) + e[..., :3] * al
    for i, m in enumerate(masken):
        if i not in angewandt:
            maske_anwenden(m)
    # Licht-Overlay und Vignette
    ov = licht.get("overlay", {})
    w, h = groesse
    y, x = np.ogrid[0:h, 0:w]
    for lq in [ov] + list(extra_licht or []):
        if not lq.get("staerke"):
            continue
        r = np.hypot((x - lq.get("x", 0.1) * w) / (0.8 * w), (y - lq.get("y", 0) * h) / (0.7 * h))
        g = np.clip(1 - r, 0, 1)[..., None] * lq["staerke"]
        f = np.asarray(lq.get("farbe", [255, 228, 170]), np.float32)
        leinwand[:] = 255 - (255 - leinwand) * (1 - g * f / 255)  # Bildschirm-Mischung
    if ov.get("vignette"):
        r = np.hypot((x - w / 2) / (w / 2), (y - h / 2) / (h / 2))
        leinwand *= (1 - ov["vignette"] * np.clip(r - 0.55, 0, 1) ** 1.5)[..., None]
    ergebnis = Image.fromarray(np.clip(leinwand, 0, 255).astype(np.uint8))
    if debug:
        z = ImageDraw.Draw(ergebnis, "RGBA")
        f = schrift(13)
        for m in hg.get("masken", []):
            z.polygon([tuple(p) for p in m["punkte"]], outline=(170, 60, 255, 255))
        for hs in hg.get("hotspots", []):
            z.polygon([tuple(p) for p in hs["punkte"]], outline=(255, 220, 90, 230))
        for aid, a in hg.get("anker", {}).items():
            z.ellipse([a["x"] - 4, a["y"] - 4, a["x"] + 4, a["y"] + 4], fill=(255, 60, 60, 255))
            z.text((a["x"] + 6, a["y"] - 6), aid, fill=(255, 255, 255), font=f, stroke_width=2, stroke_fill=(0, 0, 0))
    if titel:
        z = ImageDraw.Draw(ergebnis)
        z.text((14, groesse[1] - 30), titel, fill=(255, 250, 235), font=schrift(18), stroke_width=3,
               stroke_fill=(30, 20, 10))
    return ergebnis


# ------------------------------------------------------------------ Szenen (Belegung je Probebild)
from probeszenen import SZENEN  # noqa: E402


def main() -> None:
    namen = [a for a in sys.argv[1:] if not a.startswith("--")] or list(SZENEN)
    debug = "--debug" in sys.argv
    ex = Export()
    PROBEBILDER.mkdir(parents=True, exist_ok=True)
    for name in namen:
        sz = SZENEN[name]
        bild = zusammensetzen(ex, sz["raum"], sz["hg"], sz["belegung"], sz.get("jahreszeit"), debug,
                              sz.get("titel", name), sz.get("licht"))
        if bild.width > 1600:
            bild = bild.resize((1600, round(bild.height * 1600 / bild.width)), Image.LANCZOS)
        ziel = PROBEBILDER / f"{name}{'-debug' if debug else ''}.jpg"
        bild.save(ziel, quality=74, optimize=True)
        print(ziel)


if __name__ == "__main__":
    main()
