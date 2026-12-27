"""Läuft auf dem Rechenserver (gestartet von stimmen.sh): entwirft Vorlagen oder spricht Aufnahmen mit Qwen3-TTS.

rechnen.py entwuerfe|aufnahmen <teil>/<teile>   – liest auftrag.json und stimmen.json, schreibt nach aus/
"""
import glob
import json
import os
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

modell = {"entwuerfe": "VoiceDesign", "aufnahmen": "Base"}[was]
pfad = glob.glob(f"{os.environ['HF_HUB_CACHE']}/models--Qwen--Qwen3-TTS-12Hz-1.7B-{modell}/snapshots/*")[0]
m = Qwen3TTSModel.from_pretrained(pfad, device_map="cpu", dtype=torch.bfloat16)
for a in liste:
    beginn = time.time()
    seed = a.get("seed", 1)
    if was == "entwuerfe":
        torch.manual_seed(seed)
        w, rate = m.generate_voice_design(text=a["text"], language="German", instruct=a["beschreibung"])
        ton = w[0]
    else:
        s = a["stimme"]
        ref, text = (f"aus/{s}.wav", entwuerfe[s]["text"]) if s in entwuerfe else (f"vorlagen/{s}.flac", stimmen[s]["text"])
        klang, r = sf.read(ref, dtype="float32")
        vorlage, bester = (ohne_stille(klang, r), r), None
        for versuch in range(VERSUCHE):
            versuchsseed = seed + 100 * versuch
            torch.manual_seed(versuchsseed)
            w, rate = m.generate_voice_clone(text=a["text"], language="German", ref_audio=vorlage, ref_text=text)
            schluss = schlusspegel(w[0], rate)
            if bester is None or schluss < bester[0]:
                bester = (schluss, versuchsseed, w[0])
            if schluss <= ABGESCHNITTEN:
                break
        _, seed, ton = bester
        with open(f"aus/{a['name']}.seed", "w") as f:
            f.write(str(seed))
    sf.write(f"aus/{a['name']}.wav", ton, rate)
    print(f"FERTIG {a['name']}: {len(ton) / rate:.1f} s Ton in {time.time() - beginn:.0f} s, Seed {seed}", flush=True)
