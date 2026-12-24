"""2×-Hochskalierung (1800 px Höhe) der 900-px-Raumhintergründe für 4K/HiDPI (D5, 2026-12-06).

Verfahren:
- Jedes 900-px-Hintergrundbild aus `packages/app/src/raeume/bilder/manifest.json` wird in überlappende Kacheln
  (ca. 800 × 550 px → 2× = 1600 × 1100 px, genau im Sweet Spot von Qwen-Image 2.1 Turbo) zerlegt.
- Jede Kachel wird per `qwen.erzeugen` (Edit-Modus) auf 2× verfeinert (scharfe Federstriche, Schraffur und
  Papierstruktur bei 100 % identischer Geometrie), per Phasenkorrelation auf die 2×-Lanczos-Vorlage gerichtet
  und im Überlappungsbereich weich zusammengeblendet.
- Ergebnis liegt als `<schlüssel>@2x.webp` (WebP q76) neben dem 1×-Bild; `raumbilder.py` trägt es als
  `zweiX`-Feld am Basis-Eintrag im Manifest ein. Rohkacheln bleiben unter `werkzeuge/raeume/roh/papier/upscale2x/`
  (nicht versioniert) und werden bei erneutem Lauf übersprungen (wiederaufsetzbar).

Aufruf:
    python3 -I werkzeuge/raeume/upscale_2x.py [muster …] [--guete=76]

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
import qwen  # noqa: E402
import richten  # noqa: E402

APP_BILDER = WURZEL / "packages" / "app" / "src" / "raeume" / "bilder"
MANIFEST = APP_BILDER / "manifest.json"
ROH = PAPIER / "upscale2x"

# Bilder außer den 900 px hohen Raumhintergründen, die eine doppelte Auflösung bekommen
WEITERE = ("minispiele/kulisse-*", "labor/werkbank-[123]", "trainingsplatz/*-[12]")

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


def _kachel_richten(ref2: Image.Image, k2: Image.Image) -> np.ndarray:
    """Affiner Ausgleich gegen die 2×-Vorlage (wie umzeichnen.py/abschnitte.py), Rückfall auf Phasenkorrelation."""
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
    return np.clip(k2_a + ndimage.gaussian_filter(unterschied, (TON_SIGMA, TON_SIGMA, 0)), 0, 255)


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

    # 1. Je Zeile alle Spalten per Schnitt minimaler Abweichung (abschnitte.schnitt, 4 px weich – kein Ghosting!)
    zeilen_bilder: list[tuple[int, int, np.ndarray]] = []
    for ri, (y0, y1) in enumerate(zeilen):
        zh = (y1 - y0) * 2
        zeile_a = np.zeros((zh, W2, 3), np.float32)
        for ci, (x0, x1) in enumerate(spalten):
            crop = im.crop((x0, y0, x1, y1))
            ref2 = crop.resize(((x1 - x0) * 2, zh), Image.LANCZOS)
            k2 = _kachel_upscale(crop, roh_ordner, f"r{ri}c{ci}")
            k2_a = _kachel_richten(ref2, k2)
            if ci == 0:
                zeile_a[:, x0 * 2:x1 * 2] = k2_a
            else:
                prev_x1 = spalten[ci - 1][1] * 2
                ov0, ov1 = x0 * 2, prev_x1
                w_rechts, _ = abschnitte.schnitt(zeile_a[:, ov0:ov1], k2_a[:, :ov1 - ov0])
                zeile_a[:, ov0:ov1] = (
                    zeile_a[:, ov0:ov1] * (1.0 - w_rechts[:, :, None])
                    + k2_a[:, :ov1 - ov0] * w_rechts[:, :, None]
                )
                zeile_a[:, ov1:x1 * 2] = k2_a[:, ov1 - ov0:]
        zeilen_bilder.append((y0 * 2, y1 * 2, zeile_a))

    # 2. Zeilen senkrecht per Schnitt minimaler Abweichung (transponiert) zusammensetzen
    aus = np.zeros((H2, W2, 3), np.float32)
    for ri, (y0, y1, zb) in enumerate(zeilen_bilder):
        if ri == 0:
            aus[y0:y1, :] = zb
        else:
            prev_y1 = zeilen_bilder[ri - 1][1]
            ov0, ov1 = y0, prev_y1
            # Transponieren, damit abschnitte.schnitt von links nach rechts (oben/unten) schneidet
            w_unten_t, _ = abschnitte.schnitt(
                aus[ov0:ov1, :].transpose(1, 0, 2),
                zb[:ov1 - ov0, :].transpose(1, 0, 2),
            )
            w_unten = w_unten_t.T
            aus[ov0:ov1, :] = (
                aus[ov0:ov1, :] * (1.0 - w_unten[:, :, None])
                + zb[:ov1 - ov0, :] * w_unten[:, :, None]
            )
            aus[ov1:y1, :] = zb[ov1 - ov0:, :]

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
    parallel = 1
    muster = []
    for a in sys.argv[1:]:
        if a.startswith("--guete="):
            guete = int(a.split("=", 1)[1])
        elif a.startswith("--parallel="):
            parallel = max(1, int(a.split("=", 1)[1]))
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
