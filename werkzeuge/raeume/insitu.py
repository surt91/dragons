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


def bewerten(info: dict, anker: dict, soll_h: int, drift_max: float = 8) -> tuple[bool, str]:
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
    if not 0.72 <= verhaeltnis <= 1.28:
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
KEY_APP = ("Keep the {was} exactly as it is, with all its parts and colours. Paint everything else in the picture "
           "– the background, the walls, the floor and everything around it – in one flat, uniform pure green colour "
           "(#00FF00) without any texture, lines or shading. Nothing else changes.")
KEIN_TEXT = " It carries no letters, numbers, symbols or writing of any kind."

_STALL = ("the front of a wooden dragon stable: tall dark door openings above wooden half doors, oak posts and "
          "beams, a straw-covered floor in front")
_TROG = ("a sturdy open feeding trough of thick oak boards bound with dark iron bands that hangs on the outside of "
         "the half door from two short iron hooks over the top edge of the door. Its top rim stands a little above "
         "the top edge of the door; its plain front board faces us, and above it a thin strip of the inside and "
         "the higher back rim are visible.")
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
                           "desc": ("a wide polished brass plate with a thin engraved border line, mounted on a "
                                    "slightly larger dark oak board with rounded corners and fixed with four brass "
                                    "screws to the beam above the door opening. The brass plate is completely blank."
                                    + KEIN_TEXT)},
    # Rosette auf der Halbtür (Anker rosette-1: x 357, Fuß y 623, h 70); Silber und Bronze als Bearbeitung
    "stall-rosette-gold": {"hg": "stall/stall-1", "rahmen": (338, 553, 376, 623), "zoom": 3, "raum": _STALL,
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
    # Strohlager der Notunterbringung vorn im Gang (Anker not-1: x 760, y 884, b 300, h 80)
    "stall-strohlager": {"hg": "stall/stall-1", "rahmen": (610, 806, 910, 888), "zoom": 1.5, "raum": _STALL,
                         "was": "a straw bed on the floor",
                         "desc": ("a low, flat bed of loose golden straw lying on the floor of the aisle, much wider "
                                  "than high, with a few loose stalks at its edges.")},
}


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
            prompt = INHALT_APP.format(was=a["was"], wie=a["wie"])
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
            if (o / f"s{seed}.png").exists() and (neu or not (o / f"s{seed}-key.png").exists()):
                _key_erzeugen(name, seed)


def _key_ausschnitt(name: str) -> tuple[int, int, int, int]:
    """Ausschnitt (Fensterkoordinaten, 16:9) um den Zielrahmen für das Freistellen."""
    x0, y0, x1, y1 = _rahmen_fenster(name)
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
    prompt = KEY_APP.format(was=a.get("kurz") or a["was"].removeprefix("a ").removeprefix("an "))
    for versuch in range(4):
        try:
            qwen.erzeugen(prompt, o / f"s{seed}-key.png", breite=ARBEIT[0], hoehe=ARBEIT[1], seed=3, turbo=True,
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
    if not (o / f"{stem}-key.png").exists():
        return None
    meta = json.loads((o / f"{stem}.json").read_text())
    x0, y0, x1, y1 = meta.get("freistellen", {}).get("ausschnitt") or _key_ausschnitt(name)
    k = np.asarray(Image.open(o / f"{stem}-key.png").convert("RGB").resize((x1 - x0, y1 - y0), Image.LANCZOS),
                   np.float32)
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


def _mit_key(info: dict, key: np.ndarray, e: np.ndarray) -> dict:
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
    nah = ndimage.binary_dilation(info["_maske"] | obj, scheibe(14))
    fest = (teil > 0.5) & nah
    lab, n = ndimage.label(fest)
    if n:
        fl = ndimage.sum(fest, lab, range(1, n + 1))
        fest = np.isin(lab, [i + 1 for i, f in enumerate(fl) if f >= 0.02 * fl.max()])
    fest = ndimage.binary_fill_holes(fest)
    alpha = np.where(ndimage.binary_dilation(fest, scheibe(1)), teil, 0) * ndimage.binary_dilation(fest, scheibe(2))
    alpha = np.clip(alpha, 0, 1)
    bb = Image.fromarray((alpha > 0.02).astype(np.uint8) * 255).getbbox()
    if bb is None:
        return info
    rgb = e[y0:y1, x0:x1].clip(0, 255).astype(np.uint8)
    rgba = np.dstack([rgb, (alpha * 255).astype(np.uint8)])
    info = dict(info)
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
            rel = rechteck_um(anker, round(b), round(h))
            info = ausschneiden_eins(orig, e, anker, rel, 0.55 * b * h, (b, h))
            key = _key_maske(name, roh.stem, registrierung) if info.get("ok") else None
            if key is not None:
                info = _mit_key(info, key, e)
            if basis is None:
                ok, urteil = bewerten(info, anker, round(h), drift_max=11)  # vergrößerte Fenster: gröbere Textur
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
    elif befehl == "schatten":
        schatten_liefern(rest, _opt("licht") or "papier-boden")
    else:
        {"erzeugen": erzeugen, "ausschneiden": ausschneiden}[befehl]()
