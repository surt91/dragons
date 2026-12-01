#!/usr/bin/env python3
"""Skelett-Teilesatz (Grauschwinge) aus input/ für @drachen/darstellung aufbereiten.

Erzeugt die vier deckungsgleichen Skelett-Texturen unter
    packages/darstellung/assets/teile-skelett/skelett-{kopf,koerper,glied,membran}.{png,webp}
sowie die SHA-256-Prüfliste `webp-quellen.generiert.json` (verlustfreie, bitgleiche WebPs mit
`exact=True`, damit der Grauwert unter durchsichtigen Pixeln erhalten bleibt).

Aufruf (aus dem Projektwurzelverzeichnis):
    python3 -I werkzeuge/teile/skelett_aufbereiten.py [--kontrolle [ordner]]
"""

from __future__ import annotations

import argparse
import hashlib
import io
import json
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image

WURZEL = Path(__file__).resolve().parents[2]
EINGANG = WURZEL / "input"
ZIEL = WURZEL / "packages" / "darstellung" / "assets" / "teile-skelett"
WEBP_OPTIONEN = dict(lossless=True, quality=100, method=6, exact=True)


# ------------------------------------------------------------------ Grundoperationen


def weich(arr: np.ndarray, radius: int) -> np.ndarray:
    """Näherung einer Gaußunschärfe: dreimal Kastenfilter."""
    aus = arr.astype(np.float64)
    for achse in (0, 1):
        for _ in range(3):
            pad = [(0, 0), (0, 0)]
            pad[achse] = (radius + 1, radius)
            p = np.pad(aus, pad, mode="edge")
            c = np.cumsum(p, axis=achse)
            if achse == 0:
                aus = (c[2 * radius + 1 :] - c[: -2 * radius - 1]) / (2 * radius + 1)
            else:
                aus = (c[:, 2 * radius + 1 :] - c[:, : -2 * radius - 1]) / (2 * radius + 1)
    return aus


def ausbluten(rgba: np.ndarray) -> np.ndarray:
    """Graustufe unter transparente Pixel aus der Nachbarschaft füllen – verhindert dunkle Säume beim Mipmapping."""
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
    gefuellt[rest] = g[a > 0.5].mean() if (a > 0.5).any() else 200.0
    mischung = np.clip(a * 2, 0, 1)
    neu = g * mischung + gefuellt * (1 - mischung)
    aus = rgba.copy()
    aus[..., 0] = aus[..., 1] = aus[..., 2] = neu
    return aus


def normieren(rgba: np.ndarray, lo: float = 16.0, hi: float = 240.0) -> np.ndarray:
    """Kontrast der deckenden Pixel an die übrigen Teile angleichen (Perzentile 0,5 % … 99,5 % → 16 … 240)."""
    maske = rgba[..., 3] > 128
    werte = rgba[..., 0][maske] if maske.any() else rgba[..., 0].ravel()
    p0, p1 = np.percentile(werte, 0.5), np.percentile(werte, 99.5)
    grau = np.clip((rgba[..., 0] - p0) / max(1.0, p1 - p0), 0, 1) * (hi - lo) + lo
    aus = rgba.copy()
    aus[..., 0] = aus[..., 1] = aus[..., 2] = grau
    return aus


def flood_weiss(
    grau: np.ndarray,
    startpunkte: list[tuple[int, int]],
    schwelle: float = 232.0,
    y_grenze: tuple[int, int] | None = None,
    wrap_x: bool = False,
) -> np.ndarray:
    """Markiert zusammenhängende weiße Hintergrundflächen ab `startpunkte` (True = Hintergrund)."""
    h, w = grau.shape
    y_min, y_max = y_grenze if y_grenze is not None else (0, h)
    besucht = np.zeros((h, w), dtype=bool)
    q: deque[tuple[int, int]] = deque()
    for y, x in startpunkte:
        if y_min <= y < y_max and 0 <= x < w and not besucht[y, x] and grau[y, x] >= schwelle:
            besucht[y, x] = True
            q.append((y, x))
    while q:
        y, x = q.popleft()
        for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
            if wrap_x:
                nx %= w
            if y_min <= ny < y_max and 0 <= nx < w and not besucht[ny, nx] and grau[ny, nx] >= schwelle:
                besucht[ny, nx] = True
                q.append((ny, nx))
    return besucht


def schliesse_linien(grau: np.ndarray, schwelle: float = 225.0, radius: int = 1) -> np.ndarray:
    """Schließt 1–2 px Lücken in Tusche-Außenkonturen (morphologische Erosion der hellen Fläche für die Sperrmaske)."""
    hell = grau >= schwelle
    h, w = hell.shape
    sperre = ~hell
    dil = sperre.copy()
    for dy in range(-radius, radius + 1):
        for dx in range(-radius, radius + 1):
            if dy == 0 and dx == 0:
                continue
            y0, y1 = max(0, dy), h + min(0, dy)
            x0, x1 = max(0, dx), w + min(0, dx)
            dil[y0:y1, x0:x1] |= sperre[y0 - dy : y1 - dy, x0 - dx : x1 - dx]
    # Ergebnis: grau mit geschlossenen dunklen Linien (0) für den Flood-Fill
    aus = grau.copy()
    aus[dil] = 0.0
    return aus


def erweitere_maske(maske: np.ndarray, radius: int = 1) -> np.ndarray:
    """Dehnt eine Bool-Maske um `radius` Pixel (holt die von `schliesse_linien` versperrte 1-px-Kontur zurück)."""
    h, w = maske.shape
    aus = maske.copy()
    for dy in range(-radius, radius + 1):
        for dx in range(-radius, radius + 1):
            if dy == 0 and dx == 0:
                continue
            y0, y1 = max(0, dy), h + min(0, dy)
            x0, x1 = max(0, dx), w + min(0, dx)
            aus[y0:y1, x0:x1] |= maske[y0 - dy : y1 - dy, x0 - dx : x1 - dx]
    return aus


def sanfte_kante(grau: np.ndarray, hg: np.ndarray) -> np.ndarray:
    """Alpha 0 für Hintergrund, sanfter 1-px-Übergang an hellen Randpixeln (verhindert weiße Stufen)."""
    h, w = grau.shape
    alpha = np.where(hg, 0.0, 255.0).astype(np.float32)
    # Direkte Nachbarn des Hintergrunds: sehr helle Antialiasing-Pixel anteilig transparent machen
    nachbar = np.zeros((h, w), dtype=bool)
    nachbar[1:, :] |= hg[:-1, :]
    nachbar[:-1, :] |= hg[1:, :]
    nachbar[:, 1:] |= hg[:, :-1]
    nachbar[:, :-1] |= hg[:, 1:]
    rand = nachbar & ~hg
    # Bei Helligkeit 190..235 weich auslaufen lassen
    alpha[rand] = np.clip((235.0 - grau[rand]) / 45.0, 0.0, 1.0) * 255.0
    return alpha


def als_rgba(grau: np.ndarray, alpha: np.ndarray) -> np.ndarray:
    return np.dstack([grau, grau, grau, alpha]).astype(np.float32)


def speichern_mit_webp(rgba: np.ndarray, stamm: str) -> str:
    """Schreibt `<stamm>.png` und bitgleiche verlustfreie `<stamm>.webp`, gibt SHA-256 der PNG zurück."""
    png_pfad = ZIEL / f"{stamm}.png"
    webp_pfad = ZIEL / f"{stamm}.webp"
    bild = Image.fromarray(np.clip(np.round(rgba), 0, 255).astype(np.uint8), "RGBA")
    bild.save(png_pfad, optimize=True)

    puffer = io.BytesIO()
    bild.save(puffer, "WEBP", **WEBP_OPTIONEN)
    with Image.open(io.BytesIO(puffer.getvalue())) as probe:
        if probe.convert("RGBA").tobytes() != bild.tobytes():
            raise SystemExit(f"{stamm}: WebP nicht bitgleich – Abbruch")
    webp_pfad.write_bytes(puffer.getvalue())
    return hashlib.sha256(png_pfad.read_bytes()).hexdigest()


# ------------------------------------------------------------------ Einzelteile


def baue_kopf() -> np.ndarray:
    """Drachenschädel (677 × 411) aus input/skelett-kopf.jpg, deckungsgleich zu kopf-schlank.png."""
    im = Image.open(EINGANG / "skelett-kopf.jpg").convert("L")
    arr = np.asarray(im, dtype=np.float32).copy()
    # Winzigen schwarzen Druckartefakt-Streifen ganz am rechten Bildrand entfernen
    arr[:, -20:] = 255.0
    klein = Image.fromarray(arr.astype(np.uint8), "L").resize((677, 411), Image.LANCZOS)
    g = np.asarray(klein, dtype=np.float32)
    h, w = g.shape
    # Umrisslinie um 1 px schließen, damit der Flood-Fill nicht durch hauchfeine Lücken in die Schnauze läuft;
    # die untere Schnittkante im Halsbereich (u = 0.08..0.37) bleibt als Startpunkt ausgenommen.
    sperre = schliesse_linien(g, schwelle=230.0, radius=1)
    raender = (
        [(0, x) for x in range(w)]
        + [(h - 1, x) for x in range(w) if x < int(w * 0.08) or x > int(w * 0.37)]
        + [(y, 0) for y in range(h)]
        + [(y, w - 1) for y in range(h)]
    )
    hg_kern = flood_weiss(sperre, raender, schwelle=230.0)
    # Den 1-px-Saum außerhalb der dunklen Umrisslinie wieder zum Hintergrund schlagen
    hg = erweitere_maske(hg_kern, radius=1) & (g >= 230.0)
    rgba = als_rgba(g, sanfte_kante(g, hg))
    rgba = normieren(rgba)
    return ausbluten(rgba)


def baue_koerper() -> np.ndarray:
    """Wirbelsäule, Rippenkorb & Bauchplatten (1303 × 625) aus der scharfen linken Periode von input/skelett-koerper-2.jpg."""
    im = Image.open(EINGANG / "skelett-koerper-2.jpg").convert("L")
    arr = np.asarray(im, dtype=np.float32)
    # Gestochen scharfe linke Periode (5 Bauchplatten / 7 Wirbel, vor dem rechten Nebelschleier)
    x0, x1 = 38, 1656
    kachel = arr[:, x0:x1].copy()
    ueber = 28
    rampe = (0.5 - 0.5 * np.cos(np.linspace(0, np.pi, ueber)))[None, :]
    kachel[:, :ueber] = arr[:, x1 : x1 + ueber] * (1.0 - rampe) + arr[:, x0 : x0 + ueber] * rampe
    doppelt = np.concatenate([kachel, kachel], axis=1)
    skaliert = Image.fromarray(np.clip(doppelt, 0, 255).astype(np.uint8), "L").resize((1303, 625), Image.LANCZOS)
    g = np.asarray(skaliert, dtype=np.float32)
    h, w = g.shape
    # Oberen weißen Raum zwischen den Dornfortsätzen (horizontal zyklisch) und kleinste weiße Ecken unten freistellen
    hg_oben = flood_weiss(g, [(0, x) for x in range(w)], schwelle=230.0, y_grenze=(0, int(h * 0.25)), wrap_x=True)
    hg_unten = flood_weiss(g, [(h - 1, x) for x in range(w)], schwelle=230.0, y_grenze=(int(h * 0.92), h), wrap_x=True)
    hg = hg_oben | hg_unten
    rgba = als_rgba(g, sanfte_kante(g, hg))
    rgba = normieren(rgba)
    return ausbluten(rgba)


def baue_glied() -> np.ndarray:
    """Gerader, nahtlos horizontal kachelbarer Knochenschaft (867 × 496) aus input/skelett-glied-2.jpg."""
    im = Image.open(EINGANG / "skelett-glied-2.jpg").convert("L")
    arr = np.asarray(im, dtype=np.float32)
    # Weiße Außenränder oben und unten exakt bis zur schwarzen Außenkontur abschneiden
    zeilen = np.where(arr.mean(axis=1) < 245.0)[0]
    beschnitten = arr[zeilen.min() : zeilen.max() + 1, :]
    # Waagrecht nahtlos überblenden (12 %)
    w = beschnitten.shape[1]
    o = int(w * 0.12)
    rampe = (0.5 - 0.5 * np.cos(np.linspace(0, np.pi, o)))[None, :]
    kern = beschnitten[:, : w - o].copy()
    kern[:, :o] = beschnitten[:, w - o :] * (1.0 - rampe) + beschnitten[:, :o] * rampe
    skaliert = Image.fromarray(np.clip(kern, 0, 255).astype(np.uint8), "L").resize((867, 496), Image.LANCZOS)
    g = np.asarray(skaliert, dtype=np.float32)
    rgba = als_rgba(g, np.full_like(g, 255.0))
    return normieren(rgba)


def baue_membran() -> np.ndarray:
    """Durchbrochene Skelettflügel mit Gelenk-Fetzen (1019 × 1020) aus input/skellet-membran.jpg."""
    im = Image.open(EINGANG / "skellet-membran.jpg").convert("L").resize((1019, 1020), Image.LANCZOS)
    g = np.asarray(im, dtype=np.float32)
    h, w = g.shape
    # Nur große offene Weißflächen zwischen den 6 Knochenstrahlen als Startpunkte nehmen (nicht die offenen
    # Knochen-Schnittstellen an den Bildrändern!), damit alle Knochen bis zum Rand 100 % deckend bleiben.
    sperre = schliesse_linien(g, schwelle=235.0, radius=1)
    start_felder = [
        (50, 50),        # oben links
        (50, 600),       # oben rechts
        (500, 950),      # rechts
        (950, 750),      # unten rechts
        (950, 250),      # unten Mitte-links
        (800, 30),       # unten links
    ]
    hg_kern = flood_weiss(sperre, start_felder, schwelle=235.0)
    hg = erweitere_maske(hg_kern, radius=1) & (g >= 235.0)
    rgba = als_rgba(g, sanfte_kante(g, hg))
    rgba = normieren(rgba)
    return ausbluten(rgba)


def kontrollbild(name: str, rgba: np.ndarray, ordner: Path) -> None:
    bild = Image.fromarray(np.clip(np.round(rgba), 0, 255).astype(np.uint8), "RGBA")
    hg = Image.new("RGBA", bild.size, (110, 155, 130, 255))
    hg.alpha_composite(bild)
    hg.convert("RGB").save(ordner / f"kontrolle-{name}.png")


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--kontrolle", nargs="?", const="/tmp/skelett-kontrolle", help="Kontrollbilder auf farbigem Grund ablegen")
    args = ap.parse_args()
    ZIEL.mkdir(parents=True, exist_ok=True)
    kontrolle = Path(args.kontrolle) if args.kontrolle else None
    if kontrolle:
        kontrolle.mkdir(parents=True, exist_ok=True)

    teile = {
        "skelett-kopf": baue_kopf(),
        "skelett-koerper": baue_koerper(),
        "skelett-glied": baue_glied(),
        "skelett-membran": baue_membran(),
    }
    quellen: dict[str, str] = {}
    for stamm, rgba in teile.items():
        h = speichern_mit_webp(rgba, stamm)
        quellen[f"{stamm}.webp"] = h
        if kontrolle:
            kontrollbild(stamm, rgba, kontrolle)
        deck = (rgba[..., 3] > 128).mean() * 100
        print(f"{stamm:18s} {rgba.shape[1]:4d} x {rgba.shape[0]:<4d} deckend {deck:5.1f} %")

    (ZIEL / "webp-quellen.generiert.json").write_text(
        json.dumps(
            {
                "erzeugt": "werkzeuge/teile/skelett_aufbereiten.py – nicht von Hand bearbeiten; SHA-256 der PNG je WebP",
                "quellen": quellen,
            },
            indent=2,
            ensure_ascii=False,
        )
        + "\n"
    )
    png_b = sum(p.stat().st_size for p in ZIEL.glob("*.png"))
    webp_b = sum(p.stat().st_size for p in ZIEL.glob("*.webp"))
    print(f"Fertig: PNG {png_b / 1e6:.2f} MB, WebP {webp_b / 1e6:.2f} MB")


if __name__ == "__main__":
    main()
