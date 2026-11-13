"""Kontrast der Oberfläche nach WCAG 2.x aus dem Prüflauf von `werkzeuge/oberflaeche.mjs`.

Je sichtbarer Textzeile: berechnete Schriftfarbe (Deckkraft der Vorfahren eingerechnet) gegen das 10. Perzentil der
Helligkeit des Grundes unter der Zeile (bei heller Schrift das 90.), also gegen die ungünstigsten Stellen des Papiers.
Der Grund kommt aus einem zweiten Bildschirmfoto mit unsichtbarer Schrift.

Aufruf (im Wurzelverzeichnis, nach `node packages/app/werkzeuge/oberflaeche.mjs`):
    python3 -I packages/app/werkzeuge/kontrast.py
Schreibt `packages/app/screenshots/papiertheater/oberflaeche/kontrast.json` und eine Übersicht auf die Konsole.
"""

from __future__ import annotations

import json
import re
from pathlib import Path

import numpy as np
from PIL import Image

ROH = Path("/tmp/dg-ap6-pruefung")
ZIEL = Path(__file__).resolve().parents[1] / "screenshots" / "papiertheater" / "oberflaeche"


def leuchtdichte(rgb: np.ndarray) -> np.ndarray:
    c = rgb.astype(np.float64) / 255.0
    c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    return c[..., 0] * 0.2126 + c[..., 1] * 0.7152 + c[..., 2] * 0.0722


def farbe(css: str) -> tuple[np.ndarray, float]:
    z = [float(x) for x in re.findall(r"[\d.]+", css)]
    return np.array(z[:3]), (z[3] if len(z) > 3 else 1.0)


def flaeche(pfad: str) -> str:
    """Grobe Einordnung des Grundes nach dem Pfad des Elements."""
    if "leiste" in pfad:
        return "Leiste"
    if "knopf" in pfad:
        return "Knopf"
    if "reiter" in pfad:
        return "Reiter"
    if "erklaerzettel" in pfad:
        return "Zettel"
    return "Fenster"


def main() -> None:
    bericht = json.loads((ROH / "pruefung.json").read_text())
    alle = []
    for name, varianten in bericht.items():
        for art, p in varianten.items():
            datei = ROH / f"{name}{'-gross' if art == 'gross' else ''}-grund.png"
            if not datei.exists():
                continue
            grund = np.asarray(Image.open(datei).convert("RGB"))
            for t in p["texte"]:
                x0, y0 = max(0, int(t["x"]) + 1), max(0, int(t["y"]) + 1)
                x1, y1 = min(grund.shape[1], int(t["x"] + t["b"]) - 1), min(grund.shape[0], int(t["y"] + t["h"]) - 1)
                if x1 - x0 < 2 or y1 - y0 < 3:
                    continue
                px = grund[y0:y1, x0:x1].reshape(-1, 3)
                lg = leuchtdichte(px)
                rgb, a = farbe(t["farbe"])
                a *= t["alpha"]
                wirksam = rgb * a + np.median(px, axis=0) * (1 - a)
                lt = float(leuchtdichte(wirksam[None, :])[0])
                dunkel = lt < float(np.median(lg))
                lb = float(np.percentile(lg, 10 if dunkel else 90))
                hell, dk = (lb, lt) if dunkel else (lt, lb)
                alle.append({"fenster": name, "groesse_schrift": art, "text": t["text"], "pfad": t["el"],
                             "flaeche": flaeche(t["el"]), "farbe": "#%02x%02x%02x" % tuple(int(round(v)) for v in rgb),
                             "px": t["groesse"], "gesperrt": t["gesperrt"], "kontrast": round((hell + 0.05) / (dk + 0.05), 2)})
    (ZIEL / "kontrast.json").write_text(json.dumps(alle, ensure_ascii=False, indent=0) + "\n")
    gruppen: dict[tuple, list] = {}
    for z in alle:
        if not z["gesperrt"]:
            gruppen.setdefault((z["flaeche"], z["farbe"]), []).append(z)
    print(f"{len(alle)} Textzeilen in {len(bericht)} Fenstern")
    for (f, c), zs in sorted(gruppen.items()):
        k = min(zs, key=lambda z: z["kontrast"])
        print(f"  {f:8} {c}  min {k['kontrast']:5.2f}  Median {np.median([z['kontrast'] for z in zs]):5.2f}  "
              f"kleinste {min(z['px'] for z in zs):4.1f} px  n={len(zs):4}  ({k['fenster']}: {k['text'][:34]} · {k['pfad'][-50:]})")
    unter = [z for z in alle if not z["gesperrt"] and z["kontrast"] < 4.5]
    print(f"unter 4,5 : 1: {len(unter)}")
    for z in sorted(unter, key=lambda z: z["kontrast"])[:25]:
        print(f"  {z['kontrast']:5.2f} {z['fenster']} ({z['groesse_schrift']}): „{z['text'][:40]}“ {z['farbe']} {z['px']} px · {z['pfad'][-70:]}")
    gesperrt = [z["kontrast"] for z in alle if z["gesperrt"]]
    if gesperrt:
        print(f"gesperrte Bedienelemente (WCAG-Ausnahme): {min(gesperrt):.2f} bis {max(gesperrt):.2f}")


if __name__ == "__main__":
    main()
