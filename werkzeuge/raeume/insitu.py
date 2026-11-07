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
from bausteine import AUSWAHL_DATEI, BUEHNE, EXPORT, ROH, auswahl_laden, rohpfad  # noqa: E402
from raeume import FIGUREN, INSITU, RAEUME, REQUISITEN  # noqa: E402

ORDNER = ROH / "insitu"

MARKE_REF = ("Image 1 shows a room with a red rectangular frame drawn on it. Place the {kurz} from image 2 exactly "
             "inside the red frame, filling it: {desc}. Its lowest point stands on the {flaeche} at the bottom edge "
             "of the frame. Redraw it from the same elevated camera angle as the room, with matching warm lighting; "
             "it casts a soft shadow. Then remove the red frame completely and keep everything else in image 1 "
             "exactly unchanged.")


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


def bewerten(info: dict, anker: dict, soll_h: int) -> tuple[bool, str]:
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
    if info["drift_ring"] > 8:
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


if __name__ == "__main__":
    {"erzeugen": erzeugen, "ausschneiden": ausschneiden}[sys.argv[1]]()
