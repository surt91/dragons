"""Bodenkontakt der Gebäude auf der Übersicht (Abnahme 2026-11-14: „sehen aus, als ob sie oben auf der Wiese drauf
liegen“). Je Gebäude, Ausbaustufe und Jahreszeit:

1. Fenster: der Hintergrund der Jahreszeit (hof/hof-<zeit>, mit Seitenreserve) um das Gebäude, darauf das gelieferte
   Gebäude-Sprite (Sommer, im Winter die Winterfassung) an seinem Anker; vergrößert auf die Arbeitsgröße.
2. Bearbeitung (Qwen, Seeds ab 3): Gras bzw. Schnee wächst an den Sockel und verdeckt die harte Unterkante, leichter
   Kontaktschatten in Federschraffur, getretene Erde vor der Tür mit Anschluss an den Weg; der mitgebrachte
   Bodenfleck geht in der Wiese auf. Das Gebäude selbst bleibt.
3. Richten auf das Fenster (affiner Ausgleich, richten.py), Farben außerhalb des Gebäudes an den Hintergrund angleichen.
4. Differenzmatte gegen den leeren Hintergrund: Alpha aus dem Abstand zum Hintergrund (weich), nur in der Umgebung des
   Gebäudes; Löcher im Gebäude gefüllt. Wo das Modell den Bodenfleck zu Wiese gemacht hat, wird das Sprite durchsichtig;
   Gras am Sockel, Schatten und Erde kommen als halbdurchsichtiger Saum mit.
5. Liefern: hof/<gebäude>-<stufe> (Sommer), -fruehling, -herbst, -winter, je mit Herkunft; die Schatten-Ebene entfällt
   (der Kontaktschatten ist gezeichnet). Anker je Jahreszeit (<gebäude>-<stufe>-<zeit>) gibt `liefern` für
   packages/app/src/raeume/daten/hof.ts aus.

Aufruf (aus dem Projektwurzelverzeichnis):
    python3 -I werkzeuge/raeume/bodenkontakt.py vorlagen                       # gelieferte Sprites sichern (einmal)
    python3 -I werkzeuge/raeume/bodenkontakt.py erzeugen [labor-3 …|alle] [--zeit=winter,…] [--seeds=3,4]
    python3 -I werkzeuge/raeume/bodenkontakt.py bogen [labor-3 …|alle]
    python3 -I werkzeuge/raeume/bodenkontakt.py liefern <gebäude-stufe>=<seed> … [--zeit=…]
Alles Erzeugte liegt in roh/papier/boden/ (nicht versioniert).
"""

from __future__ import annotations

import json
import shutil
import subprocess
import sys
import time
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

HIER = Path(__file__).resolve().parent
sys.path.insert(0, str(HIER))
sys.path.insert(0, str(HIER.parent / "comfyui"))
from bausteine import GEWAEHLT, PAPIER, PROBEBILDER, VERWEIS, WURZEL, blob_sha1, herkunft_schreiben  # noqa: E402
from richten import grau, richten, schrift  # noqa: E402

APP = WURZEL / "packages" / "app" / "src" / "raeume"
BILDER = APP / "bilder"
ORDNER = PAPIER / "boden"
WERKZEUG = "werkzeuge/raeume/bodenkontakt.py"
ARBEIT = (1664, 928)
RESERVE = 344                 # Seitenreserve der Übersicht (daten/hof.ts)
ZEITEN = ("sommer", "fruehling", "herbst", "winter")
GEBAEUDE = {"stall": "dragon stable", "labor": "laboratory house", "bruthaus": "hatchery", "kontor": "farmhouse"}

# Anker (Fuß des Gebäudes, Bühnenpixel, Breite) nach dem Versetzen gegen den oberen Rand und den Raumtitel
# (2026-11-14: Labor, Kontor und Stall 40 px, Bruthaus 45 px tiefer und 25 px nach rechts, frei vom Titel).
LAGE = {
    "stall-1": (1047, 622, 287), "stall-2": (1082, 624, 307), "stall-3": (1025, 646, 313),
    "labor-1": (472, 385, 215), "labor-2": (472, 385, 265), "labor-3": (472, 385, 300),
    "bruthaus-1": (1057, 350, 190), "bruthaus-2": (1057, 350, 225), "bruthaus-3": (1057, 350, 275),
    "kontor-1": (569, 600, 225), "kontor-2": (569, 600, 250), "kontor-3": (569, 600, 285),
}

BODEN = {
    "sommer": ("the summer meadow", "grass", "trodden earth"),
    "fruehling": ("the spring meadow", "fresh grass", "trodden earth"),
    "herbst": ("the autumn meadow", "dry autumn grass", "trodden earth"),
    "winter": ("the snow-covered meadow", "snow", "trodden snow"),
}
PROMPT = ("This picture shows a {was} standing on {wiese} in a hand-coloured map-like landscape seen from above. Make it "
          "stand naturally in the landscape: {gras} grows up against its walls and hides the hard lower edge of the "
          "building, a light contact shadow in fine brown ink hatching lies on the ground right beside it, and a small "
          "patch of {erde} lies in front of its door. Any separate flat ground plate or tile under the building "
          "disappears completely into {wiese}, which continues right up to the walls. Keep the building itself, its "
          "shape, size, colours and place exactly unchanged, and keep everything else in the picture exactly "
          "unchanged. No people, no animals, no text. ")


def schluessel(gs: str, zeit: str) -> str:
    return f"hof/{gs}" if zeit == "sommer" else f"hof/{gs}-{zeit}"


def vorlage(gs: str, zeit: str) -> Image.Image:
    return Image.open(ORDNER / "vorlagen" / f"{gs}{'-winter' if zeit == 'winter' else ''}.webp").convert("RGBA")


def vorlagen_sichern() -> None:
    o = ORDNER / "vorlagen"
    o.mkdir(parents=True, exist_ok=True)
    m = json.loads((BILDER / "manifest.json").read_text())
    for gs in LAGE:
        for w in ("", "-winter"):
            ziel = o / f"{gs}{w}.webp"
            if ziel.exists():
                continue
            app = BILDER / f"hof/{gs}{w}.webp"
            shutil.copyfile(app, ziel)
            (o / f"{gs}{w}.json").write_text(json.dumps({"quelle": str(app.relative_to(WURZEL)), "blob": blob_sha1(app),
                                                         "fuss": m[f"hof/{gs}{w}"]["fuss"]}, indent=2) + "\n")
            print(ziel)


def platzierung(gs: str, zeit: str) -> tuple[Image.Image, int, int]:
    """Sprite in Bühnengröße und seine linke obere Ecke in Hintergrundpixeln (mit Seitenreserve)."""
    v = vorlage(gs, zeit)
    fuss = json.loads((ORDNER / "vorlagen" / f"{gs}{'-winter' if zeit == 'winter' else ''}.json").read_text())["fuss"]
    x, y, b = LAGE[gs]
    h = round(b * v.height / v.width)
    s = v.resize((b, h), Image.LANCZOS)
    return s, round(x - fuss[0] * b) + RESERVE, round(y - fuss[1] * h)


def fenster(gs: str, zeit: str) -> tuple[tuple[int, int, int, int], Image.Image, Image.Image, Image.Image]:
    """Fensterrechteck (Hintergrundpixel, 16:9), leerer Hintergrund, mit Gebäude, Gebäude-Alpha – je in Arbeitsgröße."""
    hg = Image.open(BILDER / f"hof/hof-{zeit}.webp").convert("RGB")
    s, x0, y0 = platzierung(gs, zeit)
    pad = 0.45 * max(s.size)
    w = max(s.width + 2 * pad, (s.height + 2 * pad) * 16 / 9)
    h = w * 9 / 16
    cx, cy = x0 + s.width / 2, y0 + s.height * 0.55
    fx = min(max(0, cx - w / 2), hg.width - w)
    fy = min(max(0, cy - h / 2), hg.height - h)
    r = (round(fx), round(fy), round(fx + w), round(fy + h))
    leer = hg.crop(r)
    mit = leer.convert("RGBA")
    mit.alpha_composite(s, (x0 - r[0], y0 - r[1]))
    alpha = Image.new("L", leer.size, 0)
    alpha.paste(s.getchannel("A"), (x0 - r[0], y0 - r[1]))
    return r, leer.resize(ARBEIT, Image.LANCZOS), mit.convert("RGB").resize(ARBEIT, Image.LANCZOS), \
        alpha.resize(ARBEIT, Image.LANCZOS)


def _erzeugen(text: str, roh: Path, ref: Path, seed: int) -> float:
    import qwen  # noqa: PLC0415
    for versuch in range(4):
        try:
            return qwen.erzeugen(text, roh, breite=ARBEIT[0], hoehe=ARBEIT[1], seed=seed, turbo=True, referenzen=[ref])
        except Exception as fehler:  # noqa: BLE001 – GPU wird geteilt
            print(f"  Versuch {versuch + 1} fehlgeschlagen: {fehler}", flush=True)
            time.sleep(15)
    raise RuntimeError(f"{roh}: kein Bild")


def matte(leer: Image.Image, mit: Image.Image, alpha: Image.Image, roh: Image.Image) -> tuple[Image.Image, dict]:
    """Ergebnis richten, Farben angleichen, Differenzmatte gegen den leeren Hintergrund. Rückgabe RGBA (Arbeitsgröße)."""
    erg, werte = richten(mit, roh)
    a0 = np.asarray(alpha, np.float32) / 255 > 0.3
    nah = ndimage.binary_dilation(a0, iterations=40)
    fern = ~ndimage.binary_dilation(a0, iterations=90)
    e = np.asarray(erg.convert("RGB"), np.float32)
    b = np.asarray(leer, np.float32)
    # Farbdrift des Modells: nur ein Versatz je Kanal aus der Umgebung (eine Steigung verfälschte das Gebäude)
    e += np.clip(b[fern].mean(axis=0) - e[fern].mean(axis=0), -15, 15)
    glatt = lambda x: ndimage.gaussian_filter(x, (1.5, 1.5, 0))  # noqa: E731
    d = np.abs(glatt(e) - glatt(b)).max(axis=2)
    roh_alpha = np.clip((d - 7) / 20, 0, 1) * nah
    # Oberer Teil des Gebäudes bleibt immer (verschneite Dächer heben sich vom Schnee nicht ab); unten entscheidet die
    # Matte, dort liegt der mitgebrachte Bodenfleck
    zeilen = np.where(a0.any(axis=1))[0]
    oben = np.zeros_like(a0)
    if len(zeilen):
        oben[: int(zeilen.max() - 0.3 * (zeilen.max() - zeilen.min()))] = True
    fest = ndimage.binary_fill_holes((roh_alpha > 0.5) | (ndimage.binary_erosion(a0, iterations=3) & oben))
    fest = ndimage.binary_opening(fest, iterations=2)
    lab, n = ndimage.label(fest)
    if n:                                     # nur der zusammenhängende Teil mit dem Gebäude
        groesste = np.argmax(ndimage.sum(fest, lab, range(1, n + 1))) + 1
        fest = lab == groesste
    saum = ndimage.binary_dilation(fest, iterations=14)
    alpha_neu = np.where(fest, 1.0, roh_alpha * saum)
    alpha_neu = ndimage.gaussian_filter(alpha_neu, 0.8)
    rgba = np.dstack([np.clip(e, 0, 255), alpha_neu * 255]).astype(np.uint8)
    werte_kurz = {"rest": werte.get("gerichtet", {}).get("rest"),
                  "massstab": werte.get("ausgleich", {}).get("massstab_x"),
                  "deckung_gebaeude": round(float((alpha_neu > 0.5)[a0].mean()), 3),
                  "ausserhalb_gebaeude": round(float(((alpha_neu > 0.5) & ~a0).sum() / max(1, a0.sum())), 3)}
    return Image.fromarray(rgba, "RGBA"), werte_kurz


def erzeugen(liste: list[str], zeiten: list[str], seeds: list[int]) -> None:
    import qwen  # noqa: PLC0415
    for gs in liste:
        for zeit in zeiten:
            o = ORDNER / gs / zeit
            o.mkdir(parents=True, exist_ok=True)
            r, leer, mit, alpha = fenster(gs, zeit)
            leer.save(o / "leer.png"); mit.save(o / "ref.png"); alpha.save(o / "alpha.png")
            wiese, gras, erde = BODEN[zeit]
            text = PROMPT.format(was=GEBAEUDE[gs.split("-")[0]], wiese=wiese, gras=gras, erde=erde) + VERWEIS
            for seed in seeds:
                roh = o / f"s{seed}.png"
                if not roh.exists():
                    dauer = _erzeugen(text, roh, o / "ref.png", seed)
                else:
                    dauer = 0
                bild, werte = matte(leer, mit, alpha, Image.open(roh))
                bild.save(o / f"s{seed}-matte.png")
                (o / f"s{seed}.json").write_text(json.dumps({
                    "art": "bodenkontakt", "schluessel": schluessel(gs, zeit), "seed": seed, "prompt": text,
                    "fenster_hintergrund": list(r), "hintergrund": f"hof/hof-{zeit}",
                    "vorlage": json.loads((ORDNER / "vorlagen" / f"{gs}{'-winter' if zeit == 'winter' else ''}.json")
                                          .read_text()),
                    "lage": list(LAGE[gs]), "stil": GEWAEHLT, "modell": qwen.MODELL_TURBO, "werkzeug": WERKZEUG,
                    "messung": werte, "dauer": round(dauer, 1)}, ensure_ascii=False, indent=2) + "\n")
                print(f"{gs} {zeit} s{seed}: {dauer:.0f} s · {werte}", flush=True)


def _auf_wiese(gs: str, zeit: str, stem: str) -> Image.Image:
    o = ORDNER / gs / zeit
    leer = Image.open(o / "leer.png").convert("RGBA")
    leer.alpha_composite(Image.open(o / f"{stem}-matte.png"))
    return leer.convert("RGB")


def bogen(liste: list[str], zeiten: list[str]) -> None:
    for gs in liste:
        teile = []
        for zeit in zeiten:
            o = ORDNER / gs / zeit
            reihe = [("vorher", Image.open(o / "ref.png"))]
            for js in sorted(o.glob("s*.json")):
                reihe.append((js.stem, _auf_wiese(gs, zeit, js.stem)))
            w = 520
            blatt = Image.new("RGB", (len(reihe) * (w + 6), round(w * 928 / 1664) + 24), (250, 247, 240))
            for i, (titel, bild) in enumerate(reihe):
                blatt.paste(bild.resize((w, round(w * 928 / 1664))), (i * (w + 6), 24))
                ImageDraw.Draw(blatt).text((i * (w + 6) + 4, 3), f"{gs} {zeit} {titel}", fill=(40, 30, 20), font=schrift(15))
            teile.append(blatt)
        aus = Image.new("RGB", (max(t.width for t in teile), sum(t.height + 6 for t in teile)), (250, 247, 240))
        y = 0
        for t in teile:
            aus.paste(t, (0, y)); y += t.height + 6
        ziel = PROBEBILDER / f"boden-{gs}.jpg"
        aus.save(ziel, quality=84)
        print(ziel)


def liefern(paare: list[str], zeiten: list[str]) -> None:
    """Matte auf Bühnengröße, auf den Umriss zuschneiden, liefern; Anker je Jahreszeit ausgeben."""
    anker = {}
    for paar in paare:
        gs, _, seed = paar.partition("=")
        seeds = dict(s.split(":") for s in seed.split(",")) if ":" in seed else {z: seed for z in zeiten}
        for zeit in zeiten:
            o = ORDNER / gs / zeit
            meta = json.loads((o / f"s{seeds[zeit]}.json").read_text())
            fx0, fy0, fx1, fy1 = meta["fenster_hintergrund"]
            m = Image.open(o / f"s{seeds[zeit]}-matte.png").resize((fx1 - fx0, fy1 - fy0), Image.LANCZOS)
            bb = m.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
            teil = m.crop(bb)
            a = np.asarray(teil).copy()
            a[a[..., 3] == 0, :3] = 0
            k = schluessel(gs, zeit)
            ziel = BILDER / f"{k}.webp"
            Image.fromarray(a).save(ziel, quality=86, alpha_quality=90, method=6)
            (BILDER / f"{k}-schatten.webp").unlink(missing_ok=True)
            herkunft_schreiben(ziel, {**meta, "geliefert": time.strftime("%Y-%m-%d %H:%M"), "stem": f"s{seeds[zeit]}"})
            x0 = fx0 + bb[0] - RESERVE
            y0 = fy0 + bb[1]
            anker[k] = (x0, y0, teil.width, teil.height)
            print(f"{k} ← {gs}/{zeit}/s{seeds[zeit]} · Bühne {x0},{y0} {teil.width}×{teil.height}")
    subprocess.run([sys.executable, "-I", str(WURZEL / "packages/app/werkzeuge/raumbilder.py")], check=True)
    m = json.loads((BILDER / "manifest.json").read_text())
    print("\n// Anker für daten/hof.ts (Fußpunkt laut Manifest, Breite des Bilds)")
    for k, (x0, y0, w, h) in anker.items():
        u, v = m[k]["fuss"]
        name = k.removeprefix("hof/")
        name = name if name.count("-") == 2 else f"{name}-sommer"
        print(f"    '{name}': {{ x: {round(x0 + u * w)}, y: {round(y0 + v * h)}, b: {w} }},")


def main() -> None:
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    opt = {k: v for k, _, v in (a[2:].partition("=") for a in sys.argv[1:] if a.startswith("--"))}
    zeiten = opt["zeit"].split(",") if "zeit" in opt else list(ZEITEN)
    befehl, rest = (args[0], args[1:]) if args else ("", [])
    liste = list(LAGE) if not rest or rest == ["alle"] else rest
    if befehl == "vorlagen":
        vorlagen_sichern()
    elif befehl == "erzeugen":
        erzeugen(liste, zeiten, [int(s) for s in opt.get("seeds", "3,4").split(",")])
    elif befehl == "bogen":
        bogen(liste, zeiten)
    elif befehl == "liefern":
        liefern(rest, zeiten)
    else:
        raise SystemExit(__doc__)


if __name__ == "__main__":
    main()
