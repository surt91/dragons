#!/usr/bin/env python3
"""
Szenenbilder in der gültigen Größe (1500 × 1000, Wurzel-`AGENTS.md`) ausliefern.

    python3 werkzeuge/raeume/szenen_nachliefern.py --original        # vorhandene Bilder aus ihren Originalen neu
    python3 werkzeuge/raeume/szenen_nachliefern.py --neu <Ordner>    # neue Bilder `<schlüssel>.png|jpg` ausliefern
        [--nach reisen|szenarien]                                    # statt nach `ausfluege/` (Regionen, Vignetten)

`--original` tauscht nur aus, wenn das Original größer als das ausgelieferte Bild ist und dasselbe Motiv im selben
Ausschnitt zeigt (Vergleich der verkleinerten Bilder); so geht keine spätere Korrektur verloren. `--neu` legt das
Original unter `input/ausfluege/` ab und schreibt die Herkunft; `--prompts serie.json` nimmt den Prompt aus der Serie von
`werkzeuge/nano_banana.py`. Danach `python3 packages/app/werkzeuge/raumbilder.py`.
"""
from __future__ import annotations

import argparse
from datetime import date
import json
from pathlib import Path
import shutil

import numpy as np
from PIL import Image, ImageOps

from freistellen import aquarell_loesen, auf_motiv

WURZEL = Path(__file__).resolve().parents[2]
BILDER = WURZEL / 'packages/app/src/raeume/bilder'
ZIEL = BILDER / 'ausfluege'
QUELLEN = (WURZEL / 'werkzeuge/raeume/roh/papier/szenen-eingang', WURZEL / 'input/ausfluege', WURZEL / 'input')
GROESSE = (1500, 1000)
#: Zielordner für `--nach`: Art in der Herkunft und Größe (Vignetten stehen nur klein auf ihrer Karte).
ARTEN = {'ausfluege': ('szenenbild', GROESSE), 'reisen': ('regionsbild', GROESSE), 'szenarien': ('vignette', (750, 500))}
#: Diese Ordner liefern ohne Papiergrund (RGBA).
FREIGESTELLT = ('reisen', 'szenarien')
ENDUNGEN = ('.png', '.jpg', '.jpeg', '.webp')
#: Mittlere Abweichung (0–255) der auf 240 × 160 verkleinerten Bilder, bis zu der sie dasselbe Bild sind.
GLEICH_BIS = 3.0


def zuschnitt(bild: Image.Image, groesse: tuple[int, int] = GROESSE) -> Image.Image:
    return ImageOps.fit(bild.convert('RGB'), groesse, method=Image.Resampling.LANCZOS, centering=(0.5, 0.62))


def lieferbild(bild: Image.Image, nach: str) -> Image.Image:
    """Vignetten und Regionen stehen rahmenlos auf dem Fensterpapier (freigestellt), Szenen haben einen Rahmen."""
    groesse = ARTEN[nach][1]
    return auf_motiv(aquarell_loesen(bild), groesse) if nach in FREIGESTELLT else zuschnitt(bild, groesse)


def zuschnitte(bild: Image.Image) -> list[Image.Image]:
    rgb = bild.convert('RGB')
    mittig = [ImageOps.fit(rgb, GROESSE, method=Image.Resampling.LANCZOS, centering=(0.5, y)) for y in (0.62, 0.5, 0.0, 1.0)]
    return [*mittig, rgb.resize(GROESSE, Image.Resampling.LANCZOS)]


def abweichung(a: Image.Image, b: Image.Image) -> float:
    klein = [np.asarray(x.convert('RGB').resize((240, 160), Image.Resampling.LANCZOS), dtype=float) for x in (a, b)]
    return float(np.abs(klein[0] - klein[1]).mean())


def schreibe(bild: Image.Image, schluessel: str, felder: dict, nach: str = 'ausfluege') -> None:
    ziel = BILDER / nach
    ziel.mkdir(exist_ok=True)
    bild.save(ziel / f'{schluessel}.webp', format='WEBP', quality=85, method=6, alpha_quality=60)
    pfad = ziel / f'{schluessel}.herkunft.json'
    alt = json.loads(pfad.read_text()) if pfad.exists() else {'art': ARTEN[nach][0], 'schluessel': f'{nach}/{schluessel}'}
    pfad.write_text(json.dumps({**alt, 'groesse': list(bild.size), **felder}, ensure_ascii=False, indent=2) + '\n')


def aus_originalen() -> None:
    for pfad in sorted(ZIEL.glob('*.webp')):
        with Image.open(pfad) as jetzt:
            if jetzt.width >= GROESSE[0]:
                continue
            jetzt = jetzt.copy()
        # Unter demselben Namen liegen auch verworfene Fassungen mit anderem Motiv: das Original nehmen, das am besten passt
        funde = []
        for quelle in (q for o in QUELLEN for e in ENDUNGEN if (q := o / f'{pfad.stem}{e}').exists()):
            with Image.open(quelle) as original:
                if original.width > jetzt.width:
                    # Der Zuschnitt der alten Lieferung ist nicht festgehalten: ebenso den passendsten nehmen
                    funde += [(abweichung(z, jetzt), z, original.size) for z in zuschnitte(original)]
        if not funde:
            print(f'{pfad.stem}: kein größeres Original')
            continue
        d, neu, groesse = min(funde, key=lambda x: x[0])
        if d > GLEICH_BIS:
            print(f'{pfad.stem}: weicht ab ({d:.1f}), bleibt')
            continue
        schreibe(neu, pfad.stem, {'roh_groesse': list(groesse), 'neu_geliefert': date.today().isoformat()})
        print(f'{pfad.stem}: ok ({d:.1f}) aus {groesse[0]} × {groesse[1]}')


def neue(ordner: Path, prompts: Path | None, nach: str) -> None:
    serie = {x['id']: x for x in json.loads(prompts.read_text())} if prompts else {}
    ablage = WURZEL / 'input' / nach
    ablage.mkdir(parents=True, exist_ok=True)
    for quelle in sorted(p for p in ordner.iterdir() if p.suffix in ENDUNGEN):
        with Image.open(quelle) as original:
            schreibe(lieferbild(original, nach), quelle.stem, {
                **({'szene': quelle.stem} if nach == 'ausfluege' else {}), 'modell': 'nano-banana-3 (agy -p)', 'datum': date.today().isoformat(), 'roh_groesse': list(original.size),
                **({'prompt': serie[quelle.stem]['prompt']} if quelle.stem in serie else {}),
            }, nach)
        ziel = ablage / f'{quelle.stem}-{date.today().isoformat()}{quelle.suffix}'
        if not ziel.exists():
            shutil.copy(quelle, ziel)
        print(f'{quelle.stem}: geliefert')


def main() -> None:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('--original', action='store_true')
    p.add_argument('--neu', type=Path)
    p.add_argument('--prompts', type=Path)
    p.add_argument('--nach', choices=ARTEN, default='ausfluege')
    a = p.parse_args()
    if a.original:
        aus_originalen()
    if a.neu:
        neue(a.neu, a.prompts, a.nach)


if __name__ == '__main__':
    main()
