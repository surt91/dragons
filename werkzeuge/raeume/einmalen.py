"""Einmalen: Bildteile, die immer im Raum stehen, fest ins Raumbild übernehmen, damit Umbauten (Raumumbau der
Künstlerin, ADR 0010) sie mitmalen und Wand, Fußleiste und Boden um sie herum aus einem Guss sind.

Verfahren je Auftrag (`EINMALEN`):
1. **Vorlage** ist das gelieferte Raumbild in 2× (`<schlüssel>@2x.webp`) samt 1×-Fassung; beim ersten Lauf werden
   beide und die Bildteile nach roh/papier/einmalen/<auftrag>/ gesichert (mit Git-Blob-Kennung). Weitere Läufe
   arbeiten auf diesen Kopien, auch wenn die Bildteile aus der App verschwunden sind.
2. **Einsetzen** der Bildteile 1:1 an ihrem Anker (Fußpunkt und Höhe wie in der App, Bild-x = Kern-x + Seitenreserve),
   Schatten-Ebenen multiplikativ.
3. **Ausbessern** (`Reparatur`): Ein Ausschnitt um das Bildteil geht mit dem Auftrag an Qwen-Image (Turbo). Das Modell
   malt die Stelle in einem Zug neu; es darf frei malen (Auftraggeber 2026-12-11: nicht pixelgenau, besser als
   vorher). Eingesetzt wird nur im Kern (Rechteck, weich auslaufend), mit Farbausgleich aus dem Ring außen.
4. **Liefern:** 2× ins Raumbild; die 1×-Fassung bleibt außerhalb der Änderung Pixel für Pixel und bekommt innen die
   verkleinerte 2×-Fassung. Herkunft nennt Vorlage, Bildteile (`eingemalt` mit `bbox_buehne`, gegen die Klickflächen
   der App getestet), Prompt, Seed und Modell.

`teil` löst aus zwei deckungsgleichen Zuständen eines Bildteils das heraus, was sich unterscheidet (der aufgerollte
Plan auf dem Bautisch), als eigenes kleines Bildteil mit Herkunft (`bbox_buehne`).

    python3 -I werkzeuge/raeume/einmalen.py erzeugen kontor-1 kontor-2 kontor-3 [--seeds=1,2,3]
    python3 -I werkzeuge/raeume/einmalen.py bogen kontor-2          # probebilder/einmalen-kontor-2.jpg
    python3 -I werkzeuge/raeume/einmalen.py liefern kontor-2=s3 …   # in die App, Herkunft, Manifest
    python3 -I werkzeuge/raeume/einmalen.py teil kontor/bautisch-rolle

Rohbilder und Kandidaten: roh/papier/einmalen/<auftrag>/ (nicht versioniert).
"""

from __future__ import annotations

import json
import shutil
import sys
import time
from dataclasses import dataclass
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter
from scipy import ndimage

HIER = Path(__file__).resolve().parent
sys.path.insert(0, str(HIER))
sys.path.insert(0, str(HIER.parent / "comfyui"))
from bausteine import PAPIER, PROBEBILDER, blob_sha1, herkunft_schreiben  # noqa: E402
import abschnitte  # noqa: E402

ORDNER = PAPIER / "einmalen"
APP_BILDER = abschnitte.APP_BILDER
WERKZEUG = "werkzeuge/raeume/einmalen.py"
GUETE_1X, GUETE_2X = 80, 76      # wie app_liefern.py bzw. upscale_2x.py


@dataclass(frozen=True)
class Teil:
    schluessel: str
    # Anker der App (Kern-x des Fußpunkts, Fuß-y, Höhe); App: packages/app/src/raeume/daten/kontor.ts, Klickflächen
    # gegen `eingemalt` der Herkunft getestet (test/trophaeenzimmer.test.ts)
    anker: tuple[float, float, float]


@dataclass(frozen=True)
class Reparatur:
    ausschnitt: tuple[int, int, int, int]   # 2×-Pixel, Seiten Vielfache von 16
    kern: tuple[int, int, int, int]         # 2×-Pixel: nur hier wird eingesetzt (weich auslaufend)
    prompt: str


@dataclass(frozen=True)
class Einmalen:
    schluessel: str
    reserve: int
    teile: tuple[Teil, ...]
    reparaturen: tuple[Reparatur, ...]


_STIL = "Warm brown ink pen linework and transparent watercolour washes on cream paper."
_BAUTISCH = Reparatur(
    ausschnitt=(3840, 760, 5040, 1800), kern=(3939, 998, 4912, 1761),
    prompt=("Edit this illustration of a room corner with a wooden architect's drafting table. Fix only two things: "
            "1) the tilted drawing board of the table is solid, opaque oak wood - no wall planks or panelling lines "
            "show through the board or its frame; 2) the skirting board and the lower wall panelling behind and beside "
            "the table form one continuous straight line at exactly the same height as on the left side of the image, "
            "running behind the table legs. Keep everything else exactly unchanged: the table's shape, size and "
            "position, the paper with the plan, the compasses, set square and ruler, the floorboards, the hatched "
            "shadow under the table, the wall and the colours. " + _STIL))

# Bautisch (Nano Banana, freigestellt mit eigenem Bodenschatten, input/kontor-bautisch-2026-12-11.png) steht direkt an
# der Wand; Wandtäfelung und Fußleiste bleiben unangetastet, daher keine Qwen-Reparatur nötig.
EINMALEN: dict[str, Einmalen] = {
    f"kontor-{s}": Einmalen(
        schluessel=f"kontor/kontor-{s}", reserve=344,
        teile=(Teil("kontor/tuer-trophaeenzimmer", (2407, 860, 818)), Teil("kontor/bautisch", (1810, 744, 288))),
        reparaturen=())
    for s in (1, 2, 3)
}

# Neues Bildteil = was Zustand `mit` gegenüber `ohne` (deckungsgleich, gleicher Anker) zusätzlich zeigt
TEILE: dict[str, tuple[str, str, tuple[float, float, float]]] = {
    "kontor/bautisch-rolle": ("kontor/bautisch-plan", "kontor/bautisch", (1868, 852, 356)),
}


# ---------------------------------------------------------------- Bausteine

def ordner(name: str) -> Path:
    o = ORDNER / name
    o.mkdir(parents=True, exist_ok=True)
    return o


def _sichern(quelle: Path, ziel: Path) -> dict:
    if not ziel.exists():
        if not quelle.exists():
            raise SystemExit(f"{quelle} fehlt und ist nicht gesichert")
        shutil.copy2(quelle, ziel)
    return {"datei": str(quelle.relative_to(APP_BILDER.parents[4])), "blob": blob_sha1(ziel)}


def vorlage(name: str) -> dict:
    """Vorlage und Bildteile sichern (einmal); liefert die Kennungen für die Herkunft."""
    e = EINMALEN[name]
    o = ordner(name)
    info = {"1x": _sichern(APP_BILDER / f"{e.schluessel}.webp", o / "vorlage.webp"),
            "2x": _sichern(APP_BILDER / f"{e.schluessel}@2x.webp", o / "vorlage@2x.webp"), "teile": {}}
    for t in e.teile:
        for k in (t.schluessel, f"{t.schluessel}-schatten"):
            q = APP_BILDER / f"{k}.webp"
            z = o / f"{k.replace('/', '__')}.webp"
            if q.exists() or z.exists():
                info["teile"][k] = _sichern(q, z)
    (o / "vorlage.json").write_text(json.dumps(info, ensure_ascii=False, indent=2) + "\n")
    return info


def _manifest() -> dict:
    return json.loads((APP_BILDER / "manifest.json").read_text())


def _kasten(e: Einmalen, t: Teil, faktor: int, eintrag: dict) -> tuple[float, float, float, float]:
    """Lage eines Bildteils (x, y, b, h) in Pixeln des Raumbilds × faktor, aus Anker und Fußpunkt des Manifests."""
    x, y, h = t.anker
    b = h * eintrag["breite"] / eintrag["hoehe"]
    fu, fv = eintrag["fuss"]
    return ((x + e.reserve - fu * b) * faktor, (y - fv * h) * faktor, b * faktor, h * faktor)


def einsetzen(name: str, faktor: int) -> Image.Image:
    e = EINMALEN[name]
    o = ORDNER / name
    m = json.loads((o / "manifest-teile.json").read_text()) if (o / "manifest-teile.json").exists() else {}
    if not m:
        alle = _manifest()
        m = {k: alle[k] for t in e.teile for k in (t.schluessel, f"{t.schluessel}-schatten") if k in alle}
        (o / "manifest-teile.json").write_text(json.dumps(m, ensure_ascii=False, indent=2) + "\n")
    hg = Image.open(o / ("vorlage@2x.webp" if faktor == 2 else "vorlage.webp")).convert("RGBA")
    for t in e.teile:
        x, y, b, h = _kasten(e, t, faktor, m[t.schluessel])
        s = m.get(f"{t.schluessel}-schatten")
        if s:
            vx, vy = m[t.schluessel].get("schattenVersatz", [0, 0])
            k = b / m[t.schluessel]["breite"]
            bild = Image.open(o / f"{t.schluessel.replace('/', '__')}-schatten.webp").convert("RGBA")
            bild = bild.resize((round(s["breite"] * k), round(s["hoehe"] * k)), Image.LANCZOS)
            weiss = Image.new("RGB", bild.size, "white")
            weiss.paste(bild.convert("RGB"), (0, 0), bild)
            p = (round(x + vx * k), round(y + vy * k))
            unter = hg.crop((*p, p[0] + bild.width, p[1] + bild.height)).convert("RGB")
            hg.paste(ImageChops.multiply(unter, weiss).convert("RGBA"), p)
        bild = Image.open(o / f"{t.schluessel.replace('/', '__')}.webp").convert("RGBA")
        hg.alpha_composite(bild.resize((round(b), round(h)), Image.LANCZOS), (round(x), round(y)))
    return hg.convert("RGB")


def kern_maske(r: Reparatur) -> Image.Image:
    a = r.ausschnitt
    m = Image.new("L", (a[2] - a[0], a[3] - a[1]), 0)
    ImageDraw.Draw(m).rectangle((r.kern[0] - a[0], r.kern[1] - a[1], r.kern[2] - a[0], r.kern[3] - a[1]), fill=255)
    return m.filter(ImageFilter.GaussianBlur(14))


def ausbessern(gesetzt: Image.Image, r: Reparatur, gemalt: Image.Image) -> tuple[Image.Image, list[float]]:
    """Gemalten Ausschnitt mit Farbausgleich (Ring außerhalb des Kerns) nur im Kern einsetzen."""
    maske = kern_maske(r)
    ring = np.asarray(maske) < 5
    alt = np.asarray(gesetzt.crop(r.ausschnitt), np.float32)
    neu = np.asarray(gemalt.convert("RGB"), np.float32)
    drift = alt[ring].mean(0) - neu[ring].mean(0)
    neu = np.clip(neu + drift, 0, 255).astype(np.uint8)
    fertig = gesetzt.copy()
    fertig.paste(Image.fromarray(neu), r.ausschnitt[:2], maske)
    return fertig, [round(float(v), 1) for v in drift]


# ---------------------------------------------------------------- Befehle

def erzeugen(name: str, seeds: list[int]) -> None:
    import comfy  # noqa: PLC0415
    import qwen  # noqa: PLC0415
    e = EINMALEN[name]
    o = ordner(name)
    vorlage(name)
    gesetzt = einsetzen(name, 2)
    gesetzt.save(o / "gesetzt.png")
    for i, r in enumerate(e.reparaturen):
        ref = o / f"r{i}-ref.png"
        gesetzt.crop(r.ausschnitt).save(ref)
        hoch = comfy.bild_hochladen(ref)
        b, h = r.ausschnitt[2] - r.ausschnitt[0], r.ausschnitt[3] - r.ausschnitt[1]
        for seed in seeds:
            t0 = time.time()
            wf = qwen.workflow(r.prompt, b, h, seed, True, [hoch], praefix=f"drachen-einmalen-{name}")
            (o / f"r{i}-s{seed}.png").write_bytes(comfy.ausfuehren(wf)[0])
            (o / f"r{i}-s{seed}.json").write_text(json.dumps(
                {"auftrag": name, "reparatur": i, "seed": seed, "modell": qwen.MODELL_TURBO, "prompt": r.prompt,
                 "ausschnitt": list(r.ausschnitt), "kern": list(r.kern), "dauer": round(time.time() - t0, 1)},
                ensure_ascii=False, indent=2) + "\n")
            print(f"{name} r{i} s{seed}: {time.time() - t0:.0f} s", flush=True)


def bogen(name: str) -> Path:
    e = EINMALEN[name]
    o = ORDNER / name
    gesetzt = Image.open(o / "gesetzt.png")
    from schaustuecke import _beschriftet, _stapeln, _zeile  # noqa: PLC0415
    zeilen = []
    for i, r in enumerate(e.reparaturen):
        teile = [("eingesetzt", gesetzt.crop(r.ausschnitt).resize((600, 520)))]
        for p in sorted(o.glob(f"r{i}-s*.png")):
            fertig, _ = ausbessern(gesetzt, r, Image.open(p))
            teile.append((p.stem, fertig.crop(r.ausschnitt).resize((600, 520))))
        zeilen.append(_zeile([_beschriftet(b, t) for t, b in teile]))
    PROBEBILDER.mkdir(parents=True, exist_ok=True)
    ziel = PROBEBILDER / f"einmalen-{name}.jpg"
    _stapeln(zeilen).save(ziel, quality=88)
    print(ziel)
    return ziel


def liefern(paare: list[str]) -> None:
    import insitu  # noqa: PLC0415
    quellen = {}
    for paar in paare:
        name, _, stem = paar.partition("=")
        e = EINMALEN[name]
        stem = stem or "direkt"
        o = ORDNER / name
        info = json.loads((o / "vorlage.json").read_text())
        ziel1, ziel2 = APP_BILDER / f"{e.schluessel}.webp", APP_BILDER / f"{e.schluessel}@2x.webp"
        # Werkzeuge-Regel 6: nur auf das Bild, auf dem der Auftrag gemalt wurde (oder das er selbst geliefert hat)
        h = APP_BILDER / f"{e.schluessel}.herkunft.json"
        zuletzt = json.loads(h.read_text()).get("auftrag") if h.exists() else None
        if blob_sha1(ziel2) != info["2x"]["blob"] and zuletzt != f"einmalen/{name}":
            raise SystemExit(f"{name}: {e.schluessel} ist nicht mehr die Vorlage dieses Auftrags")
        if e.reparaturen:
            fertig = Image.open(o / "gesetzt.png").convert("RGB")
        else:
            fertig = einsetzen(name, 2)
            fertig.save(o / "gesetzt.png")
        laeufe = []
        for i, r in enumerate(e.reparaturen):
            fertig, drift = ausbessern(fertig, r, Image.open(o / f"r{i}-{stem}.png"))
            laeufe.append({**json.loads((o / f"r{i}-{stem}.json").read_text()), "farbausgleich": drift})
        vor2 = Image.open(o / "vorlage@2x.webp").convert("RGB")
        vor1 = Image.open(o / "vorlage.webp").convert("RGB")
        # 1×: nur wo sich die 2×-Fassung geändert hat, deren Verkleinerung; sonst die Vorlage exakt
        diff = np.abs(np.asarray(fertig, np.int16) - np.asarray(vor2, np.int16)).max(2) > 6
        diff = ndimage.binary_dilation(ndimage.binary_opening(diff, iterations=1), iterations=12)
        maske = Image.fromarray((diff * 255).astype(np.uint8)).resize(vor1.size, Image.BILINEAR).filter(
            ImageFilter.GaussianBlur(2))
        klein = vor1.copy()
        klein.paste(fertig.resize(vor1.size, Image.LANCZOS), (0, 0), maske)
        fertig.save(ziel2, quality=GUETE_2X, method=6)
        klein.save(ziel1, quality=GUETE_1X, method=6)
        m = json.loads((o / "manifest-teile.json").read_text())
        eingemalt = []
        for t in e.teile:
            x, y, b, hh = _kasten(e, t, 1, m[t.schluessel])
            eingemalt.append({"schluessel": t.schluessel, "blob": info["teile"][t.schluessel]["blob"],
                              "anker": list(t.anker), "bbox_buehne": [round(x, 1), round(y, 1), round(x + b, 1),
                                                                       round(y + hh, 1)]})
        herkunft_schreiben(ziel1, {
            "art": "einmalen", "auftrag": f"einmalen/{name}", "schluessel": e.schluessel, "stem": stem,
            "vorlage": {**info["1x"], "zweiX": info["2x"], "herkunft_davor": "roh/papier/einmalen/" + name},
            "eingemalt": eingemalt, "reparaturen": laeufe, "werkzeug": WERKZEUG,
            "geliefert": time.strftime("%Y-%m-%d %H:%M"), "lieferung": {"guete": GUETE_1X, "guete_2x": GUETE_2X}})
        quellen[e.schluessel] = f"{WERKZEUG}: {name} {stem}"
        print(f"{e.schluessel}: {ziel1.stat().st_size // 1024} KB, 2× {ziel2.stat().st_size // 1024} KB", flush=True)
    alt = _manifest()
    insitu._manifest_eintraege(list(quellen), {}, quellen)
    # `zweiX` trägt raumbilder.eintrag nicht ein: vom alten Eintrag übernehmen
    neu = _manifest()
    for k in quellen:
        if "zweiX" in alt.get(k, {}):
            neu[k]["zweiX"] = alt[k]["zweiX"]
    (APP_BILDER / "manifest.json").write_text(json.dumps(dict(sorted(neu.items())), indent=2, ensure_ascii=False) + "\n")


def teil(schluessel: str) -> None:
    """Unterschied zweier deckungsgleicher Zustände als eigenes Bildteil (zugeschnitten, mit `bbox_buehne`)."""
    import insitu  # noqa: PLC0415
    mit_k, ohne_k, (ax, ay, ah) = TEILE[schluessel]
    o = ordner("teile")
    mit_p, ohne_p = o / f"{mit_k.replace('/', '__')}.webp", o / f"{ohne_k.replace('/', '__')}.webp"
    q_mit, q_ohne = _sichern(APP_BILDER / f"{mit_k}.webp", mit_p), _sichern(APP_BILDER / f"{ohne_k}.webp", ohne_p)
    mf = o / "manifest-teile.json"
    if not mf.exists():
        mf.write_text(json.dumps({mit_k: _manifest()[mit_k]}, ensure_ascii=False, indent=2) + "\n")
    eintrag = json.loads(mf.read_text())[mit_k]
    mit = np.asarray(Image.open(mit_p).convert("RGBA"))
    ohne = np.asarray(Image.open(ohne_p).convert("RGBA"))
    d = np.abs(mit[..., :3].astype(int) - ohne[..., :3].astype(int)).max(2)
    m = ndimage.binary_opening(d > 40, iterations=2)
    m = ndimage.binary_fill_holes(ndimage.binary_closing(m, iterations=4))
    lab, n = ndimage.label(m)
    m = lab == (1 + int(np.argmax(ndimage.sum(m, lab, range(1, n + 1)))))
    weich = ndimage.gaussian_filter(ndimage.binary_dilation(m, iterations=2).astype(np.float32), 1.2)
    ys, xs = np.nonzero(weich > 0.02)
    x0, y0, x1, y1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
    rgba = mit.copy()
    rgba[..., 3] = (np.minimum(weich, 1) * mit[..., 3]).astype(np.uint8)
    ziel = APP_BILDER / f"{schluessel}.webp"
    Image.fromarray(rgba[y0:y1, x0:x1]).save(ziel, quality=90, method=6, exact=True)
    # Lage auf der Bühne (Bild-x mit Seitenreserve 344 wie der Raum; Maßstab aus dem Anker des Zustands `mit`)
    k = ah / eintrag["hoehe"]
    bx = ax + 344 - eintrag["fuss"][0] * eintrag["breite"] * k
    by = ay - eintrag["fuss"][1] * ah
    bbox = [round(float(v), 1) for v in (bx + x0 * k, by + y0 * k, bx + x1 * k, by + y1 * k)]
    herkunft_schreiben(ziel, {"art": "einmalen-teil", "schluessel": schluessel, "mit": q_mit, "ohne": q_ohne,
                              "ausschnitt": [int(x0), int(y0), int(x1), int(y1)], "bbox_buehne": bbox,
                              "werkzeug": WERKZEUG, "geliefert": time.strftime("%Y-%m-%d %H:%M")})
    insitu._manifest_eintraege([schluessel], {}, {schluessel: f"{WERKZEUG}: teil {schluessel}"})
    print(schluessel, rgba[y0:y1, x0:x1].shape, "bbox_buehne", bbox)


if __name__ == "__main__":
    befehl, *rest = [x for x in sys.argv[1:] if not x.startswith("--")]
    seeds_ = [int(s) for s in next((x.split("=", 1)[1] for x in sys.argv if x.startswith("--seeds=")),
                                   "1,2,3").split(",")]
    if befehl == "erzeugen":
        for n in rest:
            erzeugen(n, seeds_)
    elif befehl == "bogen":
        for n in rest:
            bogen(n)
    elif befehl == "liefern":
        liefern(rest)
    elif befehl == "teil":
        for n in rest:
            teil(n)
    else:
        raise SystemExit(__doc__)
