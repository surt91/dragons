#!/usr/bin/env python3
"""Erzeugt Kandidaten für die Soundeffekte aus klaenge.json über den Bildserver (ComfyUI, Stable Audio 3).

    python3 werkzeuge/klaenge/erzeugen.py [--seeds 1,2,3,4] [--nur id,id]   Kandidaten erzeugen und schneiden
    python3 werkzeuge/klaenge/erzeugen.py --liefern [--nur id,id]           die gewählten (Feld „seeds“) ins Spiel legen

Rohfassungen: input/klaenge/roh/<id>-<seed>.flac, geschnitten: input/klaenge/geschnitten/<id>-<seed>.wav (beides außerhalb
von Git). Vorhandene Rohfassungen werden nicht neu erzeugt. Verfahren und Fallen: README.md.
"""
import argparse
import array
import json
import math
import os
import pathlib
import subprocess
import time
import urllib.parse
import urllib.request

HIER = pathlib.Path(__file__).resolve().parent
WURZEL = HIER.parents[1]
SPIEL = WURZEL / "packages/app/src/klaenge"
ROH, GESCHNITTEN = WURZEL / "input/klaenge/roh", WURZEL / "input/klaenge/geschnitten"
RATE = 48000


def adresse():
    if "COMFY_URL" in os.environ:
        return os.environ["COMFY_URL"].rstrip("/")
    for zeile in (WURZEL / ".env").read_text().splitlines():
        if zeile.startswith("COMFY_URL="):
            return zeile.split("=", 1)[1].strip().strip("'\"").rstrip("/")
    raise SystemExit("COMFY_URL fehlt (.env)")


def hole(pfad, daten=None):
    anfrage = urllib.request.Request(adresse() + pfad, data=json.dumps(daten).encode() if daten else None, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(anfrage, timeout=60) as r:
        return r.read()


def ablauf(katalog, k, seed):
    """Wie die mitgelieferte ComfyUI-Vorlage für Stable Audio 3: 8 Schritte, cfg 1, lcm/simple."""
    return {
        "1": {"class_type": "CheckpointLoaderSimple", "inputs": {"ckpt_name": katalog["modell"]}},
        "2": {"class_type": "CLIPLoader", "inputs": {"clip_name": katalog["textkodierer"], "type": "stable_audio"}},
        "3": {"class_type": "CLIPTextEncode", "inputs": {"clip": ["2", 0], "text": k["prompt"]}},
        "4": {"class_type": "CLIPTextEncode", "inputs": {"clip": ["2", 0], "text": ""}},
        "5": {"class_type": "EmptyLatentAudio", "inputs": {"seconds": k["sekunden"], "batch_size": 1}},
        "6": {"class_type": "KSampler", "inputs": {"model": ["1", 0], "positive": ["3", 0], "negative": ["4", 0], "latent_image": ["5", 0], "seed": seed, "steps": 8, "cfg": 1, "sampler_name": "lcm", "scheduler": "simple", "denoise": 1}},
        "7": {"class_type": "VAEDecodeAudio", "inputs": {"samples": ["6", 0], "vae": ["1", 2]}},
        "8": {"class_type": "PreviewAudio", "inputs": {"audio": ["7", 0]}},
    }


def erzeuge(katalog, k, seed, ziel):
    nr = json.loads(hole("/prompt", {"prompt": ablauf(katalog, k, seed)}))["prompt_id"]
    for _ in range(600):
        stand = json.loads(hole(f"/history/{nr}")).get(nr)
        if stand:
            if stand["status"]["status_str"] != "success":
                raise SystemExit(f"{ziel.stem}: {json.dumps(stand['status'])[:600]}")
            a = stand["outputs"]["8"]["audio"][0]
            ziel.write_bytes(hole("/view?" + urllib.parse.urlencode(a)))
            return
        time.sleep(0.5)
    raise SystemExit(f"{ziel.stem}: keine Antwort")


def lies(datei):
    roh = subprocess.run(["ffmpeg", "-v", "error", "-i", datei, "-af", "highpass=f=30", "-ac", "1", "-ar", str(RATE), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return array.array("f", roh)


def huelle(x, fenster=480):
    return [math.sqrt(sum(v * v for v in x[i:i + fenster]) / fenster) for i in range(0, max(1, len(x) - fenster), fenster)]


def schnitt(x, art):
    """Schneidet Stille vorn und hinten weg; bei „einzel“ endet der Ausschnitt vor einem zweiten Ereignis."""
    if art == "schleife":
        # Anfang weich über das Ende legen: nahtlose Schleife
        n = int(0.8 * RATE)
        x = x[int(0.3 * RATE):len(x) - int(0.3 * RATE)]
        kern = x[n:]
        for i in range(n):
            a = i / n
            kern[len(kern) - n + i] = kern[len(kern) - n + i] * math.cos(a * math.pi / 2) + x[i] * math.sin(a * math.pi / 2)
        return kern, 1
    # Ganz am Ende setzt das Modell oft schon zum nächsten Geräusch an
    h = huelle(x[:len(x) - int(0.2 * RATE)])
    spitze = max(h) or 1
    an = next(i for i, v in enumerate(h) if v > spitze * 0.06)
    gipfel = h.index(spitze)
    ende, ereignisse, tal = len(h), 1, spitze
    for i in range(gipfel, len(h)):
        tal = min(tal, h[i])
        if h[i] > spitze * 0.3 and tal < spitze * 0.1:
            ereignisse += 1
            if art == "einzel":
                ende = h.index(tal, gipfel)
                break
            tal = h[i]
    while ende > gipfel + 1 and h[ende - 1] < spitze * 0.02:
        ende -= 1
    y = x[max(0, an * 480 - 240):ende * 480]
    aus = min(len(y) // 3, int((0.5 if art == "lang" else 0.08) * RATE))
    for i in range(aus):
        y[len(y) - 1 - i] *= i / aus
    for i in range(min(96, len(y))):
        y[i] *= i / 96
    return y, ereignisse


def schreibe(x, ziel):
    g = 0.89 / (max(abs(v) for v in x) or 1)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(RATE), "-ac", "1", "-i", "-", ziel], input=array.array("f", (v * g for v in x)).tobytes(), check=True)


def liefere(namen, klaenge):
    SPIEL.mkdir(exist_ok=True)
    for name in namen:
        for alt in SPIEL.glob(f"{name}-*.opus"):
            alt.unlink()
        for seed in klaenge[name]["seeds"]:
            ziel = SPIEL / f"{name}-{seed}.opus"
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", GESCHNITTEN / f"{name}-{seed}.wav", "-c:a", "libopus", "-b:a", "48k", "-map_metadata", "-1", ziel], check=True)
            print(f"{ziel.name}: {ziel.stat().st_size / 1024:.0f} KB")


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--seeds", default="1,2,3,4")
    p.add_argument("--nur")
    p.add_argument("--liefern", action="store_true")
    a = p.parse_args()
    katalog = json.loads((HIER / "klaenge.json").read_text())
    namen = a.nur.split(",") if a.nur else list(katalog["klaenge"])
    if a.liefern:
        return liefere(namen, katalog["klaenge"])
    ROH.mkdir(parents=True, exist_ok=True)
    GESCHNITTEN.mkdir(parents=True, exist_ok=True)
    for name in namen:
        k = katalog["klaenge"][name]
        for seed in map(int, a.seeds.split(",")):
            roh = ROH / f"{name}-{seed}.flac"
            if not roh.exists():
                erzeuge(katalog, k, seed, roh)
            x = lies(roh)
            y, ereignisse = schnitt(x, k["art"])
            schreibe(y, GESCHNITTEN / f"{name}-{seed}.wav")
            print(f"{name}-{seed}: roh {len(x) / RATE:.2f} s, geschnitten {len(y) / RATE:.2f} s, Spitze roh {max(map(abs, x)):.2f}{'' if ereignisse == 1 else f', {ereignisse} Ereignisse'}", flush=True)


if __name__ == "__main__":
    main()
