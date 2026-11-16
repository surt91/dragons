"""Trophäenzimmer (ADR 0023): die drei Raumbilder je Kontor-Stufe zusammensetzen, ansehen und in die App liefern.

Stufe 1 ist ein Panorama nach der Skizze (katalog `trophaeenzimmer-1`). Stufe 2 und 3 sind **derselbe Raum, der wächst**:
- Pokalschrank und Vitrine kommen aus einer Bearbeitung (katalog `trophaeenzimmer-ausbau-<stufe>`: Bild der Stufe 1,
  in den Bereichen `layout.tz_ausbau` die Skizze der Stufe). Nur diese Bereiche werden mit weicher Naht in das Bild der
  Stufe 1 gesetzt; ein Farbversatz je Kanal aus dem Ring um den Bereich gleicht den Ton an (das Modell malt die ganze
  Tapete etwas anders).
- Die hellen Stellen der Erinnerungswand werden nicht neu gemalt: Die Tapete unter den Stellen der Stufe 1 wird aus
  freien Streifen derselben Höhe daneben ergänzt, dann stehen Abzüge einer gemalten Stelle (mit Haken) an den Lagen der
  Stufe (`layout.tz_rahmen`). Neu gemalte Tapete wich im Ton sichtbar ab (2026-11-16, alle acht Seeds).
Außerhalb bleibt jedes Pixel wie in Stufe 1.

Aufruf (im Wurzelverzeichnis):
    python3 -I werkzeuge/raeume/trophaeenzimmer.py bogen <stufe> <stem> … [--raster]   # probebilder/tz-<stufe>.jpg
    python3 -I werkzeuge/raeume/trophaeenzimmer.py liefern                      # Auswahl aus auswahl.json in die App
Die Auswahl steht in auswahl.json unter `trophaeenzimmer/trophaeenzimmer-<stufe>` (waehlen.py).
"""

from __future__ import annotations

import json
import sys
import time
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, str(Path(__file__).resolve().parent))
from bausteine import PROBEBILDER, WURZEL, auswahl_laden, herkunft_schreiben, rohpfad  # noqa: E402
from layout import TROPHAEENZIMMER as TZ, TZ_NAHT, tz_ausbau, tz_rahmen, tz_raster  # noqa: E402

APP = WURZEL / "packages" / "app" / "src" / "raeume" / "bilder"
WERKZEUG = "werkzeuge/raeume/trophaeenzimmer.py"
STUFEN = tuple(TZ["stufen"])
# Erinnerungswand: Tapete unter den Stellen der Stufe 1 (x0, y0, x1, y1) und die freien Streifen, aus denen sie
# ergänzt wird (Verschiebung in x je Hälfte; links und rechts der Stellen, außerhalb des Scheins der Wandleuchter)
_WAND_FLICK = (1845, 78, 2155, 442)
_WAND_VERSATZ = (-185, 185)
# Füße der Vitrine der Stufe 1 stehen vor der Fußleiste auf den Dielen (x0, x1 je Fuß samt Schatten, Bühnenpixel);
# sie werden mit freien Dielen derselben Höhe überdeckt (`_BODEN_FREI`: x-Anfang eines freien Streifens)
_FUESSE_STUFE1 = ((1060, 1122), (1393, 1455))
_BODEN_FREI = 1520
_RAND_FARBE = 30           # Breite des Rings, aus dem der Farbversatz eines Ausbau-Bereichs kommt
_VERSATZ_MAX = 20


def _buehne(stem: str) -> np.ndarray:
    """Rohbild auf Bühnenhöhe 900, die linken `breite` Pixel, als Gleitkomma-RGB."""
    bild = Image.open(rohpfad(stem)).convert("RGB")
    bild = bild.resize((round(bild.width * 900 / bild.height), 900), Image.LANCZOS)
    if bild.width < TZ["breite"]:
        raise SystemExit(f"{stem}: {bild.width} px schmaler als {TZ['breite']}")
    return np.asarray(bild.crop((0, 0, TZ["breite"], 900)), np.float32)


def _weich(form: tuple[int, int], rechteck: tuple[int, int, int, int], naht: int) -> np.ndarray:
    """Maske 0–1: innen 1, zur Kante des Rechtecks über `naht` Pixel weich auf 0."""
    m = Image.new("L", (form[1], form[0]), 0)
    x0, y0, x1, y1 = rechteck
    m.paste(255, (x0 + naht, y0 + naht, x1 - naht, y1 - naht))
    return np.asarray(m.filter(ImageFilter.GaussianBlur(naht / 2)), np.float32)[..., None] / 255


def _ausbau(basis: np.ndarray, neu: np.ndarray, stufe: int) -> tuple[np.ndarray, dict]:
    """Pokalschrank und Vitrine der Stufe aus der Bearbeitung in das Bild der Stufe 1 setzen (Farbversatz je Bereich)."""
    bild = basis.copy()
    messung = {}
    for name, (x0, y0, x1, y1) in tz_ausbau(stufe).items():
        ring = np.zeros(basis.shape[:2], bool)
        ring[max(0, y0 - _RAND_FARBE):y1 + _RAND_FARBE, max(0, x0 - _RAND_FARBE):x1 + _RAND_FARBE] = True
        ring[y0:y1, x0:x1] = False
        versatz = np.clip(np.median(basis[ring], axis=0) - np.median(neu[ring], axis=0), -_VERSATZ_MAX, _VERSATZ_MAX)
        m = _weich(basis.shape, (x0, y0, x1, y1), TZ_NAHT)
        bild = bild * (1 - m) + (neu + versatz) * m
        messung[name] = {"rechteck": [x0, y0, x1, y1], "farbversatz": [round(float(v), 1) for v in versatz]}
    return bild.clip(0, 255), messung


def fuesse_weg(basis: np.ndarray) -> np.ndarray:
    """Bild der Stufe 1 ohne die Füße der kleinen Vitrine auf den Dielen (Vorlage des Ausbaus: Die neue Vitrine steht
    woanders; ohne das behielt das Modell die alten Füße)."""
    bild = basis.copy()
    b = TZ["boden"]
    for f0, f1 in _FUESSE_STUFE1:
        m = _weich(basis.shape, (f0 - 6, b - 4, f1 + 6, b + 40), 6)
        frei = bild.copy()
        frei[b - 4:b + 40, f0 - 6:f1 + 6] = basis[b - 4:b + 40, _BODEN_FREI:_BODEN_FREI + f1 - f0 + 12]
        bild = bild * (1 - m) + frei * m
    return bild


def _wand(basis: np.ndarray, stufe: int) -> np.ndarray:
    """Helle Stellen der Erinnerungswand an die Lagen der Stufe: Stellen der Stufe 1 übertapezieren, Abzüge setzen."""
    if stufe == 1:
        return basis
    w = TZ["wand"]
    rb, rh = w["rahmen_b"], w["rahmen_h"]
    eins = tz_rahmen(1)
    oben, unten = eins[0], eins[(len(eins) + 1) // 2]      # je eine gemalte Stelle der oberen und der unteren Reihe

    def abzug(mx: float, my: float) -> tuple[np.ndarray, int, int]:
        x0, y0 = round(mx - rb / 2 - 4), round(my - rh - 26)
        return basis[y0:round(my) + 4, x0:x0 + rb + 8].copy(), x0, y0

    vorlagen = {oben[1]: abzug(*oben)[0], unten[1]: abzug(*unten)[0]}
    x0, y0, x1, y1 = _WAND_FLICK
    mitte, ue = (x0 + x1) // 2, 20                                # Übergang der beiden Hälften: mitte ± ue
    (dl, dr) = _WAND_VERSATZ
    links = basis[y0:y1, x0 + dl:x1 + dl]
    rechts = basis[y0:y1, x0 + dr:x1 + dr]
    gewicht = np.clip((mitte + ue - np.arange(x0, x1)) / (2 * ue), 0, 1)[None, :, None]
    gemischt = basis.copy()
    gemischt[y0:y1, x0:x1] = links * gewicht + rechts * (1 - gewicht)
    m = _weich(basis.shape, _WAND_FLICK, 8)
    bild = basis * (1 - m) + gemischt * m
    for mx, my in tz_rahmen(stufe):
        v = vorlagen[my]
        ax, ay = round(mx - rb / 2 - 4), round(my - rh - 26)
        mm = _weich(v.shape, (0, 0, v.shape[1], v.shape[0]), 3)
        bild[ay:ay + v.shape[0], ax:ax + v.shape[1]] = bild[ay:ay + v.shape[0], ax:ax + v.shape[1]] * (1 - mm) + v * mm
    return bild


def zusammensetzen(stufe: int, stem: str, basis_stem: str) -> tuple[Image.Image, dict]:
    """Bild der Stufe: Stufe 1 aus ihrem Rohbild, Stufe 2 und 3 als Ausbau des Bilds der Stufe 1."""
    basis = _buehne(basis_stem)
    if stufe == 1:
        return Image.fromarray(basis.astype(np.uint8)), {}
    bild, messung = _ausbau(fuesse_weg(basis), _buehne(stem), stufe)
    return Image.fromarray(_wand(bild, stufe).round().astype(np.uint8)), messung


def _raster(bild: Image.Image, stufe: int) -> Image.Image:
    """Raster der App (Fächer, Felder, Rahmen) zum Ansehen über das Bild."""
    bild = bild.copy()
    d = ImageDraw.Draw(bild)
    for moebel in ("pokalschrank", "vitrine"):
        x0, y0, x1, y1 = tz_raster(moebel, stufe)
        zb, zh = TZ["zelle"][moebel]
        for x in range(x0, x1 + 1, zb):
            d.line([(x, y0), (x, y1)], fill=(255, 0, 0))
        for y in range(y0, y1 + 1, zh):
            d.line([(x0, y - 8), (x1, y - 8)], fill=(0, 220, 255), width=2)
    for mx, my in tz_rahmen(stufe):
        d.rectangle([mx - TZ["wand"]["rahmen_b"] / 2, my - TZ["wand"]["rahmen_h"], mx + TZ["wand"]["rahmen_b"] / 2, my],
                    outline=(255, 0, 0), width=2)
    return bild


def bogen(stufe: int, stems: list[str], raster: bool) -> Path:
    basis = auswahl_laden()["trophaeenzimmer/trophaeenzimmer-1"]
    teile = []
    for stem in stems:
        bild, _ = zusammensetzen(stufe, stem, basis if stufe > 1 else stem)
        bild = _raster(bild, stufe) if raster else bild
        teile.append(bild.resize((bild.width // 2, bild.height // 2), Image.LANCZOS))
    blatt = Image.new("RGB", (teile[0].width, sum(t.height for t in teile)))
    for i, t in enumerate(teile):
        blatt.paste(t, (0, i * t.height))
    PROBEBILDER.mkdir(parents=True, exist_ok=True)
    ziel = PROBEBILDER / f"tz-{stufe}.jpg"
    blatt.save(ziel, quality=85)
    print(ziel)
    return ziel


def liefern() -> None:
    from insitu import _manifest_eintraege  # noqa: PLC0415  (nur die eigenen Schlüssel im Manifest neu schreiben)
    auswahl = auswahl_laden()
    quellen = {}
    basis = auswahl["trophaeenzimmer/trophaeenzimmer-1"].removeprefix("papier/")
    for stufe in STUFEN:
        schluessel = f"trophaeenzimmer/trophaeenzimmer-{stufe}"
        stem = auswahl[schluessel].removeprefix("papier/")
        bild, messung = zusammensetzen(stufe, f"papier/{stem}", f"papier/{basis}")
        ziel = APP / f"{schluessel}.webp"
        ziel.parent.mkdir(parents=True, exist_ok=True)
        bild.save(ziel, quality=80, method=6)
        meta = lambda s: json.loads(rohpfad(f"papier/{s}").with_suffix(".json").read_text())  # noqa: E731
        felder = ("seed", "breite", "hoehe", "referenzen", "stil", "modell", "prompt")
        daten = {"art": "erzeugt", "schluessel": schluessel, "werkzeug": WERKZEUG, "stem": f"papier/{stem}",
                 **{k: meta(stem)[k] for k in felder if k in meta(stem)}, "zuschnitt": f"Höhe 900, linke {TZ['breite']} px",
                 "geliefert": time.strftime("%Y-%m-%d %H:%M")}
        if stufe > 1:
            daten["ausbau"] = {"basis": f"papier/{basis}", "bereiche": messung, "naht": TZ_NAHT,
                               "erinnerungswand": "helle Stellen der Stufe 1 übertapeziert (Streifen "
                                                  f"{list(_WAND_VERSATZ)} px daneben), Abzüge an tz_rahmen({stufe})"}
        herkunft_schreiben(ziel, daten)
        quellen[schluessel] = f"{WERKZEUG}: papier/{stem}" + (f" auf papier/{basis}" if stufe > 1 else "")
        print(f"{schluessel} ← papier/{stem} ({ziel.stat().st_size // 1024} KB)")
    _manifest_eintraege(list(quellen), {}, quellen)


if __name__ == "__main__":
    befehl = sys.argv[1] if len(sys.argv) > 1 else ""
    rest = [a for a in sys.argv[2:] if not a.startswith("--")]
    if befehl == "bogen":
        bogen(int(rest[0]), [s if s.startswith("papier/") else f"papier/{s}" for s in rest[1:]], "--raster" in sys.argv)
    elif befehl == "liefern":
        liefern()
    else:
        raise SystemExit(__doc__)
