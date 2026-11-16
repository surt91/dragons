"""Wachssiegel der Rivalen-Gestüte (ADR 0027, Nachtrag 2026-11-17) erzeugen, sichten und in die App liefern.

Die vorhandenen Siegel rot und gold (`packages/app/src/stil/papier/siegel-*.webp`) sind gemalt: Qwen-Image 2.1 Turbo
über den lokalen Bildserver, direkt als RGBA (Prompt-Hülle `qwen.transparent`), 1024 × 1024, auf den deckenden Bereich
zugeschnitten und als WebP geliefert. Die Siegel der Rivalen entstehen auf demselben Weg mit demselben Prompt-Gerüst;
nur Wachsfarbe und Zeichen der Prägung wechseln. Aufträge sind Daten (`SIEGEL`), gewählt wird ein Seed je Eintrag.

Das Siegel des eigenen Gestüts (ADR 0031, Nachtrag 2026-11-17) gibt es je Figur des Wappens (`EIGENE`): neutral
silbergraues Wachs mit Bändern in Kobaltblau; `liefern` trennt Wachs und Bänder (`ebenen`) und schreibt sie nach
`packages/app/src/stil/siegel/` (`<symbol>.webp`, vom Rohling `baender.webp`). Die App tönt beide in den Wappenfarben.
Alle Namen ohne Angabe: nur die Rivalen; die eigenen ausdrücklich nennen oder `--eigene` setzen.

Aufruf (aus dem Projektwurzelverzeichnis, `COMFY_URL` aus der Umgebung):
    python3 -I werkzeuge/siegel/siegel.py erzeugen [rivale …] [--seeds=2,3,4] [--neu]   # Rohbilder nach roh/
    python3 -I werkzeuge/siegel/siegel.py bogen [ziel.jpg] [--nur=eigen-]                # Kontaktbogen der Rohbilder
    python3 -I werkzeuge/siegel/siegel.py liefern [rivale …] [--nach=ordner]             # gewählten Seed in die App
    python3 -I werkzeuge/siegel/siegel.py prompts [rivale …]                             # vollständige Prompts zeigen
Rohbilder liegen in `werkzeuge/siegel/roh/` (nicht versioniert); vorhandene werden übersprungen (`--neu` überschreibt).
"""

from __future__ import annotations

import json
import sys
import time
from dataclasses import dataclass
from pathlib import Path

import numpy as np
from scipy import ndimage
from PIL import Image, ImageDraw

HIER = Path(__file__).resolve().parent
WURZEL = HIER.parents[1]
sys.path.insert(0, str(WURZEL / "werkzeuge" / "comfyui"))
import qwen  # noqa: E402

ROH = HIER / "roh"
PAPIER = WURZEL / "packages" / "app" / "src" / "stil" / "papier"
# Eigene Siegel in eigenem Ordner: Die App lädt nur das des gewählten Symbols (nicht alle Papiertexturen in Stufe 1)
EIGENE_ORDNER = WURZEL / "packages" / "app" / "src" / "stil" / "siegel"
ARBEITSGROESSE = (1024, 1024)
# Breite der gelieferten Datei: Im Spiel ist ein Siegel höchstens etwa 120 CSS-Pixel breit; 320 px reichen damit für
# eine Pixeldichte von über 2,5 (die Siegel rot und gold sind 480 px breit, bei etwa doppelter Dateigröße).
ZIELBREITE = 320
QUALITAET = 88

# Druckbild der vorhandenen Siegel (aus `prototypen/stilproben/oberflaeche/texturen_erzeugen.py`, Stil 5c
# „papier-federaquarell“), wörtlich übernommen, damit die neuen Siegel zu rot und gold passen
STIL = ("Drawn as a hand-coloured pen drawing like a naturalist's study: firm, lively line work in warm brown ink "
        "with fine parallel hatching in the shadows, washed over with transparent watercolour in natural colours so "
        "that the ink lines show through everywhere, on cream paper; no opaque paint, no smooth digital shading, "
        "not a photo. Completely flat, seen exactly from the front, evenly lit.")
EINZELN = "A single isolated object, centred with a clear margin all around, nothing else in the picture."


@dataclass(frozen=True)
class Siegel:
    name: str         # Dateiname ohne `siegel-` (Rivale bzw. `eigen-<symbol>`)
    zweck: str
    wachs: str        # Farbe des Wachses als Aquarell-Lasur
    zeichen: str      # Prägung in der Mitte
    baender: str      # Farben der beiden Bandenden
    seeds: tuple[int, ...] = (2, 3, 4, 5)
    seed: int = 0     # gewählter Seed (0 = noch keiner)


SIEGEL: dict[str, Siegel] = {s.name: s for s in (
    Siegel("ammerland", "Siegel von Haus Ammerland (Gräfin Adelheid): Krone, Pflaume",
           "deep plum purple and muted aubergine",
           "a large, simple royal crown with five points, each topped by a small ball, and a band of jewels",
           "one in dull plum purple and one in faded silver grey", seed=3),
    Siegel("glutgrund", "Siegel von Glutgrund (Meister Bertram): Flamme über dem Amboss, dunkles Rostbraun",
           "dark burnt umber and deep rust brown, almost like dark iron",
           "a large blacksmith's anvil seen from the side with a single tall flame rising above it",
           "one in dull charcoal grey and one in dull rust orange", seed=2),
    Siegel("kaltfurt", "Siegel von Kaltfurt (Ricarda): Pfeil über Wellen, Himmelblau",
           "clear cornflower blue and slate blue",
           "a large arrow pointing to the right flying above three wavy lines of water",
           "one in dull steel blue and one in faded ochre", seed=3),
    Siegel("silberquell", "Siegel von Silberquell (Doktor Ottilie): Tropfen mit Federkiel, Silbergrau",
           "pale silver grey and cool pewter grey",
           "a large single water drop with a slanted writing quill feather crossing behind it",
           "one in dull mustard yellow and one in dull dark grey", seed=2),
    # Wolkenweid: Die erste Fassung (Wolke über einer Ähre, Seeds 2–5) las sich in Briefgröße als Baum oder Pilz;
    # mit dem Weidezaun unter der Wolke (Seeds 6–9) ist sie eindeutig
    Siegel("wolkenweid", "Siegel von Wolkenweid (Jakob): Wolke über dem Weidezaun, Wiesengrün",
           "fresh meadow green and soft sage green",
           "a wide puffy cloud in the upper half and below it, clearly apart from the cloud, a simple wooden "
           "pasture fence of three posts and two rails",
           "one in dull straw yellow and one in faded red", seeds=(6, 7, 8, 9), seed=7),
)}


# Siegel des eigenen Gestüts (Wappen, ADR 0031, Nachtrag 2026-11-17): neutrales Wachs, das die App in der Feldfarbe
# des Wappens tönt, und Bänder in einem klaren Blau, das `ebenen` als Maske der Bänder erkennt (die App tönt sie in den
# beiden Farben des Wappens). Versuch (a) „je Symbol gemalt“ gegen (b) „ein leerer Rohling, Prägung vom Programm“.
NEUTRAL = "pale silver grey and cool pewter grey"
BAENDER_MASKE = "both in clear bright cobalt blue"
LEER = ""
EIGENE: dict[str, Siegel] = {s.name: s for s in (
    Siegel("eigen-rohling", "Bänder des eigenen Siegels (vom leeren Rohling; Versuch (b): Prägung vom Programm)",
           NEUTRAL, LEER, BAENDER_MASKE, seed=2),
    *(Siegel(f"eigen-{symbol}", f"Eigenes Siegel: {name}", NEUTRAL, zeichen, BAENDER_MASKE, seed=seed)
      for symbol, name, zeichen, seed in (
        ("ei", "Drachenei", "a single large upright egg with a few scale-like markings", 2),
        ("drachenkopf", "Drachenkopf", "a large dragon's head in profile facing right, with horns and an open mouth", 3),
        ("schwinge", "Schwinge", "a single large outstretched dragon's wing, bat-like, with long finger bones", 4),
        ("klaue", "Klaue", "a large dragon's claw: a scaly foreleg ending in three long curved talons", 4),
        ("schweif", "Schweif", "a large curling dragon's tail ending in a tuft of long hair like a tassel", 3),
        ("horn", "Horn", "a single large curved horn with ring-shaped ridges, standing upright", 4),
        ("flamme", "Flamme", "a single large tall flame with three tongues", 2),
        ("stern", "Stern", "a large five-pointed star", 3),
        ("sonne", "Sonne", "a large sun: a round disc surrounded by twelve straight pointed rays", 4),
        ("mond", "Mondsichel", "a large crescent moon", 3),
        ("berg", "Berg", "a large mountain with two peaks, the higher one with snow on top", 3),
        ("eiche", "Eiche", "a large oak tree with a round crown of leaves and a short trunk", 3),
        ("aehre", "Ähre", "a single large ear of wheat standing upright, with plump grains and a long stalk", 4),
        ("rose", "Rose", "a large heraldic rose seen from the front, with five rounded petals and a round centre", 2),
        ("lilie", "Lilie", "a large heraldic fleur-de-lis", 2),
        ("kleeblatt", "Kleeblatt", "a large three-leaf clover with round leaves and a short curved stem", 3),
        ("hufeisen", "Hufeisen", "a large horseshoe with its open end pointing up, with nail holes", 3),
        ("schluessel", "Schlüssel", "a large old key standing upright, with a round ornamented bow at the top and a "
         "simple bit at the bottom", 3),
        ("turm", "Turm", "a large round castle tower with battlements on top, an arched door and a small window", 3),
        ("schwert", "Schwert", "a large upright sword pointing up, with a straight crossguard and a round pommel", 4),
        ("rad", "Rad", "a large wooden cart wheel with six spokes and a round hub", 3),
        ("pokal", "Pokal", "a large trophy cup with two handles, a short stem and a broad foot", 2),
        # Krone: bewusst schlicht und offen, damit sie nicht wie das Siegel von Haus Ammerland aussieht
        ("krone", "Krone", "a large simple open crown with three plain points and a plain band", 3),
        ("herz", "Herz", "a single large heart shape", 2),
      ))
)}
ALLE: dict[str, Siegel] = {**SIEGEL, **EIGENE}


def prompt(s: Siegel) -> str:
    mitte = (f"in its centre the embossed emblem of {s.zeichen}, filling most of the inner circle" if s.zeichen else
             "a smooth, flat, completely empty inner circle without any emblem, picture or mark")
    return qwen.transparent(
        "A pen drawing of a wax seal seen exactly from above: a round blob of sealing wax with an irregular, wavy "
        f"pressed rim, a raised ring and {mitte}, "
        f"all drawn with brown ink lines and hatching and washed in {s.wachs} watercolour, matt, without any "
        f"gloss or highlights. Below the seal two short ribbon ends, {s.baender}, hang down in a V shape. {STIL} "
        f"No letters, no writing, no numbers. {EINZELN}")


def roh_pfad(s: Siegel, seed: int) -> Path:
    return ROH / f"siegel-{s.name}-s{seed}.png"


def erzeugen(namen: list[str], seeds: list[int] | None, neu: bool) -> None:
    for n in namen:
        s = ALLE[n]
        for seed in seeds or s.seeds:
            ziel = roh_pfad(s, seed)
            if ziel.exists() and not neu:
                continue
            for versuch in range(1, 4):
                try:
                    dauer = qwen.erzeugen(prompt(s), ziel, breite=ARBEITSGROESSE[0], hoehe=ARBEITSGROESSE[1], seed=seed, turbo=True)
                    ziel.with_suffix(".json").write_text(json.dumps(
                        {"prompt": prompt(s), "seed": seed, "arbeitsgroesse": list(ARBEITSGROESSE), "modell": qwen.MODELL_TURBO,
                         "dauer_s": round(dauer, 1)}, ensure_ascii=False, indent=2) + "\n")
                    print(f"{ziel.name}: {dauer:.1f} s", flush=True)
                    break
                except Exception as fehler:  # noqa: BLE001 – die Grafikkarte ist geteilt, Zeitüberschreitungen wiederholen
                    print(f"{ziel.name}: Versuch {versuch} gescheitert ({fehler})", flush=True)
                    time.sleep(10)


def zuschnitt(pfad: Path) -> Image.Image:
    """Wie bei rot und gold: auf den deckenden Bereich zuschneiden (schwache Schleier am Rand zählen nicht)."""
    bild = Image.open(pfad).convert("RGBA")
    kasten = bild.getchannel("A").point(lambda a: 255 if a > 40 else 0).getbbox()
    return bild.crop(kasten) if kasten else bild


def bogen(ziel: Path, nur: str = "") -> None:
    """Alle Rohbilder je Auftrag in einer Zeile, groß und in Briefgröße, auf Papierton (`nur`: Anfang des Namens)."""
    dateien = sorted(ROH.glob(f"siegel-{nur}*.png"))
    zeilen: dict[str, list[Path]] = {}
    for d in dateien:
        zeilen.setdefault(d.stem.rsplit("-s", 1)[0], []).append(d)
    feld, klein = 260, 64
    spalten = max((len(v) for v in zeilen.values()), default=1)
    blatt = Image.new("RGB", (spalten * feld + 20, len(zeilen) * (feld + 30) + 20), (238, 226, 200))
    stift = ImageDraw.Draw(blatt)
    for z, (name, liste) in enumerate(sorted(zeilen.items())):
        for sp, d in enumerate(liste):
            x, y = 10 + sp * feld, 10 + z * (feld + 30)
            b = zuschnitt(d)
            g = b.copy()
            g.thumbnail((feld - 80, feld - 10))
            blatt.paste(g, (x, y + 16), g)
            k = b.copy()
            k.thumbnail((klein, klein * 2))
            blatt.paste(k, (x + feld - 76, y + 16), k)
            stift.text((x, y), d.stem, fill=(60, 40, 20))
    blatt.save(ziel, quality=88)
    print(ziel)


# Eigene Siegel: Wachs und Bänder als getrennte Ebenen auf einer gemeinsamen Leinwand. Das Wachs füllt ein Quadrat von
# ZIELBREITE (zentriert, längste Seite = WACHS_ANTEIL); die Bänder des Rohlings liegen auf einer Leinwand derselben
# Breite, so wie sie unter dessen Wachs hingen. So passen die Bänder unter jedes Wachs.
WACHS_ANTEIL = 1.0


def blaumaske(a: "np.ndarray") -> "np.ndarray":
    """Anteil Band je Pixel (0–1): wie deutlich Blau über Rot und Grün liegt (das Wachs ist grau, die Tinte braun)."""
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    return np.clip((b - np.maximum(r, g) - 20) / 38, 0, 1)


def ebenen(pfad: Path) -> tuple[Image.Image, Image.Image, tuple[int, int, float]]:
    """Wachs (ohne Bänder) und Bänder (grau, Helligkeit = Wert im HSV) eines Rohbilds, dazu Ursprung und Maßstab der
    quadratischen Wachs-Leinwand im Rohbild. Das Wachs ist die größte zusammenhängende Fläche, wenn man die blauen
    Bänder samt ihren Tintenrändern abzieht; alles andere Deckende gehört zu den Bändern."""
    a = np.asarray(Image.open(pfad).convert("RGBA")).astype(float)
    alpha = a[..., 3] / 255
    band = ndimage.binary_dilation(blaumaske(a) > 0.3, iterations=7)
    teile, anzahl = ndimage.label((alpha > 0.3) & ~band)
    assert anzahl, pfad
    groesste = 1 + int(np.argmax(ndimage.sum(np.ones_like(alpha), teile, range(1, anzahl + 1))))
    flaeche = ndimage.binary_fill_holes(teile == groesste)
    weich = ndimage.gaussian_filter(ndimage.binary_dilation(flaeche, iterations=3).astype(float), 1.2)
    wachs = np.dstack([a[..., :3], alpha * weich * 255]).astype(np.uint8)
    hell = a[..., :3].max(-1)
    nahe = ndimage.binary_dilation(band, iterations=6)
    baender = np.dstack([hell, hell, hell, alpha * (1 - weich) * nahe * 255]).astype(np.uint8)
    w_bild = Image.fromarray(wachs, "RGBA")
    kasten = w_bild.getchannel("A").point(lambda x: 255 if x > 40 else 0).getbbox()
    assert kasten, pfad
    seite = max(kasten[2] - kasten[0], kasten[3] - kasten[1]) / WACHS_ANTEIL
    mx, my = (kasten[0] + kasten[2]) / 2, (kasten[1] + kasten[3]) / 2
    x0, y0 = round(mx - seite / 2), round(my - seite / 2)
    return w_bild, Image.fromarray(baender, "RGBA"), (x0, y0, seite)


def liefern_eigen(s: Siegel, ziel_ordner: Path) -> list[Path]:
    """Wachs als `<symbol>.webp` (Quadrat), vom Rohling nur die Bänder als `baender.webp` (Leinwand gleicher Breite)."""
    wachs, baender, (x0, y0, seite) = ebenen(roh_pfad(s, s.seed))
    massstab = ZIELBREITE / seite
    if s.name == "eigen-rohling":
        unten = baender.getchannel("A").point(lambda x: 255 if x > 40 else 0).getbbox()
        assert unten
        hoehe = round((unten[3] - y0) * massstab) + 2
        ziele = [(ziel_ordner / "baender.webp",
                  baender.crop((x0, y0, x0 + round(seite), y0 + round(hoehe / massstab))).resize((ZIELBREITE, hoehe), Image.LANCZOS))]
    else:
        ziele = [(ziel_ordner / f"{s.name.removeprefix('eigen-')}.webp",
                  wachs.crop((x0, y0, x0 + round(seite), y0 + round(seite))).resize((ZIELBREITE, ZIELBREITE), Image.LANCZOS))]
    for ziel, bild in ziele:
        bild.save(ziel, quality=QUALITAET, method=6)
        ziel.with_suffix(".json").write_text(json.dumps(
            {"zweck": s.zweck, "stueck": ziel.stem, "seed": s.seed, "arbeitsgroesse": list(ARBEITSGROESSE),
             "groesse": list(bild.size), "modell": qwen.MODELL_TURBO, "prompt": prompt(s),
             "werkzeug": "werkzeuge/siegel/siegel.py (liefern_eigen: Wachs und Bänder getrennt, grau; die App tönt)"},
            ensure_ascii=False, indent=2) + "\n")
        print(f"{ziel} {bild.size} {ziel.stat().st_size} B")
    return [z for z, _ in ziele]


def liefern(namen: list[str], ziel_ordner: Path | None = None) -> None:
    for n in namen:
        s = ALLE[n]
        if not s.seed:
            print(f"{n}: kein Seed gewählt")
            continue
        if n in EIGENE:
            liefern_eigen(s, ziel_ordner or EIGENE_ORDNER)
            continue
        bild = zuschnitt(roh_pfad(s, s.seed))
        bild = bild.resize((ZIELBREITE, round(bild.height * ZIELBREITE / bild.width)), Image.LANCZOS)
        ziel = (ziel_ordner or PAPIER) / f"siegel-{n}.webp"
        bild.save(ziel, quality=QUALITAET, method=6)
        ziel.with_suffix(".json").write_text(json.dumps(
            {"zweck": s.zweck, "stueck": f"siegel-{n}", "seed": s.seed, "arbeitsgroesse": list(ARBEITSGROESSE),
             "groesse": list(bild.size), "modell": qwen.MODELL_TURBO, "prompt": prompt(s),
             "werkzeug": "werkzeuge/siegel/siegel.py"}, ensure_ascii=False, indent=2) + "\n")
        print(f"{ziel.relative_to(WURZEL)} {bild.size} {ziel.stat().st_size} B")


def main() -> None:
    if len(sys.argv) < 2:
        print(__doc__)
        return
    befehl, rest = sys.argv[1], sys.argv[2:]
    namen = [a for a in rest if not a.startswith("--") and not a.endswith(".jpg")] or list(EIGENE if "--eigene" in rest else SIEGEL)
    seeds = next(([int(x) for x in a.split("=", 1)[1].split(",")] for a in rest if a.startswith("--seeds=")), None)
    if befehl == "erzeugen":
        erzeugen(namen, seeds, "--neu" in rest)
    elif befehl == "bogen":
        bogen(Path(next((a for a in rest if a.endswith(".jpg")), str(ROH / "bogen.jpg"))),
              next((a.split("=", 1)[1] for a in rest if a.startswith("--nur=")), ""))
    elif befehl == "liefern":
        nach = next((Path(a.split("=", 1)[1]) for a in rest if a.startswith("--nach=")), None)
        liefern(namen, nach)
    elif befehl == "prompts":
        for n in namen:
            print(f"--- {n}\n{prompt(ALLE[n])}\n")
    else:
        print(__doc__)


if __name__ == "__main__":
    main()
