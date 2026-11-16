"""Umbau: ein Möbel in einem gelieferten Raumbild ersetzen oder etwas Gemaltes entfernen, alles andere bleibt Pixel
für Pixel.

Ohne Blöcke (`TEXT_LEER` innen, `TEXT_WEG` draußen) malt das Modell nur weiter, was um das Entfernte herum ist
(Monatskalender im Kontor, Schuppen auf dem Trainingsplatz; Spieltest 2). Mehrere Aufträge können dasselbe Bild
treffen: `liefern` bricht ab, wenn das gelieferte Bild nicht mehr die Vorlage des Auftrags ist (sonst setzte ein
späterer Lauf eines älteren Auftrags den neueren still zurück) – dann `--neu-vorlage` und neu erzeugen.

Gebraucht für die Arbeitswand im Kontor (ADR 0030): Der alte Trophäenschrank verschwindet, an seiner Stelle hängt eine
leere Pinnwand über einem Aktenschrank. Bildliste und Maße: design/beobachtungen/raeume-und-bilder.md, Abschnitt
„Bildliste Kontor mit Arbeitswand“; Geometrie `layout.KONTOR_ARBEITSWAND` (= `ARBEITSWAND` der App, Test gleicht ab).

Verfahren je Auftrag (`UMBAUTEN`):
1. **Vorlage** ist das gelieferte Bild (beim ersten Lauf gesichert nach roh/papier/umbau/<auftrag>/vorlage.webp, mit
   Git-Blob-Kennung; nach dem Liefern arbeiten weitere Seeds weiter auf ihr).
2. **Leinwand:** ein Ausschnitt um das Möbel (`ausschnitt`, ganze Höhe). Das alte Möbel wird darin durch eine grobe
   Wand ersetzt – je Zeile zwischen den Wandstreifen links und rechts davon gemittelt (Putz, Täfelung, Fußleiste und
   Dielen liegen so genau auf ihrer Höhe), über `oben_wie` Zeilen die Zeile darüber fortgesetzt (Balken, Putz) –, darauf
   flache Farbblöcke der neuen Möbel (`bloecke`).
3. **Bearbeitung** mit dem Verweis des Stils (~1,2 MP, Seeds ab 3): Das Modell malt Wand und Möbel aus.
4. **Richten** auf die Leinwand (affin, `richten.py`), **Ton** je Zeile aus den Wandstreifen neben dem Fenster
   (`abschnitte.farbe_uebertragen`; auf den Möbeln ein mittlerer Faktor).
5. **Einsetzen nur im Fenster** (`fenster`): außerhalb die Vorlage exakt; an jeder der vier Seiten zwischen Fensterrand
   und dem Kern (altes Möbel ∪ neue Blöcke) läuft ein **Schnitt minimaler Abweichung** (`abschnitte.schnitt`, 4 px weich)
   – keine flächige Überblendung von gemalter und vorgegebener Wand: Deren Linien liegen einige Pixel verschieden, das
   gäbe doppelte, verschmierte Leisten (Falle aus dem Trophäenzimmer, 2026-11-17).
6. **Messen:** Differenz außerhalb des Fensters (muss 0 sein), Kanten an den Schnitten (`abschnitte.naht_sprung`-artig:
   Sprung über den Schnitt gegen die Körnung daneben), Lage der Möbelkanten.

    python3 -I werkzeuge/raeume/umbau.py erzeugen kontor-1 [--seeds=3,4,5,6] [--neu]
    python3 -I werkzeuge/raeume/umbau.py bogen kontor-1          # probebilder/umbau-kontor-1.jpg
    python3 -I werkzeuge/raeume/umbau.py waehlen kontor-1=s4
    python3 -I werkzeuge/raeume/umbau.py liefern kontor-1 …      # in die App, Herkunft, Manifest

Rohbilder und Kandidaten: roh/papier/umbau/<auftrag>/ (nicht versioniert), Wahl in roh/papier/umbau/auswahl.json.
"""

from __future__ import annotations

import json
import sys
import time
from dataclasses import dataclass, field
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

HIER = Path(__file__).resolve().parent
sys.path.insert(0, str(HIER))
sys.path.insert(0, str(HIER.parent / "comfyui"))
from bausteine import GEWAEHLT, PAPIER, PROBEBILDER, VERWEIS, blob_sha1, herkunft_schreiben  # noqa: E402
import abschnitte  # noqa: E402
import layout  # noqa: E402
import qwen  # noqa: E402

ORDNER = PAPIER / "umbau"
APP_BILDER = abschnitte.APP_BILDER
WERKZEUG = "werkzeuge/raeume/umbau.py"
HOEHE = 900
REF_BREITE = 10            # Breite der Wandstreifen links und rechts des alten Möbels für die grobe Wand
SCHNITT_RAND = 3           # der Schnitt bleibt so weit von den Rändern seines Streifens
HOLZ_SAETTIGUNG = 0.3      # gemalte Wand und ihr Schatten liegen darunter (≈ 0,15–0,25), Holz und Kork darüber
LIEFER_GUETE = 80          # wie die übrigen Hintergründe (app_liefern.py, umzeichnen.py)

TEXT = ("This picture shows part of {raum}, already finished: {wand}. On the wall there are a few rough, flat blocks of "
        "colour. Turn them into finished furniture with exactly the layout, position and proportions of the blocks, "
        "drawn in exactly the same technique, colours and light as the room around them: firm brown ink outlines, wood "
        "grain lines and fine parallel hatching in the shadows, exactly like the writing desk and the panelling, with "
        "the same depth and the same darker shading on the sides and under the top. {inhalt} Keep everything "
        "else exactly as it is: {bleibt} stay unchanged; the plaster, the panelling, the skirting and the floorboards "
        "continue straight and level behind and beside the new furniture at exactly the same heights. Only add a soft "
        "contact shadow on the floor where the cabinet stands. ")

# Ohne neues Möbel: Etwas Gemaltes verschwindet, an seiner Stelle ist nur Wand (Monatskalender im Kontor). Die Leinwand
# trägt dort die grobe Wand (je Zeile gemittelt), die das Modell als Putz fertig malt.
TEXT_LEER = ("This picture shows part of {raum}, already finished: {wand}. In one place the plaster looks smooth and "
             "blurred. Draw it as the same cream plastered wall as around it, in exactly the same technique and light: "
             "the same paper grain, the same faint watercolour wash and only a few light hatching strokes. Nothing "
             "hangs there and nothing is drawn there: no calendar, no frame, no paper, no nail and no shadow of "
             "anything. {inhalt}Keep everything else exactly as it is: {bleibt} stay unchanged. ")


@dataclass
class Umbau:
    schluessel: str                                  # App-Schlüssel des Hintergrunds
    reserve: int                                     # Bild-x = Kern-x + reserve
    ausschnitt: tuple[int, int]                      # Bild-x der Leinwand (ganze Höhe)
    fenster: tuple[int, int, int, int]               # Kern: nur hier ändert sich das Bild
    altes: tuple[int, int, int, int]                 # Kern: Kasten des alten Möbels (mit Schatten)
    oben_wie: int                                    # Kern-y: darüber wird die Zeile über dem alten Möbel fortgesetzt
    bloecke: list                                    # [(Farbe, [(Kern-x, y) …])] der neuen Möbel
    raum: str
    wand: str
    inhalt: str
    bleibt: str
    ton: list = field(default_factory=list)          # [(Messkasten, [Kästen], RGB)] (Kern): Ton danach, siehe ton_angleichen
    text: str = TEXT                                 # Vorlage des Prompts (TEXT: neue Möbel, TEXT_LEER: nur Wand)

    def bild_x(self, x: float) -> float:
        return x + self.reserve


# ---------------------------------------------------------------- Kontor (ADR 0030)

_AW = layout.KONTOR_ARBEITSWAND
_KORK = 12                       # Kork innen so weit vom Rahmen der Pinnwand (Bildliste)
_RAHMEN = (112, 78, 48)
_KORKFARBE = (184, 146, 100)
_SCHRANK = {1: (150, 112, 70), 2: (120, 82, 52), 3: (84, 50, 34)}
# Ton der Flächen nach dem Malen (Mittel je Kanal): Das Modell malt Kork kräftig orange (Sättigung ≈ 0,6) und die
# Möbel heller und flacher als die übrigen des Raums; Mittel des alten Schranks in Stufe 1: (168, 129, 82)
_KORKTON = (196, 158, 110)
_SCHRANKTON = {1: (166, 127, 82), 2: (138, 100, 66), 3: (112, 70, 48)}
_FUGE = {1: (110, 78, 48), 2: (80, 52, 32), 3: (50, 28, 18)}
_KONTOR_RAUM = {1: "the study of a farmhouse", 2: "the study of a well-to-do farmhouse",
                3: "the library study of a fine manor house"}
_KONTOR_WAND = ("a cream plastered wall above dark wooden wall panelling, a dark timber post at the top under the "
                "ceiling beam, honey-coloured floorboards, on the left the end of a big writing desk and a green felt "
                "board, on the right architectural plans pinned to the wall and a brass wall lamp")
_PINNWAND = {
    1: "a plain frame of light oak",
    2: "a frame of warm walnut with a simple moulded edge",
    3: "a frame of dark polished mahogany with a fine carved profile",
}
_AKTENSCHRANK = {
    1: ("The lower block is a simple, sturdy filing cabinet of plain light oak standing on the floor against the "
        "panelling: four equal drawers one above the other, each with a small brass cup handle and above it a small "
        "empty brass label holder, a plain flat top and four short square feet."),
    2: ("The lower block is a solid filing cabinet of warm walnut standing on the floor against the panelling: four "
        "equal drawers one above the other, each with a brass cup handle and above it a small empty brass label "
        "holder, a moulded top edge and a plinth on short bracket feet."),
    3: ("The lower block is a fine filing cabinet of dark polished mahogany standing on the floor against the "
        "panelling: at the top a roll-top section with a closed tambour shutter of thin vertical wooden slats and a "
        "small brass pull, below it three equal drawers, each with a polished brass cup handle and above it a small "
        "empty brass label holder, a profiled cornice on top and a carved plinth on short bracket feet."),
}
_LEER = (" The cork is completely bare and evenly coloured: no notes, no papers, no pins, no pictures, no holes and no "
         "spots. The labels are empty. Nothing carries letters, numbers or writing of any kind.")


def _rechteck(x0: float, y0: float, x1: float, y1: float) -> list:
    return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


def _kontor_bloecke(stufe: int, dx: int) -> list:
    px0, py0, px1, py1 = _AW["pinnwand"]
    ax0, ay0, ax1, ay1 = _AW["aktenschrank"]
    b = [(_RAHMEN, _rechteck(px0 + dx, py0, px1 + dx, py1)),
         (_KORKFARBE, _rechteck(px0 + dx + _KORK, py0 + _KORK, px1 + dx - _KORK, py1 - _KORK)),
         (_SCHRANK[stufe], _rechteck(ax0 + dx, ay0, ax1 + dx, ay1))]
    # Fugen der Schubladen (vier gleiche; in Stufe 3 oben der Rollverschluss und drei Schubladen) als Führung
    fach = (ay1 - 22 - (ay0 + 14)) / 4
    for i in range(1, 4):
        y = ay0 + 14 + i * fach
        b.append((_FUGE[stufe], _rechteck(ax0 + dx + 8, y - 2, ax1 + dx - 8, y + 2)))
    b.append((_FUGE[stufe], _rechteck(ax0 + dx, ay1 - 22, ax1 + dx, ay1 - 18)))
    return b


def _kontor(stufe: int) -> Umbau:
    dx = _AW["versatz"][stufe]
    return Umbau(
        schluessel=f"kontor/kontor-{stufe}", reserve=344, ausschnitt=(1500, 2100),
        fenster=(1282 + dx, 70, 1590 + dx, 750), altes=(1300 + dx, 90, 1578 + dx, 732), oben_wie=_AW["pinnwand"][1],
        bloecke=_kontor_bloecke(stufe, dx), raum=_KONTOR_RAUM[stufe], wand=_KONTOR_WAND,
        inhalt=(f"The upper block is an empty cork pinboard hanging flat on the wall: {_PINNWAND[stufe]} around an even, "
                f"natural warm light-brown cork surface, softly speckled, in a gentle watercolour wash. {_AKTENSCHRANK[stufe]}{_LEER}"),
        bleibt="the wall, the panelling, the timber post, the floor, the desk on the left, the plans and the lamp on the right",
        ton=_kontor_ton(stufe, dx))


def _kontor_ton(stufe: int, dx: int) -> list:
    px0, py0, px1, py1 = _AW["pinnwand"]
    ax0, ay0, ax1, ay1 = _AW["aktenschrank"]
    kork = (px0 + dx + _KORK + 4, py0 + _KORK + 4, px1 + dx - _KORK - 4, py1 - _KORK - 4)
    # Kork: genau seine Fläche; Holz (Rahmen und Schrank): gemessen an der Front des Schranks
    kork_ganz = (px0 + dx + _KORK - 3, py0 + _KORK - 3, px1 + dx - _KORK + 3, py1 - _KORK + 3)
    return [(kork, [kork_ganz], _KORKTON),
            ((ax0 + dx + 4, ay0 + 4, ax1 + dx - 4, ay1 - 24), [(px0 + dx, py0, px1 + dx, py1), (ax0 + dx, ay0, ax1 + dx, ay1)],
             _SCHRANKTON[stufe])]


# ---------------------------------------------------------------- Kontor: Monatskalender entfernen (Spieltest 2, Nr. 12)

# Gemalter Monatskalender samt Schlagschatten (Kern, am Bild gemessen); der Abreißkalender der App deckte ihn nicht ganz,
# rechts und unten schaute er hervor. Rechts endet das Fenster des Umbaus vor der grünen Tafel (Kern-x 1033 / 1043 / 1040).
_MONATSKALENDER = {1: (820, 115, 1020, 348), 2: (840, 118, 1030, 346), 3: (832, 117, 1027, 346)}
_TAFEL_LINKS = {1: 1033, 2: 1043, 3: 1040}


def _kontor_kalender(stufe: int) -> Umbau:
    x0, y0, x1, y1 = _MONATSKALENDER[stufe]
    return Umbau(
        schluessel=f"kontor/kontor-{stufe}", reserve=344, ausschnitt=(1000, 1600),
        fenster=(x0 - 14, y0 - 20, _TAFEL_LINKS[stufe] - 2, y1 + 30), altes=(x0, y0, x1, y1), oben_wie=y0,
        bloecke=[], raum=_KONTOR_RAUM[stufe],
        wand=("a cream plastered wall between a window with curtains on the left and a framed green felt board on the "
              "right, above dark wooden wall panelling"),
        inhalt="", bleibt="the window, the curtains, the green board, the panelling and the ceiling beam",
        text=TEXT_LEER)


# ---------------------------------------------------------------- Trainingsplatz: Schuppen entfernen (Spieltest 2, Nr. 11)

# Draußen: Was weg soll, wird zu dem, was dahinter weiterläuft (`inhalt`).
TEXT_WEG = ("This picture shows {raum}, already finished: {wand}. In one place the picture looks smooth and blurred. "
            "Draw there what continues from around it: {inhalt} Draw it in exactly the same technique, colours and "
            "light as the rest of the picture. No building, no shed, no roof and no wall stands there. Keep everything "
            "else exactly as it is: {bleibt} stay unchanged. ")

# Der Schuppen stand in der Zaunlinie: Die Riegel endeten an seinen Wänden, ein Pfosten stand vor ihm (Bild-x = Kern-x;
# unten bis zum Fuß dieses Pfostens, sonst bleibt ein Stumpf; rechts endet der Kasten vor dem nächsten Pfosten).
_SCHUPPEN = (1378, 226, 1651, 447)

UMBAUTEN: dict[str, Umbau] = {
    **{f"kontor-{s}": _kontor(s) for s in (1, 2, 3)},
    **{f"kontor-kalender-{s}": _kontor_kalender(s) for s in (1, 2, 3)},
    "trainingsplatz-schuppen": Umbau(
        schluessel="trainingsplatz/trainingsplatz", reserve=0, ausschnitt=(1100, 1940),
        fenster=(_SCHUPPEN[0] - 22, _SCHUPPEN[1] - 22, _SCHUPPEN[2] + 22, _SCHUPPEN[3] + 14), altes=_SCHUPPEN,
        oben_wie=_SCHUPPEN[1], bloecke=[], raum="a training ground on a meadow outdoors",
        wand=("a long wooden rail fence with two horizontal rails and square posts runs across the picture in front of "
              "leafy trees, gentle green hills and a pale sky"),
        inhalt=("the wooden rail fence continues straight and level with both rails at exactly the same height as on "
                "the left and on the right, with square posts at the same spacing as elsewhere; behind the fence the leafy "
                "tree on the left ends naturally, then the gentle green hill and the pale sky; at the foot of the fence "
                "the same tufts of grass."),
        bleibt="the fence posts outside the gap, the trees, the hills and the meadow", text=TEXT_WEG),
}


# ---------------------------------------------------------------- Bausteine

def ordner(name: str) -> Path:
    o = ORDNER / name
    o.mkdir(parents=True, exist_ok=True)
    return o


def auswahl() -> dict[str, str]:
    p = ORDNER / "auswahl.json"
    return json.loads(p.read_text()) if p.exists() else {}


def vorlage(name: str, neu: bool = False) -> tuple[np.ndarray, dict]:
    """Das gelieferte Bild vor dem Umbau (beim ersten Lauf gesichert; `neu`: das heute gelieferte übernehmen)."""
    u = UMBAUTEN[name]
    o = ordner(name)
    pfad, info = o / "vorlage.webp", o / "vorlage.json"
    app = APP_BILDER / f"{u.schluessel}.webp"
    if neu or not pfad.exists():
        pfad.write_bytes(app.read_bytes())
        herkunft = APP_BILDER / f"{u.schluessel}.herkunft.json"
        info.write_text(json.dumps({"datei": f"packages/app/src/raeume/bilder/{u.schluessel}.webp",
                                    "blob": blob_sha1(app), "herkunft": json.loads(herkunft.read_text())
                                    if herkunft.exists() else None}, ensure_ascii=False, indent=2) + "\n")
    return np.asarray(Image.open(pfad).convert("RGB"), np.float32), json.loads(info.read_text())


def _in_ausschnitt(u: Umbau, kasten: tuple[float, float, float, float]) -> tuple[int, int, int, int]:
    x0, y0, x1, y1 = kasten
    a0 = u.ausschnitt[0]
    return round(u.bild_x(x0) - a0), round(y0), round(u.bild_x(x1) - a0), round(y1)


def _bloecke_im_ausschnitt(u: Umbau) -> list:
    a0 = u.ausschnitt[0]
    return [(f, [(u.bild_x(x) - a0, y) for x, y in p]) for f, p in u.bloecke]


def leinwand(u: Umbau, basis: np.ndarray) -> tuple[Image.Image, np.ndarray]:
    """Leinwand (Ausschnitt mit grober Wand statt des alten Möbels und den Blöcken) und die grobe Wand allein."""
    a0, a1 = u.ausschnitt
    teil = basis[:, a0:a1].copy()
    x0, y0, x1, y1 = _in_ausschnitt(u, u.altes)
    links = teil[:, x0 - REF_BREITE:x0].mean(axis=1)
    rechts = teil[:, x1:x1 + REF_BREITE].mean(axis=1)
    t = (np.arange(x0, x1) - x0 + 0.5) / (x1 - x0)
    wand = links[:, None, :] * (1 - t[None, :, None]) + rechts[:, None, :] * t[None, :, None]
    teil[y0:y1, x0:x1] = wand[y0:y1]
    # oben: die Zeile über dem alten Möbel fortsetzen (Balken und Putz laufen bis an die neuen Möbel)
    teil[y0:u.oben_wie, x0:x1] = teil[y0 - 1, x0:x1][None]
    return abschnitte._flaechen_bild(_bloecke_im_ausschnitt(u), (a1 - a0, HOEHE),
                                     Image.fromarray(np.clip(teil, 0, 255).astype(np.uint8))), teil


def arbeitsgroesse(breite: int) -> tuple[int, int]:
    f = (1.2e6 / (breite * HOEHE)) ** 0.5
    return round(breite * f / 16) * 16, round(HOEHE * f / 16) * 16


def kern_maske(u: Umbau, groesse: tuple[int, int]) -> np.ndarray:
    """Kern (0/1): altes Möbel und neue Blöcke – hier gilt immer das Gemalte."""
    m = Image.new("L", groesse, 0)
    z = ImageDraw.Draw(m)
    z.rectangle(_in_ausschnitt(u, u.altes), fill=255)
    for _, p in _bloecke_im_ausschnitt(u):
        z.polygon(p, fill=255)
    return np.asarray(m, np.float32) / 255 > 0.5


def _schnitt_gewicht(innen: np.ndarray, aussen: np.ndarray) -> tuple[np.ndarray, dict]:
    """Streifen zwischen Kern (Spalte 0 = innen) und Fensterrand (letzte Spalte): Gewicht des Gemalten je Pixel."""
    w_aussen, info = abschnitte.schnitt(innen, aussen, rand=SCHNITT_RAND)
    return 1 - w_aussen, info


def einsetzen(u: Umbau, basis: np.ndarray, gemalt: np.ndarray) -> tuple[np.ndarray, np.ndarray, dict]:
    """Gemaltes (Ausschnittgröße) nur im Fenster einsetzen, mit vier Schnitten. Rückgabe: Bild, Gewicht, Kennzahlen."""
    a0, a1 = u.ausschnitt
    teil = basis[:, a0:a1]
    B = a1 - a0
    kern = kern_maske(u, (B, HOEHE))
    ys, xs = np.where(kern)
    kx0, kx1, ky0, ky1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    fx0, fy0, fx1, fy1 = _in_ausschnitt(u, u.fenster)
    gewicht = np.zeros((HOEHE, B), np.float32)
    gewicht[fy0:fy1, fx0:fx1] = 1
    info = {}
    # links: Streifen fx0 … kx0 (innen = rechts), rechts: kx1 … fx1, oben: fy0 … ky0, unten: ky1 … fy1
    zeilen = slice(fy0, fy1)
    g, info["links"] = _schnitt_gewicht(gemalt[zeilen, fx0:kx0][:, ::-1], teil[zeilen, fx0:kx0][:, ::-1])
    gewicht[zeilen, fx0:kx0] *= g[:, ::-1]
    g, info["rechts"] = _schnitt_gewicht(gemalt[zeilen, kx1:fx1], teil[zeilen, kx1:fx1])
    gewicht[zeilen, kx1:fx1] *= g
    spalten = slice(fx0, fx1)
    g, info["oben"] = _schnitt_gewicht(gemalt[fy0:ky0, spalten][::-1].transpose(1, 0, 2),
                                       teil[fy0:ky0, spalten][::-1].transpose(1, 0, 2))
    gewicht[fy0:ky0, spalten] *= g.T[::-1]
    g, info["unten"] = _schnitt_gewicht(gemalt[ky1:fy1, spalten].transpose(1, 0, 2),
                                        teil[ky1:fy1, spalten].transpose(1, 0, 2))
    gewicht[ky1:fy1, spalten] *= g.T
    neu = basis.copy()
    neu[:, a0:a1] = teil * (1 - gewicht[..., None]) + gemalt * gewicht[..., None]
    voll = np.zeros(basis.shape[:2], np.float32)
    voll[:, a0:a1] = gewicht
    return neu, voll, info


def ton_angleichen(u: Umbau, gemalt: np.ndarray, wand: np.ndarray) -> tuple[np.ndarray, list]:
    """Ton der Möbel in `u.ton` setzen: Faktor je Kanal aus dem Mittel im Messkasten. Ein Kasten in der Liste gilt
    genau (Kork); mehrere sind Möbel: dort gilt er auf dem Holz (Kästen seitlich und oben 8 px erweitert): was sich von der groben Wand
    der Leinwand abhebt und gesättigt ist wie Holz (sonst färbte der Faktor den Schlagschatten an der Wand bläulich).
    Was ein früherer Eintrag getönt hat, bleibt (der Kork im Kasten des Rahmens). Die Zeichnung bleibt."""
    aus = gemalt.copy()
    info = []
    abstand = np.abs(ndimage.gaussian_filter(gemalt, (2, 2, 0)) - ndimage.gaussian_filter(wand, (2, 2, 0))).mean(axis=2)
    mx, mn = gemalt.max(axis=2), gemalt.min(axis=2)
    saettigung = (mx - mn) / np.maximum(mx, 1)
    erledigt = np.zeros(gemalt.shape[:2], bool)       # was ein früherer Eintrag schon getönt hat (Kork im Rahmen)
    for kasten, moebel, ziel in u.ton:
        x0, y0, x1, y1 = _in_ausschnitt(u, kasten)
        ist = gemalt[y0:y1, x0:x1].reshape(-1, 3).mean(axis=0)
        f = np.clip(np.array(ziel, np.float32) / np.maximum(ist, 1), 0.5, 1.6)
        m = np.zeros(gemalt.shape[:2], bool)
        genau = len(moebel) == 1
        if genau:
            mx0, my0, mx1, my1 = _in_ausschnitt(u, moebel[0])
            m[my0:my1, mx0:mx1] = True
        for k in ([] if genau else moebel):
            mx0, my0, mx1, my1 = _in_ausschnitt(u, k)
            m[my0 - 8:my1 + 3, mx0 - 8:mx1 + 8] = True       # unten nur 3 px: darunter liegen Dielen
        if not genau:
            m &= (abstand > 14) & (saettigung > HOLZ_SAETTIGUNG)
            m = ndimage.binary_opening(m)
            m[y0:y1, x0:x1] = True
        m &= ~erledigt
        erledigt |= m
        m = ndimage.gaussian_filter(m.astype(np.float32), 1.0)[..., None]
        aus = aus * (1 - m) + aus * f[None, None, :] * m
        info.append({"messkasten_kern": list(kasten), "kaesten_kern": [list(k) for k in moebel],
                     "ist": [round(float(v), 1) for v in ist], "ziel": list(ziel), "faktor": [round(float(v), 3) for v in f]})
    return aus, info


def ausserhalb(u: Umbau, alt: np.ndarray, neu: np.ndarray) -> dict:
    """Differenz außerhalb des Fensters (Grauwerte): muss 0 sein."""
    fx0, fy0, fx1, fy1 = (round(u.bild_x(u.fenster[0])), u.fenster[1], round(u.bild_x(u.fenster[2])), u.fenster[3])
    m = np.ones(alt.shape[:2], bool)
    m[fy0:fy1, fx0:fx1] = False
    d = np.abs(np.round(neu) - np.round(alt))[m]
    return {"max": float(d.max()), "mittel": round(float(d.mean()), 4), "pixel_geaendert": int((d.max(axis=-1) > 0).sum())}


def schnitt_kanten(neu: np.ndarray, gewicht: np.ndarray) -> dict:
    """Sprung über die Schnitte: mittlerer Gradientenbetrag auf dem Schnitt (Gewicht ≈ 0,5) gegen den im Fenster
    daneben (Körnung). Ein Verhältnis um 1 heißt: Der Schnitt ist im Bild nicht als Kante zu sehen."""
    g = ndimage.gaussian_filter(neu.mean(axis=2), 0.7)
    grad = np.hypot(ndimage.sobel(g, 0), ndimage.sobel(g, 1))
    auf = (gewicht > 0.3) & (gewicht < 0.7)
    nahe = ndimage.binary_dilation(auf, iterations=8) & ~ndimage.binary_dilation(auf, iterations=3)
    if not auf.any():
        return {}
    return {"auf_schnitt": round(float(grad[auf].mean()), 2), "daneben": round(float(grad[nahe].mean()), 2),
            "verhaeltnis": round(float(grad[auf].mean() / max(grad[nahe].mean(), 1e-6)), 2)}


def _qwen(text: str, ziel: Path, groesse: tuple[int, int], seed: int, ref: Path) -> float:
    return abschnitte._qwen(text, ziel, groesse, seed, ref)


# ---------------------------------------------------------------- Befehle

def erzeugen(name: str, seeds: list[int], neu: bool = False) -> None:
    from richten import richten  # noqa: PLC0415
    u = UMBAUTEN[name]
    o = ordner(name)
    basis, vinfo = vorlage(name, "--neu-vorlage" in sys.argv)
    a0, a1 = u.ausschnitt
    B = a1 - a0
    lw, grob = leinwand(u, basis)
    lw.save(o / "leinwand.png")
    groesse = arbeitsgroesse(B)
    ref = o / "ref.png"
    lw.resize(groesse, Image.LANCZOS).save(ref)
    text = u.text.format(raum=u.raum, wand=u.wand, inhalt=u.inhalt, bleibt=u.bleibt) + VERWEIS
    for seed in seeds:
        stem = f"s{seed}"
        roh = o / f"{stem}-roh.png"
        alt = json.loads((o / f"{stem}.json").read_text()) if (o / f"{stem}.json").exists() else {}
        if roh.exists() and not neu and alt.get("prompt") == text:
            dauer = alt.get("dauer", 0)
        else:
            dauer = _qwen(text, roh, groesse, seed, ref)
        gerichtet, werte = richten(lw, Image.open(roh))
        gemalt = np.asarray(gerichtet, np.float32)
        # Ton je Zeile aus den Wandstreifen zwischen Fensterrand und altem Möbel (beide Seiten)
        fx0, _, fx1, _ = _in_ausschnitt(u, u.fenster)
        kx0, _, kx1, _ = _in_ausschnitt(u, u.altes)
        moebel = abschnitte.moebel_maske(_bloecke_im_ausschnitt(u), (B, HOEHE))
        gemalt, farbe = abschnitte.farbe_uebertragen(gemalt, basis[:, a0:a1], [slice(fx0 - 30, kx0), slice(kx1, fx1 + 30)],
                                                     moebel)
        gemalt, ton = ton_angleichen(u, gemalt, grob)
        fertig, gewicht, schnitte = einsetzen(u, basis, gemalt)
        fertig = np.clip(fertig, 0, 255)
        Image.fromarray(fertig.astype(np.uint8)).save(o / f"{stem}.png")
        meta = {"auftrag": name, "schluessel": u.schluessel, "seed": seed, "stem": stem, "vorlage": vinfo,
                "ausschnitt": list(u.ausschnitt), "fenster_kern": list(u.fenster), "reserve": u.reserve,
                "altes_moebel_kern": list(u.altes), "arbeitsgroesse": list(groesse), "stil": GEWAEHLT,
                "modell": qwen.MODELL_TURBO, "prompt": text, "dauer": round(dauer, 1), "werkzeug": WERKZEUG,
                "ausgleich": {"matrix": werte.get("ausgleich", {}).get("matrix"),
                              "rest": werte.get("gerichtet", {}).get("rest"), "nieten": werte["nieten"]},
                "farbe": farbe, "ton": ton, "schnitte": schnitte,
                "messung": {"ausserhalb_fenster": ausserhalb(u, basis, fertig),
                            "schnitt_kanten": schnitt_kanten(fertig, gewicht)}}
        (o / f"{stem}.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n")
        print(f"{name} {stem}: {dauer:.0f} s · Ausgleich {werte['nieten'] or 'ok'} · außerhalb "
              f"{meta['messung']['ausserhalb_fenster']} · Schnitt {meta['messung']['schnitt_kanten']}", flush=True)


def _ausschnitt_bild(u: Umbau, bild: Image.Image, rand: int = 40) -> Image.Image:
    x0, y0, x1, y1 = u.fenster
    return bild.crop((round(u.bild_x(x0)) - rand, max(0, y0 - rand), round(u.bild_x(x1)) + rand, min(HOEHE, y1 + rand)))


def bogen(name: str) -> Path:
    """Vorher, Leinwand und je Kandidat der Fensterausschnitt; darunter die Ränder des Fensters doppelt groß."""
    u = UMBAUTEN[name]
    o = ordner(name)
    basis, _ = vorlage(name)
    vorher = Image.fromarray(basis.astype(np.uint8))
    teile = [("vorher", _ausschnitt_bild(u, vorher))]
    lw = Image.open(o / "leinwand.png")
    voll = vorher.copy()
    voll.paste(lw, (u.ausschnitt[0], 0))
    teile.append(("Leinwand", _ausschnitt_bild(u, voll)))
    for p in sorted(o.glob("s*.png")):
        if p.stem.endswith("-roh"):
            continue
        meta = json.loads(p.with_suffix(".json").read_text())
        k = meta["messung"]["schnitt_kanten"]
        teile.append((f"{p.stem} Schnitt {k.get('verhaeltnis')}", _ausschnitt_bild(u, Image.open(p))))
    from schaustuecke import _beschriftet, _stapeln, _zeile  # noqa: PLC0415
    zeilen = [_zeile([_beschriftet(b, t) for t, b in teile[i:i + 4]]) for i in range(0, len(teile), 4)]
    PROBEBILDER.mkdir(parents=True, exist_ok=True)
    ziel = PROBEBILDER / f"umbau-{name}.jpg"
    _stapeln(zeilen).save(ziel, quality=88)
    print(ziel)
    return ziel


def waehlen(paare: list[str]) -> None:
    a = auswahl()
    for p in paare:
        k, _, stem = p.partition("=")
        if not (ORDNER / k / f"{stem}.png").exists():
            raise SystemExit(f"{k}: {stem} fehlt")
        a[k] = stem
    ORDNER.mkdir(parents=True, exist_ok=True)
    (ORDNER / "auswahl.json").write_text(json.dumps(dict(sorted(a.items())), ensure_ascii=False, indent=2) + "\n")
    print(a)


def liefern(namen: list[str]) -> None:
    import insitu  # noqa: PLC0415
    a = auswahl()
    quellen = {}
    for name in namen:
        u = UMBAUTEN[name]
        stem = a[name]
        o = ORDNER / name
        # Werkzeuge-Regel 6: nur auf das Bild, auf dem der Auftrag gemalt wurde
        _, vinfo = vorlage(name)
        heute = blob_sha1(APP_BILDER / f"{u.schluessel}.webp")
        h = APP_BILDER / f"{u.schluessel}.herkunft.json"
        zuletzt = json.loads(h.read_text()).get("auftrag") if h.exists() else None
        if vinfo["blob"] != heute and zuletzt != name:   # ein anderer Seed desselben Auftrags darf nachgeliefert werden
            raise SystemExit(f"{name}: {u.schluessel} ist nicht mehr die Vorlage dieses Auftrags (geliefert hat seither ein "
                             f"anderer). Mit --neu-vorlage die Vorlage erneuern und neu erzeugen.")
        bild = Image.open(o / f"{stem}.png").convert("RGB")
        ziel = APP_BILDER / f"{u.schluessel}.webp"
        bild.save(ziel, quality=LIEFER_GUETE, method=6)
        meta = json.loads((o / f"{stem}.json").read_text())
        # nach dem Kodieren: Abweichung außerhalb des Fensters gegen die Vorlage (beide verlustbehaftet kodiert)
        basis, _ = vorlage(name)
        meta["messung"]["ausserhalb_fenster_geliefert"] = ausserhalb(u, basis, np.asarray(
            Image.open(ziel).convert("RGB"), np.float32))
        herkunft_schreiben(ziel, {"art": "umbau", **meta, "geliefert": time.strftime("%Y-%m-%d %H:%M"),
                                  "lieferung": {"guete": LIEFER_GUETE}})
        quellen[u.schluessel] = f"{WERKZEUG}: {name} {stem}"
        print(f"{u.schluessel}: {bild.size}, {ziel.stat().st_size // 1024} KB, außerhalb (geliefert) "
              f"{meta['messung']['ausserhalb_fenster_geliefert']}", flush=True)
    insitu._manifest_eintraege([UMBAUTEN[n].schluessel for n in namen], {}, quellen)


if __name__ == "__main__":
    befehl, *rest = [x for x in sys.argv[1:] if not x.startswith("--")]
    seeds_ = [int(s) for s in next((x.split("=", 1)[1] for x in sys.argv if x.startswith("--seeds=")),
                                   "3,4,5,6").split(",")]
    if befehl == "erzeugen":
        for n in rest:
            erzeugen(n, seeds_, "--neu" in sys.argv)
    elif befehl == "bogen":
        for n in rest:
            bogen(n)
    elif befehl == "waehlen":
        waehlen(rest)
    elif befehl == "liefern":
        liefern(rest)
    else:
        raise SystemExit(__doc__)
