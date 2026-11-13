"""Probebilder je Stil-Kandidat mit Qwen-Image 2.1 (lokal über ComfyUI) erzeugen.

Jeder Stil aus stile.py bekommt dieselben Motive (MOTIVE). Der Prompt entsteht wie in der Raum-Pipeline:
Stil-Satz + Darstellung der Bildart + Inhalt (+ Drachen-Regel des Stils). Ergebnis je Seed:
`prototypen/stilproben/roh/<stil>/<motiv>-s<seed>.png` mit JSON daneben (Prompt, Seed, Größe, Modell, Dauer).

Aufruf (aus dem Projektwurzelverzeichnis):
    python3 -I werkzeuge/stile/proben.py [stil,…|alle] [motiv,…|alle] [--seeds=1,2] [--basis] [--liste] [--neu]
Vorhandene Dateien werden übersprungen (`--neu` überschreibt). `--basis` nimmt das Basismodell statt Turbo
(Dateiname mit „-basis“).
"""

from __future__ import annotations

import json
import sys
import tempfile
from dataclasses import dataclass
from pathlib import Path

HIER = Path(__file__).resolve().parent
WURZEL = HIER.parents[1]
sys.path.insert(0, str(HIER))
sys.path.insert(0, str(HIER.parent / "comfyui"))
import qwen  # noqa: E402
from stile import STILE, Stil  # noqa: E402

PROBEN = WURZEL / "prototypen" / "stilproben"
ROH = PROBEN / "roh"


@dataclass(frozen=True)
class Motiv:
    kennung: str
    titel: str
    art: str            # Schlüssel in Stil.darstellung
    inhalt: str         # stilneutrale Beschreibung
    breite: int
    hoehe: int
    drache: bool = False        # Drachen-Regel des Stils anhängen
    baustein: str = "szene"     # welcher Stil-Satz davor steht: szene | objekt | teile
    transparent: bool = False
    seeds: tuple[int, ...] = (1, 2)
    referenz: str = ""          # vorhandenes Bild (Pfad ab Projektwurzel): Bearbeitung statt Neu-Prompt


# Der Funkendrache der Boxansicht, beschrieben wie der Drache im Spiel (Seitenansicht nach rechts)
FUNKENDRACHE = ("a small, graceful dragon standing in strict side view facing right: a slender reptilian "
                "body with pale golden scales and a white plated belly, a long curved neck, a small noble "
                "head with two short horns and fin-like frills behind the jaw, large lilac bat-like wings half "
                "raised, four slender legs and a long thin tail ending in a small spade-shaped tip")

MOTIVE: dict[str, Motiv] = {m.kennung: m for m in (
    Motiv("uebersicht", "Gestütsübersicht", "uebersicht",
          "A dragon stud farm on a broad hilltop clearing surrounded by autumn forest. Four buildings stand well "
          "apart from each other: a half-timbered manor house with a red tiled roof, a long wooden dragon stable "
          "with three wide doors, a round hatchery with a glass dome and a smoking chimney, and a small stone "
          "laboratory with a round tower and a brass telescope on its roof. A winding dirt path leads from a small "
          "wooden bridge over a brook in the foreground up to the buildings. Beside the stable lies a fenced "
          "meadow in which a small dragon dozes. No people.",
          1664, 928),
    Motiv("box", "Boxansicht mit Drache", "innen",
          "The inside of a large wooden dragon stable box. The box fills the entire picture from edge to edge. In "
          "the middle stands " + FUNKENDRACHE + ". Golden straw covers the floor. On the plank wall behind the "
          "dragon there are a small window and a wooden hay rack. To the right stands a leather saddle on a wooden "
          "stand, in the right foreground a wooden feeding trough filled with chunks of meat, in the left "
          "foreground a red and yellow leather ball, and on the left wall a small shelf with a grooming brush. No "
          "people.",
          1664, 928, drache=True),
    Motiv("figur", "Person im Raum: Tierärztin im Labor", "innen",
          "The laboratory of a dragon stud farm. Along the back wall runs a long wooden workbench with brass "
          "instruments, glass flasks and a brass lamp for candling eggs; above it hang shelves with jars and books, "
          "and on the left there is a tall window. In the middle of the room stands a woman, the veterinarian of "
          "the stud farm, shown full body from head to feet and facing the viewer: in her forties, dark hair "
          "pinned up, round glasses, a long grey-green work coat over a white blouse, sturdy boots, a leather "
          "satchel over her shoulder and an open notebook in her hands. She stands on the wooden floor and takes "
          "up about half of the image height. No animals, no other people.",
          1664, 928),
    Motiv("portraet", "Porträt der Drachenhändlerin", "portraet",
          "A stout, jovial woman in her fifties, a dragon dealer: curly red hair, rosy cheeks and a friendly, "
          "knowing smile, a green wide-brimmed felt hat with a pheasant feather, a brown leather coat over a "
          "striped waistcoat and an amber pendant on a cord.",
          1024, 1024),
    # Umstellung vorhandener Räume: das Bild der App als Referenz, nur die Technik ändert sich. Bleibt der Aufbau
    # deckungsgleich, gelten Anker, Masken und Hotspots der App weiter.
    Motiv("umzeichnen", "Umzeichnen: Kontor des heutigen Spiels", "", "", 1664, 928,
          referenz="packages/app/src/raeume/bilder/kontor/kontor-1.webp"),
    # Machbarkeit freigestellter Sprites (Gebäude der Übersicht, Requisiten): Baustein „objekt“, transparent
    Motiv("gebaeude", "Sprite-Probe: Bruthaus freigestellt", "gebaeude",
          "A round dragon hatchery built of pale sandstone with a glass dome, a small arched wooden door, a stone "
          "chimney with a little smoke and a warm orange glow from inside.",
          1024, 1024, baustein="objekt", transparent=True),
    # Machbarkeit der Teile-Pipeline (ADR 0005): derselbe Kopf wie in werkzeuge/teile, im Stil des Kandidaten
    Motiv("teil-kopf", "Teileprobe: Kopf in Graustufen", "teil",
          "A small, delicate and noble dragon head with a short rounded snout, a large bright expressive eye, fine "
          "smooth scales and small fin-like frills behind the jaw. The head is shown in strict profile facing "
          "right and sits on a short section of neck that is cut off cleanly by a horizontal line at the bottom "
          "edge. No horns, no antlers, no spikes on top of the head (horns are added separately). Centered with "
          "generous margin.",
          1024, 1024, baustein="teile", transparent=True),
)}


# Vorlagen für das Umzeichnen eines vorhandenen Bilds (Image Edit); der Stil-Satz steht in der Mitte. Erprobt in
# prototypen/stilproben/raeume-umzeichnen/ (Fassungen a, c, objekt). „scene“ statt „room“: „same room“ machte aus den
# Bauplätzen der Übersicht Zimmer mit Möbeln.
#   UMZEICHNEN         Innenräume mit Stil.szene (Fassung a)
#   UMZEICHNEN_GENAU   Übersicht, Stadt, Außenräume mit Stil.aussen (Fassung c, wörtlich)
#   UMZEICHNEN_OBJEKT  Sprites auf einfarbiger Unterlage mit Stil.objekt (Fassung objekt, wörtlich)
UMZEICHNEN = ("Redraw this picture in a completely different technique. {stil} Keep exactly the same scene, "
              "composition, viewpoint, objects and proportions as in the picture; only the technique changes.")
UMZEICHNEN_GENAU = ("Redraw this picture in a completely different technique. {stil} Keep exactly the same scene, "
                    "composition, viewpoint, objects and proportions as in the picture, every object stays at "
                    "exactly the same place and size; only the technique changes.")
UMZEICHNEN_OBJEKT = ("Redraw this picture in a completely different technique. {stil} Keep exactly the same object, "
                     "outline, silhouette, viewpoint, details and proportions as in the picture, at exactly the same "
                     "place and size, on the same plain background; only the technique changes.")


def prompt(stil: Stil, motiv: Motiv) -> str:
    if motiv.referenz:
        return UMZEICHNEN.format(stil=getattr(stil, motiv.baustein))
    teile = [getattr(stil, motiv.baustein)]
    if stil.darstellung.get(motiv.art):
        teile.append(stil.darstellung[motiv.art])
    teile.append(motiv.inhalt)
    if motiv.drache and stil.drache:
        teile.append(stil.drache)
    text = " ".join(teile)
    return qwen.transparent(text) if motiv.transparent else text


def _als_png(pfad: Path) -> Path:
    """Referenz als PNG in den Temp-Ordner legen (ComfyUI lädt kein WebP mit Sicherheit)."""
    from PIL import Image  # noqa: PLC0415
    ziel = Path(tempfile.gettempdir()) / f"stilprobe-ref-{pfad.stem}.png"
    Image.open(pfad).convert("RGB").save(ziel)
    return ziel


def _wahl(argument: str | None, alle: dict) -> list[str]:
    if not argument or argument == "alle":
        return list(alle)
    namen = argument.split(",")
    for n in namen:
        if n not in alle:
            raise SystemExit(f"Unbekannt: {n} (möglich: {', '.join(alle)})")
    return namen


def main() -> None:
    argumente = [a for a in sys.argv[1:] if not a.startswith("--")]
    stile = _wahl(argumente[0] if argumente else None, STILE)
    motive = _wahl(argumente[1] if len(argumente) > 1 else None, MOTIVE)
    seeds_arg = next((a.split("=", 1)[1] for a in sys.argv if a.startswith("--seeds=")), None)
    turbo = "--basis" not in sys.argv
    if "--liste" in sys.argv:
        for s in stile:
            for m in motive:
                print(f"--- {s} / {m}\n{prompt(STILE[s], MOTIVE[m])}\n")
        return
    for s in stile:
        for m in motive:
            stil, motiv = STILE[s], MOTIVE[m]
            if motiv.referenz and not stil.kandidat:
                continue    # der Ist-Stand muss nicht in sich selbst umgezeichnet werden
            seeds = [int(x) for x in seeds_arg.split(",")] if seeds_arg else motiv.seeds
            for seed in seeds:
                ziel = ROH / s / f"{m}{'' if turbo else '-basis'}-s{seed}.png"
                if ziel.exists() and "--neu" not in sys.argv:
                    continue
                text = prompt(stil, motiv)
                referenzen = [_als_png(WURZEL / motiv.referenz)] if motiv.referenz else None
                try:
                    dauer = qwen.erzeugen(text, ziel, breite=motiv.breite, hoehe=motiv.hoehe, seed=seed, turbo=turbo,
                                          referenzen=referenzen)
                except Exception as fehler:  # noqa: BLE001 – weiter mit dem nächsten Bild
                    print(f"{ziel.relative_to(PROBEN)}: FEHLER {fehler}", flush=True)
                    continue
                meta = {"stil": s, "motiv": m, "seed": seed, "breite": motiv.breite, "hoehe": motiv.hoehe,
                        "transparent": motiv.transparent, "referenzen": [motiv.referenz] if motiv.referenz else [],
                        "modell": qwen.MODELL_TURBO if turbo else qwen.MODELL_BASIS, "prompt": text,
                        "dauer": round(dauer, 1)}
                ziel.with_suffix(".json").write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n")
                print(f"{ziel.relative_to(PROBEN)}: {dauer:.1f} s", flush=True)


if __name__ == "__main__":
    main()
