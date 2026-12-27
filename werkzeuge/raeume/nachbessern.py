#!/usr/bin/env python3
"""
Fertige Raumbilder ohne neue Bilderzeugung nachbessern: Farbbrüche ausgleichen, Störendes durch Umgebung ersetzen.

    python3 werkzeuge/raeume/nachbessern.py [--nur hof-sommer,…] [--aus <Ordner>]   # Vorschau
    python3 werkzeuge/raeume/nachbessern.py --liefern [--nur …]                     # überschreibt die Bilder
    python3 werkzeuge/raeume/nachbessern.py --ausblick herbst                       # Fensterausblicke aus der gelieferten Übersicht

Was wo gemacht wird, steht in `AUFTRAEGE` (Koordinaten in 1x-Pixeln, gelten für `<bild>.webp` und `<bild>@2x.webp`).
Jeder Auftrag geht vom Stand der Dateien in Git-Revision `VORHER` (bzw. `NEU_GEMALT`) aus, ein zweiter Lauf bessert also nicht doppelt nach.
"""
from __future__ import annotations

import argparse
from collections.abc import Callable
from concurrent.futures import ProcessPoolExecutor
from io import BytesIO
import json
from pathlib import Path
import subprocess

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps
from scipy.ndimage import binary_fill_holes, gaussian_filter, label, zoom

WURZEL = Path(__file__).resolve().parents[2]
BILDER = Path('packages/app/src/raeume/bilder')
VORHER = '300a5f0f'
#: Seither neu gemalte Bilder: Stand, ab dem ihr Auftrag gilt
NEU_GEMALT = {'trophaeenzimmer/vitrine-1': '5cf4a1ea', 'trophaeenzimmer/vitrine-3': '5cf4a1ea'}
Punkt = tuple[float, float]
HELL = np.array([0.299, 0.587, 0.114])


def maske(form: tuple[int, int], punkte: list[Punkt], s: int, weich: float) -> np.ndarray:
    m = Image.new('L', (form[1], form[0]), 0)
    ImageDraw.Draw(m).polygon([(x * s, y * s) for x, y in punkte], fill=255)
    return np.asarray(m.filter(ImageFilter.GaussianBlur(weich * s)) if weich else m, dtype=float) / 255


def weich(a: np.ndarray, sigma: float) -> np.ndarray:
    return np.stack([gaussian_filter(a[..., k], sigma, mode='nearest') for k in range(a.shape[-1])], -1)


def glatt(x: np.ndarray, a: float, b: float) -> np.ndarray:
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def harmonisch(feld: np.ndarray, loch: np.ndarray, raster: int, ziel: np.ndarray, zug: float) -> np.ndarray:
    """Füllt `loch` glatt vom Rand her (Laplace, auf grobem Raster); `zug` zieht das Innere zum Wert `ziel`."""
    K, Q = loch[::raster, ::raster], feld[::raster, ::raster].copy()
    Q[K] = Q[~K].mean(0)
    for _ in range(3000):
        P = np.pad(Q, ((1, 1), (1, 1), (0, 0)), mode='edge')
        Q[K] = (((P[2:, 1:-1] + P[:-2, 1:-1] + P[1:-1, 2:] + P[1:-1, :-2]) / 4)[K]) * (1 - zug) + ziel * zug
    gross = np.stack([zoom(Q[..., k], raster, order=1) for k in range(Q.shape[-1])], -1)[:feld.shape[0], :feld.shape[1]]
    return np.pad(gross, ((0, feld.shape[0] - gross.shape[0]), (0, feld.shape[1] - gross.shape[1]), (0, 0)), mode='edge')


def ersetze(punkte: list[Punkt], versatz: Punkt, rand: float = 3, zug: float = 0.0) -> Callable[[np.ndarray, int], np.ndarray]:
    """Ersetzt die Fläche durch die Struktur bei `versatz`; Helligkeit und Farbe kommen vom Rand der Fläche.

    `zug` (etwa 0.01) lässt Schatten am Rand nach innen auslaufen: Das Innere nähert sich dem Ton der Quelle."""
    def tu(a: np.ndarray, s: int) -> np.ndarray:
        xs, ys = [p[0] for p in punkte], [p[1] for p in punkte]
        x0, x1 = max(0, int(min(xs) - 40) * s), min(a.shape[1], int(max(xs) + 40) * s)
        y0, y1 = max(0, int(min(ys) - 40) * s), min(a.shape[0], int(max(ys) + 40) * s)
        dx, dy = round(versatz[0] * s), round(versatz[1] * s)
        ziel = a[y0:y1, x0:x1]
        iy = np.clip(np.arange(y0, y1) + dy, 0, a.shape[0] - 1)
        ix = np.clip(np.arange(x0, x1) + dx, 0, a.shape[1] - 1)
        quelle = a[np.ix_(iy, ix)]
        ort = [(x - x0 / s, y - y0 / s) for x, y in punkte]
        loch = maske(ziel.shape[:2], ort, s, 0) > 0
        w = maske(ziel.shape[:2], ort, s, rand)[..., None]
        # Die Randfarbe darf nichts vom Ersetzten enthalten: nur Pixel außerhalb mitteln
        aussen = (~maske(ziel.shape[:2], ort, s, 4).astype(bool)).astype(float)[..., None]
        def mittel(b: np.ndarray) -> np.ndarray:
            return weich(np.log(b + 8) * aussen, 7 * s) / np.maximum(weich(aussen, 7 * s), 1e-3)
        q_ganz = weich(np.log(quelle + 8), 7 * s)
        feld = harmonisch(mittel(ziel), aussen[..., 0] < 0.5, 4 * s, q_ganz.reshape(-1, 3).mean(0), zug)
        neu = np.exp(np.log(quelle + 8) - q_ganz + feld) - 8
        aus = a.copy()
        aus[y0:y1, x0:x1] = ziel * (1 - w) + neu * w
        return aus
    return tu


def farbe_angleichen(quelle: tuple[int, int, int, int], fenster: Callable[[np.ndarray, np.ndarray], np.ndarray],
                     dunkler_als: float = 200, sigma: float = 45) -> Callable[[np.ndarray, int], np.ndarray]:
    """Gibt den dunkleren Pixeln im `fenster` (Gewicht je x, y) im Mittel die Farbigkeit, die gleich helle Pixel in `quelle` haben."""
    def tu(a: np.ndarray, s: int) -> np.ndarray:
        l = a @ HELL
        x0, y0, x1, y1 = (v * s for v in quelle)
        ql, qa = l[y0:y1, x0:x1].ravel(), a[y0:y1, x0:x1].reshape(-1, 3)
        stufen = np.arange(0, 256, 16)
        kurve = np.array([(qa - ql[:, None])[(ql >= v) & (ql < v + 16)].mean(0) if ((ql >= v) & (ql < v + 16)).sum() > 200 else [np.nan] * 3 for v in stufen])
        da = ~np.isnan(kurve[:, 0])
        soll = np.stack([np.interp(l, stufen[da] + 8, kurve[da, k]) for k in range(3)], -1)
        ist = a - l[..., None]
        dunkel = 1 - glatt(l, dunkler_als - 35, dunkler_als + 25)
        nenner = np.maximum(gaussian_filter(dunkel, sigma * s, mode='nearest'), 1e-3)
        rest = np.stack([gaussian_filter((soll - ist)[..., k] * dunkel, sigma * s, mode='nearest') / nenner for k in range(3)], -1)
        yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]] / s
        return a + rest * (dunkel * fenster(xx, yy))[..., None]
    return tu


def tonleiter(a: np.ndarray, rechtecke: list[tuple[int, int, int, int]], s: int) -> np.ndarray:
    """Farben der Bäume in `rechtecke`, nach Helligkeit sortiert: 256 Stufen vom dunkelsten zum hellsten Hundertstel (nur grüne und dunkle Pixel)."""
    p = np.concatenate([a[y0 * s:y1 * s, x0 * s:x1 * s].reshape(-1, 3) for x0, y0, x1, y1 in rechtecke])
    p = p[(p[:, 1] >= p[:, 0] - 4) & (p @ HELL < 190)]
    p = p[np.argsort(p @ HELL)]
    stufen = np.array([teil.mean(0) for teil in np.array_split(p, 256)])
    return gaussian_filter(stufen, (4, 0), mode='nearest')


def nadelbaeume_gruen(laub: list[list[Punkt]], einfarbig: list[list[Punkt]], wald: list[Punkt], dunkel: list[tuple[int, int, int, int]],
                      hell: list[tuple[int, int, int, int]]) -> Callable[[np.ndarray, int], np.ndarray]:
    """Färbt alle gelben, orangen und roten Nadelbäume grün (Auftraggeber 2026-12-27); Laubgehölz (`laub`, Umrisse) bleibt bunt.

    Farbe und Kontrast kommen von echten Fichten desselben Bilds: Jede Helligkeit eines bunten Baums wird auf dieselbe Stufe der
    Vorbilder gesetzt (`dunkel` für rote, `hell` für gelbe Bäume, dazwischen gemischt). So bleiben Strich und Licht stehen.
    `einfarbig`: Bäume mit gelber Spitze und rotem Fuß bekommen einen gemeinsamen Ton. `wald`: hier gibt es keine blassgelbe Wiese."""
    def tu(a: np.ndarray, s: int) -> np.ndarray:
        g, k = a.max(-1), a.min(-1)
        spanne = np.maximum(g - k, 1)
        satt, l = spanne / np.maximum(g, 1), a @ HELL
        warm = (a[..., 0] >= a[..., 1] - 6) & (a[..., 1] >= a[..., 2] - 4)
        ton = np.where(warm, 60 * (a[..., 1] - a[..., 2]).clip(0) / spanne, 90)
        # Kräftige Farbe ist sicher Baum; blasse und dunkle (Schattenseite, Säume) nur in dessen Nähe, helles Blassgelb ist Wiese
        kern = warm * glatt(satt, 0.5, 0.62)
        nahe = glatt(gaussian_filter(kern, 7 * s), 0.02, 0.09)
        wiese = glatt(l, 150, 190) * (1 - glatt(satt, 0.42, 0.56)) * glatt(ton, 36, 44) * (1 - maske(l.shape, wald, s, 4) * glatt(satt, 0.28, 0.36))
        w = np.maximum(kern, warm * glatt(satt, 0.06, 0.18) * nahe * (1 - wiese))
        frei = np.ones(l.shape)
        for umriss in laub:
            frei *= 1 - maske(l.shape, umriss, s, 0.6)
        w = gaussian_filter(w, 0.4 * s) * frei
        gewicht = gaussian_filter(kern, 5 * s) + 1e-3
        gelb = glatt(gaussian_filter(kern * ton, 5 * s) / gewicht, 24, 46)
        for umriss in einfarbig:
            m = maske(l.shape, umriss, s, 3)
            gelb = gelb * (1 - m) + 0.5 * m
        # Rang der Helligkeit unter den Bäumen gleicher Farbe (Rot ist im Ganzen dunkler als Gelb)
        fest = (w > 0.6)
        rang = np.zeros(l.shape)
        summe = np.zeros(l.shape)
        for mitte in (0, 0.5, 1):
            anteil = np.clip(1 - np.abs(gelb - mitte) / 0.5, 0, 1)
            probe = np.sort(l[fest & (anteil > 0.5)][::7])
            rang += anteil * np.searchsorted(probe, l) / len(probe)
            summe += anteil
        stufe = (rang / summe).clip(0, 1) * 245      # die hellsten Lichter der Vorbilder bleiben Ausnahme
        def farbe(leiter: np.ndarray) -> np.ndarray:
            return np.stack([np.interp(stufe, np.arange(256), leiter[:, c]) for c in range(3)], -1)
        gruen = farbe(tonleiter(a, dunkel, s)) * (1 - gelb[..., None]) + farbe(tonleiter(a, hell, s)) * gelb[..., None]
        return a * (1 - w[..., None]) + gruen * w[..., None]
    return tu


def boxen_dunkel(mindestflaeche: int = 30000) -> Callable[[np.ndarray, int], np.ndarray]:
    """Gibt allen dunklen Boxöffnungen denselben ruhigen, zur Mitte kaum helleren Ton ohne Kanten und Gewebemuster."""
    def tu(a: np.ndarray, s: int) -> np.ndarray:
        dunkel = gaussian_filter(a @ HELL, 3 * s) < 62
        nummern, anzahl = label(dunkel)
        aus = a.copy()
        for n in range(1, anzahl + 1):
            feld = nummern == n
            if feld.sum() < mindestflaeche * s * s:
                continue
            feld = binary_fill_holes(feld)
            yy, xx = np.nonzero(feld)
            y, x = np.mgrid[0:a.shape[0], xx.min():xx.max() + 1]
            u = (x - xx.min()) / (xx.max() - xx.min()) * 2 - 1
            v = (y - yy.min()) / (yy.max() - yy.min())
            licht = np.exp(-(u * 1.1) ** 2 - ((v - 0.65) * 1.5) ** 2)
            ton = np.array([33.0, 25.0, 18.0]) + licht[..., None] * np.array([17.0, 13.0, 9.0])
            stueck = a[:, xx.min():xx.max() + 1]
            strich = (stueck - weich(stueck, 5 * s)).clip(-12, 12) * 0.35
            w = gaussian_filter(feld[:, xx.min():xx.max() + 1].astype(float), 1.5 * s)[..., None]
            # Helle Pixel am Rand (Rahmen, Tür) bleiben, wie sie sind
            w = w * (1 - glatt(stueck @ HELL, 60, 95))[..., None]
            aus[:, xx.min():xx.max() + 1] = stueck * (1 - w) + (ton + strich) * w
        return aus
    return tu


def kopiere(name: str, kasten: tuple[int, int, int, int], nach_x: int, umriss: list[Punkt], spiel: int = 0) -> Callable[[np.ndarray, int], np.ndarray]:
    """Setzt einen Gegenstand samt Umgebung aus Bild `name` (`kasten`) so ein, dass seine Mitte bei `nach_x` liegt.

    `umriss` ist die ersetzte Fläche relativ zur Mitte; `spiel` erlaubt eine Verschiebung in x, bis das Muster der
    Tapete am Rand passt. Der Farbunterschied am Rand wird nach innen glatt ausgeglichen.
    """
    def tu(a: np.ndarray, s: int) -> np.ndarray:
        q = lade(BILDER / f'{name}{"@2x" if s == 2 else ""}.webp')
        mitte = (kasten[0] + kasten[2]) // 2
        def lage(schub: int) -> tuple[float, np.ndarray, np.ndarray, tuple[int, int, int, int]]:
            x0, x1 = max(0, nach_x + schub + kasten[0] - mitte), min(a.shape[1] // s, nach_x + schub + kasten[2] - mitte)
            fx = x0 - (nach_x + schub) + mitte
            teil = q[kasten[1] * s:kasten[3] * s, fx * s:(fx + x1 - x0) * s]
            ziel = a[kasten[1] * s:kasten[3] * s, x0 * s:x1 * s]
            # Fläche des alten Gegenstands und des neuen, falls er verschoben sitzt
            w = np.maximum(*(maske(ziel.shape[:2], [(x + nach_x + d - x0, y - kasten[1]) for x, y in umriss], s, 3) for d in (0, schub)))
            ring = (w > 0.02) & (w < 0.6)
            return float(np.abs(teil - ziel)[ring].mean()), teil, w, (x0, x1, kasten[1], kasten[3])
        _, teil, w, (x0, x1, y0, y1) = min((lage(d) for d in range(-spiel, spiel + 1)), key=lambda t: t[0])
        ziel = a[y0 * s:y1 * s, x0 * s:x1 * s]
        aussen = (w < 0.02).astype(float)[..., None]
        diff = weich((np.log(ziel + 8) - np.log(teil + 8)).clip(-0.6, 0.6) * aussen, 6 * s) / np.maximum(weich(aussen, 6 * s), 1e-3)
        feld = harmonisch(diff, aussen[..., 0] < 0.5, 4 * s, np.zeros(3), 0.002)
        neu = np.exp(np.log(teil + 8) + feld) - 8
        aus = a.copy()
        aus[y0 * s:y1 * s, x0 * s:x1 * s] = ziel * (1 - w[..., None]) + neu * w[..., None]
        return aus
    return tu


def kristall_neutral(kaesten: list[tuple[int, int, int, int]]) -> Callable[[np.ndarray, int], np.ndarray]:
    """Nimmt hellen Kristallen den Fliederstich: neutrales, leicht warmes Glas; rosa Kerzen werden cremeweiß."""
    def tu(a: np.ndarray, s: int) -> np.ndarray:
        l = a @ HELL
        lila = glatt(a[..., 2] - a[..., 1], 2, 14) * glatt(l, 82, 112)
        w = np.zeros(l.shape)
        for x0, y0, x1, y1 in kaesten:
            w[y0 * s:y1 * s, x0 * s:x1 * s] = lila[y0 * s:y1 * s, x0 * s:x1 * s]
        w = gaussian_filter(w, 0.6 * s)[..., None]
        glas = l[..., None] * 1.04 + np.array([7, 1, -14])
        a = a * (1 - w) + glas * w
        # Vergoldetes hat deutlich weniger Blau als Grün und bleibt
        rosa = glatt(a[..., 0] - a[..., 1], 18, 40) * glatt(l, 118, 145) * (1 - glatt(a[..., 1] - a[..., 2], 4, 16))
        w = np.zeros(l.shape)
        for x0, y0, x1, y1 in kaesten:
            w[y0 * s:y1 * s, x0 * s:x1 * s] = rosa[y0 * s:y1 * s, x0 * s:x1 * s]
        w = gaussian_filter(w, 0.6 * s)[..., None]
        return a * (1 - w) + (l[..., None] * 1.05 + np.array([12, 3, -22])) * w
    return tu


def saum(links: str | None, rechts: str | None, breite: int = 75, auslauf: int = 260) -> Callable[[np.ndarray, int], np.ndarray]:
    """Trifft sich am Bildrand im Ton mit dem Nachbarbild: jede Seite geht den halben Weg, nach innen läuft es aus."""
    def tu(a: np.ndarray, s: int) -> np.ndarray:
        def rand(b: np.ndarray, seite: str) -> np.ndarray:
            streifen = b[:, :breite * s] if seite == 'links' else b[:, -breite * s:]
            return gaussian_filter(np.log(streifen + 8).mean(1), (18 * s, 0), mode='nearest')
        x = np.arange(a.shape[1]) / s
        n = a.shape[1] / s
        log = np.log(a + 8)
        for nachbar, seite, abstand in ((links, 'links', x), (rechts, 'rechts', n - 1 - x)):
            if nachbar is None:
                continue
            b = lade(BILDER / f'{nachbar}{"@2x" if s == 2 else ""}.webp')
            schritt = (rand(b, 'rechts' if seite == 'links' else 'links') - rand(a, seite)).clip(-0.3, 0.3) / 2
            log += schritt[:, None, :] * (1 - glatt(abstand, 0, auslauf))[None, :, None]
        return np.exp(log) - 8
    return tu


def toene(rechteck: tuple[int, int, int, int], faktor: tuple[float, float, float], gewicht: Callable[[np.ndarray], np.ndarray]) -> Callable[[np.ndarray, int], np.ndarray]:
    """Multipliziert die Farbe der gewählten Pixel im Rechteck (weicher Rand)."""
    def tu(a: np.ndarray, s: int) -> np.ndarray:
        x0, y0, x1, y1 = rechteck
        w = maske(a.shape[:2], [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], s, 2) * gaussian_filter(gewicht(a), 0.8 * s)
        return a * (1 + (np.array(faktor) - 1) * w[..., None])
    return tu


def einsetzen(name: str, quelle: tuple[int, int, int, int], ziel: tuple[int, int, int, int]) -> Callable[[np.ndarray, int], np.ndarray]:
    """Setzt einen Ausschnitt eines anderen Bilds in ein Rechteck ein (etwa ein Blatt in seinen Rahmen)."""
    def tu(a: np.ndarray, s: int) -> np.ndarray:
        q = lade(BILDER / f'{name}{"@2x" if s == 2 else ""}.webp')
        x0, y0, x1, y1 = (v * s for v in ziel)
        teil = Image.fromarray(q.astype('uint8')).crop(tuple(v * s for v in quelle)).resize((x1 - x0, y1 - y0), Image.Resampling.LANCZOS)
        aus = a.copy()
        aus[y0:y1, x0:x1] = np.asarray(teil, dtype=float)
        return aus
    return tu


def vereist(rechteck: tuple[int, int, int, int]) -> Callable[[np.ndarray, int], np.ndarray]:
    """Macht aus offenem Wasser im Rechteck helles Eis."""
    def tu(a: np.ndarray, s: int) -> np.ndarray:
        x0, y0, x1, y1 = rechteck
        blau = glatt(a[..., 2] - a[..., 0], 4, 16)
        w = maske(a.shape[:2], [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], s, 2) * gaussian_filter(blau, 1.2 * s)
        eis = a * 0.25 + np.array([229, 237, 243]) * 0.75
        return a * (1 - w[..., None]) + eis * w[..., None]
    return tu


def ruhiges_licht(umriss: list[Punkt], ausser: list[tuple[int, int, int, int]], fein: float = 14, grob: float = 85) -> Callable[[np.ndarray, int], np.ndarray]:
    """Glättet fleckiges Licht auf einer Wand: Striche bleiben, mittelgroße Helligkeitsflecken gehen im weichen Verlauf auf."""
    def tu(a: np.ndarray, s: int) -> np.ndarray:
        wand = maske(a.shape[:2], umriss, s, 0)
        for x0, y0, x1, y1 in ausser:
            wand[y0 * s:y1 * s, x0 * s:x1 * s] = 0
        log = np.log(a + 8)
        def mittel(sigma: float) -> np.ndarray:
            return weich(log * wand[..., None], sigma * s) / np.maximum(gaussian_filter(wand, sigma * s), 1e-3)[..., None]
        # Am Rand der Wand und um Fenster und Raufe läuft es weich aus
        w = glatt(gaussian_filter(wand, 13 * s), 0.5, 1) * 0.8
        return np.exp(log + (mittel(grob) - mittel(fein)) * w[..., None]) - 8
    return tu


def scheiben(a: np.ndarray, rechteck: tuple[int, int, int, int], s: int, hell_ab: float = 205) -> np.ndarray:
    """Deckung der weißen Fensterscheiben im Rechteck: helle Felder, die ringsum von Holz umschlossen sind."""
    x0, y0, x1, y1 = (v * s for v in rechteck)
    hell = (a[y0:y1, x0:x1].min(-1) > hell_ab)
    nummern, anzahl = label(hell)
    rand = set(np.concatenate([nummern[0], nummern[-1], nummern[:, 0], nummern[:, -1]]))
    m = np.zeros(hell.shape)
    for n in range(1, anzahl + 1):
        if n not in rand and (nummern == n).sum() > 40 * s * s:
            m[binary_fill_holes(nummern == n)] = 1
    return gaussian_filter(np.maximum(m, gaussian_filter(m, 0.8 * s) > 0.35), 0.5 * s)


#: Ausschnitt der Übersicht hinter dem Kontorfenster (wie `AUSBLICK_AUSSCHNITT` in umzeichnen.py, dazu die Seitenreserve von 344 px)
KONTOR_AUSBLICK = (1544, 0, 1709, 300)


def kontor_ausblick(jahreszeit: str) -> None:
    """Schneidet den Ausblick des Kontors neu aus der gelieferten Übersicht (nach einer Änderung an `hof/hof-<jahreszeit>`)."""
    pfad = WURZEL / BILDER / f'kontor/ausblick-{jahreszeit}.webp'
    hof = Image.open(WURZEL / BILDER / f'hof/hof-{jahreszeit}@2x.webp').convert('RGB')
    groesse = Image.open(pfad).size
    hof.crop(tuple(2 * v for v in KONTOR_AUSBLICK)).resize(groesse, Image.Resampling.LANCZOS).save(pfad, format='WEBP', quality=88, method=6)
    herkunft = {'art': 'abgeleitet', 'aus': f'hof/hof-{jahreszeit}', 'ausschnitt': list(KONTOR_AUSBLICK), 'werkzeug': 'werkzeuge/raeume/nachbessern.py --ausblick'}
    pfad.with_suffix('.herkunft.json').write_text(json.dumps(herkunft, ensure_ascii=False, indent=2) + '\n')


def ausblick(jahreszeit: str, breite: int, hoehe: int) -> np.ndarray:
    """Der Ausblick des Kontors, auf die Fensteröffnung zugeschnitten und wie durch Glas leicht aufgehellt."""
    bild = Image.open(WURZEL / BILDER / f'kontor/ausblick-{jahreszeit}.webp').convert('RGB')
    passend = ImageOps.fit(bild, (breite, hoehe), method=Image.Resampling.LANCZOS, centering=(0.5, 0.55))
    return np.asarray(passend, dtype=float) * 0.86 + np.array([250, 248, 240]) * 0.14


def mit_ausblick(rechteck: tuple[int, int, int, int], jahreszeit: str, hell_ab: float = 205) -> Callable[[np.ndarray, int], np.ndarray]:
    def tu(a: np.ndarray, s: int) -> np.ndarray:
        x0, y0, x1, y1 = (v * s for v in rechteck)
        w = scheiben(a, rechteck, s, hell_ab)[..., None]
        aus = a.copy()
        aus[y0:y1, x0:x1] = a[y0:y1, x0:x1] * (1 - w) + ausblick(jahreszeit, x1 - x0, y1 - y0) * w
        return aus
    return tu


#: B9: Fenster, deren Ausblick die App je Jahreszeit auflegt (freigestellte Scheiben, doppelt aufgelöst).
#: Schlüssel → Raumbild und Rechteck; dasselbe Rechteck ist in der App der Anker (test/raeume.test.ts).
FENSTER = {
    'box/ausblick': ('box/box-stall', (738, 204, 880, 344)),
    'labor/ausblick-1-links': ('labor/labor-1', (722, 68, 893, 368)),
    'labor/ausblick-1-rechts': ('labor/labor-1', (1396, 68, 1566, 368)),
    'labor/ausblick-2-links': ('labor/labor-2', (728, 70, 888, 368)),
    'labor/ausblick-2-rechts': ('labor/labor-2', (1396, 70, 1556, 368)),
    'labor/ausblick-3-links': ('labor/labor-3', (783, 348, 915, 548)),
    'labor/ausblick-3-rechts': ('labor/labor-3', (1376, 348, 1512, 548)),
}
JAHRESZEITEN = ('fruehling', 'sommer', 'herbst', 'winter')


def fenster_ausgeben(ziel: Path, nur: set[str] | None, jahreszeiten: tuple[str, ...] = JAHRESZEITEN) -> None:
    for name, (raum, rechteck) in FENSTER.items():
        if nur and name.split('/')[1] not in nur:
            continue
        w = scheiben(lade(BILDER / f'{raum}@2x.webp'), rechteck, 2)
        for j in jahreszeiten:
            rgba = np.dstack([ausblick(j, w.shape[1], w.shape[0]), w * 255]).clip(0, 255).round().astype('uint8')
            pfad = ziel / f'{name}-{j}.webp'
            pfad.parent.mkdir(parents=True, exist_ok=True)
            Image.fromarray(rgba, 'RGBA').save(pfad, format='WEBP', quality=84, method=6)
            herkunft = {'art': 'requisit', 'schluessel': f'{name}-{j}', 'abgeleitet_von': [f'kontor/ausblick-{j}', raum],
                        'bbox_buehne': list(rechteck), 'werkzeug': 'werkzeuge/raeume/nachbessern.py'}
            pfad.with_suffix('.herkunft.json').write_text(json.dumps(herkunft, ensure_ascii=False, indent=2) + '\n')


BRUECKE = [(1050, 748), (1056, 790), (1040, 812), (1048, 835), (1038, 868), (1026, 900), (815, 900), (836, 868), (858, 815), (895, 775), (930, 722), (960, 722)]

#: Schatten des Brückengeländers auf dem Weg
GELAENDER = [(1046, 784), (1096, 794), (1096, 816), (1046, 806)]
OHNE_BRUECKE = [ersetze(BRUECKE, (345, -205), zug=0.006), ersetze(GELAENDER, (6, 30))]

#: Trophäenzimmer: Reihenfolge der Abschnitte (App: `daten/trophaeenzimmer.ts`)
ABSCHNITTE = ('eingang', 'ehrenhalle', 'vitrine', 'erinnerungen', 'waechtertuer')
LEUCHTER_KLEIN = [(-35, 0), (35, 0), (35, 55), (110, 60), (110, 215), (45, 262), (-45, 262), (-110, 215), (-110, 60), (-35, 55)]
LEUCHTER_BREIT = [(-35, 0), (35, 0), (35, 55), (150, 86), (150, 235), (60, 275), (-60, 275), (-150, 235), (-150, 86), (-35, 55)]
LEUCHTER_TUER = [(-35, 0), (35, 0), (35, 55), (105, 60), (105, 180), (45, 205), (-45, 205), (-105, 180), (-105, 60), (-35, 55)]
LEUCHTER_GROSS = [(-35, 0), (35, 0), (35, 55), (130, 60), (130, 270), (60, 318), (-60, 318), (-130, 270), (-130, 60), (-35, 55)]


def leuchter(stufe: int, umriss: list[Punkt], *mitten: int) -> list[Callable[[np.ndarray, int], np.ndarray]]:
    return [kopiere(f'trophaeenzimmer/erinnerungen-{stufe}', (622, 0, 962, 330), x, umriss, spiel=60) for x in mitten]


#: B8: ein Leuchter je Stufe, Kristall ohne Fliederstich
TROPHAEEN = {
    'ehrenhalle-1': leuchter(1, LEUCHTER_KLEIN, 214, 794),
    'waechtertuer-1': leuchter(1, LEUCHTER_TUER, 502),
    'ehrenhalle-2': leuchter(2, LEUCHTER_BREIT, 214, 794),
    'ehrenhalle-3': leuchter(3, LEUCHTER_GROSS, 214, 794),
    'vitrine-1': leuchter(1, LEUCHTER_KLEIN, 402),
    'vitrine-2': leuchter(2, LEUCHTER_BREIT, 402),
    'vitrine-3': leuchter(3, LEUCHTER_GROSS, 402),
    'waechtertuer-3': [kristall_neutral([(380, 0, 625, 300)])],
}

#: Laubbäume und Büsche der Übersicht im Herbst (stehen auch in den anderen Jahreszeiten als Laubgehölz da)
LAUB_HERBST: list[list[Punkt]] = [
    [(766, 205), (766, 145), (786, 122), (786, 96), (838, 88), (838, 50), (940, 50), (940, 205)],                      # die beiden am Hügel links
    [(595, 255), (650, 255), (650, 300), (595, 300)], [(500, 372), (560, 372), (560, 428), (500, 428)],
    [(590, 522), (685, 522), (685, 605), (590, 605)], [(148, 680), (238, 680), (238, 765), (148, 765)],
    [(352, 705), (372, 690), (376, 664), (425, 664), (440, 690), (442, 720), (434, 745), (436, 785), (380, 785), (352, 745)],
    [(537, 750), (545, 712), (560, 690), (580, 664), (640, 664), (672, 700), (672, 830), (580, 830)],
    [(738, 640), (875, 640), (875, 785), (738, 785)], [(630, 805), (715, 805), (715, 900), (630, 900)],
    [(1238, 38), (1302, 38), (1302, 82), (1238, 82)], [(1365, 127), (1436, 130), (1436, 160), (1365, 160)], [(1495, 175), (1562, 175), (1562, 222), (1495, 222)],
    [(1610, 198), (1632, 196), (1640, 206), (1640, 226), (1610, 226)],
    [(1648, 275), (1742, 275), (1742, 388), (1648, 388)], [(1340, 700), (1428, 700), (1428, 765), (1340, 765)],
    [(1864, 352), (1872, 330), (1896, 306), (1902, 282), (1918, 268), (1938, 262), (1952, 272), (1962, 300), (1969, 330), (1968, 372), (1956, 388),
     (1925, 392), (1920, 402), (1890, 402), (1886, 372), (1864, 364)],   # vor den Fichten rechts
]
WALD_LINKS: list[Punkt] = [(-20, 130), (130, 70), (330, 20), (600, 10), (605, 150), (490, 310), (480, 400), (520, 640), (240, 690), (-20, 720)]
#: Nadelbäume mit gelber Spitze und rotem Fuß
HALB_HERBST: list[list[Punkt]] = [[(484, 560), (545, 800), (430, 800)], [(2250, 265), (2300, 480), (2205, 490), (2200, 420)], [(490, 200), (530, 310), (455, 310)]]

AUFTRAEGE: dict[str, list[Callable[[np.ndarray, int], np.ndarray]]] = {
    # B1: Brücke ohne Weg und Bach ohne Lauf weg, braune Ränder im Sommer an den grünen Wald angleichen
    'hof/hof-sommer': [
        farbe_angleichen((380, 130, 500, 600), lambda x, y: 1 - glatt(x, 330, 480)),
        farbe_angleichen((1640, 560, 1880, 880), lambda x, y: glatt(x, 1850, 1960)),
        *OHNE_BRUECKE,
    ],
    'hof/hof-fruehling': [*OHNE_BRUECKE],
    # Nadelbäume bleiben im Herbst grün, nur Laubbäume und Büsche werden bunt
    'hof/hof-herbst': [*OHNE_BRUECKE, nadelbaeume_gruen(LAUB_HERBST, HALB_HERBST, WALD_LINKS, dunkel=[(430, 250, 485, 385), (1700, 100, 1740, 215), (1870, 420, 1900, 560)],
                                                        hell=[(2110, 240, 2145, 370), (180, 320, 220, 430)])],
    'hof/hof-winter': [*OHNE_BRUECKE],
    # B7: Boxöffnungen ohne harte Kanten und Farbstiche
    'stall/stall-1': [boxen_dunkel()],
    'stall/stall-2': [boxen_dunkel()],
    'stall/stall-3': [boxen_dunkel()],
    # B10: Scheune im Sommer so rotbraun wie in den anderen Jahreszeiten; gespiegelte Pixelzeilen unten ersetzt
    'stadt/stadt': [
        toene((25, 0, 722, 640), (0.95, 0.915, 0.83), lambda a: glatt(a[..., 0] - a[..., 1], 28, 44) * glatt(a[..., 2], 60, 100)),
        ersetze([(-60, 887), (860, 887), (860, 960), (-60, 960)], (0, -22), rand=2),
    ],
    # B12: scharfes Pflanzenblatt auch in Stufe 3
    'labor/labor-3': [einsetzen('labor/labor-2', (1906, 230, 2006, 354), (1876, 414, 1984, 516))],
    # B15: Trog im Winter vereist, Schnee auf dem Übungsplatz mit Verwehungen
    'haendlerhof/haendlerhof-winter': [vereist((1245, 578, 1460, 620))],
    'trainingsplatz/trainingsplatz-winter': [
        ersetze([(520, 560), (1100, 545), (1240, 590), (980, 640), (560, 625)], (260, 262), rand=14),
        ersetze([(1500, 640), (2150, 610), (2420, 660), (2100, 715), (1560, 705)], (-160, 180), rand=14),
        ersetze([(700, 700), (1180, 690), (1330, 735), (1050, 775), (720, 760)], (900, 112), rand=14),
    ],
    # B6: fleckiges Licht an der Rückwand
    'box/box-stall': [
        ruhiges_licht([(266, 146), (1340, 146), (1340, 585), (266, 585)], [(735, 200, 885, 350), (966, 238, 1268, 378)]),
    ],
    # B9: Das Bild des Unterstands gibt es je Jahreszeit, der Ausblick ist deshalb eingemalt
    'box/box-wiese': [mit_ausblick((1090, 214, 1215, 340), 'sommer')],
    'box/box-wiese-herbst': [mit_ausblick((1090, 214, 1215, 340), 'herbst', hell_ab=172)],
    'box/box-wiese-winter': [mit_ausblick((1090, 214, 1215, 344), 'winter')],
    # B8: Leuchter, dann der Ton an den Säumen der Abschnitte
    **{
        f'trophaeenzimmer/{a}-{stufe}': [
            *TROPHAEEN.get(f'{a}-{stufe}', []),
            saum(f'trophaeenzimmer/{ABSCHNITTE[i - 1]}-{stufe}' if i else None,
                 f'trophaeenzimmer/{ABSCHNITTE[i + 1]}-{stufe}' if i + 1 < len(ABSCHNITTE) else None),
        ]
        for stufe in (1, 2, 3) for i, a in enumerate(ABSCHNITTE)
    },
}


def lade(pfad: Path) -> np.ndarray:
    name = pfad.relative_to(BILDER).with_suffix('').as_posix().removesuffix('@2x')
    roh = subprocess.run(['git', 'show', f'{NEU_GEMALT.get(name, VORHER)}:{pfad}'], cwd=WURZEL, capture_output=True, check=True).stdout
    return np.asarray(Image.open(BytesIO(roh)).convert('RGB'), dtype=float)


#: Bilder, deren 1×-Fassung die geänderten Stellen aus der 2×-Fassung bekommt: feine Wipfel verschmelzen in 1× mit dem Hintergrund
AUS_DOPPELT = {'hof/hof-herbst'}


def aus_doppelt(name: str, pfad: Path) -> np.ndarray:
    einfach, doppelt = lade(pfad), lade(BILDER / f'{name}@2x.webp')
    fertig = doppelt
    for schritt in AUFTRAEGE[name]:
        fertig = schritt(fertig, 2)
    anders = gaussian_filter((np.abs(fertig - doppelt).max(-1) > 3).astype(float), 1.5)
    h, b = einfach.shape[:2]
    klein = np.asarray(Image.fromarray(fertig.clip(0, 255).round().astype('uint8')).resize((b, h), Image.Resampling.LANCZOS), dtype=float)
    w = glatt(np.asarray(Image.fromarray(anders.astype(np.float32)).resize((b, h), Image.Resampling.BOX), dtype=float), 0.05, 0.4)[..., None]
    return einfach * (1 - w) + klein * w


def bearbeite(name: str, liefern: bool, aus: Path | None, neu: bool = False) -> str:
    herkunft = WURZEL / BILDER / f'{name}.herkunft.json'
    if liefern and not neu and herkunft.exists() and 'ausgebessert' in json.loads(herkunft.read_text()):
        raise SystemExit(f'{name}: später ausgebessert (ausbessern.py), ein Lauf setzt das zurück. Gewollt: --ausgebesserte-neu, danach '
                         'committen, die Revision in ausbessern.py (`NEU_GEMALT`) eintragen und dort neu liefern.')
    for s in (1, 2) if liefern else (1,):
        pfad = BILDER / f'{name}{"@2x" if s == 2 else ""}.webp'
        if not (WURZEL / pfad).exists():
            continue
        if s == 1 and name in AUS_DOPPELT:
            bild = aus_doppelt(name, pfad)
        else:
            bild = lade(pfad)
            for schritt in AUFTRAEGE[name]:
                bild = schritt(bild, s)
        fertig = Image.fromarray(bild.clip(0, 255).round().astype('uint8'))
        if liefern:
            fertig.save(WURZEL / pfad, format='WEBP', quality=85 if s == 1 else 80, method=6)
        elif aus:
            aus.mkdir(parents=True, exist_ok=True)
            fertig.save(aus / f'{pfad.stem}.png')
    if liefern and herkunft.exists():
        alt = json.loads(herkunft.read_text())
        alt.pop('ausgebessert', None)
        herkunft.write_text(json.dumps({**alt, 'nachgebessert': 'werkzeuge/raeume/nachbessern.py'}, ensure_ascii=False, indent=2) + '\n')
    return name


def main() -> None:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('--nur')
    p.add_argument('--aus', type=Path)
    p.add_argument('--liefern', action='store_true')
    p.add_argument('--ausgebesserte-neu', action='store_true', help='auch Bilder neu liefern, die ausbessern.py seither geändert hat')
    p.add_argument('--ausblick', choices=JAHRESZEITEN, help='nur die Fensterausblicke dieser Jahreszeit neu aus der Übersicht schneiden')
    a = p.parse_args()
    if a.ausblick:
        kontor_ausblick(a.ausblick)
        fenster_ausgeben(WURZEL / BILDER, None, (a.ausblick,))
        return
    if a.liefern or a.aus:
        fenster_ausgeben(WURZEL / BILDER if a.liefern else a.aus, set(a.nur.split(',')) if a.nur else None)
    nur = set(a.nur.split(',')) if a.nur else None
    namen = [n for n in AUFTRAEGE if nur is None or n.split('/')[1] in nur]
    with ProcessPoolExecutor(4) as becken:
        for name in becken.map(bearbeite, namen, [a.liefern] * len(namen), [a.aus] * len(namen), [a.ausgebesserte_neu] * len(namen)):
            print(name, flush=True)


if __name__ == '__main__':
    main()
