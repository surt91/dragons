#!/usr/bin/env python3
"""Rohbilder für den Skelett-Teilesatz (Grauschwinge) über den Bildserver (Qwen-Image, ComfyUI).

Vorbild ist das ausgestellte Skelett der Wächterhalle (`packages/app/src/raeume/bilder/waechterhalle/halle-skelett.webp`,
Q8 der Taskliste Proben-Feinschliff, Auftraggeber 2026-12-08): offener Brustkorb aus einzelnen Rippen ohne Bauchpanzer,
Wirbelsäule mit Dornfortsätzen, massiger Schädel mit großer Augenhöhle, Zahnreihe und zwei langen, gerade nach hinten
gerichteten Hörnern. Die Flügel brauchen kein Bild (ohne Haut: nur Arm- und Fingerknochen aus `skelett-glied`).

Aufträge sind Daten (`AUFTRAEGE`). Je Auftrag entstehen unter `werkzeuge/teile/roh/skelett/` (außerhalb von Git) das
Rohbild `<name>-s<seed>.png`, für Grün-Key-Aufträge das Schlüsselbild `<name>-s<seed>-key.png` (Elfenbein auf Papier
lässt sich nicht über Weiß freistellen) und die Herkunft `<name>-s<seed>.json`. Welcher Seed geliefert wird, steht in
`skelett_aufbereiten.py` (`GEWAEHLT`).

    python3 -I werkzeuge/teile/skelett_erzeugen.py [name …] [--seeds=1,2,3]
"""

from __future__ import annotations

import json
import sys
import time
from dataclasses import dataclass
from pathlib import Path

HIER = Path(__file__).resolve().parent
WURZEL = HIER.parents[1]
sys.path.insert(0, str(WURZEL / "werkzeuge" / "raeume"))
sys.path.insert(0, str(WURZEL / "werkzeuge" / "comfyui"))
import freistellen as fs  # noqa: E402
import qwen  # noqa: E402

ROH = HIER / "roh" / "skelett"
EINGANG = WURZEL / "input"

STIL = ("Fine pen-and-ink scientific illustration in black and grey on plain white paper, detailed crosshatching, "
        "clean dark outlines, bones in pale ivory white, no colour, no text, no frame, no shadow on the ground.")


@dataclass(frozen=True)
class Auftrag:
    beschreibung: str
    groesse: tuple[int, int]
    #: Bearbeitung eines vorhandenen Bilds (Lage und Umriss bleiben), sonst Text zu Bild.
    referenz: Path | None = None
    #: Was der Grün-Key freistellt (None: Weiß-Freistellen in skelett_aufbereiten.py).
    key: str | None = None


AUFTRAEGE: dict[str, Auftrag] = {
    # Körperstreifen, kachelt waagrecht: oben die Wirbelsäule mit Dornfortsätzen, darunter einzelne Rippen, die frei
    # nach unten hängen (offen, kein Brustbein, keine Bauchplatten). Kopf rechts, Schwanz links.
    "koerper": Auftrag(
        "A long horizontal side view of the spine and rib cage of a dragon skeleton, filling the whole width of the "
        "image edge to edge and continuing beyond both edges: along the top a straight row of identical vertebrae, "
        "each with a tall, narrow spinous process leaning slightly to the left; from every vertebra one long, thin, "
        "separate rib curves down and slightly to the left and ends freely near the bottom edge. About twelve evenly "
        "spaced ribs, all the same shape, with wide open gaps of plain white paper between them. No breastbone, no "
        "belly plates, no legs, no skull, no wings. " + STIL,
        (1664, 640), key="the spine and the separate ribs"),
    # Schädel, deckungsgleich zu kopf-schlank: Bearbeitung des bisherigen Rohbilds, Kiefer und Schnauze bleiben liegen.
    "kopf": Auftrag(
        "Redraw this dragon skull as a massive, heavy skull in exactly the same position, size and view, snout to the "
        "right: a broader, deeper cranium, a very large round eye socket, a full row of sharp teeth in both jaws, and "
        "exactly two long, straight horns that point straight back to the left from the top of the skull, parallel "
        "and close together. Remove all other spikes and the small spines. Keep the neck vertebrae at the lower left "
        "and keep the jaw line and the snout tip where they are. " + STIL,
        (1408, 856), referenz=EINGANG / "skelett-kopf.jpg"),
    # PROTOTYP (Variantenvergleich Skelett-Beine): ein schlanker Röhrenknochen, waagrecht, mit Gelenkköpfen an beiden
    # Enden; wird je Beinabschnitt (Oberschenkel, Unterschenkel, Mittelfuß) zwischen die Gelenke gespannt.
    "knochen": Auftrag(
        "A single long, slender limb bone of a dragon skeleton lying perfectly horizontal in the middle of the image, "
        "side view, like a thigh bone: a thin straight shaft and a rounded, knobby joint head at each end, the left "
        "end a ball-shaped head, the right end two rounded knuckles. The bone spans almost the whole width of the "
        "image with a little white paper left at both ends; plain white background, only this one bone. " + STIL,
        (1536, 512), key="the bone"),
}


def _mit_wiederholung(aufruf, name: str) -> None:
    for versuch in range(4):
        try:
            aufruf()
            return
        except Exception as fehler:  # noqa: BLE001 – GPU geteilt: Zeitüberschreitungen wiederholen
            print(f"  {name}: Versuch {versuch + 1}: {fehler}", flush=True)
            time.sleep(15)
    raise SystemExit("Bildserver antwortet nicht – abgebrochen")


def erzeugen(name: str, seed: int) -> None:
    a = AUFTRAEGE[name]
    roh = ROH / f"{name}-s{seed}.png"
    if not roh.exists():
        refs = [a.referenz] if a.referenz else None
        _mit_wiederholung(lambda: qwen.erzeugen(a.beschreibung, roh, breite=a.groesse[0], hoehe=a.groesse[1], seed=seed,
                                                turbo=True, referenzen=refs), roh.name)
    herkunft = {"teil": name, "seed": seed, "groesse": list(a.groesse), "modell": qwen.MODELL_TURBO,
                "prompt": a.beschreibung, "referenz": str(a.referenz.relative_to(WURZEL)) if a.referenz else None,
                "werkzeug": "werkzeuge/teile/skelett_erzeugen.py"}
    if a.key:
        herkunft["freistellen"] = fs.key_erzeugen(roh, ROH / f"{name}-s{seed}-key.png", a.key, wer="they are")
    (ROH / f"{name}-s{seed}.json").write_text(json.dumps(herkunft, ensure_ascii=False, indent=2) + "\n")
    print(f"{name} s{seed}: {roh}", flush=True)


def main() -> None:
    args = [x for x in sys.argv[1:] if not x.startswith("--")]
    seeds = [1, 2, 3]
    for x in sys.argv[1:]:
        if x.startswith("--seeds="):
            seeds = [int(s) for s in x.split("=", 1)[1].split(",")]
    ROH.mkdir(parents=True, exist_ok=True)
    for name in args or list(AUFTRAEGE):
        for seed in seeds:
            erzeugen(name, seed)


if __name__ == "__main__":
    main()
