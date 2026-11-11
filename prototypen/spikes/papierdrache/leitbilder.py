"""Leitbilder für die Überarbeitung von Himmelsdrache und Lindwurm, im gewählten Druckbild (Stil 5c).

Die Bilder sind Entwurfsziele, keine Spielgrafik: Sie zeigen, wie die Art als Gliederfigur aus Papier aussehen
soll (Proportionen, Schwung, Panzerung), und zugleich, wie ein Drache in kolorierter Federzeichnung wirkt. Der
Drache im Spiel entsteht weiter aus Genen und Teilen; die Entwürfe in entwuerfe.ts nähern sich diesen Bildern.

Aufruf (aus dem Projektwurzelverzeichnis; erzeugt lokal über ComfyUI, siehe werkzeuge/comfyui/README.md):
    python3 -I prototypen/spikes/papierdrache/leitbilder.py [name,…] [--seeds=1,2] [--neu]
Ergebnis: leitbilder/<name>-s<seed>.webp mit JSON daneben (Prompt, Seed, Modell).
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

from PIL import Image

HIER = Path(__file__).resolve().parent
WURZEL = HIER.parents[2]
sys.path.insert(0, str(WURZEL / "werkzeuge" / "stile"))
sys.path.insert(0, str(WURZEL / "werkzeuge" / "comfyui"))
import qwen  # noqa: E402
from stile import STILE  # noqa: E402

STIL = STILE["papier-federaquarell"]
ZIEL = HIER / "leitbilder"
BREITE, HOEHE = 1664, 928

BLATT = ("The whole dragon is visible from snout to tail tip, centred, in strict side view facing right, on a plain "
         "sheet of cream paper with a soft drop shadow under the parts. Nothing else in the picture, no text.")

ARTEN = {
    "himmelsdrache": (
        "A sky dragon that floats without wings: an extremely long, slender and graceful serpentine body, thin like "
        "a ribbon in the wind, winding in three sweeping S-curves and tapering evenly from the chest to the tail "
        "tip. Pearly pale-blue scales with a faint iridescent shimmer and a narrow cream belly band. A fine, flowing "
        "white mane runs along the whole spine. Four short, delicate legs with small claws are drawn up under the "
        "body. A small, elegant head held high on a curved neck, with pale branching antlers, two very long trailing "
        "whiskers and bright blue eyes. The thin tail ends in a soft white tuft."),
    "lindwurm": (
        "A lindworm, a heavy wingless earth dragon shaped like a giant armoured snake with only two legs: a very "
        "long, thick, muscular snake body with large overlapping earth-brown armour plates along the back, each "
        "plate clearly drawn, small pebble-like scales on the flanks and a broad cream plated belly. It has exactly "
        "one pair of legs: two short, powerful forelegs with strong dark claws directly behind the neck, which "
        "raise the chest off the ground. Behind them the body has no legs at all and lies on the ground like a "
        "snake, undulating in two humps like a sea serpent and tapering to a pointed tail tip that curls upward. A broad, blunt, heavy "
        "head with a strong jaw, small amber eyes and two short stubby horns."),
}


def prompt(art: str) -> str:
    return " ".join([STIL.objekt, ARTEN[art], STIL.drache, BLATT])


def main() -> None:
    namen = next((a.split(",") for a in sys.argv[1:] if not a.startswith("--")), list(ARTEN))
    seeds = next(([int(x) for x in a.split("=", 1)[1].split(",")] for a in sys.argv if a.startswith("--seeds=")), [1, 2])
    ZIEL.mkdir(exist_ok=True)
    for art in namen:
        for seed in seeds:
            ziel = ZIEL / f"{art}-s{seed}.webp"
            if ziel.exists() and "--neu" not in sys.argv:
                continue
            roh = ziel.with_suffix(".png")
            text = prompt(art)
            dauer = qwen.erzeugen(text, roh, breite=BREITE, hoehe=HOEHE, seed=seed, turbo=True)
            Image.open(roh).convert("RGB").save(ziel, quality=88, method=6)
            roh.unlink()
            meta = {"stil": STIL.kennung, "art": art, "seed": seed, "breite": BREITE, "hoehe": HOEHE,
                    "modell": qwen.MODELL_TURBO, "prompt": text, "dauer": round(dauer, 1)}
            ziel.with_suffix(".json").write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n")
            print(f"{ziel.relative_to(HIER)}: {dauer:.1f} s", flush=True)


if __name__ == "__main__":
    main()
