"""Verfahren A: Geräte und Figuren in situ malen lassen und per Differenzmaske als eigene Ebene herauslösen.

Schritt 1 (erzeugen): Bearbeitung des leeren Labor-Hintergrunds (je Ausbaustufe) mit Qwen-Image 2.1 –
„place … on the left workbench, matching perspective and lighting, casting a soft shadow, keep everything else
unchanged“. Wahlweise mit dem vorhandenen Sprite als zweitem Referenzbild (gleiches Aussehen des Geräts).
Ergebnis: roh/insitu/<stufe>-<id>-<variante>-s<seed>.png (+ JSON).

Schritt 2 (ausschneiden): beide Bilder auf die Bühne (1600 × 900) bringen, die Bearbeitung auf das Original
registrieren (Maßstab + Verschiebung), Farbdrift im Ring um das Rechteck ausgleichen, Differenz nur im Rechteck um den Anker, Schwellen (hoch: Gerät, niedrig: angrenzender Schatten),
Öffnen gegen dünne Kantenlinien, Löcher füllen, Dilatation, weiche Kante → RGBA-Ausschnitt mit Position
(assets/labor/insitu/…webp) und Umriss nur des Geräts (für Treffertest und Hervorhebung). Kennzahlen und ein
Diagnosebogen landen in roh/insitu/ (*.maske.json, diagnose-*.jpg); die besten Kandidaten
(automatischer Nieten-Filter + Auswahl in WAHL) kommen nach assets/labor/insitu.js.

Aufruf (aus dem Projektwurzelverzeichnis):
    python3 -I prototypen/spikes/raumansicht/insitu.py erzeugen [--nur=id,id] [--stufe=1,2] [--variante=text,ref,marke,marke_ref] [--seeds=1,3,4]
    python3 -I prototypen/spikes/raumansicht/insitu.py ausschneiden
    python3 -I prototypen/spikes/raumansicht/insitu.py beispiele      # bilder/insitu-beispiele.jpg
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

HIER = Path(__file__).resolve().parent
sys.path.insert(0, str(HIER.parents[2] / "werkzeuge" / "comfyui"))
import qwen  # noqa: E402

ROH = HIER / "roh"
INSITU = ROH / "insitu"
ZIEL = HIER / "assets" / "labor" / "insitu"
BUEHNE = (1600, 900)

HINTERGRUND = {1: "labor-innen-s2", 2: "labor-innen-2-s1"}

# id: (Beschreibung, Kurzname, Ort, Sprite-Rohbild, Anker je Stufe (Bühnenpixel), Rechteck relativ zum Anker)
#   Rechteck: (links, oben, rechts, unten) in Pixeln relativ zum Anker – großzügig, Schatten fällt nach rechts
SLOTS: dict[str, dict] = {
    "schierlampe": dict(
        desc="an egg candling lamp: a small brass lantern with a glowing lens on a little wooden stand, with a large "
             "speckled dragon egg resting in a cradle in front of the light",
        kurz="egg candling lamp", ort="near the left end of the left workbench, standing on its tabletop",
        sprite="schierlampe-s1", anker={1: (232, 488), 2: (252, 510)}, rechteck=(-140, -260, 190, 45)),
    "pigmentprisma": dict(
        desc="a pigment prism: a clear crystal prism held in an ornate brass stand on a small wooden base, splitting "
             "a beam of light into a fan of rainbow colours",
        kurz="crystal prism on its brass stand", ort="on the right half of the left workbench, standing on its tabletop",
        sprite="pigmentprisma-s1", anker={1: (565, 488), 2: (570, 510)}, rechteck=(-170, -250, 190, 45)),
    "musterlinse": dict(
        desc="a pattern lens: a large round magnifying glass on an articulated brass arm mounted on a heavy wooden "
             "base, with a small tray of coloured dragon scale samples beneath it",
        kurz="magnifying glass on its brass arm", ort="on the left half of the right workbench, standing on its tabletop",
        sprite="musterlinse-s1", anker={1: (1045, 488), 2: (1045, 510)}, rechteck=(-180, -260, 200, 45)),
    "abakus": dict(
        desc="an inheritance abacus: an upright wooden abacus frame with five rows of coloured glass beads and small "
             "brass labels, standing on a wooden base",
        kurz="wooden abacus", ort="near the right end of the right workbench, standing on its tabletop",
        sprite="abakus-s1", anker={1: (1350, 488), 2: (1330, 510)}, rechteck=(-170, -240, 190, 45)),
    "messstand": dict(
        desc="a measuring station for dragons: a large brass platform scale with a big round dial, next to it a tall "
             "wooden measuring pole with painted markings and a coiled leather measuring tape hanging on a hook",
        kurz="brass weighing scale with the measuring pole",
        ort="on the wooden floor in the front left corner of the room, in front of the left workbench",
        sprite="messstand-s1", anker={1: (215, 805), 2: (220, 808)}, rechteck=(-210, -470, 280, 160)),
    "kartentisch": dict(
        desc="a low map table: a sturdy wooden table on carved legs with a large parchment chart of lines, circles "
             "and symbols spread on top, held down by brass weights, with a pair of brass compasses",
        kurz="map table", ort="on the floor in the front right part of the room, in front of the right workbench",
        sprite="kartentisch-s1", anker={1: (1150, 870), 2: (1150, 872)}, rechteck=(-300, -330, 330, 160)),
    "tieraerztin": dict(
        desc="a friendly veterinarian woman in her forties in a practical brown dress with a leather apron, rolled-up "
             "sleeves and hair tied back, holding a leather medicine bag",
        kurz="veterinarian woman",
        ort="standing on the floor in the front middle of the room, in the gap between the two workbenches",
        sprite="tieraerztin-s1", anker={1: (801, 842), 2: (801, 845)}, rechteck=(-200, -680, 240, 160)),
    "farbkundler": dict(
        desc="a thin elderly colour scholar with round spectacles and a grey goatee in a paint-stained green velvet "
             "robe, holding a fan of colour swatch cards",
        kurz="elderly colour scholar", ort="standing on the floor at the front right of the room",
        sprite="farbkundler-s1", anker={1: (1432, 852), 2: (1432, 855)}, rechteck=(-230, -660, 168, 160)),
    # Gegenprobe im Stall (Stufe 1, Box 1): ein Trog mit Hammelfleisch
    "trog": dict(
        desc="a sturdy rectangular wooden feeding trough with iron bands, filled with raw mutton legs and chunks of "
             "red meat",
        kurz="wooden feeding trough with the meat", ort="on the packed earth floor in front of the left stall, "
             "slightly to the right of its centre",
        sprite="trog-hammel-s2", anker={1: (455, 798)}, rechteck=(-170, -170, 190, 110),
        hintergrund={1: "stall-innen-1-v2-s2"}),
}

TEXT = ("Place {desc} {ort}. Match the perspective, scale and warm lighting of the room exactly; it stands firmly on "
        "the surface and casts a soft shadow. Keep everything else in the image exactly unchanged.")
REF = ("Place the {kurz} from image 2 {ort} in image 1. Redraw it from the same elevated camera angle as the room, "
       "matching scale and warm lighting; it stands firmly on the surface and casts a soft shadow. Keep everything "
       "else in image 1 exactly unchanged.")


# Variante „marke“: Zielrahmen (Breite, Höhe in Bühnenpixeln, Fuß auf dem Anker) rot ins Referenzbild gezeichnet
MARKE = {"schierlampe": (85, 175), "pigmentprisma": (110, 160), "musterlinse": (120, 165), "abakus": (150, 150),
         "messstand": (215, 330), "kartentisch": (320, 175), "tieraerztin": (165, 515), "farbkundler": (215, 495),
         "trog": (150, 92)}
MARKE_TEXT = ("Image 1 shows a room with a red rectangular frame drawn on it. Place {desc} exactly inside the red "
              "frame, filling it: its lowest point stands on the {flaeche} at the bottom edge of the frame. Match the "
              "perspective and warm lighting of the room; it casts a soft shadow. Then remove the red frame "
              "completely and keep everything else in the image exactly unchanged.")
MARKE_REF = ("Image 1 shows a room with a red rectangular frame drawn on it. Place the {kurz} from image 2 exactly "
             "inside the red frame, filling it: its lowest point stands on the {flaeche} at the bottom edge of the "
             "frame. Redraw it from the same elevated camera angle as the room, with matching warm lighting; it "
             "casts a soft shadow. Then remove the red frame completely and keep everything else in image 1 exactly "
             "unchanged.")


def MARKE_GROESSE(slot: dict) -> tuple[int, int]:
    return MARKE[next(k for k, v in SLOTS.items() if v is slot)]


def markiert(pfad: Path, gid: str, stufe: int) -> Path:
    """Referenz mit rotem Zielrahmen; Bühnenkoordinaten → Rohbild (Höhe 928 → 900, mittig zugeschnitten)."""
    bild = Image.open(pfad).convert("RGB")
    f = BUEHNE[1] / bild.height
    dx = (round(bild.width * f) - BUEHNE[0]) // 2
    ax, ay = SLOTS[gid]["anker"][stufe]
    bw, bh = MARKE[gid]
    roh = lambda x, y: ((x + dx) / f, y / f)
    z = ImageDraw.Draw(bild)
    z.rectangle([*roh(ax - bw / 2, ay - bh), *roh(ax + bw / 2, ay)], outline=(230, 20, 20), width=5)
    ziel = Path(tempfile.gettempdir()) / f"insitu-marke-{stufe}-{gid}.png"
    bild.save(ziel)
    return ziel


def rohpfad(name: str) -> Path:
    for p in (ROH / f"{name}.png", ROH / f"{name}.webp", ROH / "verworfen" / f"{name}.png"):
        if p.exists():
            return p
    raise FileNotFoundError(name)


def flach(pfad: Path) -> Path:
    """RGB-Kopie (Alpha auf Hellgrau), weil LoadImage den Alphakanal verwirft; WebP → PNG für den Upload."""
    bild = Image.open(pfad).convert("RGBA")
    grund = Image.new("RGBA", bild.size, (235, 235, 235, 255))
    grund.alpha_composite(bild)
    ziel = Path(tempfile.gettempdir()) / f"insitu-ref-{pfad.stem}.png"
    grund.convert("RGB").save(ziel)
    return ziel


def argument(name: str, standard: list[str]) -> list[str]:
    for a in sys.argv:
        if a.startswith(f"--{name}="):
            return a.split("=", 1)[1].split(",")
    return standard


def erzeugen() -> None:
    INSITU.mkdir(parents=True, exist_ok=True)
    ids = argument("nur", list(SLOTS))
    stufen = [int(s) for s in argument("stufe", ["1", "2"])]
    varianten = argument("variante", ["text", "ref"])
    seeds = [int(s) for s in argument("seeds", ["1", "3", "4"])]
    for stufe in stufen:
        for gid in ids:
            s = SLOTS[gid]
            if stufe not in s["anker"]:
                continue
            hg = flach(rohpfad(s.get("hintergrund", HINTERGRUND)[stufe]))
            flaeche = "tabletop" if s["anker"][stufe][1] < 600 else "floor"
            for variante in varianten:
                vorlage = {"text": TEXT, "ref": REF, "marke": MARKE_TEXT, "marke_ref": MARKE_REF}[variante]
                prompt = vorlage.format(**s, flaeche=flaeche)
                basis = markiert(rohpfad(s.get("hintergrund", HINTERGRUND)[stufe]), gid, stufe) if variante.startswith("marke") else hg
                refs = [basis] + ([flach(rohpfad(s["sprite"]))] if variante.endswith("ref") else [])
                for seed in seeds:
                    ziel = INSITU / f"{stufe}-{gid}-{variante}-s{seed}.png"
                    if ziel.exists():
                        continue
                    t = time.time()
                    try:
                        qwen.erzeugen(prompt, ziel, breite=1664, hoehe=928, seed=seed, referenzen=refs)
                    except Exception as fehler:  # noqa: BLE001
                        print(f"{ziel.name}: FEHLER {fehler}", flush=True)
                        continue
                    ziel.with_suffix(".json").write_text(json.dumps(
                        {"stufe": stufe, "id": gid, "variante": variante, "seed": seed, "prompt": prompt,
                         "referenzen": [s.get("hintergrund", HINTERGRUND)[stufe] + (" (mit rotem Zielrahmen)" if variante.startswith("marke") else "")] + ([s["sprite"]] if variante.endswith("ref") else []),
                         "modell": qwen.MODELL_TURBO}, indent=2, ensure_ascii=False))
                    print(f"{ziel.name}: {time.time() - t:.0f} s", flush=True)


# ------------------------------------------------------------------ Ausschneiden

def buehne(bild: Image.Image) -> np.ndarray:
    """Gleiche Transformation wie bilder_aufbereiten.hintergrund(): auf Höhe 900 skalieren, mittig zuschneiden."""
    f = max(BUEHNE[0] / bild.width, BUEHNE[1] / bild.height)
    bild = bild.convert("RGB").resize((round(bild.width * f), round(bild.height * f)), Image.LANCZOS)
    x0, y0 = (bild.width - BUEHNE[0]) // 2, (bild.height - BUEHNE[1]) // 2
    return np.asarray(bild.crop((x0, y0, x0 + BUEHNE[0], y0 + BUEHNE[1])), dtype=np.float32)


def registrieren(o: np.ndarray, e: np.ndarray, rechteck: tuple[int, int, int, int]) -> tuple[np.ndarray, dict]:
    """Bearbeitung auf das Original ausrichten: Das Modell verschiebt und skaliert das Bild bei Bearbeitungen
    manchmal leicht. Gesucht werden Maßstab (0,95–1,05) und Verschiebung (Phasenkorrelation auf halber Auflösung);
    bewertet wird die Übereinstimmung außerhalb des Rechtecks um den Anker."""
    h, w = o.shape[:2]
    klein = lambda a: np.asarray(Image.fromarray(a.mean(axis=2).astype(np.uint8)).resize((w // 2, h // 2)), np.float32)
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


def ausschneiden_eins(o: np.ndarray, e: np.ndarray, anker: tuple[int, int], rel: tuple[int, int, int, int]) -> dict:
    ax, ay = anker
    x0, y0 = max(0, ax + rel[0]), max(0, ay + rel[1])
    x1, y1 = min(BUEHNE[0], ax + rel[2]), min(BUEHNE[1], ay + rel[3])
    e, registrierung = registrieren(o, e, (x0, y0, x1, y1))
    # Farbdrift: lineare Anpassung je Kanal im Ring um das Rechteck (Gerät liegt dort nicht)
    rx0, ry0, rx1, ry1 = max(0, x0 - 70), max(0, y0 - 70), min(BUEHNE[0], x1 + 70), min(BUEHNE[1], y1 + 70)
    ring = np.zeros(o.shape[:2], bool)
    ring[ry0:ry1, rx0:rx1] = True
    ring[y0:y1, x0:x1] = False
    e2 = e.copy()
    for k in range(3):
        a, b = np.polyfit(e[..., k][ring], o[..., k][ring], 1)
        e2[..., k] = e[..., k] * a + b
    # Differenz auf grober Skala: beide Bilder weichzeichnen, damit neu gemalte Maserung (Holz, Putz) nicht zählt
    weich = lambda bild: np.stack([ndimage.gaussian_filter(bild[..., k], 3.0) for k in range(3)], axis=2)
    d_voll = np.abs(weich(e2) - weich(o)).max(axis=2)
    drift_ring = float(d_voll[ring].mean())
    drift_global = float(np.abs(e - o).mean())
    d = d_voll[y0:y1, x0:x1]
    # Gerät: hohe Schwelle, Öffnen gegen dünne Linien (verschobene Kanten), größte Komponenten behalten
    hoch = ndimage.binary_opening(d > 30, scheibe(4))
    lab, n = ndimage.label(hoch)
    if n == 0:
        return {"ok": False, "grund": "keine Änderung im Rechteck", "drift_ring": drift_ring, "drift_global": drift_global}
    flaechen = ndimage.sum(hoch, lab, range(1, n + 1))
    # alle ausreichend großen Komponenten (Teile eines Geräts hängen nicht immer zusammen, z. B. Zifferblatt und Sockel)
    kern = np.isin(lab, [i + 1 for i, f in enumerate(flaechen) if f >= max(500, 0.04 * flaechen.max())])
    if not kern.any():
        return {"ok": False, "grund": "nur kleine Änderungen im Rechteck", "drift_ring": drift_ring, "drift_global": drift_global}
    kern = ndimage.binary_fill_holes(ndimage.binary_closing(kern, scheibe(3)))
    # Schatten und weiche Übergänge: niedrige Schwelle, nur was am Gerät hängt
    # (nur innerhalb von 60 px um das Gerät, damit großflächige Drift nicht als „Schatten“ mitkommt)
    niedrig = (d > 12) & ndimage.binary_dilation(kern, scheibe(60))
    lab2, _ = ndimage.label(niedrig)
    behalten = np.unique(lab2[kern & niedrig])
    schatten = np.isin(lab2, behalten[behalten > 0]) | kern
    schatten = ndimage.binary_opening(schatten, scheibe(3)) | kern
    # Schließen und Löcher füllen statt konvexer Hülle: schließt Stellen, die zufällig dem Hintergrund ähneln, ohne
    # viel Hintergrund mitzunehmen (der würde benachbarte Geräte mit leerem Tisch verdecken)
    maske = ndimage.binary_fill_holes(ndimage.binary_closing(ndimage.binary_dilation(schatten, scheibe(4)), scheibe(10)))
    alpha = np.clip(ndimage.gaussian_filter(maske.astype(np.float32), 3.0) * 1.15, 0, 1)
    # Kennzahlen für den Nieten-Filter
    ys, xs = np.where(kern)
    # Randberührung nur an Kanten, die nicht zugleich Bühnenrand sind (dort endet das Bild, nicht das Gerät)
    kanten = [k for k, frei in ((maske[0], y0 > 0), (maske[-1], y1 < BUEHNE[1]), (maske[:, 0], x0 > 0),
                                (maske[:, -1], x1 < BUEHNE[0])) if frei]
    # je Kante einzeln: schon ein abgeschnittener Kopf an der Oberkante ist eine Niete
    rand = max((float(k.mean()) for k in kanten), default=0.0)
    info = {
        "rechteck": [x0, y0, x1, y1], "drift_ring": round(drift_ring, 2), "drift_global": round(drift_global, 2),
        "registrierung": registrierung,
        "flaeche_geraet": int(kern.sum()), "flaeche_maske": int(maske.sum()),
        "anteil_schatten": round(float((maske & ~ndimage.binary_dilation(kern, scheibe(4))).sum()) / max(1, maske.sum()), 3),
        "randberuehrung": round(float(rand), 3),
        "unten": int(y0 + ys.max()), "mitte_x": int(x0 + xs.mean()), "hoehe": int(ys.max() - ys.min()),
        "breite": int(xs.max() - xs.min()),
    }
    info["fuss_abstand"] = info["unten"] - ay
    info["mitte_abstand"] = info["mitte_x"] - ax
    # Ausschnitt (RGBA) und Umriss
    rgb = e2[y0:y1, x0:x1].clip(0, 255).astype(np.uint8)
    rgba = np.dstack([rgb, (alpha * 255).astype(np.uint8)])
    umriss = ndimage.gaussian_filter(kern.astype(np.float32), 1.0)
    # Glanzring für die Hervorhebung: weicher Saum außerhalb der Gerätesilhouette (der Ausschnitt selbst enthält
    # mitgenommenen Hintergrund, ein CSS-Umriss am Alphakanal säße deshalb an der falschen Stelle)
    aussen = ndimage.gaussian_filter(ndimage.binary_dilation(kern, scheibe(5)).astype(np.float32), 2.0)
    ring = np.clip(aussen - ndimage.gaussian_filter(kern.astype(np.float32), 0.8) * 0.85, 0, 1)
    bb = Image.fromarray((alpha > 0.02).astype(np.uint8) * 255).getbbox()
    info.update(ok=True, bbox=[x0 + bb[0], y0 + bb[1], x0 + bb[2], y0 + bb[3]])
    info["_rgba"] = Image.fromarray(rgba).crop(bb)
    info["_umriss"] = Image.fromarray((np.clip(umriss, 0, 1) * 255).astype(np.uint8)).crop(bb)
    info["_ring"] = Image.fromarray((ring * 255).astype(np.uint8)).crop(bb)
    info["_kern"], info["_maske"], info["_d"] = kern, maske, d
    return info


def bewerten(info: dict, slot: dict, stufe: int) -> tuple[bool, str]:
    """Nieten-Filter: Gerät da, am richtigen Ort, keine starke Drift, Maske nicht am Rand abgeschnitten."""
    if not info.get("ok"):
        return False, info.get("grund", "")
    if info["flaeche_geraet"] < 2500:
        return False, f"zu wenig Änderung ({info['flaeche_geraet']} px)"
    if info["randberuehrung"] > 0.06:
        return False, f"Maske stößt an den Rand ({info['randberuehrung']:.0%})"
    if abs(info["fuss_abstand"]) > (60 if slot["anker"][stufe][1] < 600 else 150):
        return False, f"Fußpunkt {info['fuss_abstand']:+d} px neben dem Anker"
    if abs(info["mitte_abstand"]) > 110:
        return False, f"Mitte {info['mitte_abstand']:+d} px neben dem Anker"
    # Maßstab: Höhe von der Oberkante bis zum Anker im Verhältnis zur Sollhöhe des Stellplatzes (MARKE)
    verhaeltnis = (slot["anker"][stufe][1] - (info["unten"] - info["hoehe"])) / MARKE_GROESSE(slot)[1]
    info["massstab"] = round(verhaeltnis, 2)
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
    """Streifen: Original | Bearbeitung | Maske (Gerät rot, Schatten gelb) | Ergebnis (Ausschnitt auf Original)."""
    x0, y0, x1, y1 = info["rechteck"] if info.get("ok") else (0, 0, 1, 1)
    oz = Image.fromarray(o[y0:y1, x0:x1].astype(np.uint8))
    ez = Image.fromarray(e[y0:y1, x0:x1].clip(0, 255).astype(np.uint8))
    teile = [oz, ez]
    if info.get("ok"):
        m = np.asarray(oz).astype(np.float32) * 0.5
        m[info["_maske"]] = m[info["_maske"]] * 0.4 + np.array([230, 200, 40]) * 0.6
        m[info["_kern"]] = m[info["_kern"]] * 0.4 + np.array([220, 40, 30]) * 0.6
        teile.append(Image.fromarray(m.astype(np.uint8)))
        erg = oz.convert("RGBA")
        bx0, by0 = info["bbox"][0] - x0, info["bbox"][1] - y0
        erg.alpha_composite(info["_rgba"], (bx0, by0))
        teile.append(erg.convert("RGB"))
    h = 260
    teile = [t.resize((round(t.width * h / t.height), h)) for t in teile]
    blatt = Image.new("RGB", (sum(t.width for t in teile) + 8 * len(teile) + 8, h + 46), (250, 248, 244))
    x = 8
    for t in teile:
        blatt.paste(t, (x, 38))
        x += t.width + 8
    z = ImageDraw.Draw(blatt)
    farbe = (40, 110, 40) if urteil == "ok" else (170, 30, 20)
    kurz = "" if not info.get("ok") else (f"  Gerät {info['flaeche_geraet']} px · Schatten {info['anteil_schatten']:.0%} · "
                                          f"Fuß {info['fuss_abstand']:+d} · Drift {info['drift_ring']:.1f}")
    z.text((8, 8), f"{titel}: {urteil}{kurz}", fill=farbe, font=schrift(16))
    return blatt


# Auswahl von Hand nach Sichtung der Diagnosebilder (None = bester automatisch)
WAHL: dict[str, str | None] = {}


def ausschneiden() -> None:
    ZIEL.mkdir(parents=True, exist_ok=True)
    original: dict[str, np.ndarray] = {}
    ergebnisse: dict[str, dict] = {}
    statistik: dict[str, dict] = {}
    streifen: dict[int | str, list[Image.Image]] = {}
    for pfad in sorted(INSITU.glob("*.png")):
        stufe_s, gid, variante, seed = pfad.stem.split("-", 3)
        stufe, slot = int(stufe_s), SLOTS[gid]
        hg = slot.get("hintergrund", HINTERGRUND)[stufe]
        if hg not in original:
            original[hg] = buehne(Image.open(rohpfad(hg)))
        e = buehne(Image.open(pfad))
        info = ausschneiden_eins(original[hg], e, slot["anker"][stufe], slot["rechteck"])
        ok, urteil = bewerten(info, slot, stufe)
        streifen.setdefault("stall" if "hintergrund" in slot else stufe, []).append(diagnose(original[hg], e, info, pfad.stem, urteil))
        st = statistik.setdefault(f"{gid}/{variante}", {"versuche": 0, "treffer": 0})
        st["versuche"] += 1
        st["treffer"] += ok
        kennung = f"{stufe}-{gid}"
        oeffentlich = {k: v for k, v in info.items() if not k.startswith("_")}
        (INSITU / f"{pfad.stem}.maske.json").write_text(json.dumps({**oeffentlich, "urteil": urteil}, indent=2))
        if not ok:
            continue
        gewaehlt = WAHL.get(kennung)
        # ohne Handauswahl: kleinste Drift unter den Treffern; Sprite-Referenz bevorzugt (gleiches Aussehen)
        guete = info["drift_ring"] + (0 if variante.endswith("ref") else 1.5)
        if gewaehlt and gewaehlt != pfad.stem:
            continue
        if kennung in ergebnisse and not gewaehlt and ergebnisse[kennung]["guete"] <= guete:
            continue
        ergebnisse[kennung] = {"guete": guete, "quelle": pfad.stem, "info": info}
    manifest = {}
    for kennung, r in sorted(ergebnisse.items()):
        info = r["info"]
        datei, umriss = f"{kennung}.webp", f"{kennung}-umriss.webp"
        info["_rgba"].save(ZIEL / datei, quality=88, alpha_quality=95, method=6)
        weiss = Image.new("L", info["_umriss"].size, 255)
        Image.merge("RGBA", (weiss, weiss, weiss, info["_umriss"])).save(ZIEL / umriss, quality=80, alpha_quality=90, method=6)
        gold = [Image.new("L", info["_ring"].size, c) for c in (255, 214, 90)]
        Image.merge("RGBA", (*gold, info["_ring"])).save(ZIEL / f"{kennung}-glanz.webp", quality=80, alpha_quality=90, method=6)
        bx0, by0, bx1, by1 = info["bbox"]
        manifest[kennung] = {"datei": f"assets/labor/insitu/{datei}", "umriss": f"assets/labor/insitu/{umriss}",
                             "glanz": f"assets/labor/insitu/{kennung}-glanz.webp",
                             "x": bx0, "y": by0, "breite": bx1 - bx0, "hoehe": by1 - by0, "fuss_y": info["unten"],
                             "quelle": r["quelle"]}
        print(f"{kennung}: {r['quelle']}  ({bx1 - bx0} × {by1 - by0} bei {bx0},{by0})")
    (HIER / "assets" / "labor" / "insitu.js").write_text(
        "// Erzeugt von insitu.py – nicht von Hand bearbeiten.\n"
        "// Je Ausbaustufe und Stellplatz ein Ausschnitt (Gerät samt Schatten) mit Lage auf der Bühne.\n"
        f"export const INSITU = {json.dumps(manifest, indent=2, ensure_ascii=False)};\n")
    for stufe, liste in streifen.items():
        if not liste:
            continue
        breite = max(s.width for s in liste)
        blatt = Image.new("RGB", (breite, sum(s.height for s in liste)), (250, 248, 244))
        y = 0
        for s in liste:
            blatt.paste(s, (0, y))
            y += s.height
        name = f"stufe{stufe}" if isinstance(stufe, int) else stufe
        blatt.save(INSITU / f"diagnose-{name}.jpg", quality=72)
    print(json.dumps(statistik, indent=1, ensure_ascii=False))


# Typische Fälle für bilder/insitu-beispiele.jpg (Treffer und die häufigsten Fehlerarten)
BEISPIELE = [
    ("1-pigmentprisma-ref-s1", "Treffer: Gerät auf dem Tisch, Licht und Schatten vom Modell"),
    ("1-tieraerztin-marke_ref-s1", "Treffer mit rotem Zielrahmen: Ort und Maßstab stimmen"),
    ("1-kartentisch-marke_ref-s1", "Treffer mit Zielrahmen: Bodenobjekt mit Kontakt"),
    ("2-musterlinse-ref-s4", "Treffer nach Registrierung (Bild um 2 px verschoben)"),
    ("1-tieraerztin-text-s3", "Niete ohne Rahmen: Figur lebensgroß, sprengt den Stellplatz"),
    ("1-trog-text-s1", "Niete ohne Rahmen: Trog am falschen Ort"),
    ("1-schierlampe-ref-s2", "Niete: ganzes Bild neu gemalt (Drift)"),
    ("2-abakus-ref-s3", "Niete: Gerät neben dem Stellplatz"),
]


def beispiele() -> None:
    original: dict[str, np.ndarray] = {}
    streifen = []
    for stem, text in BEISPIELE:
        stufe_s, gid, _, _ = stem.split("-", 3)
        stufe, slot = int(stufe_s), SLOTS[gid]
        hg = slot.get("hintergrund", HINTERGRUND)[stufe]
        original.setdefault(hg, buehne(Image.open(rohpfad(hg))))
        e = buehne(Image.open(INSITU / f"{stem}.png"))
        info = ausschneiden_eins(original[hg], e, slot["anker"][stufe], slot["rechteck"])
        ok, urteil = bewerten(info, slot, stufe)
        b = diagnose(original[hg], e, info, f"{text} [{stem}]", urteil)
        streifen.append(b.resize((round(b.width * 0.62), round(b.height * 0.62))))
    breite = max(s.width for s in streifen)
    blatt = Image.new("RGB", (breite, sum(s.height for s in streifen)), (250, 248, 244))
    y = 0
    for s in streifen:
        blatt.paste(s, (0, y))
        y += s.height
    blatt.save(HIER / "bilder" / "insitu-beispiele.jpg", quality=78)
    print(blatt.size)


if __name__ == "__main__":
    {"erzeugen": erzeugen, "ausschneiden": ausschneiden, "beispiele": beispiele}[sys.argv[1]]()
