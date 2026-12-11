"""Wandkarte im Kontor: Die alte gemalte Karte im Rahmen wird durch die Wandkarte des Spiels (`kontor/karte`) ersetzt.

Auftraggeber 2026-12-10: im Kontor die echte Karte oder eine mit ihrer Geographie, per Inpainting, damit sie zum
Raumbild passt. Außerhalb der Rahmenöffnung bleibt das Bild unverändert (bis auf die erneute WebP-Kodierung in der
Güte der übrigen Hintergründe).

Verfahren je Auftrag (`AUFTRAEGE`: Raumbild und gemessene Rahmenöffnung in Bühnenpixeln):
1. **Vorlage** ist das gelieferte Raumbild in doppelter Auflösung (`<raum>@2x.webp`; beim ersten Lauf gesichert nach
   roh/papier/wandkarte/<auftrag>/vorlage.webp mit Git-Blob-Kennung).
2. **Leinwand:** ein Ausschnitt um den Rahmen; in die Öffnung wird die Spielkarte auf deren Seitenverhältnis gestreckt
   gelegt (grobe Vorgabe der Lage).
3. **Bearbeitung** (Qwen-Image, Bild 1 Leinwand, Bild 2 die Spielkarte): Das Modell zeichnet die Karte in der
   Strichstärke des Raums neu, mit natürlichen Proportionen und der Geographie aus Bild 2.
4. **Richten** per Phasenkorrelation (nur Verschiebung) auf die Leinwand außerhalb der Öffnung, **Ton** je Kanal aus
   dem Wandring um den Rahmen.
5. **Einsetzen nur in der Öffnung** (1 Bühnenpixel nach innen versetzt, 2 px weiche Kante nach innen); die einfache
   Auflösung entsteht aus der doppelten, nur in der Öffnung.

    python3 -I werkzeuge/raeume/wandkarte_kontor.py erzeugen [kontor-1,…] [--seeds=3,4]
    python3 -I werkzeuge/raeume/wandkarte_kontor.py bogen            # probebilder/wandkarte-kontor.jpg
    python3 -I werkzeuge/raeume/wandkarte_kontor.py liefern kontor-1=s3 kontor-2=s4 …

Rohbilder und Kandidaten: roh/papier/wandkarte/<auftrag>/ (nicht versioniert).
"""

from __future__ import annotations

import json
import sys
from dataclasses import dataclass
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HIER = Path(__file__).resolve().parent
sys.path.insert(0, str(HIER))
sys.path.insert(0, str(HIER.parent / "comfyui"))
from bausteine import PAPIER, PROBEBILDER, VERWEIS, WURZEL, blob_sha1, herkunft_schreiben  # noqa: E402
import qwen  # noqa: E402

ORDNER = PAPIER / "wandkarte"
APP_BILDER = WURZEL / "packages" / "app" / "src" / "raeume" / "bilder"
KARTE = APP_BILDER / "kontor" / "karte.webp"
WERKZEUG = "werkzeuge/raeume/wandkarte_kontor.py"
# Seitenreserve links der Kontorbilder (packages/app/src/raeume/daten/kontor.ts): Bild-x = Bühnen-x + RESERVE
RESERVE = 344
# Rand des Ausschnitts um die Öffnung (Bühnenpixel)
RAND = 60
# Güte beim Liefern wie die übrigen Hintergründe (umbau.py) bzw. ihre doppelte Auflösung (upscale_2x.py)
GUETE, GUETE_2X = 80, 76
# Arbeitsgröße der Bearbeitung (lange Seite, Vielfache von 16)
ARBEIT = 1024

PROMPT = (
    "Image 1 shows part of a study: a plastered wall with a wooden picture frame, and inside the frame a rough, "
    "stretched collage of an old map. Image 2 is that map. Redraw the map inside the frame as a finished old "
    "hand-drawn map with the same geography as image 2 and natural proportions: the sea with a ragged coastline "
    "and cliffs in the south-west, a forest of small inked trees in the west, a mountain lake in the north, "
    "snowy mountains in the north-east, a hill with a ruined stone tower in the middle, islands in mist in the "
    "sea in the south, a compass rose in the bottom right corner; aged parchment, no letters or writing. Draw it "
    "with the same line width, the same hatching and the same light as the room around it, so that it looks "
    "painted together with the wall. Keep the wooden frame and the wall around it exactly unchanged. " + VERWEIS
)


@dataclass(frozen=True)
class Auftrag:
    raum: str
    # Öffnung des Rahmens in Bühnenpixeln (x0, y0, x1, y1), gemessen an der Innenkante der Leiste
    oeffnung: tuple[int, int, int, int]


AUFTRAEGE: dict[str, Auftrag] = {
    "kontor-1": Auftrag("kontor/kontor-1", (249, 107, 522, 365)),
    "kontor-2": Auftrag("kontor/kontor-2", (265, 110, 526, 364)),
    # links verdeckt das Regal die Leiste: Die Öffnung beginnt an der Regalkante
    "kontor-3": Auftrag("kontor/kontor-3", (260, 107, 514, 365)),
}


def argument(name: str, standard: str) -> str:
    for a in sys.argv:
        if a.startswith(f"--{name}="):
            return a.split("=", 1)[1]
    return standard


def vorlage(name: str, a: Auftrag) -> Image.Image:
    """Gelieferte Fassung in doppelter Auflösung, beim ersten Lauf gesichert."""
    ziel = ORDNER / name / "vorlage.webp"
    if not ziel.exists():
        quelle = APP_BILDER / f"{a.raum}@2x.webp"
        ziel.parent.mkdir(parents=True, exist_ok=True)
        ziel.write_bytes(quelle.read_bytes())
        (ziel.parent / "vorlage.json").write_text(json.dumps({"quelle": str(quelle.relative_to(WURZEL)),
                                                              "blob": blob_sha1(quelle)}, indent=2))
    return Image.open(ziel).convert("RGB")


def ausschnitt(a: Auftrag) -> tuple[int, int, int, int]:
    """Ausschnitt um die Öffnung in Pixeln der doppelten Auflösung."""
    x0, y0, x1, y1 = a.oeffnung
    return (2 * (x0 + RESERVE - RAND), 2 * max(0, y0 - RAND), 2 * (x1 + RESERVE + RAND), 2 * (y1 + RAND))


def oeffnung_im_ausschnitt(a: Auftrag, rand: int = 0) -> tuple[int, int, int, int]:
    ax, ay, _, _ = ausschnitt(a)
    x0, y0, x1, y1 = a.oeffnung
    return (2 * (x0 + RESERVE + rand) - ax, 2 * (y0 + rand) - ay, 2 * (x1 + RESERVE - rand) - ax, 2 * (y1 - rand) - ay)


def leinwand(name: str, a: Auftrag) -> Image.Image:
    bild = vorlage(name, a).crop(ausschnitt(a))
    o = oeffnung_im_ausschnitt(a)
    karte = Image.open(KARTE).convert("RGB").resize((o[2] - o[0], o[3] - o[1]), Image.LANCZOS)
    bild.paste(karte, o[:2])
    return bild


def arbeitsgroesse(b: int, h: int) -> tuple[int, int]:
    k = ARBEIT / max(b, h)
    return (round(b * k / 16) * 16, round(h * k / 16) * 16)


def erzeugen() -> None:
    namen = [n for a in sys.argv[2:] if not a.startswith("--") for n in a.split(",")] or list(AUFTRAEGE)
    seeds = [int(s) for s in argument("seeds", "3,4").split(",")]
    for name in namen:
        a = AUFTRAEGE[name]
        ordner = ORDNER / name
        lw = leinwand(name, a)
        pfad_lw = ordner / "leinwand.png"
        lw.save(pfad_lw)
        b, h = arbeitsgroesse(*lw.size)
        lw.resize((b, h), Image.LANCZOS).save(ordner / "leinwand-arbeit.png")
        for seed in seeds:
            ziel = ordner / f"s{seed}.png"
            if ziel.exists():
                continue
            dauer = qwen.erzeugen(PROMPT, ziel, breite=b, hoehe=h, seed=seed,
                                  referenzen=[ordner / "leinwand-arbeit.png", KARTE])
            (ordner / f"s{seed}.json").write_text(json.dumps({"seed": seed, "prompt": PROMPT, "dauer": round(dauer, 1),
                                                              "breite": b, "hoehe": h}, ensure_ascii=False, indent=2))
            print(f"{name} s{seed}: {dauer:.0f} s")


def verschiebung(ref: np.ndarray, bild: np.ndarray, maske: np.ndarray) -> tuple[int, int]:
    """Ganzzahlige Verschiebung (dx, dy) von `bild` auf `ref` per Phasenkorrelation, nur wo `maske` gilt."""
    f1 = np.fft.fft2((ref - ref[maske].mean()) * maske)
    f2 = np.fft.fft2((bild - bild[maske].mean()) * maske)
    r = f1 * np.conj(f2)
    r /= np.abs(r) + 1e-9
    k = np.abs(np.fft.ifft2(r))
    dy, dx = np.unravel_index(np.argmax(k), k.shape)
    h, w = ref.shape
    return (int(dx - w if dx > w // 2 else dx), int(dy - h if dy > h // 2 else dy))


def ergebnis(name: str, seed: int) -> tuple[Image.Image, dict]:
    """Bearbeitung auf die Leinwand gerichtet und im Ton angeglichen (Größe des Ausschnitts)."""
    a = AUFTRAEGE[name]
    ordner = ORDNER / name
    lw = Image.open(ordner / "leinwand.png").convert("RGB")
    roh = Image.open(ordner / f"s{seed}.png").convert("RGB").resize(lw.size, Image.LANCZOS)
    o = oeffnung_im_ausschnitt(a)
    maske = np.ones((lw.height, lw.width), bool)
    maske[max(0, o[1] - 30):o[3] + 30, max(0, o[0] - 30):o[2] + 30] = False
    grau = lambda b: np.asarray(b.convert("L"), float)  # noqa: E731
    dx, dy = verschiebung(grau(lw), grau(roh), maske)
    gerichtet = Image.new("RGB", lw.size)
    gerichtet.paste(roh, (dx, dy))
    ring = maske.copy()
    ring[:max(0, o[1] - 80), :] = False
    ring[o[3] + 80:, :] = False
    ring[:, :max(0, o[0] - 80)] = False
    ring[:, o[2] + 80:] = False
    l, r = np.asarray(lw, float), np.asarray(gerichtet, float)
    faktor = l[ring].mean(axis=0) / np.maximum(1, r[ring].mean(axis=0))
    angeglichen = Image.fromarray(np.clip(r * faktor, 0, 255).astype(np.uint8))
    return angeglichen, {"dx": dx, "dy": dy, "ton": [round(float(f), 3) for f in faktor]}


def eingesetzt(name: str, seed: int) -> tuple[Image.Image, dict]:
    """Vorlage (doppelte Auflösung) mit der neuen Karte in der Öffnung."""
    a = AUFTRAEGE[name]
    neu, mess = ergebnis(name, seed)
    v = vorlage(name, a)
    ax, ay, _, _ = ausschnitt(a)
    o = oeffnung_im_ausschnitt(a, rand=1)
    maske = Image.new("L", neu.size, 0)
    ImageDraw.Draw(maske).rectangle([o[0] + 2, o[1] + 2, o[2] - 3, o[3] - 3], fill=255)
    maske = maske.filter(ImageFilter.GaussianBlur(1.5))
    # weiche Kante nur nach innen: außerhalb der Öffnung bleibt die Vorlage
    m = np.asarray(maske).copy()
    m[:o[1], :] = 0
    m[o[3]:, :] = 0
    m[:, :o[0]] = 0
    m[:, o[2]:] = 0
    stueck = Image.composite(neu, v.crop(ausschnitt(a)), Image.fromarray(m))
    v.paste(stueck, (ax, ay))
    return v, mess


def bogen() -> None:
    zeilen = []
    for name, a in AUFTRAEGE.items():
        ordner = ORDNER / name
        if not (ordner / "leinwand.png").exists():
            continue
        reihe = [Image.open(ordner / "vorlage.webp").convert("RGB").crop(ausschnitt(a)), Image.open(ordner / "leinwand.png")]
        for p in sorted(ordner.glob("s*.png")):
            v, _ = eingesetzt(name, int(p.stem[1:]))
            reihe.append(v.crop(ausschnitt(a)))
        zeilen.append((name, [p.stem for p in sorted(ordner.glob("s*.png"))], reihe))
    k = 0.5
    b = max(sum(int(r.width * k) + 10 for r in reihe) for _, _, reihe in zeilen)
    h = sum(int(reihe[0].height * k) + 30 for _, _, reihe in zeilen)
    out = Image.new("RGB", (b, h), "white")
    d = ImageDraw.Draw(out)
    y = 0
    for name, seeds, reihe in zeilen:
        x = 0
        for i, r in enumerate(reihe):
            out.paste(r.resize((int(r.width * k), int(r.height * k)), Image.LANCZOS), (x, y + 20))
            d.text((x + 2, y + 4), name + " " + (["vorher", "leinwand"] + seeds)[i], fill=(0, 0, 0))
            x += int(r.width * k) + 10
        y += int(reihe[0].height * k) + 30
    PROBEBILDER.mkdir(parents=True, exist_ok=True)
    out.save(PROBEBILDER / "wandkarte-kontor.jpg", quality=90)
    print(PROBEBILDER / "wandkarte-kontor.jpg")


def liefern() -> None:
    for wahl in sys.argv[2:]:
        name, s = wahl.split("=")
        seed = int(s.lstrip("s"))
        a = AUFTRAEGE[name]
        ziel2 = APP_BILDER / f"{a.raum}@2x.webp"
        ziel1 = APP_BILDER / f"{a.raum}.webp"
        info = json.loads((ORDNER / name / "vorlage.json").read_text())
        if blob_sha1(ziel2) != info["blob"]:
            raise SystemExit(f"{ziel2} ist nicht mehr die Vorlage von {name} – Vorlage neu sichern und neu erzeugen")
        neu2, mess = eingesetzt(name, seed)
        neu2.save(ziel2, quality=GUETE_2X, method=6)
        # einfache Auflösung: nur die Öffnung aus der doppelten verkleinern, sonst bleibt sie Pixel für Pixel
        eins = Image.open(ziel1).convert("RGB")
        x0, y0, x1, y1 = a.oeffnung
        kasten2 = (2 * (x0 + RESERVE), 2 * y0, 2 * (x1 + RESERVE), 2 * y1)
        eins.paste(neu2.crop(kasten2).resize((x1 - x0, y1 - y0), Image.LANCZOS), (x0 + RESERVE, y0))
        eins.save(ziel1, quality=GUETE, method=6)
        herkunft_alt = ziel1.with_name(ziel1.stem + ".herkunft.json")
        daten = json.loads(herkunft_alt.read_text()) if herkunft_alt.exists() else {}
        daten["wandkarte"] = {
            "werkzeug": WERKZEUG, "auftrag": name, "seed": seed, "prompt": PROMPT, "modell": "qwen_image_2.1 (turbo)",
            "referenzen": ["Leinwand: Ausschnitt der Vorlage mit gestreckter Spielkarte in der Öffnung", "app:kontor/karte"],
            "oeffnung": list(a.oeffnung), "vorlage_blob": info["blob"], **mess,
        }
        herkunft_schreiben(ziel1, daten)
        print(f"{name}: s{seed} geliefert ({mess})")


if __name__ == "__main__":
    befehl = sys.argv[1] if len(sys.argv) > 1 else ""
    {"erzeugen": erzeugen, "bogen": bogen, "liefern": liefern}.get(befehl, lambda: print(__doc__))()
