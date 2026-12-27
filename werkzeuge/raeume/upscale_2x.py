"""2×-Hochskalierung (1800 px Höhe) der 900-px-Raumhintergründe für 4K/HiDPI (D5, 2026-12-06).

Verfahren:
- Jedes 900-px-Hintergrundbild aus `packages/app/src/raeume/bilder/manifest.json` wird in überlappende Kacheln
  (ca. 800 × 550 px → 2× = 1600 × 1100 px, genau im Sweet Spot von Qwen-Image 2.1 Turbo) zerlegt.
- Jede Kachel wird per `qwen.erzeugen` (Edit-Modus) auf 2× verfeinert (scharfe Federstriche, Schraffur und
  Papierstruktur bei 100 % identischer Geometrie) und auf die 2×-Lanczos-Vorlage gerichtet. Im Überlappungsbereich
  läuft ein Schnitt; am Schnitt werden beide Kacheln aufeinander gezogen (`fuegen`), sonst springen dort alle Linien
  um 1 bis 3 px.
- Ergebnis liegt als `<schlüssel>@2x.webp` (WebP q76) neben dem 1×-Bild; `raumbilder.py` trägt es als
  `zweiX`-Feld am Basis-Eintrag im Manifest ein. Rohkacheln bleiben unter `werkzeuge/raeume/roh/papier/upscale2x/`
  (nicht versioniert) und werden bei erneutem Lauf übersprungen (wiederaufsetzbar).

Aufruf:
    python3 -I werkzeuge/raeume/upscale_2x.py [muster …] [--guete=76]
    python3 -I werkzeuge/raeume/upscale_2x.py --schnitte [muster …]   # nur die Kachelschnitte fertiger Bilder schließen

`--schnitte` rechnet mit den vorhandenen Rohkacheln, ohne Modell. Was nach dem Hochrechnen geändert wurde (`nachbessern.py`,
`ausbessern.py`, `naehte.py` …), bleibt stehen.

Außer den Raumhintergründen gelten die Muster in `WEITERE` (Minispiel-Kulissen, große freigestellte Objekte). Freigestelltes
wird vor dem Verfeinern über seine eigenen Randfarben hinaus gefüllt; der Alphakanal ist der doppelt vergrößerte alte, der
Umriss bleibt also gleich.
"""

from __future__ import annotations

import fnmatch
import json
import subprocess
import sys
import time
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

HIER = Path(__file__).resolve().parent
sys.path.insert(0, str(HIER))
sys.path.insert(0, str(HIER.parent / "comfyui"))
from bausteine import PAPIER, WURZEL  # noqa: E402
import abschnitte  # noqa: E402
import ausbessern  # noqa: E402
import qwen  # noqa: E402
import richten  # noqa: E402

APP_BILDER = WURZEL / "packages" / "app" / "src" / "raeume" / "bilder"
MANIFEST = APP_BILDER / "manifest.json"
ROH = PAPIER / "upscale2x"

# Bilder außer den 900 px hohen Raumhintergründen, die eine doppelte Auflösung bekommen
WEITERE = ("minispiele/kulisse-*", "labor/werkbank-[123]", "trainingsplatz/*-[12]")

AUSLAUF = 140    # px in 2×: so weit neben einem Schnitt läuft das Zurechtziehen aus
TON_SIGMA = 12   # px in 2×: gröbere Töne kommen aus dem 1×-Bild

PROMPT = (
    "Upscale and refine this exact hand-coloured pen-and-watercolour drawing to crisp high resolution. "
    "Keep every single object, line, wood grain, wall edge, foliage, roof tile, proportion, colour, tone and shadow "
    "100% identical in the exact same position. Only sharpen the warm brown ink lines, fine parallel hatching "
    "and subtle cream paper watercolour texture so it looks razor-sharp at 2x resolution. Add nothing new, "
    "change nothing, keep brightness and colour identical, no text, no letters."
)


def _spalten(breite: int, kachel: int = 800, ueberlapp: int = 160) -> list[tuple[int, int]]:
    if breite <= kachel:
        return [(0, breite)]
    schritt = kachel - ueberlapp
    xs = list(range(0, breite - kachel, schritt))
    if not xs or xs[-1] + kachel < breite:
        xs.append(breite - kachel)
    return [(x, x + kachel) for x in xs]


def _zeilen(hoehe: int) -> list[tuple[int, int]]:
    # 900 px in 2 überlappende Reihen (0..550 und 350..900 -> 200 px Überlappung, 2x = 1100 px)
    if hoehe <= 560:
        return [(0, hoehe)]
    if hoehe <= 900:
        return [(0, 550), (hoehe - 550, hoehe)]
    mitte = (hoehe - 550) // 2
    return [(0, 550), (mitte, mitte + 550), (hoehe - 550, hoehe)]


def _randfarben(im: Image.Image) -> Image.Image:
    """Freigestelltes Bild deckend: Durchsichtige Pixel bekommen die Farbe des nächsten deckenden."""
    a = np.asarray(im)
    naechste = ndimage.distance_transform_edt(a[..., 3] < 200, return_distances=False, return_indices=True)
    return Image.fromarray(a[..., :3][tuple(naechste)])


def _versatz(a: np.ndarray, b: np.ndarray) -> tuple[int, int]:
    fa, fb = np.fft.fft2(a - a.mean()), np.fft.fft2(b - b.mean())
    r = fa * np.conj(fb)
    korr = np.abs(np.fft.ifft2(r / (np.abs(r) + 1e-9)))
    dy, dx = np.unravel_index(np.argmax(korr), korr.shape)
    h, w = a.shape
    dy = dy - h if dy > h // 2 else dy
    dx = dx - w if dx > w // 2 else dx
    # Nur kleine Korrekturen (<= 16 px) zulassen
    return (dy if abs(dy) <= 16 else 0), (dx if abs(dx) <= 16 else 0)


def _gewicht(h: int, w: int, rand_x: int, rand_y: int, links: bool, rechts: bool, oben: bool, unten: bool) -> np.ndarray:
    gx = np.ones(w, np.float32)
    gy = np.ones(h, np.float32)
    if not links and rand_x > 0:
        gx[:rand_x] = np.linspace(0.0, 1.0, rand_x)
    if not rechts and rand_x > 0:
        gx[-rand_x:] = np.linspace(1.0, 0.0, rand_x)
    if not oben and rand_y > 0:
        gy[:rand_y] = np.linspace(0.0, 1.0, rand_y)
    if not unten and rand_y > 0:
        gy[-rand_y:] = np.linspace(1.0, 0.0, rand_y)
    return gy[:, None] * gx[None, :]


def _kachel_upscale(quelle: Image.Image, roh_ordner: Path, name: str) -> Image.Image:
    inp = roh_ordner / f"{name}-in.png"
    out = roh_ordner / f"{name}-2x.png"
    # Rohkacheln eines inzwischen geänderten Bilds gelten nicht mehr
    if not out.exists() or not inp.exists() or np.any(np.asarray(Image.open(inp).convert("RGB")) != np.asarray(quelle)):
        quelle.save(inp)
        b2 = (quelle.width * 2 + 15) // 16 * 16
        h2 = (quelle.height * 2 + 15) // 16 * 16
        for versuch in range(4):
            try:
                qwen.erzeugen(PROMPT, out, breite=b2, hoehe=h2, seed=3, turbo=True, referenzen=[inp])
                break
            except Exception as err:  # noqa: BLE001
                print(f"  {name}: Versuch {versuch + 1}: {err}", flush=True)
                time.sleep(10)
        else:
            raise SystemExit(f"Abbruch bei {name}")
    return Image.open(out).convert("RGB").resize((quelle.width * 2, quelle.height * 2), Image.LANCZOS)


def _kachel_richten(ref2: Image.Image, k2: Image.Image, ton: str = "oertlich") -> np.ndarray:
    """Affiner Ausgleich gegen die 2×-Vorlage (wie umzeichnen.py/abschnitte.py), Rückfall auf Phasenkorrelation. `ton="mittel"` ist
    der Stand vor dem 24.12.2026; `--schnitte` braucht ihn, um den Schnittweg älterer Bilder nachzurechnen."""
    try:
        gerichtet, _ = richten.richten(ref2, k2)
        k2_a = np.asarray(gerichtet.convert("RGB"), np.float32)
    except Exception:  # noqa: BLE001
        grau = lambda x: np.asarray(x.convert("L"), np.float32)  # noqa: E731
        dy, dx = _versatz(grau(ref2), grau(k2))
        k2_a = ndimage.shift(np.asarray(k2, np.float32), (dy, dx, 0), order=1, mode="nearest")
    # Farbe und Helligkeit örtlich an ref2 binden: Nur die feinen Striche kommen vom Modell. Ein Ausgleich im Mittel der
    # Kachel ließ Tonstufen an den Grenzen im Himmel und hellte dunkle Kulissen auf.
    unterschied = np.asarray(ref2, np.float32) - k2_a
    if ton == "mittel":
        return np.clip(k2_a + unterschied.mean((0, 1)), 0, 255)
    return np.clip(k2_a + ndimage.gaussian_filter(unterschied, (TON_SIGMA, TON_SIGMA, 0)), 0, 255)


def fuegen(a: np.ndarray, b: np.ndarray, ov0: int, richten_: bool = True, fest: np.ndarray | None = None,
           nah: np.ndarray | None = None) -> np.ndarray:
    """Zwei Stücke nebeneinander setzen; `b` beginnt bei Spalte `ov0` von `a`, bis zum Ende von `a` zeigen beide dasselbe.

    Der Schnitt läuft, wo sie am wenigsten abweichen. Dort gehen beide Seiten je um den halben gemessenen Versatz aufeinander zu; bis
    `AUSLAUF` läuft das aus. `fest` (0–1, Breite des Ergebnisses): Hier darf nichts verschoben werden. In `nah`
    (gleich groß) wird eingetragen, wie nah der nächste Schnitt liegt (1 am Schnitt, 0 ab `AUSLAUF`)."""
    o = a.shape[1] - ov0
    w, _ = abschnitte.schnitt(a[:, ov0:], b[:, :o])
    breite = ov0 + b.shape[1]
    if richten_:
        vy, vx = ausbessern.versatzfeld(a[:, ov0:], b[:, :o], np.ones((a.shape[0], o), np.float32), sigma=10)
        s = np.clip(np.round((1 - w).sum(1)).astype(int), 0, o - 1)       # Spalte des Schnitts je Zeile
        zeile = np.arange(a.shape[0])
        xs = np.arange(breite, dtype=np.float32)[None, :]
        t = np.clip(1 - np.abs(xs - ov0 - ndimage.gaussian_filter1d(s.astype(np.float32), 3)[:, None]) / AUSLAUF, 0, 1)
        g = t * t * (3 - 2 * t) / 2
        if nah is not None:
            np.maximum(nah, t, out=nah)
        if fest is not None:
            g = g * (1 - fest)
        fy, fx = (ndimage.gaussian_filter1d(v[zeile, s], 3)[:, None] * g for v in (vy, vx))
        ys = zeile[:, None].astype(np.float32)

        def zieh(bild: np.ndarray, x0: int, zeichen: int) -> np.ndarray:
            stueck = slice(x0, x0 + bild.shape[1])
            wo = (ys + zeichen * fy[:, stueck], xs[:, stueck] - x0 + zeichen * fx[:, stueck])
            neu = np.stack([ndimage.map_coordinates(bild[..., k], wo, order=3, mode="nearest") for k in range(3)], -1)
            return np.where((g[:, stueck] > 0)[..., None], neu, bild)
        a, b = zieh(a, 0, -1), zieh(b, ov0, 1)
        w = ndimage.gaussian_filter1d(w, 2, axis=1)
    aus = np.empty((a.shape[0], breite, 3), np.float32)
    aus[:, :ov0] = a[:, :ov0]
    aus[:, ov0:ov0 + o] = a[:, ov0:] * (1 - w[..., None]) + b[:, :o] * w[..., None]
    aus[:, ov0 + o:] = b[:, o:]
    return aus


def zusammensetzen(kacheln: list[list[np.ndarray]], spalten: list[tuple[int, int]], zeilen: list[tuple[int, int]],
                   richten_: bool = True, fest: np.ndarray | None = None, nah: np.ndarray | None = None) -> np.ndarray:
    """Kacheln [Zeile][Spalte] in 2× erst zu Zeilen, dann (transponiert) zum Bild fügen."""
    bild: np.ndarray | None = None
    for (y0, y1), reihe in zip(zeilen, kacheln):
        z = reihe[0]
        for (x0, x1), k in zip(spalten[1:], reihe[1:]):
            teil = (slice(y0 * 2, y1 * 2), slice(0, x1 * 2))
            z = fuegen(z, k, x0 * 2, richten_, None if fest is None else fest[teil], None if nah is None else nah[teil])
        if bild is None:
            bild = z
        else:
            bild = fuegen(bild.transpose(1, 0, 2), z.transpose(1, 0, 2), y0 * 2, richten_,
                          None if fest is None else fest[:y1 * 2].T, None if nah is None else nah[:y1 * 2].T).transpose(1, 0, 2)
    assert bild is not None
    return bild


def einfach_nachziehen(pfad: Path, vorher: Image.Image, nachher: Image.Image) -> None:
    """Die Änderung an der 2×-Fassung auch in eine daraus entstandene 1×-Fassung übernehmen. An den Seiten nicht: Dort hat `naehte.py`
    der 1×-Fassung einen eigenen Streifen gegeben."""
    im = Image.open(pfad).convert("RGB")
    a, b = (np.asarray(x.resize(im.size, Image.LANCZOS), np.float32) for x in (vorher, nachher))
    x = np.arange(im.width) + 0.5
    w = np.clip((np.minimum(x, im.width - x) - 56) / 24, 0, 1)[None, :, None]
    neu = np.asarray(im, np.float32) + (b - a) * w
    Image.fromarray(neu.clip(0, 255).round().astype(np.uint8)).save(pfad, quality=ausbessern.GUETE[1], method=6)


def schnitte_schliessen(schluessel: str, datei: str, guete: int) -> str:
    """Kachelschnitte eines fertigen 2×-Bilds nachträglich schließen, ohne spätere Änderungen anzufassen."""
    ziel = (APP_BILDER / datei).with_name(Path(datei).stem + "@2x.webp")
    ordner = ROH / schluessel.replace("/", "__")
    if not ziel.exists() or not ordner.exists():
        return f"{schluessel}: keine 2×-Fassung oder keine Rohkacheln"
    geliefert = Image.open(ziel)
    if geliefert.mode != "RGB":
        return f"{schluessel}: freigestellt, übersprungen"
    jetzt = np.asarray(geliefert, np.float32)
    spalten, zeilen = _spalten(geliefert.width // 2), _zeilen(geliefert.height // 2)
    if len(spalten) * len(zeilen) == 1 or len(list(ordner.glob("r*-2x.png"))) != len(spalten) * len(zeilen):
        return f"{schluessel}: Rohkacheln passen nicht zur Größe ({len(spalten)} × {len(zeilen)})"
    # Geändert ist, wo die Linien nicht mehr übereinstimmen; ein anderer Ton allein zählt nicht (er wird übernommen)
    mittel = lambda q: ndimage.uniform_filter(q, 41)  # noqa: E731
    fein = lambda q: q.mean(-1) - ndimage.gaussian_filter(q.mean(-1), TON_SIGMA)  # noqa: E731
    d = fein(jetzt)
    dd = mittel(d * d)
    fassungen = []
    for art in ("mittel", "oertlich"):
        kacheln = []
        for r in range(len(zeilen)):
            reihe = []
            for c in range(len(spalten)):
                vor = Image.open(ordner / f"r{r}c{c}-in.png").convert("RGB")
                groesse = (vor.width * 2, vor.height * 2)
                gemalt = Image.open(ordner / f"r{r}c{c}-2x.png").convert("RGB").resize(groesse, Image.LANCZOS)
                reihe.append(_kachel_richten(vor.resize(groesse, Image.LANCZOS), gemalt, art))
            kacheln.append(reihe)
        k = fein(zusammensetzen(kacheln, spalten, zeilen, richten_=False))
        kk = mittel(k * k)
        anders = (dd + kk > 20) & (mittel(d * k) < 0.8 * np.sqrt((dd + 4) * (kk + 4)))
        fassungen.append((float(anders.mean()), art, kacheln, anders))
    _, art, kacheln, anders = min(fassungen, key=lambda f: f[0])
    fest = np.clip(ndimage.gaussian_filter(ndimage.binary_dilation(anders, iterations=16).astype(np.float32), 8), 0, 1)
    fest[anders] = 1
    nah = np.zeros(anders.shape, np.float32)
    neu = zusammensetzen(kacheln, spalten, zeilen, fest=fest, nah=nah)
    # Ton des gelieferten Bilds; am Schnitt selbst der des 1×-Bilds (dort gibt es keine Tonkante), grob ans gelieferte angeglichen
    frei = 1 - fest
    einfach = np.asarray(Image.open(APP_BILDER / datei).convert("RGB").resize(geliefert.size, Image.LANCZOS), np.float32)

    def ton(unterschied: np.ndarray, sigma: float) -> np.ndarray:
        g = ndimage.gaussian_filter(frei, sigma)[..., None]
        return ndimage.gaussian_filter(unterschied * frei[..., None], (sigma, sigma, 0)) / np.maximum(g, 1e-3)
    q = np.clip(nah * 1.6 - 0.4, 0, 1)[..., None]
    neu = neu + ton(jetzt - neu, TON_SIGMA) * (1 - q) + (ton(einfach - neu, TON_SIGMA) + ton(jetzt - einfach, 4 * TON_SIGMA)) * q
    w = np.clip(nah * 6, 0, 1) * frei
    w[w < 0.01] = 0
    aus = jetzt * (1 - w[..., None]) + neu * w[..., None]
    fertig = Image.fromarray(np.clip(aus, 0, 255).round().astype(np.uint8))
    fertig.save(ziel, quality=guete, method=6)
    if schluessel in ausbessern.EINFACH_AUS_DOPPELT:
        einfach_nachziehen(APP_BILDER / datei, geliefert, fertig)
    am_schnitt = nah > 0.9
    return (f"{schluessel} ({art}): Schnitte geschlossen, {100 * float(fest[am_schnitt].mean()):.0f} % davon in später geänderten Stellen und "
            f"unberührt; größte Tonänderung {float(np.abs(ndimage.gaussian_filter(aus - jetzt, (8, 8, 0))).max()):.0f}")


def verarbeite(schluessel: str, datei: str, guete: int, neu: bool = False) -> None:
    src_pfad = APP_BILDER / datei
    dst_pfad = src_pfad.with_name(src_pfad.stem + "@2x.webp")
    if dst_pfad.exists() and not neu:
        print(f"übersprungen (existiert): {schluessel}@2x ({dst_pfad.stat().st_size // 1024} KB)", flush=True)
        return
    t0 = time.time()
    quelle = Image.open(src_pfad)
    alpha = quelle.getchannel("A") if quelle.mode == "RGBA" else None
    im = quelle.convert("RGB") if alpha is None else _randfarben(quelle)
    W, H = im.size
    W2, H2 = W * 2, H * 2
    spalten = _spalten(W)
    zeilen = _zeilen(H)
    roh_ordner = ROH / schluessel.replace("/", "__")
    roh_ordner.mkdir(parents=True, exist_ok=True)

    kacheln = []
    for ri, (y0, y1) in enumerate(zeilen):
        reihe = []
        for ci, (x0, x1) in enumerate(spalten):
            crop = im.crop((x0, y0, x1, y1))
            ref2 = crop.resize(((x1 - x0) * 2, (y1 - y0) * 2), Image.LANCZOS)
            reihe.append(_kachel_richten(ref2, _kachel_upscale(crop, roh_ordner, f"r{ri}c{ci}")))
        kacheln.append(reihe)
    aus = zusammensetzen(kacheln, spalten, zeilen)

    fertig = Image.fromarray(np.clip(aus, 0, 255).astype(np.uint8))
    if alpha is not None:
        fertig.putalpha(alpha.resize(fertig.size, Image.LANCZOS))
    fertig.save(dst_pfad, quality=guete, method=6)
    kb = dst_pfad.stat().st_size // 1024
    print(f"{schluessel}@2x: {W2}x{H2}, {len(spalten) * len(zeilen)} Kacheln, {kb} KB ({time.time() - t0:.1f}s)", flush=True)


def main() -> None:
    from concurrent.futures import ProcessPoolExecutor
    guete = 76
    neu = False
    schnitte = False
    parallel = 1
    muster = []
    for a in sys.argv[1:]:
        if a.startswith("--guete="):
            guete = int(a.split("=", 1)[1])
        elif a.startswith("--parallel="):
            parallel = max(1, int(a.split("=", 1)[1]))
        elif a == "--schnitte":
            schnitte = True
        elif a == "--neu":
            neu = True
        else:
            muster.append(a)
    m = json.loads(MANIFEST.read_text(encoding="utf-8"))
    ziele = [
        (k, v["datei"])
        for k, v in sorted(m.items())
        if ((v.get("art") == "hintergrund" and v.get("hoehe") == 900) or any(fnmatch.fnmatch(k, w) for w in WEITERE))
        and (not muster or any(fnmatch.fnmatch(k, p) for p in muster))
    ]
    if schnitte:
        with ProcessPoolExecutor(max_workers=parallel) as pool:
            for f in [pool.submit(schnitte_schliessen, k, d, guete) for k, d in ziele]:
                print(f.result(), flush=True)
        subprocess.run([sys.executable, "-I", str(WURZEL / "packages/app/werkzeuge/raumbilder.py")], check=True)
        return
    print(f"Starte 2x-Upscale für {len(ziele)} Bilder (WebP q{guete}, neu={neu}, parallel={parallel}) …", flush=True)
    if parallel > 1:
        with ProcessPoolExecutor(max_workers=parallel) as pool:
            futs = [pool.submit(verarbeite, k, d, guete, neu) for k, d in ziele]
            for f in futs:
                f.result()
    else:
        for k, d in ziele:
            verarbeite(k, d, guete, neu=neu)
    subprocess.run([sys.executable, "-I", str(WURZEL / "packages/app/werkzeuge/raumbilder.py")], check=True)


if __name__ == "__main__":
    main()
