"""Aufnahmen des Spikes „Papierdrache“: animierte WebP-Bilder und Standbilder.

Voraussetzung: der Entwicklungsserver läuft (im Projektwurzelverzeichnis):
    npx vite prototypen/spikes/papierdrache --port 5199 --strictPort
Dann:
    python3 -I prototypen/spikes/papierdrache/aufnehmen.py [name ...]
`ap2` nimmt alle Abnahmebilder von Arbeitspaket 2 (Teile im Papierstil, Ei) nach aufnahmen/teile-ap2/ auf, `ap3` die
Belege der Auflagen A–C aus Arbeitspaket 3 (Schlaflid, Muster, Ei) nach aufnahmen/auflagen-ap3/.
Port des Servers: Umgebungsvariable PORT (Standard 5199).

Je Bewegung zeichnet die Seite eine Bildfolge als Bogen (`?bogen=…`), Chromium nimmt den Bogen auf, und dieses
Skript schneidet ihn in Einzelbilder und speichert sie als animiertes WebP nach aufnahmen/.
"""

from __future__ import annotations

import os
import subprocess
import sys
import tempfile
from pathlib import Path
from urllib.parse import urlencode

from PIL import Image

HIER = Path(__file__).resolve().parent
ZIEL = HIER / "aufnahmen"
URL = f"http://localhost:{os.environ.get('PORT', '5199')}/index.html"
TAKT = 12   # Bilder je Sekunde


def schirmfoto(parameter: dict, breite: int, hoehe: int) -> Image.Image:
    datei = Path(tempfile.gettempdir()) / "papierdrache-aufnahme.png"
    datei.unlink(missing_ok=True)
    subprocess.run(
        ["chromium", "--headless=new", "--hide-scrollbars", "--no-sandbox", "--enable-unsafe-swiftshader",
         f"--window-size={breite},{hoehe}", "--virtual-time-budget=40000", f"--screenshot={datei}",
         f"{URL}?{urlencode(parameter)}"],
        check=False, capture_output=True, timeout=300)
    if not datei.exists():
        raise RuntimeError(f"Keine Aufnahme für {parameter}")
    return Image.open(datei).convert("RGB")


def bildfolge(parameter: dict, dauer: float, breite: int, hoehe: int, block: float = 9.0) -> list[Image.Image]:
    """Bilder einer Bewegung; lange Bewegungen in Blöcken, damit der Bogen nicht zu groß wird."""
    bilder: list[Image.Image] = []
    von = 0.0
    while von < dauer - 1e-6:
        stueck = min(block, dauer - von)
        anzahl = max(1, round(stueck * TAKT))
        spalten = min(anzahl, 10)
        zeilen = -(-anzahl // spalten)
        bogen = schirmfoto({**parameter, "bogen": anzahl, "dauer": stueck, "von": von, "spalten": spalten,
                            "breite": breite, "hoehe": hoehe}, breite * spalten, hoehe * zeilen)
        for i in range(anzahl):
            x, y = (i % spalten) * breite, (i // spalten) * hoehe
            bilder.append(bogen.crop((x, y, x + breite, y + hoehe)))
        von += stueck
    return bilder


def animation(name: str, parameter: dict, dauer: float, breite: int = 480, hoehe: int = 270, ordner: Path = ZIEL,
              qualitaet: int = 74) -> None:
    bilder = bildfolge(parameter, dauer, breite, hoehe)
    ordner.mkdir(parents=True, exist_ok=True)
    ziel = ordner / f"{name}.webp"
    bilder[0].save(ziel, save_all=True, append_images=bilder[1:], duration=round(1000 / TAKT), loop=0, quality=qualitaet, method=4)
    print(f"{ziel.relative_to(HIER)}: {len(bilder)} Bilder, {ziel.stat().st_size / 1e6:.1f} MB", flush=True)


def speichern(bogen: Image.Image, ordner: Path, name: str, qualitaet: int) -> Path:
    """Bogen als JPG; in den Ordnern der Arbeitspakete als WebP (kleiner, gleiche Qualität)."""
    if ordner == ZIEL:
        ziel = ordner / f"{name}.jpg"
        bogen.save(ziel, quality=qualitaet)
    else:
        ziel = ordner / f"{name}.webp"
        bogen.save(ziel, quality=qualitaet, method=6)
    return ziel


def standbilder(name: str, liste: list[tuple[str, dict]], breite: int = 800, hoehe: int = 450, spalten: int = 2,
                ordner: Path = ZIEL, qualitaet: int = 88) -> None:
    from PIL import ImageDraw, ImageFont  # noqa: PLC0415
    try:
        schrift = ImageFont.truetype("DejaVuSans.ttf", 15)
    except OSError:
        schrift = ImageFont.load_default()
    zeilen = -(-len(liste) // spalten)
    bogen = Image.new("RGB", (breite * spalten, hoehe * zeilen), (29, 27, 25))
    for i, (text, parameter) in enumerate(liste):
        bild = schirmfoto({"nackt": 1, **parameter, "breite": breite, "hoehe": hoehe}, breite, hoehe)
        ImageDraw.Draw(bild).text((10, 8), text, fill=(60, 40, 20), font=schrift, stroke_width=2, stroke_fill=(239, 229, 204))
        bogen.paste(bild, ((i % spalten) * breite, (i // spalten) * hoehe))
    ordner.mkdir(parents=True, exist_ok=True)
    ziel = speichern(bogen, ordner, name, qualitaet)
    print(f"{ziel.relative_to(HIER)}: {len(liste)} Bilder", flush=True)


FUNKE = {"art": "funkendrache"}
# Vergleichsbilder der nicht gewählten Druckbilder 5a und 5b; ihre Teilesätze liegen nicht im Repo
# (neu erzeugen: teile_umzeichnen.py papier-studienblatt studienblatt bzw. papier-feldskizze feldskizze)
GEMALT = {"einfaerbung": "gemalt"}
BOX_A = {"art": "funkendrache", "teile": "teile/studienblatt", "grund": "./grund/box-studienblatt.webp", "kante": "tinte", "zoom": 0.9, **GEMALT}
BOX_B = {"art": "funkendrache", "teile": "teile/feldskizze", "grund": "./grund/box-feldskizze.webp", "zoom": 0.9, **GEMALT}
# gewähltes Druckbild 5c mit der gewählten Fassung: Papier-Einfärbung, keine Schnittkante, leichter Schatten
# (alles Voreinstellung der Bühne)
BOX_C = {"grund": "./grund/box-federaquarell.webp", "zoom": 0.9}

AUFNAHMEN = {
    "ruhe": lambda: animation("ruhe", {**FUNKE, "szene": "ruhe"}, 5.6),
    "gehen": lambda: animation("gehen", {**FUNKE, "szene": "gehen"}, 2.2),
    "fluegel": lambda: animation("fluegel", {**FUNKE, "szene": "fluegel"}, 2.4),
    "fressen": lambda: animation("fressen", {**FUNKE, "szene": "fressen"}, 7),
    "schlafen": lambda: animation("schlafen", {**FUNKE, "szene": "schlafen"}, 11),
    "legetrick": lambda: animation("legetrick", {**FUNKE, "szene": "gehen", "takt": 12, "wackeln": 1, "schatten": 2}, 2.2),
    "ohne-morphs": lambda: animation("ohne-morphs", {**FUNKE, "szene": "fluegel", "atmen": 0, "stauchen": 0, "blinzeln": 0}, 2.4),
    "box-federaquarell": lambda: animation("box-federaquarell", {**BOX_C, "art": "funkendrache", "szene": "abfolge"}, 33, 640, 360),
    "box-himmelsdrache": lambda: animation("box-himmelsdrache", {**BOX_C, "art": "himmelsdrache", "szene": "ruhe", "zoom": 1}, 8.8, 640, 360),
    "box-lindwurm": lambda: animation("box-lindwurm", {**BOX_C, "art": "lindwurm", "szene": "fressen"}, 7, 640, 360),
    "glutdrache": lambda: animation("glutdrache", {"art": "glutdrache", "szene": "abfolge"}, 33),
    "wyvern": lambda: animation("wyvern", {"art": "wyvern", "szene": "gehen"}, 2.2),
    "himmelsdrache": lambda: animation("himmelsdrache", {"art": "himmelsdrache", "szene": "ruhe"}, 8.8),
    "himmelsdrache-gehen": lambda: animation("himmelsdrache-gehen", {"art": "himmelsdrache", "szene": "gehen"}, 2.2),
    "lindwurm": lambda: animation("lindwurm", {"art": "lindwurm", "szene": "abfolge"}, 33),
    # Flugfigur: zweite Figur desselben Drachen, geschnitten aus der Flugpose
    "fliegen": lambda: animation("fliegen", {"art": "glutdrache", "szene": "fliegen", "zoom": 0.85}, 4.4),
    "fliegen-wyvern": lambda: animation("fliegen-wyvern", {"art": "wyvern", "szene": "fliegen", "zoom": 0.85}, 4.4),
    "fliegen-himmelsdrache": lambda: animation("fliegen-himmelsdrache", {"art": "himmelsdrache", "szene": "fliegen", "zoom": 0.85}, 4.4),
    "gleiten": lambda: animation("gleiten", {"art": "funkendrache", "szene": "gleiten", "zoom": 0.85}, 4.4),
    "entwuerfe": lambda: standbilder("entwuerfe", [
        ("Himmelsdrache: bisherige Form", {"art": "himmel-bisher", "szene": "still", "t": 0, "klammern": 0}),
        ("Himmelsdrache: neue Form (im Spiel)", {"art": "himmelsdrache", "szene": "still", "t": 0, "klammern": 0}),
        ("Alternative: noch schlanker („Band“)", {"art": "himmel-band", "szene": "still", "t": 0, "klammern": 0}),
        ("Lindwurm: bisherige Form", {"art": "lindwurm-bisher", "szene": "still", "t": 0, "klammern": 0}),
        ("Lindwurm: neue Form (im Spiel)", {"art": "lindwurm", "szene": "still", "t": 0, "klammern": 0}),
        ("Alternative: massig, ein hoher Bogen", {"art": "lindwurm-ein-bogen", "szene": "still", "t": 0, "klammern": 0}),
    ], spalten=3, breite=640, hoehe=360),
    "schlangen": lambda: standbilder("schlangen", [
        ("Himmelsdrache: Papierteile auseinandergezogen", {"art": "himmelsdrache", "szene": "still", "t": 0, "auseinander": 0.7, "grund": "karo", "zoom": 0.62, "boden": 0.8}),
        ("Lindwurm: Papierteile auseinandergezogen", {"art": "lindwurm", "szene": "still", "t": 0, "auseinander": 0.7, "grund": "karo", "zoom": 0.62, "boden": 0.8}),
    ], breite=800, hoehe=450, spalten=2),
    "einfaerbung": lambda: standbilder("einfaerbung", [
        ("Bisher: gemalte Teile, Farbverlauf, weich schattiert", {**BOX_C, "art": "funkendrache", "szene": "ruhe", "t": 1, "teile": "gemalt", **GEMALT}),
        ("Neu: Federzeichnung mit Lasur (Papier-Einfärbung)", {**BOX_C, "art": "funkendrache", "szene": "ruhe", "t": 1}),
        ("Bisher, Glutdrache", {**BOX_C, "art": "glutdrache", "szene": "ruhe", "t": 1, "teile": "gemalt", **GEMALT}),
        ("Neu, Glutdrache", {**BOX_C, "art": "glutdrache", "szene": "ruhe", "t": 1}),
    ]),
    "kanten": lambda: standbilder("kanten", [
        ("Schnittkante: keine, Schatten leicht", {**FUNKE, "szene": "fressen", "t": 2.6, "kante": "keine"}),
        ("Schnittkante: feine Tuschelinie", {**FUNKE, "szene": "fressen", "t": 2.6, "kante": "tinte"}),
        ("Schnittkante: schmal, papierfarben, Schatten deutlich", {**FUNKE, "szene": "fressen", "t": 2.6, "kante": "papier", "schatten": 2}),
        ("Schnittkante: breit, weiß (wie in Runde 2)", {**FUNKE, "szene": "fressen", "t": 2.6, "kante": "weiss", "schatten": 2}),
    ]),
    "teilesaetze": lambda: standbilder("teilesaetze", [
        ("Bisher: gemalte Teile, Farbverlauf", {**FUNKE, "szene": "ruhe", "t": 1, "teile": "gemalt", **GEMALT}),
        ("Neu: Federzeichnung (5c) mit Lasur", {**FUNKE, "szene": "ruhe", "t": 1}),
        ("Bisher, Glutdrache", {"art": "glutdrache", "szene": "ruhe", "t": 1, "teile": "gemalt", **GEMALT}),
        ("Neu, Glutdrache", {"art": "glutdrache", "szene": "ruhe", "t": 1}),
        ("Lasur über den gemalten Teilen (ohne Zeichnung)", {**FUNKE, "szene": "ruhe", "t": 1, "teile": "gemalt"}),
        ("Ausschneidebogen: alle Papierteile auseinandergezogen", {**FUNKE, "szene": "still", "t": 0, "auseinander": 0.8, "grund": "karo", "zoom": 0.58, "boden": 0.8}),
    ]),
    "arten": lambda: standbilder("arten", [
        ("Glutdrache, gehend", {"art": "glutdrache", "szene": "gehen", "t": 0.3}),
        ("Wyvern, gehend", {"art": "wyvern", "szene": "gehen", "t": 0.3}),
        ("Lindwurm (neue Form), fressend", {"art": "lindwurm", "szene": "fressen", "t": 2.6}),
        ("Himmelsdrache (neue Form), Ruhe", {"art": "himmelsdrache", "szene": "ruhe", "t": 1}),
        ("Glutfunke (Glut × Funken), liegend", {"art": "glutfunke", "szene": "schlafen", "t": 5}),
        ("Moosschwinge (Wyvern), Flügelschlag", {"art": "moos", "szene": "fluegel", "t": 0.5}),
    ], spalten=3, breite=640, hoehe=360),
    # Jungtiere im Größenverhältnis zum erwachsenen Tier (zoom = Wachstumsfaktor 0,35 + 0,65 · Reife)
    "jungtiere": lambda: standbilder("jungtiere", [
        ("Glutdrache, Schlüpfling (Reife 0), Ruhe", {**BOX_C, "art": "glutdrache", "reife": 0, "zoom": 0.35, "szene": "ruhe", "t": 1}),
        ("Glutdrache, Schlüpfling, fressend", {**BOX_C, "art": "glutdrache", "reife": 0, "zoom": 0.35, "szene": "fressen", "t": 3}),
        ("Wyvern, Jungdrache (Reife 0,5), Flügelschlag", {**BOX_C, "art": "wyvern", "reife": 0.5, "zoom": 0.675, "szene": "fluegel", "t": 0.5}),
        ("Himmelsdrache, Jungdrache (Reife 0,3), gehend", {**BOX_C, "art": "himmelsdrache", "reife": 0.3, "zoom": 0.545, "szene": "gehen", "t": 0.6}),
        ("Lindwurm, Schlüpfling (Reife 0,1), schlafend", {**BOX_C, "art": "lindwurm", "reife": 0.1, "zoom": 0.415, "szene": "schlafen", "t": 5}),
        ("Funkendrache, Jungdrache (Reife 0,5), gehend", {**BOX_C, "art": "funkendrache", "reife": 0.5, "zoom": 0.675, "szene": "gehen", "t": 0.3}),
    ], spalten=3, breite=640, hoehe=360),
    "box": lambda: standbilder("box", [
        ("5c · Box in kolorierter Federzeichnung, keine Schnittkante, leichter Schatten", {**BOX_C, "art": "funkendrache", "szene": "gehen", "t": 0.3}),
        ("5c · Himmelsdrache in neuer Form", {**BOX_C, "art": "himmelsdrache", "szene": "ruhe", "t": 1, "zoom": 1}),
        ("5c · Lindwurm in neuer Form", {**BOX_C, "art": "lindwurm", "szene": "ruhe", "t": 1}),
        ("Zum Vergleich 5a · Federzeichnung mit Tuschelinie um jedes Teil", {**BOX_A, "szene": "gehen", "t": 0.3}),
        ("Zum Vergleich 5b · Bleistift und Aquarell", {**BOX_B, "szene": "fressen", "t": 2.6}),
    ], breite=1200, hoehe=675, spalten=1),
}


def ausschnitte(name: str, liste: list[tuple[str, dict, tuple[float, float, float, float]]], breite: int = 1600,
                hoehe: int = 900, spalten: int = 2, ordner: Path = ZIEL, qualitaet: int = 85, hoehe_zeile: int = 400) -> None:
    """Nahaufnahmen: Bühne groß aufnehmen, Ausschnitt (Anteile x0, y0, x1, y1) herausschneiden, zeilenweise auf
    `hoehe_zeile` gebracht nebeneinander setzen."""
    from PIL import ImageDraw, ImageFont  # noqa: PLC0415
    try:
        schrift = ImageFont.truetype("DejaVuSans.ttf", 15)
    except OSError:
        schrift = ImageFont.load_default()
    stuecke = []
    for text, parameter, (x0, y0, x1, y1) in liste:
        bild = schirmfoto({"nackt": 1, **parameter, "breite": breite, "hoehe": hoehe}, breite, hoehe)
        stueck = bild.crop((round(x0 * breite), round(y0 * hoehe), round(x1 * breite), round(y1 * hoehe)))
        stuecke.append((text, stueck))
    # je Zeile auf gleiche Höhe bringen (kleine Ausschnitte werden dabei vergrößert)
    zeilen = [stuecke[i:i + spalten] for i in range(0, len(stuecke), spalten)]
    zeilen = [[s.resize((round(s.width * hoehe_zeile / s.height), hoehe_zeile), Image.LANCZOS) for _, s in z] for z in zeilen]
    texte = [t for t, _ in stuecke]
    for j, z in enumerate(zeilen):
        for k, s in enumerate(z):
            ImageDraw.Draw(s).text((10, 8), texte[j * spalten + k], fill=(60, 40, 20), font=schrift, stroke_width=2,
                                   stroke_fill=(239, 229, 204))
    bogen = Image.new("RGB", (max(sum(s.width for s in z) for z in zeilen), hoehe_zeile * len(zeilen)), (29, 27, 25))
    for j, z in enumerate(zeilen):
        x = 0
        for s in z:
            bogen.paste(s, (x, j * hoehe_zeile))
            x += s.width
    ordner.mkdir(parents=True, exist_ok=True)
    ziel = speichern(bogen, ordner, name, qualitaet)
    print(f"{ziel.relative_to(HIER)}: {len(liste)} Ausschnitte", flush=True)


# ------------------------------------------------------------------ Arbeitspaket 2: Teilebibliothek und Ei
# Die Teile des Pakets (assets/teile/, Papierstil) auf allen Arten, Mischling, Schlüpfling, in Bewegung und Flug; Eier.
AP2 = HIER / "aufnahmen" / "teile-ap2"
AP2_DRACHEN = [
    ("Funkendrache", {"art": "funkendrache"}),
    ("Glutdrache", {"art": "glutdrache"}),
    ("Wyvern", {"art": "wyvern"}),
    ("Lindwurm", {"art": "lindwurm"}),
    ("Himmelsdrache", {"art": "himmelsdrache"}),
    ("Glutfunke (Mischling Glut × Funken)", {"art": "glutfunke"}),
    ("Moosschwinge (Wyvern, Gründerin)", {"art": "moos"}),
    ("Glutdrache, Schlüpfling (Reife 0)", {"art": "glutdrache", "reife": 0}),
    ("Himmelsdrache, Schlüpfling (Reife 0)", {"art": "himmelsdrache", "reife": 0}),
]
AP2_FLUG = [
    ("Funkendrache, Flügel oben", {"art": "funkendrache", "szene": "fliegen", "t": 0.1}),
    ("Funkendrache, Flügel unten", {"art": "funkendrache", "szene": "fliegen", "t": 0.5}),
    ("Glutdrache", {"art": "glutdrache", "szene": "fliegen", "t": 0.3}),
    ("Wyvern", {"art": "wyvern", "szene": "fliegen", "t": 0.3}),
    ("Himmelsdrache", {"art": "himmelsdrache", "szene": "fliegen", "t": 0.3}),
    ("Lindwurm (kriecht, gewollt)", {"art": "lindwurm", "szene": "fliegen", "t": 0.3}),
    ("Glutfunke, Gleiten", {"art": "glutfunke", "szene": "gleiten", "t": 0.3}),
    ("Glutdrache, Schlüpfling", {"art": "glutdrache", "reife": 0, "szene": "fliegen", "t": 0.3}),
    ("Moosschwinge, Gleiten", {"art": "moos", "szene": "gleiten", "t": 0.3}),
]
# Schlüpfling neben dem Ei seiner Art (zoom 0,35 = Wachstumsfaktor: so groß wie in der Box)
AP2_SCHLUEPFLINGE = [
    (f"{text}, Schlüpfling neben Ei", {"art": art, "reife": 0, "ei": 1, "szene": "ruhe", "t": 1})
    for text, art in [("Funkendrache", "funkendrache"), ("Glutdrache", "glutdrache"), ("Wyvern", "wyvern"),
                      ("Lindwurm", "lindwurm"), ("Himmelsdrache", "himmelsdrache"), ("Glutfunke", "glutfunke")]
]


def ap2_szene(szene: str, t: float) -> list[tuple[str, dict]]:
    return [(text, {**BOX_C, **p, "szene": szene, "t": t, "zoom": 0.85}) for text, p in AP2_DRACHEN]


AUFNAHMEN_AP2 = {
    "01-stand": lambda: standbilder("01-stand", ap2_szene("ruhe", 1), 640, 360, 3, AP2, 76),
    "02-gehen": lambda: standbilder("02-gehen", ap2_szene("gehen", 0.3), 640, 360, 3, AP2, 76),
    "03-fressen": lambda: standbilder("03-fressen", ap2_szene("fressen", 3), 640, 360, 3, AP2, 76),
    "04-schlafen": lambda: standbilder("04-schlafen", ap2_szene("schlafen", 5), 640, 360, 3, AP2, 76),
    "05-flug": lambda: standbilder("05-flug", [(t, {**p, "zoom": 0.8}) for t, p in AP2_FLUG], 640, 360, 3, AP2, 76),
    "10-eier-gross": lambda: standbilder("10-eier-gross", [("Eier, 3 Pixel je Einheit", {"eier": "gross"})], 1200, 960, 1, AP2, 78),
    "11-eier-raum": lambda: standbilder("11-eier-raum", [("Eier, 1,5 Pixel je Einheit (Drachenmaß der Räume)", {"eier": "raum"})], 900, 520, 1, AP2, 78),
    "12-eier-klein": lambda: standbilder("12-eier-klein", [("Eier, 0,6 Pixel je Einheit", {"eier": "klein"})], 600, 300, 1, AP2, 80),
    "13-eier-vergleich": lambda: standbilder("13-eier-vergleich", [
        ("bisher im Spiel: gemaltes Ei, Einfärbung gemalt", {"eier": "raum", "teile": "gemalt", **GEMALT}),
        ("neu: gezeichnetes Ei, Einfärbung Papier", {"eier": "raum"}),
    ], 900, 520, 1, AP2, 78),
    "14-schluepfling-ei": lambda: standbilder("14-schluepfling-ei", [(t, {**p, "zoom": 0.6}) for t, p in AP2_SCHLUEPFLINGE], 640, 360, 3, AP2, 76),
    "15-schluepfling-ei-box": lambda: standbilder("15-schluepfling-ei-box", [
        (t, {**BOX_C, **p, "zoom": 0.35}) for t, p in AP2_SCHLUEPFLINGE[:4]], 800, 450, 2, AP2, 76),
    "16-uebergang-gemalt": lambda: standbilder("16-uebergang-gemalt", [
        ("bisher: gemalte Teile, Einfärbung gemalt", {**BOX_C, "art": "glutdrache", "szene": "ruhe", "t": 1, "teile": "gemalt", **GEMALT}),
        ("Übergang bis AP 3: neue Teile, Einfärbung gemalt", {**BOX_C, "art": "glutdrache", "szene": "ruhe", "t": 1, **GEMALT}),
        ("Ziel: neue Teile, Einfärbung Papier", {**BOX_C, "art": "glutdrache", "szene": "ruhe", "t": 1}),
        ("bisher, Funkendrache", {**BOX_C, "art": "funkendrache", "szene": "ruhe", "t": 1, "teile": "gemalt", **GEMALT}),
        ("Übergang, Funkendrache", {**BOX_C, "art": "funkendrache", "szene": "ruhe", "t": 1, **GEMALT}),
        ("Ziel, Funkendrache", {**BOX_C, "art": "funkendrache", "szene": "ruhe", "t": 1}),
    ], 640, 360, 3, AP2, 76),
    # Kriterium 8: Gen-Farben und Muster, bisher (gemalt) neben Papier
    "17-muster": lambda: standbilder("17-muster", [
        (f"{text}{fassung}", {"art": art, "szene": "ruhe", "t": 1, **extra})
        for text, art in [("Glutdrache", "glutdrache"), ("Aschherz (Glutdrache, Gründerin)", "asche"),
                          ("Moosschwinge (Wyvern, Gründerin)", "moos"), ("Glutfunke (Mischling)", "glutfunke")]
        for fassung, extra in [(", bisher (gemalt)", {"teile": "gemalt", **GEMALT}), (", Papier", {})]
    ], 640, 360, 2, AP2, 76),
    # Nahaufnahmen (Bühne 1600 × 900, Ausschnitte 1:1) zu den Kriterien 3 bis 6 und 10
    "20-nah-kriterien": lambda: ausschnitte("20-nah-kriterien", [
        ("Funkendrache, Fresspose: Kopf ohne Halsstück", {"art": "funkendrache", "szene": "fressen", "t": 3}, (0.65, 0.478, 0.875, 0.856)),
        ("Glutdrache, Flügel über dem Rumpf", {"art": "glutdrache", "szene": "ruhe", "t": 1}, (0.425, 0.222, 0.7375, 0.622)),
        ("Himmelsdrache, Schwanzende mit Quaste", {"art": "himmelsdrache", "szene": "ruhe", "t": 1}, (0.11, 0.48, 0.3, 0.7)),
        ("Lindwurm, Schwanzende", {"art": "lindwurm", "szene": "ruhe", "t": 1}, (0.15, 0.5, 0.34, 0.72)),
        ("Glutdrache in Ruhe: Gelenke an Hüfte und Beinen", {"art": "glutdrache", "szene": "ruhe", "t": 1}, (0.45, 0.5, 0.7, 0.85)),
        ("Wyvern in Ruhe: Flügelansatz und Hals", {"art": "wyvern", "szene": "ruhe", "t": 1}, (0.5, 0.2, 0.75, 0.62)),
    ], spalten=2, ordner=AP2, qualitaet=78),
    "21-nah-schlaf": lambda: ausschnitte("21-nah-schlaf", [
        ("Funkendrache schläft (Papier, neue Teile)", {"art": "funkendrache", "szene": "schlafen", "t": 5}, (0.769, 0.633, 0.9125, 0.867)),
        ("bisher: gemalte Teile, Einfärbung gemalt", {"art": "funkendrache", "szene": "schlafen", "t": 5, "teile": "gemalt", **GEMALT}, (0.769, 0.633, 0.9125, 0.867)),
        ("Glutdrache schläft (Papier, neue Teile)", {"art": "glutdrache", "szene": "schlafen", "t": 5}, (0.7625, 0.656, 0.9, 0.878)),
        ("bisher, Glutdrache", {"art": "glutdrache", "szene": "schlafen", "t": 5, "teile": "gemalt", **GEMALT}, (0.7625, 0.656, 0.9, 0.878)),
    ], spalten=2, ordner=AP2, qualitaet=78),
    "22-nah-schluepfling-ei": lambda: ausschnitte("22-nah-schluepfling-ei", [
        (f"{text}: Schlüpfling neben Ei", {"art": art, "reife": 0, "ei": 1, "szene": "ruhe", "t": 1, "zoom": 0.6}, (0.45, 0.3, 0.95, 0.86))
        for text, art in [("Glutdrache", "glutdrache"), ("Funkendrache", "funkendrache"), ("Lindwurm", "lindwurm"), ("Wyvern", "wyvern")]
    ], spalten=2, ordner=AP2, qualitaet=76),
    "gehen-wyvern": lambda: animation("gehen-wyvern", {**BOX_C, "art": "wyvern", "szene": "gehen"}, 2.2, ordner=AP2, qualitaet=62),
    "fressen-schluepfling": lambda: animation("fressen-schluepfling", {**BOX_C, "art": "glutdrache", "reife": 0, "szene": "fressen", "zoom": 0.6}, 7, ordner=AP2, qualitaet=62),
    "schlafen-funkendrache": lambda: animation("schlafen-funkendrache", {**BOX_C, "art": "funkendrache", "szene": "schlafen"}, 11, ordner=AP2, qualitaet=50),
    "fliegen-himmelsdrache": lambda: animation("fliegen-himmelsdrache", {"art": "himmelsdrache", "szene": "fliegen", "zoom": 0.85}, 4.4, ordner=AP2, qualitaet=62),
    "fliegen-glutfunke": lambda: animation("fliegen-glutfunke", {"art": "glutfunke", "szene": "fliegen", "zoom": 0.85}, 4.4, ordner=AP2, qualitaet=62),
}
AUFNAHMEN.update(AUFNAHMEN_AP2)


# ------------------------------------------------------------------ Arbeitspaket 3: Auflagen A–C (Lid, Muster, Ei)
AP3 = HIER / "aufnahmen" / "auflagen-ap3"


def seite(name: str, pfad: str, breite: int, hoehe: int, ordner: Path = AP3, qualitaet: int = 82) -> None:
    """Ganze Prüfseite des Spikes aufnehmen (z. B. augen.html)."""
    datei = Path(tempfile.gettempdir()) / "papierdrache-seite.png"
    datei.unlink(missing_ok=True)
    subprocess.run(["chromium", "--headless=new", "--hide-scrollbars", "--no-sandbox", "--enable-unsafe-swiftshader",
                    f"--window-size={breite},{hoehe}", "--virtual-time-budget=60000", f"--screenshot={datei}",
                    URL.replace("index.html", pfad)], check=False, capture_output=True, timeout=600)
    ordner.mkdir(parents=True, exist_ok=True)
    ziel = speichern(Image.open(datei).convert("RGB"), ordner, name, qualitaet)
    print(f"{ziel.relative_to(HIER)}", flush=True)


# Auflage B: Stufen der Musterlasur (0 = bis dahin, 0,6 = gewählt, 1 = kräftig)
MUSTER_STUFEN = [(0.0, "bisher (0)"), (0.6, "gewählt (0,6)"), (1.0, "kräftig (1)")]
MUSTER_DRACHEN = [("Glutdrache", "glutdrache"), ("Aschherz (Glutdrache)", "asche"), ("Glutfunke (Mischling)", "glutfunke"),
                  ("Moosschwinge (Wyvern)", "moos"), ("Funkendrache", "funkendrache"), ("Wyvern", "wyvern"),
                  ("Lindwurm", "lindwurm"), ("Himmelsdrache", "himmelsdrache")]

AUFNAHMEN_AP3 = {
    "30-augen": lambda: seite("30-augen", "augen.html", 1800, 2700),
    "31-muster-stufen": lambda: standbilder("31-muster-stufen", [
        (f"{text}, Muster {stufe_text}", {"art": art, "szene": "ruhe", "t": 1, "musterstufe": stufe})
        for text, art in MUSTER_DRACHEN for stufe, stufe_text in MUSTER_STUFEN
    ], 560, 315, 3, AP3, 78),
    "32-muster-raum": lambda: standbilder("32-muster-raum", [
        (f"{text}, Muster {stufe_text}", {**BOX_C, "art": art, "szene": "ruhe", "t": 1, "zoom": 0.6, "musterstufe": stufe})
        for text, art in MUSTER_DRACHEN[:4] for stufe, stufe_text in MUSTER_STUFEN
    ], 560, 315, 3, AP3, 78),
    "33-eier": lambda: standbilder("33-eier", [("Eier, 1,5 Pixel je Einheit (Drachenmaß der Räume)", {"eier": "raum"})], 900, 520, 1, AP3, 80),
    "34-eier-gross": lambda: standbilder("34-eier-gross", [("Eier, 3 Pixel je Einheit", {"eier": "gross"})], 1200, 960, 1, AP3, 78),
    "35-schluepfling-ei": lambda: standbilder("35-schluepfling-ei", [(t, {**p, "zoom": 0.6}) for t, p in AP2_SCHLUEPFLINGE], 640, 360, 3, AP3, 76),
}
AUFNAHMEN.update(AUFNAHMEN_AP3)


def main() -> None:
    ZIEL.mkdir(exist_ok=True)
    namen = sys.argv[1:] or list(AUFNAHMEN)
    # „ap2“ bzw. „ap3“ steht für alle Aufnahmen von Arbeitspaket 2 (aufnahmen/teile-ap2/) bzw. 3 (aufnahmen/auflagen-ap3/)
    gruppen = {"ap2": list(AUFNAHMEN_AP2), "ap3": list(AUFNAHMEN_AP3)}
    namen = [n for name in namen for n in gruppen.get(name, [name])]
    for name in namen:
        AUFNAHMEN[name]()


if __name__ == "__main__":
    main()
