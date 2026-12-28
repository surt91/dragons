"""Freigestelltes von Nano Banana (RGBA-PNG) in die App liefern: Alpha-Rauschen weg, Zuschnitt, Zielhöhe, WebP, Herkunft,
Schatten-Ebene und Manifest (Verfahren: Skill `bilder-erzeugen`, „Freigestellte Assets“).

    python3 -I werkzeuge/raeume/nano_liefern.py <serie.json> <ordner> <schlüssel>=<id>@<höhe>[/<anzeigehöhe>] …

`<serie.json>` nennt den Prompt zur Kennung `<id>`, `<ordner>/<id>.png` ist das Rohbild (außerhalb von Git). `<höhe>` ist die
Bildhöhe in der App, `<anzeigehöhe>` die Höhe auf der Bühne (für die Weichheit des Schattens; fehlt sie: kein Schatten).
Bricht ab, wenn das PNG keinen durchsichtigen Grund hat.
"""

from __future__ import annotations

import json
import sys
import time
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
import insitu  # noqa: E402
from bausteine import herkunft_schreiben  # noqa: E402

WERKZEUG = "werkzeuge/raeume/nano_liefern.py"


def zuschneiden(pfad: Path) -> Image.Image:
    x = np.array(Image.open(pfad).convert("RGBA"))
    x[..., 3][x[..., 3] < 4] = 0
    if (x[..., 3] == 0).mean() < 0.05:
        raise SystemExit(f"{pfad}: kein durchsichtiger Grund")
    ys, xs = np.where(x[..., 3] >= 8)
    h, b = x.shape[:2]
    return Image.fromarray(x[max(0, ys.min() - 2):min(h, ys.max() + 3), max(0, xs.min() - 2):min(b, xs.max() + 3)])


def main() -> None:
    serie = {e["id"]: e for e in json.loads(Path(sys.argv[1]).read_text())}
    ordner = Path(sys.argv[2])
    versaetze: dict[str, list[int]] = {}
    schluessel = []
    vorbilder: dict[str, str] = {}
    for angabe in sys.argv[3:]:
        k, _, rest = angabe.partition("=")
        kennung, _, masse = rest.partition("@")
        hoehe, _, anzeige = masse.partition("/")
        roh = ordner / f"{kennung}.png"
        bild = zuschneiden(roh)
        bild = bild.resize((round(bild.width * int(hoehe) / bild.height), int(hoehe)), Image.LANCZOS)
        ziel = insitu.APP_BILDER / f"{k}.webp"
        # In situ gemaltes Stück neu gezeichnet: Die Lage auf der Bühne bleibt, die Tests gleichen sie mit den Ankern ab. `lage`
        # in der Serie nennt das Bild, dessen Lage gilt (Winterfassung deckungsgleich mit der Sommerfassung).
        vorbild = insitu.APP_BILDER / f"{serie[kennung].get('lage', k)}.herkunft.json"
        lage = json.loads(vorbild.read_text()).get("bbox_buehne") if vorbild.exists() else None
        bild.save(ziel, quality=88, alpha_quality=95, method=6)
        herkunft_schreiben(ziel, {
            "art": {"labor": "objekt", "figuren": "figur"}.get(k.split("/")[0], k.split("/")[0]), "schluessel": k, "stil": "papier-federaquarell",
            "modell": serie[kennung].get("modell", "Nano Banana 3 (Antigravity image-generator, RGBA)"), "datum": time.strftime("%Y-%m-%d"),
            "prompt": serie[kennung]["prompt"], "groesse": list(bild.size), "roh": f"{ordner.name}/{roh.name}",
            "roh_groesse": list(Image.open(roh).size), "werkzeug": WERKZEUG, **({"bbox_buehne": lage} if lage else {})})
        if k.startswith("figuren/"):    # Schatten der Raumfiguren wie in figuren_freistellen.py
            v = insitu.schatten_ebene(k, "papier-figur", 2)
        else:
            v = insitu.schatten_ebene(k, "papier-boden", int(hoehe) / int(anzeige)) if anzeige else insitu.schatten_ebene(k, "-", 1)
        if v is not None:
            versaetze[k] = v
        schluessel.append(k)
        vorbilder[k] = serie[kennung].get("lage", k)
        print(f"{k}: {bild.size}")
    alt = json.loads(insitu.APP_MANIFEST.read_text())
    insitu._manifest_eintraege(schluessel, versaetze, {k: f"Nano Banana 3: {k}, {WERKZEUG}" for k in schluessel})
    # Dasselbe Stück neu gezeichnet: Der seitliche Fußpunkt bleibt. Neu gemessen rückt er bei schräger Ansicht auf den
    # vordersten Fuß, und das Stück spränge von seinem Platz.
    neu = json.loads(insitu.APP_MANIFEST.read_text())
    for k, vorbild in vorbilder.items():
        if "fuss" in alt.get(vorbild, {}):
            neu[k]["fuss"][0] = alt[vorbild]["fuss"][0]
    insitu.APP_MANIFEST.write_text(json.dumps(neu, indent=2, ensure_ascii=False) + "\n")


if __name__ == "__main__":
    main()
