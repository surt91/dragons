"""Verfahren A: Geräte und Figuren an festen Stellplätzen in situ malen und per Differenzmaske herauslösen.

Grundlage bleibt das Sprite (Verfahren B); ein In-situ-Ausschnitt ist eine optionale Veredelung für genau einen
Stellplatz auf genau einem Hintergrund. Ablauf (nach dem Spike, siehe dessen README „Nachauftrag“):

1. erzeugen: Der leere Hintergrund (Rohbild der gewählten Fassung) bekommt einen **roten Zielrahmen** an der
   Stelle des Ankers. Größe = Welthöhe der Requisite × Maßstab des Ankers, Seitenverhältnis aus dem Sprite. Qwen
   bearbeitet das Bild mit dem Sprite als zweiter Referenz („Place the … exactly inside the red frame … then remove
   the red frame“). Ergebnis: roh/insitu/<raum>-<hg>-<anker>-s<seed>.png (+ JSON, PNGs nicht versioniert).
2. ausschneiden: Bearbeitung auf das Original **registrieren** (Maßstab 0,95–1,05 + Verschiebung per
   Phasenkorrelation), Farbdrift im Ring um das Rechteck linear ausgleichen, **Differenzmaske** der weichgezeichneten
   Bilder nur im Rechteck (hohe Schwelle: Gerät, niedrige: angrenzender Schatten), Öffnen/Schließen/Löcher füllen,
   weiche Kante nur nach innen. Zwei Ebenen: **Objekt** (nur Gerätepixel; reine Abdunklung gilt als Schatten, große
   Lücken zwischen Geräteteilen bleiben offen) und **Schatten** (Luminanz bearbeitet/original, auf [0, 1] begrenzt,
   geglättet, multiplikativ). **Nieten-Filter**: Änderung vorhanden, Fußpunkt und Mitte nahe am Anker, **Maßstab 0,72–1,28 der
   Sollhöhe**, wenig Drift, Maske nicht am Rand abgeschnitten. Bester Treffer je Stellplatz (oder Handauswahl in
   auswahl.json unter „insitu/<raum>/<hg>/<anker>“; Wert „-“ erzwingt den Rückfall auf das Sprite).
   Ergebnis: export/<raum>/insitu/<hg>-<anker>.webp (Objekt), -schatten.webp, -umriss, -glanz und
   export/insitu.json. Ohne Treffer
   bleibt der Anker beim Sprite (**Rückfall**). Diagnosebögen: roh/insitu/diagnose-<raum>-<hg>.jpg.

Aufruf (aus dem Projektwurzelverzeichnis):
    python3 -I werkzeuge/raeume/insitu.py erzeugen [--raum=labor] [--hg=1,2,3] [--nur=anker,…] [--seeds=1,3]
    python3 -I werkzeuge/raeume/insitu.py ausschneiden [--raum=labor]
"""

from __future__ import annotations

import json
import sys
import tempfile
import time
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "comfyui"))
import qwen  # noqa: E402
from aufbereiten import buehne_bild  # noqa: E402
from bausteine import (AUSWAHL_DATEI, BUEHNE, EXPORT, GEWAEHLT, PAPIER, ROH, VERWEIS, WURZEL,  # noqa: E402
                       auswahl_laden, blob_sha1, herkunft_schreiben, rohpfad)
from raeume import FIGUREN, INSITU, RAEUME, REQUISITEN  # noqa: E402

ORDNER = ROH / "insitu"

# Papiertheater (ADR 0015): Der Gegenstand wird im Druckbild des Raums gezeichnet (Stilverweis aus werkzeuge/stile,
# `VERWEIS`) und wirft keinen gemalten Schatten – den leichten Schatten zeichnet die Bühne (ebenen.py, `papier`).
MARKE_REF = ("Image 1 shows a room with a red rectangular frame drawn on it. Place the {kurz} from image 2 exactly "
             "inside the red frame, filling it: {desc}. Its lowest point stands on the {flaeche} at the bottom edge "
             "of the frame. Redraw it from the same camera angle as the room, in the same light and with the same "
             "line width as the room around it; it casts no shadow, and no shadow is painted anywhere. Then remove "
             "the red frame completely and keep everything else in image 1 exactly unchanged. " + VERWEIS)


def argument(name: str, standard: list[str]) -> list[str]:
    for a in sys.argv:
        if a.startswith(f"--{name}="):
            return a.split("=", 1)[1].split(",")
    return standard


def sprite_ziel(raum: str, anker_id: str, spec: dict) -> str:
    return f"figuren/{spec['figur']}" if "figur" in spec else REQUISITEN[anker_id]["sprite"]


def sollgroesse(raum: str, hg: str, anker_id: str) -> tuple[int, int, dict]:
    """Zielrahmen (Breite, Höhe) in Bühnenpixeln aus Weltgröße × Maßstab und Seitenverhältnis des Sprites."""
    spec = INSITU[raum][anker_id]
    anker = RAEUME[raum]["hintergruende"][hg]["anker"][anker_id]
    welt = FIGUREN[spec["figur"]]["welt"] if "figur" in spec else REQUISITEN[anker_id]["welt"]
    manifest = json.loads((EXPORT / "bilder.json").read_text())
    meta = manifest[sprite_ziel(raum, anker_id, spec)]
    seiten = meta["breite"] / meta["hoehe"]
    if "h" in welt:
        h = welt["h"] * anker["massstab"]
        b = h * seiten
    else:
        b = welt["b"] * anker["massstab"]
        h = b / seiten
    return round(b), round(h), anker


def rechteck_um(anker: dict, b: int, h: int) -> tuple[int, int, int, int]:
    """Ausschnitt relativ zum Anker: großzügig, Schatten fällt nach rechts bzw. vorn."""
    tisch = anker.get("flaeche") == "tisch"
    return (-round(0.5 * b + 0.45 * b + 30), -round(1.3 * h + 20), round(0.5 * b + 0.8 * b + 40),
            round(max(45, 0.3 * h)) if tisch else round(max(100, 0.3 * h)))


def roh_koordinaten(roh: Image.Image) -> tuple[float, float, float]:
    f = max(BUEHNE[0] / roh.width, BUEHNE[1] / roh.height)
    dx = (round(roh.width * f) - BUEHNE[0]) // 2
    dy = (round(roh.height * f) - BUEHNE[1]) // 2
    return f, dx, dy


def markiert(pfad: Path, anker: dict, b: int, h: int, name: str) -> Path:
    bild = Image.open(pfad).convert("RGB")
    f, dx, dy = roh_koordinaten(bild)
    roh = lambda x, y: ((x + dx) / f, (y + dy) / f)  # noqa: E731
    z = ImageDraw.Draw(bild)
    z.rectangle([*roh(anker["x"] - b / 2, anker["y"] - h), *roh(anker["x"] + b / 2, anker["y"])], outline=(230, 20, 20),
                width=5)
    ziel = Path(tempfile.gettempdir()) / f"insitu-marke-{name}.png"
    bild.save(ziel)
    return ziel


def flach(pfad: Path) -> Path:
    bild = Image.open(pfad).convert("RGBA")
    grund = Image.new("RGBA", bild.size, (235, 235, 235, 255))
    grund.alpha_composite(bild)
    ziel = Path(tempfile.gettempdir()) / f"insitu-ref-{pfad.stem}.png"
    grund.convert("RGB").save(ziel)
    return ziel


def erzeugen() -> None:
    ORDNER.mkdir(parents=True, exist_ok=True)
    auswahl = auswahl_laden()
    for raum in argument("raum", list(INSITU)):
        for hg in argument("hg", list(RAEUME[raum]["hintergruende"])):
            hg_daten = RAEUME[raum]["hintergruende"][hg]
            if hg_daten["bild"] not in auswahl:
                print(f"{raum}/{hg}: Hintergrund nicht ausgewählt – übersprungen")
                continue
            hg_stem = auswahl[hg_daten["bild"]]
            for anker_id in argument("nur", list(INSITU[raum])):
                spec = INSITU[raum][anker_id]
                if anker_id not in hg_daten["anker"]:
                    continue
                sz = sprite_ziel(raum, anker_id, spec)
                if sz not in auswahl:
                    print(f"{raum}/{hg}/{anker_id}: Sprite {sz} nicht ausgewählt – übersprungen")
                    continue
                b, h, anker = sollgroesse(raum, hg, anker_id)
                name = f"{raum}-{hg}-{anker_id}"
                basis = markiert(rohpfad(hg_stem), anker, b, h, name)
                refs = [basis, flach(rohpfad(auswahl[sz]))]
                prompt = MARKE_REF.format(kurz=spec["kurz"], desc=spec["desc"],
                                          flaeche="tabletop" if anker.get("flaeche") == "tisch" else "floor")
                for seed in [int(s) for s in argument("seeds", ["1", "3"])]:
                    ziel = ORDNER / f"{name}-s{seed}.png"
                    if ziel.exists():
                        continue
                    t = time.time()
                    try:
                        qwen.erzeugen(prompt, ziel, breite=1664, hoehe=928, seed=seed, referenzen=refs)
                    except Exception as fehler:  # noqa: BLE001
                        print(f"{ziel.name}: FEHLER {fehler}", flush=True)
                        continue
                    ziel.with_suffix(".json").write_text(json.dumps(
                        {"raum": raum, "hintergrund": hg, "anker": anker_id, "seed": seed, "prompt": prompt,
                         "referenzen": [f"{hg_stem} (mit rotem Zielrahmen {b}×{h} px)", auswahl[sz]],
                         "sollgroesse": [b, h], "modell": qwen.MODELL_TURBO}, indent=2, ensure_ascii=False))
                    print(f"{ziel.name}: {time.time() - t:.0f} s", flush=True)


# ------------------------------------------------------------------ Ausschneiden (aus dem Spike übernommen)

def buehne(bild: Image.Image) -> np.ndarray:
    return np.asarray(buehne_bild(bild), dtype=np.float32)


def registrieren(o: np.ndarray, e: np.ndarray, rechteck: tuple[int, int, int, int]) -> tuple[np.ndarray, dict]:
    """Bearbeitung auf das Original ausrichten (Maßstab 0,95–1,05, Verschiebung per Phasenkorrelation auf halber
    Auflösung); bewertet wird die Übereinstimmung außerhalb des Rechtecks um den Anker."""
    h, w = o.shape[:2]
    klein = lambda a: np.asarray(Image.fromarray(a.mean(axis=2).astype(np.uint8)).resize((w // 2, h // 2)), np.float32)  # noqa: E731
    ok_ = klein(o)
    gewicht = np.ones_like(ok_)
    x0, y0, x1, y1 = rechteck
    gewicht[max(0, y0 // 2 - 20):y1 // 2 + 20, max(0, x0 // 2 - 20):x1 // 2 + 20] = 0
    fenster = np.outer(np.hanning(ok_.shape[0]), np.hanning(ok_.shape[1]))

    def verformt(bild: Image.Image, s: float, dx: float, dy: float) -> Image.Image:
        cx, cy = bild.width / 2, bild.height / 2
        return bild.transform(bild.size, Image.AFFINE, (1 / s, 0, cx - (cx + dx) / s, 0, 1 / s, cy - (cy + dy) / s),
                              resample=Image.BILINEAR)

    def guete(b: np.ndarray) -> float:
        a_, b_ = ok_ - ok_[gewicht > 0].mean(), b - b[gewicht > 0].mean()
        return float((a_ * b_ * gewicht).sum() / np.sqrt((a_ * a_ * gewicht).sum() * (b_ * b_ * gewicht).sum()))

    ek_bild = Image.fromarray(klein(e).astype(np.uint8))
    beste = (guete(klein(e)), 1.0, 0.0, 0.0)
    for s in np.arange(0.95, 1.051, 0.01):
        skaliert = np.asarray(verformt(ek_bild, s, 0, 0), np.float32)
        f = np.fft.fft2((ok_ - ok_.mean()) * fenster) * np.conj(np.fft.fft2((skaliert - skaliert.mean()) * fenster))
        r = np.abs(np.fft.ifft2(f / (np.abs(f) + 1e-6)))
        py, px = np.unravel_index(np.argmax(r), r.shape)
        dy = py if py < r.shape[0] // 2 else py - r.shape[0]
        dx = px if px < r.shape[1] // 2 else px - r.shape[1]
        if abs(dx) > 40 or abs(dy) > 40:
            continue
        g = guete(np.asarray(verformt(ek_bild, s, dx, dy), np.float32))
        if g > beste[0]:
            beste = (g, float(s), float(dx), float(dy))
    g, s, dx, dy = beste
    if s == 1.0 and dx == 0 and dy == 0:
        return e, {"massstab": 1.0, "dx": 0, "dy": 0, "korrelation": round(g, 4)}
    bild = Image.fromarray(e.clip(0, 255).astype(np.uint8))
    e2 = np.asarray(verformt(bild, s, 2 * dx, 2 * dy), np.float32)
    return e2, {"massstab": round(s, 3), "dx": int(2 * dx), "dy": int(2 * dy), "korrelation": round(g, 4)}


def scheibe(r: int) -> np.ndarray:
    y, x = np.ogrid[-r:r + 1, -r:r + 1]
    return x * x + y * y <= r * r


def ausschneiden_eins(o: np.ndarray, e: np.ndarray, anker: dict, rel: tuple[int, int, int, int], soll_flaeche: float,
                      soll: tuple[float, float] | None = None) -> dict:
    ax, ay = anker["x"], anker["y"]
    x0, y0 = max(0, ax + rel[0]), max(0, ay + rel[1])
    x1, y1 = min(BUEHNE[0], ax + rel[2]), min(BUEHNE[1], ay + rel[3])
    e, registrierung = registrieren(o, e, (x0, y0, x1, y1))
    rx0, ry0, rx1, ry1 = max(0, x0 - 70), max(0, y0 - 70), min(BUEHNE[0], x1 + 70), min(BUEHNE[1], y1 + 70)
    ring = np.zeros(o.shape[:2], bool)
    ring[ry0:ry1, rx0:rx1] = True
    ring[y0:y1, x0:x1] = False
    e2 = e.copy()
    for k in range(3):
        a, b = np.polyfit(e[..., k][ring], o[..., k][ring], 1)
        e2[..., k] = e[..., k] * a + b
    weich = lambda bild: np.stack([ndimage.gaussian_filter(bild[..., k], 3.0) for k in range(3)], axis=2)  # noqa: E731
    d_voll = np.abs(weich(e2) - weich(o)).max(axis=2)
    drift_ring = float(d_voll[ring].mean())
    drift_global = float(np.abs(e - o).mean())
    d = d_voll[y0:y1, x0:x1]
    hoch = ndimage.binary_opening(d > 30, scheibe(4))
    lab, n = ndimage.label(hoch)
    if n == 0:
        return {"ok": False, "grund": "keine Änderung im Rechteck", "drift_ring": drift_ring}
    flaechen = ndimage.sum(hoch, lab, range(1, n + 1))
    kern = np.isin(lab, [i + 1 for i, f in enumerate(flaechen) if f >= max(300, 0.04 * flaechen.max())])
    if not kern.any():
        return {"ok": False, "grund": "nur kleine Änderungen im Rechteck", "drift_ring": drift_ring}
    kern = kleine_loecher_fuellen(ndimage.binary_closing(kern, scheibe(3)))
    niedrig = (d > 12) & ndimage.binary_dilation(kern, scheibe(60))
    lab2, _ = ndimage.label(niedrig)
    behalten = np.unique(lab2[kern & niedrig])
    umfeld = np.isin(lab2, behalten[behalten > 0]) | kern      # Gerät samt angrenzendem Schatten
    umfeld = ndimage.binary_opening(umfeld, scheibe(3)) | kern
    # --- Objekt-Ebene: nur Pixel, die wirklich zum Gerät gehören. Reine Abdunklung (alle Kanäle im gleichen
    # Verhältnis dunkler) ist Schatten, nicht Objekt; Hintergrund zwischen Geräteteilen bleibt draußen.
    eo, ee = weich(o)[y0:y1, x0:x1], weich(e2)[y0:y1, x0:x1]
    verh = (ee + 8) / (eo + 8)
    abdunklung = (verh.mean(axis=2) < 0.97) & ((verh.max(axis=2) - verh.min(axis=2)) < 0.16) & (d < 70)
    # Zielrahmen als Vorwissen: Das Objekt liegt im (großzügigen) Rahmen um den Anker; was darunter oder seitlich
    # daneben liegt, ist Schatten auf Boden bzw. Tisch – auch wenn das Modell dort die Maserung neu gemalt hat.
    if soll:
        sb, sh = soll
        yy, xx = np.mgrid[y0:y1, x0:x1]
        rahmen = ((xx >= ax - 0.7 * sb) & (xx <= ax + 0.7 * sb) & (yy >= ay - 1.35 * sh) &
                  (yy <= ay + 0.06 * sh + 8))
        sockel = yy > ay - 0.12 * sh            # unten: Kontaktschatten möglich → Abdunklung ist Schatten
        # dort auch neu gemalte, aber abgedunkelte Maserung (Farbton fast gleich, deutlich dunkler) als Schatten werten
        locker = (verh.mean(axis=2) < 0.92) & ((verh.max(axis=2) - verh.min(axis=2)) < 0.25)
        objekt = rahmen & ((kern | (d > 16)) & ~(sockel & (abdunklung | locker)))
    else:
        objekt = kern | (umfeld & ~abdunklung & (d > 22))
    objekt = ndimage.binary_opening(objekt, scheibe(2))
    if not objekt.any():
        return {"ok": False, "grund": "kein Objekt im Zielrahmen", "drift_ring": drift_ring}
    lab3, _ = ndimage.label(objekt)
    # nur die größten zusammenhängenden Teile behalten (lose Flecken sind neu gemalter Hintergrund)
    flaechen3 = ndimage.sum(objekt, lab3, range(1, lab3.max() + 1))
    if len(flaechen3):
        objekt = np.isin(lab3, [i + 1 for i, f in enumerate(flaechen3) if f >= max(80, 0.05 * flaechen3.max())])
    # eingeschlossene Lücken bis 6 % der Objektfläche gehören zum Objekt (dunkle Innenseiten, ähnliche Farben wie der
    # Hintergrund); größere bleiben offen
    objekt = kleine_loecher_fuellen(ndimage.binary_closing(objekt, scheibe(3)), groesse=int(0.06 * objekt.sum()))
    # weiche Kante nur nach innen: Alpha nie außerhalb der Maske
    alpha = np.minimum(objekt.astype(np.float32),
                       np.clip(ndimage.gaussian_filter(ndimage.binary_erosion(objekt, scheibe(1)).astype(np.float32), 1.0) * 1.25, 0, 1))
    # --- Schatten-Ebene: Abdunklungsfaktor = Luminanz bearbeitet / original, auf [0, 1] begrenzt und geglättet;
    # unter dem Objekt aus der Umgebung fortgesetzt (normierte Faltung), am Rand weich auf 1
    lum = lambda a: a[..., 0] * 0.299 + a[..., 1] * 0.587 + a[..., 2] * 0.114  # noqa: E731
    faktor = np.clip((lum(ee) + 2) / (lum(eo) + 2), 0, 1)
    bereich = ndimage.binary_dilation(umfeld, scheibe(6))
    bekannt = (bereich & ~objekt).astype(np.float32)
    nenner = ndimage.gaussian_filter(bekannt, 8)
    gefuellt = ndimage.gaussian_filter(faktor * bekannt, 8) / np.maximum(nenner, 1e-3)
    # tief im Objekt (fern jeder bekannten Umgebung) neutral: dort verdeckt das Objekt ohnehin alles
    unter = np.where(nenner > 0.05, np.clip(gefuellt, 0, 1), 1.0)
    faktor = np.where(objekt, unter, faktor)
    gewicht = np.clip(ndimage.gaussian_filter(bereich.astype(np.float32), 4.0) * 1.3, 0, 1)
    faktor = 1 - (1 - ndimage.gaussian_filter(faktor, 1.5)) * gewicht
    ys, xs = np.where(objekt)
    maske = umfeld
    kanten = [k for k, frei in ((maske[0], y0 > 0), (maske[-1], y1 < BUEHNE[1]), (maske[:, 0], x0 > 0),
                                (maske[:, -1], x1 < BUEHNE[0])) if frei]
    rand = max((float(k.mean()) for k in kanten), default=0.0)
    info = {
        "rechteck": [x0, y0, x1, y1], "drift_ring": round(drift_ring, 2), "drift_global": round(drift_global, 2),
        "registrierung": registrierung, "flaeche_geraet": int(kern.sum()), "soll_flaeche": int(soll_flaeche),
        "flaeche_objekt": int(objekt.sum()), "flaeche_umfeld": int(umfeld.sum()), "randberuehrung": round(float(rand), 3),
        # Anteil der Objektpixel, die (fast) unverändert Hintergrund zeigen – sollte nahe 0 sein
        "hintergrund_anteil": round(float((d[objekt] < 10).mean()) if objekt.any() else 0.0, 3),
        "unten": int(y0 + ys.max()), "oben": int(y0 + ys.min()), "mitte_x": int(x0 + xs.mean()),
        "hoehe": int(ys.max() - ys.min()), "breite": int(xs.max() - xs.min()),
    }
    info["fuss_abstand"] = info["unten"] - ay
    info["mitte_abstand"] = info["mitte_x"] - ax
    rgb = e2[y0:y1, x0:x1].clip(0, 255).astype(np.uint8)
    rgba = np.dstack([rgb, (alpha * 255).astype(np.uint8)])
    umriss = ndimage.gaussian_filter(objekt.astype(np.float32), 1.0) * objekt
    aussen = ndimage.gaussian_filter(ndimage.binary_dilation(objekt, scheibe(5)).astype(np.float32), 2.0)
    glanz = np.clip(aussen - ndimage.gaussian_filter(objekt.astype(np.float32), 0.8) * 0.85, 0, 1)
    bb = Image.fromarray((alpha > 0.02).astype(np.uint8) * 255).getbbox()
    if bb is None:
        return {"ok": False, "grund": "keine Objektpixel nach der Trennung", "drift_ring": drift_ring}
    gb = Image.fromarray((glanz > 0.02).astype(np.uint8) * 255).getbbox()
    sb = Image.fromarray((faktor < 0.99).astype(np.uint8) * 255).getbbox() or (0, 0, 1, 1)
    info.update(ok=True, bbox=[x0 + bb[0], y0 + bb[1], x0 + bb[2], y0 + bb[3]],
                schatten_bbox=[x0 + sb[0], y0 + sb[1], x0 + sb[2], y0 + sb[3]],
                glanz_bbox=[x0 + gb[0], y0 + gb[1], x0 + gb[2], y0 + gb[3]])
    info["_rgba"] = Image.fromarray(rgba).crop(bb)
    info["_umriss"] = Image.fromarray((np.clip(umriss, 0, 1) * 255).astype(np.uint8)).crop(bb)
    info["_glanz"] = Image.fromarray((glanz * 255).astype(np.uint8)).crop(gb)
    info["_schatten"] = Image.fromarray((np.clip(faktor, 0, 1) * 255).round().astype(np.uint8)).convert("RGB").crop(sb)
    info["_kern"], info["_maske"], info["_objekt"] = kern, umfeld, objekt
    return info


def kleine_loecher_fuellen(maske: np.ndarray, groesse: int = 150) -> np.ndarray:
    """Nur kleine Löcher füllen – große Lücken zwischen Geräteteilen zeigen Hintergrund und bleiben offen."""
    loecher = ndimage.binary_fill_holes(maske) & ~maske
    lab, n = ndimage.label(loecher)
    if n == 0:
        return maske
    flaechen = ndimage.sum(loecher, lab, range(1, n + 1))
    grenze = max(groesse, 0.01 * maske.sum())
    return maske | np.isin(lab, [i + 1 for i, f in enumerate(flaechen) if f <= grenze])


def bewerten(info: dict, anker: dict, soll_h: int, drift_max: float = 8, massstab_max: float = 1.28,
             massstab_min: float = 0.72) -> tuple[bool, str]:
    """Nieten-Filter: Gerät da, am richtigen Ort, Maßstab passt, wenig Drift, Maske nicht abgeschnitten."""
    if not info.get("ok"):
        return False, info.get("grund", "")
    if info["flaeche_geraet"] < 0.25 * info["soll_flaeche"]:
        return False, f"zu wenig Änderung ({info['flaeche_geraet']} px)"
    if info["randberuehrung"] > 0.06:
        return False, f"Maske stößt an den Rand ({info['randberuehrung']:.0%})"
    tisch = anker.get("flaeche") == "tisch"
    if abs(info["fuss_abstand"]) > (0.35 * soll_h + 20 if tisch else 0.3 * soll_h + 40):
        return False, f"Fußpunkt {info['fuss_abstand']:+d} px neben dem Anker"
    if abs(info["mitte_abstand"]) > max(60, 0.6 * soll_h):
        return False, f"Mitte {info['mitte_abstand']:+d} px neben dem Anker"
    verhaeltnis = (anker["y"] - info["oben"]) / soll_h
    info["massstab_ist"] = round(verhaeltnis, 2)
    if not massstab_min <= verhaeltnis <= massstab_max:
        return False, f"Maßstab {verhaeltnis:.2f} der Sollhöhe"
    if info["drift_ring"] > drift_max:
        return False, f"starke Drift um das Rechteck ({info['drift_ring']:.1f})"
    return True, "ok"


def schrift(groesse: int):
    try:
        return ImageFont.truetype("DejaVuSans.ttf", groesse)
    except OSError:
        return ImageFont.load_default()


def diagnose(o: np.ndarray, e: np.ndarray, info: dict, titel: str, urteil: str) -> Image.Image:
    """Streifen: Original | Bearbeitung | Maske (Objekt rot, Umfeld gelb) | Schatten-Ebene | Ergebnis (beide Ebenen)."""
    x0, y0, x1, y1 = info["rechteck"] if info.get("ok") else (0, 0, 1, 1)
    oz = Image.fromarray(o[y0:y1, x0:x1].astype(np.uint8))
    ez = Image.fromarray(e[y0:y1, x0:x1].clip(0, 255).astype(np.uint8))
    teile = [oz, ez]
    if info.get("ok"):
        m = np.asarray(oz).astype(np.float32) * 0.5
        m[info["_maske"]] = m[info["_maske"]] * 0.4 + np.array([230, 200, 40]) * 0.6
        m[info["_objekt"]] = m[info["_objekt"]] * 0.4 + np.array([220, 40, 30]) * 0.6
        teile.append(Image.fromarray(m.astype(np.uint8)))
        teile.append(_schatten_auf(info, x1 - x0, y1 - y0, x0, y0))
        teile.append(_beide_ebenen(oz, info, x0, y0))
    h = 240
    teile = [t.resize((max(1, round(t.width * h / t.height)), h)) for t in teile]
    blatt = Image.new("RGB", (sum(t.width for t in teile) + 8 * len(teile) + 8, h + 40), (250, 248, 244))
    x = 8
    for t in teile:
        blatt.paste(t, (x, 34))
        x += t.width + 8
    z = ImageDraw.Draw(blatt)
    kurz = "" if not info.get("ok") else (f"  Fuß {info['fuss_abstand']:+d} · Mitte {info['mitte_abstand']:+d} · "
                                          f"Maßstab {info.get('massstab_ist', '–')} · Drift {info['drift_ring']:.1f}")
    z.text((8, 8), f"{titel}: {urteil}{kurz}", fill=(40, 110, 40) if urteil == "ok" else (170, 30, 20), font=schrift(15))
    return blatt


def _schatten_auf(info: dict, w: int, h: int, x0: int, y0: int) -> Image.Image:
    """Schatten-Ebene allein (Weiß = neutral) im Rechteck – für den Diagnosebogen."""
    blatt = Image.new("RGB", (w, h), (255, 255, 255))
    blatt.paste(info["_schatten"], (info["schatten_bbox"][0] - x0, info["schatten_bbox"][1] - y0))
    return blatt


def _beide_ebenen(grund: Image.Image, info: dict, x0: int, y0: int) -> Image.Image:
    """Hintergrund × Schatten-Ebene, darüber die Objekt-Ebene – so setzt die Bühne den Ausschnitt ein."""
    g = np.asarray(grund.convert("RGB"), np.float32)
    s = np.asarray(_schatten_auf(info, grund.width, grund.height, x0, y0), np.float32) / 255
    erg = Image.fromarray(np.clip(g * s, 0, 255).astype(np.uint8)).convert("RGBA")
    erg.alpha_composite(info["_rgba"], (info["bbox"][0] - x0, info["bbox"][1] - y0))
    return erg.convert("RGB")


def ausschneiden() -> None:
    auswahl_roh = json.loads(AUSWAHL_DATEI.read_text())
    auswahl = auswahl_laden()
    manifest_pfad = EXPORT / "insitu.json"
    manifest: dict = json.loads(manifest_pfad.read_text()) if manifest_pfad.exists() else {}
    raeume = argument("raum", list(INSITU))
    manifest = {k: v for k, v in manifest.items() if k.split("/")[0] not in raeume}
    original: dict[str, np.ndarray] = {}
    ergebnisse: dict[str, dict] = {}
    streifen: dict[str, list[Image.Image]] = {}
    statistik = {"versuche": 0, "treffer": 0, "gruende": {}}
    for pfad in sorted(ORDNER.glob("*.png")):
        meta = json.loads(pfad.with_suffix(".json").read_text())
        raum, hg, anker_id = meta["raum"], meta["hintergrund"], meta["anker"]
        if raum not in raeume:
            continue
        hg_daten = RAEUME[raum]["hintergruende"][hg]
        hg_stem = auswahl[hg_daten["bild"]]
        if not meta["referenzen"][0].startswith(hg_stem + " "):
            continue  # zu einer älteren Fassung des Hintergrunds erzeugt → veraltet
        if hg_stem not in original:
            original[hg_stem] = buehne(Image.open(rohpfad(hg_stem)))
        b, h, anker = sollgroesse(raum, hg, anker_id)
        rel = rechteck_um(anker, b, h)
        e = buehne(Image.open(pfad))
        info = ausschneiden_eins(original[hg_stem], e, anker, rel, 0.55 * b * h, (b, h))
        ok, urteil = bewerten(info, anker, h)
        statistik["versuche"] += 1
        statistik["treffer"] += ok
        if not ok:
            grund = urteil.split(" ")[0]
            statistik["gruende"][grund] = statistik["gruende"].get(grund, 0) + 1
        streifen.setdefault(f"{raum}-{hg}", []).append(diagnose(original[hg_stem], e, info, pfad.stem, urteil))
        oeffentlich = {k: v for k, v in info.items() if not k.startswith("_")}
        pfad.with_suffix(".maske.json").write_text(json.dumps({**oeffentlich, "urteil": urteil}, indent=2,
                                                              ensure_ascii=False))
        kennung = f"{raum}/{hg}/{anker_id}"
        wahl = auswahl_roh.get(f"insitu/{kennung}")
        if not ok or wahl == "-" or (wahl and wahl != pfad.stem):
            continue
        guete = info["drift_ring"] + 4 * abs(1 - info["massstab_ist"])
        if kennung in ergebnisse and not wahl and ergebnisse[kennung]["guete"] <= guete:
            continue
        ergebnisse[kennung] = {"guete": guete, "quelle": pfad.stem, "info": info}
    for raum in raeume:                      # alte Ausschnitte entfernen (Auswahl kann sich geändert haben)
        for alt in (EXPORT / raum / "insitu").glob("*.webp"):
            alt.unlink()
    for kennung, r in sorted(ergebnisse.items()):
        raum, hg, anker_id = kennung.split("/")
        info = r["info"]
        ziel = EXPORT / raum / "insitu"
        ziel.mkdir(parents=True, exist_ok=True)
        stamm = f"{hg}-{anker_id}"
        info["_rgba"].save(ziel / f"{stamm}.webp", quality=88, alpha_quality=95, method=6)
        info["_schatten"].save(ziel / f"{stamm}-schatten.webp", quality=85, method=6)
        weiss = Image.new("L", info["_umriss"].size, 255)
        Image.merge("RGBA", (weiss, weiss, weiss, info["_umriss"])).save(ziel / f"{stamm}-umriss.webp", quality=80,
                                                                       alpha_quality=90, method=6)
        gold = [Image.new("L", info["_glanz"].size, c) for c in (255, 214, 90)]
        Image.merge("RGBA", (*gold, info["_glanz"])).save(ziel / f"{stamm}-glanz.webp", quality=80, alpha_quality=90,
                                                          method=6)
        box = lambda b: {"x": b[0], "y": b[1], "b": b[2] - b[0], "h": b[3] - b[1]}  # noqa: E731
        manifest[kennung] = {
            "bild": {"datei": f"{raum}/insitu/{stamm}.webp", **box(info["bbox"])},
            "schatten": {"datei": f"{raum}/insitu/{stamm}-schatten.webp", **box(info["schatten_bbox"]),
                         "blend": "multiply"},
            "umriss": {"datei": f"{raum}/insitu/{stamm}-umriss.webp", **box(info["bbox"])},
            "glanz": {"datei": f"{raum}/insitu/{stamm}-glanz.webp", **box(info["glanz_bbox"])},
            "fuss_y": info["unten"], "massstab_ist": info["massstab_ist"],
            "hintergrund_anteil": info["hintergrund_anteil"], "quelle": r["quelle"]}
        bx0, by0, bx1, by1 = info["bbox"]
        print(f"{kennung}: {r['quelle']} ({bx1 - bx0} × {by1 - by0} bei {bx0},{by0}; Maßstab {info['massstab_ist']})")
    manifest_pfad.write_text(json.dumps(dict(sorted(manifest.items())), indent=1, ensure_ascii=False))
    for name, liste in streifen.items():
        breite = max(s.width for s in liste)
        blatt = Image.new("RGB", (breite, sum(s.height for s in liste)), (250, 248, 244))
        y = 0
        for s in liste:
            blatt.paste(s, (0, y))
            y += s.height
        blatt.save(ORDNER / f"diagnose-{name}.jpg", quality=72)
    fehlend = [f"{raum}/{hg}/{a}" for raum in raeume for hg, d in RAEUME[raum]["hintergruende"].items()
               for a in INSITU[raum] if a in d["anker"] and f"{raum}/{hg}/{a}" not in ergebnisse]
    print(json.dumps(statistik, ensure_ascii=False))
    if fehlend:
        print("Rückfall auf Sprite:", ", ".join(fehlend))


# ================================================================ Neuer Stil: in situ auf den Bildern der App
#
# Arbeitspaket 5 der Papiertheater-Umsetzung: Jedes Requisit wird für seinen Platz gezeichnet, in Perspektive, Licht,
# Linienstärke und Größe des umgezeichneten Raums. Anders als oben arbeitet dieser Teil direkt auf den gelieferten
# Hintergründen der App (packages/app/src/raeume/bilder/<hg>.webp) und ohne Sprite als Vorlage (Wörter beschreiben den
# Gegenstand; eine Referenz zöge den alten Malstil zurück).
#
#   python3 -I werkzeuge/raeume/insitu.py app-liste
#   python3 -I werkzeuge/raeume/insitu.py app-erzeugen <auftrag|muster*> … [--seeds=3,4,5] [--neu]
#   python3 -I werkzeuge/raeume/insitu.py app-ausschneiden <auftrag|muster*> …     # Ebenen, Urteil, Diagnosebogen
#   python3 -I werkzeuge/raeume/insitu.py app-liefern <schlüssel>=<auftrag>:<stem> … [--licht=papier] [--trotzdem]
#   python3 -I werkzeuge/raeume/insitu.py app-teilen <auftrag>:<stem> --ab=<zeile>       # vordere Ebene (Trogrand)
#   python3 -I werkzeuge/raeume/insitu.py app-gemeinsam <auftrag>:<stem> … --vorn=<auftrag>:<stem> --ab=<zeile>
#   python3 -I werkzeuge/raeume/insitu.py schatten <schlüssel>[@skala] … [--licht=papier-boden]
#
# Ablauf je Auftrag:
# 1. Fenster: ein Ausschnitt des Hintergrunds um den Zielrahmen, `zoom`-fach vergrößert auf die Arbeitsgröße
#    1664 × 928 (bei zoom 1 genau die Bühne; größer für kleine Dinge, damit sie scharf genug werden – das Modell
#    übernimmt die Linienstärke der vergrößerten Umgebung). Darauf der rote Zielrahmen.
# 2. Erzeugen (Seeds ab 3) mit MARKE_APP; Bearbeitungen eines Ergebnisses (`basis`, z. B. Futter im Trog) mit INHALT_APP
#    auf dem gerichteten Fenster der Basis.
# 3. Ausschneiden wie oben (Registrierung, Differenzmaske, Nieten-Filter), nur die Objekt-Ebene wird verwendet: gemalte
#    Schatten gibt es nicht, die Schatten-Ebene rechnet ebenen.py (`papier`, `papier-boden`). Bei Bearbeitungen kommt
#    zur Basis hinzu, was sich geändert hat (gleiche Form, deckungsgleich).
# 4. Liefern: Objekt-Ebene unter dem Schlüssel der App, Herkunft daneben, Schatten-Ebene, Manifest-Einträge nur
#    dieser Schlüssel (Sperre /tmp/dg-raumdaten.lock nehmen, siehe Aufruf im Bericht von Arbeitspaket 5).
#
# Alles Erzeugte liegt in roh/papier/insitu/<auftrag>/ (nicht versioniert): fenster.png (Ausschnitt ohne Rahmen),
# ref.png (mit Rahmen), <stem>.png (Rohbild), <stem>-fenster.png (gerichtet), <stem>.webp (Objekt-Ebene),
# <stem>.json (Herkunft, Messwerte, Urteil), diagnose.jpg.

APP_BILDER = WURZEL / "packages" / "app" / "src" / "raeume" / "bilder"
APP_MANIFEST = APP_BILDER / "manifest.json"
APP_ORDNER = PAPIER / "insitu"
APP_SEEDS = (3, 4, 5)
ARBEIT = (1664, 928)
WERKZEUG_APP = "werkzeuge/raeume/insitu.py"

MARKE_APP = ("Image 1 shows {raum} with a red rectangular frame drawn on it. Draw {was} exactly inside the red frame, "
             "filling it: {desc} Draw it from the same viewpoint as the room, in the same light, at the size of the "
             "frame and with the same line width as the room around it. It casts no shadow, and no shadow is painted "
             "anywhere. Then remove the red frame completely and keep everything else in image 1 exactly unchanged. "
             + VERWEIS)
INHALT_APP = ("Change only the {was} in this picture: {wie} Keep its shape, size and position and everything else in "
              "the picture exactly unchanged; no shadows are added. " + VERWEIS)
# Ausbau einer Anlage (Auftrag mit `ausbau`): Die Bearbeitung darf über den Umriss der Basis hinaus wachsen
AUSBAU_APP = ("Expand the {was} in this picture into its bigger, upgraded version: {wie} The existing parts stay where "
              "they are and keep their look; the new parts are drawn from the same viewpoint, at the same scale and "
              "with the same line width. Everything else in the picture stays exactly unchanged; no shadows are "
              "added. " + VERWEIS)
KEY_APP = ("Keep the {was} exactly as it is, with all its parts and colours. Paint everything else in the picture "
           "– the background, the walls, the floor and everything around it – in one flat, uniform pure {farbe} "
           "without any texture, lines or shading. Nothing else changes.")
# Schlüsselfarbe je Auftrag (`schluessel`): Grün, für grüne Gegenstände Magenta
SCHLUESSEL = {"gruen": ("green colour (#00FF00)", 1), "magenta": ("magenta colour (#FF00FF)", -1)}


def _key_datei(name: str, seed: int | str) -> str:
    farbe = _wurzel_auftrag(name).get("schluessel", "gruen")
    return f"s{seed}-key.png" if farbe == "gruen" else f"s{seed}-key-{farbe}.png"
KEIN_TEXT = " It carries no letters, numbers, symbols or writing of any kind."

_STALL = ("the front of a wooden dragon stable: tall dark door openings above wooden half doors, oak posts and "
          "beams, a straw-covered floor in front")
_LABOR = ("a bright laboratory room with plastered walls, two arched windows, long plain wooden work tables along "
          "the back wall and a wooden plank floor")
_KONTOR = ("a study in a farmhouse: plastered walls above wooden panelling, a wall map, a window, a big wooden "
           "writing desk in the middle, an open wooden cupboard with shelves on the right and a wooden floor")
_KONTOR_BAUWINKEL = ("a study in a farmhouse: plastered walls above wooden panelling, an open wooden cupboard, a "
                     "brass wall lamp and building plans pinned to the wall, and a wooden floor")
_BOX = ("the inside of a big wooden stable box for a dragon: plank walls, a small window and a hay rack on the back "
        "wall, a shelf on the left wall and deep straw on the floor")
_HOF = ("a hand-coloured map-like view of a green meadow seen from high above at an angle, with a winding dirt path, "
        "fir forests and single trees")
_TRAININGSPLATZ = ("a wide summer meadow of a training ground with a low wooden fence, trees and a small shed at the "
                   "back and a sandy path in front")
_TROPHAEENZIMMER = ("a festive trophy room: a wine-red damask wall above walnut panelling and a large glass display case "
                    "in a gilded oak frame, lined with deep blue velvet")
_TOR = ("The gable end facing us is almost entirely one huge open double barn gate for dragons: the opening starts on "
        "the ground and reaches up into the gable to just below the roof ridge, much taller than the side walls, and "
        "it is nearly as wide as the whole gable end; the two gate leaves stand wide open, and inside it is dark. "
        "The gate opening is about two thirds as tall as the whole building including its roof.")
# 2026-11-13: Mit dem ersten Satz („reaches more than half of the wall height up into the roof“) war das Tor auf der
# Übersicht 78–97 px hoch (Ziel ≥ 110 px, Glutdrache dort ≈ 105 px).
# Mit dem neuen Satz im alten Rahmen (300 × 220) ≈ 80 px; deshalb sind die Rahmen jetzt gut ein Drittel größer.
# Im größeren Rahmen 85–110 px (geliefert: Stufe 1 ≈ 90, Stufe 2 ≈ 95, Stufe 3 ≈ 110); der Zusatz „two thirds“
# änderte das Verhältnis nicht (80–95 px) und schnitt oft den Boden im Tor mit aus.
_TROG = ("a sturdy open feeding trough of thick oak boards bound with dark iron bands that hangs on the outside of "
         "the half door from two short iron hooks over the top edge of the door. Its top rim stands a little above "
         "the top edge of the door; its plain front board faces us, and above it a thin strip of the inside and "
         "the higher back rim are visible.")
# Pokalschrank im Kontor: Platz pokal-1 (Kern-x 1383, Boden y 222) in Bildpixeln. Seit der Seitenreserve von 344 px
# (2026-11-14) liegt der Kern im Bild um 344 nach rechts; die Pokale von Schau und Rennen entstanden noch auf dem
# 1600-px-Bild mit dem Rahmen (1354, 130, 1412, 222).
_POKALPLATZ = (1354 + 344, 130, 1412 + 344, 222)
_FUTTER = {
    "hammel": "it is now filled with raw mutton legs and chunks of red meat, heaped a little above its front rim.",
    "fisch": "it is now filled with fresh silvery fish, heaped a little above its front rim.",
    "kohle": "it is now filled with lumps of black coal and a few yellow sulphur crystals, heaped a little above its "
             "front rim.",
    "erz": "it is now filled with chunks of raw grey ore and glittering coloured crystals, heaped a little above its "
           "front rim.",
    "beeren": "it is now filled with heaps of red and blue berries and a few colourful flowers, heaped a little above "
              "its front rim.",
}

# Aufträge: hg = Hintergrund der App, rahmen = Zielrahmen in Bühnenpixeln (x0, y0, x1, y1), zoom = Vergrößerung des
# Fensters; Bearbeitungen: basis = Auftrag, dessen gerichtetes Fenster sie verändern (Stem in auswahl „basis_stem“).
AUFTRAEGE: dict[str, dict] = {
    # ---- Stall (Trog an der Tür von Box 1 im Holzstall: Tür 327–610, Türkante y 515)
    "stall-trog-leer": {"hg": "stall/stall-1", "rahmen": (465, 495, 605, 567), "zoom": 2, "raum": _STALL,
                        "was": "an empty wooden feeding trough",
                        "desc": _TROG + " It is empty, the bare wooden inside shows."},
    **{f"stall-trog-{f}": {"basis": "stall-trog-leer", "was": "wooden feeding trough on the half door", "wie": w}
       for f, w in _FUTTER.items()},
    # Namensschild am Sturz über Box 1 (Anker schild-1: x 468, Fuß y 151, b 170)
    "stall-namensschild": {"hg": "stall/stall-1", "rahmen": (383, 86, 553, 151), "zoom": 2, "raum": _STALL,
                           "was": "a blank name plate",
                           "desc": ("a wide plate of dull, unpolished brass with a thin engraved border line, "
                                    "mounted on a slightly larger dark oak board with rounded corners and fixed with "
                                    "four brass screws to the beam above the door opening; the brass is drawn with "
                                    "ink lines and a little hatching like the wood around it, without any shine. The "
                                    "brass plate is completely blank." + KEIN_TEXT)},
    # Rosette auf der Halbtür (Anker rosette-1: x 357, Fuß y 623, h 70); Silber und Bronze als Bearbeitung
    # (gezeichnet auf freien Brettern der Tür, nicht auf dem Scharnier – die Rosette hängt an jeder Tür woanders)
    "stall-rosette-gold": {"hg": "stall/stall-1", "rahmen": (436, 588, 474, 658), "zoom": 3, "raum": _STALL,
                           "was": "a prize rosette",
                           "desc": ("a prize rosette pinned flat to the boards of the half door: a round pleated "
                                    "ribbon rosette in golden yellow satin with a round centre button and two short "
                                    "ribbon tails hanging straight down below it." + KEIN_TEXT)},
    "stall-rosette-silber": {"basis": "stall-rosette-gold", "was": "prize rosette on the door",
                             "wie": "its ribbons and centre are now pale silver-grey satin instead of gold."},
    "stall-rosette-bronze": {"basis": "stall-rosette-gold", "was": "prize rosette on the door",
                             "wie": "its ribbons and centre are now warm bronze-brown satin instead of gold."},
    # Schiefertafel und Warnschild an der linken Stirnwand (Anker tafel: x 118, Fuß y 440, h 170; warnschild: x 118,
    # Fuß y 628, h 150)
    "stall-schiefertafel": {"hg": "stall/stall-1", "rahmen": (65, 270, 171, 440), "zoom": 2, "raum": _STALL,
                            "was": "a blank slate board",
                            "desc": ("a small dark grey school slate in a plain light wooden frame, hanging from a "
                                     "cord on an iron nail on the plastered wall. The slate is completely empty."
                                     + KEIN_TEXT)},
    "stall-warnschild": {"hg": "stall/stall-1", "rahmen": (25, 478, 211, 628), "zoom": 2, "raum": _STALL,
                         "was": "a blank wooden sign",
                         "desc": ("a weathered wooden sign board with a thick red painted frame, hanging from a short "
                                  "rope between two iron nails on the wall. The pale wooden panel inside the frame is "
                                  "completely blank." + KEIN_TEXT)},
    # ---- Labor: Geräte auf den Tischen und am Boden der Laborkammer (Anker von LABOR_1, Breite nach dem Bild); sie
    # werden als allgemeine Sprites labor/<gerät> geliefert und stehen so auch in Werkstatt, Turmlabor und Schaufenster
    **{f"labor-{g}": {"hg": "labor/labor-1", "rahmen": r, "zoom": z, "raum": _LABOR, "was": w, "desc": d + KEIN_TEXT,
                      **({"kurz": k} if k else {}), **({"schluessel": "magenta"} if g == "abakus" else {})}
       for g, r, z, w, d, k in (
        ("pigmentprisma", (526, 352, 604, 482), 2, "a colour prism on a stand",
         "a tall triangular glass prism held upright in a small brass stand on a round wooden foot, standing on the "
         "back part of the table top; the clear glass shows only faint rainbow tints at its edges.", None),
        ("blutprobenkasten", (186, 400, 278, 482), 2, "a box of blood sample vials",
         "a small open wooden case with a hinged lid standing up at the back, holding two rows of slim glass vials "
         "with dark red contents and cork stoppers, standing on the back part of the table top.", None),
        ("abakus", (1290, 360, 1410, 482), 2, "an abacus of coloured beads",
         "an upright wooden abacus frame on two small feet with several rows of round beads in red, green, blue and "
         "amber, standing on the back part of the table top.", "abacus"),
        ("musterlinse", (372, 398, 476, 486), 2, "a large magnifying lens on a stand",
         "a large round magnifying glass in a brass ring, mounted tilted on an adjustable brass arm with a heavy "
         "round wooden base, standing on the table top.", "magnifying lens on its stand"),
        ("knochenleuchte", (940, 396, 1050, 488), 2, "a glowing bone lantern",
         "a small square lantern of dark iron with panes of milky glass, inside it a pale bone faintly glowing in "
         "warm light, standing on the table top.", "lantern"),
        ("skelettspiegel", (1110, 396, 1220, 488), 2, "a small standing mirror with a skeleton drawing",
         "a small oval mirror in a turned wooden frame on a tilting stand; next to it lies an open sheet with a "
         "pen drawing of a dragon skeleton, all standing on the table top.", "mirror on its stand and the drawn sheet"),
        ("schierlampe", (650, 360, 720, 482), 2, "an egg candling lamp",
         "a small brass oil lamp with a tall cylindrical shade of dark tin that has a round opening at the top where "
         "an egg is held for candling, standing on the back part of the table top.", "candling lamp"),
        ("messstand", (110, 486, 320, 805), 1.4, "a measuring stand for dragons",
         "a tall measuring stand on the floor: a heavy wooden base plate with a large round brass scale dial on a "
         "short column and beside it an upright wooden measuring rod with a sliding brass arm.", "measuring stand"),
    )},
    # ---- Kontor (Stube, kontor-1): Liegendes liegt auf der Tischplatte (Vorderkante y ≈ 506), Trophäen im offenen
    # Pokalschrank (Platz pokal-1: x 1383, Boden y 222); Bautisch im Bauwinkel (siehe dort)
    "kontor-post-wenig": {"hg": "kontor/kontor-1", "rahmen": (540, 474, 660, 504), "zoom": 2, "raum": _KONTOR,
                          "was": "two letters lying on the desk", "kurz": "letters",
                          "desc": ("two sealed paper letters lying flat on the desk top, one slightly askew on the "
                                   "other, each closed with a red wax seal; seen from the same height as the desk."
                                   + KEIN_TEXT)},
    "kontor-post-mittel": {"basis": "kontor-post-wenig", "was": "letters on the desk", "kurz": "pile of letters", "hoeher": 2,
                           "wie": "there is now a small pile of five sealed letters lying flat on top of each other."},
    "kontor-post-viel": {"basis": "kontor-post-wenig", "was": "letters on the desk", "kurz": "pile of letters", "hoeher": 3,
                         "wie": "there is now a tall untidy pile of many sealed letters and envelopes lying flat on "
                                "top of each other, about three times as high."},
    "kontor-zuchtbuch": {"hg": "kontor/kontor-1", "rahmen": (928, 458, 1072, 500), "zoom": 2, "raum": _KONTOR,
                         "was": "a closed stud book lying on the desk", "kurz": "book",
                         "desc": ("a thick closed ledger bound in dark red leather with brass corners and a ribbon "
                                  "bookmark, lying flat on the desk top, its cover facing up." + KEIN_TEXT)},
    # Bautisch im Bauwinkel des Kontor-Panoramas (2026-11-15, vorher klein vorn rechts vor dem Pokalschrank): Das
    # Bild hat links 344 px Seitenreserve, Rahmen in Bildpixeln = Kern-x + 344. Menschenmaß: an der Vorderkante des
    # Schreibtischs ≈ 400 px/m, der Zeichentisch (≈ 0,95 m, Brett schräg darüber) ist dort ≈ 380 px hoch.
    "kontor-bautisch": {"hg": "kontor/kontor-2", "rahmen": (1934, 420, 2414, 800), "zoom": 1.5, "raum": _KONTOR_BAUWINKEL,
                        "was": "a large drafting table", "kurz": "drafting table",
                        "desc": ("a large, sturdy wooden architect's drafting table of oak standing on the floor in "
                                 "front of the wall with the pinned-up plans: four strong legs joined by a foot rail, "
                                 "a small drawer, and on top a wide drawing board tilted towards us; on the board lie "
                                 "a big sheet with the pencil drawing of a building plan, a pair of brass compasses, "
                                 "a set square and a long wooden ruler. It is as tall as a man's hip, as wide as the "
                                 "red frame." + KEIN_TEXT)},
    # Abenteuerbuch links auf dem Schreibtisch unter der Wandkarte (2026-11-16; Anker abenteuerbuch in Stufe 1: Kern-x
    # 432, y 530, ≈ 86 × 40; Bild = Kern + 344), anders als das rote Zuchtbuch
    "kontor-abenteuerbuch": {"hg": "kontor/kontor-1", "rahmen": (733, 490, 819, 530), "zoom": 3, "raum": _KONTOR,
                             "was": "a closed adventure journal lying on the desk", "kurz": "book",
                             "desc": ("a thick closed travel journal bound in worn, weathered brown leather, a round "
                                      "brass compass rose set into its cover and a leather strap with a small buckle "
                                      "around it, lying flat on the desk top, its cover facing up." + KEIN_TEXT)},
    # Tür ins Trophäenzimmer an der freien rechten Seitenwand des Bauwinkels (2026-11-16; Kern-x 2190–2410, Bild = Kern
    # + 344). Die Wand flieht steil nach hinten: Boden- und Täfelungslinie fallen nach rechts. Ein Bildteil für alle
    # drei Stufen – der Bauwinkel ist in allen derselbe neue Teil (umzeichnen.py anbauen --von).
    "kontor-tuer-trophaeenzimmer": {"hg": "kontor/kontor-2", "rahmen": (2534, 190, 2754, 850), "zoom": 1.25,
                                    "raum": _KONTOR_BAUWINKEL + ". On the right a plain side wall runs steeply towards "
                                    "the viewer",
                                    "was": "a tall panelled door set into the right side wall", "kurz": "door and its frame",
                                    "desc": ("a tall, closed, solid door of dark polished walnut with two raised panels, "
                                             "a heavy moulded door frame and a brass door handle, set into the side "
                                             "wall that runs steeply towards the viewer: the door is seen at the same "
                                             "steep angle as that wall, its top and bottom edges slanting exactly like "
                                             "the panelling and the floor line of the wall; its foot stands on the "
                                             "floor. Above the door a small carved crest of gilded laurel leaves."
                                             + KEIN_TEXT)},
    "kontor-bautisch-plan": {"basis": "kontor-bautisch", "was": "drafting table", "kurz": "drafting table",
                             "wie": "a rolled-up building plan tied with a red ribbon now lies across the front of "
                                    "the tilted board."},
    **{f"kontor-trophaee-{k}": {"hg": "kontor/kontor-1", "rahmen": _POKALPLATZ, "zoom": 3,
                                "raum": _KONTOR, "was": w, "kurz": ku, "desc": d + KEIN_TEXT}
       for k, w, ku, d in (
        ("schau-gold", "a gilded show trophy", "trophy",
         "a gilded goblet trophy with two handles and a small crown on its lid, a ribbon bow tied around its stem, "
         "on a square dark wooden base, standing on the shelf."),
        ("rennen-gold", "a gilded racing trophy", "trophy",
         "a gilded statuette of a small winged dragon with spread wings on a slender column, a small crown at its "
         "foot, on a square dark wooden base, standing on the shelf."),
        ("meisterpokal", "a large challenge cup", "cup",
         "a large silver challenge cup with two big handles and a lid, on a round stepped black base with a band of "
         "small engraved plates, standing on the shelf."),
        # Championtitel (2026-11-16): eigenes Stück, groß wie der Meisterpokal, in Gold (ohne Liga, wie der Kern ihn führt)
        ("championpokal", "a grand golden champion's cup", "cup",
         "a tall, grand gilded cup with two big curved handles and a lid crowned by a small golden dragon with spread "
         "wings, a laurel wreath around its body, on a high round black base with a gilded band, standing on the "
         "shelf."),
        ("ehrenteller", "a decorative honour plate", "plate and its stand",
         "a round silver honour plate with an embossed rim, standing upright on a small wooden stand on the shelf."),
        ("urkunde", "a framed certificate", "framed certificate",
         "a small framed certificate in a dark wooden frame with a red wax seal at the bottom, standing upright on "
         "the shelf, leaning slightly back; the paper inside shows only faint lines."),
        ("rosette-silber", "a prize rosette on a little stand", "rosette and its stand",
         "a round pleated ribbon rosette in pale silver-grey satin with two ribbon tails, propped upright on a "
         "small wooden stand on the shelf."),
    )},
    # Messing (Regionalliga) und Zinn (Dorfliga) eigens gezeichnet: Als Bearbeitung des goldenen Pokals blieb die Krone
    **{f"kontor-trophaee-{k}": {"hg": "kontor/kontor-1", "rahmen": _POKALPLATZ, "zoom": 3,
                                "raum": _KONTOR, "was": w, "kurz": "trophy", "desc": d + KEIN_TEXT}
       for k, w, d in (
        ("schau-messing", "a brass show trophy",
         "a plain brass goblet trophy with two handles and no lid, a red and blue ribbon band around its stem, on a "
         "square dark wooden base, standing on the shelf; no crown."),
        ("schau-zinn", "a small pewter show trophy",  # bewusst kleiner (massstab_min unten)
         "a small plain goblet of dull grey pewter with two handles and no lid, on a square light wooden base, "
         "standing on the shelf; no crown, no ribbon."),
        ("rennen-messing", "a brass racing trophy",
         "a brass statuette of a small winged dragon with spread wings on a slender column, a red and blue band "
         "around the column, on a square dark wooden base, standing on the shelf; no crown."),
        ("rennen-zinn", "a small pewter racing trophy",
         "a small statuette of dull grey pewter showing a little winged dragon with spread wings on a short column, "
         "on a square light wooden base, standing on the shelf; no crown, no ribbon."),
        # Zielschießen (2026-11-16): runde Zielscheibe auf einer Säule, wie der gezeichnete Platzhalter
        ("zielschiessen-gold", "a gilded target-shooting trophy",
         "a gilded round target disc with raised concentric rings and a small flame-shaped boss in its centre, held "
         "upright in a gilded ring on a slender column, a small crown on top of the disc, on a square dark wooden "
         "base, standing on the shelf."),
        ("zielschiessen-messing", "a brass target-shooting trophy",
         "a brass round target disc with raised concentric rings, held upright on a slender column with a red and "
         "blue band around it, on a square dark wooden base, standing on the shelf; no crown."),
        ("zielschiessen-zinn", "a small pewter target-shooting trophy",
         "a small round target disc of dull grey pewter with raised concentric rings on a short column, on a square "
         "light wooden base, standing on the shelf; no crown, no ribbon."),
        # Kampf (ADR 0028, 2026-11-16): zwei Drachen, die sich aufgerichtet gegenüberstehen, wie das große Bild
        # (v1, Seeds 3–6, ohne „narrow“: Drachen mit ausgebreiteten Flügeln, fast 100 px breit – der Platz im
        # Schrank ist 55 px)
        ("kampf-gold", "a gilded sparring trophy",
         "a narrow gilded figure, twice as tall as wide, of two small dragons rearing up close together face to "
         "face with their wings folded and their front claws raised against each other, a short ribbon at each "
         "one's neck, a small crown on the plinth between their feet, on a low round plinth on a small square dark "
         "wooden base, standing on the shelf."),
        ("kampf-messing", "a brass sparring trophy",
         "a narrow brass figure, twice as tall as wide, of two small dragons rearing up close together face to face "
         "with their wings folded and their front claws raised against each other, a red and blue band around the "
         "plinth, on a small square dark wooden base, standing on the shelf; no crown."),
        ("kampf-zinn", "a small pewter sparring trophy",
         "a small narrow figure of dull grey pewter, twice as tall as wide, of two little dragons rearing up close "
         "together face to face with folded wings, on a low round plinth on a small square light wooden base, "
         "standing on the shelf; no crown, no ribbon."),
    )},
    **{f"kontor-trophaee-{k}": {"basis": b_, "was": w, "kurz": "trophy", "wie": wie}
       for k, b_, w, wie in (
        ("rosette-bronze", "kontor-trophaee-rosette-silber", "rosette",
         "its ribbons and centre are now warm bronze-brown satin instead of silver."),
    )},
    # Abreißkalender über dem gemalten Monatskalender (deckt dessen Pseudo-Ziffern ab), Handbuch im Regal links
    "kontor-abreisskalender": {"hg": "kontor/kontor-1", "rahmen": (820, 112, 1010, 340), "zoom": 1.5, "raum": _KONTOR,
                               "was": "a tear-off calendar", "kurz": "tear-off calendar",
                               "desc": ("a tear-off wall calendar hanging on a nail: a dark wooden backboard with a "
                                        "small painted landscape picture at the top and below it a thick pad of blank "
                                        "cream paper sheets held by two brass clips; it covers the old calendar on "
                                        "the wall completely. The sheets are completely blank." + KEIN_TEXT)},
    "kontor-handbuch": {"hg": "kontor/kontor-1", "rahmen": (40, 166, 84, 234), "zoom": 3, "raum": _KONTOR,
                        "was": "a thick handbook on the shelf", "kurz": "book",
                        "desc": ("a thick handbook bound in dark red leather with gilt bands on its spine, standing "
                                 "upright on the shelf beside the other books, its spine facing us." + KEIN_TEXT)},
    # Plakette mit der Anzahl gleicher Trophäen (die Zahl setzt die App)
    "kontor-plakette": {"hg": "kontor/kontor-1", "rahmen": (1366 + 344, 200, 1400 + 344, 222), "zoom": 4,
                        "raum": _KONTOR,
                        "was": "a tiny blank brass plaque", "kurz": "plaque",
                        "desc": "a tiny blank oval brass plaque on a small wooden foot, standing on the shelf."
                                + KEIN_TEXT},
    # ---- Boxansicht (box-stall; Rückwand 0,58-fach: Mensch dort ≈ 133 px, vorn ≈ 230 px). Größen für den Platz:
    # Bild an der Rückwand ≈ 1,7 m, Steckbrief ≈ 0,8 m, Sattel auf dem Bock ≈ 1,3 m, Ball ≈ 0,7 m, Buch ≈ 0,5 m
    "box-bilderrahmen": {"hg": "box/box-stall", "rahmen": (415, 322, 525, 452), "zoom": 2, "raum": _BOX,
                         "was": "an empty picture frame on the back wall", "kurz": "picture frame",
                         "desc": ("a carved dark wooden picture frame hanging on the boards of the back wall, the "
                                  "canvas inside it plain, pale and empty." + KEIN_TEXT)},
    "box-pergament": {"hg": "box/box-stall", "rahmen": (1418, 398, 1472, 470), "zoom": 3, "raum": _BOX,
                      "was": "a parchment sheet nailed to the side wall", "kurz": "parchment sheet",
                      "desc": ("a sheet of parchment with slightly curled corners nailed flat to the boards of the "
                               "right side wall, following the slant of that wall; it shows only faint ruled lines."
                               + KEIN_TEXT)},
    "box-sattel": {"hg": "box/box-stall", "rahmen": (1238, 505, 1352, 614), "zoom": 2, "raum": _BOX,
                   "was": "a dragon saddle on a saddle rack", "kurz": "saddle on its rack",
                   "desc": ("a large leather riding saddle with stirrups and girth straps resting on a simple wooden "
                            "saddle rack that stands on the straw near the back corner.")},
    "box-buerste": {"hg": "box/box-stall", "rahmen": (100, 372, 176, 399), "zoom": 3, "raum": _BOX,
                    "was": "a grooming brush on the shelf", "kurz": "brush",
                    "desc": "a big wooden grooming brush with stiff bristles and a leather hand strap, lying on the "
                            "wall shelf."},
    "box-ball": {"hg": "box/box-stall", "rahmen": (424, 780, 516, 872), "zoom": 2, "raum": _BOX,
                 "was": "a big leather play ball", "kurz": "ball",
                 "desc": "a big round play ball sewn from brown and red leather panels, lying on the straw."},
    "box-lebensbuch": {"hg": "box/box-stall", "rahmen": (1370, 824, 1440, 858), "zoom": 3, "raum": _BOX,
                       "was": "a closed book lying on the straw", "kurz": "book",
                       "desc": ("a thick closed book bound in brown leather with a ribbon bookmark, lying flat on the "
                                "straw, its cover facing up." + KEIN_TEXT)},
    "box-trog-leer": {"hg": "box/box-stall", "rahmen": (125, 772, 365, 862), "zoom": 1.5, "raum": _BOX,
                      "was": "an empty wooden feeding trough", "kurz": "feeding trough",
                      "desc": ("a long, low open feeding trough of thick oak boards bound with dark iron bands, "
                               "standing on the straw; one looks a little into it from above. It is empty.")},
    **{f"box-trog-{f}": {"basis": "box-trog-leer", "was": "wooden feeding trough on the floor", "kurz":
                         "feeding trough and its contents", "wie": w.replace("front rim", "rim")}
       for f, w in _FUTTER.items()},
    "box-nest": {"hg": "box/box-nest", "rahmen": (530, 712, 910, 862), "zoom": 1.5, "raum": _BOX,
                 "was": "a round nest of straw", "kurz": "nest",
                 "desc": ("a big round, shallow nest of woven straw and twigs lying on the floor, its rim raised all "
                          "around and the hollow inside lined with soft hay; one looks a little into it from above.")},
    # ---- Übersicht (hof-sommer, Kartenmaßstab; Drachen stehen 2,2-fach vergrößert, ein Glutdrache ≈ 105 px): die
    # Ställe mit einem Tor, das höher ist als ein Drache auf der Übersicht (≥ 110 px), am Anker stall-<stufe>
    # (Fuß x 1029, y 613); Briefkasten am Weg vor dem Kontor, im Schaubild-Maßstab der Drachen
    **{f"hof-stall-{s}": {"hg": "hof/hof-sommer", "rahmen": r, "zoom": 1.5, "raum": _HOF, "was": w, "kurz": k,
                          "desc": d + " " + _TOR}
       for s, r, w, k, d in (
        (1, (840, 333, 1220, 613), "a wooden dragon stable", "stable building",
         "a long simple barn of dark weathered wooden boards with a steep shingled roof, standing on the meadow, "
         "seen from above at the same angle as the landscape."),
        (2, (830, 313, 1230, 613), "a half-timbered dragon stable", "stable building",
         "a long half-timbered stable with white plaster panels between dark oak beams, a stone base and a steep "
         "tiled roof with a small roof turret, standing on the meadow, seen from above at the same angle as the "
         "landscape."),
        (3, (815, 293, 1245, 613), "a stone dragon stable", "stable building",
         "a long, grand stable of pale dressed stone with buttresses, a slate roof with two small turrets and blue "
         "pennants, standing on the meadow, seen from above at the same angle as the landscape."),
    )},
    **{f"hof-stall-{s}-winter": {"basis": f"hof-stall-{s}", "was": "stable building", "kurz": "snowy stable building",
                                 "wie": "it is now winter: thick snow lies on its roof and on the ledges, icicles hang "
                                        "from the eaves; the ground stays as it is."}
       for s in (1, 2, 3)},
    # Briefkasten (Anker briefkasten: Fuß x 732, y 600) am linken Wegrand vor dem Kontor, nicht auf dem Weg
    "hof-briefkasten": {"hg": "hof/hof-sommer", "rahmen": (714, 548, 750, 600), "zoom": 4, "raum": _HOF,
                        "was": "a letterbox on a post beside the path", "kurz": "letterbox on its post",
                        "desc": ("a wooden letterbox with a rounded lid on a single wooden post standing in the grass "
                                 "at the edge of the path, a small red metal flag on its side folded down." + KEIN_TEXT)},
    "hof-briefkasten-fahne": {"basis": "hof-briefkasten", "was": "letterbox", "kurz": "letterbox on its post",
                              "wie": "its small red flag on the side is now raised straight up."},
    **{f"{n}-winter": {"basis": n, "was": "letterbox", "kurz": "snowy letterbox on its post",
                       "wie": "it is now winter: a thick cap of snow lies on its lid and the grass around the post is "
                              "covered with snow; the flag stays as it is."}
       for n in ("hof-briefkasten", "hof-briefkasten-fahne")},
    # ---- Trainingsplatz (ADR 0022, 2026-11-16): Anlagen auf der leeren Wiese des Panoramas (Bühnen- = Bildpixel,
    # keine Seitenreserve), Stellplatz i mit der Mitte der Vorderkante bei (layout.TRAININGSPLATZ mitten[i], 760),
    # Bildteil höchstens 560 × 400. Stufe 1 bleibt niedriger als der Stellplatz, Stufe 2 ist ihre Erweiterung
    # (`ausbau`: Bearbeitung des gerichteten Fensters der Stufe 1, darf über deren Umriss hinaus wachsen, `hoeher`).
    # Menschenmaß: ein Mensch an der Vorderkante ≈ 190 px.
    **{f"tp-{n}": {"hg": "trainingsplatz/trainingsplatz", "rahmen": (x - b // 2, 760 - h, x + b // 2, 760),
                   "zoom": 1.5, "raum": _TRAININGSPLATZ, "was": w, "kurz": k, "desc": d + KEIN_TEXT}
       for n, x, b, h, w, k, d in (
        ("praesentationsring-1", 470, 560, 230, "a show ring of sand with a wooden board fence", "show ring",
         "a low oval show ring standing on the meadow, seen from the front and a little from above: a flat arena of "
         "raked pale sand enclosed all around by a low fence of horizontal wooden boards on short posts, about as "
         "high as a man's hip, with a wide opening in the front; the sand inside is empty."),
        ("flugparcours-1", 1110, 500, 300, "a training course with pennant masts", "masts and the scree path",
         "a training course for flying dragons on the meadow: three tall, slender wooden masts of different heights "
         "standing in a loose row from left to right, each with a small coloured pennant (red, blue, yellow) at its "
         "top, and winding between their feet a broad path of loose grey scree and pebbles laid on the grass."),
        ("schiessstand-1", 1750, 500, 200, "a simple target range", "targets and the bench with jugs",
         "a simple target range on the meadow: three round targets of bound straw with painted red rings, each "
         "standing upright on a wooden easel, in a row towards the back, and in front on the left a low wooden "
         "bench with five brown clay jugs standing on it."),
        # Kampfring (ADR 0028, 2026-11-16): rund statt oval, Pfosten mit Bändern statt Bretterbande, damit er sich vom
        # Präsentationsring auf Stellplatz 1 klar unterscheidet
        ("kampfring-1", 2390, 560, 260, "a round sparring ring with ribbon posts", "sparring ring and its posts",
         "a round sparring ring for dragons standing on the meadow, seen from the front and a little from above: a "
         "flat circle of trampled, reddish-brown sand, edged all around by a low kerb of half-buried round logs "
         "about knee high, with a narrow gap in the front; around it stand eight sturdy wooden posts, a little "
         "taller than a man, and from the top of each post hang long coloured cloth ribbons in red, blue and "
         "white, fluttering a little; the sand inside is empty."),
    )},
    **{f"tp-{n}": {"basis": f"tp-{n[:-1]}1", "ausbau": True, "hoeher": hh, "was": w, "kurz": k, "wie": wie}
       for n, hh, w, k, wie in (
        ("praesentationsring-2", 1.7, "show ring", "show ring with grandstand and judges' desk",
         "behind the ring now stands a small wooden grandstand with three rising rows of plank benches under a "
         "striped red and white canvas roof, and beside the ring on the right a raised wooden judges' desk on a "
         "little platform with three steps. The ring itself stays the same."),
        # v1 (Seeds 3–6: „a long, rising slope … across the whole course“): Der Hang wurde ein Band mit geraden
        # Kanten quer durchs ganze Fenster, Masten standen bis in die Nachbar-Stellplätze. v2 hält die Breite.
        ("flugparcours-2", 1.3, "training course", "masts and the scree hill",
         "the course is bigger but not wider than before: the three masts stay and are now twice as tall, two more "
         "equally tall masts with long coloured pennants stand between them, and directly behind the masts rises a "
         "small, rounded hill of grey scree and boulders, no wider than the scree path in front. The meadow to the "
         "left and to the right of the course stays empty."),
        ("schiessstand-2", 1.9, "target range", "target range with its lane, backstop and wind vanes",
         "it is now a long shooting range: a straight lane of trampled sand runs from the front far back to a row "
         "of four straw targets in front of a tall backstop wall of wooden planks, and at the side of the lane stand "
         "two tall poles with white wind vanes and long streamers. The bench with the jugs stays in front."),
        ("kampfring-2", 1.65, "sparring ring", "arena with fire bowls, judges' bench and stand",
         "it is now a small arena, no wider than before: the ring, its sand, its log kerb and the posts with the "
         "ribbons stay exactly the same and the same size; just in front of the ring, on its left and on its right "
         "but still within the width of the ring, stand two round iron fire bowls on short stone pillars "
         "with small flames burning in them; directly behind the ring stands a small wooden stand with two rising "
         "rows of plank benches under a plain dark-green canvas roof, and in the middle of it, raised a little, a "
         "long wooden judges' bench with a carved front panel. The meadow to the left and to the right stays "
         "empty."),
    )},
    # Trainingsplatz auf der Übersicht (hof-sommer, Bildpixel = Kern-x + 344): Anker trainingsplatz (Fuß x 320,
    # y 565, b 210) auf der freien Wiese links vom Kontor, unter dem Labor; deckt dort nur Busch und Stein
    "hof-trainingsplatz": {"hg": "hof/hof-sommer", "rahmen": (559, 450, 769, 565), "zoom": 3, "raum": _HOF,
                           "was": "a small training ground for dragons", "kurz": "fenced training ground",
                           "desc": ("a small fenced training ground on the meadow, seen from high above at the same "
                                    "angle as the landscape: a rectangle of trampled grass and sand inside a low "
                                    "wooden rail fence; in it a small oval sand ring, two tall thin wooden masts with "
                                    "red pennants and a round straw target on a stand." + KEIN_TEXT)},
    # Winterfassung als Bearbeitung derselben Form. Herbst und Frühling (2026-11-16 probiert) unterschieden sich kaum
    # vom Sommer: Freigestellt sind nur Zaun, Ring, Masten und Scheibe, kein Gras; sie zeigen das Sommerbild.
    "hof-trainingsplatz-winter": {"basis": "hof-trainingsplatz", "was": "fenced training ground",
                                  "kurz": "fenced training ground",
                                  "wie": "it is now winter: snow covers the ground inside and around the fence and "
                                         "lies on the rails, on the target and on the ring; the masts and pennants "
                                         "stay as they are."},
    # ---- Trophäenzimmer: Die Fundstücke entstehen seit 2026-11-17 als Einzelbild in hoher Auflösung
    # (schaustuecke.py, Verfahren B); die In-situ-Aufträge `tz-fundstueck-*` (Vitrine der alten Stufe 3) sind entfallen.
    # Wandstück: Urkunde des ersten Meistertitels an der hellen Stelle mit Haken zwischen Pokalschrank und Vitrine
    # (helle Stelle x 849–961, y 260–400; der Rahmen ist etwas größer, damit sie nicht hervorschaut)
    "tz-wandstueck-meisterurkunde": {"hg": "trophaeenzimmer/trophaeenzimmer-1", "rahmen": (843, 254, 967, 406), "zoom": 3,
                                     "raum": _TROPHAEENZIMMER, "was": "a framed master's certificate", "kurz":
                                     "framed certificate and its cord",
                                     "desc": ("a framed certificate hanging by a short cord from the brass hook on the "
                                              "wall: an ornate gilded frame, inside it a sheet of cream parchment with "
                                              "a decorative border, faint lines of handwriting and a large red wax "
                                              "seal with a blue and gold ribbon at the bottom; it covers the lighter "
                                              "patch of wallpaper completely." + KEIN_TEXT)},
    # Strohlager der Notunterbringung vorn im Gang (Anker not-1: x 760, y 884, b 300, h 80)
    "stall-strohlager": {"hg": "stall/stall-1", "rahmen": (610, 806, 910, 888), "zoom": 1.5, "raum": _STALL,
                         "was": "a straw bed on the floor",
                         "desc": ("a low, flat bed of loose golden straw lying on the floor of the aisle, much wider "
                                  "than high, with a few loose stalks at its edges.")},
}


for _n in ("kontor-trophaee-schau-zinn", "kontor-trophaee-zielschiessen-zinn", "kontor-trophaee-kampf-zinn"):
    AUFTRAEGE[_n]["massstab_min"] = 0.6   # Dorfpokale bewusst klein
# Das dunkelgrüne Zeltdach der Arena wurde mit dem grünen Schlüssel halb durchsichtig (Zaun schien durch)
AUFTRAEGE["tp-kampfring-2"]["schluessel"] = "magenta"


def app_auftraege(muster: list[str]) -> list[str]:
    import fnmatch  # noqa: PLC0415
    aus: list[str] = []
    for m in muster:
        treffer = [k for k in AUFTRAEGE if fnmatch.fnmatch(k, m)]
        if not treffer:
            raise SystemExit(f"Unbekannter Auftrag: {m}")
        aus += [k for k in treffer if k not in aus]
    return aus


def _wurzel_auftrag(name: str) -> dict:
    """Auftrag mit den Feldern seiner Basis (hg, rahmen, zoom)."""
    a = AUFTRAEGE[name]
    return {**_wurzel_auftrag(a["basis"]), **a} if "basis" in a else a


def app_fenster(name: str) -> tuple[int, int, float]:
    """Linke obere Ecke (Bühnenpixel) und Vergrößerung des Fensters um den Zielrahmen."""
    a = _wurzel_auftrag(name)
    z = float(a.get("zoom", 1))
    hg = Image.open(APP_BILDER / f"{a['hg']}.webp")
    w, h = BUEHNE[0] / z, BUEHNE[1] / z
    x0, y0, x1, y1 = a["rahmen"]
    fx = min(max(0, (x0 + x1) / 2 - w / 2), hg.width - w)
    fy = min(max(0, (y0 + y1) / 2 - h / 2), hg.height - h)
    return round(fx), round(fy), z


def _fenster_bild(name: str) -> Image.Image:
    """Ausschnitt des App-Hintergrunds, vergrößert auf Bühnengröße (1600 × 900)."""
    a = _wurzel_auftrag(name)
    fx, fy, z = app_fenster(name)
    hg = Image.open(APP_BILDER / f"{a['hg']}.webp").convert("RGB")
    return hg.crop((fx, fy, fx + round(BUEHNE[0] / z), fy + round(BUEHNE[1] / z))).resize(BUEHNE, Image.LANCZOS)


def _rahmen_fenster(name: str) -> tuple[float, float, float, float]:
    """Zielrahmen in Fensterkoordinaten (1600 × 900)."""
    a = _wurzel_auftrag(name)
    fx, fy, z = app_fenster(name)
    x0, y0, x1, y1 = a["rahmen"]
    return (x0 - fx) * z, (y0 - fy) * z, (x1 - fx) * z, (y1 - fy) * z


def app_erzeugen(namen: list[str], seeds: tuple[int, ...], neu: bool) -> None:
    import qwen  # noqa: PLC0415  (über comfyui)
    for name in namen:
        a = AUFTRAEGE[name]
        o = APP_ORDNER / name
        o.mkdir(parents=True, exist_ok=True)
        if "basis" in a:
            basis_stem = a.get("basis_stem") or _gewaehlt(a["basis"])
            fenster = Image.open(APP_ORDNER / a["basis"] / f"{basis_stem}-fenster.png").convert("RGB")
            fenster.save(o / "fenster.png")
            fenster.resize(ARBEIT, Image.LANCZOS).save(o / "ref.png")
            prompt = (AUSBAU_APP if a.get("ausbau") else INHALT_APP).format(was=a["was"], wie=a["wie"])
            referenz = f"insitu:{a['basis']}:{basis_stem} (gerichtetes Fenster)"
        else:
            fenster = _fenster_bild(name)
            fenster.save(o / "fenster.png")
            ref = fenster.resize(ARBEIT, Image.LANCZOS)
            sx, sy = ARBEIT[0] / BUEHNE[0], ARBEIT[1] / BUEHNE[1]
            x0, y0, x1, y1 = _rahmen_fenster(name)
            ImageDraw.Draw(ref).rectangle([x0 * sx, y0 * sy, x1 * sx, y1 * sy], outline=(230, 20, 20), width=5)
            ref.save(o / "ref.png")
            prompt = MARKE_APP.format(raum=a["raum"], was=a["was"], desc=a["desc"] + a.get("zusatz", ""))
            fx, fy, z = app_fenster(name)
            referenz = (f"app:{a['hg']} (Ausschnitt ab {fx},{fy}, {z:g}-fach, roter Zielrahmen "
                        f"{tuple(a['rahmen'])})")
        for seed in seeds:
            roh = o / f"s{seed}.png"
            if roh.exists() and not neu:
                continue
            for versuch in range(4):
                try:
                    dauer = qwen.erzeugen(prompt, roh, breite=ARBEIT[0], hoehe=ARBEIT[1], seed=seed, turbo=True,
                                          referenzen=[o / "ref.png"])
                    break
                except Exception as fehler:  # noqa: BLE001 – GPU wird geteilt: Zeitüberschreitungen wiederholen
                    print(f"  {name} s{seed}: Versuch {versuch + 1} fehlgeschlagen: {fehler}", flush=True)
                    time.sleep(15)
            else:
                continue
            hg_pfad = APP_BILDER / f"{_wurzel_auftrag(name)['hg']}.webp"
            (o / f"s{seed}.json").write_text(json.dumps({
                "art": "insitu", "auftrag": name, "seed": seed, "prompt": prompt, "referenzen": [referenz],
                "hintergrund": _wurzel_auftrag(name)["hg"], "hintergrund_blob": blob_sha1(hg_pfad),
                "rahmen": list(_wurzel_auftrag(name)["rahmen"]), "fenster": list(app_fenster(name)),
                "stil": GEWAEHLT, "modell": qwen.MODELL_TURBO, "werkzeug": WERKZEUG_APP, "dauer": round(dauer, 1)},
                ensure_ascii=False, indent=2) + "\n")
            print(f"{name} s{seed}: {dauer:.0f} s", flush=True)
        for seed in seeds:
            if (o / f"s{seed}.png").exists() and (neu or not (o / _key_datei(name, seed)).exists()):
                _key_erzeugen(name, seed)


def _key_ausschnitt(name: str) -> tuple[int, int, int, int]:
    """Ausschnitt (Fensterkoordinaten, 16:9) um den Zielrahmen für das Freistellen."""
    x0, y0, x1, y1 = _rahmen_fenster(name)
    y0 = y1 - (y1 - y0) * AUFTRAEGE[name].get("hoeher", 1)
    w = max(x1 - x0, (y1 - y0) * 16 / 9) * 1.7
    w = min(w, BUEHNE[0])
    h = w * 9 / 16
    cx = min(max((x0 + x1) / 2, w / 2), BUEHNE[0] - w / 2)
    cy = min(max((y0 + y1) / 2, h / 2), BUEHNE[1] - h / 2)
    return round(cx - w / 2), round(cy - h / 2), round(cx + w / 2), round(cy + h / 2)


def _key_erzeugen(name: str, seed: int) -> None:
    """Freistellen per Bearbeitung: Alles außer dem Gegenstand wird reines Grün (#00FF00). Die Differenzmaske allein
    nahm neu gemalte Bretter der Tür und gemalte Schatten mit; das Grün trennt den Gegenstand sauber. Alpha kommt aus
    diesem Bild, die Farben aus dem In-situ-Bild."""
    import qwen  # noqa: PLC0415
    a = AUFTRAEGE[name]
    o = APP_ORDNER / name
    fenster = buehne_bild(Image.open(o / f"s{seed}.png"))
    box = _key_ausschnitt(name)
    fenster.crop(box).resize(ARBEIT, Image.LANCZOS).save(o / f"s{seed}-keyref.png")
    farbe = _wurzel_auftrag(name).get("schluessel", "gruen")
    prompt = KEY_APP.format(was=a.get("kurz") or a["was"].removeprefix("a ").removeprefix("an "),
                            farbe=SCHLUESSEL[farbe][0])
    for versuch in range(4):
        try:
            qwen.erzeugen(prompt, o / _key_datei(name, seed), breite=ARBEIT[0], hoehe=ARBEIT[1], seed=3, turbo=True,
                          referenzen=[o / f"s{seed}-keyref.png"])
            break
        except Exception as fehler:  # noqa: BLE001
            print(f"  {name} s{seed} Freistellen: Versuch {versuch + 1} fehlgeschlagen: {fehler}", flush=True)
            time.sleep(15)
    else:
        return
    meta = json.loads((o / f"s{seed}.json").read_text())
    meta["freistellen"] = {"prompt": prompt, "seed": 3, "ausschnitt": list(box)}
    (o / f"s{seed}.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n")
    print(f"{name} s{seed}: freigestellt", flush=True)


def _key_maske(name: str, stem: str, registrierung: dict) -> np.ndarray | None:
    """Alpha (0–1, Fensterkoordinaten, gerichtet wie das In-situ-Bild) aus dem grünen Schlüsselbild."""
    o = APP_ORDNER / name
    datei = _key_datei(name, stem[1:])
    if not (o / datei).exists():
        return None
    meta = json.loads((o / f"{stem}.json").read_text())
    x0, y0, x1, y1 = meta.get("freistellen", {}).get("ausschnitt") or _key_ausschnitt(name)
    k = np.asarray(Image.open(o / datei).convert("RGB").resize((x1 - x0, y1 - y0), Image.LANCZOS), np.float32)
    if "magenta" in datei:
        gruen = np.minimum(k[..., 0], k[..., 2]) - k[..., 1]
    else:
        gruen = k[..., 1] - np.maximum(k[..., 0], k[..., 2])
    a = np.clip((90 - gruen) / 60, 0, 1)
    voll = np.zeros((BUEHNE[1], BUEHNE[0]), np.float32)
    voll[y0:y1, x0:x1] = a
    s, dx, dy = registrierung.get("massstab", 1.0), registrierung.get("dx", 0), registrierung.get("dy", 0)
    bild = Image.fromarray((voll * 255).astype(np.uint8))
    cx, cy = bild.width / 2, bild.height / 2
    bild = bild.transform(bild.size, Image.AFFINE, (1 / s, 0, cx - (cx + dx) / s, 0, 1 / s, cy - (cy + dy) / s),
                          resample=Image.BILINEAR)
    return np.asarray(bild, np.float32) / 255


def _mit_key(info: dict, key: np.ndarray, e: np.ndarray, o: np.ndarray) -> dict:
    """Objekt-Ebene neu aus dem Schlüssel-Alpha: nahe am Objekt der Differenzmaske (Restversatz bis 8 px gesucht),
    kleine Inseln weg, Farben aus dem gerichteten In-situ-Bild."""
    x0, y0, x1, y1 = info["rechteck"]
    obj = info["_objekt"]
    teil = key[y0:y1, x0:x1]
    beste, versatz = -1.0, (0, 0)
    for dy in range(-8, 9, 2):
        for dx in range(-8, 9, 2):
            v = np.roll(np.roll(teil > 0.5, dy, axis=0), dx, axis=1)
            iou = (v & obj).sum() / max(1, (v | obj).sum())
            if iou > beste:
                beste, versatz = iou, (dx, dy)
    teil = np.roll(np.roll(teil, versatz[1], axis=0), versatz[0], axis=1)
    # Umgebung des Gegenstands laut Differenzmaske, ohne deren Löcher (wo der Gegenstand zufällig wie das Original
    # aussieht, z. B. ein leeres Kalenderblatt über einem hellen Kalender)
    nah = ndimage.binary_dilation(ndimage.binary_fill_holes(info["_maske"] | obj), scheibe(14))
    fest = (teil > 0.5) & nah
    lab, n = ndimage.label(fest)
    if n:
        fl = ndimage.sum(fest, lab, range(1, n + 1))
        fest = np.isin(lab, [i + 1 for i, f in enumerate(fl) if f >= 0.02 * fl.max()])
    # nur kleine Löcher füllen: Lücken zwischen Teilen (Stäbe des Abakus) hat das Grün schon als Hintergrund markiert
    fest = kleine_loecher_fuellen(fest, groesse=60)
    # Saum: Am Rand der grünen Maske bleibt oft ein Streifen Wand stehen (heller Rand um den Gegenstand). Randpixel,
    # die im In-situ-Bild unverändert den Hintergrund zeigen, gehören nicht zum Gegenstand.
    weich = lambda a: np.stack([ndimage.gaussian_filter(a[..., k], 1.0) for k in range(3)], axis=2)  # noqa: E731
    gleich = np.abs(weich(e[y0:y1, x0:x1]) - weich(o[y0:y1, x0:x1])).max(axis=2) < 22
    band = fest & ~ndimage.binary_erosion(fest, scheibe(5))
    fest = fest & ~(band & gleich)
    fest = ndimage.binary_opening(fest, scheibe(1))
    alpha = np.where(ndimage.binary_dilation(fest, scheibe(1)), teil, 0) * ndimage.binary_dilation(fest, scheibe(2))
    alpha = np.clip(alpha, 0, 1)
    bb = Image.fromarray((alpha > 0.02).astype(np.uint8) * 255).getbbox()
    if bb is None:
        return info
    # Farbstich über den Ring um das Rechteck ausgleichen – nur als kleine Verschiebung je Kanal: Eine lineare
    # Anpassung an eine einfarbige Wand verzerrte dunkle Farben des Gegenstands (dunkles Holz wurde hellbraun)
    ring = np.zeros(o.shape[:2], bool)
    ring[max(0, y0 - 70):y1 + 70, max(0, x0 - 70):x1 + 70] = True
    ring[y0:y1, x0:x1] = False
    rgb = e[y0:y1, x0:x1].copy()
    for kanal in range(3):
        rgb[..., kanal] += float(np.clip(np.median(o[..., kanal][ring]) - np.median(e[..., kanal][ring]), -12, 12))
    rgba = np.dstack([rgb.clip(0, 255).astype(np.uint8), (alpha * 255).astype(np.uint8)])
    info = dict(info)
    info["randberuehrung"] = 0.0
    info["_rgba"] = Image.fromarray(rgba).crop(bb)
    info["bbox"] = [x0 + bb[0], y0 + bb[1], x0 + bb[2], y0 + bb[3]]
    info["_objekt"] = fest
    info["freistellen"] = {"iou_differenzmaske": round(float(beste), 3), "versatz": list(versatz)}
    ys, xs = np.where(fest)
    info["unten"], info["oben"] = int(y0 + ys.max()), int(y0 + ys.min())
    return info


def _gewaehlt(name: str) -> str:
    """Gewählter Stem eines Auftrags (auswahl.txt im Auftragsordner, sonst der beste Treffer)."""
    datei = APP_ORDNER / name / "auswahl.txt"
    if datei.exists():
        return datei.read_text().strip()
    besten = sorted((json.loads(j.read_text()) for j in (APP_ORDNER / name).glob("s*.json")),
                    key=lambda m: (not m.get("urteil", "").startswith("ok"), m.get("guete", 99)))
    if not besten:
        raise SystemExit(f"{name}: noch nichts erzeugt")
    return f"s{besten[0]['seed']}"


def app_ausschneiden(namen: list[str]) -> None:
    for name in namen:
        a = AUFTRAEGE[name]
        o = APP_ORDNER / name
        orig = buehne(Image.open(o / "fenster.png"))
        x0, y0, x1, y1 = _rahmen_fenster(name)
        b, h = x1 - x0, y1 - y0
        anker = {"x": round((x0 + x1) / 2), "y": round(y1)}
        basis = None
        if "basis" in a:
            bs = a.get("basis_stem") or _gewaehlt(a["basis"])
            basis = (Image.open(APP_ORDNER / a["basis"] / f"{bs}.webp").convert("RGBA"),
                     json.loads((APP_ORDNER / a["basis"] / f"{bs}.json").read_text()))
        streifen = []
        for roh in sorted(o.glob("s*.png")):
            if not roh.stem[1:].isdigit():
                continue
            meta = json.loads(roh.with_suffix(".json").read_text())
            e = buehne(Image.open(roh))
            e, registrierung = registrieren(orig, e, (round(x0), round(y0), round(x1), round(y1)))
            Image.fromarray(e.clip(0, 255).astype(np.uint8)).save(o / f"{roh.stem}-fenster.png")
            # Bearbeitungen, die höher werden als die Basis (Poststapel), schneiden höher aus (`hoeher`)
            rel = rechteck_um(anker, round(b * a.get("hoeher", 1) ** 0.5), round(h * a.get("hoeher", 1)))
            info = ausschneiden_eins(orig, e, anker, rel, 0.55 * b * h, (b, h * a.get("hoeher", 1)))
            key = _key_maske(name, roh.stem, registrierung) if info.get("ok") else None
            if key is not None:
                info = _mit_key(info, key, e, orig)
            if basis is None:
                # Mit Grün freigestellt zählt die Umgebung nicht (neu getönte Wand, gemalter Schatten): Rand und Drift
                # nur noch grob; die Farben gleicht der Ring um den Rahmen aus
                ok, urteil = bewerten(info, anker, round(h), drift_max=40 if key is not None else 11,
                                     massstab_max=1.6 if key is not None else 1.28,
                                     massstab_min=a.get("massstab_min", 0.72))
            else:
                ok, urteil = (info.get("ok", False), "ok" if info.get("ok") else info.get("grund", ""))
            streifen.append(diagnose(orig, e, info, f"{name} {roh.stem}", urteil))
            meta.update(registrierung=registrierung, urteil=urteil if ok else f"niete: {urteil}")
            if ok:
                fx, fy, z = (meta["fenster"] if "fenster" in meta else app_fenster(name))
                rgba = info["_rgba"]
                bx0, by0 = info["bbox"][0], info["bbox"][1]
                if basis is not None:
                    rgba, (bx0, by0) = _vereinen(basis, rgba, (bx0, by0), z, fx, fy)
                rgba.save(o / f"{roh.stem}.webp", quality=92, alpha_quality=95, method=6)
                meta["bbox_buehne"] = [round(fx + bx0 / z, 1), round(fy + by0 / z, 1),
                                       round(fx + (bx0 + rgba.width) / z, 1), round(fy + (by0 + rgba.height) / z, 1)]
                meta["zoom"] = z
                meta["guete"] = round(info["drift_ring"] + 4 * abs(1 - info.get("massstab_ist", 1)), 3)
                meta["messung"] = {k: v for k, v in info.items() if not k.startswith("_") and k != "bbox"}
            roh.with_suffix(".json").write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n")
            print(f"{name} {roh.stem}: {meta['urteil']}" + (f" · Bühne {meta.get('bbox_buehne')}" if ok else ""))
        if streifen:
            breite = max(s.width for s in streifen)
            blatt = Image.new("RGB", (breite, sum(s.height for s in streifen)), (250, 248, 244))
            y = 0
            for s in streifen:
                blatt.paste(s, (0, y))
                y += s.height
            blatt.save(o / "diagnose.jpg", quality=80)


def _vereinen(basis: tuple[Image.Image, dict], aenderung: Image.Image, lage: tuple[int, int], z: float, fx: int,
              fy: int) -> tuple[Image.Image, tuple[int, int]]:
    """Basis-Objekt (z. B. leerer Trog) und die Änderung (Futter) zu einer Ebene: gleiche Form wie die Basis, darüber
    die geänderten Pixel. Lage in Fensterkoordinaten."""
    bild, meta = basis
    bb = meta["bbox_buehne"]
    bx, by = round((bb[0] - fx) * z), round((bb[1] - fy) * z)
    x0, y0 = min(bx, lage[0]), min(by, lage[1])
    x1, y1 = max(bx + bild.width, lage[0] + aenderung.width), max(by + bild.height, lage[1] + aenderung.height)
    leinwand = Image.new("RGBA", (x1 - x0, y1 - y0), (0, 0, 0, 0))
    leinwand.alpha_composite(bild, (bx - x0, by - y0))
    leinwand.alpha_composite(aenderung, (lage[0] - x0, lage[1] - y0))
    return leinwand, (x0, y0)


def _manifest_eintraege(schluessel: list[str], versaetze: dict[str, list[int]], quellen: dict[str, str]) -> None:
    """Manifest-Einträge nur dieser Schlüssel (und ihrer Schatten-Ebenen) neu schreiben – die übrigen bleiben, wie sie
    sind (andere Sitzungen liefern gleichzeitig)."""
    sys.path.insert(0, str(WURZEL / "packages" / "app" / "werkzeuge"))
    import raumbilder  # noqa: PLC0415
    daten = json.loads(APP_MANIFEST.read_text())
    for k in schluessel:
        alt = daten.get(k, {})
        e = raumbilder.eintrag(APP_BILDER / f"{k}.webp")
        for feld in ("hinweis",):
            if feld in alt:
                e[feld] = alt[feld]
        e["quelle"] = quellen.get(k, alt.get("quelle", ""))
        s = APP_BILDER / f"{k}-schatten.webp"
        if s.exists():
            daten[f"{k}-schatten"] = raumbilder.eintrag(s)
            e["schatten"] = f"{k}-schatten"
            if k in versaetze:
                e["schattenVersatz"] = versaetze[k]
        else:
            daten.pop(f"{k}-schatten", None)
        daten[k] = e
    APP_MANIFEST.write_text(json.dumps(dict(sorted(daten.items())), indent=2, ensure_ascii=False) + "\n")


def schatten_ebene(schluessel: str, licht: str, skala: float) -> list[int] | None:
    """Schatten-Ebene eines App-Bildes neu rechnen (ebenen.py); liefert den Versatz fürs Manifest."""
    from ebenen import LICHT_PAPIER, sprite_schatten  # noqa: PLC0415
    sys.path.insert(0, str(WURZEL / "packages" / "app" / "werkzeuge"))
    import raumbilder  # noqa: PLC0415
    pfad = APP_BILDER / f"{schluessel}.webp"
    ziel = APP_BILDER / f"{schluessel}-schatten.webp"
    if licht == "-":
        ziel.unlink(missing_ok=True)
        return None
    bild = Image.open(pfad)
    meta = raumbilder.eintrag(pfad)
    s_bild, lage = sprite_schatten(pfad, meta, LICHT_PAPIER[licht], bild.height / skala)
    s_bild.convert("RGB").save(ziel, quality=85, method=6)
    return [round(lage["x"] * bild.width), round(lage["y"] * bild.height)]


def app_liefern(paare: list[str], licht: str, trotzdem: bool) -> None:
    versaetze: dict[str, list[int]] = {}
    quellen: dict[str, str] = {}
    for paar in paare:
        k, _, rest = paar.partition("=")
        name, _, stem = rest.partition(":")
        meta = json.loads((APP_ORDNER / name / f"{stem}.json").read_text())
        if not meta.get("urteil", "").startswith("ok") and not trotzdem:
            raise SystemExit(f"{k}={rest}: {meta.get('urteil')} – nicht geliefert")
        ziel = APP_BILDER / f"{k}.webp"
        ziel.parent.mkdir(parents=True, exist_ok=True)
        Image.open(APP_ORDNER / name / f"{stem}.webp").save(ziel, quality=86, alpha_quality=90, method=6)
        herkunft_schreiben(ziel, {**{f: w for f, w in meta.items() if f not in ("messung",)}, "stem": f"{name}:{stem}",
                                  "messung": meta.get("messung", {}), "geliefert": time.strftime("%Y-%m-%d %H:%M")})
        v = schatten_ebene(k, licht, float(meta.get("zoom", 1)))
        if v is not None:
            versaetze[k] = v
        quellen[k] = f"{WERKZEUG_APP}: {name} {stem}"
        print(f"{k} ← {name}:{stem} ({meta.get('urteil')}; Bühne {meta.get('bbox_buehne')})")
    _manifest_eintraege([p.partition("=")[0] for p in paare], versaetze, quellen)


def schatten_liefern(angaben: list[str], licht: str) -> None:
    """Schatten-Ebenen für schon gelieferte Bilder (z. B. umgezeichnete Figuren); <schlüssel>@<bildpixel je
    Bühnenpixel>, ohne Angabe 1."""
    versaetze: dict[str, list[int]] = {}
    quellen: dict[str, str] = {}
    for angabe in angaben:
        k, _, sk = angabe.partition("@")
        v = schatten_ebene(k, licht, float(sk or 1))
        if v is not None:
            versaetze[k] = v
        h = APP_BILDER / f"{k}.herkunft.json"
        if h.exists():
            hk = json.loads(h.read_text())
            quellen[k] = f"{hk.get('werkzeug', '')}: {k} {hk.get('stem', '')}".strip()
    _manifest_eintraege([a.partition("@")[0] for a in angaben], versaetze, quellen)


def app_teilen(angabe: str, ab: int, teil: str = "rand", ellipse: tuple[float, ...] | None = None) -> None:
    """Vordere Ebene eines Gegenstands, um den ein Drache greift (Trog an der Boxtür): dieselbe Objekt-Ebene, aber nur
    ab Zeile `ab` (Bildpixel; Oberkante des vorderen Rands). Deckungsgleich mit dem Ganzen; Ergebnis <stem>-rand.webp
    mit eigener Herkunft. Der ganze Gegenstand steht hinter dem Drachen, der Rand davor."""
    name, _, stem = angabe.partition(":")
    o = APP_ORDNER / name
    bild = np.asarray(Image.open(o / f"{stem}.webp").convert("RGBA")).copy()
    bild[:ab, :, 3] = 0
    if ellipse:
        # Mulde (z. B. eines Nests) als Ellipse cx, cy, a, b: Der vordere Rand ist, was unter ihr und außerhalb liegt
        cx, cy, ea, eb = ellipse
        yy, xx = np.mgrid[0:bild.shape[0], 0:bild.shape[1]]
        innen = ((xx - cx) / ea) ** 2 + ((yy - cy) / eb) ** 2 < 1
        bild[innen | (yy < cy), 3] = 0
    Image.fromarray(bild).save(o / f"{stem}-{teil}.webp", quality=92, alpha_quality=95, method=6)
    meta = json.loads((o / f"{stem}.json").read_text())
    meta["teil"] = {"art": "vorderer Rand" if teil == "rand" else "oben beschnitten (Reste des Hintergrunds)",
                    "von": f"{name}:{stem}", "ab_zeile": ab}
    (o / f"{stem}-{teil}.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n")
    print(f"{name}:{stem}-{teil} (ab Zeile {ab} von {bild.shape[0]})")


def app_gemeinsam(angaben: list[str], vorn: str, ab: int) -> None:
    """Varianten eines Gegenstands in zwei Ebenen (Trog: leer und je Futter) auf eine gemeinsame Leinwand: gleiche
    Größe und Lage für alle (Union der Ausschnitte in Bühnenpixeln), damit jede Variante am selben Anker deckungsgleich
    steht. Die vordere Ebene `vorn` (Basis, Zeilen ab `ab`) wird zusätzlich in jede hintere Ebene kopiert: Unterkante
    und Fuß sind dann bei allen gleich, und kein Rest der Vorderseite einer Variante schaut unter dem Rand hervor.
    Ergebnis je Angabe <stem>-gemeinsam.webp, dazu <basis>/<stem>-vorn.webp."""
    teile = []
    for angabe in [vorn, *angaben]:
        name, _, stem = angabe.partition(":")
        o = APP_ORDNER / name
        meta = json.loads((o / f"{stem}.json").read_text())
        teile.append((name, stem, Image.open(o / f"{stem}.webp").convert("RGBA"), meta))
    z = teile[0][3]["zoom"]
    x0 = min(m["bbox_buehne"][0] for *_, m in teile)
    y0 = min(m["bbox_buehne"][1] for *_, m in teile)
    x1 = max(m["bbox_buehne"][2] for *_, m in teile)
    y1 = max(m["bbox_buehne"][3] for *_, m in teile)
    groesse = (round((x1 - x0) * z), round((y1 - y0) * z))
    lage = lambda m: (round((m["bbox_buehne"][0] - x0) * z), round((m["bbox_buehne"][1] - y0) * z))  # noqa: E731
    _, vstem, vbild, vmeta = teile[0]
    front = np.asarray(vbild).copy()
    front[:ab, :, 3] = 0
    front_bild = Image.new("RGBA", groesse, (0, 0, 0, 0))
    front_bild.alpha_composite(Image.fromarray(front), lage(vmeta))
    bbox = [round(x0, 1), round(y0, 1), round(x0 + groesse[0] / z, 1), round(y0 + groesse[1] / z, 1)]

    def schreiben(name: str, stem: str, bild: Image.Image, meta: dict, art: str) -> None:
        o = APP_ORDNER / name
        bild.save(o / f"{stem}.webp", quality=92, alpha_quality=95, method=6)
        (o / f"{stem}.json").write_text(json.dumps({**meta, "bbox_buehne": bbox, "teil": {
            "art": art, "vorn": f"{teile[0][0]}:{vstem} ab Zeile {ab}", "gemeinsam_mit": [vorn, *angaben]}},
            ensure_ascii=False, indent=2) + "\n")
        print(f"{name}:{stem} ({art}, {groesse[0]} × {groesse[1]}, Bühne {bbox})")

    schreiben(teile[0][0], f"{vstem}-vorn", front_bild, vmeta, "vordere Ebene")
    # ab der Oberkante des vorderen Rands gehört nur der Umriss der Basis zur hinteren Ebene (sonst schauen Seitenteile
    # einer anders gezeichneten Variante unter dem Rand hervor, und der Fuß im Manifest wandert)
    rand_oben = lage(vmeta)[1] + ab
    front_alpha = np.asarray(front_bild)[..., 3]
    for name, stem, bild, meta in teile:
        leinwand = Image.new("RGBA", groesse, (0, 0, 0, 0))
        leinwand.alpha_composite(bild, lage(meta))
        feld = np.asarray(leinwand).copy()
        feld[rand_oben:, :, 3] = np.minimum(feld[rand_oben:, :, 3], front_alpha[rand_oben:])
        leinwand = Image.fromarray(feld)
        leinwand.alpha_composite(front_bild)
        schreiben(name, f"{stem}-gemeinsam", leinwand, meta, "hintere Ebene (mit vorderer Ebene darüber)")


def _opt(name: str) -> str | None:
    return next((a.split("=", 1)[1] for a in sys.argv if a.startswith(f"--{name}=")), None)


if __name__ == "__main__":
    befehl = sys.argv[1] if len(sys.argv) > 1 else ""
    rest = [a for a in sys.argv[2:] if not a.startswith("--")]
    if befehl == "app-liste":
        for n in AUFTRAEGE:
            a = _wurzel_auftrag(n)
            print(f"{n:28s} {a['hg']:18s} Rahmen {a['rahmen']} zoom {a.get('zoom', 1)}"
                  + (f"  (Bearbeitung von {AUFTRAEGE[n]['basis']})" if "basis" in AUFTRAEGE[n] else ""))
    elif befehl == "app-erzeugen":
        app_erzeugen(app_auftraege(rest), tuple(int(s) for s in (_opt("seeds") or "3,4,5").split(",")),
                     "--neu" in sys.argv)
    elif befehl == "app-ausschneiden":
        app_ausschneiden(app_auftraege(rest))
    elif befehl == "app-liefern":
        app_liefern(rest, _opt("licht") or "papier", "--trotzdem" in sys.argv)
    elif befehl == "app-teilen":
        app_teilen(rest[0], int(_opt("ab") or 0), _opt("teil") or "rand",
                   tuple(float(v) for v in _opt("ellipse").split(",")) if _opt("ellipse") else None)
    elif befehl == "app-gemeinsam":
        app_gemeinsam(rest, _opt("vorn") or rest[0], int(_opt("ab") or 0))
    elif befehl == "schatten":
        schatten_liefern(rest, _opt("licht") or "papier-boden")
    else:
        {"erzeugen": erzeugen, "ausschneiden": ausschneiden}[befehl]()
