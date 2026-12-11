"""Teilebibliothek (Qwen-Image 2.1) für die Darstellung aufbereiten.

Liest werkzeuge/teile/auswahl.json und schreibt je Rolle
    packages/darstellung/assets/teile-gemalt/<rolle>.png      (Graustufe + Alpha)
sowie alle Maße und Metadaten nach
    packages/darstellung/src/teile/daten.generiert.ts

Schritte je Teil: Graustufe, Säume/Ränder beschneiden, auf den Inhalt zuschneiden, Helligkeit normieren
(Perzentile der deckenden Pixel → 10 … 245), Texturen waagrecht nahtlos machen, Farbe unter transparente
Pixel „ausbluten“ (keine dunklen Säume beim Mipmapping), auf eine sinnvolle Größe skalieren.

Metadaten werden soweit möglich automatisch bestimmt (Halsanker, Halsbreite, Nase, Kehle, Kopfverhältnis,
Ansatzpunkte der Sprites, Bauchgrenze und kachelbare Schuppenscheibe der Körperstreifen). Was sich nicht
zuverlässig messen lässt (Auge, Hornansatz, Kammlinie …), steht in MANUELL und wurde per Kontrollbild mit
Raster festgelegt (normierte Koordinaten im fertigen Bild, v nach unten).

Aufruf (aus dem Projektwurzelverzeichnis):
    python3 -I werkzeuge/teile/teile_aufbereiten.py [--kontrolle [ordner]]
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

HIER = Path(__file__).resolve().parent
WURZEL = HIER.parent.parent
ROH = HIER / "roh"
# Die gemalten Teile sind seit dem Papiertheater (ADR 0015) nur noch Vorlage für teile_umzeichnen.py; assets/teile/
# trägt den Papiersatz und darf von hier nie überschrieben werden.
ZIEL = WURZEL / "packages" / "darstellung" / "assets" / "teile-gemalt"
PAPIERSATZ = WURZEL / "packages" / "darstellung" / "assets" / "teile"
TS_ZIEL = WURZEL / "packages" / "darstellung" / "src" / "teile" / "daten.generiert.ts"

KOEPFE = ["kopf-kraeftig", "kopf-schlank", "kopf-funke", "kopf-wurm", "kopf-himmel"]
STREIFEN = ["koerper", "koerper-gepanzert", "glied"]
# Spitzen, deren Schwanzstück am linken Bildrand abgeschnitten ist
SPITZEN = ["spaten", "giftstachel", "keule", "quaste"]

# Höchstgröße (Breite, Höhe) nach dem Skalieren
GROESSE = {
    "koerper": (1536, 640), "koerper-gepanzert": (1536, 640), "glied": (1024, 512), "membran": (1024, 1024),
    "horn": (1024, 256), "ei": (512, 640),
}
STANDARD_GROESSE = (900, 900)

# Per Kontrollbild festgelegt (Koordinaten im fertigen Bild). Köpfe: siehe KopfMeta in manifest.ts.
# `auge` am 2026-11-13 nachgemessen (Arbeitspaket 3): Ellipse um das ganze gemalte Auge samt Umriss, damit das
# geschlossene Lid und die Irisfarbe genau darauf sitzen.
# `verhaeltnis` ist kein Messwert, sondern das Kopfhöhe/Kopflänge-Verhältnis der Referenzart, für die der Kopf
# gemalt wurde: bei genau diesem Gen-Verhältnis wird das Bild unverzerrt gezeigt.
MANUELL: dict[str, dict] = {
    "kopf-kraeftig": {
        "verhaeltnis": 37 / 72, "schnauzeAb": 0.66,
        "auge": {"mitte": [0.605, 0.277], "radius": [0.045, 0.04]},
        "hornBasis": {"nah": [0.42, 0.15], "fern": [0.5, 0.14]}, "kamm": [[0.3, 0.08], [0.08, 0.36]],
        "wange": [0.34, 0.62], "maul": [0.95, 0.55], "zaehne": [0.55, 0.44, 0.8, 0.56],
        # gemalt: Wangenstacheln am Kiefergelenk → keine prozeduralen Wangenstacheln (standen als Horn zum Hals ab)
        "wangenStachelnGemalt": True,
    },
    "kopf-schlank": {
        "verhaeltnis": 24 / 56, "schnauzeAb": 0.62,
        "auge": {"mitte": [0.552, 0.4], "radius": [0.049, 0.05]},
        "hornBasis": {"nah": [0.38, 0.17], "fern": [0.45, 0.2]}, "kamm": [[0.3, 0.12], [0.06, 0.42]],
        "wange": [0.3, 0.58], "maul": [0.95, 0.74],
    },
    "kopf-funke": {
        "verhaeltnis": 26 / 50, "schnauzeAb": 0.72,
        "auge": {"mitte": [0.642, 0.41], "radius": [0.09, 0.075]},
        "hornBasis": {"nah": [0.47, 0.17], "fern": [0.55, 0.165]}, "kamm": [[0.42, 0.08], [0.18, 0.32]],
        "wange": [0.42, 0.6], "maul": [0.95, 0.6],
    },
    "kopf-wurm": {
        "verhaeltnis": 40 / 66, "schnauzeAb": 0.72,
        "auge": {"mitte": [0.66, 0.24], "radius": [0.023, 0.04]},
        "hornBasis": {"nah": [0.45, 0.08], "fern": [0.53, 0.06]},
        # Kammlinie auf dem behaltenen Schädel rechts der Schnittlinie (kopf-schnitt.ts, u ≈ 0,33–0,39): Weiter links
        # läge sie im weggeschnittenen Halsstumpf, und die Stacheln schwebten über dem Hals.
        "kamm": [[0.44, 0.03], [0.375, 0.2]],
        "wange": [0.42, 0.55], "maul": [0.97, 0.5],
    },
    "kopf-himmel": {
        "verhaeltnis": 30 / 66, "schnauzeAb": 0.68,
        "auge": {"mitte": [0.655, 0.348], "radius": [0.03, 0.022]},
        "hornBasis": {"nah": [0.42, 0.15], "fern": [0.48, 0.15]}, "kamm": [[0.3, 0.1], [0.05, 0.3]],
        "wange": [0.38, 0.48], "maul": [0.96, 0.45],
        # gemalt: Barthaare an der Schnauze und Mähne am Hinterkopf → keine prozeduralen Barthaare
        "barthaareGemalt": True,
    },
    # Membran: Aderknoten und Sektoren zwischen den dicken Adern [Winkel von, bis (Grad, v nach unten), Radius]
    # Fingerfelder nacheinander (benachbarte Felder teilen sich die Ader unter dem Finger), Innenfeld eigener Sektor
    "membran": {"knoten": [0.46, 0.3], "radiusInnen": 0.03,
                "sektoren": [[50, 88, 0.66], [88, 118, 0.66], [118, 148, 0.55]], "innen": [-30, 50, 0.52]},
    # Mähnenlocke: Wurzel (gebundenes Ende) und Spitze der Strähne
    "maehne": {"wurzel": [0.3, 0.05], "ende": [0.78, 0.97]},
    # Kralle: Mitte des Ansatzes und Spitze
    "kralle": {"basis": [0.12, 0.45], "spitze": [0.95, 0.97]},
    # Spitzen: ab hier (u) beginnt die eigentliche Spitze, links davon liegt Schwanz
    "spaten": {"spitzeAb": 0.48},
    # Giftstachel: ebenso; das gemalte Schwanzstück fällt nach rechts ab, die Schaftmitte vor der Manschette liegt bei
    # v ≈ 0,57 (am linken Rand 0,44). Mit dem Randwert saß der Stachel unter dem Schwanzende (Prüfung 2026-12-11).
    "giftstachel": {"spitzeAb": 0.42, "ankerV": 0.57},
    "keule": {"spitzeAb": 0.43},
    # Quaste: Höhe der Schwanzmitte am Übergang zur Quaste (gemessen bei spitzeAb). Am linken Bildrand (Messung in
    # spitze_meta) liegt sie höher, weil das gemalte Schwanzstück nach rechts abfällt; dort gemessen saß die Quaste
    # neben dem Schwanzende statt daran (Auftraggeber 2026-12-10).
    "quaste": {"spitzeAb": 0.45, "ankerV": 0.44},
}


# ------------------------------------------------------------------ Bildoperationen

def laden(datei: str) -> np.ndarray:
    """RGBA → float-Array (Graustufe in RGB, Alpha 0–255)."""
    a = np.asarray(Image.open(ROH / datei).convert("RGBA")).astype(np.float32)
    grau = a[..., :3].mean(axis=2)
    return np.dstack([grau, grau, grau, a[..., 3]])


def saeume_beschneiden(rgba: np.ndarray, max_anteil: float = 0.08, zeilen_auch: bool = True) -> np.ndarray:
    """Deckende Texturen: helle/dunkle Randstreifen links, rechts (und oben, unten) abschneiden."""
    def rand(profil: np.ndarray) -> int:
        grenze = int(len(profil) * max_anteil)
        innen = np.median(profil[grenze: len(profil) - grenze])
        streuung = np.std(profil[grenze: len(profil) - grenze]) + 4.0
        i = 0
        while i < grenze and abs(profil[i] - np.median(profil[i + 2: i + 14])) > max(10.0, 0.6 * streuung):
            i += 1
        # helle Säume auslaufen lassen
        while i < grenze and profil[i] > innen + 2.2 * streuung:
            i += 1
        return i + 2

    g = rgba[..., 0]
    zeilen, spalten = g.mean(axis=1), g.mean(axis=0)
    oben, unten = (rand(zeilen), rand(zeilen[::-1])) if zeilen_auch else (0, 0)
    links, rechts = rand(spalten), rand(spalten[::-1])
    return rgba[oben: rgba.shape[0] - unten, links: rgba.shape[1] - rechts]


def rand_freistellen(rgba: np.ndarray, band: float = 0.1) -> np.ndarray:
    """Streifen: heller Hintergrund (≈ 250) zwischen den Schuppen am oberen/unteren Rand → transparent.
    Das Innere der Malerei ist nie so hell (99,5-%-Perzentil ≈ 185), daher genügt ein Helligkeitsschlüssel."""
    aus = rgba.copy()
    h = rgba.shape[0]
    b = int(h * band)
    for zeilen in (slice(0, b), slice(h - b, h)):
        g = rgba[zeilen, :, 0]
        aus[zeilen, :, 3] = np.minimum(aus[zeilen, :, 3], 255 * (1 - np.clip((g - 212) / 26, 0, 1)))
    return aus


def zuschneiden(rgba: np.ndarray, rand: int = 4, schwelle: float = 20) -> np.ndarray:
    ys, xs = np.where(rgba[..., 3] > schwelle)
    y0, y1 = max(0, ys.min() - rand), min(rgba.shape[0], ys.max() + rand + 1)
    x0, x1 = max(0, xs.min() - rand), min(rgba.shape[1], xs.max() + rand + 1)
    return rgba[y0:y1, x0:x1]


def normieren(rgba: np.ndarray, lo: float = 16, hi: float = 240) -> np.ndarray:
    maske = rgba[..., 3] > 128
    werte = rgba[..., 0][maske] if maske.any() else rgba[..., 0].ravel()
    p0, p1 = np.percentile(werte, 0.5), np.percentile(werte, 99.5)
    grau = np.clip((rgba[..., 0] - p0) / max(1.0, p1 - p0), 0, 1) * (hi - lo) + lo
    aus = rgba.copy()
    aus[..., 0] = aus[..., 1] = aus[..., 2] = grau
    return aus


def nahtlos_x(rgba: np.ndarray, anteil: float = 0.15) -> np.ndarray:
    """Waagrecht kachelbar: das rechte Ende wird über das linke geblendet (Breite schrumpft um `anteil`)."""
    w = rgba.shape[1]
    o = int(w * anteil)
    rampe = (0.5 - 0.5 * np.cos(np.linspace(0, np.pi, o)))[None, :, None]
    kern = rgba[:, : w - o].copy()
    kern[:, :o] = rgba[:, w - o:] * (1 - rampe) + rgba[:, :o] * rampe
    return kern


def weich(arr: np.ndarray, radius: int) -> np.ndarray:
    """Näherung einer Gaußunschärfe: dreimal Kastenfilter (über kumulierte Summen), Ränder fortgesetzt."""
    aus = arr.astype(np.float64)
    for achse in (0, 1):
        for _ in range(3):
            pad = [(0, 0), (0, 0)]
            pad[achse] = (radius + 1, radius)
            p = np.pad(aus, pad, mode="edge")
            c = np.cumsum(p, axis=achse)
            if achse == 0:
                aus = (c[2 * radius + 1:] - c[: -2 * radius - 1]) / (2 * radius + 1)
            else:
                aus = (c[:, 2 * radius + 1:] - c[:, : -2 * radius - 1]) / (2 * radius + 1)
    return aus


def ausbluten(rgba: np.ndarray) -> np.ndarray:
    """Graustufe unter (halb)transparente Pixel aus der Nachbarschaft füllen – verhindert dunkle Säume."""
    a = rgba[..., 3] / 255.0
    if a.min() > 0.99:
        return rgba
    g = rgba[..., 0]
    gefuellt = g.copy()
    rest = a < 0.5
    for radius in (2, 6, 18, 54):
        v, w = weich(g * a, radius), weich(a, radius)
        ok = rest & (w > 1e-3)
        gefuellt[ok] = v[ok] / w[ok]
        rest = rest & ~ok
    gefuellt[rest] = g[a > 0.5].mean() if (a > 0.5).any() else 128
    mischung = np.clip(a * 2, 0, 1)
    neu = g * mischung + gefuellt * (1 - mischung)
    aus = rgba.copy()
    aus[..., 0] = aus[..., 1] = aus[..., 2] = neu
    return aus


def skalieren(rgba: np.ndarray, grenze: tuple[int, int]) -> np.ndarray:
    bild = Image.fromarray(np.clip(rgba, 0, 255).astype(np.uint8), "RGBA")
    bild.thumbnail(grenze, Image.LANCZOS)
    return np.asarray(bild).astype(np.float32)


# ------------------------------------------------------------------ Metadaten (automatisch)

def kopf_meta(rgba: np.ndarray) -> dict:
    """Halsanker, Halsbreite, Nase, Kehle, Beginn des Halsstumpfs und Mittellinie des gemalten Halses."""
    h, w = rgba.shape[:2]
    deckend = rgba[..., 3] > 128
    xs = np.where(deckend[-3])[0]
    hals_u = float(xs.mean()) / w
    hals_breite = float(xs.max() - xs.min()) / w
    nase = float(np.where(deckend.any(axis=0))[0].max()) / w
    # Dünne Strukturen (Barthaare, Haarsträhnen) zählen nicht: senkrecht erodieren
    r = max(3, h // 80)
    dick = deckend.copy()
    for d in range(1, r + 1):
        dick[d:] &= deckend[:-d]
        dick[:-d] &= deckend[d:]
    rechts = np.array([np.where(z)[0].max() if z.any() else -1 for z in dick])
    stumpf_rechts = float(np.median(rechts[int(h * 0.94):]))
    kiefer = h - 1
    for y in range(h - 1, int(h * 0.3), -1):
        if rechts[y] > stumpf_rechts + 0.06 * w:
            kiefer = y
            break
    kehle_v = kiefer / h
    hals_anfang = max(0.3, kehle_v - 0.04)
    # Mittellinie des gemalten Halses (nur Pixel links der Kehle), von halsAnfang bis zur Schnittkante
    mitte = []
    for v in np.linspace(hals_anfang, 0.995, 8):
        y = min(h - 1, int(v * h))
        zx = np.where(dick[y, : int(stumpf_rechts) + 2])[0]
        if len(zx) == 0:
            continue
        mitte.append([round(float(v), 4), round(float(zx.mean()) / w, 4), round(float(zx.max() - zx.min()) / w, 4)])
    return {
        "hals": [round(hals_u, 4), 1.0],
        "halsBreite": round(hals_breite, 4),
        "nase": round(nase, 4),
        "kehle": [round(stumpf_rechts / w, 4), round(kehle_v, 4)],
        "halsAnfang": round(hals_anfang, 4),
        "halsMitte": mitte,
    }


def kontur(rgba: np.ndarray, punkte: int = 40) -> list[list[float]]:
    """Konvexe Hülle der deckenden Pixel (normiert, v nach unten), auf höchstens `punkte` Ecken ausgedünnt."""
    h, w = rgba.shape[:2]
    ys, xs = np.where(rgba[..., 3] > 128)
    if len(xs) == 0:
        return []
    # je Zeile nur die äußersten Pixel – genügt für die Hülle
    pts = set()
    for y in np.unique(ys):
        zx = xs[ys == y]
        pts.add((int(zx.min()), int(y)))
        pts.add((int(zx.max()) + 1, int(y)))
    pts = sorted(pts)

    def kreuz(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

    unten, oben = [], []
    for q in pts:
        while len(unten) >= 2 and kreuz(unten[-2], unten[-1], q) <= 0:
            unten.pop()
        unten.append(q)
    for q in reversed(pts):
        while len(oben) >= 2 and kreuz(oben[-2], oben[-1], q) <= 0:
            oben.pop()
        oben.append(q)
    huelle = unten[:-1] + oben[:-1]
    # ausdünnen: Ecken mit dem kleinsten Flächenbeitrag entfernen
    while len(huelle) > punkte:
        beitrag = [abs(kreuz(huelle[i - 1], huelle[i], huelle[(i + 1) % len(huelle)])) for i in range(len(huelle))]
        huelle.pop(int(np.argmin(beitrag)))
    return [[round(x / w, 4), round(y / h, 4)] for x, y in huelle]


def ei_meta(rgba: np.ndarray) -> dict:
    """Ei: deckender Bereich, Seitenverhältnis und Höhe der breitesten Stelle."""
    h, w = rgba.shape[:2]
    deckend = rgba[..., 3] > 128
    ys, xs = np.where(deckend)
    breiten = deckend.sum(axis=1)
    return {
        "inhalt": [round(float(xs.min()) / w, 4), round(float(ys.min()) / h, 4), round(float(xs.max() + 1) / w, 4),
                   round(float(ys.max() + 1) / h, 4)],
        "form": round(float(xs.max() + 1 - xs.min()) / float(ys.max() + 1 - ys.min()), 4),
        "breitesteStelle": round(float(np.argmax(breiten) - ys.min()) / float(ys.max() + 1 - ys.min()), 4),
    }


def sprite_basis_unten(rgba: np.ndarray) -> list[float]:
    """Ansatzpunkt an der Unterkante (Mitte der untersten deckenden Zeilen)."""
    h, w = rgba.shape[:2]
    deckend = rgba[..., 3] > 128
    ys = np.where(deckend.any(axis=1))[0]
    y = ys.max() - 2
    xs = np.where(deckend[y])[0]
    return [round(float(xs.mean()) / w, 4), round(float(y) / h, 4)]


def spitze_meta(rgba: np.ndarray) -> dict:
    """Höhe und Dicke der Schwanz-Mittellinie am linken Bildrand."""
    h, w = rgba.shape[:2]
    deckend = rgba[..., 3] > 128
    spalten = np.where(deckend.any(axis=0))[0]
    x = int(spalten.min()) + 3
    ys = np.where(deckend[:, x])[0]
    return {"ankerV": round(float(ys.mean()) / h, 4), "dicke": round(float(ys.max() - ys.min()) / h, 4)}


def streifen_meta(rgba: np.ndarray, mit_bauch: bool) -> dict:
    """Bauchgrenze (dunkle Fuge zwischen Schuppen und Bauchplatten) und kachelbare Schuppenscheibe."""
    g = rgba[..., 0]
    h, w = g.shape
    meta: dict = {}
    if mit_bauch:
        # Unter der dunklen Fuge folgt die hell beleuchtete Oberkante der Bauchplatten: größter Helligkeitssprung
        zeilen = g.mean(axis=1)
        y0, y1 = int(h * 0.45), int(h * 0.8)
        sprung = [zeilen[y + 3: y + 15].mean() - zeilen[y - 15: y - 3].mean() for y in range(y0, y1)]
        fuge = y0 + int(np.argmax(sprung))
        meta["bauchAb"] = round(fuge / h, 4)
        bereich = (int(h * 0.12), int(fuge - h * 0.08))
    else:
        bereich = (int(h * 0.2), int(h * 0.8))

    # Autokorrelation: Zeilenband [y0−b, y0) gegen [y0+P−b, y0+P), um dx verschoben.
    # Grobsuche auf einem auf 1/4 verkleinerten Bild, danach Feinsuche in voller Auflösung.
    def korr(bild: np.ndarray, y0: int, p: int, dx: int, b: int) -> float:
        r1 = bild[y0 - b: y0]
        r2 = np.roll(bild[y0 + p - b: y0 + p], -dx, axis=1)
        r1 = r1 - r1.mean()
        r2 = r2 - r2.mean()
        return float((r1 * r2).sum() / np.sqrt((r1 * r1).sum() * (r2 * r2).sum() + 1e-9))

    f = 4
    klein = np.asarray(Image.fromarray(g.astype(np.float32), "F").resize((w // f, h // f), Image.BILINEAR))
    beste = (-1.0, 0, 0, 0)
    for y0 in range(bereich[0] // f + 4, bereich[1] // f - 4):
        for p in range(max(3, int(h * 0.05) // f), int(h * 0.3) // f):
            if y0 + p > bereich[1] // f:
                break
            for dx in range(-w // (12 * f), w // (12 * f) + 1):
                k = korr(klein, y0, p, dx, 4)
                if k > beste[0]:
                    beste = (k, y0 * f, p * f, dx * f)
    _, gy0, gp, gdx = beste
    beste = (-1.0, gy0, gp, gdx)
    for y0 in range(gy0 - 4, gy0 + 5):
        for p in range(gp - 4, gp + 5):
            for dx in range(gdx - 4, gdx + 5):
                if y0 - 16 < 0 or y0 + p > h:
                    continue
                k = korr(g, y0, p, dx, 16)
                if k > beste[0]:
                    beste = (k, y0, p, dx)
    k, y0, p, dx = beste
    meta["schuppen"] = {"v0": round(y0 / h, 4), "v1": round((y0 + p) / h, 4), "versatz": round(dx / w, 4),
                        "korrelation": round(k, 3)}
    return meta


# ------------------------------------------------------------------ Ablauf

def verarbeiten(rolle: str, datei: str) -> tuple[np.ndarray, dict]:
    rgba = laden(datei)
    meta: dict = {}
    if rolle in ("koerper", "koerper-gepanzert"):
        rgba[..., 3] = 255
        rgba = rand_freistellen(rgba)
        zeilen = np.where((rgba[..., 3] > 20).mean(axis=1) > 0.02)[0]
        rgba = rgba[zeilen.min(): zeilen.max() + 1]
        rgba = saeume_beschneiden(rgba, zeilen_auch=False)
        rgba = normieren(rgba)
        rgba = nahtlos_x(rgba)
    elif rolle in STREIFEN or rolle == "membran":
        rgba = saeume_beschneiden(rgba)
        rgba[..., 3] = 255
        rgba = normieren(rgba)
        if rolle in STREIFEN:
            rgba = nahtlos_x(rgba)
    else:
        rgba = zuschneiden(rgba)
        if rolle in KOEPFE:
            # Halsstumpf: unterste, noch nicht voll deckende Zeilen abschneiden, damit der Schnitt sauber ist
            deckend = (rgba[..., 3] > 200).sum(axis=1)
            unten = int(np.where(deckend > deckend.max() * 0.15)[0].max())
            rgba = rgba[: unten - 1]
        rgba = normieren(rgba)
    rgba = ausbluten(rgba)
    rgba = skalieren(rgba, GROESSE.get(rolle, STANDARD_GROESSE))

    if rolle in KOEPFE:
        meta.update(kopf_meta(rgba))
        meta["kontur"] = kontur(rgba)
    elif rolle == "ei":
        meta.update(ei_meta(rgba))
    elif rolle in ("koerper", "koerper-gepanzert"):
        meta.update(streifen_meta(rgba, True))
    elif rolle == "glied":
        meta.update(streifen_meta(rgba, False))
    elif rolle in SPITZEN:
        meta.update(spitze_meta(rgba))
    elif rolle in ("stachel", "platte", "geweih"):
        meta["basis"] = sprite_basis_unten(rgba)
    meta.update(MANUELL.get(rolle, {}))
    return rgba, meta


def kontrollbild(rolle: str, rgba: np.ndarray, meta: dict, ordner: Path) -> None:
    bild = Image.fromarray(np.clip(rgba, 0, 255).astype(np.uint8), "RGBA")
    hg = Image.new("RGBA", bild.size, (236, 214, 190, 255))
    hg.alpha_composite(bild)
    z = ImageDraw.Draw(hg)
    w, h = hg.size
    for i in range(1, 20):
        farbe = (0, 90, 255, 255) if i % 2 == 0 else (0, 170, 255, 140)
        z.line([(w * i / 20, 0), (w * i / 20, h)], fill=farbe, width=2 if i % 2 == 0 else 1)
        z.line([(0, h * i / 20), (w, h * i / 20)], fill=farbe, width=2 if i % 2 == 0 else 1)
    for i in range(0, 20, 2):
        z.text((w * i / 20 + 2, 2), f"{i / 20:.1f}", fill=(255, 0, 0, 255))
        z.text((2, h * i / 20 + 2), f"{i / 20:.1f}", fill=(255, 0, 0, 255))

    def punkt(uv, farbe=(255, 0, 0, 255), r=7):
        x, y = uv[0] * w, uv[1] * h
        z.ellipse([x - r, y - r, x + r, y + r], outline=farbe, width=3)

    for schluessel in ("hals", "kehle", "maul", "wange", "basis", "wurzel", "ende", "spitze", "knoten"):
        if schluessel in meta:
            punkt(meta[schluessel])
    if "auge" in meta:
        (u, v), (ru, rv) = meta["auge"]["mitte"], meta["auge"]["radius"]
        z.ellipse([(u - ru) * w, (v - rv) * h, (u + ru) * w, (v + rv) * h], outline=(255, 255, 0, 255), width=3)
    if "hornBasis" in meta:
        punkt(meta["hornBasis"]["nah"], (0, 200, 0, 255))
        punkt(meta["hornBasis"]["fern"], (0, 120, 0, 255))
    if "kamm" in meta:
        (a, b) = meta["kamm"]
        z.line([(a[0] * w, a[1] * h), (b[0] * w, b[1] * h)], fill=(255, 0, 255, 255), width=3)
    if "zaehne" in meta:
        u0, v0, u1, v1 = meta["zaehne"]
        z.rectangle([u0 * w, v0 * h, u1 * w, v1 * h], outline=(255, 128, 0, 255), width=3)
    for schluessel in ("nase", "schnauzeAb", "spitzeAb"):
        if schluessel in meta:
            z.line([(meta[schluessel] * w, 0), (meta[schluessel] * w, h)], fill=(255, 0, 0, 255), width=2)
    for schluessel in ("halsAnfang", "bauchAb"):
        if schluessel in meta:
            z.line([(0, meta[schluessel] * h), (w, meta[schluessel] * h)], fill=(255, 0, 0, 255), width=2)
    if "schuppen" in meta:
        for v in (meta["schuppen"]["v0"], meta["schuppen"]["v1"]):
            z.line([(0, v * h), (w, v * h)], fill=(0, 220, 0, 255), width=2)
    if "ankerV" in meta:
        punkt([0.01, meta["ankerV"]])
    hg.convert("RGB").save(ordner / f"kontrolle-{rolle}.png")


def ts_ausgabe(daten: dict) -> str:
    kopf = ("// Erzeugt von werkzeuge/teile/teile_aufbereiten.py – nicht von Hand bearbeiten.\n"
            "// Maße (Pixel) und Metadaten (normierte Bildkoordinaten, v nach unten) je Rolle.\n\n")
    def fmt(x, tiefe: int = 0) -> str:
        einr = "  " * (tiefe + 1)
        if isinstance(x, dict):
            zeilen = [f"{einr}{json.dumps(k)}: {fmt(v, tiefe + 1)}," for k, v in x.items()]
            return "{\n" + "\n".join(zeilen) + "\n" + "  " * tiefe + "}"
        if isinstance(x, list):
            return "[" + ", ".join(fmt(v, tiefe + 1) for v in x) + "]"
        if isinstance(x, float):
            return repr(round(x, 4))
        return json.dumps(x, ensure_ascii=False)

    return kopf + "export const TEIL_DATEN = " + fmt(daten) + " as const;\n"


def main() -> None:
    auswahl = {k: v for k, v in json.loads((HIER / "auswahl.json").read_text()).items() if not k.startswith("_")}
    kontrolle = None
    if "--kontrolle" in sys.argv:
        i = sys.argv.index("--kontrolle")
        kontrolle = Path(sys.argv[i + 1]) if len(sys.argv) > i + 1 else Path("/tmp/teile-kontrolle")
        kontrolle.mkdir(parents=True, exist_ok=True)
    if ZIEL.resolve() == PAPIERSATZ.resolve():
        sys.exit("Abbruch: assets/teile/ ist der Papiersatz und wird von diesem Werkzeug nicht beschrieben.")
    ZIEL.mkdir(parents=True, exist_ok=True)
    # alte Teile (Spike) entfernen, damit die Bibliothek einheitlich bleibt
    for alt in ZIEL.glob("*.png"):
        if alt.stem not in auswahl:
            alt.unlink()
            print(f"entfernt: {alt.name}")
    daten: dict = {}
    for rolle, datei in auswahl.items():
        rgba, meta = verarbeiten(rolle, datei)
        bild = Image.fromarray(np.clip(np.round(rgba), 0, 255).astype(np.uint8), "RGBA")
        bild.save(ZIEL / f"{rolle}.png", optimize=True)
        daten[rolle] = {"quelle": datei, "breite": bild.width, "hoehe": bild.height, "meta": meta}
        if kontrolle:
            kontrollbild(rolle, np.asarray(bild).astype(np.float32), meta, kontrolle)
        print(f"{rolle:18s} {bild.width:5d} x {bild.height:<5d} {json.dumps(meta, ensure_ascii=False)}")
    TS_ZIEL.write_text(ts_ausgabe(daten))
    print(f"→ {TS_ZIEL.relative_to(WURZEL)}")


if __name__ == "__main__":
    main()
