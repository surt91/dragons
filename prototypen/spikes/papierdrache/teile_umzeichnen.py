"""Drachen-Teile in ein anderes Druckbild umzeichnen (Spike Papierdrache).

Nimmt die fertigen Teile der Darstellung (packages/darstellung/assets/teile/*.png, Graustufe + Alpha, nur gelesen) und
lässt jedes Teil von Qwen-Image 2.1 als Bearbeitung in den Stil eines Kandidaten übertragen. Form und Lage bleiben,
deshalb gelten Maße und Metadaten der Teilebibliothek (Auge, Hornansatz, Schuppenreihen) unverändert weiter. Der
Alphakanal kommt vom Original; die Helligkeit wird wie in der Teile-Pipeline auf 10 … 245 gestreckt, Streifentexturen
werden an der Naht wieder kachelbar gemacht.

Für die Papier-Einfärbung des Renderers (Lasur über der Zeichnung) muss ein Teil eine Zeichnung sein: helles Papier,
dunkle Linien. Das Bildmodell behält bei Körper und Kopf aber oft die weiche Schattierung der Vorlage. `--flach`
rechnet sie heraus: Jeder Bildpunkt wird auf die mittlere Helligkeit seiner Umgebung bezogen (Radius als Anteil der
längeren Bildseite). Flächen werden so zu Papier, Linien und Schraffuren bleiben. Bei den Papier-Stilen ist das mit
0,02 voreingestellt, sonst aus.

Aufruf (aus dem Projektwurzelverzeichnis):
    python3 -I prototypen/spikes/papierdrache/teile_umzeichnen.py <stil> <ordner> [teil ...] [--seed=2] [--flach=0.02] [--neu] [--frisch]
`--neu` überschreibt vorhandene Teile, `--frisch` lässt das Modell auch dann neu zeichnen, wenn sein Rohbild noch im
Temp-Ordner liegt.
Beispiel:
    python3 -I prototypen/spikes/papierdrache/teile_umzeichnen.py papier-federaquarell federaquarell
Ergebnis: prototypen/spikes/papierdrache/teile/<ordner>/<teil>.png (+ .json mit Prompt und Seed)
"""

from __future__ import annotations

import json
import sys
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

HIER = Path(__file__).resolve().parent
WURZEL = HIER.parents[2]
sys.path.insert(0, str(WURZEL / "werkzeuge" / "comfyui"))
sys.path.insert(0, str(WURZEL / "werkzeuge" / "stile"))
import qwen  # noqa: E402
from stile import STILE  # noqa: E402

QUELLE = WURZEL / "packages" / "darstellung" / "assets" / "teile"
GRAU = 205
# Texturen, die der Renderer waagrecht bzw. in beiden Richtungen kachelt
KACHEL_U = {"koerper", "koerper-gepanzert", "glied"}
KACHEL_V = {"glied"}

VORLAGE = ("Redraw this grayscale picture in a completely different technique. {stil} Keep exactly the same shape, "
           "silhouette, position, size and proportions as in the picture; only the technique changes. The "
           "background stays plain light grey.")


def format_fuer(breite: int, hoehe: int) -> tuple[int, int, int, int]:
    """Arbeitsgröße (Vielfache von 16, kurze Seite mindestens 384) und Größe des Teils darin."""
    faktor = min(1344 / max(breite, hoehe), 3.0)
    faktor = max(faktor, 640 / max(breite, hoehe))
    b, h = round(breite * faktor), round(hoehe * faktor)
    ab, ah = max(384, -(-b // 16) * 16), max(384, -(-h // 16) * 16)
    return ab, ah, b, h


def naht(a: np.ndarray, achse: int, breite: int = 56) -> np.ndarray:
    """Letzte `breite` Spalten (Achse 1) bzw. Zeilen (Achse 0) weich in den gespiegelten Anfang überblenden."""
    a = a.copy()
    n = a.shape[achse]
    for i in range(breite):
        w = (i + 1) / breite
        if achse == 1:
            a[:, n - breite + i] = (1 - w) * a[:, n - breite + i] + w * a[:, breite - 1 - i]
        else:
            a[n - breite + i, :] = (1 - w) * a[n - breite + i, :] + w * a[breite - 1 - i, :]
    return a


def zeichnung(grau: np.ndarray, alpha: np.ndarray, anteil: float, kachel_u: bool, kachel_v: bool) -> np.ndarray:
    """Schattierung herausrechnen: Helligkeit (0 … 255) relativ zum Mittel der deckenden Umgebung; Flächen → Papier."""
    h, b = grau.shape
    r = max(2, round(max(b, h) * anteil))
    rand = 3 * r
    # an gekachelten Rändern setzt sich das Bild fort, sonst wird der Rand wiederholt
    falten = ((rand, rand), (rand, rand))
    arten = [("wrap" if kachel_v else "edge"), ("wrap" if kachel_u else "edge")]

    def weich(a: np.ndarray) -> np.ndarray:
        a = np.pad(a, ((rand, rand), (0, 0)), mode=arten[0])
        a = np.pad(a, ((0, 0), (rand, rand)), mode=arten[1])
        bild = Image.fromarray(np.clip(a * 255, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))
        return np.asarray(bild, np.float32)[falten[0][0]:falten[0][0] + h, falten[1][0]:falten[1][0] + b] / 255

    g = grau / 255
    mittel = weich(g * alpha) / np.maximum(1 / 255, weich(alpha))
    relativ = g / np.maximum(0.08, mittel)          # 1 = so hell wie die Umgebung
    return np.clip(0.9 * relativ ** 1.6, 0, 1) * 255


def umzeichnen(name: str, stil: str, ziel: Path, seed: int, ebnen: float = 0.0) -> dict:
    teil = Image.open(QUELLE / f"{name}.png").convert("RGBA")
    ab, ah, b, h = format_fuer(*teil.size)
    flach = Image.new("RGB", (ab, ah), (GRAU, GRAU, GRAU))
    gross = teil.resize((b, h), Image.LANCZOS)
    x0, y0 = (ab - b) // 2, (ah - h) // 2
    flach.paste(gross.convert("RGB"), (x0, y0), gross.getchannel("A"))
    referenz = Path(tempfile.gettempdir()) / f"papierdrache-teil-{name}.png"
    flach.save(referenz)
    prompt = VORLAGE.format(stil=STILE[stil].teile)
    roh = Path(tempfile.gettempdir()) / f"papierdrache-teil-{name}-{stil}-s{seed}.png"
    # Das Rohbild des Modells bleibt im Temp-Ordner liegen: Wer nur die Nachbearbeitung ändert, zeichnet nicht neu
    dauer = 0.0
    if not roh.exists() or "--frisch" in sys.argv:
        dauer = qwen.erzeugen(prompt, roh, breite=ab, hoehe=ah, seed=seed, turbo=True, referenzen=[referenz])
    ergebnis = Image.open(roh).convert("L").resize((ab, ah), Image.LANCZOS).crop((x0, y0, x0 + b, y0 + h))
    ergebnis = ergebnis.resize(teil.size, Image.LANCZOS)
    grau = np.asarray(ergebnis, np.float32)
    alpha = np.asarray(teil.getchannel("A"), np.float32) / 255
    original = np.asarray(teil.convert("L"), np.float32)
    deckend = alpha > 0.5
    if ebnen > 0:
        grau = zeichnung(grau, alpha, ebnen, name in KACHEL_U, name in KACHEL_V)
    # Helligkeit wie in der Teile-Pipeline strecken (Perzentile der deckenden Pixel → 10 … 245)
    lo, hi = np.percentile(grau[deckend], [1, 99]) if deckend.any() else (0, 255)
    grau = np.clip((grau - lo) / max(1.0, hi - lo), 0, 1) * 235 + 10
    if name in KACHEL_U:
        grau = naht(grau, 1)
    if name in KACHEL_V:
        grau = naht(grau, 0)
    # Unter durchsichtigen Pixeln das Original lassen (keine hellen Säume aus dem grauen Grund)
    grau = np.where(alpha > 0.02, grau, original)
    unterschied = float(np.abs(grau - original)[deckend].mean()) if deckend.any() else 0.0
    aus = Image.merge("RGBA", [Image.fromarray(grau.astype(np.uint8))] * 3 + [teil.getchannel("A")])
    ziel.parent.mkdir(parents=True, exist_ok=True)
    aus.save(ziel)
    meta = {"teil": name, "stil": stil, "seed": seed, "modell": qwen.MODELL_TURBO, "prompt": prompt,
            "arbeitsgroesse": [ab, ah], "flach": ebnen, "unterschied": round(unterschied, 1), "dauer": round(dauer, 1)}
    ziel.with_suffix(".json").write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n")
    return meta


def main() -> None:
    argumente = [a for a in sys.argv[1:] if not a.startswith("--")]
    if len(argumente) < 2:
        raise SystemExit(__doc__)
    stil, ordner, *namen = argumente
    seed = int(next((a.split("=", 1)[1] for a in sys.argv if a.startswith("--seed=")), 2))
    flach = float(next((a.split("=", 1)[1] for a in sys.argv if a.startswith("--flach=")), 0.02 if stil.startswith("papier-") else 0))
    namen = namen or sorted(p.stem for p in QUELLE.glob("*.png") if p.stem != "ei")
    for name in namen:
        ziel = HIER / "teile" / ordner / f"{name}.png"
        if ziel.exists() and "--neu" not in sys.argv:
            continue
        try:
            meta = umzeichnen(name, stil, ziel, seed, flach)
        except Exception as fehler:  # noqa: BLE001 – weiter mit dem nächsten Teil
            print(f"{name}: FEHLER {fehler}", flush=True)
            continue
        print(f"{ordner}/{name}.png: Seed {seed}, Unterschied {meta['unterschied']}, {meta['dauer']} s", flush=True)


if __name__ == "__main__":
    main()
