"""Das Raumbild der Boxansicht in ein Druckbild übertragen (Hintergrund für die Aufnahmen des Spikes).

Die Box der App (packages/app/src/raeume/bilder/box/box-stall.webp, nur gelesen) wird als Bearbeitung in den Stil
umgezeichnet; Raum, Blickwinkel und Gegenstände bleiben, nur die Technik wechselt. Ergebnis: grund/box-<ordner>.webp.

Aufruf (aus dem Projektwurzelverzeichnis; erzeugt lokal über ComfyUI):
    python3 -I prototypen/spikes/papierdrache/grund_umzeichnen.py <stil> <ordner> [--seed=2] [--neu]
    z. B. … grund_umzeichnen.py papier-federaquarell federaquarell
Seed 1 lieferte in allen Stilen eine Niete (siehe werkzeuge/stile/README.md), deshalb ist Seed 2 voreingestellt.
"""

from __future__ import annotations

import json
import sys
import tempfile
from pathlib import Path

from PIL import Image

HIER = Path(__file__).resolve().parent
WURZEL = HIER.parents[2]
sys.path.insert(0, str(WURZEL / "werkzeuge" / "stile"))
sys.path.insert(0, str(WURZEL / "werkzeuge" / "comfyui"))
import qwen  # noqa: E402
from proben import UMZEICHNEN  # noqa: E402
from stile import STILE  # noqa: E402

QUELLE = WURZEL / "packages" / "app" / "src" / "raeume" / "bilder" / "box" / "box-stall.webp"
BREITE, HOEHE = 1664, 928     # Arbeitsgröße des Modells; das Ergebnis wird auf die Größe der Vorlage gestreckt


def main() -> None:
    argumente = [a for a in sys.argv[1:] if not a.startswith("--")]
    if len(argumente) != 2:
        raise SystemExit(__doc__)
    stil, ordner = argumente
    seed = int(next((a.split("=", 1)[1] for a in sys.argv if a.startswith("--seed=")), 2))
    ziel = HIER / "grund" / f"box-{ordner}.webp"
    if ziel.exists() and "--neu" not in sys.argv:
        print(f"{ziel.relative_to(HIER)} ist vorhanden (--neu überschreibt)")
        return
    vorlage = Image.open(QUELLE).convert("RGB")
    referenz = Path(tempfile.gettempdir()) / "papierdrache-box-referenz.png"
    vorlage.save(referenz)
    roh = Path(tempfile.gettempdir()) / f"papierdrache-box-{ordner}-s{seed}.png"
    text = UMZEICHNEN.format(stil=STILE[stil].szene)
    dauer = qwen.erzeugen(text, roh, breite=BREITE, hoehe=HOEHE, seed=seed, turbo=True, referenzen=[referenz])
    Image.open(roh).convert("RGB").resize(vorlage.size, Image.LANCZOS).save(ziel, quality=88, method=6)
    meta = {"stil": stil, "seed": seed, "vorlage": str(QUELLE.relative_to(WURZEL)), "modell": qwen.MODELL_TURBO,
            "prompt": text, "dauer": round(dauer, 1)}
    ziel.with_suffix(".json").write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n")
    print(f"{ziel.relative_to(HIER)}: {dauer:.1f} s", flush=True)


if __name__ == "__main__":
    main()
