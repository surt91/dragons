"""Spike „Bemalte Teile“: gemalte Graustufen-Teile für den modularen Drachen erzeugen.

Aufruf (aus prototypen/spikes):
    python3 -I bemalte-teile/teile_generieren.py [name ...]

Alle Teile in Graustufen (Einfärbung später per Gradient-Map aus den Genen) auf grünem
Chroma-Key-Hintergrund, damit sie sich sauber freistellen lassen.
"""

import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

HIER = Path(__file__).resolve().parent
sys.path.insert(0, str(HIER.parent))
import openai_bild  # noqa: E402

STIL = (
    "Game art asset, hand-painted 2D in a warm storybook illustration style with soft painterly shading and crisp "
    "detail, lit from the top-left. Rendered entirely in neutral grayscale (no color at all, only shades of grey from "
    "near black to near white). Strict side view. Solid flat pure green (#00FF00) chroma-key background behind the "
    "object. No cast shadow, no text, no border."
)

TEILE = {
    "koerper": (
        "Texture strip for a modular 2D creature: a perfectly straight horizontal band of dragon skin with uniform "
        "thickness, running across the ENTIRE image width from the left edge to the right edge, like a section of a "
        "long dragon body seen from the side and unrolled straight. Upper 60 percent of the band: overlapping back "
        "scales getting slightly larger towards the top; lower 40 percent: smooth segmented belly plates as "
        "horizontal transverse bands. The band is about 40 percent of the image height and vertically centered. "
        "No head, no legs, no spikes, no ends visible."
    ),
    "kopf-kraeftig": (
        "A single dragon head in strict profile facing right: sturdy and powerful, heavy brow ridge, closed mouth with "
        "a hint of teeth, scaly skin, an expressive eye. The neck is cut off cleanly by a vertical line at the left. "
        "NO horns, no ears, no spikes on the head (they are added separately). Centered with generous margin."
    ),
    "kopf-schlank": (
        "A single dragon head in strict profile facing right: slender and elegant with a long narrow snout, closed "
        "mouth, smooth fine scales, an alert expressive eye. The neck is cut off cleanly by a vertical line at the "
        "left. NO horns, no crest, no spikes on the head (they are added separately). Centered with generous margin."
    ),
    "horn": (
        "A single dragon horn lying perfectly horizontally and straight: wide base at the left, tapering evenly to a "
        "sharp point at the right, with ridged growth rings and subtle grooves. It spans about 90 percent of the "
        "image width and is vertically centered."
    ),
    "membran": (
        "Seamless tileable texture of a thin leathery dragon wing membrane with fine branching veins and subtle "
        "wrinkles, filling the entire image edge to edge (no background visible, ignore the green background "
        "instruction for this one)."
    ),
    "stachel": (
        "A single dorsal dragon spike seen from the side: wide base at the bottom, curving slightly to the left "
        "towards a sharp tip at the top, with subtle ridges. Centered."
    ),
    "spaten": (
        "A single dragon tail tip shaped like a spade or arrowhead, seen from the side, pointing to the right; the "
        "tail is cut off by a vertical line at the left edge of the spade. Centered."
    ),
    "giftstachel": (
        "A single barbed venom stinger at the end of a dragon tail, seen from the side, pointing to the right, with "
        "two small barbs; the tail is cut off by a vertical line at the left. Centered."
    ),
}


def ausfuehren(name: str) -> str:
    ziel = HIER / "roh" / f"{name}.png"
    if ziel.exists():
        return f"{name}: übersprungen"
    try:
        openai_bild.generieren(f"{STIL} Subject: {TEILE[name]}", ziel)
    except Exception as fehler:  # noqa: BLE001 – Spike: Fehler melden, weitermachen
        return f"{name}: FEHLER {fehler}"
    return f"{name}: ok"


if __name__ == "__main__":
    auswahl = sys.argv[1:] or list(TEILE)
    with ThreadPoolExecutor(max_workers=4) as pool:
        for meldung in pool.map(ausfuehren, auswahl):
            print(meldung, flush=True)
