"""Inneres der Stallboxen: Hinter den Halbtüren des Stalls von vorn liegt ein dunkler Verschlag aus Brettern und Balken
mit etwas Heu statt einer glatten schwarzen Fläche (Auftraggeber 2026-12-26). Ein Bild je Stallstufe für alle Boxen.

Die Öffnungen stecken im Raumbild; das Innere wird deshalb eingemalt (kein Bildteil der App), damit der Raumumbau der
Künstlerin (ADR 0010) es mitmalt. Verfahren je Stufe (`INNERES`):
1. **Vorlage** ist das Raumbild davor in 1× und 2×, über seine Git-Kennung aus dem Repo gelesen. Dadurch ist jeder Lauf
   wiederholbar, auch wenn das Raumbild der App schon ersetzt ist.
2. **Maske** je Box: die zusammenhängende dunkle Fläche der Öffnung (`oeffnung`), Türen aus layout.STALL_FRONT_GEMESSEN.
3. **Malen:** Ein Ausschnitt um eine Box geht an Qwen-Image (Turbo) mit dem Auftrag, nur die Öffnung zu füllen.
4. **Einsetzen** (`fuellen`): Das gemalte Innere wird mit warmem Dunkelbraun gemischt (weniger Kontrast) und auf eine
   gemeinsame Helligkeit gebracht, dann etwas größer als die Öffnung in jede Box gelegt und zum Rand hin abgedunkelt.
   Die Maske endet knapp innerhalb der Öffnung; ihre dunkle Tuschekante bleibt also stehen, ohne hellen Saum.
5. **Liefern:** 2× ins Raumbild; die 1×-Fassung bekommt nur in den Öffnungen die verkleinerte 2×-Fassung.

    python3 -I werkzeuge/raeume/boxinneres.py erzeugen 1 2 3 [--seeds=1,2,3]
    python3 -I werkzeuge/raeume/boxinneres.py bogen 1             # probebilder/boxinneres-1.jpg
    python3 -I werkzeuge/raeume/boxinneres.py liefern 1 2 3       # gewählter Seed aus der Tabelle; danach raumbilder.py
    python3 -I werkzeuge/raeume/boxinneres.py troege              # schwarzen Saum der Tröge an der Tür abtragen
    python3 -I werkzeuge/raeume/boxinneres.py troege-box          # ausgefranste Kanten der Tröge in der Box begradigen
    python3 -I werkzeuge/raeume/boxinneres.py zuchtbuch           # Papiersaum am Zuchtbuch des Kontors abschneiden

Rohbilder und Kandidaten: roh/papier/boxinneres/<stufe>/ (nicht versioniert).
"""

from __future__ import annotations

import io
import json
import subprocess
import sys
import time
from dataclasses import dataclass
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

HIER = Path(__file__).resolve().parent
sys.path.insert(0, str(HIER))
sys.path.insert(0, str(HIER.parent / "comfyui"))
from bausteine import PAPIER, PROBEBILDER, herkunft_schreiben  # noqa: E402
import abschnitte  # noqa: E402
import layout  # noqa: E402

ORDNER = PAPIER / "boxinneres"
APP_BILDER = abschnitte.APP_BILDER
WERKZEUG = "werkzeuge/raeume/boxinneres.py"
GUETE_1X, GUETE_2X = 86, 82      # höher als beim ersten Liefern: Außerhalb der Öffnungen soll nichts verloren gehen

DUNKEL = 56          # Helligkeit, unter der ein Pixel der Vorlage zur Öffnung zählt
RAND = 5             # 2×-Pixel: so weit innerhalb der Öffnung beginnt das neue Innere
UEBERMASS = 1.06     # das Innere ist größer als die Öffnung, damit gemalte Laibungen des Ausschnitts wegfallen
TIEFE = 46           # 2×-Pixel: über diese Strecke wird das Innere vom Rand her heller
ZEICHNUNG = 0.8      # Anteil des Gemalten; der Rest ist `DUNST`, damit das Innere ruhiger Hintergrund bleibt
DUNST = (78, 53, 34)  # warmes Dunkelbraun
HELLIGKEIT = 66      # mittlere Helligkeit des Inneren: Davor heben sich helle und schwarze Drachen ab
LICHTER = 84         # ab hier werden Lichter gestaucht, sonst leuchtet das Stroh neben dem Kopf des Drachen
RAND_TON = 0.5       # Helligkeit direkt am Rand der Öffnung


@dataclass(frozen=True)
class Inneres:
    vorlage: tuple[str, str]                # Git-Kennungen des Raumbilds davor (1×, 2×)
    ausschnitt: tuple[int, int, int, int]   # 2×-Pixel um eine Box, Seiten Vielfache von 16
    box: int                                # Nummer der Box im Ausschnitt (ab 0)
    prompt: str
    seed: int                               # gewählter Seed


def _prompt(bau: str) -> str:
    return ("Edit this illustration of a stable box front. Replace only the flat black area inside the tall door opening "
            "above the half door: there we now look into the dim, empty inside of the box. " + bau +
            " The light comes softly from the front and falls off towards the back, so the inside is dark, warm brown and "
            "low in contrast, a quiet background, much darker than the door and the posts. Same technique as the rest of "
            "the picture: warm brown ink pen lines, fine parallel hatching, transparent watercolour washes. No window, no "
            "lamp, no tools, no animal, no person, no writing. Keep everything outside the opening exactly unchanged: "
            "the half door, its hinges, the frame, the posts and the wall.")


INNERES: dict[int, Inneres] = {
    1: Inneres(
        vorlage=("004e59908b43cd5c538f98b16add15f51edd07da", "0189041a840e00a8a45f08bf3e53b3cefab7f238"), ausschnitt=(552, 200, 1320, 1096), box=0, seed=3,
        prompt=_prompt("The back wall is made of wide, rough, horizontal dark brown boards. One thick upright beam and one "
                       "horizontal beam below the ceiling stand in front of it, and a loose heap of straw rises in the "
                       "lower corner, with a few stalks hanging from the horizontal beam.")),
    2: Inneres(
        vorlage=("202e7cb56743c2ca8a08c21e3dba65a833949491", "ab6c626ed6975120b6b30c873658e6507a8f31b7"),
        ausschnitt=(600, 200, 1400, 1096), box=0, seed=3,
        prompt=_prompt("The back wall is a dark timber-framed wall: planed vertical oak boards between one squared upright "
                       "post and one horizontal rail, joined by a single slanting brace. A loose heap of straw rises in "
                       "the lower corner, with a few stalks lying on the rail.")),
    3: Inneres(
        vorlage=("3d4724abad947c7ce9d86ab83988d22404dc70b8", "0eae41b7506bdd4c48b80ec4ea7a6b9755a2f7c1"),
        ausschnitt=(680, 200, 1448, 1096), box=0, seed=3,
        prompt=_prompt("The back wall is clad with smooth dark oak boards; one thick upright oak beam and one horizontal "
                       "oak beam stand in front of it, and the narrow strip of side wall next to them is built of large "
                       "dark brown stone blocks. A loose heap of straw rises in the lower corner, with a few stalks lying "
                       "on the horizontal beam.")),
}

# Futtertröge an der Tür: in situ vor der schwarzen Fläche ausgeschnitten, deshalb mit einem schwarzen Saum um Futter und
# Rückwand, der vor dem helleren Inneren auffällt (`saum_schaelen`). Git-Kennung des Bilds davor.
TROEGE = {
    "beeren": "44fe3470a49cca746b5b81c9f838a3608be61704",
    "erz": "483bfc99fc46f198616a330692c630b00969d674",
    "fisch": "299afd9d045c3accfd8bb816be82d666b5a0c99c",
    "hammel": "28556a6d6b3a8de1017d9fa2000cafcd21f2c65f",
    "kohle": "610c28df510e36a0469cde65ee352b4fe9ff80c9",
    "leer": "0efe90909a2141fa37f38eba183b1e1028ed63b3",
}
TROG_VORDERWAND = 82     # Bildzeile, ab der die Vorderwand beginnt; sie hängt vor der Tür und bleibt
SAUM = 7                 # so tief (Pixel) reicht der Saum höchstens

# Tröge in der Box: Git-Kennung des zuerst gelieferten Bilds. Alle sind deckungsgleich, ein Umriss gilt für alle.
# Hammelkeulen fehlen: von Hand ausgebessert (2026-12-27). Dazu die Spalten, zwischen denen der Inhalt über die
# hintere Kante ragt (None: nichts).
BOXTROEGE: dict[str, tuple[str, tuple[int, int] | None]] = {
    "beeren": ("82c0bd5b629d183d2caeb510fb33de703062a0ae", (77, 292)),
    "erz": ("fb34157698801c8baa218ce95e089c630a853de0", (87, 306)),
    "fisch": ("5505214a30224e3ca4fee8e8bc6e1a8b4254fdab", (81, 310)),
    "kohle": ("24a79a432cf93911137a82778c1bc69f6eb40fea", (94, 246)),
    "leer": ("8836ae345809b831a7c6a8e0f96f2ded9a22403a", None),
}
BOXTROG_UMRISS = (       # Kasten im Uhrzeigersinn ab der hinteren linken Ecke (Bildpixel)
    (60.5, 53.5), (324, 55), (324.5, 64), (313.5, 143), (299, 165.5), (286, 166), (286, 168.5), (279, 173),
    (267, 173), (265, 165), (52, 161.5), (48.5, 166), (35, 166.5), (32.5, 161), (22.5, 159.5), (6.5, 97.5),
)
# Zuchtbuch auf dem Schreibtisch: zuerst geliefertes Bild und Umriss des Einbands (Bildpixel, im Uhrzeigersinn)
ZUCHTBUCH = "cab2eaee1039730ec95be3ccf17fc5361b75bf59"
ZUCHTBUCH_UMRISS = (
    (26, 8.6), (100, 5.9), (182, 4.0), (188, 7.5), (201, 17.5), (267, 67.5), (269, 72), (269, 145), (0, 145),
    (4.3, 42), (4.3, 30), (7, 19), (13, 12),
)
BOXTROG_HINTERKANTE = 58          # bis zu dieser Zeile bleibt der Inhalt unangetastet


# ---------------------------------------------------------------- Bausteine

def ordner(stufe: int) -> Path:
    o = ORDNER / str(stufe)
    o.mkdir(parents=True, exist_ok=True)
    return o


def _aus_git(kennung: str) -> Image.Image:
    return Image.open(io.BytesIO(subprocess.run(["git", "cat-file", "blob", kennung], cwd=HIER, check=True,
                                                capture_output=True).stdout))


def vorlage(stufe: int, faktor: int) -> Image.Image:
    return _aus_git(INNERES[stufe].vorlage[faktor - 1]).convert("RGB")


def oeffnung(hell: np.ndarray, stufe: int, box: int) -> np.ndarray:
    """Maske der Türöffnung in der 2×-Vorlage: größte dunkle Fläche zwischen Sturz und Tür, ohne die Tuschelinien, die
    von ihr in Rahmen und Tür laufen."""
    s = layout.STALL_FRONT_GEMESSEN[stufe]
    x0, x1 = s["tueren"][box]
    kasten = (slice(2 * (s["sturz"] - 30), 2 * (s["kante"] + 12)), slice(2 * (x0 - 14), 2 * (x1 + 14)))
    dunkel = ndimage.binary_fill_holes(ndimage.median_filter(hell[kasten], 7) < DUNKEL)
    dunkel[:, dunkel.mean(0) < 0.45] = False                                  # Laibung: nur in der Ecke oben dunkel
    dunkel = ndimage.binary_opening(dunkel, np.ones((3, 3)), iterations=14)
    dunkel = ndimage.binary_closing(dunkel, iterations=4)                     # Kerben, wo helle Körnung sie ausfranst
    teile, anzahl = ndimage.label(dunkel)
    if not anzahl:
        raise SystemExit(f"Stall {stufe}, Box {box + 1}: keine dunkle Öffnung gefunden")
    groesste = 1 + int(np.argmax(ndimage.sum(dunkel, teile, range(1, anzahl + 1))))
    maske = np.zeros(hell.shape, bool)
    maske[kasten] = ndimage.binary_fill_holes(teile == groesste)
    return maske


def _hell(bild: Image.Image) -> np.ndarray:
    return np.asarray(bild.convert("L"), np.float32)


def _rahmen(maske: np.ndarray) -> tuple[int, int, int, int]:
    ys, xs = np.nonzero(maske)
    return int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1


def inneres(stufe: int, gemalt: Image.Image, maske: np.ndarray) -> Image.Image:
    """Das gemalte Innere allein (Rahmen der Öffnung im Ausschnitt), Kontrast zum `DUNST` hin verringert und auf `HELLIGKEIT` gebracht, damit alle
    Stufen gleich dunkel sind."""
    e = INNERES[stufe]
    x0, y0, x1, y1 = _rahmen(maske)
    ax, ay = e.ausschnitt[:2]
    stueck = np.asarray(gemalt.convert("RGB").crop((x0 - ax, y0 - ay, x1 - ax, y1 - ay)), np.float32)
    dunst = np.array(DUNST, np.float32)
    ruhig = dunst + ZEICHNUNG * (stueck - dunst)
    grau = np.array([0.299, 0.587, 0.114], np.float32)
    ruhig *= HELLIGKEIT / (ruhig @ grau)[maske[y0:y1, x0:x1]].mean()
    hell = ruhig @ grau
    gedaempft = np.where(hell > LICHTER, LICHTER + (hell - LICHTER) * 0.4, hell)
    return Image.fromarray(np.clip(ruhig * (gedaempft / np.maximum(hell, 1))[..., None], 0, 255).astype(np.uint8))


def fuellen(stufe: int, gemalt: Image.Image) -> tuple[Image.Image, np.ndarray]:
    """Das Innere in alle Boxen der 2×-Vorlage setzen; dazu die weiche Maske der Änderung."""
    e = INNERES[stufe]
    alt = vorlage(stufe, 2)
    hell = _hell(alt)
    ruhig = np.asarray(alt.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MedianFilter(7)), np.float32)
    stueck = inneres(stufe, gemalt, oeffnung(hell, stufe, e.box))
    fertig = np.asarray(alt, np.float32).copy()
    gesamt = np.zeros(hell.shape, np.float32)
    for box in range(len(layout.STALL_FRONT_GEMESSEN[stufe]["tueren"])):
        maske = oeffnung(hell, stufe, box)
        x0, y0, x1, y1 = _rahmen(maske)
        b, h = x1 - x0, y1 - y0
        gross = stueck.resize((round(b * UEBERMASS), round(h * UEBERMASS)), Image.LANCZOS)
        links, oben = (gross.width - b) // 2, (gross.height - h) // 2
        neu = np.asarray(gross.crop((links, oben, links + b, oben + h)), np.float32)
        ausschnitt = np.pad(maske[y0:y1, x0:x1], 1)
        abstand = ndimage.distance_transform_edt(ausschnitt)[1:-1, 1:-1]
        deckung = np.clip((abstand - RAND) / 3, 0, 1)
        t = np.clip((abstand - RAND) / TIEFE, 0, 1)
        schatten = RAND_TON + (1 - RAND_TON) * t * (2 - t)
        ort = (slice(y0, y1), slice(x0, x1))
        # Der stehen gebliebene Rand der alten Fläche hat helle Körnung, die vor dem ruhigen Inneren blitzt
        fertig[ort] = np.where(maske[ort][..., None], np.minimum(fertig[ort], ruhig[ort]), fertig[ort])
        fertig[ort] = fertig[ort] * (1 - deckung[..., None]) + neu * (schatten * deckung)[..., None]
        gesamt[ort] = deckung
    return Image.fromarray(np.clip(fertig + 0.5, 0, 255).astype(np.uint8)), gesamt


def saum_schaelen(rgba: np.ndarray) -> np.ndarray:
    """Den schwarzen Saum oberhalb der Vorderwand von außen abtragen; ein Pixel Tuschekontur bleibt."""
    deckt = rgba[..., 3] > 40
    hell = np.where(deckt, rgba[..., :3].astype(np.float32) @ np.array([0.299, 0.587, 0.114], np.float32), 0)
    tiefe = ndimage.distance_transform_edt(np.pad(deckt, 1))[1:-1, 1:-1]
    schwarz = (ndimage.median_filter(hell, 5) < 62) & (tiefe <= SAUM)
    schwarz[TROG_VORDERWAND:] = False
    teile, _ = ndimage.label(schwarz | ~deckt)
    innen = deckt & ~np.isin(teile, np.unique(teile[~deckt]))
    bleibt = ndimage.binary_dilation(ndimage.binary_opening(innen)) & deckt
    weich = np.clip(ndimage.gaussian_filter(bleibt.astype(np.float32), 0.6) * 1.6 - 0.3, 0, 1) * 255
    fertig = rgba.copy()
    oben = slice(0, TROG_VORDERWAND)
    fertig[oben, :, 3] = np.minimum(rgba[oben, :, 3], weich[oben])
    return fertig


def trog_begradigen(rgba: np.ndarray, inhalt: tuple[int, int] | None) -> np.ndarray:
    """Alles außerhalb des gezeichneten Kastens abtragen; über der hinteren Kante bleibt der Inhalt, wie er ist."""
    fein = 8
    h, b = rgba.shape[:2]
    gross = Image.new("L", (b * fein, h * fein), 0)
    ImageDraw.Draw(gross).polygon([(x * fein, y * fein) for x, y in BOXTROG_UMRISS], fill=255)
    kasten = np.asarray(gross.resize((b, h), Image.BOX)).copy()
    if inhalt:
        kasten[:BOXTROG_HINTERKANTE, inhalt[0]:inhalt[1]] = 255
    fertig = rgba.copy()
    fertig[..., 3] = np.minimum(rgba[..., 3], kasten)
    teile, n = ndimage.label(fertig[..., 3] > 40)     # lose Krümel über der Kante
    groesse = ndimage.sum_labels(np.ones_like(teile), teile, range(n + 1))
    fertig[np.isin(teile, [i for i in range(1, n + 1) if groesse[i] < 30]), 3] = 0
    return fertig


def zuchtbuch_beschneiden(rgba: np.ndarray) -> np.ndarray:
    """Papiersaum über und rechts neben dem Einband entlang seiner Tuschekante abschneiden."""
    fein = 8
    h, b = rgba.shape[:2]
    gross = Image.new("L", (b * fein, h * fein), 0)
    ImageDraw.Draw(gross).polygon([(x * fein, y * fein) for x, y in ZUCHTBUCH_UMRISS], fill=255)
    fertig = rgba.copy()
    fertig[..., 3] = np.minimum(rgba[..., 3], np.asarray(gross.resize((b, h), Image.BOX)))
    return fertig


# ---------------------------------------------------------------- Befehle

def erzeugen(stufe: int, seeds: list[int]) -> None:
    import comfy  # noqa: PLC0415
    import qwen  # noqa: PLC0415
    e = INNERES[stufe]
    o = ordner(stufe)
    ref = o / "ref.png"
    vorlage(stufe, 2).crop(e.ausschnitt).save(ref)
    hoch = comfy.bild_hochladen(ref, f"boxinneres-{stufe}.png")
    b, h = e.ausschnitt[2] - e.ausschnitt[0], e.ausschnitt[3] - e.ausschnitt[1]
    for seed in seeds:
        t0 = time.time()
        wf = qwen.workflow(e.prompt, b, h, seed, True, [hoch], praefix=f"drachen-boxinneres-{stufe}")
        (o / f"s{seed}.png").write_bytes(comfy.ausfuehren(wf)[0])
        (o / f"s{seed}.json").write_text(json.dumps(
            {"seed": seed, "modell": qwen.MODELL_TURBO, "prompt": e.prompt, "ausschnitt": list(e.ausschnitt),
             "dauer": round(time.time() - t0, 1)}, ensure_ascii=False, indent=2) + "\n")
        print(f"Stall {stufe} s{seed}: {time.time() - t0:.0f} s", flush=True)


def bogen(stufe: int) -> None:
    """Je Seed oben das Gemalte, unten das Eingesetzte."""
    e = INNERES[stufe]
    bilder = [(Image.open(p), fuellen(stufe, Image.open(p))[0].crop(e.ausschnitt))
              for p in sorted(ordner(stufe).glob("s*.png"))]
    b, h = bilder[0][1].size
    blatt = Image.new("RGB", (b * len(bilder), 2 * h))
    for i, paar in enumerate(bilder):
        for j, bild in enumerate(paar):
            blatt.paste(bild.convert("RGB"), (i * b, j * h))
    PROBEBILDER.mkdir(parents=True, exist_ok=True)
    ziel = PROBEBILDER / f"boxinneres-{stufe}.jpg"
    blatt.save(ziel, quality=88)
    print(ziel)


def liefern(stufe: int) -> None:
    e = INNERES[stufe]
    o = ordner(stufe)
    schluessel = f"stall/stall-{stufe}"
    fertig, maske = fuellen(stufe, Image.open(o / f"s{e.seed}.png"))
    klein = vorlage(stufe, 1)
    maske1 = Image.fromarray((maske * 255).astype(np.uint8)).resize(klein.size, Image.BOX)
    klein.paste(fertig.resize(klein.size, Image.LANCZOS), (0, 0), maske1)
    ziel1, ziel2 = APP_BILDER / f"{schluessel}.webp", APP_BILDER / f"{schluessel}@2x.webp"
    fertig.save(ziel2, quality=GUETE_2X, method=6)
    klein.save(ziel1, quality=GUETE_1X, method=6)
    manifest = json.loads((APP_BILDER / "manifest.json").read_text())
    manifest[schluessel]["quelle"] = f"{WERKZEUG}: {schluessel} s{e.seed}"
    (APP_BILDER / "manifest.json").write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n")
    herkunft = ziel1.with_suffix("").with_suffix(".herkunft.json")
    davor = json.loads(herkunft.read_text())
    if davor["art"] == "boxinneres":
        davor = davor["herkunft_davor"]
    herkunft_schreiben(ziel1, {
        "art": "boxinneres", "schluessel": schluessel, "stufe": stufe,
        "vorlage": {"1x": e.vorlage[0], "zweiX": e.vorlage[1]}, "lauf": json.loads((o / f"s{e.seed}.json").read_text()),
        "ton": {"zeichnung": ZEICHNUNG, "dunst": list(DUNST), "helligkeit": HELLIGKEIT, "lichter": LICHTER}, "werkzeug": WERKZEUG, "geliefert": time.strftime("%Y-%m-%d %H:%M"),
        "lieferung": {"guete": GUETE_1X, "guete_2x": GUETE_2X}, "herkunft_davor": davor})
    print(f"{schluessel}: {ziel1.stat().st_size // 1024} KB, 2× {ziel2.stat().st_size // 1024} KB")


def troege() -> None:
    for futter, kennung in TROEGE.items():
        ziel = APP_BILDER / f"stall/tuertrog-{futter}.webp"
        Image.fromarray(saum_schaelen(np.asarray(_aus_git(kennung).convert("RGBA")))).save(ziel, quality=90, method=6)
        herkunft = json.loads(ziel.with_suffix(".herkunft.json").read_text())
        herkunft_schreiben(ziel, {**herkunft, "saum_geschaelt": {"werkzeug": WERKZEUG, "vorlage": kennung}})
        print(f"stall/tuertrog-{futter}: {ziel.stat().st_size // 1024} KB")


def troege_box() -> None:
    for futter, (kennung, inhalt) in BOXTROEGE.items():
        ziel = APP_BILDER / f"stall/trog-{futter}.webp"
        Image.fromarray(trog_begradigen(np.asarray(_aus_git(kennung).convert("RGBA")), inhalt)).save(ziel, quality=90, method=6)
        herkunft = json.loads(ziel.with_suffix(".herkunft.json").read_text())
        herkunft_schreiben(ziel, {**herkunft, "kanten_begradigt": {"werkzeug": WERKZEUG, "vorlage": kennung}})
        print(f"stall/trog-{futter}: {ziel.stat().st_size // 1024} KB")


def zuchtbuch() -> None:
    ziel = APP_BILDER / "kontor/zuchtbuch.webp"
    Image.fromarray(zuchtbuch_beschneiden(np.asarray(_aus_git(ZUCHTBUCH).convert("RGBA")))).save(ziel, quality=90, method=6)
    herkunft = json.loads(ziel.with_suffix(".herkunft.json").read_text())
    herkunft_schreiben(ziel, {**herkunft, "saum_beschnitten": {"werkzeug": WERKZEUG, "vorlage": ZUCHTBUCH}})
    print(f"kontor/zuchtbuch: {ziel.stat().st_size // 1024} KB")


if __name__ == "__main__":
    if sys.argv[1:] == ["troege"]:
        troege()
        raise SystemExit
    if sys.argv[1:] == ["troege-box"]:
        troege_box()
        raise SystemExit
    if sys.argv[1:] == ["zuchtbuch"]:
        zuchtbuch()
        raise SystemExit
    befehl, *stufen = [x for x in sys.argv[1:] if not x.startswith("--")] or [""]
    seeds_ = [int(s) for s in next((x.split("=", 1)[1] for x in sys.argv if x.startswith("--seeds=")),
                                   "1,2,3").split(",")]
    for st in map(int, stufen):
        if befehl == "erzeugen":
            erzeugen(st, seeds_)
        elif befehl == "bogen":
            bogen(st)
        elif befehl == "liefern":
            liefern(st)
        else:
            raise SystemExit(__doc__)
