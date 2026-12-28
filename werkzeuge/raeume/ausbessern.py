"""Ausbessern: einzelne Schadstellen gelieferter Raumbilder neu malen, alles andere bleibt Pixel für Pixel stehen.

Je Stelle (`STELLEN`) geht ein Ausschnitt der 2×-Fassung mit einem Auftrag an Qwen-Image (Turbo). Das Ergebnis wird auf
den Ausschnitt gerichtet (`richten.py`), im Ton an den unveränderten Rand gebunden und nur innerhalb von `umriss`
(weich auslaufend) eingesetzt. Die 1×-Fassung bekommt innen die verkleinerte 2×-Fassung.

Ausgang ist immer die Git-Revision `VORHER` (bzw. `NEU_GEMALT`); ein zweiter Lauf bessert deshalb nicht doppelt aus. Alle Stellen eines Bilds
werden zusammen geliefert, in der Reihenfolge der Tabelle. Stellen ohne `prompt` werden nur gerechnet (`vorarbeit` holt
unbeschädigte Stücke desselben Raums), `erzeugen` braucht dafür keinen Bildserver. Koordinaten: Pixel der 1×-Fassung (Bild-x, also mit
Seitenreserve).

    python3 -I werkzeuge/raeume/ausbessern.py erzeugen <stelle|muster> … [--seeds=1,2,3,4]
    python3 -I werkzeuge/raeume/ausbessern.py bogen <stelle|muster> …      # probebilder/ausbessern-<stelle>.jpg
    python3 -I werkzeuge/raeume/ausbessern.py liefern <schlüssel|muster> …  # nur Stellen mit gewähltem `seed`

Rohbilder: roh/papier/ausbessern/<stelle>/ (nicht versioniert).
"""

from __future__ import annotations

import fnmatch
import json
import subprocess
import sys
import time
from dataclasses import dataclass, replace
from io import BytesIO
from pathlib import Path
from typing import Callable, NamedTuple

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

HIER = Path(__file__).resolve().parent
sys.path.insert(0, str(HIER))
sys.path.insert(0, str(HIER.parent / "comfyui"))
from bausteine import PAPIER, PROBEBILDER, WURZEL, herkunft_schreiben  # noqa: E402
import richten  # noqa: E402

ORDNER = PAPIER / "ausbessern"
BILDER = Path("packages/app/src/raeume/bilder")
WERKZEUG = "werkzeuge/raeume/ausbessern.py"
VORHER = "23527f27"
#: Randstreifen (1×-Pixel), die beim Verbreitern oder Richten gespiegelt ergänzt wurden: Fugen, Leisten und Dielen knicken dort. Sie
#: fallen weg, das Bild daneben wird auf `DEHNBAND` Pixeln sanft bis an den Rand gedehnt (`rand_dehnen`).
RAENDER: dict[str, dict[str, int]] = {
    **{f"kontor/kontor-{j}": {"rechts": 9, "unten": 4} for j in (1, 2, 3)},
    "haendlerhof/haendlerhof": {"links": 8}, "stall/stall-3": {"unten": 7}, "box/box-wiese": {"unten": 9},
    **{f"stadt/stadt{j}": {"unten": 9} for j in ("", "-herbst", "-winter")},
}
DEHNBAND = 130
#: Zweiter Durchgang (alle Räume): geht vom Stand nach dem ersten aus, dessen Stellen dort `enthalten` sind
ZWEITER_DURCHGANG = {*RAENDER, *(f"hof/hof-{j}" for j in ("fruehling", "sommer", "herbst", "winter")),
                     *(f"trophaeenzimmer/{b}" for b in ("vitrine-1", "vitrine-3", "ehrenhalle-3")), "ausfluege/glocke-sichtung-ruhe", "ausfluege/glocke-mittag-ruhe",
                     "kontor/karte", "labor/labor-1"}
#: Seither neu gelieferte Bilder: Stand, von dem ihre Ausbesserung ausgeht. Das Labor kommt seit 2026-12-28 aus werkecke.py, das auf den hier
#: gedehnten Rändern aufsetzt.
NEU_GEMALT: dict[str, str] = {**dict.fromkeys(sorted(ZWEITER_DURCHGANG), "a2d246a2"),
                              # schon mit geschlossenen Nähten: nach naehte.py wieder liefern
                              **{f"trophaeenzimmer/{b}": "3d8b8e4e" for b in ("eingang-1", "eingang-2", "vitrine-2", "waechtertuer-1", "waechtertuer-2")},
                              "trophaeenzimmer/eingang-3": "d22344f7", "trophaeenzimmer/waechtertuer-3": "d46836b9",
                              "kontor/karte": "4ccf690a", "labor/labor-1": "6ded1d4c"}
GUETE = {1: 85, 2: 80}      # wie nachbessern.py

Punkt = tuple[float, float]
Kasten = tuple[int, int, int, int]


@dataclass(frozen=True)
class Stelle:
    schluessel: str
    ausschnitt: Kasten                  # 1×-Pixel, Seiten Vielfache von 8
    umriss: tuple[tuple[Punkt, ...], ...]   # Vielecke in 1×-Pixeln: nur hier wird eingesetzt
    prompt: str | None             # None: `vorarbeit` ist schon das Ergebnis, kein Modell
    seed: int | None = None             # gewählter Lauf; ohne ihn wird nicht geliefert
    weich: float = 6                    # Auslauf des Rands in 1×-Pixeln
    # grobe Vorarbeit am 2×-Ausschnitt, bevor ihn das Modell bekommt (zeigt ihm, was gemeint ist)
    vorarbeit: Callable[[Image.Image], Image.Image] | None = None
    mal: int = 1                        # das Modell malt um diesen Faktor größer (kleine Ausschnitte)
    aussparung: tuple[tuple[Punkt, ...], ...] = ()   # Vielecke, in denen trotz `umriss` alles stehen bleibt

    ton_ohne: tuple[Kasten, ...] = ()   # 1×-Pixel: zählt nicht beim Tonausgleich (rote Scheunenwand färbte den Schnee daneben rosa)
    enthalten: bool = False             # steckt schon in der Vorlage aus `NEU_GEMALT`: nicht noch einmal einsetzen
    je_groesse: bool = False            # gerechnet: 1× aus dem 1×-Bild selbst, wo es in Lage und Ton von 2× abweicht
    nach: tuple[str, ...] = ()          # Stellen, deren Ergebnis das Modell schon sehen soll (stehen in der Tabelle davor)


STIL = "Same hand as the rest of the picture: warm brown ink linework, fine hatching, transparent watercolour on cream paper."


# Trophäenzimmer: Um die Wächtertür (Bild-x 250–750) lag statt der Wandvorlage eine verschmierte Täfelung, und die Leuchter
# waren je Abschnitt verschieden. Vorarbeit an der Tür: echte Wandvorlage, darauf Tür und der Leuchter der Erinnerungswand;
# das Modell zieht nur Übergänge und Feinheiten in 2× nach. Am Eingang genügt die Wand der Nachbarabschnitte, ohne Modell.

#: Umriss der Tür je Stufe in 2×-Pixeln des Abschnitts (Säulen, Kämpfer, Bogen, Zier)
def _bogen(mx: float, rx: float, fuss: float, ry: float, von: float, bis: float) -> list[Punkt]:
    return [(mx - rx * float(np.cos(t)), fuss - ry * float(np.sin(t))) for t in np.radians(np.linspace(von, bis, 40))]


TUER: dict[int, list[Punkt]] = {
    1: [(583, 1602), (583, 1506), (598, 1484), (598, 922), (581, 898), (581, 891), (604, 891), *_bogen(1026, 424, 893, 398, 2, 79),
        (942, 488), (1020, 482), (1104, 488), *_bogen(1026, 424, 893, 398, 101, 178), (1450, 891), (1472, 891), (1472, 898),
        (1452, 922), (1452, 1484), (1468, 1506), (1468, 1602)],
    2: [(630, 1590), (630, 1500), (642, 1484), (642, 824), (622, 806), (622, 799), *_bogen(1009, 386, 799, 308, 2, 67),
        (864, 490), (920, 490), (966, 496), (974, 462), (1006, 444), (1040, 460), (1052, 496), (1100, 490), (1154, 487),
        *_bogen(1009, 386, 799, 308, 113, 178), (1394, 799), (1394, 806), (1372, 824), (1372, 1484), (1382, 1500), (1382, 1590)],
    3: [(554, 1612), (554, 1534), (571, 1522), (571, 976), (540, 938), (540, 922), *_bogen(1014, 466, 922, 388, 2, 80),
        (952, 520), (980, 522), (1004, 506), (1030, 520), (1074, 520), (1078, 537),
        *_bogen(1014, 466, 922, 388, 100, 178), (1490, 922), (1490, 938), (1458, 976), (1458, 1522), (1474, 1534), (1474, 1612)],
}
LEUCHTER_ROH = ORDNER / "leuchter"
LEUCHTER_KASTEN: Kasten = (1244, 0, 1924, 660)      # Leuchter der Erinnerungswand (Bild 2×), Mitte bei x 340 des Kastens
LEUCHTER_SEED = {1: 2, 2: 2, 3: 1}
LEUCHTER_PROMPT = (
    "Replace the whole background of this picture - ceiling, cornice, gold mouldings, wallpaper and wall - by one completely "
    "flat, uniform pure green (#00FF00), also in every small gap between the arms, candles, chains and pendants. Keep only the "
    "hanging chandelier with its chain, exactly unchanged: same position, size, shape, lines, colours, candles and light. No "
    "shadow, no glow on the green, no gradient, nothing else.")


def leuchter(stufe: int) -> Image.Image:
    """Der Leuchter der Erinnerungswand, vor Grün gemalt und freigestellt (2×, RGBA)."""
    ref, key = LEUCHTER_ROH / f"{stufe}-ref.png", LEUCHTER_ROH / f"{stufe}-s{LEUCHTER_SEED[stufe]}.png"
    if not key.exists():
        import qwen  # noqa: PLC0415
        LEUCHTER_ROH.mkdir(parents=True, exist_ok=True)
        vorlage(f"trophaeenzimmer/erinnerungen-{stufe}", 2).crop(LEUCHTER_KASTEN).save(ref)
        qwen.erzeugen(LEUCHTER_PROMPT, key, breite=1360, hoehe=1328, seed=LEUCHTER_SEED[stufe], referenzen=[ref])
    k = np.asarray(Image.open(key).convert("RGB"), np.float32)
    r, g, b = k[..., 0], k[..., 1], k[..., 2]
    gruen = g - np.maximum(r, b)
    a = 1 - np.clip((gruen - 12) / 110, 0, 1)
    g = np.minimum(g, (r + b) / 2 + np.clip((r - b) * 0.32, 0, 60))      # grüner Schein weg, Messing bleibt gelb
    rgba = np.dstack([r, g, b, a * 255]).clip(0, 255).astype(np.uint8)
    return Image.fromarray(rgba).resize((LEUCHTER_KASTEN[2] - LEUCHTER_KASTEN[0], LEUCHTER_KASTEN[3]), Image.LANCZOS)


def _tuerwand(stufe: int, ausschnitt: Kasten, mitte: int | None, hoch: int) -> Callable[[Image.Image], Image.Image]:
    """Vorarbeit für die Wächtertür: Wandvorlage, Tür, Leuchter bei Bild-x `mitte` (um `hoch` 1×-Pixel höher gehängt)."""
    def tu(ref: Image.Image) -> Image.Image:
        import abschnitte  # noqa: PLC0415
        x0, breite = abschnitte.RAEUME["trophaeenzimmer"].lage["waechtertuer"]
        wand = Image.fromarray(abschnitte.wand_an(abschnitte.wand_kachel("trophaeenzimmer", stufe), x0, breite).clip(0, 255)
                               .astype(np.uint8)).resize((2 * breite, 1800), Image.LANCZOS)
        alt = vorlage(f"trophaeenzimmer/waechtertuer-{stufe}", 2)
        # Die ganze Wand aus der Vorlage (auch wo nichts eingesetzt wird): sonst stößt für das Modell scharf an weich
        bleibt = Image.new("L", wand.size, 0)
        ImageDraw.Draw(bleibt).polygon(TUER[stufe], fill=255)
        wand.paste(alt, (0, 0), bleibt.filter(ImageFilter.GaussianBlur(1)))
        if mitte is not None:
            l = leuchter(stufe)
            l = l.crop((0, 2 * hoch, *l.size))
            wand.paste(l, (2 * mitte - 340, 0), l)
        return wand.crop(_mal(ausschnitt, 2))
    return tu


#: Möbel, die im Ausschnitt eines neuen Leuchters stehen (2×-Pixel des Abschnitts)
MOEBEL: dict[str, tuple[tuple[Punkt, ...], ...]] = {
    "eingang-1": (((76, 1000), (76, 428), (66, 416), (66, 400), (130, 398), (262, 352), (304, 340), (346, 354), (474, 398),
                   (536, 398), (536, 416), (524, 428), (524, 1000)),
                  ((768, 596), (1200, 596), (1200, 1000), (794, 1000), (794, 680), (782, 640), (768, 612))),
    "eingang-2": (((76, 1000), (76, 480), (64, 432), (64, 420), (276, 354), (284, 332), (300, 326), (318, 334), (324, 352),
                   (540, 424), (540, 440), (528, 480), (528, 1000)),
                  ((788, 338), (1200, 338), (1200, 1000), (808, 1000), (808, 420), (800, 390), (788, 352))),
}

_TUER_PROMPT = (
    "Upscale and refine this hand-coloured pen drawing of the wall of a festive trophy hall to crisp high resolution. Keep every "
    "object, line, moulding, panel, wallpaper leaf, wood grain, proportion, colour and tone 100% identical in the exact same "
    "position. Only sharpen the warm brown ink lines and the fine hatching. The big door frame stands cleanly in front of the wall: a "
    "crisp ink outline all around it, with the straight wall panelling, gold rail and skirting board running right up to the frame and "
    "disappearing behind it. Mouldings, "
    "wainscoting panels, the skirting board and the floorboards run perfectly straight and level. Add nothing "
    "new, no text, no letters.")


#: Dieselbe Wandstelle, unverdeckt in den Nachbarabschnitten (Periode 1600): ab 2×-x des Eingangs, Abschnitt, Versatz dorthin
_NACHBARN = ((0, "erinnerungen", 800), (616, "ehrenhalle", 1200))


def _nachbarwand(s: Stelle, stufe: int, mitte: int) -> Callable[[Image.Image], Image.Image]:
    """Der alte Leuchter des Eingangs verschwindet hinter der echten Wand der Nachbarabschnitte, davor hängt der neue."""
    def tu(ref: Image.Image) -> Image.Image:
        wand = vorlage(f"trophaeenzimmer/eingang-{stufe}", 2)
        for ab, abschnitt, versatz in _NACHBARN:
            vor = 12 if ab + versatz >= 12 and ab else 0      # Überblendung, wo der Nachbar noch Wand davor hat
            stueck = vorlage(f"trophaeenzimmer/{abschnitt}-{stufe}", 2).crop((ab - vor + versatz, 0, 1000 + versatz, 660))
            rampe = np.clip(np.arange(stueck.width) / (2 * vor), 0, 1) if vor else np.ones(stueck.width)
            wand.paste(stueck, (ab - vor, 0), Image.fromarray(np.tile(rampe * 255, (stueck.height, 1)).astype(np.uint8)))
        alt, neu = (np.asarray(x, np.float32) for x in (ref, wand.crop(_mal(s.ausschnitt, 2))))
        # Gemessen wird nur an der Wand, nicht an den Möbeln (die Nachbarn haben dort keine) und nicht am alten Leuchter
        aussen = (maske(replace(s, aussparung=())) == 0).astype(np.float32) * (maske(replace(s, umriss=s.aussparung, aussparung=(), weich=0.5)) == 0)
        aussen[656:] = 0
        aussen[:, 800:] = 0       # hier endet die Ehrenhalle
        neu = feinrichten(alt, neu, aussen)
        ergebnis = Image.fromarray((neu + tonfeld(alt - neu, aussen)).clip(0, 255).astype(np.uint8))
        l = leuchter(stufe)
        ergebnis.paste(l, (2 * (mitte - s.ausschnitt[0]) - 340, 0), l)
        return ergebnis
    return tu


def _eingang(stufe: int) -> Stelle:
    s = Stelle(f"trophaeenzimmer/eingang-{stufe}", (0, 0, 640, 480), (((214, 0), (400, 0), (400, 236), (214, 236)),), None, seed=0,
               weich=5, aussparung=tuple(tuple((x / 2, y / 2) for x, y in v) for v in MOEBEL[f"eingang-{stufe}"]))
    return replace(s, vorarbeit=_nachbarwand(s, stufe, 314))


def _tuer(stufe: int, mitte: int | None, seed: int, hoch: int = 0) -> Stelle:
    kasten = (200, 0 if mitte else 216, 800, 856)
    innen = np.array(TUER[stufe]) / 2
    m = innen.mean(0)
    # innerer Teil der Tür bleibt, wie er ist: Umriss um 14 px geschrumpft (unten offen bis zum Boden)
    schwund = [(x + 14 * float(np.sign(m[0] - x)), y + (14 if y < 700 else 0 if y < 790 else 0)) for x, y in innen]
    return Stelle(f"trophaeenzimmer/waechtertuer-{stufe}", kasten, (((240, kasten[1]), (760, kasten[1]), (760, 812), (240, 812)),),
                  _TUER_PROMPT, vorarbeit=_tuerwand(stufe, kasten, mitte, hoch),
                  aussparung=(tuple(schwund),), weich=8, seed=seed)


_BODEN_KASTEN: Kasten = (1496, 580, 2224, 900)
_BODEN_UMRISS = ((1586, 900), (1586, 739), (1894, 739), (1894, 685), (1963, 685), (1963, 745), (2060, 746), (2060, 900))
#: Fugen links und rechts der Naht (2×-Bild-y); links und rechts liegen sie bis zu 14 px auseinander
_FUGEN: dict[int, tuple[tuple[int, int], ...]] = {
    1: ((1505, 1495), (1571, 1561), (1645, 1631), (1718, 1708)),
    2: ((1495, 1495), (1562, 1562), (1632, 1632), (1710, 1710)),
    3: ((1505, 1494), (1572, 1561), (1645, 1631), (1719, 1708)),
}


def _boden(stufe: int) -> Callable[[Image.Image], Image.Image]:
    """Der Kontorboden, gerechnet: Die linken Dielen neigen sich sacht, bis ihre Fugen die rechten treffen; die verwischte Naht
    bekommt die sauberen Dielen von weiter rechts, und der Tonunterschied läuft über die linke Hälfte aus."""
    def tu(ref: Image.Image) -> Image.Image:
        a = np.asarray(ref, np.float32)
        x0, y0 = 2 * _BODEN_KASTEN[0], 2 * _BODEN_KASTEN[1]
        links, naht, rechts, blende = 3180 - x0, 3850 - x0, 4056 - x0, 140
        ys, xs = np.mgrid[0:a.shape[0], 0:a.shape[1]].astype(np.float32)
        t = np.clip((xs - links) / (naht - blende - links), 0, 1)
        stuetz = [0, 1478 - y0, *(r - y0 for _, r in _FUGEN[stufe]), a.shape[0]]
        weg = [0, 0, *(l - r for l, r in _FUGEN[stufe]), _FUGEN[stufe][-1][0] - _FUGEN[stufe][-1][1]]
        versatz = np.interp(ys, stuetz, weg) * t
        b = np.stack([ndimage.map_coordinates(a[..., k], (ys + versatz, xs), order=3, mode="mirror") for k in range(3)], -1)
        # Von rechts nur unterhalb des Tischschattens; darüber gilt hinter der Naht das Bild selbst
        unten = np.clip((ys - (1502 - y0)) / 10, 0, 1)[..., None]
        von_rechts = np.roll(a, naht - blende - rechts, axis=1) * unten + a * (1 - unten)
        ein = np.clip((xs - (naht - blende)) / blende, 0, 1)
        ein = np.where(unten[..., 0] > 0, ein, np.clip((xs - naht + 24) / 24, 0, 1))
        # Ton je Zeilenhöhe an der Naht gemessen
        ton = von_rechts[:, naht - blende:naht + 60].mean(1) - b[:, naht - 2 * blende:naht - 70].mean(1)
        ton = ndimage.gaussian_filter1d(ton[1512 - y0:], 30, axis=0, mode="nearest")
        ton = np.concatenate([np.repeat(ton[:1], 1512 - y0, 0), ton])[:, None] * np.clip((ys - (1440 - y0)) / 70, 0, 1)[..., None]
        b = b + ton * (t ** 1.5)[..., None]
        b = b * (1 - ein[..., None]) + von_rechts * ein[..., None]
        # auch am Ende der übernommenen Dielen darf der Ton nicht springen
        ende = a[1512 - y0:, rechts:rechts + 40].mean((0, 1)) - b[1512 - y0:, rechts:rechts + 40].mean((0, 1))
        b = b + ende * np.clip((xs - naht) / (rechts - naht), 0, 1)[..., None] * unten
        zurueck = np.clip((xs - rechts) / 40, 0, 1)[..., None]
        return Image.fromarray((b * (1 - zurueck) + a * zurueck).clip(0, 255).astype(np.uint8))
    return tu


_SCHRANK = (
    "In this hand-coloured pen drawing of a study, the filing cabinet in the middle still looks like a flat, smooth digital mock-up. "
    "Redraw the filing cabinet as a real old oak cabinet, made by the same carpenter and drawn by the same hand as the oak desk "
    "at the left: lively warm brown ink outlines of varying strength, strong visible oak grain with long dark pen strokes and a few "
    "knots on every drawer front and on the side posts, dense parallel hatching in the shadow under the top board, below every "
    "drawer edge, inside the drawer gaps and along the right side, transparent watercolour washes that vary between honey and "
    "chestnut brown. Every drawer front has a narrow bevelled frame line running around it like the drawers of the desk. The cabinet "
    "keeps exactly its position, size, outline and construction: top board, four drawers of the same height, two short feet, and on "
    "each drawer the same brass label holder with a pull in exactly the same place; the label holders stay empty. Keep the desk, the "
    "wall, the floor and everything else exactly unchanged. No text, no letters.")


_LABOR_KASTEN: Kasten = (208, 0, 608, 640)


def _labor(ref: Image.Image) -> Image.Image:
    """Gerechnet: Pfosten entlang seiner Kanten geradegezogen, die Wand rechts daneben nachgezogen, das Bild entzerrt aufgehängt."""
    a = np.asarray(ref, np.float32)
    v = 440 - 2 * _LABOR_KASTEN[0]                  # gemessen in einem Ausschnitt ab Bild-x 440 (2×)
    ys, xs = np.mgrid[0:a.shape[0], 0:a.shape[1]].astype(np.float32)
    xs -= v
    oben, unten = 126, 1214                         # Halsband und Fuß des Pfostens
    links = np.interp(ys, (oben, 900, unten), (328, 386, 409))
    rechts = np.interp(ys, (oben, 370, 640, 940, unten), (465, 480, 497, 519, 538))
    l0, r0 = 328.0, 465.0
    grenze = np.interp(ys, (0, 400, 560, 650, 800, a.shape[0]), (500, 500, 526, 526, 700, 700))      # so weit reicht freie Wand rechts
    quelle = xs.copy()
    im = (xs >= l0) & (xs <= r0)
    quelle = np.where(im, links + (xs - l0) / (r0 - l0) * (rechts - links), quelle)
    r = (xs > r0) & (xs < grenze)
    quelle = np.where(r, rechts + (xs - r0) / (grenze - r0) * (grenze - rechts), quelle)
    l = (xs > 200) & (xs < l0)
    # links verschiebt sich die Wand am Pfosten mit, zum Bild hin läuft das aus; neben dem Glas nur der schmale Streifen
    glas = np.clip((ys - 740) / 80, 0, 1)
    quelle = np.where(l, xs + (links - l0) * (np.clip((xs - 200) / 90, 0, 1) * (1 - glas) + np.clip((xs - 312) / 8, 0, 1) * glas), quelle)
    quelle = np.where((ys < oben) | (ys > unten), xs, quelle)
    b = np.stack([ndimage.map_coordinates(a[..., k], (ys, quelle + v), order=3, mode="nearest") for k in range(3)], -1)
    # Dicht über dem Tisch griffe die Verzerrung in die Platte: dort gelten Pfosten und Wand von 130 px weiter oben
    t = np.clip((np.arange(870, 1020) - 870) / 16, 0, 1)[:, None, None]
    b[870:1020, 322 + v:640] = b[870:1020, 322 + v:640] * (1 - t) + b[740:890, 322 + v:640].copy() * t
    # Wand hinter dem alten Bild: dieselbe Wand 316 px höher (dort schon mit gerader Pfostenkante)
    y0, y1, x0, x1 = 438, 752, 70 + v, 327 + v
    stueck = b[y0 - 316:y1 - 316, x0:x1].copy()
    h, w = stueck.shape[:2]
    weich = np.minimum.reduce([np.clip(np.arange(h) / 14, 0, 1)[:, None] * np.ones(w), np.clip(np.arange(h)[::-1] / 14, 0, 1)[:, None] * np.ones(w),
                               np.clip(np.arange(w) / 14, 0, 1)[None] * np.ones((h, 1))])[..., None]
    b[y0:y1, x0:x1] = b[y0:y1, x0:x1] * (1 - weich) + stueck * weich
    bild = Image.fromarray(b.clip(0, 255).astype(np.uint8))
    vorne = Image.new("L", bild.size, 0)            # Schrank, Glas und Tisch stehen davor und bleiben, wie sie sind
    for vieleck in (((0, 911), (436, 911), (436, 950), (426, 1000), (426, 1280), (0, 1280)), ((424, 1013), (636, 881), (800, 881), (800, 1280), (424, 1280)),
                    ((250, 822), (312, 822), (312, 845), (345, 868), (345, 925), (330, 948), (235, 948), (225, 905), (228, 865), (250, 848))):
        ImageDraw.Draw(vorne).polygon(vieleck, fill=255)
    bild.paste(ref, (0, 0), vorne)
    # Das gerahmte Bild: Viereck → Rechteck
    ecken = [(102 + v, 444), (324 + v, 442), (348 + v, 735), (128 + v, 738)]
    zb, zh = 222, 292
    A, B = [], []
    for (x, y), (u, w_) in zip([(0, 0), (zb, 0), (zb, zh), (0, zh)], ecken):
        A += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -w_ * x, -w_ * y]]
        B += [u, w_]
    gerade = ref.transform((zb, zh), Image.PERSPECTIVE, np.linalg.solve(np.array(A, float), np.array(B, float)), Image.BICUBIC)
    zx, zy = 84 + v, 444
    schatten = Image.new("L", bild.size, 0)
    ImageDraw.Draw(schatten).rectangle((zx + 4, zy + 6, zx + zb + 5, zy + zh + 6), fill=90)
    bild.paste((120, 95, 65), (0, 0), schatten.filter(ImageFilter.GaussianBlur(4)))
    bild.paste(gerade, (zx, zy))
    return bild


_KARTE = (
    "Repair one part of this old hand-drawn parchment map: the green mountain valley around the lake. On its far left side and on its "
    "far right side the watercolour of the hills stops abruptly in a straight vertical edge, as if it had been cut out and glued on. "
    "Let the hills run out naturally into the bare parchment on both sides instead: the washes dissolve in soft, uneven, irregular "
    "brush edges that end at clearly different distances, some tongues of pale green and ochre reaching further out, others stopping "
    "earlier, fading lighter towards the outside; the ink contour lines of the slopes continue a little way beyond the colour, get "
    "thinner and end in a few short loose hatching strokes; one or two tiny fir trees and grass tufts stand loosely at the "
    "outermost slopes. No straight edge, no vertical edge, no frame. Keep everything else exactly unchanged: the lake, the mountains, "
    "the existing fir trees, the parchment with its stains and folds, the dotted path, the forest, the clouds, the tower. "
    "No text, no letters.")


def _wandkarte(stufe: int, x0: int, links: int, rechts: int, seed: int) -> Stelle:
    """Dieselben Talränder auf der Wandkarte im Kontor (`wandkarte_kontor.py`); links/rechts: Bild-x der alten Kanten."""
    return Stelle(f"kontor/kontor-{stufe}", (x0, 104, x0 + 264, 272), (
        ((links - 15, 115), (links + 22, 115), (links + 16, 135), (links + 8, 150), (links + 8, 176), (links - 6, 168), (links - 15, 150)),
        ((rechts - 22, 115), (rechts + 17, 115), (rechts + 17, 176), (rechts - 3, 176), (rechts - 6, 150), (rechts - 16, 135))),
        _KARTE, weich=3, mal=2, seed=seed)


def _dunkler(ref: Image.Image) -> Image.Image:
    """Der flache Schrank war heller als der Schreibtisch: vorab auf dessen Holzton abgedunkelt."""
    a = np.asarray(ref, np.float32)
    feld = Image.new("L", ref.size, 0)
    zeichnung = ImageDraw.Draw(feld)
    zeichnung.polygon(((568, 66), (956, 66), (984, 92), (984, 111), (540, 111), (540, 92)), fill=255)   # Deckplatte
    zeichnung.rectangle((552, 111, 971, 634), fill=255)
    w = np.asarray(feld, np.float32)[..., None] / 255
    return Image.fromarray((a * (1 - w * (0.1, 0.14, 0.18))).clip(0, 255).astype(np.uint8))


# Winterbilder, in denen Laubbäume noch volle, nur weiß gefärbte Kronen trugen (Auftraggeber 2026-12-27: kahl).
_KAHL = (
    "Repaint the trees and bushes of this winter picture so that they are completely bare. {was} "
    "Remove every leaf, every leaf outline and every cloud-like or scalloped crown contour. In their place each trunk divides into a "
    "natural open crown of bare branches that fork again and again into many fine thin twigs, with the pale sky and the snowy hills clearly "
    "visible between the twigs; only thin lines of snow lie on the upper side of the thicker branches. The trees keep their position, "
    "height, width and their trunks. {rest} No leaves, no foliage, no round white crowns, no evergreen trees, no new objects, no text. ")
_KAHL_HOF = _KAHL.format(
    was="The large old trees and the small trees and hedges in the distance are still drawn with full white leafy crowns: that is wrong, it is deep winter.",
    rest="Distant trees and hedges are bare too, drawn paler and finer in soft blue-grey. Keep everything else exactly unchanged: the barn, "
         "the houses, the fence and its posts, the snow, the hills, the pale cream sky.") + (
    "Same hand as the rest of the picture: delicate brown-grey pen and pencil linework, light blue-grey hatching, transparent watercolour on cream paper.")
_BUESCHE = (
    "Deep winter: the low bushes beside and in front of the two small houses still carry dense leaves. Repaint only these bushes as completely "
    "bare shrubs: loose open tangles of thin brown-grey twigs rising from the snow, a little snow between them, house walls and snow visible "
    "through the twigs. No leaves, no dense dark foliage, no round leafy shapes. Keep the houses with every window, door, beam and roof, the bare "
    "trees, the hills, the snow and the fence posts exactly unchanged. No new objects, no text. "
    "Same hand as the rest of the picture: delicate brown-grey pen and pencil linework, light blue-grey hatching, transparent watercolour on cream paper.")
_TUSCHE = "Same hand as the rest of the picture: confident dark brown ink outlines of varying width, sparse hatching, transparent blue-grey watercolour on cream paper."
_KAHL_KRUEGE = _KAHL.format(
    was="The trees in the field, the hedges and the bushes behind the dry-stone walls are still drawn with leaves and leafy outlines: that is wrong, it is deep winter.",
    rest="The bushes behind the walls become open tangles of bare upright and arching twigs with a little snow; distant hedges become low rows of "
         "fine bare twigs. Keep everything else exactly unchanged: the dry-stone walls, every wooden post and beam, the snowy field, the grass, "
         "the hills, the clouds.") + (
    _TUSCHE)
_BUESCHEL = ("In the middle of this winter picture, on the snow between the two wooden posts, stands a low leafy plant drawn with rounded leaf outlines. "
             "Remove this plant completely with all its leaves and replace it with smooth snow and three or four thin dry blades of grass. "
             "Keep the posts, the stones of the wall and the other grass exactly unchanged. No leaves, no new objects, no text. ") + _TUSCHE


#: Linker Wegrand (2×-Bildpunkte, wo Sand die Hälfte erreicht), in allen drei Jahreszeiten gleich: Zeile unten → Rand oben, Rand unten.
#: Die Ausbuchtung 430 px weiter oben hat dieselbe Form wie die verwischte Stelle.
_WEG_KASTEN: Kasten = (860, 500, 1420, 900)
_WEG_HUB = 430
_WEG_RAND = ((1520, 2232, 2186), (1540, 2218, 2167), (1560, 2208, 2146), (1590, 2190, 2125), (1620, 2176, 2112), (1650, 2169, 2107),
             (1680, 2178, 2111), (1710, 2190, 2119), (1740, 2210, 2129), (1760, 2224, 2140))


def _stufe(x: np.ndarray, von: float, bis: float) -> np.ndarray:
    t = np.clip((x - von) / (bis - von), 0, 1)
    return t * t * (3 - 2 * t)


def _wegrand(ref: Image.Image) -> Image.Image:
    """Verwischte Stelle am Wegrand: erst Sand von weiter unten darüber, dann den echten Rand von weiter oben, Zeile für Zeile auf den Verlauf geschoben."""
    a = np.asarray(ref.convert("RGB"), np.float32)
    x0, y0 = 2 * _WEG_KASTEN[0], 2 * _WEG_KASTEN[1]
    y, x = np.mgrid[y0:y0 + a.shape[0], x0:x0 + a.shape[1]].astype(np.float32)
    zeilen, oben, unten = (np.array(s, np.float32) for s in zip(*_WEG_RAND))
    rand_oben, rand = (ndimage.gaussian_filter1d(np.interp(y[:, 0], zeilen, r), 8)[:, None] for r in (oben, unten))

    def holen(qy: np.ndarray, qx: np.ndarray) -> np.ndarray:
        return np.stack([ndimage.map_coordinates(a[..., k], [qy - y0, qx - x0], order=3, mode="nearest") for k in range(3)], -1)

    def ton(bild: np.ndarray, feld: np.ndarray) -> np.ndarray:
        return np.median(bild[feld], 0)

    sand = holen(y + 68, x + 4)
    w = _stufe(y, 1546, 1560) * (1 - _stufe(y, 1622, 1640)) * _stufe(x, 2085, 2100) * (1 - _stufe(x, 2186, 2206))
    frei = (np.abs(y - 1665) < 25) & (x > 2125) & (x < 2180)
    sand += ton(a, frei) - ton(sand, (np.abs(y - 1597) < 25) & (x > 2125) & (x < 2180))
    b = a * (1 - w[..., None]) + sand * w[..., None]

    d = x - rand
    stueck = holen(y - _WEG_HUB, x - rand + rand_oben)
    mitte = (y > 1560) & (y < 1710)
    wiese, weg = mitte & (d > -90) & (d < -50), mitte & (d > 25) & (d < 45)
    anteil = _stufe(d, -25, 5)[..., None]
    stueck += (1 - anteil) * (ton(b, wiese) - ton(stueck, wiese)) + anteil * (ton(b, weg) - ton(stueck, weg))
    w = _stufe(y, 1532, 1556) * (1 - _stufe(y, 1706, 1734)) * _stufe(d, -62, -38) * (1 - _stufe(d, 24, 44))
    return Image.fromarray((b * (1 - w[..., None]) + stueck * w[..., None]).round().clip(0, 255).astype(np.uint8))


# Vitrine Stufe 2: Beim Zusammensetzen mit der Wandvorlage wurden Beine und Tischkante beschnitten. Das Rohbild hat sie ganz,
# aber nur in 1×; das Modell zieht sie in 2× nach.
_VITRINE_KASTEN: Kasten = (96, 656, 704, 864)
_VITRINE_ROH = PAPIER / "abschnitte/trophaeenzimmer-2/vitrine/s21-roh.png"
_VITRINE_PROMPT = (
    "Upscale and refine this hand-coloured pen drawing of the lower part of a glass display case on a low wooden table in front of a "
    "panelled wall to crisp high resolution. Keep every object, line, moulding, wood grain, proportion, colour and tone 100% identical "
    "in the exact same position. The dark wooden table has one straight board and four complete, straight, solid wooden legs with "
    "clean ink outlines: two in front, two behind, all standing firmly on the floorboards. Behind and below the table the wall panelling, "
    "the skirting board and the floorboards run straight and level, in soft shadow. Add nothing new, no text. ") + STIL


def _vitrine_fuesse(ref: Image.Image) -> Image.Image:
    roh = Image.open(_VITRINE_ROH).convert("RGB").resize((1600, 1800), Image.LANCZOS).crop(_mal(_VITRINE_KASTEN, 2))
    m = Image.new("L", ref.size, 0)
    ImageDraw.Draw(m).rectangle((92, 1464 - 1312, 1164, 1692 - 1312), fill=255)
    aus = ref.copy()
    aus.paste(roh, (0, 0), m.filter(ImageFilter.GaussianBlur(2)))
    return aus


# Ehrenhalle Stufe 2, unter beiden Leuchtern: Das mit dem Leuchter eingesetzte Tapetenstück (nachbessern.py) schließt nicht an die Wand
# darunter und daneben an; Blätter standen doppelt oder verwischt da. Dasselbe Motiv zwischen den Leuchtern ist sauber; es wird
# herübergeholt und, wo die Spalten ungleich breit sind, so weit gedehnt, dass es an beide Seiten anschließt. Ohne Modell.
@dataclass(frozen=True)
class Motiv:
    """Woher das Muster kommt, alles in 2×-Pixeln."""
    abstand: tuple[int, int]            # Abstand zum Vorbild (positiv: es liegt links) an der linken und der rechten Seite
    uebergang: tuple[tuple[int, int, int], ...]   # je Zeile y: von x bis x geht der Abstand von links auf rechts über
    leuchter: Kasten | None = None      # zählt weder beim Richten noch beim Ton


def _tapete(name: str, m: Motiv) -> Callable[[Image.Image], Image.Image]:
    def tu(ref: Image.Image) -> Image.Image:
        s = STELLEN[name]
        x0, y0, x1, y1 = _mal(s.ausschnitt, 2)
        bild = np.asarray(vorlage(s.schluessel, 2), np.float32)
        ys, xs = np.mgrid[y0:y1, x0:x1].astype(np.float32)
        zeilen, von, bis = zip(*m.uebergang)
        a, b = (np.interp(ys[:, 0], zeilen, w)[:, None] for w in (von, bis))
        links, rechts = m.abstand
        qx = xs - links - (rechts - links) * _stufe(xs, a, b)
        neu = np.stack([ndimage.map_coordinates(bild[..., k], (ys, qx), order=3, mode="nearest") for k in range(3)], -1).astype(np.float32)
        alt, aussen = np.asarray(ref, np.float32), (maske(s) == 0).astype(np.float32)
        if m.leuchter:
            lx0, ly0, lx1, ly1 = m.leuchter
            aussen[max(0, ly0 - y0):max(0, ly1 - y0), max(0, lx0 - x0):max(0, lx1 - x0)] = 0
        neu = feinrichten(alt, neu, aussen)
        return Image.fromarray((neu + tonfeld(alt - neu, aussen)).clip(0, 255).round().astype(np.uint8))
    return tu


#: Bilder, deren 1×-Fassung ganz aus der ausgebesserten 2×-Fassung entsteht (im Ton der alten 1×-Fassung): In der Ehrenhalle hängt der
#: rechte Leuchter in 1× 24 px weiter links als in 2×, eine in 2× passende Stelle schnitt dort eine Kerze an
EINFACH_AUS_DOPPELT = {"trophaeenzimmer/ehrenhalle-2"}


def einfach_aus_doppelt(vor1: Image.Image, vor2: Image.Image, bild2: Image.Image) -> Image.Image:
    alt, war, neu = (np.asarray(b.resize(vor1.size, Image.LANCZOS), np.float32) for b in (vor1, vor2, bild2))
    ton = ndimage.gaussian_filter(alt - war, (60, 60, 0))
    return Image.fromarray((neu + ton).clip(0, 255).round().astype(np.uint8))


_REGAL_KASTEN: Kasten = (320, 496, 920, 816)


def _leisten(kasten: Kasten, links: int, rechts: int, schatten: float = 0) -> Callable[[Image.Image], Image.Image]:
    """Gerechnet: Waagerechte Leisten laufen aus der heilen Täfelung (gespiegelt) bis an die Möbelkante. `links` und `rechts` sind die
    Spiegelachsen in 2×-Bild-x; sie liegen ein Stück vor der Schadstelle, sonst spiegelt sich ihr Kantensaum mit. `schatten` dunkelt
    rechts zum Möbel hin ab."""
    def leisten(ref: Image.Image) -> Image.Image:
        a = np.asarray(ref, np.float32)
        xs = np.arange(a.shape[1])
        l, r, mitte = links - 2 * kasten[0], rechts - 2 * kasten[0], a.shape[1] // 2
        quelle = np.where((xs > l) & (xs < mitte), 2 * l - xs, np.where((xs < r) & (xs >= mitte), 2 * r - xs, xs))
        b = a[:, quelle.clip(0, a.shape[1] - 1)]
        dunkler = np.where(xs >= mitte, 1 - schatten * np.clip((r - 10 - xs) / 27, 0, 1), 1)
        return Image.fromarray((b * dunkler[None, :, None]).clip(0, 255).astype(np.uint8))
    return leisten


class Stueck(NamedTuple):
    """Rechteck in 2×-Bild-Pixeln, dessen Spalten von der anderen Seite der Achse kommen. `auslauf`: so viele Pixel von der Achse
    entfernt steht wieder ganz das alte Bild (0 = das ganze Stück ist neu)."""
    x0: int
    y0: int
    x1: int
    y1: int
    achse: int
    auslauf: int = 0


class Schatten(NamedTuple):
    """Weicher Schatten auf dem Boden neben einer senkrechten Kante; `weite` mit Vorzeichen gibt die Seite an."""
    kante: int
    weite: int
    y0: int
    y1: int
    staerke: float = 0.35


def _spiegeln(kasten: Kasten, stuecke: tuple[Stueck, ...], schatten: tuple[Schatten, ...] = ()) -> Callable[[Image.Image], Image.Image]:
    """Gerechnet wie `_leisten`, aber für mehrere Lücken und Höhen; danach kommen die Schatten darauf."""
    def spiegeln(ref: Image.Image) -> Image.Image:
        a = np.asarray(ref, np.float32)
        aus, kx, ky = a.copy(), 2 * kasten[0], 2 * kasten[1]
        for s in stuecke:
            xs = np.arange(s.x0, s.x1)
            anteil = np.clip(1 - np.abs(xs - s.achse) / s.auslauf, 0, 1)[None, :, None] if s.auslauf else 1.0
            ziel = aus[s.y0 - ky:s.y1 - ky, s.x0 - kx:s.x1 - kx]
            ziel[:] = ziel + (a[s.y0 - ky:s.y1 - ky][:, 2 * s.achse - xs - kx] - ziel) * anteil
        for s in schatten:
            x0, x1 = sorted((s.kante, s.kante + s.weite))
            quer = np.clip(1 - np.abs(np.arange(x0, x1) - s.kante) / abs(s.weite), 0, 1) ** 1.5
            ys = np.arange(s.y0, s.y1)
            hoch = np.clip(np.minimum(ys - s.y0, s.y1 - ys) / 10, 0, 1)
            aus[s.y0 - ky:s.y1 - ky, x0 - kx:x1 - kx] *= (1 - s.staerke * hoch[:, None] * quer[None, :])[..., None]
        return Image.fromarray(aus.clip(0, 255).round().astype(np.uint8))
    return spiegeln


def _gespiegelt(schluessel: str, kasten: Kasten, stuecke: tuple[Stueck, ...], schatten: tuple[Schatten, ...] = ()) -> Stelle:
    umriss = tuple(((s.x0 / 2, s.y0 / 2), (s.x1 / 2, s.y0 / 2), (s.x1 / 2, s.y1 / 2), (s.x0 / 2, s.y1 / 2)) for s in stuecke)
    return Stelle(schluessel, kasten, umriss, None, seed=0, weich=0.75, vorarbeit=_spiegeln(kasten, stuecke, schatten), je_groesse=True)


# Vitrine Stufe 1 und 3: Von den Hinterbeinen standen nur Stummel, dazu Schattenblöcke. Von vorn verdecken die Vorderbeine sie ganz.
_VITRINE_1 = ((Stueck(462, 1574, 526, 1611, 526), Stueck(456, 1611, 526, 1664, 526), Stueck(1084, 1574, 1141, 1613, 1083),
               Stueck(1084, 1613, 1143, 1664, 1083), Stueck(1184, 1592, 1238, 1664, 1238)),
              (Schatten(456, 44, 1594, 1662), Schatten(1143, -44, 1594, 1662), Schatten(1184, 44, 1594, 1662)))
_VITRINE_3 = ((Stueck(304, 1457, 380, 1494, 413), Stueck(1240, 1457, 1300, 1494, 1208), Stueck(234, 1457, 259, 1491, 234),
               Stueck(1346, 1457, 1367, 1492, 1367), Stueck(305, 1578, 359, 1640, 359), Stueck(258, 1640, 359, 1652, 359), Stueck(1240, 1640, 1346, 1652, 1239), Stueck(1240, 1574, 1300, 1640, 1239), Stueck(1346, 1590, 1397, 1650, 1397)),
              (Schatten(305, 40, 1592, 1646), Schatten(1300, -40, 1592, 1646), Schatten(1346, 40, 1592, 1646)))

# Ehrenhalle Stufe 3: Um jedes Podest stand ein Saum aus einem anderen Lauf – Leisten versetzt, Boden in anderem Ton. Je Seite (2×-Pixel):
# Kante des Podests, Kante des Sockelsteins, Spiegelachse an der Wand und am Boden (im heilen Stück dazwischen).
_PODEST_SEITEN = ((203, 184, 188, 160), (490, 509, 500, 526), (655, 636, 646, 618), (938, 953, 952, 978),
                  (1057, 1038, 1048, 1022), (1339, 1356, 1352, 1380), (1514, 1491, 1504, 1476), (1799, 1819, 1812, 1842))


def _podeste() -> tuple[tuple[Stueck, ...], tuple[Schatten, ...]]:
    stuecke, schatten = [], []
    for kante, stein, wand, boden in _PODEST_SEITEN:
        hin = 1 if stein > boden else -1        # vom heilen Stück zum Podest
        stuecke += [Stueck(min(kante, wand), 1434, max(kante, wand), 1568, wand), Stueck(min(stein, boden), 1586, max(stein, boden), 1644, boden),
                    Stueck(min(boden, boden + 60 * hin), 1644, max(boden, boden + 60 * hin), 1694, boden, auslauf=60)]
        schatten.append(Schatten(stein, -24 * hin, 1592, 1644, 0.3))
    return tuple(stuecke), tuple(schatten)


# Kontor Stufe 1: Der Deckenbalken links des Pfostens lief ins Leere. Sein Anfang ist das gespiegelte Stück rechts des Pfostens; dort
# liegt die Unterkante 3 Pixel tiefer.
_BALKEN_KASTEN: Kasten = (0, 0, 816, 96)


def _balken(ref: Image.Image) -> Image.Image:
    a = np.asarray(ref, np.float32)
    aus = a.copy()
    neu = a[3:, ::-1][:, a.shape[1] - 1 - 1625:][:, :520].copy()
    neu[:62] *= a[:62, 470:520].mean((0, 1)) / neu[:62, 470:520].mean((0, 1))        # Ton des Holzes an der Naht
    aus[:-3, :520] = neu
    return Image.fromarray(aus.clip(0, 255).round().astype(np.uint8))


# Kontorkarte: Die Kompassrose lief rechts aus dem Bild, am Rand stand außerdem ein Splitter eines dritten Boots. Die Rose ist
# spiegelgleich, also ergänzt ihre linke Hälfte das fehlende Stück; etwas kleiner rückt sie ganz ins Bild. Der Grund darunter läuft weich aus
# der Umgebung zu, die Papierkörnung kommt vom Wasser daneben.
_ROSE_KASTEN: Kasten = (904, 592, 1200, 896)
_ROSE = (2270.4, 1517.6)        # Mitte im Bild (2×), gemessen am kleinsten Unterschied zum Spiegelbild
_ROSE_NEU, _ROSE_MASS = (2205.0, 1517.6), 0.88


def _kompassrose(ref: Image.Image) -> Image.Image:
    a = np.asarray(ref, np.float32)
    h, b = a.shape[:2]
    mx, my = _ROSE[0] - 2 * _ROSE_KASTEN[0], _ROSE[1] - 2 * _ROSE_KASTEN[1]
    nx, ny = _ROSE_NEU[0] - 2 * _ROSE_KASTEN[0], _ROSE_NEU[1] - 2 * _ROSE_KASTEN[1]
    ys, xs = np.mgrid[0:h, 0:b].astype(np.float32)

    def spitzen(x: np.ndarray, y: np.ndarray, zugabe: float) -> np.ndarray:
        """Umriss der Nadelspitzen und der Lilie um (0, 0)."""
        x = np.abs(x)
        return (((x < 6 + zugabe) & (y > 0) & (y < 197 + zugabe)) | ((np.abs(y) < 6 + zugabe) & (x < 191 + zugabe))
                | ((x < 34 + zugabe) & (y < -184) & (y > -218 - zugabe)) | ((x < 13 + zugabe) & (y < 0) & (y > -270 - zugabe)))

    # Grund ohne Rose und ohne Bootssplitter: nahe Farben zuerst, dann immer weitere
    weg = (np.hypot(xs - mx, ys - my) < 185) | spitzen(xs - mx, ys - my, 7) | ((xs > 2344 - 2 * _ROSE_KASTEN[0]) & (ys > 1212 - 2 * _ROSE_KASTEN[1]) & (ys < 1262 - 2 * _ROSE_KASTEN[1]))
    da = (~weg).astype(np.float32)[..., None]
    grund, rest = np.zeros_like(a), np.ones((h, b, 1), np.float32)
    for s in (6, 14, 30, 60, 120):
        g = ndimage.gaussian_filter(da, (s, s, 0), mode="nearest")
        teil = np.clip(g / 0.25, 0, 1) * rest
        grund += teil * ndimage.gaussian_filter(a * da, (s, s, 0), mode="nearest") / np.maximum(g, 1e-4)
        rest -= teil
    grund = ndimage.gaussian_filter(grund / np.maximum(1 - rest, 1e-4), (5, 5, 0), mode="nearest")
    probe = a[240:370, 190:240]                      # freies Wasser neben der Rose
    korn = (probe - ndimage.gaussian_filter(probe, (6, 6, 0), mode="mirror")).clip(-14, 14)
    korn = np.pad(korn, ((0, h - korn.shape[0]), (0, b - korn.shape[1]), (0, 0)), mode="symmetric")
    aus = a * da + (grund + korn) * (1 - da)

    # Rose aus der linken Hälfte und dem vorhandenen Teil der rechten, verkleinert an den neuen Platz
    qx, qy = (xs - nx) / _ROSE_MASS, (ys - ny) / _ROSE_MASS
    rand = b - 6 - mx
    gespiegelt = np.clip((qx - rand + 8) / 8, 0, 1)[..., None]
    hole = lambda x: np.stack([ndimage.map_coordinates(a[..., k], (my + qy, mx + x), order=3, mode="nearest") for k in range(3)], -1)  # noqa: E731
    rose = hole(qx) * (1 - gespiegelt) + hole(-qx) * gespiegelt
    scheibe = np.clip((177.5 - np.hypot(qx, qy)) / 1.5, 0, 1)[..., None]
    # Spitzen und Lilie außerhalb der Scheibe: nur ihre Tusche, auf den neuen Grund gelegt
    hell = ndimage.gaussian_filter(ndimage.maximum_filter(rose, (9, 9, 1)), (4, 4, 0))
    tusche = np.where(spitzen(qx, qy, 3)[..., None], np.clip(rose / np.maximum(hell, 1), 0, 1), 1)
    tusche = np.where(tusche > 0.9, 1, tusche)
    aus = aus * tusche * (1 - scheibe) + rose * scheibe
    return Image.fromarray(aus.clip(0, 255).round().astype(np.uint8))


# Ausflug „Glocke“: Wo der Skelettdrache aus dem Himmel genommen wurde, blieb ein verwischter Fleck. Darüber kommt der Himmel links daneben,
# gespiegelt und dabei gestreckt und gekippt, damit man die Wolken nicht paarweise sieht; der Ton folgt der Umgebung (`tonfeld`).
_RUINEN_KASTEN: Kasten = (600, 0, 1440, 336)


def _ruinenhimmel(ref: Image.Image) -> Image.Image:
    a = np.asarray(ref, np.float32)
    neu, rand = a.copy(), 2 * (1012 - _RUINEN_KASTEN[0])
    ys, xs = np.mgrid[:a.shape[0], :a.shape[1] - rand].astype(np.float32)
    for k in range(3):
        neu[:, rand:, k] = ndimage.map_coordinates(a[..., k], (ys + 0.16 * xs, rand - 0.62 * xs), order=1, mode="reflect")
    # Vögel und Mauern bleiben: Himmel ist, was hell ist und mit der oberen Bildkante zusammenhängt
    himmel = ndimage.binary_opening(a.min(2) > 158, iterations=2)
    himmel = ndimage.binary_propagation(himmel & (np.arange(a.shape[0]) < 40)[:, None], mask=himmel)
    anteil = np.clip(ndimage.gaussian_filter(ndimage.binary_erosion(himmel, iterations=3, border_value=1).astype(np.float32), 2), 0, 1)[..., None]
    return Image.fromarray((a + (neu - a) * anteil).clip(0, 255).round().astype(np.uint8))


# Ausflug „Glocke“ am Mittag: Über der hinteren Mauer lag ein glatter brauner Schleier. Der Himmel dort bekommt je Zeile den Ton des heilen
# Himmels links daneben und dessen Papierkorn; Vögel, Mauer und Glocke bleiben.
_MITTAG_KASTEN: Kasten = (712, 400, 1000, 600)


def _mittagshimmel(ref: Image.Image) -> Image.Image:
    a = np.asarray(ref, np.float32)
    heil = a[:, 2 * (725 - 712):2 * (764 - 712)]
    glatt = ndimage.gaussian_filter1d(np.median(heil, axis=1), 12, axis=0, mode="nearest")[:, None]
    korn = heil - ndimage.gaussian_filter(heil, (10, 10, 0))
    kachel = np.concatenate([korn, korn[:, ::-1]], 1)
    neu = glatt + np.concatenate([kachel] * 8, 1)[:, :a.shape[1]]
    himmel = ndimage.binary_opening((a.min(2) > 168) & (a.max(2) - a.min(2) < 62), iterations=2)
    marken, _ = ndimage.label(himmel)
    himmel = marken == marken[2 * (470 - 400), 2 * (820 - 712)]
    anteil = np.clip(ndimage.gaussian_filter(ndimage.binary_erosion(himmel, iterations=2, border_value=1).astype(np.float32), 1.5), 0, 1)[..., None]
    return Image.fromarray((a + (neu - a) * anteil).clip(0, 255).round().astype(np.uint8))


# Hof: Unten endete der Waldschatten an einem verwischten, senkrechten Streifen; im Winter war die Fläche daneben ganz leer, im Herbst grau.
_HOF_KASTEN: Kasten = (744, 756, 1096, 900)


def _flaeche(form: tuple[int, ...], x0: int, y0: int, x1: int, y1: int, weich: float) -> np.ndarray:
    """Weich auslaufendes Rechteck (1×-Bild-Pixel) im Hofausschnitt."""
    kx, ky = _HOF_KASTEN[:2]
    m = np.zeros(form[:2], np.float32)
    m[max(0, 2 * (y0 - ky)):2 * (y1 - ky), 2 * (x0 - kx):2 * (x1 - kx)] = 1
    return np.clip(ndimage.gaussian_filter(m, weich, mode="nearest") * 2 - 1, 0, 1)[..., None]


def _waldschatten(ref: Image.Image) -> Image.Image:
    """Die verwischte Schattenkante unten kommt aus dem Stück darüber; graue Stellen daneben bekommen den Ton der Wiese weiter rechts."""
    a = np.asarray(ref, np.float32)
    wiese = np.zeros(a.shape[:2], np.float32)       # nur die Wiese zählt für den Ton, nicht die Schatten daneben
    wiese[2 * (810 - _HOF_KASTEN[1]):, 2 * (846 - _HOF_KASTEN[0]):] = 1
    grob = np.stack([ndimage.gaussian_filter(a[..., k] * wiese, 24, mode="nearest") for k in range(3)], -1)
    grob /= np.maximum(ndimage.gaussian_filter(wiese, 24, mode="nearest"), 1e-3)[..., None]
    heil = grob[:, 2 * (965 - _HOF_KASTEN[0])][:, None]
    einsatz = np.clip((np.arange(a.shape[0]) / 2 + _HOF_KASTEN[1] - 796) / 44, 0, 1)[:, None, None]       # unter dem Baumschatten weich
    aus = a + np.clip(heil - grob, 0, 40) * _flaeche(a.shape, 837, 790, 940, 900, 5) * einsatz
    aus += (np.roll(a, 2 * 26, 0) - aus) * _flaeche(a.shape, 815, 875, 837, 900, 4)
    return Image.fromarray(aus.clip(0, 255).round().astype(np.uint8))


def _herbstschatten(ref: Image.Image) -> Image.Image:
    """Wie `_waldschatten`; im Herbst brach der dunkle Schatten dazu lotrecht ab. Die Zeilen werden um die Kante herum nach
    unten zunehmend nach rechts gezogen, sodass sie schräg und unruhig weiterläuft."""
    a = np.asarray(_waldschatten(ref), np.float32)
    kx, ky = _HOF_KASTEN[:2]
    yy, xx = np.mgrid[:a.shape[0], :a.shape[1]].astype(np.float32)
    zeile = np.arange(a.shape[0]) / 2 + ky
    unruhe = ndimage.gaussian_filter1d(np.random.default_rng(1).normal(0, 1, a.shape[0]), 5) * 7
    zug = 2 * (np.interp(zeile, (826, 848, 900), (0, 5, 22)) + unruhe * np.interp(zeile, (826, 850), (0, 1)))
    naehe = np.interp(xx / 2 + kx, (790, 836, 858, 925), (0, 1, 1, 0))
    return Image.fromarray(np.stack([ndimage.map_coordinates(a[..., k], (yy, xx - zug[:, None] * naehe), order=3, mode="nearest")
                                     for k in range(3)], -1).clip(0, 255).round().astype(np.uint8))


def _schneestriche(ref: Image.Image) -> Image.Image:
    """Leere Schneefläche mit den feinen Strichen der Nachbarschaft füllen (je Fläche: Rechteck in 1×, Versatz zur Quelle)."""
    a = np.asarray(ref, np.float32)
    aus = a.copy()
    for (x0, y0, x1, y1), (dx, dy) in (((838, 806, 944, 900), (88, -44)), ((934, 852, 1044, 900), (-6, -58))):
        m = _flaeche(a.shape, x0, y0, x1, y1, 7)
        quelle = np.roll(a, (-2 * dy, -2 * dx), (0, 1))
        aus = aus + (np.minimum(quelle, 252) - aus) * m
    return Image.fromarray(aus.clip(0, 255).round().astype(np.uint8))


_SCHATTEN_WEG = (
    "Remove the blurry grey-blue drop shadow that lies on the sky, the clouds, the trees and the meadow directly beside the wooden posts and below "
    "the roof beam. There the sky, clouds, trees and grass continue in the same bright clean colours right up to the crisp dark outline of the "
    "wood. Keep every wooden post, beam, board, line, tree, cloud and colour 100% identical in the exact same position. Add nothing new, no text. ") + STIL
_BAUMSCHATTEN = (
    "Repair the shadow of the small tree: on its right side the shadow ends in a blurry airbrushed smudge with a straight edge. Let the shadow end there "
    "in a natural soft-edged oval made of the same fine slanted pen hatching, and draw the {boden} beside and below it with the same fine "
    "strokes and texture as all around, without any blurry or empty patch. Keep the tree, all other lines, colours and tones 100% identical in the "
    "exact same position. Add nothing new, no text. ") + STIL


_TUER3_KASTEN: Kasten = (160, 496, 880, 816)
STELLEN: dict[str, Stelle] = {
    "vitrine-1-fuesse": _gespiegelt("trophaeenzimmer/vitrine-1", _VITRINE_KASTEN, *_VITRINE_1),
    "vitrine-3-fuesse": _gespiegelt("trophaeenzimmer/vitrine-3", (32, 656, 768, 864), *_VITRINE_3),
    "podeste-3": _gespiegelt("trophaeenzimmer/ehrenhalle-3", (32, 704, 968, 856), *_podeste()),
    "balken-1": Stelle("kontor/kontor-1", _BALKEN_KASTEN, (((0, 0), (244, 0), (244, 50), (0, 50)),), None, seed=0, weich=14, vorarbeit=_balken, je_groesse=True),
    "unterstand-schatten": Stelle("box/box-wiese", (1592, 48, 1880, 656), (
        ((1624, 190), (1739, 144), (1739, 575), (1624, 575)), ((1802, 100), (1850, 74), (1850, 56), (1874, 56), (1874, 140), (1840, 160), (1840, 615), (1802, 615))),
        _SCHATTEN_WEG, seed=1, weich=2, mal=2),
    **{f"baumschatten-{j}": Stelle(f"hof/hof-{j}", (736, 680, 1024, 896), (((880, 735), (960, 735), (960, 892), (846, 892), (836, 830), (858, 790)),),
                                   _BAUMSCHATTEN.format(boden=b), seed=1, weich=8, mal=2)
       for j, b in (("fruehling", "meadow"), ("sommer", "meadow"), ("herbst", "meadow"), ("winter", "snow"))},
    **{f"waldschatten-{j}": Stelle(f"hof/hof-{j}", _HOF_KASTEN, (((800, 852), (838, 832), (846, 800), (936, 800), (936, 900), (800, 900)),),
                                   None, seed=0, weich=5, vorarbeit=_herbstschatten if j == "herbst" else _waldschatten, nach=(f"baumschatten-{j}",))
       for j in ("fruehling", "sommer", "herbst")},
    "schneestriche": Stelle("hof/hof-winter", _HOF_KASTEN, (((836, 806), (944, 800), (1050, 850), (1050, 900), (822, 900)),), None, seed=0, weich=5,
                            vorarbeit=_schneestriche, nach=("baumschatten-winter",)),
    "mittagshimmel": Stelle("ausfluege/glocke-mittag-ruhe", _MITTAG_KASTEN, (((788, 470), (836, 462), (955, 466), (957, 543), (936, 544), (934, 556), (901, 560), (898, 573),
                              (868, 573), (865, 560), (857, 558), (855, 544), (808, 541), (796, 526)),), None, seed=0, weich=1.5,
                            vorarbeit=_mittagshimmel),
    "ruinenhimmel": Stelle("ausfluege/glocke-sichtung-ruhe", _RUINEN_KASTEN,
                           (((1012, 40), (1240, 40), (1400, 120), (1400, 170), (1378, 240), (1400, 262), (1400, 330), (1060, 330), (1016, 330)),), None, seed=0, weich=16, vorarbeit=_ruinenhimmel),
    "regal-3": Stelle("trophaeenzimmer/eingang-3", _REGAL_KASTEN, (
        ((339, 512), (368, 512), (368, 542), (339, 542)), ((339, 733), (357.5, 733), (357.5, 800), (339, 800)),
        ((881.5, 512), (902, 512), (902, 800), (889.5, 800), (889.5, 750), (881.5, 750))), None, seed=0, weich=0.75, vorarbeit=_leisten(_REGAL_KASTEN, 681, 1800, schatten=0.3), je_groesse=True),
    # Die Ausbesserung `tuer-3` ließ den Versatz der Leisten zur Tür hin auslaufen: eine Welle bis 2,5 px
    "tuer-3-leisten": Stelle("trophaeenzimmer/waechtertuer-3", _TUER3_KASTEN, (
        ((226, 512), (286.5, 512), (286.5, 542), (226, 542)), ((226, 758), (278, 758), (278, 799), (226, 799)),
        ((729.5, 512), (804, 512), (804, 542), (729.5, 542)), ((737.5, 758), (804, 758), (804, 799), (737.5, 799))),
        None, seed=0, weich=0.75, vorarbeit=_leisten(_TUER3_KASTEN, 460, 1600), je_groesse=True),
    "ehrenhalle-tapete": Stelle("trophaeenzimmer/ehrenhalle-2", (536, 56, 808, 384), (((598, 112), (724, 112), (724, 172), (752, 215), (778, 260), (778, 312), (690, 322), (598, 312)),),
                                None, seed=0, weich=4, vorarbeit=_tapete("ehrenhalle-tapete", Motiv(
                                    (391, 442), ((390, 1190, 1390), (450, 1190, 1470), (560, 1190, 1470), (640, 1290, 1470)), (1450, 0, 1616, 420)))),
    "ehrenhalle-tapete-links": Stelle("trophaeenzimmer/ehrenhalle-2", (40, 200, 312, 376), (((104, 258), (250, 258), (250, 312), (104, 312)),),
                                      None, seed=0, weich=4, vorarbeit=_tapete("ehrenhalle-tapete-links", Motiv((-392, -398), ((516, 240, 440),), (380, 0, 480, 415)))),
    "vitrine-fuesse": Stelle("trophaeenzimmer/vitrine-2", _VITRINE_KASTEN, (((153, 722), (648, 722), (648, 835), (153, 835)),),
                             _VITRINE_PROMPT, seed=1, weich=4, vorarbeit=_vitrine_fuesse, enthalten=True),
    **{f"weg-{j}": Stelle(f"hof/hof-{j}", _WEG_KASTEN, (((1005, 758), (1112, 758), (1112, 875), (1005, 875)),), None, seed=0, weich=4, vorarbeit=_wegrand, enthalten=True) for j in ("fruehling", "sommer", "herbst")},
    "tuer-1": replace(_tuer(1, None, 2), enthalten=True), "tuer-2": replace(_tuer(2, 502, 2), enthalten=True), "tuer-3": replace(_tuer(3, 502, 3, hoch=40), enthalten=True),
    "eingang-1": replace(_eingang(1), enthalten=True), "eingang-2": replace(_eingang(2), enthalten=True),
    **{f"boden-{j}": Stelle(f"kontor/kontor-{j}", _BODEN_KASTEN, (_BODEN_UMRISS,), None, seed=0, weich=5, vorarbeit=_boden(j), enthalten=True) for j in (1, 2, 3)},
    # Umriss: Wand mit Bild, Pfosten, Wandstreifen rechts davon; Halsband, Wandbord, Schrank, Glas und Tisch bleiben
    "labor-pfosten": Stelle("labor/labor-1", _LABOR_KASTEN, (((256, 208), (362, 208), (362, 64), (466, 64), (469, 180), (482, 200), (482, 306),
                                                              (522, 330), (530, 446), (420, 510), (425, 456), (369, 456), (369, 400), (256, 400)),),
                            None, seed=0, weich=4, vorarbeit=_labor, enthalten=True,
                            aussparung=(((333, 411), (364, 411), (364, 422), (381, 433), (381, 463), (373, 475), (333, 475)),   # Glas
                                        ((474, 180), (680, 180), (680, 205), (520, 330), (494, 330), (482, 276), (472, 200)),
                                        ((421, 507), (526, 441), (700, 441), (700, 640), (420, 640)))),
    "karte": Stelle("kontor/karte", (280, 0, 904, 400), (((326, 20), (450, 20), (420, 120), (376, 175), (376, 236), (352, 220), (326, 160)),
                                                         ((770, 20), (868, 20), (868, 262), (800, 262), (790, 180), (740, 90))), _KARTE, weich=6, seed=4,
                    enthalten=True),
    "karte-rose": Stelle("kontor/karte", _ROSE_KASTEN, (((1018, 600), (1200, 600), (1200, 885), (1018, 885)),), None, seed=0, weich=2,
                         vorarbeit=_kompassrose),
    "wandkarte-1": replace(_wandkarte(1, 600, 672, 775, 5), enthalten=True),
    "wandkarte-2": replace(_wandkarte(2, 616, 686, 784, 1), enthalten=True),
    "wandkarte-3": replace(_wandkarte(3, 592, 666, 776, 5), enthalten=True),
    "schrank-1": Stelle("kontor/kontor-1", (1400, 400, 1960, 760), (((1660, 424), (1900, 424), (1900, 742), (1660, 742)),), _SCHRANK,
                        weich=3, vorarbeit=_dunkler, seed=1, enthalten=True),
    "kahl-hof-links": Stelle("haendlerhof/haendlerhof-winter", (0, 88, 400, 520),
                             (((0, 100), (190, 100), (190, 161), (160, 172), (120, 185), (66, 212), (50, 211), (50, 228), (74, 234), (74, 246), (108, 252), (112, 262), (112, 468), (0, 468)),),
                             _KAHL_HOF, seed=5, weich=3, ton_ohne=((50, 100, 400, 520),)),
    "kahl-hof-mitte": Stelle("haendlerhof/haendlerhof-winter", (960, 88, 1640, 480),
                             (((1040, 100), (1632, 100), (1632, 368), (1616, 384), (1629, 392), (1629, 432), (1590, 445), (981, 445), (981, 256),
                               (1018, 250), (1040, 232)),), _KAHL_HOF, seed=2, weich=4, ton_ohne=((960, 88, 1036, 480),)),
    "kahl-hof-rechts": Stelle("haendlerhof/haendlerhof-winter", (1567, 88, 2607, 488), (((1640, 100), (2607, 100), (2607, 449), (1640, 449)),),
                              _KAHL_HOF, seed=2, weich=4, aussparung=(
                                  ((1640, 378), (1690, 326), (1750, 378), (1744, 386), (1742, 449), (1640, 449)),        # Rundhaus
                                  ((1844, 344), (1888, 394), (1880, 402), (1880, 449), (1764, 449), (1764, 404), (1768, 394), (1794, 360)),
                                  ((2276, 440), (2312, 440), (2312, 460), (2276, 460)))),                                # Torpfosten
    "kahl-hof-buesche": Stelle("haendlerhof/haendlerhof-winter", (1592, 336, 2072, 480),
                               (((1597, 384), (1631, 384), (1637, 434), (1597, 434)), ((1711, 416), (1758, 408), (1792, 408), (1808, 420), (1808, 453), (1711, 445)),
                                ((1854, 420), (1888, 404), (1960, 404), (2008, 420), (2008, 452), (1854, 460))),
                               _BUESCHE, seed=2, weich=3, mal=2, nach=("kahl-hof-mitte", "kahl-hof-rechts")),
    "kahl-kruege-links": Stelle("minispiele/kulisse-zielschiessen-kruege-winter", (0, 96, 880, 560),
                                (((0, 110), (250, 110), (250, 235), (874, 235), (874, 435), (640, 430), (530, 428), (530, 446), (520, 462), (496, 473), (480, 474), (450, 477), (400, 477),
                                  (340, 479), (278, 483), (246, 487), (235, 492), (60, 495), (30, 494), (0, 488)),), _KAHL_KRUEGE, seed=3, weich=4,
                                aussparung=(((251, 442), (271, 442), (271, 500), (251, 500)), ((460, 442), (472, 442), (472, 500), (460, 500)))),
    "kahl-kruege-rechts": Stelle("minispiele/kulisse-zielschiessen-kruege-winter", (864, 96, 1920, 696),
                                 (((868, 235), (1490, 235), (1490, 105), (1920, 105), (1920, 500), (1840, 500), (1800, 508), (1784, 516), (1760, 546), (1738, 550),
                                   (1726, 560), (1722, 585), (1726, 605), (1690, 612), (1680, 602), (1674, 548), (1667, 522), (1647, 500), (1630, 486),
                                   (1612, 480), (1530, 480), (1514, 484), (1498, 465), (1492, 428), (1100, 425),
                                   (868, 434)),), _KAHL_KRUEGE, seed=3, weich=4,
                                 aussparung=(((1618, 445), (1635, 445), (1630, 612), (1612, 612)),
                                             ((1753, 465), (1779, 465), (1775, 560), (1760, 680), (1737, 680)))),
    "kahl-kruege-bueschel": Stelle("minispiele/kulisse-zielschiessen-kruege-winter", (1560, 560, 1800, 720),
                                   (((1644, 612), (1690, 606), (1722, 610), (1733, 616), (1722, 646), (1704, 664), (1644, 664)),), _BUESCHEL, seed=3, weich=4, mal=2),
}


# ---------------------------------------------------------------- Bausteine

def vorlage(schluessel: str, faktor: int, revision: str | None = None) -> Image.Image:
    pfad = BILDER / f"{schluessel}{'@2x' if faktor == 2 and not nur_einfach(schluessel) else ''}.webp"
    roh = subprocess.run(["git", "show", f"{revision or NEU_GEMALT.get(schluessel, VORHER)}:{pfad}"], cwd=WURZEL, capture_output=True, check=True).stdout
    bild = Image.open(BytesIO(roh)).convert("RGB")
    if faktor == 2 and nur_einfach(schluessel):
        bild = bild.resize((2 * bild.width, 2 * bild.height), Image.LANCZOS)
    return rand_dehnen(bild, RAENDER[schluessel], faktor) if schluessel in RAENDER and revision is None else bild


def nur_einfach(schluessel: str) -> bool:
    """Ausflugsbilder gibt es nur in einer Auflösung; gearbeitet wird trotzdem in 2×."""
    return not (WURZEL / BILDER / f"{schluessel}@2x.webp").exists()


def rand_dehnen(bild: Image.Image, streifen: dict[str, int], faktor: int) -> Image.Image:
    """Randstreifen verwerfen und das Band daneben bis an den Bildrand dehnen, zum Bildinneren hin ohne Knick auslaufend."""
    a = np.asarray(bild, np.float32)
    quellen = []
    for laenge, vorn, hinten in ((a.shape[0], "oben", "unten"), (a.shape[1], "links", "rechts")):
        q, band = np.arange(laenge, dtype=np.float32), DEHNBAND * faktor
        q += streifen.get(vorn, 0) * faktor * np.clip(1 - np.arange(laenge) / band, 0, 1) ** 2
        q -= streifen.get(hinten, 0) * faktor * np.clip(1 - np.arange(laenge)[::-1] / band, 0, 1) ** 2
        quellen.append(q)
    for achse, q in enumerate(quellen):         # je Achse für sich: billiger, und unverschobene Zeilen bleiben genau stehen
        if (q == np.arange(len(q))).all():
            continue
        orte = np.broadcast_to(q[:, None] if achse == 0 else q[None, :], a.shape[:2])
        andere = np.broadcast_to(np.arange(a.shape[1])[None, :] if achse == 0 else np.arange(a.shape[0])[:, None], a.shape[:2])
        a = np.stack([ndimage.map_coordinates(a[..., k], (orte, andere) if achse == 0 else (andere, orte), order=3, mode="nearest")
                      for k in range(3)], -1)
    return Image.fromarray(a.clip(0, 255).round().astype(np.uint8))


def _mal(k: Kasten, faktor: int) -> Kasten:
    return tuple(v * faktor for v in k)  # type: ignore[return-value]


def maske(s: Stelle) -> np.ndarray:
    """Deckung im 2×-Ausschnitt: innen 1, zum Umriss hin auslaufend, außerhalb exakt 0; am Bildrand ohne Auslauf."""
    x0, y0, x1, y1 = _mal(s.ausschnitt, 2)
    rand = 80
    m = Image.new("L", (x1 - x0 + 2 * rand, y1 - y0 + 2 * rand), 0)
    for vieleck in s.umriss:
        ImageDraw.Draw(m).polygon([(2 * x - x0 + rand, 2 * y - y0 + rand) for x, y in vieleck], fill=255)
    for vieleck in s.aussparung:
        ImageDraw.Draw(m).polygon([(2 * x - x0 + rand, 2 * y - y0 + rand) for x, y in vieleck], fill=0)
    a = (np.asarray(m) > 0)[rand:-rand, rand:-rand]
    # Nur am echten Bildrand geht es ohne Auslauf hinaus; liegt der Ausschnittsrand mitten im Bild, läuft die Maske dort aus.
    breite, hoehe = vorlage(s.schluessel, 2).size
    am_rand = ((y0 <= 0, y1 >= hoehe), (x0 <= 0, x1 >= breite))
    a = np.pad(a, rand)
    for achse, (anfang, ende) in enumerate(am_rand):
        kante = np.moveaxis(a, achse, 0)
        if anfang:
            kante[:rand] = kante[rand]
        if ende:
            kante[-rand:] = kante[-rand - 1]
    innen = ndimage.distance_transform_edt(a)[rand:-rand, rand:-rand]
    t = np.clip(innen / (2 * s.weich), 0, 1)
    return (t * t * (3 - 2 * t)).astype(np.float32)


def tonfeld(unterschied: np.ndarray, aussen: np.ndarray) -> np.ndarray:
    """Tonunterschied, außen gemessen und nach innen fortgesetzt: grob, wo der Rand weit weg ist, sonst örtlich."""
    klein = tuple(slice(None, None, 4) for _ in range(2))
    gewicht = ndimage.uniform_filter(aussen, 4)[klein]
    werte = np.stack([ndimage.uniform_filter(unterschied[..., k] * aussen, 4)[klein] for k in range(3)], -1)
    feld = werte.sum((0, 1)) / max(float(gewicht.sum()), 1e-3) * np.ones_like(werte)
    for sigma in (80, 40, 20, 10):
        g = ndimage.gaussian_filter(gewicht, sigma)
        oertlich = ndimage.gaussian_filter(werte, (sigma, sigma, 0)) / (g[..., None] + 1e-4)
        anteil = np.clip(g / 0.15, 0, 1)[..., None]
        feld = feld * (1 - anteil) + oertlich * anteil
    h, b = aussen.shape
    return np.stack([np.asarray(Image.fromarray(feld[..., k].astype(np.float32)).resize((b, h), Image.BICUBIC)) for k in range(3)], -1)


def versatzfeld(alt: np.ndarray, neu: np.ndarray, aussen: np.ndarray, sigma: float = 14) -> tuple[np.ndarray, np.ndarray]:
    """Örtlicher Versatz (y, x), sodass `alt[p]` und `neu[p + v]` dasselbe zeigen (Lucas-Kanade, höchstens 6 px); gemessen nur, wo
    `aussen` > 0 ist, anderswo läuft er aus."""
    h, b = aussen.shape
    ys, xs = np.mgrid[0:h, 0:b].astype(np.float32)
    vy, vx = np.zeros((h, b), np.float32), np.zeros((h, b), np.float32)
    ziel, quelle = alt.mean(-1), neu.mean(-1)
    glatt = lambda a, w: ndimage.gaussian_filter(a, w, truncate=3)  # noqa: E731
    for vor in (3, 3, 2, 2, 1.2, 1.2, 1.2):
        z = glatt(ziel, vor)
        q = glatt(ndimage.map_coordinates(quelle, (ys + vy, xs + vx), order=1, mode="nearest"), vor)
        iy, ix = np.gradient(q)
        z = z - glatt(z, 20) + glatt(q, 20)       # Tonunterschied zählt nicht als Versatz
        d = z - q
        w = aussen * (np.abs(d) < 45)
        ayy, axx, axy = (glatt(w * p, sigma) for p in (iy * iy, ix * ix, ix * iy))
        by, bx = glatt(w * iy * d, sigma), glatt(w * ix * d, sigma)
        ayy, axx = ayy + 4, axx + 4
        det = ayy * axx - axy * axy
        vy = np.clip(vy + np.clip((axx * by - axy * bx) / det, -1.5, 1.5), -6, 6)
        vx = np.clip(vx + np.clip((ayy * bx - axy * by) / det, -1.5, 1.5), -6, 6)
    return vy, vx


def feinrichten(alt: np.ndarray, neu: np.ndarray, aussen: np.ndarray, sigma: float = 14) -> np.ndarray:
    """`neu` örtlich auf `alt` ziehen: gemessen wird nur, wo außen beide dasselbe zeigen; nach innen läuft der Versatz aus. Ohne
    diesen Schritt springen durchlaufende Leisten am Maskenrand um 1 bis 2 Pixel."""
    vy, vx = versatzfeld(alt, neu, aussen, sigma)
    ys, xs = np.mgrid[0:alt.shape[0], 0:alt.shape[1]].astype(np.float32)
    return np.stack([ndimage.map_coordinates(neu[..., k], (ys + vy, xs + vx), order=3, mode="nearest") for k in range(3)], -1)


def einsetzen(s: Stelle, bild2: Image.Image, gemalt: Image.Image, soll: Image.Image | None = None) -> tuple[Image.Image, dict]:
    """Gemalten Ausschnitt richten (auf `soll`, die Leinwand des Modells), im Ton an den unveränderten Rand binden und innerhalb der Maske einsetzen."""
    kasten = _mal(s.ausschnitt, 2)
    alt_bild = bild2.crop(kasten)
    gemalt = gemalt.convert("RGB").resize(alt_bild.size, Image.LANCZOS)
    if soll:
        soll = soll.resize(alt_bild.size, Image.LANCZOS)
    if s.prompt is None:       # gerechnet, nicht gemalt: liegt schon richtig
        w = maske(s)
        alt, neu = np.asarray(alt_bild, np.float32), np.asarray(gemalt, np.float32)
        ergebnis = bild2.copy()
        ergebnis.paste(Image.fromarray((alt * (1 - w[..., None]) + neu * w[..., None]).round().astype(np.uint8)), kasten[:2])
        saum = (w > 0) & (w < 1)
        return ergebnis, {"saum": round(float(np.abs(alt - neu).mean(-1)[saum].mean()), 1)}
    try:
        gerichtet, masse = richten.richten(soll or alt_bild, gemalt)
        gerichtet = gerichtet.convert("RGB")
        ausgleich = masse.get("ausgleich")
    except Exception as fehler:  # noqa: BLE001
        gerichtet, ausgleich = gemalt, f"nicht gerichtet: {fehler}"
    alt, neu = np.asarray(alt_bild, np.float32), np.asarray(gerichtet, np.float32)
    w = maske(s)
    aussen = (w == 0).astype(np.float32)
    neu = feinrichten(alt, neu, aussen)
    # Tonunterschied nur außen gemessen und glatt nach innen fortgesetzt
    mess = aussen.copy()
    for a0, b0, a1, b1 in s.ton_ohne:
        mess[max(0, 2 * b0 - kasten[1]):max(0, 2 * b1 - kasten[1]), max(0, 2 * a0 - kasten[0]):max(0, 2 * a1 - kasten[0])] = 0
    neu = np.clip(neu + tonfeld(alt - neu, mess), 0, 255)
    ergebnis = bild2.copy()
    ergebnis.paste(Image.fromarray((alt * (1 - w[..., None]) + neu * w[..., None]).round().astype(np.uint8)), kasten[:2])
    saum = (w > 0) & (w < 1)
    return ergebnis, {"ausgleich": ausgleich, "saum": round(float(np.abs(alt - neu).mean(-1)[saum].mean()), 1)}


def auswahl(muster: list[str], namen: list[str]) -> list[str]:
    treffer = [n for n in namen if any(fnmatch.fnmatch(n, m) for m in muster)]
    if not treffer:
        raise SystemExit(f"nichts passt auf {muster}; bekannt: {', '.join(namen)}")
    return treffer


def grundlage(s: Stelle) -> Image.Image:
    """2×-Bild, auf dem die Stelle aufsetzt: die Vorlage, dazu die Stellen aus `nach` mit ihrem gewählten Lauf."""
    bild2 = vorlage(s.schluessel, 2)
    for name in s.nach:
        v = STELLEN[name]
        bild2, _ = einsetzen(v, bild2, Image.open(ORDNER / name / f"s{v.seed}.png"), Image.open(ORDNER / name / "ref.png"))
    return bild2


# ---------------------------------------------------------------- Befehle

def erzeugen(name: str, seeds: list[int]) -> None:
    import qwen  # noqa: PLC0415
    s = STELLEN[name]
    o = ORDNER / name
    o.mkdir(parents=True, exist_ok=True)
    ref = grundlage(s).crop(_mal(s.ausschnitt, 2))
    if s.vorarbeit:
        ref = s.vorarbeit(ref)
    ref.save(o / "ref.png")
    if s.prompt is None:
        ref.save(o / "s0.png")
        (o / "s0.json").write_text(json.dumps(
            {"stelle": name, "seed": None, "modell": None, "verfahren": (s.vorarbeit.__qualname__.split(".")[0].strip("_")),
             "ausschnitt": list(s.ausschnitt)}, ensure_ascii=False, indent=2) + "\n")
        return
    b, h = ref.width * s.mal, ref.height * s.mal
    if s.mal > 1:
        ref = ref.resize((b, h), Image.LANCZOS)
        ref.save(o / "ref.png")
    for seed in seeds:
        dauer = qwen.erzeugen(s.prompt, o / f"s{seed}.png", breite=(b + 15) // 16 * 16, hoehe=(h + 15) // 16 * 16,
                              seed=seed, referenzen=[o / "ref.png"])
        (o / f"s{seed}.json").write_text(json.dumps(
            {"stelle": name, "seed": seed, "modell": qwen.MODELL_TURBO, "prompt": s.prompt, "ausschnitt": list(s.ausschnitt),
             "dauer": round(dauer, 1)}, ensure_ascii=False, indent=2) + "\n")
        print(f"{name} s{seed}: {dauer:.0f} s", flush=True)


def bogen(name: str) -> None:
    s = STELLEN[name]
    bild2 = grundlage(s)
    kasten = _mal(s.ausschnitt, 2)
    teile = [("vorher", bild2.crop(kasten))]
    for p in sorted((ORDNER / name).glob("s0.png" if s.prompt is None else "s[1-9]*.png"), key=lambda p: int(p.stem[1:])):
        fertig, masse = einsetzen(s, bild2, Image.open(p), Image.open(ORDNER / name / "ref.png"))
        teile.append((f"{p.stem}  Saum {masse['saum']}", fertig.crop(kasten)))
    b, h = teile[0][1].size
    spalten = 2 if b > h else 3
    blatt = Image.new("RGB", (spalten * (b + 8), -(-len(teile) // spalten) * (h + 30)), "white")
    for i, (text, t) in enumerate(teile):
        x, y = i % spalten * (b + 8), i // spalten * (h + 30)
        blatt.paste(t, (x, y + 26))
        ImageDraw.Draw(blatt).text((x + 4, y + 2), text, fill="black", font=richten.schrift(20))
    PROBEBILDER.mkdir(parents=True, exist_ok=True)
    ziel = PROBEBILDER / f"ausbessern-{name}.jpg"
    blatt.save(ziel, quality=90)
    print(ziel, blatt.size)


#: Bilder, in denen großflächig vor offenem Himmel ausgebessert wurde: Der gemalte Himmel wich im Ton ab, am Umriss blieben Kanten
HIMMEL_BEHALTEN = {"haendlerhof/haendlerhof-winter"}


def himmel_behalten(vor: Image.Image, neu: Image.Image, gebiet: np.ndarray) -> Image.Image:
    """Wo vorher und nachher nur glatte Fläche ist, bleibt die alte; dazwischen (Äste) wird der Ton daran gebunden."""
    f = vor.width / gebiet.shape[1]
    a, b = np.asarray(vor, np.float32), np.asarray(neu, np.float32)
    im_gebiet = np.asarray(Image.fromarray((gebiet > 0).astype(np.uint8) * 255).resize(vor.size, Image.BOX)) > 0

    def glatt(x: np.ndarray) -> np.ndarray:
        g = x.mean(-1)
        rest = np.abs(g - ndimage.gaussian_filter(g, 12 * f))
        return ndimage.gaussian_filter(rest, 3 * f) < 2.2
    frei = ndimage.binary_erosion(glatt(a) & glatt(b), iterations=max(1, round(6 * f)))
    frei = ndimage.binary_opening(frei, iterations=max(1, round(5 * f)))
    w = np.clip(ndimage.gaussian_filter(frei.astype(np.float32), 5 * f) * 2 - 1, 0, 1)
    aus = b + tonfeld(a - b, frei.astype(np.float32))
    aus = aus * (1 - w[..., None]) + a * w[..., None]
    aus = np.where(im_gebiet[..., None], aus, b)
    return Image.fromarray(aus.clip(0, 255).round().astype(np.uint8))


def einfach_binden(alt1: Image.Image, umgebung: Image.Image, bild2: Image.Image, gebiet: np.ndarray, auslauf: float = 6) -> Image.Image:
    """Ausgebesserte Flächen aus der 2×-Fassung nach 1× holen. Beide Fassungen weichen im Ton etwas ab: Der Unterschied wird außen
    gemessen (`umgebung`) und nach innen fortgesetzt, am Rand blendet das Stück aus dem alten Bild `alt1` ein."""
    m = np.asarray(Image.fromarray(((gebiet > 0) * 255).astype(np.uint8)).resize(umgebung.size, Image.BOX)) > 0
    u, a = np.asarray(umgebung, np.float32), np.asarray(alt1, np.float32)
    klein = np.asarray(bild2.resize(umgebung.size, Image.LANCZOS), np.float32)
    neu = klein + tonfeld(u - klein, (~m).astype(np.float32))
    # nur echte Bildteile zählen als Rand, nicht der Bildrand selbst
    t = np.clip(ndimage.distance_transform_edt(np.pad(m, 1, mode="edge"))[1:-1, 1:-1] / auslauf, 0, 1)[..., None]
    aus = np.where(m[..., None], a * (1 - t) + neu * t, u)
    return Image.fromarray(aus.clip(0, 255).round().astype(np.uint8))


def liefern(schluessel: str) -> None:
    alle = {n: s for n, s in STELLEN.items() if s.schluessel == schluessel and s.seed is not None and not s.enthalten}
    vor1, bild2 = vorlage(schluessel, 1), vorlage(schluessel, 2)
    gesamt = np.zeros((bild2.height, bild2.width), np.float32)
    laeufe = []
    for name, s in alle.items():
        o = ORDNER / name
        bild2, masse = einsetzen(s, bild2, Image.open(o / f"s{s.seed}.png"), Image.open(o / "ref.png"))
        x0, y0, x1, y1 = _mal(s.ausschnitt, 2)
        gesamt[y0:y1, x0:x1] = np.maximum(gesamt[y0:y1, x0:x1], maske(s) > 0)
        laeufe.append({**json.loads((o / f"s{s.seed}.json").read_text()), "umriss": s.umriss, **masse})
    frueher = [s for s in STELLEN.values() if s.schluessel == schluessel and s.enthalten]
    if frueher and schluessel not in ZWEITER_DURCHGANG:         # ihr 1×-Stück stand noch hart und ungetönt im Bild
        schon = np.zeros_like(gesamt)
        for s in frueher:
            x0, y0, x1, y1 = _mal(s.ausschnitt, 2)
            schon[y0:y1, x0:x1] = np.maximum(schon[y0:y1, x0:x1], maske(s) > 0)
        vor1 = einfach_binden(vorlage(schluessel, 1, VORHER), vor1, vorlage(schluessel, 2), schon)
    bild1 = einfach_binden(vor1, vor1, bild2, gesamt) if gesamt.any() else vor1.copy()
    for s in alle.values():
        if s.je_groesse and s.vorarbeit:
            gross = vor1.resize(bild2.size, Image.LANCZOS)
            eigen, _ = einsetzen(s, gross, s.vorarbeit(gross.crop(_mal(s.ausschnitt, 2))))
            x0, y0, x1, y1 = s.ausschnitt
            m = Image.fromarray(((maske(s) > 0) * 255).astype(np.uint8)).resize((x1 - x0, y1 - y0), Image.BOX)
            bild1.paste(vor1.crop(s.ausschnitt), (x0, y0))
            bild1.paste(eigen.resize(vor1.size, Image.LANCZOS).crop(s.ausschnitt), (x0, y0), m)
    if schluessel in EINFACH_AUS_DOPPELT:
        bild1 = einfach_aus_doppelt(vor1, vorlage(schluessel, 2), bild2)
    if schluessel in HIMMEL_BEHALTEN:
        bild1, bild2 = (himmel_behalten(v, b, gesamt) for v, b in ((vor1, bild1), (vorlage(schluessel, 2), bild2)))
    ziel = WURZEL / BILDER / f"{schluessel}.webp"
    bild1.save(ziel, quality=GUETE[1], method=6)
    if (alle or schluessel in RAENDER) and not nur_einfach(schluessel):            # sonst ist 2× unverändert
        bild2.save(ziel.with_name(f"{ziel.stem}@2x.webp"), quality=GUETE[2], method=6)
    herkunft = json.loads(ziel.with_suffix(".herkunft.json").read_text())
    laeufe = [e for e in herkunft.get("ausgebessert", {}).get("stellen", []) if e["stelle"] in STELLEN and STELLEN[e["stelle"]].enthalten] + laeufe
    herkunft_schreiben(ziel, {**herkunft, "ausgebessert": {"werkzeug": WERKZEUG, "vorlage_revision": NEU_GEMALT.get(schluessel, VORHER),
                                                          "geliefert": time.strftime("%Y-%m-%d"), "stellen": laeufe,
                                                          **({"raender": RAENDER[schluessel]} if schluessel in RAENDER else {})}})
    print(f"{schluessel}: {', '.join(alle)}")


def main() -> None:
    befehl, *rest = [a for a in sys.argv[1:] if not a.startswith("--")] or [""]
    seeds = [int(x) for x in next((a.split("=", 1)[1] for a in sys.argv if a.startswith("--seeds=")), "1,2,3,4").split(",")]
    if befehl == "erzeugen":
        for n in auswahl(rest, list(STELLEN)):
            erzeugen(n, seeds)
            bogen(n)
    elif befehl == "bogen":
        for n in auswahl(rest, list(STELLEN)):
            bogen(n)
    elif befehl == "liefern":
        gewaehlt = list(dict.fromkeys([*(s.schluessel for s in STELLEN.values() if s.seed is not None), *RAENDER]))
        for k in auswahl(rest, gewaehlt):
            liefern(k)
        subprocess.run([sys.executable, "-I", str(WURZEL / "packages/app/werkzeuge/raumbilder.py")], check=True)
    else:
        raise SystemExit(__doc__)


if __name__ == "__main__":
    main()
