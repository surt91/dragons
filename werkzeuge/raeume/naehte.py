"""Nähte: Übergänge zwischen zwei Abschnitten des Trophäenzimmers schließen.

Jeder Abschnitt ist für sich nach derselben Wandvorlage gemalt und auf 2× gebracht; am Stoß springen Leisten, Tapete und Maserung
deshalb um einige Pixel. Je Naht malt Qwen-Image (Turbo) einen durchgehenden Streifen Wand aus der Vorlage in 2× nach. Er wird
örtlich auf beide Bilder gerichtet, im Ton an sie gebunden und über die Naht gelegt; alles weiter weg bleibt Pixel für Pixel stehen.

Ausgang ist immer die Git-Revision `VORHER` (bzw. `NEU_GELIEFERT`). Wer einen Abschnitt neu liefert (abschnitte.py, nachbessern.py, ausbessern.py), committet
ihn, trägt die Revision in `NEU_GELIEFERT` ein und liefert die Nähte neu.

    python3 -I werkzeuge/raeume/naehte.py erzeugen [--seeds=1,2]
    python3 -I werkzeuge/raeume/naehte.py bogen          # probebilder/naehte-<stufe>.jpg
    python3 -I werkzeuge/raeume/naehte.py liefern [--stufen=2]

Rohbilder: roh/papier/naehte/<stufe>-<links>-<rechts>/ (nicht versioniert).
"""

from __future__ import annotations

import json
import subprocess
import sys
import time
from io import BytesIO
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

sys.path.insert(0, str(Path(__file__).resolve().parent))
import abschnitte  # noqa: E402
import ausbessern  # noqa: E402

RAUM = "trophaeenzimmer"
VORHER = "224f4140"
#: Seither neu gelieferte Abschnitte (noch ohne geschlossene Nähte): Revision, von der sie ausgehen
NEU_GELIEFERT: dict[str, str] = {"ehrenhalle-2": "e39bb66f"}
STUFEN = (1, 2, 3)
ABSCHNITTE = ("eingang", "ehrenhalle", "vitrine", "erinnerungen", "waechtertuer")
ORDNER = ausbessern.PAPIER / "naehte"
#: Gewählter Lauf je Naht (Stufe, linker Abschnitt); sonst `SEED`
SEED = 1
GEWAEHLT: dict[tuple[int, str], int] = {}

# 2×-Pixel links und rechts der Naht: gemalt, ersetzt (samt Auslauf), zum Richten und für den Ton gemessen (davor stehen keine Möbel)
GEMALT, ERSETZT, AUSLAUF, GEMESSEN = 320, 96, 44, 128
HOEHE = 1800

PROMPT = (
    "Upscale and refine this hand-coloured pen drawing of an empty wall of a festive trophy hall to crisp high resolution. Keep every "
    "line, moulding, panel, wallpaper leaf, wood grain, floorboard, proportion, colour and tone 100% identical in the exact same "
    "position. Only sharpen the warm brown ink lines and the fine hatching. Mouldings, panelling, skirting board and floorboards run "
    "perfectly straight, level and unbroken from the left edge to the right edge. Add nothing new, no furniture, no text. ") + ausbessern.STIL


def revision(abschnitt: str, stufe: int) -> str:
    return NEU_GELIEFERT.get(f"{abschnitt}-{stufe}", VORHER)


def stand(abschnitt: str, stufe: int, faktor: int) -> Image.Image:
    pfad = ausbessern.BILDER / f"{RAUM}/{abschnitt}-{stufe}{'@2x' if faktor == 2 else ''}.webp"
    roh = subprocess.run(["git", "show", f"{revision(abschnitt, stufe)}:{pfad}"], cwd=ausbessern.WURZEL, capture_output=True, check=True).stdout
    return Image.open(BytesIO(roh)).convert("RGB")


def naehte(stufe: int) -> list[tuple[int, str, str]]:
    return [(stufe, a, b) for a, b in zip(ABSCHNITTE, ABSCHNITTE[1:])]


def ordner(stufe: int, links: str, rechts: str) -> Path:
    return ORDNER / f"{stufe}-{links}-{rechts}"


def erzeugen(stufe: int, links: str, rechts: str, seeds: list[int]) -> None:
    import qwen  # noqa: PLC0415
    o = ordner(stufe, links, rechts)
    o.mkdir(parents=True, exist_ok=True)
    x0 = abschnitte.RAEUME[RAUM].lage[rechts][0] - GEMALT // 2
    wand = abschnitte.wand_an(abschnitte.wand_kachel(RAUM, stufe), x0, GEMALT)
    Image.fromarray(wand.clip(0, 255).astype(np.uint8)).resize((2 * GEMALT, HOEHE), Image.LANCZOS).save(o / "ref.png")
    for seed in seeds:
        dauer = qwen.erzeugen(PROMPT, o / f"s{seed}.png", breite=2 * GEMALT, hoehe=(HOEHE + 15) // 16 * 16, seed=seed, referenzen=[o / "ref.png"])
        print(f"{o.name} s{seed}: {dauer:.0f} s", flush=True)


def versatz(alt: np.ndarray, neu: np.ndarray, spalten: slice) -> tuple[np.ndarray, np.ndarray]:
    """Versatz (y, x) je Bildzeile, um den `neu` in diesen Spalten gegen `alt` liegt (Lucas-Kanade, grob nach fein)."""
    g = ndimage.gaussian_filter
    ziel, quelle = alt.mean(-1), neu.mean(-1)
    ys, xs = np.mgrid[0:alt.shape[0], 0:alt.shape[1]].astype(np.float32)
    vy, vx = np.zeros(alt.shape[0], np.float32), np.zeros(alt.shape[0], np.float32)
    for vor in (8, 8, 5, 5, 3, 3, 2, 2, 1.2, 1.2):
        q = g(ndimage.map_coordinates(quelle, (ys + vy[:, None], xs + vx[:, None]), order=1, mode="nearest"), vor)
        z = g(ziel, vor)
        d = (z - g(z, 25) - q + g(q, 25))[:, spalten]
        iy, ix = (k[:, spalten] for k in np.gradient(q))
        # x über viele Zeilen gemittelt: auf bloßer Maserung ist er verrauscht, senkrechte Rahmen zitterten
        summe = lambda a, zeilen: ndimage.gaussian_filter1d(a.mean(1), zeilen)  # noqa: E731
        vy = np.clip(vy + np.clip(summe(iy * d, 14) / (summe(iy * iy, 14) + 0.3), -3, 3), -20, 20)
        vx = np.clip(vx + np.clip(summe(ix * d, 200) / (summe(ix * ix, 200) + 0.3), -3, 3), -20, 20)
    return vy, vx


def richten(alt: np.ndarray, neu: np.ndarray) -> np.ndarray:
    """`neu` an beide Seiten anlegen; dazwischen geht der Versatz gerade von der einen zur anderen über. `feinrichten` ließ ihn in
    der Mitte auf null auslaufen: Leisten und Dielenfugen bekamen dort eine Welle."""
    innen = ERSETZT - AUSLAUF
    (ly, lx), (ry, rx) = (versatz(alt, neu, s) for s in (slice(GEMALT - GEMESSEN, GEMALT - innen), slice(GEMALT + innen, GEMALT + GEMESSEN)))
    ys, xs = np.mgrid[0:HOEHE, 0:2 * GEMALT].astype(np.float32)
    t = np.clip((xs - (GEMALT - innen)) / (2 * innen), 0, 1)
    vy, vx = ly[:, None] * (1 - t) + ry[:, None] * t, lx[:, None] * (1 - t) + rx[:, None] * t
    return np.stack([ndimage.map_coordinates(neu[..., k], (ys + vy, xs + vx), order=3, mode="nearest") for k in range(3)], -1)


def streifen(stufe: int, links: str, rechts: str, seed: int, faktor: int = 2) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Alter Streifen über beide Bilder, geschlossener Streifen und Deckung, immer in 2×-Pixeln. Die 1×-Fassung (`faktor` 1) wird
    dafür vergrößert und eigens gerichtet: Sie weicht in Ton und Lage von der 2×-Fassung ab, deren Streifen hätte darin harte Ränder."""
    a, b = (im.resize((im.width * 2 // faktor, HOEHE), Image.BICUBIC) for im in (stand(links, stufe, faktor), stand(rechts, stufe, faktor)))
    alt = np.concatenate([np.asarray(a.crop((a.width - GEMALT, 0, a.width, HOEHE)), np.float32),
                          np.asarray(b.crop((0, 0, GEMALT, HOEHE)), np.float32)], 1)
    o = ordner(stufe, links, rechts)
    neu = Image.open(o / f"s{seed}.png").convert("RGB").resize((2 * GEMALT, HOEHE), Image.LANCZOS)
    neu = ausbessern.richten.richten(Image.open(o / "ref.png").convert("RGB"), neu)[0].convert("RGB")
    neu = np.asarray(neu, np.float32)
    d = np.abs(np.arange(2 * GEMALT) + 0.5 - GEMALT)
    t = np.clip((ERSETZT - d) / AUSLAUF, 0, 1)
    w = np.tile(t * t * (3 - 2 * t), (HOEHE, 1)).astype(np.float32)
    # auch am Auslauf messen (dort zeigen beide dieselbe Wand), nur nicht an der Naht selbst
    messen = np.tile((d > ERSETZT - AUSLAUF) & (d < GEMESSEN), (HOEHE, 1)).astype(np.float32)
    neu = richten(alt, neu)
    neu = np.clip(neu + ausbessern.tonfeld(alt - neu, messen), 0, 255)
    return alt, alt * (1 - w[..., None]) + neu * w[..., None], w


def bogen(stufe: int) -> None:
    teile = []
    for n in naehte(stufe):
        for p in sorted(ordner(*n).glob("s*.png")):
            alt, neu, _ = streifen(*n, int(p.stem[1:]))
            teile += [alt, neu] if p.stem == "s1" else [neu]
    blatt = np.concatenate([np.pad(t[:, GEMALT - 180:GEMALT + 180], ((0, 0), (0, 10), (0, 0))) for t in teile], 1)
    ausbessern.PROBEBILDER.mkdir(parents=True, exist_ok=True)
    ziel = ausbessern.PROBEBILDER / f"naehte-{stufe}.jpg"
    Image.fromarray(blatt.round().astype(np.uint8)).save(ziel, quality=90)
    print(ziel)


def liefern(stufe: int) -> None:
    laeufe: dict[str, list[dict]] = {a: [] for a in ABSCHNITTE}
    for _, links, rechts in naehte(stufe):
        for a in (links, rechts):
            laeufe[a].append({"naht": f"{links}|{rechts}", "seed": GEWAEHLT.get((stufe, links), SEED)})
    for faktor in (1, 2):
        bilder = {a: stand(a, stufe, faktor) for a in ABSCHNITTE}
        halb, breite = GEMALT * faktor // 2, ERSETZT * faktor // 2
        for n in naehte(stufe):
            _, links, rechts = n
            _, neu, _ = streifen(*n, GEWAEHLT.get((stufe, links), SEED), faktor)
            bild = Image.fromarray(neu.round().clip(0, 255).astype(np.uint8)).resize((2 * halb, HOEHE * faktor // 2), Image.LANCZOS)
            # nur der ersetzte Teil; an seinem Rand ist die Deckung 0, dort steht das Alte
            bilder[links].paste(bild.crop((halb - breite, 0, halb, bild.height)), (bilder[links].width - breite, 0))
            bilder[rechts].paste(bild.crop((halb, 0, halb + breite, bild.height)), (0, 0))
        for a, bild in bilder.items():
            ziel = ausbessern.WURZEL / ausbessern.BILDER / f"{RAUM}/{a}-{stufe}{'@2x' if faktor == 2 else ''}.webp"
            bild.save(ziel, quality=ausbessern.GUETE[faktor], method=6)
    for a in ABSCHNITTE:
        ziel = ausbessern.WURZEL / ausbessern.BILDER / f"{RAUM}/{a}-{stufe}.webp"
        herkunft = json.loads(ziel.with_suffix(".herkunft.json").read_text())
        ausbessern.herkunft_schreiben(ziel, {**herkunft, "naehte_geschlossen": {
            "werkzeug": "werkzeuge/raeume/naehte.py", "vorlage_revision": revision(a, stufe), "geliefert": time.strftime("%Y-%m-%d"), "laeufe": laeufe[a]}})
    print(f"Stufe {stufe} geliefert")


def main() -> None:
    befehl = next((a for a in sys.argv[1:] if not a.startswith("--")), "")
    seeds = [int(x) for x in next((a.split("=", 1)[1] for a in sys.argv if a.startswith("--seeds=")), "1,2").split(",")]
    stufen = [int(x) for x in next((a.split("=", 1)[1] for a in sys.argv if a.startswith("--stufen=")), ",".join(map(str, STUFEN))).split(",")]
    for stufe in stufen:
        if befehl == "erzeugen":
            for n in naehte(stufe):
                erzeugen(*n, seeds)
        elif befehl == "bogen":
            bogen(stufe)
        elif befehl == "liefern":
            liefern(stufe)
        else:
            raise SystemExit(__doc__)


if __name__ == "__main__":
    main()
