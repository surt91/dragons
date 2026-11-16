"""Teilebibliothek für die Spielgrafik mit Qwen-Image 2.1 erzeugen (ADR 0005).

Alle Teile in Graustufen (eingefärbt wird im Spiel per Farbverlauf aus den Genen), strenge Seitenansicht,
Licht von oben links. Sprites und Streifen mit transparentem Hintergrund, Flächentexturen deckend.

Stil: der Satz `teile` des gewählten Stils aus werkzeuge/stile/stile.py (ADR 0015), er enthält auch die Regeln
Graustufen, Licht von oben links und strenge Seitenansicht. Die Teile des gewählten Stils entstehen allerdings durch
Umzeichnen der vorhandenen (prototypen/spikes/papierdrache/teile_umzeichnen.py); dieses Skript braucht es nur für
ganz neue Teile.

Aufruf (aus dem Projektwurzelverzeichnis; ComfyUI siehe werkzeuge/comfyui/README.md):
    python3 -I werkzeuge/teile/teile_generieren.py [teilname ...] [--liste]
Vorhandene Dateien werden übersprungen. Ergebnis: werkzeuge/teile/roh/papier/<teil>-s<seed>.png (+ .json), nicht
versioniert; in auswahl.json als „papier/<teil>-s<seed>.png“ eintragen. Die alten Rohteile in roh/ bleiben lesbar.
`--liste` zeigt die vollständigen Prompts, ohne zu erzeugen.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

HIER = Path(__file__).resolve().parent
sys.path.insert(0, str(HIER.parent / "comfyui"))
sys.path.insert(0, str(HIER.parent / "stile"))
import qwen  # noqa: E402
from stile import GEWAEHLT, STILE  # noqa: E402

ROH = HIER / "roh" / "papier"      # nicht versioniert (.gitignore)

STIL = STILE[GEWAEHLT].teile

KOPF_REGEL = ("The head is shown in strict profile facing right and sits on a short section of neck that is cut "
              "off cleanly by a horizontal line at the bottom edge. No horns, no antlers, no spikes on top of the "
              "head (horns are added separately). Centered with generous margin.")

STREIFEN_REGEL = ("Texture strip for a modular 2D creature: a perfectly straight horizontal band of uniform "
                  "thickness running across the entire image width from the left edge to the right edge, like a "
                  "section of a long body seen from the side and unrolled straight. The band fills about 45 "
                  "percent of the image height and is vertically centered. No head, no legs, no ends visible.")

# name: (prompt, breite, hoehe, transparent, seeds)
TEILE: dict[str, tuple[str, int, int, bool, list[int]]] = {
    # --- Köpfe
    "kopf-kraeftig": ("A sturdy, powerful dragon head with a heavy brow ridge, closed mouth with a hint of teeth, "
                      "coarse scaly skin and an expressive eye. " + KOPF_REGEL, 1024, 1024, True, [1, 2, 3]),
    "kopf-schlank": ("A slender, elegant dragon head with a long narrow snout, closed mouth, smooth fine scales and "
                     "an alert expressive eye. " + KOPF_REGEL, 1024, 1024, True, [1, 2, 3]),
    "kopf-funke": ("A small, delicate and noble dragon head with a short rounded snout, a large bright expressive "
                   "eye, fine smooth scales and small fin-like frills behind the jaw. " + KOPF_REGEL,
                   1024, 1024, True, [1, 2, 3]),
    "kopf-wurm": ("A massive, blunt and heavy wyrm head with a broad flat snout, small deep-set eyes, armoured brow "
                  "plates and thick rocky scales. " + KOPF_REGEL, 1024, 1024, True, [1, 2, 3]),
    "kopf-himmel": ("A long, elegant serpentine sky-dragon head with a long snout, two long flowing whiskers at the "
                    "nose, a soft cloud-like mane at the back of the head and calm eyes. " + KOPF_REGEL,
                    1024, 1024, True, [1, 2, 3]),
    # --- Streifen (Textur entlang der Kurve)
    "koerper-fein": (STREIFEN_REGEL + " The skin of a dragon: upper 65 percent many small overlapping back scales in "
                     "neat rows with a subtle row of tiny ridge scales along the top edge; lower 35 percent smooth "
                     "segmented belly plates as horizontal transverse bands.", 1536, 640, True, [1, 2]),
    "koerper-gepanzert": (STREIFEN_REGEL + " The armoured skin of a stone wyrm: upper 65 percent large, rough, "
                          "rocky armour plates like a pangolin; lower 35 percent thick segmented belly plates as "
                          "horizontal transverse bands.", 1536, 640, True, [1, 2]),
    "glied": (STREIFEN_REGEL + " The skin of a scaly dragon limb: small rounded scales with subtle creases and "
              "folds, evenly distributed, no belly plates.", 1536, 512, True, [1, 2]),
    "horn": ("A single dragon horn lying perfectly horizontally and straight: wide base at the left edge, tapering "
             "evenly to a sharp point at the right, with ridged growth rings and subtle grooves. It spans 90 percent "
             "of the image width and is vertically centered.", 1536, 384, True, [1, 2]),
    # --- Flächen
    "membran": ("Seamless tileable texture of a thin leathery dragon wing membrane with fine branching veins and "
                "subtle wrinkles, filling the entire image edge to edge.", 1024, 1024, False, [1, 2]),
    # --- Sprites
    "geweih": ("A single branched dragon antler like a deer antler with three tines, standing upright, base at the "
               "bottom, smooth ivory-like surface. Centered.", 768, 1024, True, [1, 2]),
    "stachel": ("A single dorsal dragon spike: wide base at the bottom, curving slightly to the left towards a sharp "
                "tip at the top, with subtle ridges. Centered.", 768, 1024, True, [1, 2]),
    "platte": ("A single large rounded armour plate standing upright on a dragon's back: wide base at the bottom, "
               "rough rocky texture, slightly leaning to the left. Centered.", 1024, 1024, True, [1, 2]),
    "maehne": ("A single soft flowing tuft of mane hair, like a lock of a horse mane or a wisp of cloud: base at the "
               "bottom, flowing and curling towards the upper left. Centered.", 1024, 1024, True, [1, 2]),
    "spaten": ("A single dragon tail tip shaped like a spade or arrowhead, pointing to the right; the tail is cut off "
               "by a vertical line at the left edge. Centered.", 1536, 768, True, [1, 2]),
    "giftstachel": ("A single barbed venom stinger at the end of a dragon tail, pointing to the right, with two small "
                    "barbs; the tail is cut off by a vertical line at the left edge. Centered.", 1536, 768, True, [1, 2]),
    "keule": ("A heavy spiked club at the end of a dragon tail, like a bony mace with short blunt spikes, pointing to "
              "the right; the tail is cut off by a vertical line at the left edge. Centered.", 1536, 768, True, [1, 2]),
    "quaste": ("A flowing tuft of soft hair at the end of a dragon tail, like the tassel of a lion's tail, pointing "
               "to the right; the tail is cut off by a vertical line at the left edge. Centered.", 1536, 768, True, [1, 2]),
    "kralle": ("A single curved dragon claw: base at the left, sharp tip curving downwards at the right, smooth "
               "horn-like surface. Centered.", 1024, 768, True, [1, 2]),
    # --- Zweiter Durchgang (v2): Streifen als bildfüllende Texturen, misslungene Sprites mit präziserem Prompt
    "koerper-fein-v2": ("Seamless horizontally tileable texture of dragon skin seen from the side, filling the entire "
                        "image edge to edge: the upper 60 percent shows many small overlapping back scales in neat "
                        "rows, slightly larger towards the top edge; the lower 40 percent shows smooth segmented belly "
                        "plates as horizontal transverse bands. No outline, no silhouette, no background, flat even "
                        "framing.", 1536, 640, False, [1, 2]),
    "koerper-gepanzert-v2": ("Seamless horizontally tileable texture of the armoured skin of a stone wyrm seen from the "
                             "side, filling the entire image edge to edge: the upper 60 percent shows large rough rocky "
                             "armour plates like a pangolin; the lower 40 percent shows thick segmented belly plates as "
                             "horizontal transverse bands. No outline, no silhouette, no background.",
                             1536, 640, False, [1, 2]),
    "glied-v2": ("Seamless tileable texture of small rounded dragon limb scales with subtle creases and folds, filling "
                 "the entire image edge to edge, no outline, no silhouette, no background.", 1024, 512, False, [1, 2]),
    "membran-v2": ("Seamless tileable close-up texture of thin leathery dragon wing skin with fine branching veins "
                   "and subtle wrinkles, filling the entire frame edge to edge. No wing shape, no bones, no outline, "
                   "no background.", 1024, 1024, False, [1, 2]),
    # v3: ohne die Wörter „wing“ bzw. „limb/leg“, die das Modell sonst zum Malen ganzer Flügel/Füße verleiten
    "membran-v3": ("Close-up texture of thin translucent leather with a fine network of small branching veins and soft "
                   "wrinkles, like the skin of a bat's ear, filling the entire frame edge to edge, evenly lit, no "
                   "objects, no outline, no background.", 1024, 1024, False, [1, 2]),
    "glied-v3": ("Close-up texture of small rounded reptile scales with subtle creases and folds, like the skin of a "
                 "lizard, filling the entire frame edge to edge, evenly lit, no objects, no outline, no background.",
                 1024, 512, False, [1, 2]),
    "platte-v2": ("A single rough bony armour plate like a stegosaurus back plate: rounded triangular shape standing "
                  "upright, base at the bottom, weathered rocky surface. Only this isolated plate, nothing else. "
                  "Centered.", 1024, 1024, True, [1, 2]),
    "giftstachel-v2": ("The end of a scaly dragon tail ending in a large curved venom stinger with two small barbs, "
                       "like a scorpion sting but pointing straight to the right; the scaly tail section is as thick "
                       "as the base of the stinger and is cut off by a vertical line at the left edge. Centered.",
                       1536, 768, True, [1, 2]),
    # v2/v3 (Einbau in die Darstellung): Keule und Quaste wurden als Waffe bzw. Pinsel mit Griff/Bindering gemalt,
    # die gepanzerte Haut mit Perspektive und Himmel oben links – präzisere, organische Prompts
    "keule-v2": ("The end of a scaly dragon tail ending in a heavy bony tail club like an ankylosaurus tail club: a "
                 "large rounded knob of fused bony armour with a few short blunt spikes, growing organically out of "
                 "the tail. The scaly tail section is about half as thick as the club, points straight to the right "
                 "and is cut off by a vertical line at the left edge. No handle, no weapon, no metal. Centered.",
                 1536, 768, True, [1, 2]),
    # v3 (Spieltest 2, Nr. 6): Die Kugel von v2 trug Stacheln, die auf den Betrachter zeigen – eingefärbt las sie sich
    # wie ein Totenkopf. Jetzt eine längliche Keule aus Knochenplatten, Höcker nur am Umriss, Schwanz ohne dünnen Hals.
    "keule-v3": ("The end of a scaly dragon tail ending in a heavy bony tail club like an ankylosaurus tail club, "
                 "seen exactly from the side: an elongated oval club made of large fused bony armour plates, about "
                 "twice as long as it is tall, with a few blunt rounded knobs only along its upper and lower outline. "
                 "Nothing on the club points towards the viewer; the side of the club is covered with flat bony "
                 "plates, no spikes, no holes, no face-like features. The scaly tail section keeps its thickness all "
                 "the way into the club without a thin neck, is about half as tall as the club, points straight to "
                 "the right and is cut off by a vertical line at the left edge. No handle, no weapon, no metal, no "
                 "ball. Centered.", 1536, 768, True, [1, 2, 3, 4]),
    "quaste-v2": ("The end of a scaly dragon tail ending in a large soft flowing tuft of long hair like the tassel of "
                  "a lion's tail. The hair grows directly out of the scales without any ring, cord or binding and "
                  "fans out towards the right. The tail section points straight to the right and is cut off by a "
                  "vertical line at the left edge. Not a brush, no stick. Centered.", 1536, 768, True, [1, 2]),
    "koerper-gepanzert-v3": ("Seamless horizontally tileable texture of the armoured skin of a stone wyrm, viewed "
                             "flat and straight from the side without any perspective, filling the entire image edge "
                             "to edge: the upper 60 percent shows rows of rough rocky armour plates of equal size like "
                             "a pangolin, the plates continue up to the very top edge of the image; the lower 40 "
                             "percent shows thick segmented belly plates as horizontal transverse bands. No outline, "
                             "no silhouette, no sky, no background.", 1536, 640, False, [1, 2]),
    # Phase 4 (Raumansichten): Ei für das Bruthaus. Die Schale bleibt ohne Zeichnung – Farbe, Sprenkel, Streifen
    # und Marmorierung kommen im Spiel aus den Genen (EiAussehen) dazu.
    "ei": ("A single large smooth egg standing upright on its broad rounded end, the narrower end pointing up, plain "
           "eggshell without any pattern or speckles, with a fine subtle matte grain. Soft round volume shading: a "
           "gentle highlight at the upper left, a darker core shadow towards the lower right and a faint reflected "
           "light along the lower right edge. Only this isolated egg, no nest, no ground, no cast shadow. Centered "
           "and filling about 80 percent of the image height.", 768, 1024, True, [1, 2, 3, 4]),
}


def voller_prompt(name: str) -> str:
    prompt, _, _, transp, _ = TEILE[name]
    voll = f"{STIL} {prompt}"
    return qwen.transparent(voll) if transp else voll


def main() -> None:
    auswahl = [a for a in sys.argv[1:] if not a.startswith("--")] or list(TEILE)
    if "--liste" in sys.argv:
        for name in auswahl:
            print(f"--- {name}\n{voller_prompt(name)}\n")
        return
    ROH.mkdir(parents=True, exist_ok=True)
    for name in auswahl:
        _, b, h, transp, seeds = TEILE[name]
        voll = voller_prompt(name)
        for seed in seeds:
            ziel = ROH / f"{name}-s{seed}.png"
            if ziel.exists():
                print(f"{ziel.name}: übersprungen", flush=True)
                continue
            try:
                dauer = qwen.erzeugen(voll, ziel, breite=b, hoehe=h, seed=seed, turbo=True)
            except Exception as fehler:  # noqa: BLE001 – weiter mit dem nächsten Teil
                print(f"{ziel.name}: FEHLER {fehler}", flush=True)
                continue
            ziel.with_suffix(".json").write_text(json.dumps(
                {"teil": name, "seed": seed, "breite": b, "hoehe": h, "transparent": transp, "stil": GEWAEHLT,
                 "modell": qwen.MODELL_TURBO, "prompt": voll}, indent=2, ensure_ascii=False))
            print(f"{ziel.name}: {dauer:.0f} s", flush=True)


if __name__ == "__main__":
    main()
