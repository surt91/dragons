"""Freigestellte Drachenbilder aus dem echten WebGL-Renderer (packages/darstellung) für den Spike erzeugen.

Ablauf: Vite-Entwicklungsserver für drachen/ starten, die Exportseite in headless Chromium (SwiftShader) laden,
das DOM mit --dump-dom auslesen, die PNG-Data-URLs dekodieren, auf den Alpha-Umriss zuschneiden und als
assets/drachen/<id>.webp (mit Alpha) speichern. Die Maße und Namen landen in assets/drachen/drachen.json (gemeinsamer
Maßstab: Pixel je Welteinheit, siehe drachen/export.ts).

Aufruf (aus dem Projektwurzelverzeichnis): python3 -I prototypen/spikes/raumansicht/drachen_exportieren.py
"""

from __future__ import annotations

import base64
import html
import io
import json
import re
import subprocess
import time
import urllib.request
from pathlib import Path

from PIL import Image

HIER = Path(__file__).resolve().parent
WURZEL = HIER.parents[2]
ZIEL = HIER / "assets" / "drachen"
PORT = 5179


def warte_auf_server(url: str, sekunden: float = 60) -> None:
    ende = time.time() + sekunden
    while time.time() < ende:
        try:
            urllib.request.urlopen(url, timeout=2).read()
            return
        except OSError:
            time.sleep(0.5)
    raise TimeoutError(f"Vite-Server antwortet nicht: {url}")


def main() -> None:
    server = subprocess.Popen(
        ["npx", "vite", "--config", str(HIER / "drachen" / "vite.config.ts"), "--port", str(PORT)],
        cwd=WURZEL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        url = f"http://localhost:{PORT}/index.html"
        warte_auf_server(url)
        dom = subprocess.run(
            ["chromium", "--headless=new", "--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader",
             "--virtual-time-budget=120000", "--dump-dom", url],
            capture_output=True, text=True, timeout=600).stdout
    finally:
        server.terminate()
        server.wait(timeout=20)
    if 'data-fertig="1"' not in dom:
        fehler = re.search(r'<pre id="fehler">(.*?)</pre>', dom, re.S)
        raise SystemExit(f"Export nicht fertig geworden: {html.unescape(fehler.group(1)) if fehler else dom[:2000]}")

    ZIEL.mkdir(parents=True, exist_ok=True)
    manifest: dict[str, dict] = {}
    for m in re.finditer(r'<textarea data-id="([^"]+)" data-meta="([^"]+)">data:image/png;base64,([^<]+)</textarea>',
                         dom):
        kennung, meta, daten = m.group(1), json.loads(html.unescape(m.group(2))), m.group(3)
        bild = Image.open(io.BytesIO(base64.b64decode(daten))).convert("RGBA")
        rahmen = bild.getchannel("A").point(lambda a: 255 if a > 8 else 0).getbbox()
        if not rahmen:
            print(f"{kennung}: leer")
            continue
        bild = bild.crop(rahmen)
        bild.save(ZIEL / f"{kennung}.webp", quality=92, alpha_quality=100, method=6)
        manifest[kennung] = {**meta, "datei": f"{kennung}.webp", "breite": bild.width, "hoehe": bild.height}
        print(f"{kennung}: {bild.width} × {bild.height}")
    (ZIEL / "drachen.json").write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n")


if __name__ == "__main__":
    main()
