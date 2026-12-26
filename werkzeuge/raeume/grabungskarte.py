"""Kacheln für „Karte lesen“ (A8, 2026-12-26): Geländekacheln und Landmarken im Stil der Wandkarte im Kontor.

Eine alte Landkarte setzt gemalte Zeichen auf getöntes Papier. Genauso entstehen die Kacheln:
1. **Malen** (`erzeugen`): Der Bildserver malt je Gelände einen Bogen mit einzelnen Kartenzeichen und je Landmarke ein
   Zeichen, auf Weiß, mit der Wandkarte `kontor/karte` als Stilreferenz (Qwen-Image 2.1 Edit).
2. **Freistellen**: Weiß wird durchsichtig wie bei Aquarell auf Papier (`_frei`): Deckung aus dem Abstand zu Weiß, die
   Farbe entsprechend zurückgerechnet, kein heller Saum. Geschlossene Körper (Krone, Fels) decken ganz.
3. **Setzen** (`_kachel`): Die Zeichen kommen in Reihen auf einen Grund, der in jeder Kachel eines Geländes gleich ist und
   sich nahtlos wiederholt. Die Zeichen am Rand laufen über die Kante und stehen in jeder Kachel des Geländes gleich,
   nur das Innere wechselt; so passt jede Variante an jede Seite jeder anderen. Je Gelände drei Varianten und eine
   Lichtung (Mitte frei) für die Landmarken.
4. **Ausliefern** (`liefern`): `minispiele/karte-<gelaende>-<1…3|lichtung>` und `minispiele/karte-landmarke-<landmarke>`.

Aufruf (im Wurzelverzeichnis):
    python3 -I werkzeuge/raeume/grabungskarte.py erzeugen [wald,eiche,…]   # Rohbilder, vorhandene bleiben
    python3 -I werkzeuge/raeume/grabungskarte.py bogen                    # probebilder/grabungskarte.jpg (auch grau)
    python3 -I werkzeuge/raeume/grabungskarte.py liefern
"""

from __future__ import annotations

import json
import subprocess
import sys
import time
from dataclasses import dataclass
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

HIER = Path(__file__).resolve().parent
sys.path.insert(0, str(HIER))
sys.path.insert(0, str(HIER.parent / "comfyui"))
from bausteine import PAPIER, PROBEBILDER, WURZEL, herkunft_schreiben  # noqa: E402

WERKZEUG = "werkzeuge/raeume/grabungskarte.py"
BILDER = WURZEL / "packages" / "app" / "src" / "raeume" / "bilder"
MANIFEST = BILDER / "manifest.json"
STILREFERENZ = "kontor/karte"
ROH = PAPIER / "kartenkacheln"
KANTE = 256           # Kachel und Landmarke, ausgeliefert
ARBEIT = 2 * KANTE    # Kacheln werden doppelt so groß gesetzt
STREUUNG = 44         # so weit weichen Randzeichen von der Kante ab, sonst stünden sie in Reih und Glied
VARIANTEN = 3

STIL = ("Use the attached old map only as the reference for the drawing style: the same brown ink outlines, sparse "
        "hatching and soft watercolour washes. Do not copy the map itself. Draw a new picture: ")
LEER = (" No ground, no shadow, nothing else. Plain pure white background. No text, no letters, no numbers, no frame, "
        "no parchment.")
BOGEN = ("a sheet with twelve separate small map symbols in three rows of four with wide empty white gaps, none touching "
         "another: ")
EINZELN = "one single large map symbol, centred with empty white margin on all sides: "


@dataclass(frozen=True)
class Gelaende:
    """Zeichen eines Geländes und wie sie auf der Kachel stehen (Maße im Arbeitsmaß)."""

    zeichen: str                 # Prompt: was auf dem Bogen steht
    grund: tuple[int, int, int]  # Papier mit zarter Lasur
    breite: int                  # Breite des mittleren Zeichens
    abstand: int                 # so weit stehen die Mitten zweier Zeichen mindestens auseinander
    hoch: float = 1.4            # senkrechter Abstand zählt so viel mehr als waagerechter (flache Zeichen: mehr)
    deckt: bool = True           # geschlossene Körper decken; Halme bleiben durchsichtig
    seed: int = 3


GELAENDE: dict[str, Gelaende] = {
    "wiese": Gelaende("small tufts of meadow grass, each only five or six bold inked fresh green blades fanning out, "
                      "every second tuft with one little yellow flower, light and airy, each a little different.",
                      (232, 229, 172), 92, 128, deckt=False),
    "wald": Gelaende("small deciduous trees with broad round billowing leafy crowns in soft olive green reaching almost "
                     "down to the ground, only a stub of brown trunk, each a little different.",
                     (201, 205, 150), 150, 118),
    "fels": Gelaende("small jagged grey-brown rocky peaks and boulders with sharp angular edges and hatched shaded sides, "
                     "each a little different.", (221, 210, 188), 220, 178),
    "sand": Gelaende("low sand dunes, each only two or three long thin flowing curved ink lines like ripples, with a soft "
                     "pale ochre wash and a few fine dots of sand, very flat and wide, each a little different.",
                     (243, 225, 172), 226, 190, hoch=2.6, deckt=False),
    "heide": Gelaende("low heather shrubs, each a small bushy tuft of thin upright sprigs with many tiny purple-pink "
                      "blossoms, each a little different.", (225, 208, 200), 150, 128, deckt=False),
    "moos": Gelaende("soft moss cushions, each two or three low rounded mounds in soft pale sage green thickly stippled with "
                     "tiny ink dots, with two or three upright fern fronds growing between the mounds, each a little "
                     "different.", (192, 204, 172), 176, 152, hoch=1.7),
}


@dataclass(frozen=True)
class Landmarke:
    was: str
    seed: int = 3


LANDMARKEN: dict[str, Landmarke] = {
    "eiche": Landmarke("a huge old gnarled oak tree with a very broad leafy green crown and a thick twisted trunk."),
    "quelle": Landmarke("a small round spring pool of clear light blue water rimmed with grey stones, seen slightly from "
                        "above, the water bubbling up in rings in the middle and running out in a little winding brook."),
    "huette": Landmarke("a small timber forester's hut with a pitched shingled roof, a door, a window and a stone chimney."),
    "meiler": Landmarke("a charcoal burner's kiln: a dark brown dome-shaped mound of earth and stacked logs with a thick "
                        "plume of grey smoke rising from its top."),
    "wrack": Landmarke("the wreck of an old wooden sailing ship lying tilted on its side, with broken hull planks, bare "
                       "ribs and a snapped mast."),
    "pfahl": Landmarke("a tall weathered wooden mooring post standing upright, with a thick rope wound around its "
                       "middle and a loose rope end hanging down, a small mound of earth at its foot."),
    "felsnadel": Landmarke("one tall narrow craggy pinnacle of layered grey rock with a broader base, a jagged pointed top, "
                           "cracks and hatched ledges, and a few boulders at its foot."),
    "turm": Landmarke("a weathered round medieval stone watchtower ruin with crumbled battlements and a small doorway."),
    "brunnen": Landmarke("an old round stone well with a small pitched wooden roof on two posts, a winch and a bucket."),
    "tor": Landmarke("a freestanding ruined medieval stone archway gate with a wide open arch between two thick pillars."),
    "menhir": Landmarke("one ancient standing stone, a tall smooth rounded grey monolith with carved spirals and a little "
                        "lichen."),
    "kiefer": Landmarke("one lonely wind-bent old Scots pine with a tall bare leaning light brown trunk and flat dark green "
                        "cloud-like tufts of needles at the top."),
}


def _auftrag(name: str) -> tuple[str, int, int, int]:
    """Prompt, Breite, Höhe, Seed eines Rohbilds."""
    if name in GELAENDE:
        return STIL + BOGEN + GELAENDE[name].zeichen + LEER, 1024, 768, GELAENDE[name].seed
    return STIL + EINZELN + LANDMARKEN[name].was + LEER, 768, 768, LANDMARKEN[name].seed


def _roh(name: str) -> Path:
    return ROH / f"{name}-s{_auftrag(name)[3]}.png"


def erzeugen(namen: list[str]) -> None:
    import qwen  # noqa: PLC0415
    referenz = ROH / "stilreferenz.png"
    ROH.mkdir(parents=True, exist_ok=True)
    Image.open(BILDER / f"{STILREFERENZ}.webp").convert("RGB").save(referenz)
    for name in namen or [*GELAENDE, *LANDMARKEN]:
        ziel = _roh(name)
        if ziel.exists():
            continue
        prompt, breite, hoehe, seed = _auftrag(name)
        for versuch in range(4):
            try:
                dauer = qwen.erzeugen(prompt, ziel, breite=breite, hoehe=hoehe, seed=seed, turbo=True, referenzen=[referenz])
                print(f"{ziel.name}: {dauer:.1f} s", flush=True)
                break
            except Exception as fehler:  # noqa: BLE001 – GPU geteilt: Zeitüberschreitungen wiederholen
                print(f"  {ziel.name}: Versuch {versuch + 1}: {fehler}", flush=True)
                time.sleep(15)
        else:
            raise SystemExit("Bildserver antwortet nicht – abgebrochen")


def _frei(bild: Image.Image, deckt: bool) -> np.ndarray:
    """Zeichen auf Weiß → RGBA (float, 0–1). Deckung ist die dunkelste Farbe je Pixel (Aquarell auf Papier), die Farbe
    wird entsprechend zurückgerechnet. `deckt`: kleine und mittlere helle Stellen im Umriss decken voll; große Öffnungen
    (Torbogen, zwischen den Pfosten des Brunnens) bleiben offen."""
    x = np.asarray(bild.convert("RGB"), np.float32) / 255
    # Der Grund ist nicht ganz weiß: der häufigste helle Wert zählt als Papier, alles darüber als leer.
    papier = np.median(np.concatenate([x[:8].reshape(-1, 3), x[-8:].reshape(-1, 3)]), axis=0) - 0.02
    x = np.clip(x / papier, 0, 1)
    a = 1 - x.min(axis=2)
    a = np.where(a < 0.035, 0, a)
    farbe = np.clip((x - (1 - a[..., None])) / np.maximum(a[..., None], 1e-3), 0, 1)
    if deckt:
        # In Kronen und Fels zählt das Papier als Farbe mit, sonst schiene der Grund durch.
        koerper = ndimage.binary_closing(a > 0.16, iterations=3)
        loecher, n = ndimage.label(~koerper)
        if n:
            flaeche = ndimage.sum(~koerper, loecher, range(1, n + 1))
            koerper |= np.isin(loecher, [i + 1 for i, f in enumerate(flaeche) if f < 0.0006 * a.size])
        innen = np.clip(ndimage.gaussian_filter(ndimage.binary_erosion(koerper, iterations=2).astype(np.float32), 1), 0, 1)
        voll = np.maximum(a, innen)
        farbe = np.clip((x - (1 - voll[..., None])) / np.maximum(voll[..., None], 1e-3), 0, 1)
        a = voll
    return np.dstack([farbe, a])


def _bild(rgba: np.ndarray) -> Image.Image:
    return Image.fromarray((rgba * 255).round().astype(np.uint8), "RGBA")


def _zeichen(name: str) -> list[Image.Image]:
    """Die einzelnen Zeichen des Bogens, zugeschnitten, von oben links nach unten rechts."""
    rgba = _frei(Image.open(_roh(name)), GELAENDE[name].deckt)
    # Was näher als etwa 20 px beisammenliegt, gehört zu einem Zeichen (Halme, Steinchen).
    flecken, _ = ndimage.label(ndimage.binary_dilation(rgba[..., 3] > 0.1, iterations=9))
    teile = [s for i, s in enumerate(ndimage.find_objects(flecken))
             if rgba[..., 3][s][flecken[s] == i + 1].sum() > 150]
    if len(teile) < 8:
        raise SystemExit(f"{name}: nur {len(teile)} einzelne Zeichen auf dem Bogen, anderen Seed nehmen")
    ergebnis = []
    for s in teile:
        teil = _bild(rgba[s])
        ergebnis.append(teil.crop(teil.getchannel("A").point(lambda v: 255 if v > 12 else 0).getbbox()))
    return ergebnis


def _grund(farbe: tuple[int, int, int]) -> np.ndarray:
    """Papier mit zarter Lasur, nahtlos (Rauschen auf dem Torus) und für alle Kacheln gleich; so schwach, dass die
    Wiederholung nicht auffällt."""
    rng = np.random.default_rng(8)
    korn = ndimage.gaussian_filter(rng.standard_normal((ARBEIT, ARBEIT)), 1.6, mode="wrap")
    wolke = ndimage.gaussian_filter(rng.standard_normal((ARBEIT, ARBEIT)), 22, mode="wrap")
    ton = 1 + 0.012 * korn / korn.std() + 0.010 * wolke / wolke.std()
    return np.clip(np.array(farbe, np.float32) * ton[..., None], 0, 255).astype(np.uint8)


def _kachel(name: str, variante: int, zeichen: list[Image.Image], lichtung: bool = False) -> Image.Image:
    """Zeichen locker verstreut, die hinteren zuerst; alles fest je Gelände und Variante. Zuerst die Zeichen auf den
    Kanten (für alle Varianten gleich gewürfelt, jede Kante trifft sich selbst wieder), dann das Innere."""
    g = GELAENDE[name]
    nummer = list(GELAENDE).index(name)
    mass = g.breite / np.median([z.width for z in zeichen])
    plaetze: list[tuple[np.ndarray, Image.Image]] = []

    def setze(rng: np.random.Generator, am_rand: bool) -> None:
        folge = rng.permutation(len(zeichen))
        for nr in range(60):
            z = zeichen[folge[nr % len(folge)]]
            faktor = mass * rng.uniform(0.8, 1.15)
            z = z.resize((round(z.width * faktor), round(z.height * faktor)), Image.LANCZOS)
            halb = np.array([z.width, z.height]) / 2
            if am_rand:
                orte = rng.uniform(0, ARBEIT, (40, 2))
                orte[np.arange(40), rng.integers(0, 2, 40)] = 0
                orte = orte + rng.uniform(-STREUUNG, STREUUNG, (40, 2))
            else:
                orte = rng.uniform(halb + 2, ARBEIT - halb - 2, (40, 2))
            if plaetze:
                d = np.abs(orte[:, None] - np.array([m for m, _ in plaetze])[None]) % ARBEIT
                d = np.minimum(d, ARBEIT - d) * (1, g.hoch)
                frei = np.hypot(d[..., 0], d[..., 1]).min(axis=1)
                if frei.max() < g.abstand:
                    continue
                ort = orte[np.flatnonzero(frei >= g.abstand)[0]]
            else:
                ort = orte[0]
            plaetze.append((ort, z))

    setze(np.random.default_rng([nummer, 0]), am_rand=True)
    am_rand = len(plaetze)
    setze(np.random.default_rng([nummer, variante]), am_rand=False)
    kachel = Image.fromarray(_grund(g.grund)).convert("RGBA")
    stempel = []
    for nr, (ort, z) in enumerate(plaetze):
        u, v = ort / ARBEIT - 0.5
        if lichtung and nr >= am_rand and abs(u) < 0.36 and abs(v) < 0.42:
            continue
        x, y = np.round(ort - np.array([z.width, z.height]) / 2).astype(int)
        for dx in (-ARBEIT, 0, ARBEIT) if nr < am_rand else (0,):
            for dy in (-ARBEIT, 0, ARBEIT) if nr < am_rand else (0,):
                if -z.width < x + dx < ARBEIT and -z.height < y + dy < ARBEIT:
                    stempel.append((y + dy + z.height, x + dx, y + dy, z))
    for _, x, y, z in sorted(stempel, key=lambda p: p[:2]):
        ebene = Image.new("RGBA", kachel.size, (0, 0, 0, 0))
        ebene.paste(z, (x, y))
        kachel.alpha_composite(ebene)
    return kachel.convert("RGB").resize((KANTE, KANTE), Image.LANCZOS)


def _landmarke(name: str) -> Image.Image:
    """Freigestelltes Zeichen, mittig im Quadrat, unten bündig."""
    teil = _bild(_frei(Image.open(_roh(name)), deckt=True))
    teil = teil.crop(teil.getchannel("A").point(lambda v: 255 if v > 12 else 0).getbbox())
    teil.thumbnail((KANTE - 4, KANTE - 4), Image.LANCZOS)
    quadrat = Image.new("RGBA", (KANTE, KANTE), (0, 0, 0, 0))
    quadrat.paste(teil, ((KANTE - teil.width) // 2, KANTE - 2 - teil.height))
    return quadrat


def _gelaendekacheln(name: str) -> dict[str, Image.Image]:
    zeichen = _zeichen(name)
    return {**{f"{v}": _kachel(name, v, zeichen) for v in range(1, VARIANTEN + 1)},
            "lichtung": _kachel(name, 1, zeichen, lichtung=True)}


def bogen() -> None:
    """Je Gelände ein Feld 6 × 5, wie das Spiel es legt (ansicht.ts), mit zwei Landmarken; darunter dasselbe grau."""
    t = 100
    da = [n for n in GELAENDE if _roh(n).exists()]
    orte = [n for n in LANDMARKEN if _roh(n).exists()]
    felder = []
    for i, name in enumerate(da):
        k = _gelaendekacheln(name)
        feld = Image.new("RGB", (6 * t, 5 * t))
        for z in range(5):
            for s in range(6):
                ort = orte[(2 * i + (z > 2)) % len(orte)] if orte and (s, z) in ((1, 1), (4, 3)) else None
                kachel = k["lichtung" if ort else str((s + 2 * z) % VARIANTEN + 1)].resize((t, t), Image.LANCZOS)
                if ort:
                    m = _landmarke(ort).resize((76, 76), Image.LANCZOS)
                    kachel.paste(m, (12, 6), m)
                feld.paste(kachel, (s * t, z * t))
        felder.append(feld)
    spalten = min(3, len(felder))
    reihen = -(-len(felder) // spalten)
    blatt = Image.new("RGB", (spalten * 610, reihen * 510), "white")
    for i, f in enumerate(felder):
        blatt.paste(f, (i % spalten * 610, i // spalten * 510))
    ganz = Image.new("RGB", (blatt.width, 2 * blatt.height), "white")
    ganz.paste(blatt, (0, 0))
    ganz.paste(blatt.convert("L").convert("RGB"), (0, blatt.height))
    PROBEBILDER.mkdir(parents=True, exist_ok=True)
    ganz.save(PROBEBILDER / "grabungskarte.jpg", quality=90)
    print(PROBEBILDER / "grabungskarte.jpg")


def liefern() -> None:
    bilder: dict[str, tuple[str, Image.Image]] = {}
    for name in GELAENDE:
        bilder |= {f"karte-{name}-{v}": (name, b) for v, b in _gelaendekacheln(name).items()}
    bilder |= {f"karte-landmarke-{name}": (name, _landmarke(name)) for name in LANDMARKEN}
    gesamt = 0
    for datei, (name, bild) in bilder.items():
        ziel = BILDER / "minispiele" / f"{datei}.webp"
        bild.save(ziel, quality=82, method=6)
        gesamt += ziel.stat().st_size
        prompt, _, _, seed = _auftrag(name)
        herkunft_schreiben(ziel, {
            "art": "edit", "werkzeug": WERKZEUG, "schluessel": f"minispiele/{datei}", "rohbild": _roh(name).stem,
            "seed": seed, "breite": KANTE, "hoehe": KANTE, "referenzen": [STILREFERENZ], "prompt": prompt,
            "modell": "qwen_image_2.1_turbo_int8_convrot.safetensors",
        })
    print(f"{len(bilder)} Bilder, {gesamt / 1024:.0f} KB")
    subprocess.run([sys.executable, "-I", str(WURZEL / "packages/app/werkzeuge/raumbilder.py"), "--nur=minispiele/karte-"],
                   check=True)
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    for schluessel, eintrag in manifest.items():
        if schluessel.startswith("minispiele/karte-"):
            eintrag["vorladen"] = "bedarf"
    MANIFEST.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


if __name__ == "__main__":
    befehl = sys.argv[1] if len(sys.argv) > 1 else ""
    if befehl == "erzeugen":
        erzeugen(sys.argv[2].split(",") if len(sys.argv) > 2 else [])
    elif befehl == "bogen":
        bogen()
    elif befehl == "liefern":
        liefern()
    else:
        raise SystemExit("Befehl: erzeugen | bogen | liefern")
