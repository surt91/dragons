"""Umrisse von Bildteilen für Tests ohne Bilddekoder: Überdeckung auf der Übersicht (packages/app/test/hof-ueberdeckung.test.ts)
und angeschnittene Bildteile (`rand`, z. B. das Abenteuerbuch im Kontor, test/kontor-bildteile.test.ts).

Rückmeldung 2026-11-17: Der Trainingsplatz lag hinter dem Grasfleck des Kontors, der seinen Zaun mit harter Kante
abschnitt. Ob sich Bildteile der Übersicht überdecken, lässt sich an den Rechtecken nicht ablesen (Labor und Kontor,
Stall und Bruthaus überlappen als Rechtecke, und das Dach des vorderen steht dort zu Recht vor dem Fuß des hinteren);
der Test braucht die nicht durchsichtigen Flächen. Node kann WebP nicht lesen, deshalb schreibt dieses Werkzeug sie als
Daten: je Sprite unter `hof/` und in WEITERE (ohne Schatten-Ebenen) Breite, Höhe, SHA-256 der Datei, je Zeile die Läufe mit
Alpha > SCHWELLE als `[x0, x1)` in Zellen des Rasters (RASTER Bildpixel) und `rand`: Anteil der Pixel über der Schwelle
in der äußersten Pixelzeile bzw. -spalte (oben, rechts, unten, links). Ein freigestellter Bildteil läuft am Rand aus;
ein hoher Anteil heißt, der Rahmen des Ausschnitts hat ihn abgeschnitten (Abenteuerbuch 2026-11-16: oben 49 %). Die
Tests prüfen die Prüfsumme; ein neu geliefertes Bild ohne neuen Lauf fällt dort auf.

Aufruf (aus dem Projektwurzelverzeichnis):
    python3 -I werkzeuge/raeume/umrisse.py
"""

from __future__ import annotations

import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image

WURZEL = Path(__file__).resolve().parents[2]
BILDER = WURZEL / "packages/app/src/raeume/bilder"
ZIEL = WURZEL / "packages/app/test/umrisse.json"
# Bildteile außerhalb der Übersicht, deren Rand ein Test prüft
WEITERE = ("kontor/abenteuerbuch",)
# Alpha ab hier zählt als Fläche (0–255): der weiche Saum am Rand der Bodenflecken bleibt draußen
SCHWELLE = 24
# Raster: je RASTER × RASTER Bildpixel eine Zelle; sie zählt, wenn ein Pixel darin zählt (die Fläche wird eher größer)
RASTER = 2


def laeufe(zeile: np.ndarray) -> list[int]:
    """Läufe einer Zeile als flache Liste x0, x1, x0, x1 … (x1 ausschließlich)."""
    d = np.diff(np.concatenate([[0], zeile.astype(np.int8), [0]]))
    anf, ende = np.flatnonzero(d == 1), np.flatnonzero(d == -1)
    return [int(v) for paar in zip(anf, ende) for v in paar]


def main() -> None:
    manifest = json.loads((BILDER / "manifest.json").read_text(encoding="utf-8"))
    umrisse = {}
    for schluessel, e in sorted(manifest.items()):
        if e["art"] != "sprite" or not (schluessel.startswith("hof/") or schluessel in WEITERE):
            continue
        pfad = BILDER / e["datei"]
        a = np.array(Image.open(pfad).convert("RGBA"))[:, :, 3] > SCHWELLE
        assert a.shape == (e["hoehe"], e["breite"]), schluessel
        rand = [round(float(r.mean()), 3) for r in (a[0], a[:, -1], a[-1], a[:, 0])]
        h, w = -(-a.shape[0] // RASTER) * RASTER, -(-a.shape[1] // RASTER) * RASTER
        a = np.pad(a, ((0, h - a.shape[0]), (0, w - a.shape[1]))).reshape(h // RASTER, RASTER, w // RASTER, RASTER).any(axis=(1, 3))
        umrisse[schluessel] = {
            "breite": e["breite"], "hoehe": e["hoehe"],
            "sha256": hashlib.sha256(pfad.read_bytes()).hexdigest(), "rand": rand,
            "zeilen": [laeufe(z) for z in a],
        }
    text = json.dumps({"schwelle": SCHWELLE, "raster": RASTER, "umrisse": umrisse}, ensure_ascii=False, separators=(",", ":"))
    ZIEL.write_text(text + "\n", encoding="utf-8")
    print(f"{ZIEL.relative_to(WURZEL)}: {len(umrisse)} Umrisse, {len(text) // 1024} KB")


if __name__ == "__main__":
    main()
