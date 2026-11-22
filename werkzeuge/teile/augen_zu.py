"""Köpfe mit geschlossenem Auge für den Schlaf (Papierstil, übernommen aus dem Spike Papierdrache).

Das geschlossene Lid als Auflage im Shader deckte das gemalte offene Auge nicht sicher (Rand und Iris schienen durch,
das Lid wirkte wie ein aufgeklebter Fleck). Deshalb bekommt jede der fünf Kopfformen einen eigenen Kopf mit
geschlossenem Auge: Das Bildmodell zeichnet den Papier-Kopf aus assets/teile/ mit geschlossenem Auge um; übernommen wird
davon nur die Augengegend (weiche Ellipse um das Auge aus den Metadaten), alles andere bleibt Pixel für Pixel das
Original. Maße, Alpha und Metadaten sind deshalb deckungsgleich mit dem offenen Kopf.

Aufruf (aus dem Projektwurzelverzeichnis; der lokale ComfyUI-Server muss laufen, siehe werkzeuge/comfyui):
    python3 -I werkzeuge/teile/augen_zu.py [kopf ...] [--seed=3] [--seeds=kopf-wurm:4] [--frisch] [--liefern]
Ergebnis: werkzeuge/teile/roh/papier/augen-zu/<kopf>-zu.png (+ .json, nicht versioniert) und ein Vergleichsbogen
augen-zu/vergleich.png; mit `--liefern` zusätzlich nach packages/darstellung/assets/teile/<kopf>-zu.png (+ .json;
danach `python3 -I werkzeuge/teile/teile_webp.py`). Das Rohbild des Modells bleibt im Temp-Ordner (nicht im Repo).
"""

from __future__ import annotations

import json
import re
import shutil
import sys
import tempfile
import time
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

HIER = Path(__file__).resolve().parent
WURZEL = HIER.parents[1]
sys.path.insert(0, str(WURZEL / "werkzeuge" / "comfyui"))
sys.path.insert(0, str(HIER))
import qwen  # noqa: E402
from teile_umzeichnen import GRAU, format_fuer  # noqa: E402

QUELLE = WURZEL / "packages" / "darstellung" / "assets" / "teile"
DATEN = WURZEL / "packages" / "darstellung" / "src" / "teile" / "daten.generiert.ts"
ORDNER = HIER / "roh" / "papier" / "augen-zu"      # nicht versioniert (.gitignore)
KOEPFE = ["kopf-funke", "kopf-kraeftig", "kopf-schlank", "kopf-wurm", "kopf-himmel"]

PROMPT = ("Edit this grayscale pen-and-ink drawing of a dragon head: the dragon is asleep and its eye is closed. Draw "
          "the closed eyelid where the eye was: a calm, slightly curved lid line with a few short lashes or scale "
          "lines, the eyeball completely covered by the lid, the lid drawn in the same fine ink lines and light "
          "hatching as the surrounding skin. Keep everything else exactly the same: same drawing, same lines, same "
          "scales, same shape, silhouette, position and size. Grayscale only. The background stays plain light grey.")

# Übernommene Augengegend: Ellipse um das Auge (Vielfache des Augenradius), weicher Übergang nach außen
INNEN, AUSSEN = 1.7, 2.6


def auge_von(kopf: str) -> tuple[float, float, float, float]:
    """Augenmitte und -radius (normierte Bildkoordinaten) aus daten.generiert.ts."""
    text = DATEN.read_text()
    block = text[text.index(f'"{kopf}": {{'):]
    m = re.search(r'"auge": \{\s*"mitte": \[([\d.]+), ([\d.]+)\],\s*"radius": \[([\d.]+), ([\d.]+)\]', block)
    if not m:
        raise SystemExit(f"Kein Auge für {kopf}")
    return tuple(float(x) for x in m.groups())  # type: ignore[return-value]


def maske(breite: int, hoehe: int, auge: tuple[float, float, float, float]) -> np.ndarray:
    mx, my, rx, ry = auge
    y, x = np.mgrid[0:hoehe, 0:breite].astype(np.float32)
    d = np.hypot((x / breite - mx) / rx, (y / hoehe - my) / ry)
    t = np.clip((d - INNEN) / (AUSSEN - INNEN), 0, 1)
    return 1 - t * t * (3 - 2 * t)


def schliessen(kopf: str, seed: int) -> dict:
    teil = Image.open(QUELLE / f"{kopf}.png").convert("RGBA")
    ab, ah, b, h = format_fuer(*teil.size)
    flach = Image.new("RGB", (ab, ah), (GRAU, GRAU, GRAU))
    gross = teil.resize((b, h), Image.LANCZOS)
    x0, y0 = (ab - b) // 2, (ah - h) // 2
    flach.paste(gross.convert("RGB"), (x0, y0), gross.getchannel("A"))
    referenz = Path(tempfile.gettempdir()) / f"teile-augenzu-{kopf}.png"
    flach.save(referenz)
    roh = Path(tempfile.gettempdir()) / f"teile-augenzu-{kopf}-s{seed}.png"
    dauer = 0.0
    if not roh.exists() or "--frisch" in sys.argv:
        for versuch in range(3):
            try:
                dauer = qwen.erzeugen(PROMPT, roh, breite=ab, hoehe=ah, seed=seed, turbo=True, referenzen=[referenz])
                break
            except Exception:  # noqa: BLE001
                if versuch == 2:
                    raise
                time.sleep(10)
    neu = Image.open(roh).convert("L").resize((ab, ah), Image.LANCZOS).crop((x0, y0, x0 + b, y0 + h)).resize(teil.size, Image.LANCZOS)
    neu = np.asarray(neu, np.float32)
    original = np.asarray(teil.convert("L"), np.float32)
    alpha = np.asarray(teil.getchannel("A"), np.float32) / 255
    auge = auge_von(kopf)
    w = maske(*teil.size, auge)
    # Helligkeit des neuen Bildes an das Original angleichen: Perzentile im Ring um die übernommene Gegend
    ring = (w < 0.98) & (w > 0.02) & (alpha > 0.5)
    if ring.sum() > 50:
        lo_o, hi_o = np.percentile(original[ring], [5, 95])
        lo_n, hi_n = np.percentile(neu[ring], [5, 95])
        neu = (neu - lo_n) / max(1.0, hi_n - lo_n) * (hi_o - lo_o) + lo_o
    grau = np.clip(original * (1 - w) + neu * w, 10, 245)
    grau = np.where(alpha > 0.02, grau, original)
    # Rest des Auges: Im übernommenen Bereich darf nichts Dunkles in Form einer Pupille bleiben (Prüfwert)
    mx, my, rx, ry = auge
    yy, xx = np.mgrid[0:teil.size[1], 0:teil.size[0]].astype(np.float32)
    kern = np.hypot((xx / teil.size[0] - mx) / rx, (yy / teil.size[1] - my) / ry) < 0.6
    rest = float(np.mean(grau[kern] < 60)) if kern.any() else 0.0
    aus = Image.merge("RGBA", [Image.fromarray(grau.astype(np.uint8))] * 3 + [teil.getchannel("A")])
    ORDNER.mkdir(parents=True, exist_ok=True)
    ziel = ORDNER / f"{kopf}-zu.png"
    aus.save(ziel, optimize=True)
    unterschied_aussen = float(np.abs(grau - original)[(w < 0.01) & (alpha > 0.5)].mean())
    meta = {
        "teil": f"{kopf}-zu", "vorlage": f"packages/darstellung/assets/teile/{kopf}.png",
        "werkzeug": "werkzeuge/teile/augen_zu.py", "seed": seed, "modell": qwen.MODELL_TURBO, "prompt": PROMPT,
        "arbeitsgroesse": [ab, ah], "uebernommen": f"Ellipse um das Auge, {INNEN}–{AUSSEN} Augenradien weich",
        "auge": {"mitte": list(auge[:2]), "radius": list(auge[2:])}, "pupillenrest": round(rest, 3),
        "unterschied_ausserhalb": round(unterschied_aussen, 2), "dauer": round(dauer, 1),
    }
    ziel.with_suffix(".json").write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n")
    return meta


def vergleich(koepfe: list[str]) -> None:
    """Bogen: je Kopf die Augengegend offen und geschlossen, vergrößert."""
    stuecke = []
    for kopf in koepfe:
        mx, my, rx, ry = auge_von(kopf)
        for datei in (QUELLE / f"{kopf}.png", ORDNER / f"{kopf}-zu.png"):
            b = Image.open(datei).convert("RGBA")
            w, h = b.size
            r = max(rx * w, ry * h) * 3.2
            box = (int(mx * w - r), int(my * h - r), int(mx * w + r), int(my * h + r))
            grund = Image.new("RGBA", b.size, (239, 229, 204, 255))
            grund.alpha_composite(b)
            stuecke.append(grund.crop(box).convert("RGB").resize((300, 300), Image.LANCZOS))
    bogen = Image.new("RGB", (600, 300 * len(koepfe)), "white")
    for i, s in enumerate(stuecke):
        bogen.paste(s, ((i % 2) * 300, (i // 2) * 300))
    ImageDraw.Draw(bogen)
    bogen.save(ORDNER / "vergleich.png")


def main() -> None:
    namen = [a for a in sys.argv[1:] if not a.startswith("--")] or KOEPFE
    wert = lambda n, s: next((a.split("=", 1)[1] for a in sys.argv if a.startswith(f"--{n}=")), s)  # noqa: E731
    seed = int(wert("seed", "3"))
    seeds = {k: int(v) for k, v in (e.split(":") for e in wert("seeds", "").split(",") if e)}
    for kopf in namen:
        m = schliessen(kopf, seeds.get(kopf, seed))
        print(f"{kopf}-zu: Seed {m['seed']}, Pupillenrest {m['pupillenrest']}, außen {m['unterschied_ausserhalb']}, {m['dauer']} s", flush=True)
    vergleich(namen)
    if "--liefern" in sys.argv:
        for kopf in namen:
            for endung in (".png", ".json"):
                shutil.copy(ORDNER / f"{kopf}-zu{endung}", QUELLE / f"{kopf}-zu{endung}")
            print(f"geliefert: assets/teile/{kopf}-zu.png (danach: python3 -I werkzeuge/teile/teile_webp.py)", flush=True)


if __name__ == "__main__":
    main()
