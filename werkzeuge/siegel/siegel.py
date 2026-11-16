"""Wachssiegel der Rivalen-Gestüte (ADR 0027, Nachtrag 2026-11-17) erzeugen, sichten und in die App liefern.

Die vorhandenen Siegel rot und gold (`packages/app/src/stil/papier/siegel-*.webp`) sind gemalt: Qwen-Image 2.1 Turbo
über den lokalen Bildserver, direkt als RGBA (Prompt-Hülle `qwen.transparent`), 1024 × 1024, auf den deckenden Bereich
zugeschnitten und als WebP geliefert. Die Siegel der Rivalen entstehen auf demselben Weg mit demselben Prompt-Gerüst;
nur Wachsfarbe und Zeichen der Prägung wechseln. Aufträge sind Daten (`SIEGEL`), gewählt wird ein Seed je Eintrag.

Aufruf (aus dem Projektwurzelverzeichnis, `COMFY_URL` aus der Umgebung):
    python3 -I werkzeuge/siegel/siegel.py erzeugen [rivale …] [--seeds=2,3,4] [--neu]   # Rohbilder nach roh/
    python3 -I werkzeuge/siegel/siegel.py bogen [ziel.jpg]                               # Kontaktbogen der Rohbilder
    python3 -I werkzeuge/siegel/siegel.py liefern [rivale …]                             # gewählten Seed in die App
    python3 -I werkzeuge/siegel/siegel.py prompts [rivale …]                             # vollständige Prompts zeigen
Rohbilder liegen in `werkzeuge/siegel/roh/` (nicht versioniert); vorhandene werden übersprungen (`--neu` überschreibt).
"""

from __future__ import annotations

import json
import sys
import time
from dataclasses import dataclass
from pathlib import Path

from PIL import Image, ImageDraw

HIER = Path(__file__).resolve().parent
WURZEL = HIER.parents[1]
sys.path.insert(0, str(WURZEL / "werkzeuge" / "comfyui"))
import qwen  # noqa: E402

ROH = HIER / "roh"
PAPIER = WURZEL / "packages" / "app" / "src" / "stil" / "papier"
ARBEITSGROESSE = (1024, 1024)
# Breite der gelieferten Datei: Im Spiel ist ein Siegel höchstens etwa 120 CSS-Pixel breit; 320 px reichen damit für
# eine Pixeldichte von über 2,5 (die Siegel rot und gold sind 480 px breit, bei etwa doppelter Dateigröße).
ZIELBREITE = 320
QUALITAET = 88

# Druckbild der vorhandenen Siegel (aus `prototypen/stilproben/oberflaeche/texturen_erzeugen.py`, Stil 5c
# „papier-federaquarell“), wörtlich übernommen, damit die neuen Siegel zu rot und gold passen
STIL = ("Drawn as a hand-coloured pen drawing like a naturalist's study: firm, lively line work in warm brown ink "
        "with fine parallel hatching in the shadows, washed over with transparent watercolour in natural colours so "
        "that the ink lines show through everywhere, on cream paper; no opaque paint, no smooth digital shading, "
        "not a photo. Completely flat, seen exactly from the front, evenly lit.")
EINZELN = "A single isolated object, centred with a clear margin all around, nothing else in the picture."


@dataclass(frozen=True)
class Siegel:
    rivale: str
    zweck: str
    wachs: str        # Farbe des Wachses als Aquarell-Lasur
    zeichen: str      # Prägung in der Mitte
    baender: str      # Farben der beiden Bandenden
    seeds: tuple[int, ...] = (2, 3, 4, 5)
    seed: int = 0     # gewählter Seed (0 = noch keiner)


SIEGEL: dict[str, Siegel] = {s.rivale: s for s in (
    Siegel("ammerland", "Siegel von Haus Ammerland (Gräfin Adelheid): Krone, Pflaume",
           "deep plum purple and muted aubergine",
           "a large, simple royal crown with five points, each topped by a small ball, and a band of jewels",
           "one in dull plum purple and one in faded silver grey", seed=3),
    Siegel("glutgrund", "Siegel von Glutgrund (Meister Bertram): Flamme über dem Amboss, dunkles Rostbraun",
           "dark burnt umber and deep rust brown, almost like dark iron",
           "a large blacksmith's anvil seen from the side with a single tall flame rising above it",
           "one in dull charcoal grey and one in dull rust orange", seed=2),
    Siegel("kaltfurt", "Siegel von Kaltfurt (Ricarda): Pfeil über Wellen, Himmelblau",
           "clear cornflower blue and slate blue",
           "a large arrow pointing to the right flying above three wavy lines of water",
           "one in dull steel blue and one in faded ochre", seed=3),
    Siegel("silberquell", "Siegel von Silberquell (Doktor Ottilie): Tropfen mit Federkiel, Silbergrau",
           "pale silver grey and cool pewter grey",
           "a large single water drop with a slanted writing quill feather crossing behind it",
           "one in dull mustard yellow and one in dull dark grey", seed=2),
    # Wolkenweid: Die erste Fassung (Wolke über einer Ähre, Seeds 2–5) las sich in Briefgröße als Baum oder Pilz;
    # mit dem Weidezaun unter der Wolke (Seeds 6–9) ist sie eindeutig
    Siegel("wolkenweid", "Siegel von Wolkenweid (Jakob): Wolke über dem Weidezaun, Wiesengrün",
           "fresh meadow green and soft sage green",
           "a wide puffy cloud in the upper half and below it, clearly apart from the cloud, a simple wooden "
           "pasture fence of three posts and two rails",
           "one in dull straw yellow and one in faded red", seeds=(6, 7, 8, 9), seed=7),
)}


def prompt(s: Siegel) -> str:
    return qwen.transparent(
        "A pen drawing of a wax seal seen exactly from above: a round blob of sealing wax with an irregular, wavy "
        f"pressed rim, a raised ring and in its centre the embossed emblem of {s.zeichen}, filling most of the inner "
        f"circle, all drawn with brown ink lines and hatching and washed in {s.wachs} watercolour, matt, without any "
        f"gloss or highlights. Below the seal two short ribbon ends, {s.baender}, hang down in a V shape. {STIL} "
        f"No letters, no writing, no numbers. {EINZELN}")


def roh_pfad(s: Siegel, seed: int) -> Path:
    return ROH / f"siegel-{s.rivale}-s{seed}.png"


def erzeugen(namen: list[str], seeds: list[int] | None, neu: bool) -> None:
    for n in namen:
        s = SIEGEL[n]
        for seed in seeds or s.seeds:
            ziel = roh_pfad(s, seed)
            if ziel.exists() and not neu:
                continue
            for versuch in range(1, 4):
                try:
                    dauer = qwen.erzeugen(prompt(s), ziel, breite=ARBEITSGROESSE[0], hoehe=ARBEITSGROESSE[1], seed=seed, turbo=True)
                    ziel.with_suffix(".json").write_text(json.dumps(
                        {"prompt": prompt(s), "seed": seed, "arbeitsgroesse": list(ARBEITSGROESSE), "modell": qwen.MODELL_TURBO,
                         "dauer_s": round(dauer, 1)}, ensure_ascii=False, indent=2) + "\n")
                    print(f"{ziel.name}: {dauer:.1f} s", flush=True)
                    break
                except Exception as fehler:  # noqa: BLE001 – die Grafikkarte ist geteilt, Zeitüberschreitungen wiederholen
                    print(f"{ziel.name}: Versuch {versuch} gescheitert ({fehler})", flush=True)
                    time.sleep(10)


def zuschnitt(pfad: Path) -> Image.Image:
    """Wie bei rot und gold: auf den deckenden Bereich zuschneiden (schwache Schleier am Rand zählen nicht)."""
    bild = Image.open(pfad).convert("RGBA")
    kasten = bild.getchannel("A").point(lambda a: 255 if a > 40 else 0).getbbox()
    return bild.crop(kasten) if kasten else bild


def bogen(ziel: Path) -> None:
    """Alle Rohbilder je Rivale in einer Zeile, groß und in Briefgröße, auf Papierton."""
    dateien = sorted(ROH.glob("siegel-*.png"))
    zeilen: dict[str, list[Path]] = {}
    for d in dateien:
        zeilen.setdefault(d.stem.rsplit("-s", 1)[0], []).append(d)
    feld, klein = 260, 64
    spalten = max((len(v) for v in zeilen.values()), default=1)
    blatt = Image.new("RGB", (spalten * feld + 20, len(zeilen) * (feld + 30) + 20), (238, 226, 200))
    stift = ImageDraw.Draw(blatt)
    for z, (name, liste) in enumerate(sorted(zeilen.items())):
        for sp, d in enumerate(liste):
            x, y = 10 + sp * feld, 10 + z * (feld + 30)
            b = zuschnitt(d)
            g = b.copy()
            g.thumbnail((feld - 80, feld - 10))
            blatt.paste(g, (x, y + 16), g)
            k = b.copy()
            k.thumbnail((klein, klein * 2))
            blatt.paste(k, (x + feld - 76, y + 16), k)
            stift.text((x, y), d.stem, fill=(60, 40, 20))
    blatt.save(ziel, quality=88)
    print(ziel)


def liefern(namen: list[str]) -> None:
    for n in namen:
        s = SIEGEL[n]
        if not s.seed:
            print(f"{n}: kein Seed gewählt")
            continue
        bild = zuschnitt(roh_pfad(s, s.seed))
        bild = bild.resize((ZIELBREITE, round(bild.height * ZIELBREITE / bild.width)), Image.LANCZOS)
        ziel = PAPIER / f"siegel-{n}.webp"
        bild.save(ziel, quality=QUALITAET, method=6)
        ziel.with_suffix(".json").write_text(json.dumps(
            {"zweck": s.zweck, "stueck": f"siegel-{n}", "seed": s.seed, "arbeitsgroesse": list(ARBEITSGROESSE),
             "groesse": list(bild.size), "modell": qwen.MODELL_TURBO, "prompt": prompt(s),
             "werkzeug": "werkzeuge/siegel/siegel.py"}, ensure_ascii=False, indent=2) + "\n")
        print(f"{ziel.relative_to(WURZEL)} {bild.size} {ziel.stat().st_size} B")


def main() -> None:
    if len(sys.argv) < 2:
        print(__doc__)
        return
    befehl, rest = sys.argv[1], sys.argv[2:]
    namen = [a for a in rest if not a.startswith("--") and not a.endswith(".jpg")] or list(SIEGEL)
    seeds = next(([int(x) for x in a.split("=", 1)[1].split(",")] for a in rest if a.startswith("--seeds=")), None)
    if befehl == "erzeugen":
        erzeugen(namen, seeds, "--neu" in rest)
    elif befehl == "bogen":
        bogen(Path(next((a for a in rest if a.endswith(".jpg")), str(ROH / "bogen.jpg"))))
    elif befehl == "liefern":
        liefern(namen)
    elif befehl == "prompts":
        for n in namen:
            print(f"--- {n}\n{prompt(SIEGEL[n])}\n")
    else:
        print(__doc__)


if __name__ == "__main__":
    main()
