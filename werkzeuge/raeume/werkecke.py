"""Rechter Teil des Labors aus einem Guss (Auftraggeber 2026-12-26): eine durchgehende Rückwand mit senkrechtem Pfosten, dazu Werkbank und
Esse mit Rauchfang und Schornstein als **ein** Bildteil.

Vorher waren es drei getrennt gemalte Bilder: Der Rauchfang gehörte zur Wand, die Esse zum Bildteil darunter; sie trafen sich nie. Jetzt zeigt
die Wand nichts, solange die Werkbank nicht gebaut ist, und das Bildteil bringt den Schornstein bis zum Balken mit.

Grundlage je Stufe (`STUFEN`), alle im selben Ausschnitt des Panoramas (`AB`, `breite`; gemessen):
- `leer`: der Raum ohne Werkbank, `voll`: derselbe Raum mit Werkbank und Esse.
- Hat eine Stufe kein eigenes `voll`, kommt die Esse der Stufe 1 hinein: Fußlinie und Balken werden aufeinandergezogen.

1. Links bleibt das alte Laborbild. Der Schnitt läuft zwischen Fenster und Pfosten dort, wo beide Bilder am besten übereinstimmen; der Ton des
   neuen Teils wird am Schnitt angeglichen und läuft nach rechts aus.
2. Pfosten: Schiefstand herausgerechnet (`pfosten`: Kanten oben und unten im Bildausschnitt).
3. Das Bildteil ist der Unterschied von `voll` und `leer` mit weichem Rand, also samt seiner Schatten auf Wand und Boden.

    python3 -I werkzeuge/raeume/werkecke.py erzeugen 3 [--seeds=1,2,3,4]   # leere Ecke des Turmlabors (Bildserver)
    python3 -I werkzeuge/raeume/werkecke.py bogen <stufe> …      # probebilder/werkecke-<stufe>.jpg: vorher, leer, mit Werkbank
    python3 -I werkzeuge/raeume/werkecke.py liefern <stufe> …    # labor-, werkecke- und werkbank-Bilder in 1× und 2×

`liefern` nennt am Ende den Anker `werkbank` für `packages/app/src/raeume/daten/labor.ts`. Ausgang ist der Git-Stand `VORHER`; ein zweiter Lauf
setzt deshalb nicht doppelt ein.
"""

from __future__ import annotations

import json
import subprocess
import sys
import time
from dataclasses import dataclass
from io import BytesIO
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

HIER = Path(__file__).resolve().parent
sys.path.insert(0, str(HIER))
from bausteine import PAPIER, PROBEBILDER, WURZEL, herkunft_schreiben  # noqa: E402

BILDER = Path("packages/app/src/raeume/bilder/labor")
EINGANG = WURZEL / "input/werkecke-2026-12-26"
WERKZEUG = "werkzeuge/raeume/werkecke.py"
VORHER = "b94f9b85"
F = 2                                   # gerechnet wird in der 2×-Fassung
STOSS = 1944                            # Bild-x (1×), an dem die Kachel `werkecke` anschließt
BREITE, HOEHE = 2644, 900               # Laborbild bis zum Stoß und Werkecke
AB = 1300                               # Bild-x (1×), an dem die Vorlagen beginnen
WELT = 344                              # linke Seitenreserve: Welt-x = Bild-x − WELT


@dataclass(frozen=True)
class Stufe:
    leer: Path
    schnitt: tuple[int, int]                    # Bild-x (1×), zwischen denen der Schnitt zum alten Bild läuft
    boden: float                                # Bild-y (1×), an dem der Boden an die Rückwand stößt
    voll: Path | None = None                    # eigenes Bild mit Werkbank; sonst kommt die Esse der Stufe 1 hinein
    esse_x: float = 0                           # Bild-x (1×) der linken Kante der Werkbank
    breite: float = 1348                        # so viele Bildpixel (1×) deckt die Vorlage ab `AB`
    mass: float = 1                             # Größe der Esse gegen Stufe 1
    # Pfosten geradeziehen: Kanten links und rechts bei y = 61 und y = 560 (1×), Soll links und rechts, Auslauf links und rechts
    pfosten: tuple[tuple[float, float], tuple[float, float], tuple[float, float], tuple[float, float]] | None = None


STUFEN: dict[int, Stufe] = {
    1: Stufe(EINGANG / "leer-1.jpg", (1599, 1614), 602, voll=EINGANG / "esse-1.jpg", esse_x=2031,
             pfosten=((1831.1, 1815.8), (1891.1, 1873.5), (1824, 1883), (1801, 1909))),
    2: Stufe(EINGANG / "leer-2.jpg", (1578, 1600), 623.5, voll=EINGANG / "esse-2.jpg",
             pfosten=((1834.9, 1818.9), (1899.4, 1882.1), (1827, 1891), (1802, 1924))),
    3: Stufe(PAPIER / "werkecke/leer-3-s4.png", (1764, 1800), 731, esse_x=2068, breite=1344, mass=0.9),
}

# Werkbank mit Esse in `voll` der Stufe 1, Bildpixel (1×). Alles innerhalb gehört zum Bildteil, auch Wand und Boden zwischen den Beinen;
# außerhalb zählt nur der Schatten (Verhältnis `voll` zu `leer`).
_U = ((122, 663), (239, 660), (219, 656), (240, 627), (311, 625), (317, 644), (306, 660), (405, 661), (405, 655), (452, 648), (471, 664),
      (470, 505), (463, 499), (464, 474), (478, 470), (566, 337), (570, 53), (765, 53), (763, 337), (868, 458), (890, 486), (890, 516),
      (879, 519), (879, 680), (921, 690), (920, 718), (912, 721), (907, 757), (924, 800), (923, 836), (903, 874), (904, 968), (812, 968),
      (654, 975), (553, 975), (548, 973), (499, 973), (490, 962), (270, 968), (268, 981), (220, 981), (218, 960), (188, 932), (148, 932), (146, 712), (124, 700))
UMRISS = tuple((1950 + x / 1.5, y / 1.5) for x, y in _U)
ESSE_LINKS, ESSE_BODEN = 2031.0, 602.0          # Bezugspunkte des Umrisses: Kante der Werkbank, Boden an der Wand
SCHLOT = (35.5, 224.7)                          # gerades Stück des Schornsteins: Balken bis Haube
LAGE = 42.6 / 2                                 # Höhe einer Ziegellage; zwei Lagen ergeben das Muster
AUSLAUF = 34                                    # so weit (1×) reichen die Schatten um den Umriss


def alt(name: str, zusatz: str = "@2x") -> Image.Image:
    roh = subprocess.run(["git", "show", f"{VORHER}:{BILDER}/{name}{zusatz}.webp"], cwd=WURZEL, check=True, capture_output=True).stdout
    return Image.open(BytesIO(roh))


def panorama(stufe: int, f: int = F) -> np.ndarray:
    im = Image.new("RGB", (BREITE * f, HOEHE * f))
    z = "@2x" if f == 2 else ""
    im.paste(alt(f"labor-{stufe}", z).convert("RGB").crop((0, 0, STOSS * f, HOEHE * f)), (0, 0))
    im.paste(alt(f"werkecke-{stufe}", z).convert("RGB"), (STOSS * f, 0))
    return np.asarray(im, np.float32)


def im_panorama(pfad: Path, breite: float = 1348) -> np.ndarray:
    """Vorlage in 2×-Pixeln des Panoramas; links von `AB` leer."""
    im = Image.open(pfad).convert("RGB")
    b = round(breite * F)
    im = np.asarray(im.resize((b, round(b * im.height / im.width)), Image.LANCZOS), np.float32)
    im = np.pad(im, ((0, max(0, HOEHE * F - im.shape[0])), (0, 0), (0, 0)), mode="reflect")[:HOEHE * F]
    aus = np.zeros((HOEHE * F, BREITE * F, 3), np.float32)
    n = min(b, BREITE * F - AB * F)
    aus[:, AB * F:AB * F + n] = im[:, :n]
    return aus


def geradeziehen(bild: np.ndarray, s: Stufe) -> np.ndarray:
    if s.pfosten is None:
        return bild
    (lo, lu), (ro, ru), (l, r), (za, zb) = s.pfosten
    ys, xs = np.mgrid[0:bild.shape[0], int(za * F):int(zb * F)].astype(np.float32)
    y, x = ys / F, xs / F
    ist_l, ist_r = (np.interp(y, (0, 61, 560, 640), (o, o, u, u)) for o, u in ((lo, lu), (ro, ru)))
    q = np.where(x < l, za + (x - za) / (l - za) * (ist_l - za),
                 np.where(x < r, ist_l + (x - l) / (r - l) * (ist_r - ist_l), ist_r + (x - r) / (zb - r) * (zb - ist_r)))
    # unter dem Pfosten ist Boden: dort läuft die Verschiebung aus
    g = np.clip((y - 640) / 60, 0, 1)
    q = q * (1 - g) + x * g
    aus = bild.copy()
    for k in range(3):
        aus[:, int(za * F):int(zb * F), k] = ndimage.map_coordinates(bild[..., k], (ys, q * F), order=3, mode="nearest")
    return aus.clip(0, 255)


def anschliessen(links: np.ndarray, neu: np.ndarray, von: int, bis: int) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Altes Bild links, neues rechts: Schnitt des kleinsten Unterschieds, Ton des neuen am Schnitt angeglichen."""
    a, b = von * F, bis * F
    d = ndimage.gaussian_filter(np.abs(links[:, a:b] - neu[:, a:b]).mean(-1), 1.5) + 0.5
    summe = d.copy()
    for y in range(1, len(d)):
        summe[y] += ndimage.minimum_filter1d(summe[y - 1], 3, mode="nearest")
    weg = np.zeros(len(d), int)
    weg[-1] = int(summe[-1].argmin())
    for y in range(len(d) - 2, -1, -1):
        u = max(0, weg[y + 1] - 1)
        weg[y] = u + int(summe[y, u:weg[y + 1] + 2].argmin())
    x = np.arange(links.shape[1])[None] - (a + weg)[:, None]
    w = np.clip(x / 8 + 0.5, 0, 1).astype(np.float32)
    band = ((np.abs(x) < 50) & (neu.sum(-1) > 0)).astype(np.float32)
    ton = ((links - neu) * band[..., None]).sum(1) / np.maximum(band.sum(1), 1)[:, None]
    ton = ndimage.gaussian_filter1d(ton, 24, axis=0)[:, None]
    ton = ton * np.exp(-np.maximum(x, 0) / 400)[..., None]
    return links * (1 - w[..., None]) + (neu + ton) * w[..., None], w, ton


def umriss() -> np.ndarray:
    im = Image.new("L", (BREITE * F, HOEHE * F))
    ImageDraw.Draw(im).polygon([(x * F, y * F) for x, y in UMRISS], fill=255)
    return ndimage.gaussian_filter(np.asarray(im, np.float32) / 255, 0.8)


def esse(s: Stufe, y_fuss: float) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Farbe, Deckung und Schatten (Faktor) der Esse aus Stufe 1 in den Maßen dieser Stufe, im Panorama."""
    eins = STUFEN[1]
    leer, voll = im_panorama(eins.leer), im_panorama(eins.voll)
    deckt = umriss()
    # Schatten nur als Helligkeit; auf dem Boden weich, sonst wandern die Dielen der Stufe 1 mit, und links der Werkbank keiner (Schränkchen)
    v, l = voll.mean(-1), leer.mean(-1)
    fein, weich = ((ndimage.gaussian_filter(v, k) + 6) / (ndimage.gaussian_filter(l, k) + 6) for k in (1.5, 9))
    ys = np.arange(HOEHE * F)[:, None] / F
    schatten = np.where(ys > 566, np.minimum(weich, 1), fein)
    schatten[:, :round((ESSE_LINKS - 1) * F)] = 1
    schatten[440 * F:, :2049 * F] = 1       # unter der Platte steht in Stufe 1 noch das Schränkchen
    x0, x1 = 1990 * F, 2640 * F
    schicht = np.dstack([voll, deckt, schatten])[:, x0:x1]
    oben, unten = (round(v * F) for v in SCHLOT)
    # Schornstein: senkrecht stellen, dann so viele Lagen einschieben, dass er von der Haube bis zum Balken reicht
    haube = y_fuss - (ESSE_BODEN - SCHLOT[1]) * s.mass
    fehlt = (haube - SCHLOT[0]) / s.mass - (SCHLOT[1] - SCHLOT[0])
    paare = round(fehlt / (2 * LAGE))
    stueck = schicht[oben:unten].copy()
    if paare:
        for y in range(len(stueck)):
            stueck[y] = ndimage.shift(stueck[y], (-3.2 * F / 1.5 * (1 - y / len(stueck)), 0), order=1, mode="nearest")
    teile, rest = [stueck], paare
    while rest > 0:
        n = min(rest, 4)
        teile.append(stueck[len(stueck) - round(2 * LAGE * n * F):])
        rest -= n
    schlot = np.concatenate(teile)
    breite = round((x1 - x0) * s.mass)
    masse = lambda q, h: np.dstack([np.asarray(Image.fromarray(q[..., k]).resize((breite, h), Image.LANCZOS)) for k in range(q.shape[2])])  # noqa: E731
    yo, yh = round(SCHLOT[0] * F), round(haube * F)
    ganz = np.concatenate([masse(schlot, yh - yo), masse(schicht[unten:], round((HOEHE * F - unten) * s.mass))])
    aus = np.zeros((HOEHE * F, BREITE * F, 5), np.float32)
    aus[..., 4] = 1
    xl = round((s.esse_x - (ESSE_LINKS - x0 / F) * s.mass) * F)
    h, b = min(len(ganz), HOEHE * F - yo), min(breite, BREITE * F - xl)
    aus[yo:yo + h, xl:xl + b] = ganz[:h, :b]
    return aus[..., :3], aus[..., 3].clip(0, 1), aus[..., 4]


def bauen(stufe: int) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """Raum ohne und mit Werkbank (2×-Panorama), Deckung des Bildteils, Anteil des neuen Bilds."""
    s = STUFEN[stufe]
    links, leer = panorama(stufe), im_panorama(s.leer, s.breite)
    if s.voll is not None:
        # Die Fassung mit Werkbank ist höher aufgelöst: Links der Werkbank und vorn auf dem Boden gilt sie auch für den leeren Raum. Rechts bis
        # zum Bildrand liegt ihr Schatten auf der Wand, dort gilt `leer`, im Ton angeglichen.
        voll = im_panorama(s.voll, s.breite)
        ys, xs = np.mgrid[0:HOEHE * F, 0:BREITE * F].astype(np.float32) / F
        gebiet = np.clip((xs - 2004) / 14, 0, 1) * np.clip((716 - ys) / 24, 0, 1)
        fern = (gebiet == 0).astype(np.float32)[..., None]
        ton = ndimage.gaussian_filter((voll - leer) * fern, (60, 60, 0)) / np.maximum(ndimage.gaussian_filter(fern, (60, 60, 0)), 1e-3)
        ton *= np.clip(ndimage.gaussian_filter(fern, (60, 60, 0)) * 4, 0, 1)
        leer = (leer + ton) * gebiet[..., None] + voll * (1 - gebiet[..., None])
    leer, w, ton = anschliessen(links, geradeziehen(leer, s), *s.schnitt)
    if s.voll is not None:
        bildteil = np.clip((xs - 1998) / 5, 0, 1) * np.clip((722 - ys) / 5, 0, 1) * np.clip((ys - 27) / 3, 0, 1)
        mit = voll + ton
    else:
        farbe, deckt, schatten = esse(s, s.boden)
        abstand = ndimage.distance_transform_edt(deckt < 0.5) / F
        weich = np.clip((AUSLAUF - abstand) / 14, 0, 1)
        bildteil = np.clip((AUSLAUF + 20 - abstand) / 6, 0, 1)
        wand = leer * (1 + (schatten.clip(0.25, 1.06) - 1) * weich)[..., None]
        mit = wand * (1 - deckt[..., None]) + farbe * deckt[..., None]
    mit = leer * (1 - bildteil[..., None]) + mit * bildteil[..., None]
    return leer.clip(0, 255), mit.clip(0, 255), bildteil, w


def bogen(stufe: int) -> None:
    leer, mit, _, _ = bauen(stufe)
    PROBEBILDER.mkdir(parents=True, exist_ok=True)
    teile = [x[:, 1100 * F:].round().astype(np.uint8) for x in (panorama(stufe), leer, mit)]
    ziel = PROBEBILDER / f"werkecke-{stufe}.jpg"
    Image.fromarray(np.vstack(teile)).save(ziel, quality=92)
    print(ziel)


LEER_PROMPT = (
    "Edit the attached picture of a laboratory room. Remove the dark brick chimney hood on the right completely: the right half of the room is "
    "only one plain, empty, flat cream plaster wall with fine soft hatching, in exactly the same warm cream tone as the wall between the wooden "
    "post and the framed picture, without any seam or change of colour. Along the bottom of the back wall runs one thin wooden skirting board, one "
    "continuous horizontal line at the same height from the post to the right edge. The horizontal ceiling beam at the top runs straight and level "
    "to the right edge. The whole floor is one even surface of long floorboards in the same warm brown tone and brightness from the left edge to "
    "the right edge, without any bright area, diagonal edge or change of tone. Keep everything else exactly unchanged, at exactly the same position "
    "and size: windows, balustrade, bookshelves, long table, rug, post, small cabinet with its bottles, framed plant picture. Same hand-coloured pen "
    "drawing: warm brown ink outlines, fine hatching, transparent watercolour. No people, no lettering, no new objects.")


def erzeugen(stufe: int, seeds: list[int]) -> None:
    """Leere Ecke aus dem alten Raumbild (nur Stufe 3; für 1 und 2 liegen `leer`-Bilder von Nano Banana vor)."""
    if stufe != 3:
        raise SystemExit("nur für Stufe 3 vorgesehen")
    sys.path.insert(0, str(HIER.parent / "comfyui"))
    import qwen  # noqa: PLC0415
    ordner = STUFEN[stufe].leer.parent
    ordner.mkdir(parents=True, exist_ok=True)
    alt_ = Image.fromarray(panorama(stufe)[:1792, AB * F:].astype(np.uint8))
    x = np.asarray(alt_.resize((1536, 1024), Image.LANCZOS), np.float32).copy()
    # Der Boden war rechts deutlich heller: vorab im Groben angleichen, sonst übernimmt das Modell die Kante quer durch die Dielen
    boden = x[842:].copy()
    soll = ndimage.gaussian_filter1d(boden[:, 560:700].mean(1), 12, axis=0)[:, None]
    rechts = np.clip((np.arange(1536) - 640) / 80, 0, 1)[None, :, None]
    x[842:] = boden * (1 + (soll / ndimage.gaussian_filter(boden, (12, 40, 0), mode="nearest") - 1) * rechts)
    vorlage = ordner / f"leer-{stufe}-vorlage.png"
    Image.fromarray(x.clip(0, 255).astype(np.uint8)).save(vorlage)
    for seed in seeds:
        dauer = qwen.erzeugen(LEER_PROMPT, ordner / f"leer-{stufe}-s{seed}.png", breite=1536, hoehe=1024, seed=seed, referenzen=[vorlage])
        print(f"leer-{stufe} s{seed}: {dauer:.0f} s", flush=True)


def liefern(stufe: int) -> None:
    import insitu  # noqa: PLC0415
    s = STUFEN[stufe]
    leer, mit, deckt, w = bauen(stufe)
    klein = lambda x: np.asarray(Image.fromarray(x.round().astype(np.uint8)).resize((BREITE, HOEHE), Image.LANCZOS), np.float32)  # noqa: E731
    anteil = np.asarray(Image.fromarray((w * 255).astype(np.uint8)).resize((BREITE, HOEHE), Image.BOX), np.float32)[..., None] / 255
    einfach = panorama(stufe, 1) * (1 - anteil) + klein(leer) * anteil      # links bleibt auch die 1×-Fassung, wie sie war
    ys, xs = np.where(deckt > 0.02)
    x0, y0, x1, y1 = xs.min() // F * F, ys.min() // F * F, -(-(xs.max() + 1) // F) * F, -(-(ys.max() + 1) // F) * F
    teil = Image.fromarray(np.dstack([mit, deckt * 255])[y0:y1, x0:x1].round().astype(np.uint8))
    kasten = [int(v) // F for v in (x0, y0, x1, y1)]        # Lage im Raumbild (1×), abgeglichen in expedition.test.ts
    herkunft = {"werkzeug": WERKZEUG, "vorlage_revision": VORHER, "leer": s.leer.name, "mit_werkbank": (s.voll or STUFEN[1].voll).name,
                "modell": {1: "Nano Banana 3", 2: "Nano Banana 3", 3: "leer: Qwen-Image 2.1 Turbo, Werkbank: Nano Banana 3"}[stufe],
                **({"prompt_leer": LEER_PROMPT, "seed_leer": int(s.leer.stem.rpartition("-s")[2])} if stufe == 3 else {}),
                "geliefert": time.strftime("%Y-%m-%d")}
    for f, bild, zusatz, guete in ((1, einfach, "", 82), (2, leer, "@2x", 76)):
        im = Image.fromarray(bild.round().astype(np.uint8))
        im.crop((0, 0, 2288 * f, HOEHE * f)).save(WURZEL / BILDER / f"labor-{stufe}{zusatz}.webp", quality=guete, method=6)
        im.crop((STOSS * f, 0, BREITE * f, HOEHE * f)).save(WURZEL / BILDER / f"werkecke-{stufe}{zusatz}.webp", quality=guete, method=6)
        t = teil if f == 2 else teil.convert("RGBa").resize((teil.width // 2, teil.height // 2), Image.LANCZOS).convert("RGBA")
        t.save(WURZEL / BILDER / f"werkbank-{stufe}{zusatz}.webp", quality=88 if f == 1 else 80, alpha_quality=95, method=6)
    raum = WURZEL / BILDER / f"labor-{stufe}.webp"
    herkunft_schreiben(raum, {**json.loads(raum.with_suffix(".herkunft.json").read_text()), "rechter_teil": herkunft})
    for name, art in ((f"werkecke-{stufe}", "hintergrund"), (f"werkbank-{stufe}", "insitu-ausschnitt")):
        herkunft_schreiben(WURZEL / BILDER / f"{name}.webp", {"art": art, "schluessel": f"labor/{name}", "stil": "papier-federaquarell", **herkunft,
                                                            **({"bbox_buehne": kasten} if name.startswith("werkbank") else {})})
    schluessel = [f"labor/{n}-{stufe}" for n in ("labor", "werkecke", "werkbank")]
    insitu._manifest_eintraege(schluessel, {}, {k: f"{WERKZEUG}: {k}" for k in schluessel})
    # Fußpunkt fest unten Mitte: Der Bildteil ist ein Ausschnitt des Raums, gemessen läge er mal am Tischbein, mal am Ofen
    manifest = json.loads(insitu.APP_MANIFEST.read_text())
    manifest[schluessel[2]]["fuss"] = [0.5, 1.0]
    insitu.APP_MANIFEST.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n")
    links, oben, rechts, unten = kasten
    print(f"{stufe}: {{ x: {(links + rechts) / 2 - WELT:g}, y: {unten}, b: {rechts - links}, h: {unten - oben} }},")


def main() -> None:
    stufen = [int(a) for a in sys.argv[2:] if not a.startswith("--")]
    if not stufen or sys.argv[1] not in ("erzeugen", "bogen", "liefern"):
        raise SystemExit(__doc__)
    seeds = next((a.split("=")[1] for a in sys.argv if a.startswith("--seeds=")), "1,2,3,4")
    for stufe in stufen:
        if sys.argv[1] == "erzeugen":
            erzeugen(stufe, [int(x) for x in seeds.split(",")])
        else:
            {"bogen": bogen, "liefern": liefern}[sys.argv[1]](stufe)


if __name__ == "__main__":
    main()
