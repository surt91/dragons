"""Läuft auf dem Rechenserver (gestartet von stimmen.sh): hört die Aufnahmen mit Whisper ab und misst Tempo und Tonhöhe.

Schreibt aus/pruefung.json: je Aufnahme Wortfehler, verstandener Text, Silben je Sekunde, Grundton und Wortzeiten (für
den Schnitt). Kommt ohne torch aus: Whisper und torch stürzen im selben Prozess ab.
"""
import glob
import json
import os
import re

import jiwer
import librosa
import numpy as np
from faster_whisper import WhisperModel

auftrag = json.load(open("auftrag.json"))
hoerer = WhisperModel(glob.glob(f"{os.environ['HF_HUB_CACHE']}/models--Systran--faster-whisper-medium/snapshots/*")[0], device="cpu", compute_type="int8", cpu_threads=10)


def glatt(s):
    return re.sub(r"\s+", " ", re.sub(r"[^\wäöüß ]", " ", s.lower().replace("-", " "))).strip()


def grundton(y):
    """Median des Grundtons in Hz über Autokorrelation (librosa.yin stürzt in dieser Umgebung ab)."""
    laut, werte = 0.15 * np.sqrt((y**2).mean()), []
    for i in range(0, len(y) - 1024, 256):
        x = y[i : i + 1024]
        if np.sqrt((x**2).mean()) < laut:
            continue
        x = (x - x.mean()) * np.hanning(1024)
        a = np.fft.irfft(abs(np.fft.rfft(x, 2048)) ** 2)[:320]
        k = 40 + int(a[40:].argmax())
        if a[k] > 0.4 * a[0]:
            werte.append(16000 / k)
    return float(np.median(werte)) if werte else 0.0


ergebnis = {}
for a in auftrag.get("entwuerfe", []) + auftrag.get("aufnahmen", []):
    y, _ = librosa.load(f"aus/{a['name']}.wav", sr=16000, mono=True)
    worte = [w for s in hoerer.transcribe(y, language="de", word_timestamps=True)[0] for w in s.words]
    gehoert, dauer = "".join(w.word for w in worte).strip(), len(y) / 16000
    e = ergebnis[a["name"]] = {
        "wortfehler": round(100 * jiwer.wer(glatt(a["text"]), glatt(gehoert)), 1),
        "silben_je_s": round(len(re.findall("[aeiouyäöü]+", a["text"].lower())) / dauer, 1),
        "grundton": round(grundton(y)),
        "dauer": round(dauer, 1),
        "gehoert": gehoert,
        "worte": [[round(w.start, 2), round(w.end, 2), w.word.strip()] for w in worte],
    }
    print(f"{a['name']:28} {e['dauer']:5.1f} s  Wortfehler {e['wortfehler']:4.1f} %  {e['silben_je_s']} Silben/s  {e['grundton']} Hz" + (f"\n    gehört: {gehoert}" if e["wortfehler"] else ""), flush=True)
json.dump(ergebnis, open("aus/pruefung.json", "w"), ensure_ascii=False, indent=1)
