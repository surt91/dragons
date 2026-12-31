#!/usr/bin/env python3
"""
Bilder in Serie über die Antigravity-Befehlszeile (`agy -p`, Nano Banana) erzeugen. Verfahren: Skill `bilder-erzeugen`.

    python3 werkzeuge/nano_banana.py serie.json --aus input/<serie> [--gleichzeitig 2]

    python3 werkzeuge/nano_banana.py design/grafik/bilder-offen.md --aus input/offen [--nur schlüssel,…]

`serie.json`: Liste von {"id", "prompt", "ref": [Bildpfade], "format": "3:2 landscape"}. Vorhandene Ergebnisse
(`<aus>/<id>.*`) bleiben stehen, ein zweiter Lauf holt also nur nach, was fehlt. Meldet der Dienst ein erschöpftes
Kontingent, startet kein weiteres Bild; am Ende stehen alle fehlenden Bilder da: Sie gehören in
`design/grafik/bilder-offen.md`. Exit-Code 1, wenn etwas fehlt.
"""
from __future__ import annotations

import argparse
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile
import threading
import time

from PIL import Image

VERSUCHE = 4
KONTINGENT = re.compile(r'RESOURCE_EXHAUSTED|\b429\b|quota|rate.?limit|usage limit|Kontingent', re.I)
erschoepft = threading.Event()
WURZEL = Path(__file__).resolve().parents[1]


def lies_serie(pfad: Path) -> list[dict]:
    """Aufträge aus einer JSON-Serie oder aus der Todo-Liste (Aufbau: Kopf von `design/grafik/bilder-offen.md`)."""
    if pfad.suffix == '.json':
        return json.loads(pfad.read_text())
    serie = []
    for eintrag in re.split(r'^### ', pfad.read_text(), flags=re.M)[1:]:
        feld = dict(re.findall(r'^- (Schlüssel|Format|Referenzen): (.+)$', eintrag, re.M))
        prompt = re.search(r'```text\n(.*?)\n```', eintrag, re.S)
        if prompt is None or len(feld) != 3:
            raise SystemExit(f'Eintrag unvollständig: {eintrag.splitlines()[0]}')
        for kennung in feld['Schlüssel'].split(', '):
            refs = [str(WURZEL / x.replace('{grund}', re.sub(r'-(fruehling|herbst|winter)$', '', kennung))) for x in feld['Referenzen'].split(', ')]
            serie.append({'id': kennung, 'prompt': prompt[1], 'format': feld['Format'], 'ref': refs})
    return serie


def referenz(pfad: str, ordner: Path) -> str:
    """Referenz als PNG mit höchstens 1536 px (WebP nimmt der Bildgenerator nicht zuverlässig)."""
    quelle = Path(pfad).resolve()
    ziel = ordner / f'{quelle.parent.name}-{quelle.stem}.png'
    if not ziel.exists():
        bild = Image.open(quelle)
        bild = bild.convert('RGBA' if 'A' in bild.getbands() else 'RGB')
        bild.thumbnail((1536, 1536))
        vorlaeufig = ziel.with_suffix(f'.{threading.get_ident()}.tmp')
        bild.save(vorlaeufig, 'PNG')
        vorlaeufig.replace(ziel)
    return str(ziel)


def erzeuge(auftrag: dict, aus: Path, arbeit: Path, modell: str) -> tuple[str, str]:
    kennung = auftrag['id']
    if any(x.suffix in ('.png', '.jpg', '.jpeg', '.webp') for x in aus.glob(f'{kennung}.*')):
        return kennung, 'vorhanden'
    refs = ', '.join(referenz(r, arbeit) for r in auftrag.get('ref', []))
    text = (
        f'Lass den eingebauten image-generator genau EIN Bild erzeugen (kein Shell-Befehl, kein Kopieren, keine Prüfung, '
        f'kein zweiter Versuch), Name "{kennung.replace("-", "_")}". Seitenverhältnis {auftrag.get("format", "3:2 landscape")}, '
        f'höchste verfügbare Auflösung. ' + (f'Bildreferenzen, unbedingt als Bilder mitgeben: {refs}. ' if refs else '')
        + 'Gib den folgenden Prompt wörtlich weiter und nenne am Ende nur den absoluten Pfad der erzeugten Datei. '
        f'Schlägt es fehl, nenne den genauen Fehler.\n\nPrompt:\n{auftrag["prompt"]}'
    )
    grund = 'nicht versucht'
    for versuch in range(VERSUCHE):
        if erschoepft.is_set():
            return kennung, 'FEHLT: Kontingent erschöpft'
        try:
            lauf = subprocess.run(
                ['agy', '-p', text, '--mode', 'accept-edits', '--model', modell],
                capture_output=True, text=True, timeout=300, cwd=arbeit,
            )
        except subprocess.TimeoutExpired:
            grund = 'Zeitüberschreitung'
            continue
        treffer = [p for p in re.findall(r'(/\S+?\.(?:jpg|jpeg|png|webp))', lauf.stdout) if Path(p).is_file() and str(arbeit) not in p]
        if treffer:
            shutil.copy(treffer[-1], aus / f'{kennung}{Path(treffer[-1]).suffix}')
            return kennung, 'ok'
        grund = (lauf.stdout + lauf.stderr).strip()[-300:].replace('\n', ' ')
        if KONTINGENT.search(grund):
            erschoepft.set()
            return kennung, f'FEHLT: {grund}'
        time.sleep(20 * (versuch + 1))  # 503: gerade keine Kapazität, vergeht meist von selbst
    return kennung, f'FEHLT: {grund}'


def main() -> int:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('serie', type=Path)
    p.add_argument('--aus', type=Path, required=True)
    p.add_argument('--gleichzeitig', type=int, default=2)
    p.add_argument('--modell', default='gemini-4-neon-medium')
    p.add_argument('--nur', help='Schlüssel, mit Komma getrennt')
    a = p.parse_args()
    nur = set(a.nur.split(',')) if a.nur else None
    serie = [x for x in lies_serie(a.serie) if nur is None or x['id'] in nur]
    a.aus.mkdir(parents=True, exist_ok=True)
    fehlt = []
    with tempfile.TemporaryDirectory(prefix='nano-banana-') as ordner, ThreadPoolExecutor(a.gleichzeitig) as becken:
        for kennung, stand in becken.map(lambda x: erzeuge(x, a.aus, Path(ordner), a.modell), serie):
            print(kennung, stand, flush=True)
            if stand.startswith('FEHLT'):
                fehlt.append(kennung)
    if fehlt:
        print('Offen, in design/grafik/bilder-offen.md eintragen:', ', '.join(fehlt))
    return 1 if fehlt else 0


if __name__ == '__main__':
    sys.exit(main())
