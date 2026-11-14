"""Aufnahmen des Spikes „Kiefergelenk“ (Standbilder, Vergleichsbögen, Abläufe als Bildfolge) nach aufnahmen/.

Voraussetzung: der Entwicklungsserver läuft (im Projektwurzelverzeichnis):
    npx vite prototypen/spikes/kiefergelenk --port 5207 --strictPort
Dann:
    python3 -I prototypen/spikes/kiefergelenk/aufnehmen.py [vergleich] [wege] [abläufe] [rueckfall]
Port: Umgebungsvariable PORT (Standard 5207). Die Abweichung in Ruhe schreibt die Seite in data-abweichung; das
Skript gibt sie mit aus (über --dump-dom).
"""

from __future__ import annotations

import json
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path
from urllib.parse import urlencode

from PIL import Image, ImageDraw

HIER = Path(__file__).resolve().parent
ZIEL = HIER / "aufnahmen"
URL = f"http://localhost:{os.environ.get('PORT', '5207')}/index.html"
CHROMIUM = ["chromium", "--headless=new", "--hide-scrollbars", "--no-sandbox", "--enable-unsafe-swiftshader",
            "--force-device-scale-factor=1", "--virtual-time-budget=60000"]


def schirmfoto(parameter: dict, breite: int, hoehe: int) -> Image.Image:
    datei = Path(tempfile.gettempdir()) / "kiefergelenk-aufnahme.png"
    datei.unlink(missing_ok=True)
    subprocess.run(CHROMIUM + [f"--window-size={breite},{hoehe}", f"--screenshot={datei}", f"{URL}?{urlencode(parameter)}"],
                   check=False, capture_output=True, timeout=300)
    if not datei.exists():
        raise RuntimeError(f"Keine Aufnahme für {parameter}")
    return Image.open(datei).convert("RGB")


def abweichung() -> dict:
    aus = subprocess.run(CHROMIUM + ["--dump-dom", f"{URL}?bogen=vergleich"], capture_output=True, text=True, timeout=300).stdout
    m = re.search(r'data-abweichung="([^"]*)"', aus)
    return json.loads(m.group(1).replace("&quot;", '"')) if m else {}


def bildfolge(name: str, ablauf: str, dauer: float, takt: int = 4) -> None:
    """Bildfolge eines Ablaufs als Kontaktbogen (Kopf nah) und als animiertes WebP."""
    bilder = []
    for i in range(round(dauer * takt)):
        b = schirmfoto({"ablauf": ablauf, "t": f"{i / takt:.3f}", "breite": 900, "hoehe": 560, "nur": 1}, 900, 560)
        bilder.append(b)
    bilder[0].save(ZIEL / f"{name}.webp", save_all=True, append_images=bilder[1:], duration=round(1000 / takt), loop=0, quality=80)
    auswahl = bilder[:: max(1, len(bilder) // 8)][:8]
    w, h = auswahl[0].size
    k = Image.new("RGB", (w * 4 // 2, h * 2 // 2))
    for j, b in enumerate(auswahl):
        k.paste(b.resize((w // 2, h // 2)), ((j % 4) * w // 2, (j // 4) * h // 2))
    k.save(ZIEL / f"{name}-bogen.jpg", quality=88)


def rueckfall_bogen() -> None:
    """Gelenk (Teile, 25°, grau) neben den gemalten Köpfen „Maul offen“ des Bildservers (Rückfall ohne Gelenk)."""
    sys.path.insert(0, str(HIER))
    import maulinneres as M  # noqa: PLC0415
    bild, m, maul = M.offen(M.WINKEL, 160)
    innen = Image.new("RGBA", bild.size, (0, 0, 0, 0))
    for teil, w in (("maul-oben", 0.0), ("maul-unten", M.WINKEL)):
        t = Image.new("RGBA", bild.size, (0, 0, 0, 0))
        t.paste(Image.open(HIER / "teile" / f"kopf-kraeftig-{teil}.png").convert("LA").convert("RGBA"), (0, 0))
        innen.alpha_composite(t.rotate(-w, resample=Image.BICUBIC, center=m) if w else t)
    innen.alpha_composite(bild)
    grau = Image.new("RGB", bild.size, (M.GRAU,) * 3)
    grau.paste(innen, (0, 0), innen)
    kandidaten = Image.open(ZIEL / "rueckfall-kandidaten.png")
    w = kandidaten.width // (len(M.seeds()) + 1)
    felder = [("Original", kandidaten.crop((0, 24, w, kandidaten.height))), ("Gelenk 25° (Teile)", grau)]
    felder += [(f"Rueckfall Seed {s}", kandidaten.crop(((i + 1) * w, 24, (i + 2) * w, kandidaten.height)))
               for i, s in enumerate(M.seeds())]
    M.bogen(felder, ZIEL / "rueckfall-vergleich.png")


def main() -> None:
    ZIEL.mkdir(exist_ok=True)
    was = sys.argv[1:] or ["vergleich", "wege", "abläufe"]
    if "vergleich" in was:
        schirmfoto({"bogen": "vergleich"}, 2520, 420).save(ZIEL / "vergleich.png")
        print("Abweichung in Ruhe:", json.dumps(abweichung()))
    if "wege" in was:
        schirmfoto({"bogen": "wege"}, 840, 420).save(ZIEL / "wege.png")
    if "abläufe" in was:
        for name, ablauf, dauer in (("fressen", "fressen", 7.0), ("feuer", "feuer", 6.0), ("gaehnen", "gaehnen", 7.0)):
            bildfolge(name, ablauf, dauer)
    if "rueckfall" in was:
        rueckfall_bogen()


if __name__ == "__main__":
    main()
