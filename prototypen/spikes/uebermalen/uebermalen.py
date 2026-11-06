"""Spike „Übermalen“: prozedurale Vorlagen mit gpt-image-2 im Stil C übermalen lassen.

Aufruf (aus prototypen/spikes):
    ./aufnehmen.sh ... (Vorlagen rendern, siehe README)
    python3 -I uebermalen/uebermalen.py [name ...]

Erzeugt ergebnisse/<name>.png aus vorlagen/<name>.png. Vorhandene Ergebnisse werden übersprungen.
"""

import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

HIER = Path(__file__).resolve().parent
sys.path.insert(0, str(HIER.parent))
import openai_bild  # noqa: E402

STIL_REFERENZ = HIER.parents[1] / "grafikproben" / "genai" / "roh" / "c-glutdrache.png"

AUFTRAG = (
    "Repaint this reference image as a finished hand-painted 2D game illustration in a warm storybook style: "
    "soft painterly shading, richly detailed scales, subtle rim light, natural organic anatomy. "
    "Treat the reference as a strict layout: keep exactly the same pose, silhouette, proportions and framing; "
    "the same number of legs and toes; the same wing shape and finger count; the same horn shape, length, "
    "curvature and count; the same neck and tail length and curve; the same tail tip; the same back spikes. "
    "Keep the color scheme: body, belly, wing membrane, horn and eye colors exactly as in the reference, and keep "
    "the pattern (spots or stripes) in the same places. Do not add or remove any body parts, no fire, no extra horns. "
    "Strict side view. Plain flat light grey background (#ECE9E4), no ground, no shadow, no text."
)
MIT_REFERENZ = (
    "The first image is the layout reference (shape, proportions, colors, pattern). The second image is ONLY a "
    "reference for painting technique and level of detail: do not copy its shape, pose, horns, wings or colors. "
)

AUFGABEN = {name: ([name], AUFTRAG) for name in
            ["g0", "g1", "g2", "g3", "g4", "g5", "hybrid", "glutdrache", "wyvern", "lindwurm", "himmelsdrache"]}
AUFGABEN["g0-stilref"] = (["g0", "STIL"], MIT_REFERENZ + AUFTRAG)
AUFGABEN["g4-stilref"] = (["g4", "STIL"], MIT_REFERENZ + AUFTRAG)

# Freiere Variante: Vorlage nur für Pose, Proportionen, Farben und Muster – mehr Malqualität, weniger Treue
FREI = (
    "Use the reference image as a guide for pose, body plan, proportions, horn shape, colors and pattern placement, "
    "and repaint it as a richly detailed, high-end hand-painted fantasy illustration for a game: realistic anatomy and "
    "musculature, intricate individual scales and belly plates, translucent wing membranes with veins, dramatic but "
    "soft lighting, painterly brushwork. Keep the same number of legs, wings and horns, the same tail tip and the same "
    "overall silhouette and colors so the individual stays recognizable. Strict side view, plain flat light grey "
    "background (#ECE9E4), no ground, no shadow, no text."
)
for _name in ["g0", "g4", "hybrid"]:
    AUFGABEN[f"{_name}-frei"] = ([_name], FREI)


def ausfuehren(name: str) -> str:
    ziel = HIER / "ergebnisse" / f"{name}.png"
    if ziel.exists():
        return f"{name}: übersprungen"
    quellen, prompt = AUFGABEN[name]
    bilder = [STIL_REFERENZ if q == "STIL" else HIER / "vorlagen" / f"{q}.png" for q in quellen]
    try:
        meta = openai_bild.bearbeiten(bilder, prompt, ziel)
    except Exception as fehler:  # noqa: BLE001 – Spike: Fehler melden, weitermachen
        return f"{name}: FEHLER {fehler}"
    return f"{name}: ok (input_fidelity={meta.get('input_fidelity', '–')})"


if __name__ == "__main__":
    auswahl = sys.argv[1:] or list(AUFGABEN)
    with ThreadPoolExecutor(max_workers=5) as pool:
        for meldung in pool.map(ausfuehren, auswahl):
            print(meldung, flush=True)
