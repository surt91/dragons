"""Probe: vorhandene Raumbilder der App in den gewählten Stil umzeichnen – oder neu generieren?

Zeichnet fünf verschiedene Bilder der App (Übersicht, Stadt, Händlerhof, Labor, Sprites) als Bearbeitung in den Stil
`papier-federaquarell` um, erzeugt zum Vergleich neue Bilder aus dem Text der Raum-Pipeline und misst, wie
deckungsgleich die Umzeichnung ist. Liest die App und die Werkzeuge nur; schreibt nur in diesen Ordner.

Aufruf (aus dem Projektwurzelverzeichnis; erzeugt lokal über ComfyUI):
    python3 -I prototypen/stilproben/raeume-umzeichnen/umzeichnen.py erzeugen [motiv …] [--seeds=2,3] [--fassung=a] [--neu]
    python3 -I prototypen/stilproben/raeume-umzeichnen/umzeichnen.py neu [motiv …] [--seeds=2,3] [--druck]
    python3 -I prototypen/stilproben/raeume-umzeichnen/umzeichnen.py richten <motiv> <fassung> <seed>   # affin auf die Vorlage legen
    python3 -I prototypen/stilproben/raeume-umzeichnen/umzeichnen.py messen      # messwerte.json
    python3 -I prototypen/stilproben/raeume-umzeichnen/umzeichnen.py probeszene <hintergrund> <sprite>  # Gebäude auf der Übersicht
    python3 -I prototypen/stilproben/raeume-umzeichnen/umzeichnen.py boegen      # bogen-<motiv>.webp, anker-<motiv>.webp

Rohbilder (PNG in Arbeitsgröße) liegen in roh/ (nicht versioniert), die Ergebnisse in Bühnengröße als WebP in bilder/.
"""

from __future__ import annotations

import json
import re
import sys
import time
from dataclasses import dataclass, field
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage, signal

HIER = Path(__file__).resolve().parent
WURZEL = HIER.parents[2]
sys.path.insert(0, str(WURZEL / "werkzeuge" / "stile"))
sys.path.insert(0, str(WURZEL / "werkzeuge" / "comfyui"))
sys.path.insert(0, str(WURZEL / "werkzeuge" / "raeume"))

APP = WURZEL / "packages" / "app" / "src" / "raeume"
ROH = HIER / "roh"
BILDER = HIER / "bilder"
SEEDS = (2, 3)      # Seed 1 lieferte beim Umzeichnen in allen Stilen Nieten (werkzeuge/stile/README.md)


# ================================================================ Prompts

def _stil():
    from stile import GEWAEHLT, STILE  # noqa: PLC0415
    return STILE[GEWAEHLT]


def _umzeichnen() -> str:
    from proben import UMZEICHNEN  # noqa: PLC0415
    return UMZEICHNEN


# Fassungen der Umzeichnen-Vorlage. {szene}/{objekt}/{druck} kommen aus dem Stil.
# „druck“ ist nur das Druckbild (Feder + Aquarell) ohne die Sätze zur Papierbühne – siehe README, Befunde.
DRUCK = ("A hand-coloured pen drawing like a naturalist's study, filling the whole image from edge to edge: firm, "
         "lively line work in warm brown ink with fine parallel hatching in the shadows, washed over with "
         "transparent watercolour in natural colours so that the ink lines show through everywhere, on cream paper "
         "that is left open for the lights. Everything is tinted in pale, restrained washes: bright, light and "
         "airy, no dark areas, no opaque paint, no smooth digital shading, no painted light effects, no white "
         "borders or white outlines around anything.")
DRUCK_OBJEKT = ("A hand-coloured pen drawing like a naturalist's study: firm, lively line work in warm brown ink "
                "with fine parallel hatching in the shadows, washed over with transparent watercolour in natural "
                "colours so that the ink lines show through everywhere, the cream paper left open for the lights. "
                "No opaque paint, no smooth digital shading, no white border, white outline or sticker edge around "
                "it, no cast shadow.")

# wie DRUCK, aber mit benannten Farben statt „pale, restrained“ (Außenbilder wurden mit DRUCK fast farblos)
DRUCK_FARBIG = DRUCK.replace(
    "Everything is tinted in pale, restrained washes: bright, light and airy, no dark areas,",
    "Everything is washed in clear, light watercolour colours – meadows in fresh light green, trees in soft greens, "
    "earth and paths in warm ochre, roofs, walls and wood in their natural colours, the sky a very pale blue wash – "
    "bright and airy with the paper showing through, no dark areas,")
_HALTEN = (" Keep exactly the same scene, composition, viewpoint, objects and proportions as in the picture, every "
           "object stays at exactly the same place and size; only the technique changes.")

FASSUNGEN = {
    # a: genau wie bei der Box (proben.UMZEICHNEN + Stil.szene)
    "a": lambda: _umzeichnen().format(stil=_stil().szene),
    # b: nur das Druckbild, ohne Papierbühne; Wortlaut für Außenbilder („scene“ statt „room“)
    "b": lambda: ("Redraw this picture in a completely different technique. " + DRUCK + " Keep exactly the same "
                  "scene, composition, viewpoint, objects and proportions as in the picture, every object stays at "
                  "exactly the same place and size; only the technique changes."),
    # c: wie b, aber farbig benannt (für Außenbilder)
    "c": lambda: "Redraw this picture in a completely different technique. " + DRUCK_FARBIG + _HALTEN,
    # …h: derselbe Text, aber die Vorlage wird vorher aufgehellt und entsättigt (siehe referenz())
    "ah": lambda: FASSUNGEN["a"](),
    "bh": lambda: FASSUNGEN["b"](),
    "ch": lambda: FASSUNGEN["c"](),
    # Sprites: Stil.objekt, Umriss halten
    "objekt": lambda: ("Redraw this picture in a completely different technique. " + _stil().objekt + " Keep "
                       "exactly the same object, outline, silhouette, viewpoint, details and proportions as in the "
                       "picture, at exactly the same place and size, on the same plain background; only the "
                       "technique changes."),
    # Sprites: nur Druckbild (ohne „flat paper cut-out … completely flat“)
    "objekt-b": lambda: ("Redraw this picture in a completely different technique. " + DRUCK_OBJEKT + " Keep "
                         "exactly the same object, outline, silhouette, viewpoint, details and proportions as in "
                         "the picture, at exactly the same place and size, on the same plain background; only the "
                         "technique changes."),
}

# Inhalte für die Neu-Erzeugung: Wortlaut der Raum-Pipeline (Quelle je Eintrag), Kamera aus bausteine.KAMERA
INHALT_NEU = {
    # werkzeuge/raeume/katalog.py, Eintrag „markt“ (ohne Aushänge: das Brett ist in der App leer geflickt)
    "stadt": ("strasse",
              "A wide panoramic view of the market square of a small medieval fantasy town on a sunny day. "
              "From left to right along the back of the large cobbled square: a dragon dealer's yard with a barn "
              "bearing a painted dragon sign, and in front of it a large, completely empty paddock enclosed by a "
              "sturdy wooden rail fence; a precision mechanic's shop with a big bay shop window whose display "
              "shelves are empty; a hiring hall for farmhands and servants with a covered porch and an empty "
              "wooden bench; a large, empty wooden notice board standing free on the square; and at the right a "
              "dignified stone guild hall of the dragon breeders' association with columns, a flag and a dragon "
              "coat of arms above the door. No people, no animals."),
    # prototypen/spikes/raumansicht/bilder_generieren.py, „labor-innen“ + Ausbau „labor-innen-2“ in einem Satz
    "labor": ("innen",
              "The interior of a cosy laboratory of a dragon breeder in a fantasy world. Stone back wall with two "
              "tall arched windows letting in warm light. Along the back wall stand two long sturdy wooden "
              "workbenches whose tabletops are completely empty and clear, nothing on the tables. Tall bookshelves "
              "full of old books on the side walls, a brass chandelier with candles hanging from the ceiling, a "
              "large anatomical chart of a dragon skeleton on the back wall between the windows, a patterned rug "
              "on the wide, empty wooden plank floor in front."),
    # prototypen/spikes/raumansicht/bilder_generieren.py, „hof-v2“ (ohne „storybook painting“ und „golden light“)
    "uebersicht": ("hof",
                   "A small dragon breeding estate in a green valley. A winding dirt road enters from the bottom "
                   "edge and branches into paths leading to six large empty building plots: flat, cleared, "
                   "diamond-shaped patches of bare light-brown earth, each bordered by a few stones, spread over "
                   "the meadow with generous space between them. No buildings at all, no houses, no huts, no "
                   "fences. A small stream with a wooden bridge, a little pond, scattered trees, bushes and "
                   "wildflowers, forest at the left and right borders, rolling hills and distant mountains at the "
                   "top edge. Peaceful summer day."),
}


def prompt_neu(motiv: str, druck: bool = False) -> str:
    """Neu-Prompt wie in der Raum-Pipeline: Stil-Satz + Kamera + Inhalt. `druck`: statt Stil.szene (Papierbühne) nur
    das Druckbild – die Papierbühne malt das Modell als Papiermodell auf weißem Grund (siehe README)."""
    from bausteine import KAMERA  # noqa: PLC0415
    kamera, inhalt = INHALT_NEU[motiv]
    if druck:
        return " ".join([DRUCK if kamera == "innen" else DRUCK_FARBIG, KAMERA[kamera], inhalt])
    # Innenräume: Darstellung des Stils (Papierbühne); Übersicht und Straße: Kamera der Raum-Pipeline, weil die
    # Darstellung „uebersicht“ des Stils aufgestellte Gebäude-Ausschnitte verlangt und die App Gebäude als Sprites setzt
    blick = _stil().darstellung["innen"] + " No people, no animals." if kamera == "innen" else KAMERA[kamera]
    return " ".join([_stil().szene, blick, inhalt])


# ================================================================ Motive

@dataclass(frozen=True)
class Motiv:
    kennung: str
    titel: str
    quelle: str                 # Schlüssel in packages/app/src/raeume/bilder/
    arbeit: tuple[int, int]     # Arbeitsgröße des Modells
    daten: str = ""             # Datei in daten/ und Name der Variante: "labor.ts:LABOR_2"
    sprite: bool = False
    fassungen: tuple[str, ...] = ("a",)
    pruefanker: tuple[str, ...] = ()
    neu: str = ""               # Schlüssel in INHALT_NEU


MOTIVE = {m.kennung: m for m in (
    Motiv("uebersicht", "Übersicht des Gestüts (Hof, Sommer)", "hof/hof-sommer", (1664, 928), "hof.ts:HOF",
          fassungen=("a", "b"), pruefanker=("stall-2", "labor-2", "kontor-1", "frei-2"), neu="uebersicht"),
    Motiv("stadt", "Stadt mit Markt (Panorama)", "stadt/stadt", (2688, 928), "stadt.ts:STADT",
          fassungen=("a", "b"), pruefanker=("haendler", "bewerber-3", "plakat-2"), neu="stadt"),
    Motiv("haendlerhof", "Außenraum: Händlerhof (Panorama)", "haendlerhof/haendlerhof", (2688, 928),
          "haendlerhof.ts:HAENDLERHOF", fassungen=("a", "b"), pruefanker=("platz-1", "platz-2", "haendlerin")),
    Motiv("labor", "Innenraum: Labor, Stufe 2", "labor/labor-2", (1664, 928), "labor.ts:LABOR_2",
          fassungen=("a", "b"), pruefanker=("pigmentprisma", "messstand", "tieraerztin"), neu="labor"),
    Motiv("sprite-stall", "Sprite: Stall der Übersicht, Stufe 2", "hof/stall-2", (1024, 1024), sprite=True,
          fassungen=("objekt", "objekt-b", "a")),     # „a“ (Szenen-Satz) nur als Beleg für den weißen Schnittrand
    Motiv("sprite-messstand", "Sprite: Messstand (Requisite im Labor)", "labor/messstand", (1024, 1024),
          sprite=True, fassungen=("objekt", "objekt-b")),
)}

GRUND = (150, 150, 150)     # Unterlage der Sprites (wie werkzeuge/raeume/erzeugen.py: neutrales Grau)


def original(m: Motiv) -> Image.Image:
    return Image.open(APP / "bilder" / f"{m.quelle}.webp")


def sprite_lage(m: Motiv) -> tuple[int, int, int, int]:
    """Lage des Sprites auf der Arbeitsfläche: (x, y, breite, hoehe), mittig, ganzzahlig vergrößert."""
    b, h = original(m).size
    f = min(m.arbeit[0] * 0.86 / b, m.arbeit[1] * 0.86 / h)
    nb, nh = round(b * f), round(h * f)
    return (m.arbeit[0] - nb) // 2, (m.arbeit[1] - nh) // 2, nb, nh


def referenz(m: Motiv, hell: bool = False) -> Path:
    """Vorlage als PNG in Arbeitsgröße (Sprites auf grauer Unterlage). `hell`: Vorlage vorher halb entsättigen und
    zur Hälfte mit Papierweiß mischen – nimmt dem Modell die dunklen, satten Flächen, an denen es sonst klebt."""
    ziel = ROH / f"ref-{m.kennung}{'-hell' if hell else ''}.png"
    ROH.mkdir(parents=True, exist_ok=True)
    if m.sprite:
        x, y, nb, nh = sprite_lage(m)
        flaeche = Image.new("RGBA", m.arbeit, (*GRUND, 255))
        gross = original(m).convert("RGBA").resize((nb, nh), Image.LANCZOS)
        flaeche.alpha_composite(gross, (x, y))
        flaeche.convert("RGB").save(ziel)
    else:
        bild = original(m).convert("RGB").resize(m.arbeit, Image.LANCZOS)
        if hell:
            bild = Image.blend(bild, bild.convert("L").convert("RGB"), 0.5)
            bild = Image.blend(bild, Image.new("RGB", bild.size, (250, 244, 228)), 0.5)
        bild.save(ziel)
    return ziel


def ergebnis_pfad(m: Motiv, fassung: str, seed: int) -> Path:
    return BILDER / f"{m.kennung}-{fassung}-s{seed}.webp"


def _erzeugen(text: str, roh: Path, groesse: tuple[int, int], seed: int, ref: Path | None) -> float:
    import qwen  # noqa: PLC0415
    for versuch in range(4):
        try:
            return qwen.erzeugen(text, roh, breite=groesse[0], hoehe=groesse[1], seed=seed, turbo=True,
                                 referenzen=[ref] if ref else None)
        except Exception as fehler:  # noqa: BLE001 – GPU wird geteilt: Zeitüberschreitungen wiederholen
            print(f"  Versuch {versuch + 1} fehlgeschlagen: {fehler}", flush=True)
            time.sleep(10)
    raise RuntimeError(f"{roh.name}: nach vier Versuchen kein Bild")


def _ablegen(roh: Path, ziel: Path, m: Motiv, meta: dict) -> None:
    """Rohbild in die Größe der Vorlage bringen (strecken, nicht zuschneiden) und als WebP ablegen."""
    BILDER.mkdir(parents=True, exist_ok=True)
    bild = Image.open(roh).convert("RGB")
    if m.sprite and meta.get("art") == "umgezeichnet":
        x, y, nb, nh = sprite_lage(m)
        vorlage = original(m).convert("RGBA")
        teil = bild.crop((x, y, x + nb, y + nh)).resize(vorlage.size, Image.LANCZOS).convert("RGBA")
        teil.putalpha(vorlage.getchannel("A"))          # Silhouette der Vorlage übernehmen
        teil.save(ziel, quality=90, method=6)
        # zusätzlich das ganze Blatt (mit Unterlage) für die Messung der Silhouette
        bild.save(ziel.with_name(ziel.stem + "-blatt.webp"), quality=85, method=6)
    else:
        bild.resize(original(m).size, Image.LANCZOS).save(ziel, quality=88, method=6)
    ziel.with_suffix(".json").write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n")


def erzeugen(motive: list[str], seeds: tuple[int, ...], fassungen: list[str] | None, neu: bool) -> None:
    import qwen  # noqa: PLC0415
    for k in motive:
        m = MOTIVE[k]
        for fassung in (fassungen or m.fassungen):
            hell = fassung.endswith("h") and not m.sprite
            ref = referenz(m, hell)
            text = FASSUNGEN[fassung]()
            for seed in seeds:
                ziel = ergebnis_pfad(m, fassung, seed)
                if ziel.exists() and not neu:
                    continue
                roh = ROH / f"{ziel.stem}.png"
                dauer = _erzeugen(text, roh, m.arbeit, seed, ref)
                _ablegen(roh, ziel, m, {"art": "umgezeichnet", "motiv": k, "fassung": fassung, "seed": seed,
                                        "vorlage": f"packages/app/src/raeume/bilder/{m.quelle}.webp",
                                        "vorlage_aufgehellt": hell,
                                        "arbeitsgroesse": list(m.arbeit), "modell": qwen.MODELL_TURBO,
                                        "prompt": text, "dauer": round(dauer, 1)})
                print(f"{ziel.name}: {dauer:.1f} s", flush=True)


def neu_erzeugen(motive: list[str], seeds: tuple[int, ...], neu: bool, druck: bool = False) -> None:
    import qwen  # noqa: PLC0415
    for k in motive:
        m = MOTIVE[k]
        if not m.neu:
            continue
        text = prompt_neu(m.neu, druck)
        for seed in seeds:
            ziel = BILDER / f"{m.kennung}-neu-{'druck-' if druck else ''}s{seed}.webp"
            if ziel.exists() and not neu:
                continue
            roh = ROH / f"{ziel.stem}.png"
            dauer = _erzeugen(text, roh, m.arbeit, seed, None)
            _ablegen(roh, ziel, m, {"art": "neu", "motiv": k, "seed": seed, "arbeitsgroesse": list(m.arbeit),
                                    "modell": qwen.MODELL_TURBO, "prompt": text, "dauer": round(dauer, 1)})
            print(f"{ziel.name}: {dauer:.1f} s", flush=True)


# ================================================================ Raumdaten der App lesen (nur lesen)

def raumdaten(m: Motiv) -> dict:
    """Anker und Flächen einer Variante aus daten/<raum>.ts (einfaches Auslesen per Muster)."""
    if not m.daten:
        return {"anker": {}, "flaechen": {}}
    datei, name = m.daten.split(":")
    text = (APP / "daten" / datei).read_text()
    start = text.index(f"export const {name}")
    naechste = text.find("export const", start + 10)
    block = text[start:naechste if naechste > 0 else len(text)]
    anker = {}
    for treffer in re.finditer(r"['\"]?([\w-]+)['\"]?:\s*\{\s*x:\s*(\d+),\s*y:\s*(\d+)([^}]*)\}", block):
        rest = dict(re.findall(r"(\w+):\s*([\d.]+)", treffer.group(4)))
        anker[treffer.group(1)] = {"x": int(treffer.group(2)), "y": int(treffer.group(3)),
                                   **{k: float(v) for k, v in rest.items()}}
    flaechen = {}
    for treffer in re.finditer(r"(\w+):\s*(\[\[[\d,\s\[\]]+\]\])", block):
        flaechen[treffer.group(1)] = json.loads(treffer.group(2))
    if "...AUSGANG" in block:
        flaechen["ausgang"] = [[0, 872], [1600, 872], [1600, 900], [0, 900]]
    return {"anker": anker, "flaechen": flaechen}


# ================================================================ Messung

def grau(bild: Image.Image) -> np.ndarray:
    return np.asarray(bild.convert("L"), np.float32)


def kantenstaerke(g: np.ndarray, sigma: float) -> np.ndarray:
    w = ndimage.gaussian_filter(g, sigma)
    return np.hypot(ndimage.sobel(w, 0), ndimage.sobel(w, 1))


def kanten(g: np.ndarray, sigma: float = 3.0, anteil: float = 0.10) -> np.ndarray:
    """Strukturkanten: die stärksten `anteil` der Gradienten nach kräftiger Glättung (unterdrückt Schraffur)."""
    s = kantenstaerke(g, sigma)
    return s >= np.quantile(s, 1 - anteil)


def wiederkehr(a: np.ndarray, b: np.ndarray, radius: int) -> float:
    """Anteil der Kantenpixel aus a, die in b innerhalb von `radius` Pixeln eine Kante finden."""
    abstand = ndimage.distance_transform_edt(~b)
    return float((abstand[a] <= radius).mean())


def kantenmasse(orig: np.ndarray, erg: np.ndarray) -> dict:
    ko, ke = kanten(orig), kanten(erg)
    zufall = np.roll(ke, ke.shape[1] // 3, axis=1)[::-1]       # dasselbe Kantenbild, verschoben und gestürzt
    return {
        "wiederkehr_3px": round(wiederkehr(ko, ke, 3), 3),      # Original-Kanten, die im Ergebnis wiederkehren
        "wiederkehr_6px": round(wiederkehr(ko, ke, 6), 3),
        "neue_kanten_6px": round(1 - wiederkehr(ke, ko, 6), 3),  # Ergebnis-Kanten ohne Vorbild im Original
        "zufall_3px": round(wiederkehr(ko, zufall, 3), 3),      # Vergleichswert: gleich dichte, unpassende Kanten
        "zufall_6px": round(wiederkehr(ko, zufall, 6), 3),
    }


def verschiebung(so: np.ndarray, se: np.ndarray, x: int, y: int, halb=(60, 45), suche: int = 30
                 ) -> tuple[int, int, float, float]:
    """Lage eines Ausschnitts des Originals im Ergebnis: normierte Kreuzkorrelation der Kantenstärke.
    Rückgabe dx, dy, Güte (0–1) und Struktur des Ausschnitts (Streuung der Kantenstärke)."""
    h, w = so.shape
    x0, x1, y0, y1 = max(0, x - halb[0]), min(w, x + halb[0]), max(0, y - halb[1]), min(h, y + halb[1])
    t = so[y0:y1, x0:x1]
    struktur = float(t.std())
    t = t - t.mean()
    fx0, fx1, fy0, fy1 = max(0, x0 - suche), min(w, x1 + suche), max(0, y0 - suche), min(h, y1 + suche)
    f = se[fy0:fy1, fx0:fx1]
    eins = np.ones_like(t)
    zaehler = signal.fftconvolve(f, t[::-1, ::-1], "valid")
    s1 = signal.fftconvolve(f, eins, "valid")
    s2 = signal.fftconvolve(f * f, eins, "valid")
    nenner = np.sqrt(np.maximum(s2 - s1 * s1 / t.size, 1e-6)) * (np.sqrt((t * t).sum()) + 1e-6)
    g = zaehler / nenner
    iy, ix = np.unravel_index(np.argmax(g), g.shape)
    return int(fx0 + ix - x0), int(fy0 + iy - y0), float(g[iy, ix]), struktur


def _feld(orig: np.ndarray, erg: np.ndarray, schritt: int = 100, suche: int = 60) -> tuple[np.ndarray, np.ndarray]:
    """Versatz auf einem Raster: je Ausschnitt 120 × 90 px die beste Lage im Umkreis von ±`suche` px.
    Rückgabe: Punkte (n, 2) und Werte (n, 4: dx, dy, Güte, Struktur)."""
    so, se = kantenstaerke(orig, 2.0), kantenstaerke(erg, 2.0)
    h, w = orig.shape
    punkte, werte = [], []
    for y in range(schritt // 2 + 20, h - 40, schritt):
        for x in range(schritt // 2 + 20, w - 50, schritt):
            punkte.append((x, y))
            werte.append(verschiebung(so, se, x, y, suche=suche))
    return np.array(punkte, float), np.array(werte, float)


def ausgleich(punkte: np.ndarray, werte: np.ndarray) -> tuple[np.ndarray, np.ndarray] | None:
    """Affine Abbildung Original → Ergebnis (q = M·[x, y, 1]) aus den sicher wiedergefundenen Ausschnitten,
    mit zweimaligem Aussortieren von Ausreißern. Rückgabe: M (2 × 3) und die Maske der benutzten Ausschnitte."""
    brauchbar = (werte[:, 3] >= np.quantile(werte[:, 3], 0.25)) & (werte[:, 2] >= 0.4)
    if brauchbar.sum() < 12:
        return None
    a = np.column_stack([punkte, np.ones(len(punkte))])
    ziel = punkte + werte[:, :2]
    maske = brauchbar.copy()
    m = None
    for _ in range(3):
        m = np.linalg.lstsq(a[maske], ziel[maske], rcond=None)[0].T
        rest = np.hypot(*(a @ m.T - ziel).T)
        maske = brauchbar & (rest <= max(4.0, 2.5 * np.median(rest[maske])))
        if maske.sum() < 12:
            return None
    return m, maske


def versatzfeld(orig: np.ndarray, erg: np.ndarray) -> dict:
    punkte, werte = _feld(orig, erg)
    struktur, guete = werte[:, 3], werte[:, 2]
    betrag = np.hypot(werte[:, 0], werte[:, 1])
    brauchbar = struktur >= np.quantile(struktur, 0.25)         # strukturlose Flächen (Himmel, Wiese) auslassen
    sicher = brauchbar & (guete >= 0.4)
    aus = {
        "ausschnitte": int(brauchbar.sum()),
        "wiedergefunden": round(float(sicher.sum() / max(1, brauchbar.sum())), 3),   # Güte ≥ 0,4
        "guete_median": round(float(np.median(guete[brauchbar])), 3),
        "versatz_median_px": round(float(np.median(betrag[sicher])), 1) if sicher.any() else None,
        "versatz_p90_px": round(float(np.quantile(betrag[sicher], 0.9)), 1) if sicher.any() else None,
        "anteil_bis_5px": round(float((betrag[sicher] <= 5).sum() / max(1, brauchbar.sum())), 3),
    }
    fit = ausgleich(punkte, werte)
    if fit:
        m, maske = fit
        h, w = orig.shape
        mitte = m @ np.array([w / 2, h / 2, 1.0]) - np.array([w / 2, h / 2])
        rest = np.hypot(*((np.column_stack([punkte, np.ones(len(punkte))]) @ m.T) - (punkte + werte[:, :2])).T)
        aus["ausgleich"] = {
            "massstab_x": round(float(m[0, 0]), 4), "massstab_y": round(float(m[1, 1]), 4),
            "verschub_mitte_px": [round(float(mitte[0]), 1), round(float(mitte[1]), 1)],
            "rest_median_px": round(float(np.median(rest[sicher])), 1),
            "rest_p90_px": round(float(np.quantile(rest[sicher], 0.9)), 1),
            "matrix": [[round(float(v), 5) for v in zeile] for zeile in m],
        }
    return aus


def gerichtet(orig: Image.Image, erg: Image.Image) -> tuple[Image.Image, np.ndarray] | None:
    """Ergebnis per affinem Ausgleich auf die Vorlage legen (gleichmäßige Stauchung/Verschiebung herausrechnen).
    Fehlende Ränder werden gespiegelt ergänzt."""
    erg = erg.convert("RGB")
    fit = ausgleich(*_feld(grau(orig), grau(erg)))
    if not fit:
        return None
    mat = fit[0]
    rand = 80
    gross = Image.fromarray(np.pad(np.asarray(erg), ((rand, rand), (rand, rand), (0, 0)), mode="reflect"))
    koeff = (mat[0, 0], mat[0, 1], mat[0, 2] + rand, mat[1, 0], mat[1, 1], mat[1, 2] + rand)
    return gross.transform(orig.size, Image.AFFINE, koeff, resample=Image.BICUBIC), mat


def richten(m: Motiv, pfad: Path) -> Path | None:
    aus = gerichtet(original(m), Image.open(pfad))
    if not aus:
        print(f"{pfad.stem}: kein Ausgleich möglich")
        return None
    ziel = pfad.with_name(pfad.stem + "-gerichtet.webp")
    aus[0].save(ziel, quality=88, method=6)
    print(f"{ziel.name}: Maßstab {aus[1][0, 0]:.4f} × {aus[1][1, 1]:.4f}")
    return ziel


def restfeld(orig: np.ndarray, erg: np.ndarray) -> dict:
    """Versatz nach dem Richten: Suche nur noch ±15 px (verhindert Fehltreffer an sich wiederholenden Mustern)."""
    punkte, werte = _feld(orig, erg, suche=15)
    brauchbar = werte[:, 3] >= np.quantile(werte[:, 3], 0.25)
    sicher = brauchbar & (werte[:, 2] >= 0.4)
    betrag = np.hypot(werte[:, 0], werte[:, 1])[sicher]
    if not len(betrag):
        return {}
    return {"wiedergefunden": round(float(sicher.sum() / brauchbar.sum()), 3),
            "versatz_median_px": round(float(np.median(betrag)), 1),
            "versatz_p90_px": round(float(np.quantile(betrag, 0.9)), 1),
            "anteil_bis_3px": round(float((betrag <= 3).sum() / brauchbar.sum()), 3),
            "anteil_bis_5px": round(float((betrag <= 5).sum() / brauchbar.sum()), 3)}


def stilmasse(bild: Image.Image) -> dict:
    """Grobe Kennzahlen zum Druckbild: hell, zart getönt, kaum dunkle Flächen?"""
    hsv = np.asarray(bild.convert("RGB").convert("HSV"), np.float32)
    return {"helligkeit": round(float(hsv[..., 2].mean()), 1), "saettigung": round(float(hsv[..., 1].mean()), 1),
            "dunkel_anteil": round(float((hsv[..., 2] < 80).mean()), 3)}


def ankermasse(m: Motiv, orig: np.ndarray, erg: np.ndarray, suche: int = 60) -> dict:
    """Je Anker: Wohin ist der Bildausschnitt (120 × 90 px) um den Anker gewandert? Güte unter ~0,4: unsicher
    (wenig Struktur am Anker, z. B. Wiese oder Boden)."""
    so, se = kantenstaerke(orig, 2.0), kantenstaerke(erg, 2.0)
    aus = {}
    for name, a in raumdaten(m)["anker"].items():
        dx, dy, g, _ = verschiebung(so, se, a["x"], a["y"], suche=suche)
        aus[name] = {"dx": dx, "dy": dy, "guete": round(g, 2)}
    return aus


def spritemasse(m: Motiv, blatt: Image.Image) -> dict:
    """Silhouette des umgezeichneten Sprites (Abweichung von der grauen Unterlage) gegen das Alpha der Vorlage."""
    x, y, nb, nh = sprite_lage(m)
    alpha = np.zeros(m.arbeit[::-1], bool)
    a = np.asarray(original(m).convert("RGBA").getchannel("A").resize((nb, nh), Image.LANCZOS)) > 128
    alpha[y:y + nh, x:x + nb] = a
    rgb = np.asarray(blatt.convert("RGB").resize(m.arbeit, Image.LANCZOS), np.float32)
    rand = np.concatenate([rgb[:12].reshape(-1, 3), rgb[-12:].reshape(-1, 3)])
    grund = np.median(rand, axis=0)                              # Unterlage, wie das Modell sie wiedergibt
    figur = np.abs(rgb - grund).max(axis=2) > 22
    figur = ndimage.binary_fill_holes(ndimage.binary_opening(figur, iterations=2))
    schnitt, vereinigung = (alpha & figur).sum(), (alpha | figur).sum()
    innen = ndimage.binary_erosion(alpha, iterations=4)
    aussen = ~ndimage.binary_dilation(alpha, iterations=4)
    # Rand der Vorlage: 6 px breites Band innen an der Silhouette – zeigt es Unterlage (Figur geschrumpft)?
    band = alpha & ~ndimage.binary_erosion(alpha, iterations=6)
    return {
        "unterlage_rgb": [int(v) for v in grund],
        "iou": round(float(schnitt / vereinigung), 3),
        "vorlage_ohne_figur": round(float((innen & ~figur).sum() / alpha.sum()), 4),   # Löcher: Unterlage im Alpha
        "figur_ausserhalb": round(float((aussen & figur).sum() / alpha.sum()), 4),     # ginge beim Alpha-Übernehmen verloren
        "unterlage_im_randband": round(float((band & ~figur).sum() / band.sum()), 4),
    }


def messen() -> None:
    aus = {}
    for m in MOTIVE.values():
        if not m.sprite:
            aus[f"{m.kennung}-original"] = {"stil": stilmasse(original(m))}
        for pfad in sorted(BILDER.glob(f"{m.kennung}-*-s*.webp")):
            if pfad.stem.endswith(("-blatt", "-gerichtet")):
                continue
            eintrag: dict = {}
            if m.sprite:
                eintrag["silhouette"] = spritemasse(m, Image.open(pfad.with_name(pfad.stem + "-blatt.webp")))
            else:
                o, e = grau(original(m)), grau(Image.open(pfad))
                eintrag["kanten"] = kantenmasse(o, e)
                eintrag["feld"] = versatzfeld(o, e)
                eintrag["stil"] = stilmasse(Image.open(pfad))
                if "-neu-" not in pfad.stem:
                    eintrag["anker"] = ankermasse(m, o, e)
                    # Niete „Original mit Flecken“: das Bild bleibt dunkel; „verzogen“: Bühne verkleinert/verschoben
                    eintrag["niete_dunkel"] = eintrag["stil"]["dunkel_anteil"] >= 0.2
                    fit = eintrag["feld"].get("ausgleich")
                    eintrag["verzogen"] = (not fit) or max(abs(fit["massstab_x"] - 1), abs(fit["massstab_y"] - 1)) > 0.03
                    g = gerichtet(original(m), Image.open(pfad))
                    if g:
                        eg = grau(g[0])
                        eintrag["gerichtet"] = {"kanten": kantenmasse(o, eg), "feld": restfeld(o, eg),
                                                "anker": ankermasse(m, o, eg, suche=15)}
            aus[pfad.stem] = eintrag
            print(pfad.stem, flush=True)
    (HIER / "messwerte.json").write_text(json.dumps(aus, ensure_ascii=False, indent=1) + "\n")


# ================================================================ Bögen

def schrift(groesse: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    for pfad in ("/usr/share/fonts/TTF/DejaVuSans.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
                 "/usr/share/fonts/noto/NotoSans-Regular.ttf"):
        if Path(pfad).exists():
            return ImageFont.truetype(pfad, groesse)
    return ImageFont.load_default()


def ueberlagerung(orig: Image.Image, erg: Image.Image) -> Image.Image:
    """Ergebnis aufgehellt, darüber die Strukturkanten des Originals in Rot und die des Ergebnisses in Blau."""
    basis = Image.blend(erg.convert("RGB"), Image.new("RGB", erg.size, (255, 255, 255)), 0.45)
    feld = np.asarray(basis).copy()
    ko, ke = kanten(grau(orig), 2.0, 0.07), kanten(grau(erg), 2.0, 0.07)
    feld[ke & ~ko] = (40, 90, 255)
    feld[ko & ~ke] = (235, 30, 30)
    feld[ko & ke] = (60, 20, 60)
    return Image.fromarray(feld)


def ankerbild(m: Motiv, erg: Image.Image, masse: dict | None) -> Image.Image:
    bild = erg.convert("RGB").copy()
    z = ImageDraw.Draw(bild, "RGBA")
    f = schrift(15)
    daten = raumdaten(m)
    for name, punkte in daten["flaechen"].items():
        z.polygon([tuple(p) for p in punkte], outline=(255, 200, 0, 255), fill=(255, 200, 0, 28), width=3)
        z.text((punkte[0][0] + 6, punkte[0][1] + 4), name, fill=(120, 70, 0), font=f, stroke_width=2,
               stroke_fill=(255, 255, 255))
    for name, a in daten["anker"].items():
        x, y = a["x"], a["y"]
        if "h" in a:        # Requisite/Figur: Rahmen in Höhe h über dem Fußpunkt
            b = a.get("b", a["h"] * 0.5)
            z.rectangle([x - b / 2, y - a["h"], x + b / 2, y], outline=(0, 120, 255, 255), width=2)
        elif "b" in a:      # Gebäude: Standbreite
            z.line([x - a["b"] / 2, y, x + a["b"] / 2, y], fill=(0, 120, 255, 255), width=3)
        z.ellipse([x - 6, y - 6, x + 6, y + 6], fill=(255, 40, 40, 255), outline=(255, 255, 255, 255))
        text = name
        if masse and name in masse:
            w = masse[name]
            text += f" ({w['dx']:+d},{w['dy']:+d}; {w['guete']:.2f})"
        z.text((x + 9, y - 9), text, fill=(150, 0, 0), font=f, stroke_width=2, stroke_fill=(255, 255, 255))
    return bild


def _zeile(bild: Image.Image, titel: str, breite: int) -> Image.Image:
    hoehe = round(bild.height * breite / bild.width)
    blatt = Image.new("RGB", (breite, hoehe + 34), (250, 247, 240))
    blatt.paste(bild.convert("RGB").resize((breite, hoehe), Image.LANCZOS), (0, 34))
    ImageDraw.Draw(blatt).text((10, 6), titel, fill=(40, 30, 20), font=schrift(20))
    return blatt


def _stapeln(zeilen: list[Image.Image], spalten: int = 1) -> Image.Image:
    reihen = [zeilen[i:i + spalten] for i in range(0, len(zeilen), spalten)]
    breite = max(sum(b.width for b in r) + 8 * (len(r) - 1) for r in reihen)
    hoehe = sum(max(b.height for b in r) for r in reihen) + 8 * (len(reihen) - 1)
    blatt = Image.new("RGB", (breite, hoehe), (250, 247, 240))
    y = 0
    for r in reihen:
        x = 0
        for b in r:
            blatt.paste(b, (x, y))
            x += b.width + 8
        y += max(b.height for b in r) + 8
    return blatt


def _auf_papier(sprite: Image.Image, farbe=(236, 226, 204)) -> Image.Image:
    grund = Image.new("RGBA", sprite.size, (*farbe, 255))
    grund.alpha_composite(sprite.convert("RGBA"))
    return grund.convert("RGB")


# Auswahl für die Bögen: bestes Ergebnis (wird gerichtet, überlagert und mit Ankern gezeigt), ein zweiter Seed,
# typische Nieten und die neu generierten Bilder
BOGEN = {
    "uebersicht": dict(beste="c-s6", weitere=["c-s3"], nieten=["c-s2", "a-s3", "a-s5"], neu=["neu-s2", "neu-druck-s2"]),
    "stadt": dict(beste="c-s5", weitere=["c-s7"], nieten=["c-s2", "a-s4"], neu=["neu-s2", "neu-druck-s2"]),
    "haendlerhof": dict(beste="ch-s3", weitere=["c-s5"], nieten=["c-s2", "a-s4"], neu=[]),
    "labor": dict(beste="ah-s3", weitere=["a-s4"], nieten=["c-s4", "b-s3"], neu=["neu-s2", "neu-druck-s3"]),
}


def boegen() -> None:
    werte = json.loads((HIER / "messwerte.json").read_text()) if (HIER / "messwerte.json").exists() else {}
    for m in MOTIVE.values():
        orig = original(m)
        if m.sprite:
            pfade = [p for p in sorted(BILDER.glob(f"{m.kennung}-*-s*.webp")) if not p.stem.endswith("-blatt")]
            teile = [_zeile(_auf_papier(orig), "Original", 430)]
            for p in pfade:
                w = werte.get(p.stem, {}).get("silhouette", {})
                blatt = Image.open(p.with_name(p.stem + "-blatt.webp"))
                x, y, nb, nh = sprite_lage(m)
                teile.append(_zeile(blatt.crop((x - 20, y - 20, x + nb + 20, y + nh + 20)),
                                    f"{p.stem.removeprefix(m.kennung + '-')}: Blatt, IoU {w.get('iou', '?')}", 430))
                teile.append(_zeile(_auf_papier(Image.open(p)), "… mit Alpha der Vorlage", 430))
            _stapeln(teile, 5).save(HIER / f"bogen-{m.kennung}.webp", quality=82, method=6)
            print(f"bogen-{m.kennung}.webp", flush=True)
            continue
        wahl = BOGEN[m.kennung]
        spalten, b = (1, 1800) if orig.width > 2000 else (2, 1000)
        beste = BILDER / f"{m.kennung}-{wahl['beste']}.webp"
        w = werte.get(beste.stem, {})
        g = w.get("gerichtet", {})
        ziel = richten(m, beste)
        ger = Image.open(ziel)
        ankerbild(m, ger, g.get("anker")).save(HIER / f"anker-{m.kennung}.webp", quality=82, method=6)
        fit = w.get("feld", {}).get("ausgleich", {})
        teile = [
            _zeile(orig, "Original (App)", b),
            _zeile(ger, f"umgezeichnet {wahl['beste']}, gerichtet (Maßstab {fit.get('massstab_x')} × "
                        f"{fit.get('massstab_y')}): Restversatz Median {g.get('feld', {}).get('versatz_median_px')} px, "
                        f"90 % ≤ {g.get('feld', {}).get('versatz_p90_px')} px", b),
            _zeile(ueberlagerung(orig, Image.open(beste)), f"Überlagerung roh (nur gestreckt): Versatz Median "
                   f"{w.get('feld', {}).get('versatz_median_px')} px – rot = Kante nur im Original, blau = nur im Ergebnis", b),
            _zeile(ueberlagerung(orig, ger), "Überlagerung gerichtet", b),
            _zeile(Image.blend(orig.convert("RGB"), ger, 0.5), "Original und gerichtetes Ergebnis je 50 %", b),
            _zeile(ankerbild(m, ger, g.get("anker")), "Anker (rot; dx, dy; Güte) und Flächen (gelb) der App auf dem "
                                                      "gerichteten Ergebnis", b),
        ]
        for kurz in wahl["weitere"]:
            teile.append(_zeile(Image.open(BILDER / f"{m.kennung}-{kurz}.webp"), f"zweiter Seed: {kurz} (roh)", b))
        for kurz in wahl["nieten"]:
            teile.append(_zeile(Image.open(BILDER / f"{m.kennung}-{kurz}.webp"), f"Niete: {kurz}", b))
        for kurz in wahl["neu"]:
            teile.append(_zeile(Image.open(BILDER / f"{m.kennung}-{kurz}.webp"),
                                f"neu generiert: {kurz} ({'nur Druckbild' if 'druck' in kurz else 'Stil-Satz der Papierbühne'})", b))
        _stapeln(teile, spalten).save(HIER / f"bogen-{m.kennung}.webp", quality=80, method=6)
        print(f"bogen-{m.kennung}.webp", flush=True)


def probeszene(grund: str, sprite: str, anker: str = "stall-2") -> None:
    """Umgezeichnetes Gebäude-Sprite (mit dem Alpha der Vorlage) wie in der App auf die umgezeichnete Übersicht
    setzen: Breite `b` des Ankers, Fußpunkt und Schatten-Ebene (multiply, `schattenVersatz`) aus dem Manifest der
    App. Links mit dem Original-Sprite, rechts mit dem umgezeichneten; darunter ein vergrößerter Ausschnitt."""
    m = MOTIVE["uebersicht"]
    manifest = json.loads((APP / "bilder" / "manifest.json").read_text())
    eintrag = manifest[MOTIVE["sprite-stall"].quelle]
    a = raumdaten(m)["anker"][anker]
    schatten = Image.open(APP / "bilder" / manifest[eintrag["schatten"]]["datei"]).convert("RGB")
    teile = []
    for titel, quelle in (("Original-Sprite auf umgezeichneter Übersicht", APP / "bilder" / eintrag["datei"]),
                          ("umgezeichnetes Sprite mit Alpha der Vorlage", BILDER / f"{sprite}.webp")):
        szene = Image.open(BILDER / f"{grund}.webp").convert("RGB")
        bild = Image.open(quelle).convert("RGBA")
        f = a["b"] / bild.width
        gross = bild.resize((round(bild.width * f), round(bild.height * f)), Image.LANCZOS)
        x0 = round(a["x"] - eintrag["fuss"][0] * gross.width)
        y0 = round(a["y"] - eintrag["fuss"][1] * gross.height)
        sch = schatten.resize((round(schatten.width * f), round(schatten.height * f)), Image.LANCZOS)
        sx, sy = x0 + round(eintrag["schattenVersatz"][0] * f), y0 + round(eintrag["schattenVersatz"][1] * f)
        feld = np.asarray(szene, np.float32)
        teil = feld[sy:sy + sch.height, sx:sx + sch.width]
        teil *= np.asarray(sch, np.float32)[:teil.shape[0], :teil.shape[1]] / 255
        szene = Image.fromarray(feld.astype(np.uint8))
        szene.paste(gross, (x0, y0), gross)
        aus = szene.crop((x0 - 60, y0 - 40, x0 + gross.width + 100, y0 + gross.height + 60))
        teile.append(_zeile(aus.resize((aus.width * 2, aus.height * 2), Image.LANCZOS), titel, aus.width * 2))
        teile.append(_zeile(szene, titel, 1000))
    _stapeln([teile[0], teile[2], teile[1], teile[3]], 2).save(HIER / "probeszene-uebersicht.webp", quality=84, method=6)
    print("probeszene-uebersicht.webp")


def main() -> None:
    argumente = [a for a in sys.argv[1:] if not a.startswith("--")]
    if not argumente:
        raise SystemExit(__doc__)
    befehl, motive = argumente[0], argumente[1:] or list(MOTIVE)
    seeds = tuple(int(s) for s in next((a.split("=", 1)[1] for a in sys.argv if a.startswith("--seeds=")),
                                       ",".join(map(str, SEEDS))).split(","))
    fassung = next((a.split("=", 1)[1].split(",") for a in sys.argv if a.startswith("--fassung=")), None)
    if befehl == "erzeugen":
        erzeugen(motive, seeds, fassung, "--neu" in sys.argv)
    elif befehl == "neu":
        neu_erzeugen(motive, seeds, "--neu" in sys.argv, druck="--druck" in sys.argv)
    elif befehl == "messen":
        messen()
    elif befehl == "richten":       # richten <motiv> <fassung> <seed>
        richten(MOTIVE[argumente[1]], ergebnis_pfad(MOTIVE[argumente[1]], argumente[2], int(argumente[3])))
    elif befehl == "probeszene":    # probeszene <hintergrund-stem> <sprite-stem>
        probeszene(argumente[1], argumente[2])
    elif befehl == "boegen":
        boegen()
    elif befehl == "liste":
        for k, f in FASSUNGEN.items():
            print(f"--- {k}\n{f()}\n")
        for k in INHALT_NEU:
            print(f"--- neu/{k}\n{prompt_neu(k)}\n\n--- neu-druck/{k}\n{prompt_neu(k, True)}\n")
    else:
        raise SystemExit(__doc__)


if __name__ == "__main__":
    main()
