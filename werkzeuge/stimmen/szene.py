#!/usr/bin/env python3
"""Setzt eine Hörspielszene aus Aufnahmen zusammen: Erzähler und Figuren, gleich laut, mit Pausen.

    python3 werkzeuge/stimmen/szene.py <szene.json> <ausgabe.wav>

szene.json ist eine Liste von Teilen: {"datei": "erzaehler.wav", "von": 0, "bis": 16.75, "pause": 0.35}
Dateien relativ zur szene.json; „von“ und „bis“ in Sekunden (weglassen = ganz), „pause“ ist die Stille danach.
Schnittzeiten stehen als Wortzeiten in pruefung.json; in die Sprechpause schneiden, nicht ans Wortende.
"""
import json
import pathlib
import subprocess
import sys

import numpy as np

RATE, PEGEL, NACHKLANG = 24000, 0.08, 0.4


def lade(datei):
    roh = subprocess.run(["ffmpeg", "-v", "error", "-i", datei, "-ac", "1", "-ar", str(RATE), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(roh, dtype=np.float32).copy()


def teil(t, ordner):
    y = np.trim_zeros(lade(ordner / t["datei"]), "b")  # ohne den Nachklang aus pruefen.py, sonst käme er zur Pause dazu
    laut = np.sqrt(np.mean(y[abs(y) > 0.02 * abs(y).max()] ** 2))  # an der ganzen Aufnahme messen, sonst werden kurze Schnipsel zu laut
    y = y[int(t.get("von", 0) * RATE) : int(t["bis"] * RATE) if "bis" in t else None] * (PEGEL / laut)
    blende = np.linspace(0, 1, int(0.012 * RATE))
    y[: len(blende)] *= blende
    y[-len(blende) :] *= blende[::-1]
    return np.concatenate([y, np.zeros(int(t.get("pause", 0) * RATE), dtype=np.float32)])


def schreibe(teile, ordner, ziel, *format):
    """Fügt die Teile zusammen und schreibt sie im Format der Endung (zusätzliche ffmpeg-Angaben in `format`); liefert die Dauer."""
    ton = np.concatenate([teil(t, ordner) for t in teile] + [np.zeros(int(NACHKLANG * RATE), dtype=np.float32)])
    ton *= min(1, 0.95 / abs(ton).max())
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(RATE), "-ac", "1", "-i", "-", *format, str(ziel)], input=ton.astype(np.float32).tobytes(), check=True)
    return len(ton) / RATE


if __name__ == "__main__":
    quelle, ziel = pathlib.Path(sys.argv[1]), sys.argv[2]
    print(f"{ziel}: {schreibe(json.loads(quelle.read_text()), quelle.parent, ziel):.1f} s")
