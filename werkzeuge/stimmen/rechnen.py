"""Läuft auf dem Rechenserver (gestartet von stimmen.sh): entwirft Vorlagen oder spricht Aufnahmen mit Qwen3-TTS.

rechnen.py entwuerfe|aufnahmen <teil>/<teile>   – liest auftrag.json und stimmen.json, schreibt nach aus/
"""
import functools
import glob
import json
import os
import subprocess
import sys
import time

import soundfile as sf
import torch
from qwen_tts import Qwen3TTSModel

from schluss import ABGESCHNITTEN, ohne_stille, schlusspegel

VERSUCHE = 4  # so oft wird eine Aufnahme gesprochen, bis ihr Ende ausklingt

was, teil = sys.argv[1], [int(x) for x in sys.argv[2].split("/")]
auftrag = json.load(open("auftrag.json"))
stimmen = json.load(open("stimmen.json"))
entwuerfe = {e["name"]: e for e in auftrag.get("entwuerfe", [])}
# Lange Texte zuerst, reihum verteilt: So werden die Prozesse etwa gleichzeitig fertig.
liste = sorted(auftrag.get(was, []), key=lambda a: -len(a["text"]))[teil[0]::teil[1]]
if not liste:
    sys.exit()

KARTE = os.environ.get("CUDA_VISIBLE_DEVICES") != ""  # stimmen.sh --karte; sonst rechnet die CPU
GRUPPE, ZEICHEN = (8, 800) if KARTE else (1, 0)  # so viele Aufnahmen einer Stimme, zusammen höchstens so lang, spricht das Modell auf einmal


def belege(megabyte=5200, minuten=30):
    """Belegt den Speicher, sobald der Bildserver ihn hergibt (zwischen zwei Bildern); torch behält ihn dann für das Modell.

    Bis dahin nur nvidia-smi fragen: Auf der vollen Karte scheitert schon die Anmeldung bei CUDA, und zwar endgültig.
    """
    ende = time.time() + 60 * minuten
    open("wartet", "w").close()  # solange es sie gibt, bittet stimmen.sh den Bildserver um Platz
    while int(subprocess.check_output(["nvidia-smi", "--query-gpu=memory.free", "--format=csv,noheader,nounits"]).split()[0]) < megabyte + 1600:  # CUDA selbst braucht auch Platz
        if time.time() > ende:
            sys.exit("Der Bildserver gibt keinen Grafikspeicher frei")
        time.sleep(0.2)
    torch.empty(megabyte * 2**20, dtype=torch.uint8, device="cuda:0")
    os.remove("wartet")
    print("FREI: Grafikspeicher belegt", flush=True)


if KARTE:
    belege()
modell = {"entwuerfe": "VoiceDesign", "aufnahmen": "Base"}[was]
pfad = glob.glob(f"{os.environ['HF_HUB_CACHE']}/models--Qwen--Qwen3-TTS-12Hz-1.7B-{modell}/snapshots/*")[0]
m = Qwen3TTSModel.from_pretrained(pfad, device_map="cuda:0" if KARTE else "cpu", dtype=torch.bfloat16)


def entwirf(a):
    seed = a.get("seed", 1)
    torch.manual_seed(seed)
    w, rate = m.generate_voice_design(text=a["text"], language="German", instruct=a["beschreibung"])
    sf.write(f"aus/{a['name']}.wav", w[0], rate)
    return len(w[0]) / rate


def vorlage(s):
    ref, text = (f"aus/{s}.wav", entwuerfe[s]["text"]) if s in entwuerfe else (f"vorlagen/{s}.flac", stimmen[s]["text"])
    klang, r = sf.read(ref, dtype="float32")
    return m.create_voice_clone_prompt(ref_audio=(ohne_stille(klang, r), r), ref_text=text)


def sprich(gruppe, seed, klon):
    """Spricht Aufnahmen einer Stimme; was abgeschnitten endet, mit neuem Seed noch einmal, das Beste bleibt.

    Gesprochen sind es rund ein Tonstück je Zeichen. Die Grenze beendet den seltenen Lauf, der kein Ende findet und die
    ganze Gruppe aufhält; er gilt dann als abgeschnitten.
    """
    beste, offen, sekunden = {}, gruppe, 0
    for versuch in range(VERSUCHE):
        torch.manual_seed(seed + 100 * versuch)
        grenze = 60 + 2 * max(len(a["text"]) for a in offen)
        w, rate = m.generate_voice_clone(text=[a["text"] for a in offen], language=["German"] * len(offen), voice_clone_prompt=klon, max_new_tokens=grenze)
        for a, ton in zip(offen, w):
            schluss = schlusspegel(ton, rate) if len(ton) / rate < 0.95 * grenze / 12.5 else 0  # 12,5 Tonstücke je Sekunde
            if a["name"] not in beste or schluss < beste[a["name"]][0]:
                beste[a["name"]] = (schluss, seed + 100 * versuch, ton)
        offen = [a for a in offen if beste[a["name"]][0] > ABGESCHNITTEN]
        if not offen:
            break
    for name, (_, s, ton) in beste.items():
        sf.write(f"aus/{name}.wav", ton, rate)
        with open(f"aus/{name}.seed", "w") as f:  # zuletzt: Damit gilt die Aufnahme als fertig
            f.write(str(s))
        sekunden += len(ton) / rate
    return sekunden


def sprich_geteilt(gruppe, seed, klon):
    """Wie `sprich`; reicht der Grafikspeicher neben dem Bildserver nicht, in zwei Hälften."""
    try:
        return sprich(gruppe, seed, klon)
    except torch.OutOfMemoryError:
        if len(gruppe) == 1:
            raise
    halb = len(gruppe) // 2
    return sprich_geteilt(gruppe[:halb], seed, klon) + sprich_geteilt(gruppe[halb:], seed, klon)


if was == "entwuerfe":
    arbeit = [([a], lambda a=a: entwirf(a)) for a in liste]
else:
    # Gruppen gleicher Stimme und gleichen Seeds, ähnlich lang (die Gruppe rechnet so lange wie ihr längster Text)
    faecher = {}
    for a in liste:
        if os.path.exists(f"aus/{a['name']}.seed"):
            continue  # aus einem abgebrochenen Versuch
        faecher.setdefault((a["stimme"], a.get("seed", 1)), []).append(a)
    klon, arbeit = functools.cache(vorlage), []
    for (s, seed), fach in faecher.items():
        while fach:  # der längste Text steht vorn und bestimmt den Platz
            n = max(1, min(GRUPPE, ZEICHEN // len(fach[0]["text"])))
            gruppe, fach = fach[:n], fach[n:]
            arbeit.append((gruppe, lambda g=gruppe, s=s, seed=seed: sprich_geteilt(g, seed, klon(s))))
for gruppe, tu in arbeit:
    beginn = time.time()
    sekunden = tu()
    print(f"FERTIG {', '.join(a['name'] for a in gruppe)}: {sekunden:.1f} s Ton in {time.time() - beginn:.0f} s", flush=True)
