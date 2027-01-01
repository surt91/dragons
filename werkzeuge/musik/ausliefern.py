#!/usr/bin/env python3
"""
Musikstücke ausliefern: aus den Originalen in `input/` (bleiben unverändert, nicht in Git) werden Ogg-Opus-Dateien unter
`packages/app/src/musik/`. Welches Stück wofür steht, steht in `musik.json` (Prompts: design/oberflaeche/klang-und-musik.md).

    python3 werkzeuge/musik/ausliefern.py

Alle Stücke bekommen dieselbe mittlere Lautheit (`LUFS`), nur über den Pegel, ohne die Dynamik zu ändern. Stille an Anfang
und Ende fällt weg, der Anfang wird kurz eingeblendet.
"""
import json
from pathlib import Path
import re
import subprocess

WURZEL = Path(__file__).resolve().parents[2]
ZIEL = WURZEL / 'packages/app/src/musik'
LUFS = -20.0
BITRATE = '80k'
STILLE = 'silenceremove=start_periods=1:start_threshold=-60dB'


def ffmpeg(*argumente: str) -> str:
    return subprocess.run(['ffmpeg', '-hide_banner', '-nostdin', '-y', *argumente], check=True, capture_output=True, text=True).stderr


def lautheit(pfad: Path) -> float:
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', ffmpeg('-i', str(pfad), '-af', 'ebur128', '-f', 'null', '-'))[-1])


def main() -> None:
    ZIEL.mkdir(exist_ok=True)
    for name, stueck in json.loads((Path(__file__).parent / 'musik.json').read_text()).items():
        quelle = WURZEL / 'input' / stueck['quelle']
        pegel = LUFS - lautheit(quelle)
        ziel = ZIEL / f'musik-{name}.opus'
        kette = f'{STILLE},areverse,{STILLE},areverse,volume={pegel:.2f}dB,afade=t=in:d=0.4'
        ffmpeg('-i', str(quelle), '-map', '0:a', '-map_metadata', '-1', '-af', kette, '-ar', '48000', '-c:a', 'libopus', '-b:a', BITRATE, str(ziel))
        print(f'{ziel.name}: {pegel:+.1f} dB, {lautheit(ziel):.1f} LUFS, {ziel.stat().st_size / 1e6:.2f} MB')


if __name__ == '__main__':
    main()
