"""Vorhandene Bilder der App in den gewählten Stil umzeichnen (ADR 0015), richten, prüfen, sichten und liefern.

Übernommen aus der Probe prototypen/stilproben/raeume-umzeichnen/ (Verfahren, Prompt-Fassungen und Messwerte dort im
README; Ablauf in design/grafik/papiertheater-umsetzung.md, Abschnitt 5.2). Das Bild der App ist die Vorlage, nur die
Technik ändert sich; nach dem Richten passen Anker, Masken, Flächen und Schatten-Ebenen der App weiter.

Fassungen (Prompt-Vorlagen aus werkzeuge/stile/proben.py, Stil-Sätze aus werkzeuge/stile/stile.py):
    a       Innenräume: UMZEICHNEN mit Stil.szene (Papierbühne)                     – Standard für Innenräume
    dunkel  wie a, die Türöffnungen über den Halbtüren bleiben dunkel (Schraffur)   – Standard für stall/stall-*
    filz    wie a, die grüne Filztafel bleibt eine durchscheinende Lasur             – Standard für kontor/kontor-*
    ziegel  wie a, die Ziegelwände bleiben rötlich                                    – Standard für box/box-nest
    farbig  wie a, Holz, Bücher, Messing und Glas mit benannten Lasurfarben           – Standard für labor/labor-*
    farbig-box, farbig-nest, farbig-wiese  dasselbe für die Boxansicht (Bretter, Stroh;  – Standard für box/box-*
            im Nest dazu die Ziegel, auf der Wiese Wiese und Himmel)
    c       Übersicht, Stadt, Außenräume: UMZEICHNEN_GENAU mit Stil.aussen          – Standard für hof/, stadt/,
            (nur das Druckbild, Farben benannt, ohne Bühne)                           haendlerhof/
    objekt  Sprites: UMZEICHNEN_OBJEKT mit Stil.objekt; das Sprite liegt vergrößert   – Standard für Bilder mit Alpha
            auf grauer Unterlage, das Ergebnis bekommt das Alpha der Vorlage

Aufruf (aus dem Projektwurzelverzeichnis; erzeugt lokal über ComfyUI, nacheinander):
    python3 -I werkzeuge/raeume/umzeichnen.py liste [schlüssel|muster* …]
    python3 -I werkzeuge/raeume/umzeichnen.py erzeugen <schlüssel|muster*> … [--seeds=3,4,5,6] [--fassung=a|c|objekt]
                                                                             [--zeit=winter] [--hell|--licht] [--neu]
    python3 -I werkzeuge/raeume/umzeichnen.py messen <schlüssel|muster*> …       # Kennzahlen und Urteil neu
    python3 -I werkzeuge/raeume/umzeichnen.py bogen <schlüssel|muster*> … [--ziel=pfad.jpg]
    python3 -I werkzeuge/raeume/umzeichnen.py anker <schlüssel> <stem>             # Anker-Bild und Überlagerung
    python3 -I werkzeuge/raeume/umzeichnen.py liefern <schlüssel>=<stem> … [--trotzdem] [--app=ordner]
    python3 -I werkzeuge/raeume/umzeichnen.py flicken <schlüssel> <stem> x0,y0,x1,y1 …  # Pseudo-Schrift → <stem>f

Schlüssel sind die der App (packages/app/src/raeume/bilder/<schlüssel>.webp, z. B. „hof/hof-sommer“, „labor/labor-2“,
„hof/stall-2“); Stems heißen „<fassung>-s<seed>“ (mit --hell „<fassung>h-s<seed>“, mit --licht „<fassung>p-s<seed>“, Fassung c außerhalb des Sommers
„c-<jahreszeit>-s<seed>“: die Farben im Satz folgen der Jahreszeit im Schlüssel oder --zeit=). Alles Erzeugte liegt in
roh/papier/umzeichnen/<schlüssel>/ (nicht versioniert):
    vorlage.webp, vorlage.json   Kopie des App-Bilds beim ersten Umzeichnen (nach dem Liefern ist das App-Bild ersetzt)
    ref.png, ref-hell.png        Vorlage in Arbeitsgröße, wie sie ans Modell geht
    <stem>.png                   Rohbild des Modells (Arbeitsgröße)
    <stem>.webp                  gerichtet (Hintergrund) bzw. freigestellt mit dem Alpha der Vorlage (Sprite), in der
                                 Größe der Vorlage – das wird geliefert
    <stem>.json                  Herkunft (Prompt, Seed, Vorlage, Modell …), Messwerte und Urteil
    <stem>-anker.jpg             nach `anker`: Anker und Flächen der App, Überlagerung der Kanten

Urteil: „niete: …“ (Original mit Flecken, verzogen, nicht deckungsgleich, Silhouette verändert) → nicht liefern,
anderen Seed nehmen. Sonst „ansehen“: Papierrand, Kulissenschatten, fremde Inhalte, Text, Farbdrift prüft das Auge.
"""

from __future__ import annotations

import fnmatch
import json
import shutil
import subprocess
import sys
import time
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

HIER = Path(__file__).resolve().parent
sys.path.insert(0, str(HIER))
sys.path.insert(0, str(HIER.parent / "comfyui"))
from bausteine import (GEWAEHLT, VERWEIS, PAPIER, PROBEBILDER, SATZ, STIL_GEWAEHLT, WURZEL, blob_sha1,  # noqa: E402
                       herkunft_schreiben)
from proben import UMZEICHNEN, UMZEICHNEN_GENAU, UMZEICHNEN_OBJEKT  # noqa: E402  (werkzeuge/stile, über bausteine)
from richten import (GRUND, _feld, ankerbild, ankermasse, ausgleich, grau, kanten, restfeld, richten,  # noqa: E402
                     schrift, sprite_blatt, sprite_freistellen)

APP_BILDER = WURZEL / "packages" / "app" / "src" / "raeume" / "bilder"
MANIFEST = APP_BILDER / "manifest.json"
ORDNER = PAPIER / "umzeichnen"
SEEDS = (3, 4, 5, 6)            # Seed 1 (und bei Außenbildern Seed 2) gab das Original mit Flecken zurück
AUSSEN = ("hof/", "stadt/", "haendlerhof/")     # Hintergründe mit Fassung c
WERKZEUG = "werkzeuge/raeume/umzeichnen.py"
# Fensterausblick im Kontor: Ausschnitt der Übersicht je Jahreszeit (wie AUSBLICK_AUSSCHNITT in app_liefern.py);
# `liefern` schneidet ihn mit jeder gelieferten Übersicht neu zu, damit der Blick aus dem Fenster im Stil bleibt.
AUSBLICK_AUSSCHNITT = (1200, 0, 1365, 300)

ZEITEN = ("fruehling", "sommer", "herbst", "winter")
# Stall von vorn: Mit Fassung a wurden die dunklen Türöffnungen in 12 von 12 Seeds zu hellen, leeren Boxen (der Satz
# verlangt helles Papier). Dahinter muss der Körper des Drachen im Dunkeln verschwinden, also bleiben sie dunkel.
DUNKLE_OEFFNUNGEN = ("The tall door openings above the half doors stay dark and empty: filled edge to edge with dense "
                     "dark brown ink cross-hatching, evenly dark without any glow, nothing visible inside them.")
# Kontor: Die grüne Filztafel an der Wand wurde mit Fassung a in 24 von 24 Seeds eine deckende grüne Fläche.
FILZTAFEL = ("The green felt board on the wall is only a pale, transparent green watercolour wash over the paper, with "
             "fine ink hatching showing through, never a solid flat green.")
# Nische im Bruthaus (Boxansicht Nest): Mit Fassung a wurden die roten Ziegelwände in 6 von 6 Seeds weiß.
ZIEGEL = ("The brick walls keep their warm brick-red colour as a light, transparent red-brown watercolour wash over "
          "the ink drawing of the bricks, clearly reddish, not white.")
# Labor: Mit Fassung a wurde das Labor blass (mittlere Sättigung 0,23–0,26 gegen 0,35 im Kontor, Holz grau): Der
# Satz „pale, restrained washes“ bleicht helle Räume ohne benannte Farbe aus. Der Satz benennt die Farben der Dinge,
# nicht die der Fenster (benannte Landschaftsfarben zogen Bäume in die Fenster, papiertheater-umsetzung.md 6) und
# keinen Teppich („the rug in deep red“ legte in Labor 1, das keinen hat, rote Läufer unter die Tische).
FARBIG = ("The watercolour washes are clearly coloured like the rest of the house, as in a hand-coloured print: the "
          "wooden tables, shelves, cupboards, beams and floorboards in warm honey-brown and chestnut tones, the book "
          "spines in muted red, green, blue and ochre, brass in warm golden ochre and glass bottles in amber and "
          "green; the plastered walls stay a light warm cream. Still transparent washes with the "
          "ink lines showing through, never grey and never opaque.")
# Boxansicht (2026-11-15, Auftraggeber: „Ja, neu zeichnen.“): derselbe Mangel wie im Labor (graue Bretter, Sättigung
# 0,25–0,28). Der Labor-Satz nennt Bücher und Glasflaschen und zöge sie in die Box; je Raum deshalb nur, was dort ist.
# Das Stroh bleibt blass strohgelb (kräftig benanntes Gelb wird orange), die Bretter warm, aber hell genug, dass sich
# blasse Drachen (Funkendrache, Himmelsdrache) davor abheben.
_FARBIG_SCHLUSS = " Still transparent washes with the ink lines showing through, never grey and never opaque."
FARBIG_BOX = ("The watercolour washes are clearly coloured like the rest of the house, as in a hand-coloured print: the "
              "wooden plank walls, posts, beams, the shelf and the hay rack in light warm honey-brown wood tones; the "
              "straw on the floor stays pale golden straw-yellow, never orange; iron fittings in dark grey; the light "
              "in the small window stays pale." + _FARBIG_SCHLUSS)
FARBIG_NEST = (ZIEGEL + " The wooden posts, beams, the shelf and the hay rack are washed in light warm honey-brown wood "
               "tones; the straw on the floor stays pale golden straw-yellow, never orange." + _FARBIG_SCHLUSS)
FARBIG_WIESE = ("The watercolour washes are clearly coloured like the rest of the house, as in a hand-coloured print: "
                "the wooden shelter in light warm honey-brown wood tones, the meadow in fresh soft greens, the sky in a "
                "pale clear blue; straw stays pale golden straw-yellow, never orange." + _FARBIG_SCHLUSS)
# Fassung je Schlüssel-Präfix (Hintergründe; sonst a bzw. c)
FASSUNG_JE_PRAEFIX = {"stall/stall-": "dunkel", "kontor/kontor-": "filz", "box/box-nest": "farbig-nest",
                      "box/box-stall": "farbig-box", "box/box-wiese": "farbig-wiese", "labor/labor-": "farbig"}
FASSUNGEN = {
    "a": lambda zeit="": UMZEICHNEN.format(stil=SATZ["szene"]),
    "dunkel": lambda zeit="": UMZEICHNEN.replace(" Keep exactly", f" {DUNKLE_OEFFNUNGEN} Keep exactly").format(
        stil=SATZ["szene"]),
    "filz": lambda zeit="": UMZEICHNEN.replace(" Keep exactly", f" {FILZTAFEL} Keep exactly").format(stil=SATZ["szene"]),
    "ziegel": lambda zeit="": UMZEICHNEN.replace(" Keep exactly", f" {ZIEGEL} Keep exactly").format(stil=SATZ["szene"]),
    "farbig": lambda zeit="": UMZEICHNEN.replace(" Keep exactly", f" {FARBIG} Keep exactly").format(stil=SATZ["szene"]),
    "farbig-box": lambda zeit="": UMZEICHNEN.replace(" Keep exactly", f" {FARBIG_BOX} Keep exactly").format(
        stil=SATZ["szene"]),
    "farbig-nest": lambda zeit="": UMZEICHNEN.replace(" Keep exactly", f" {FARBIG_NEST} Keep exactly").format(
        stil=SATZ["szene"]),
    "farbig-wiese": lambda zeit="": UMZEICHNEN.replace(" Keep exactly", f" {FARBIG_WIESE} Keep exactly").format(
        stil=SATZ["szene"]),
    # c: Farben der Jahreszeit der Vorlage (mit den Sommerfarben wurde die Winter-Übersicht zur Sommerwiese)
    "c": lambda zeit="": UMZEICHNEN_GENAU.format(stil=STIL_GEWAEHLT.satz_aussen(zeit)),
    "objekt": lambda zeit="": UMZEICHNEN_OBJEKT.format(stil=SATZ["objekt"]),
}


def jahreszeit(schluessel: str) -> str:
    """Jahreszeit aus dem Schlüssel („hof/hof-winter“ → winter); ohne Angabe Sommer."""
    return next((z for z in ZEITEN if z in schluessel), "sommer")


# ================================================================ Vorlage

def manifest() -> dict:
    return json.loads(MANIFEST.read_text())


def schluessel_waehlen(muster: list[str]) -> list[str]:
    """Schlüssel der App aus Namen oder Mustern (ohne Schatten-Ebenen und Platzhalter)."""
    alle = [k for k, e in manifest().items() if not k.endswith("-schatten") and not e.get("platzhalter")]
    aus: list[str] = []
    for m in muster:
        treffer = [k for k in alle if fnmatch.fnmatch(k, m)] if any(c in m for c in "*?[") else [m]
        for k in treffer:
            if k not in alle:
                raise SystemExit(f"Unbekannter Schlüssel: {k}")
            if k not in aus:
                aus.append(k)
    return aus


def ordner(schluessel: str) -> Path:
    return ORDNER / schluessel


def vorlage_pfad(schluessel: str) -> Path:
    """Gesicherte Vorlage; beim ersten Aufruf aus der App kopiert. Ist das App-Bild schon umgezeichnet und fehlt die
    Kopie, bricht es ab: Dann die Vorlage aus der Git-Geschichte holen (Hinweis in der Meldung)."""
    ziel = ordner(schluessel) / "vorlage.webp"
    if ziel.exists():
        return ziel
    app = APP_BILDER / f"{schluessel}.webp"
    herkunft = app.with_name(app.stem + ".herkunft.json")
    if herkunft.exists() and json.loads(herkunft.read_text()).get("art") == "umgezeichnet":
        raise SystemExit(f"{schluessel}: Das App-Bild ist schon umgezeichnet und die Vorlage fehlt in {ziel}. Alte "
                         f"Fassung holen: git log -- {app.relative_to(WURZEL)}; git show <rev>:{app.relative_to(WURZEL)}"
                         f" > {ziel}")
    ziel.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(app, ziel)
    ziel.with_suffix(".json").write_text(json.dumps({
        "schluessel": schluessel, "quelle": str(app.relative_to(WURZEL)), "blob": blob_sha1(app),
        "kopiert": time.strftime("%Y-%m-%d %H:%M")}, ensure_ascii=False, indent=2) + "\n")
    return ziel


def vorlage(schluessel: str) -> Image.Image:
    return Image.open(vorlage_pfad(schluessel))


def ist_sprite(bild: Image.Image) -> bool:
    return bild.mode in ("RGBA", "LA") and int(np.asarray(bild.getchannel("A")).min()) < 255


def fassung_standard(schluessel: str) -> str:
    if ist_sprite(vorlage(schluessel)):
        return "objekt"
    for praefix, f in FASSUNG_JE_PRAEFIX.items():
        if schluessel.startswith(praefix):
            return f
    return "c" if schluessel.startswith(AUSSEN) else "a"


def arbeitsgroesse(bild: Image.Image) -> tuple[int, int]:
    """Arbeitsgröße des Modells: Bühne 1600 × 900 → 1664 × 928 (wie die Raum-Pipeline), Panoramen auf Höhe 928 mit
    Breite in 16er-Schritten (2607 → 2688), Sprites 1024 × 1024."""
    if ist_sprite(bild):
        return 1024, 1024
    b, h = bild.size
    if (b, h) == (1600, 900):
        return 1664, 928
    return max(16, round(b * 928 / h / 16) * 16), 928


HELL_ENDUNG = {"": "", "grau": "h", "papier": "p"}


def referenz(schluessel: str, hell: str) -> Path:
    """Vorlage als PNG in Arbeitsgröße (Sprites auf grauer Unterlage). `hell`: zur Hälfte mit Papierweiß mischen –
    „grau“ (--hell) entsättigt vorher zur Hälfte (Probe: im Händlerhof das gleichmäßigste Ergebnis; gegen
    Flecken-Nieten wirkungslos), „papier“ (--licht) nicht. Vorsicht: Mit „grau“ wurde Labor 1 blass (Sättigung 0,23
    gegen 0,35 im Kontor) – das Modell übernimmt die halbierte Farbe; für Innenräume „papier“ nehmen."""
    v = vorlage(schluessel)
    ziel = ordner(schluessel) / f"ref{'-hell' if hell == 'grau' else '-licht' if hell == 'papier' else ''}.png"
    arbeit = arbeitsgroesse(v)
    if ist_sprite(v):
        sprite_blatt(v, arbeit).save(ziel)
        return ziel
    bild = v.convert("RGB").resize(arbeit, Image.LANCZOS)
    if hell == "grau":
        bild = Image.blend(bild, bild.convert("L").convert("RGB"), 0.5)
    if hell:
        bild = Image.blend(bild, Image.new("RGB", bild.size, (250, 244, 228)), 0.5)
    bild.save(ziel)
    return ziel


# ================================================================ Erzeugen und Auswerten

def _erzeugen(text: str, roh: Path, groesse: tuple[int, int], seed: int, ref: Path) -> float:
    import qwen  # noqa: PLC0415
    for versuch in range(4):
        try:
            return qwen.erzeugen(text, roh, breite=groesse[0], hoehe=groesse[1], seed=seed, turbo=True,
                                 referenzen=[ref])
        except Exception as fehler:  # noqa: BLE001 – GPU wird geteilt: Zeitüberschreitungen wiederholen
            print(f"  Versuch {versuch + 1} fehlgeschlagen: {fehler}", flush=True)
            time.sleep(15)
    raise RuntimeError(f"{roh.name}: nach vier Versuchen kein Bild")


def flicken(schluessel: str, stem: str, rechtecke: list[str]) -> None:
    """Pseudo-Schrift entfernen (Abnahmekriterium „Räume“ 5, z. B. auf der Skelett-Tafel im Labor): in den Rechtecken
    (Bildpixel x0,y0,x1,y1) dünne dunkle Striche durch das Papier ersetzen (Rangfilter 11 × 11, geglättet, an das
    umgebende Papier angeglichen, weiche Ränder). Schreibt <stem>f.webp und <stem>f.json; geliefert wird <stem>f."""
    from PIL import ImageFilter  # noqa: PLC0415
    o = ordner(schluessel)
    im = Image.open(o / f"{stem}.webp").convert("RGB")
    a = np.asarray(im, np.float32)
    papier = np.asarray(im.filter(ImageFilter.RankFilter(11, 85)).filter(ImageFilter.GaussianBlur(2.5)), np.float32)
    m = np.zeros(a.shape[:2], np.float32)
    for r in rechtecke:
        x0, y0, x1, y1 = map(int, r.split(","))
        m[y0:y1, x0:x1] = 1
        rand = a[max(0, y0 - 8):y1 + 8, max(0, x0 - 8):x1 + 8].reshape(-1, 3)
        hell = rand[rand.mean(1) > np.percentile(rand.mean(1), 40)]
        papier[y0:y1, x0:x1] += hell.mean(0) - papier[y0:y1, x0:x1].reshape(-1, 3).mean(0)
    w = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2)), np.float32)[..., None] / 255
    Image.fromarray(np.clip(a * (1 - w) + papier * w, 0, 255).astype(np.uint8)).save(o / f"{stem}f.webp", lossless=True)
    meta = json.loads((o / f"{stem}.json").read_text())
    meta["nachbearbeitet"] = (f"Pseudo-Schrift entfernt (Kriterium „Räume 5“): in den Rechtecken {' '.join(rechtecke)} "
                              f"Striche durch das umgebende Papier ersetzt (Rangfilter 11 × 11); {WERKZEUG} flicken")
    meta["stem_vor_flicken"] = stem
    (o / f"{stem}f.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n")
    print(f"{schluessel} {stem}f: {len(rechtecke)} Rechtecke geflickt")


def auswerten(schluessel: str, stem: str) -> dict:
    """Rohbild richten (Hintergrund) bzw. freistellen (Sprite), <stem>.webp schreiben, Messwerte und Urteil ins JSON."""
    o = ordner(schluessel)
    v = vorlage(schluessel)
    roh = Image.open(o / f"{stem}.png")
    if ist_sprite(v):
        bild, werte = sprite_freistellen(v, roh)
        a = np.asarray(bild).copy()
        a[a[..., 3] == 0, :3] = 0
        Image.fromarray(a).save(o / f"{stem}.webp", quality=92, alpha_quality=95, method=6)
    else:
        bild, werte = richten(v, roh)
        bild.save(o / f"{stem}.webp", quality=92, method=6)
    js = o / f"{stem}.json"
    meta = json.loads(js.read_text())
    meta["messung"] = {k: w for k, w in werte.items() if k not in ("nieten", "hinweise")}
    meta["urteil"] = ("niete: " + "; ".join(werte["nieten"])) if werte["nieten"] else "ansehen"
    if werte.get("hinweise"):
        meta["urteil"] += " (" + "; ".join(werte["hinweise"]) + ")"
    js.write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n")
    return meta


def kurzzeile(meta: dict) -> str:
    m = meta.get("messung", {})
    teile = [f"dunkel {m.get('stil', {}).get('dunkel_anteil', 0):.0%}"]
    if "ausgleich" in m:
        teile.append(f"Maßstab {m['ausgleich']['massstab_x']:.3f}×{m['ausgleich']['massstab_y']:.3f}")
    rest = m.get("gerichtet", {}).get("rest", {})
    if rest:
        teile.append(f"Rest {rest['versatz_median_px']} px, {rest['anteil_bis_3px']:.0%} ≤ 3 px")
    if "silhouette" in m:
        teile.append(f"IoU {m['silhouette']['iou']:.3f}, Saum {m['silhouette']['unterlage_im_randband']:.0%}")
    return " · ".join(teile)


def erzeugen(schluessel_liste: list[str], seeds: tuple[int, ...], fassung: str | None, hell: str, neu: bool,
             zeit: str | None = None) -> None:
    import qwen  # noqa: PLC0415
    for k in schluessel_liste:
        v = vorlage(k)
        f = fassung or fassung_standard(k)
        if hell and ist_sprite(v):
            raise SystemExit("--hell und --licht gelten nur für Hintergründe")
        ref = referenz(k, hell)
        z = (zeit or jahreszeit(k)) if f == "c" else ""
        text = FASSUNGEN[f](z)
        arbeit = arbeitsgroesse(v)
        for seed in seeds:
            stem = f"{f}{HELL_ENDUNG[hell]}{'-' + z if z and z != 'sommer' else ''}-s{seed}"
            roh = ordner(k) / f"{stem}.png"
            if roh.exists() and not neu:
                continue
            dauer = _erzeugen(text, roh, arbeit, seed, ref)
            vjs = json.loads((ordner(k) / "vorlage.json").read_text())
            (ordner(k) / f"{stem}.json").write_text(json.dumps({
                "art": "umgezeichnet", "schluessel": k, "fassung": f, **({"jahreszeit": z} if z else {}), "seed": seed,
                "vorlage": vjs["quelle"], "vorlage_blob": vjs["blob"], "vorlage_aufgehellt": {"": False, "grau": True, "papier": "ohne Entsättigung"}[hell],
                **({"vorlage_geflickt": vjs["geflickt"]} if vjs.get("geflickt") else {}),
                "vorlage_groesse": list(v.size), "arbeitsgroesse": list(arbeit),
                **({"unterlage": list(GRUND)} if ist_sprite(v) else {}),
                "stil": GEWAEHLT, "modell": qwen.MODELL_TURBO, "werkzeug": WERKZEUG, "prompt": text,
                "dauer": round(dauer, 1)}, ensure_ascii=False, indent=2) + "\n")
            meta = auswerten(k, stem)
            print(f"{k} {stem}: {dauer:.0f} s · {kurzzeile(meta)} · {meta['urteil']}", flush=True)


def messen(schluessel_liste: list[str]) -> None:
    for k in schluessel_liste:
        for roh in sorted(ordner(k).glob("*-s*.png")):
            meta = auswerten(k, roh.stem)
            print(f"{k} {roh.stem}: {kurzzeile(meta)} · {meta['urteil']}", flush=True)


# ================================================================ Sichten

def _zeile(bild: Image.Image, titel: str, breite: int, farbe=(40, 30, 20)) -> Image.Image:
    if bild.mode == "RGBA":
        grund = Image.new("RGBA", bild.size, (236, 226, 204, 255))
        grund.alpha_composite(bild)
        bild = grund
    hoehe = round(bild.height * breite / bild.width)
    blatt = Image.new("RGB", (breite, hoehe + 30), (250, 247, 240))
    blatt.paste(bild.convert("RGB").resize((breite, hoehe), Image.LANCZOS), (0, 30))
    ImageDraw.Draw(blatt).text((8, 5), titel, fill=farbe, font=schrift(16))
    return blatt


def _stapeln(zeilen: list[Image.Image], spalten: int) -> Image.Image:
    reihen = [zeilen[i:i + spalten] for i in range(0, len(zeilen), spalten)]
    breite = max(sum(b.width for b in r) + 8 * (len(r) - 1) for r in reihen)
    hoehe = sum(max(b.height for b in r) for r in reihen) + 8 * (len(reihen) - 1)
    blatt = Image.new("RGB", (breite, hoehe), (250, 247, 240))
    y = 0
    for r in reihen:
        x = 0
        for b in r:
            blatt.paste(b, (x, y))
            x += b.width + 8
        y += max(b.height for b in r) + 8
    return blatt


def bogen(schluessel_liste: list[str], ziel: Path | None) -> None:
    """Je Schlüssel ein Bogen: Vorlage und jedes Ergebnis (gerichtet bzw. mit Alpha) mit Kennzahlen und Urteil."""
    for k in schluessel_liste:
        v = vorlage(k)
        breite = 420 if ist_sprite(v) else (1400 if v.width > 2000 else 800)
        spalten = 4 if ist_sprite(v) else (1 if v.width > 2000 else 2)
        teile = [_zeile(v, f"Vorlage {k}", breite)]
        for js in sorted(ordner(k).glob("*-s*.json")):
            meta = json.loads(js.read_text())
            bild = js.with_suffix(".webp")
            if not bild.exists():
                continue
            niete = meta.get("urteil", "").startswith("niete")
            teile.append(_zeile(Image.open(bild), f"{js.stem}: {meta.get('urteil', '')} · {kurzzeile(meta)}", breite,
                                (170, 30, 20) if niete else (40, 30, 20)))
        aus = ziel if ziel and len(schluessel_liste) == 1 else PROBEBILDER / f"umzeichnen-{k.replace('/', '-')}.jpg"
        aus.parent.mkdir(parents=True, exist_ok=True)
        _stapeln(teile, spalten).save(aus, quality=84)
        print(aus)


def ueberlagerung(orig: Image.Image, erg: Image.Image) -> Image.Image:
    """Ergebnis aufgehellt, darüber die Strukturkanten der Vorlage in Rot, die des Ergebnisses in Blau."""
    basis = Image.blend(erg.convert("RGB"), Image.new("RGB", erg.size, (255, 255, 255)), 0.45)
    feld = np.asarray(basis).copy()
    ko, ke = kanten(grau(orig), 2.0, 0.07), kanten(grau(erg), 2.0, 0.07)
    feld[ke & ~ko] = (40, 90, 255)
    feld[ko & ~ke] = (235, 30, 30)
    feld[ko & ke] = (60, 20, 60)
    return Image.fromarray(feld)


def anker(schluessel: str, stem: str) -> None:
    v = vorlage(schluessel)
    bild = Image.open(ordner(schluessel) / f"{stem}.webp")
    masse = ankermasse(schluessel, v, bild) if not ist_sprite(v) else {}
    for name, w in masse.items():
        print(f"  {name:22s} {w['dx']:+3d} {w['dy']:+3d}  Güte {w['guete']:.2f}")
    if not masse:
        print("  keine Anker gefunden (Sprite oder errechnete Anker – Bild trotzdem ansehen)")
    breite = 1400 if v.width > 2000 else 1000
    teile = [_zeile(ankerbild(schluessel, bild, masse), "Anker (rot; dx, dy; Güte) und Flächen (gelb) der App", breite),
             _zeile(ueberlagerung(v.convert("RGB"), bild.convert("RGB")),
                    "Kanten: rot nur Vorlage, blau nur Ergebnis, dunkel beide", breite)]
    ziel = ordner(schluessel) / f"{stem}-anker.jpg"
    _stapeln(teile, 1).save(ziel, quality=84)
    print(ziel)


# ================================================================ Liefern

def liefern(paare: list[str], trotzdem: bool, app: Path | None) -> None:
    """Ergebnis unter demselben Schlüssel in die App legen, Herkunft daneben, Manifest nachziehen. Raumdaten,
    Masken und Schatten-Ebenen bleiben unverändert (bei Sprites ist das Alpha das der Vorlage)."""
    ziel_ordner = app or APP_BILDER
    gelieferte = []
    for paar in paare:
        k, _, stem = paar.partition("=")
        quelle = ordner(k) / f"{stem}.webp"
        meta = json.loads((ordner(k) / f"{stem}.json").read_text())
        if meta.get("urteil", "").startswith("niete") and not trotzdem:
            raise SystemExit(f"{k}={stem}: {meta['urteil']} – nicht geliefert (anderen Seed nehmen)")
        bild = Image.open(quelle)
        ziel = ziel_ordner / f"{k}.webp"
        ziel.parent.mkdir(parents=True, exist_ok=True)
        if bild.mode == "RGBA":
            bild.save(ziel, quality=86, alpha_quality=90, method=6)
        else:
            bild.convert("RGB").save(ziel, quality=80, method=6)
        herkunft_schreiben(ziel, {**{f: w for f, w in meta.items() if f != "messung"}, "stem": stem,
                                  "messung": meta.get("messung", {}),
                                  "geliefert": time.strftime("%Y-%m-%d %H:%M")})
        gelieferte.append((k, stem))
        print(f"{k} ← {stem} ({meta.get('urteil', '')})")
        if k.startswith("hof/hof-") and bild.mode != "RGBA":
            ausblick = ziel_ordner / f"kontor/ausblick-{k.removeprefix('hof/hof-')}.webp"
            r = (bild.width - 1600) // 2          # Seitenreserve: Ausschnitt im Kern
            x0, y0, x1, y1 = AUSBLICK_AUSSCHNITT
            bild.convert("RGB").crop((x0 + r, y0, x1 + r, y1)).resize((292, 532), Image.LANCZOS).save(ausblick, quality=82,
                                                                                                    method=6)
            herkunft_schreiben(ausblick, {"art": "abgeleitet", "aus": k, "stem": stem,
                                          "ausschnitt": list(AUSBLICK_AUSSCHNITT), "werkzeug": WERKZEUG,
                                          "geliefert": time.strftime("%Y-%m-%d %H:%M")})
            gelieferte.append((f"kontor/ausblick-{k.removeprefix('hof/hof-')}", f"Ausschnitt von {k} {stem}"))
            print(f"  {ausblick.relative_to(ziel_ordner)} ← Ausschnitt {list(AUSBLICK_AUSSCHNITT)}")
    if app:
        return
    skript = WURZEL / "packages" / "app" / "werkzeuge" / "raumbilder.py"
    subprocess.run([sys.executable, "-I", str(skript)], check=True)
    daten = manifest()
    for k, stem in gelieferte:
        if k in daten:
            daten[k]["quelle"] = f"{WERKZEUG}: {stem}" if stem.startswith("Ausschnitt") else f"{WERKZEUG}: {k} {stem}"
    MANIFEST.write_text(json.dumps(daten, indent=2, ensure_ascii=False) + "\n")
    subprocess.run([sys.executable, "-I", str(skript)], check=True)


# ================================================================ Erweitern (Seitenreserve)
#
# Die Bühne zeigt in breiten Formaten mehr vom Raum zur Seite (Raumdaten `seitenreserve`). Dafür werden die
# gelieferten Hintergründe links und rechts um RESERVE Bühnenpixel erweitert: das gelieferte Bild mittig auf einer
# breiten Leinwand (Ränder grau bzw. weichgezeichnet gespiegelt), das Modell malt die Ränder weiter; dann wird der
# Kern des Ergebnisses auf das gelieferte Bild gerichtet und das gelieferte Bild exakt wieder eingesetzt (weiche Naht
# NAHT px innerhalb der Kante). Anker, Masken und Flächen bleiben unverändert (x = 0 bleibt die linke Kante des Kerns).
# Varianten (Jahreszeiten) entstehen aus der erweiterten Basis (`--von`): deren Ränder um den Kern der Variante,
# Bearbeitung „die Ränder in dieselbe Jahreszeit wie die Mitte“ – so stimmen die Ränder der Varianten überein.
#
#   python3 -I werkzeuge/raeume/umzeichnen.py erweitern <schlüssel> … [--seeds=3,4] [--art=spiegel|grau]
#   python3 -I werkzeuge/raeume/umzeichnen.py erweitern hof/hof-winter --von=hof/hof-sommer:spiegel-s4 [--seeds=3,4]
#   python3 -I werkzeuge/raeume/umzeichnen.py erweitern-bogen <schlüssel> …
#   python3 -I werkzeuge/raeume/umzeichnen.py liefern-breit <schlüssel>=<stem> …
#
# Reserve: 1920 × 1080 mit Leiste braucht ≈ 60 px je Seite, 21:9 (2560 × 1080) ≈ 340 px; RESERVE deckt beides.
RESERVE = 344
NAHT = 32
ERW_ORDNER = PAPIER / "erweitern"
RAUM_TEXT = {
    "hof/": ("a hand-coloured map-like view of a meadow seen from high above, with a winding dirt path, fir forests "
             "and single trees", "No buildings, no fences, no building plots."),
    "kontor/": ("a study in a farmhouse with plastered walls above wooden panelling and a wooden floor",
                "Continue the walls, the panelling and the floor; no new doors."),
    "labor/": ("a laboratory hall with plastered walls, tall windows and a wooden floor",
               "Continue the walls and the floor."),
    "box/box-stall": ("the inside of a big wooden stable box with plank walls and straw on the floor",
                      "Continue the plank walls, the posts and the straw."),
    "box/box-nest": ("a nest niche with brick walls, wooden posts and straw on the floor",
                     "Continue the brick walls, the posts and the straw."),
    "box/box-wiese": ("an open wooden shelter standing on a sunny meadow", "Continue the meadow and the sky."),
}
ERWEITERN = ("This picture shows {raum} in the middle, with {raender} on the left and on the right. Extend the picture "
             "into these areas so that the scene continues naturally and seamlessly to the left and to the right, in "
             "the same perspective, the same light and the same drawing technique as the middle, all the way to the "
             "edges of the picture; the grey areas disappear completely. Keep the middle part exactly as it is. "
             "{zusatz} No people, no animals, no text. ")
ERWEITERN_ZEIT = ("This picture shows {raum}. The middle part shows it in {zeit}; the parts on the left and on the "
                  "right still show another season. Change only the left and right parts to the same {zeit} as the "
                  "middle, with the same colours, snow, leaves and blossoms as the middle; keep every tree, path and "
                  "shape exactly where it is and keep the middle part exactly as it is. ")


def raum_text(k: str) -> tuple[str, str]:
    return next(v for pr, v in RAUM_TEXT.items() if k.startswith(pr))


def erw_ordner(k: str) -> Path:
    return ERW_ORDNER / k


def kern_bild(k: str) -> Image.Image:
    """Gelieferter Hintergrund (Kern), beim ersten Mal gesichert – nach dem Liefern ist das App-Bild breiter."""
    o = erw_ordner(k)
    o.mkdir(parents=True, exist_ok=True)
    ziel = o / "kern.webp"
    if not ziel.exists():
        app = APP_BILDER / f"{k}.webp"
        bild = Image.open(app)
        if bild.width != 1600:
            raise SystemExit(f"{k}: App-Bild ist {bild.width} breit, Kern fehlt in {ziel}")
        shutil.copyfile(app, ziel)
        ziel.with_suffix(".json").write_text(json.dumps({"schluessel": k, "quelle": str(app.relative_to(WURZEL)),
                                                         "blob": blob_sha1(app)}, ensure_ascii=False, indent=2) + "\n")
    return Image.open(ziel).convert("RGB")


def _arbeit_breit(w: int) -> tuple[int, int]:
    return round(w * 928 / 900 / 16) * 16, 928


def erweitern_auswerten(k: str, stem: str) -> dict:
    """Rohbild auf die breite Leinwand strecken, Kern richten, gelieferten Kern einsetzen, Naht messen."""
    o = erw_ordner(k)
    kern = kern_bild(k)
    W = kern.width + 2 * RESERVE
    roh = Image.open(o / f"{stem}.png").convert("RGB").resize((W, kern.height), Image.LANCZOS)
    ko = grau(kern)
    teil = grau(roh.crop((RESERVE, 0, RESERVE + kern.width, kern.height)))
    fit = ausgleich(*_feld(ko, teil))
    meta = json.loads((o / f"{stem}.json").read_text())
    if not fit:
        meta["urteil"] = "niete: Kern nicht wiedergefunden"
        (o / f"{stem}.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n")
        return meta
    m = fit[0]
    rand = 80
    gross = Image.fromarray(np.pad(np.asarray(roh), ((rand, rand), (rand, rand), (0, 0)), mode="reflect"))
    R = RESERVE
    koeff = (m[0, 0], m[0, 1], m[0, 2] + R - m[0, 0] * R + rand, m[1, 0], m[1, 1], m[1, 2] - m[1, 0] * R + rand)
    ger = gross.transform((W, kern.height), Image.AFFINE, koeff, resample=Image.BICUBIC)
    a = np.asarray(ger, np.float32)
    kk = np.asarray(kern, np.float32)
    rest = restfeld(ko, grau(Image.fromarray(a[:, R:R + kern.width].astype(np.uint8))))
    # Naht: Unterschied zwischen gerichtetem Modellbild und Kern im Streifen innen an der Kante (weichgezeichnet)
    from scipy import ndimage  # noqa: PLC0415
    glatt = lambda x: ndimage.gaussian_filter(x, (2, 2, 0))  # noqa: E731
    d = np.abs(glatt(a[:, R:R + kern.width]) - glatt(kk)).mean(axis=2)
    naht = {"links": round(float(d[:, :NAHT].mean()), 1), "rechts": round(float(d[:, -NAHT:].mean()), 1),
            "kern_mitte": round(float(d[:, 400:-400].mean()), 1)}
    # Kern exakt einsetzen, weich über NAHT px innen an der Kante
    w = np.ones(kern.width, np.float32)
    rampe = np.linspace(0, 1, NAHT + 2)[1:-1]
    w[:NAHT], w[-NAHT:] = rampe, rampe[::-1]
    a[:, R:R + kern.width] = a[:, R:R + kern.width] * (1 - w[None, :, None]) + kk * w[None, :, None]
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(o / f"{stem}.webp", quality=92, method=6)
    massstab = max(abs(m[0, 0] - 1), abs(m[1, 1] - 1))
    nieten = []
    if massstab > 0.03:
        nieten.append(f"verzogen (Maßstab {m[0, 0]:.3f} × {m[1, 1]:.3f})")
    if not rest or rest["versatz_median_px"] > 2 or rest["anteil_bis_3px"] < 0.7:
        nieten.append(f"Kern nicht deckungsgleich ({rest})")
    meta["messung"] = {"ausgleich": {"massstab_x": round(float(m[0, 0]), 4), "massstab_y": round(float(m[1, 1]), 4)},
                       "kern_rest": rest, "naht": naht, "stil": stilmasse_breit(Image.fromarray(a.astype(np.uint8)))}
    meta["urteil"] = ("niete: " + "; ".join(nieten)) if nieten else "ansehen"
    (o / f"{stem}.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n")
    return meta


def stilmasse_breit(bild: Image.Image) -> dict:
    from richten import stilmasse  # noqa: PLC0415
    return stilmasse(bild)


def erweitern(schluessel_liste: list[str], seeds: tuple[int, ...], art: str, von: str | None, neu: bool) -> None:
    import qwen  # noqa: PLC0415
    for k in schluessel_liste:
        o = erw_ordner(k)
        kern = kern_bild(k)
        W = kern.width + 2 * RESERVE
        arbeit = _arbeit_breit(W)
        raum, zusatz = raum_text(k)
        if von:
            bk, _, bstem = von.partition(":")
            basis = Image.open(erw_ordner(bk) / f"{bstem}.webp").convert("RGB")
            leinwand = basis.copy()
            leinwand.paste(kern, (RESERVE, 0))
            zeit = {"fruehling": "spring with blossoming trees", "sommer": "summer", "herbst": "autumn with "
                    "yellow and red leaves", "winter": "winter with snow"}[jahreszeit(k)]
            prompt = ERWEITERN_ZEIT.format(raum=raum, zeit=zeit) + VERWEIS
            praefix, referenz = f"von-{bstem}", f"erweitern:{bk}:{bstem} mit dem Kern von {k}"
        else:
            if art == "spiegel":
                from PIL import ImageFilter  # noqa: PLC0415
                gespiegelt = np.pad(np.asarray(kern), ((0, 0), (RESERVE, RESERVE), (0, 0)), mode="reflect")
                leinwand = Image.fromarray(gespiegelt).filter(ImageFilter.GaussianBlur(14))
                leinwand = Image.blend(leinwand, Image.new("RGB", leinwand.size, GRUND), 0.35)
            else:
                leinwand = Image.new("RGB", (W, kern.height), GRUND)
            leinwand.paste(kern, (RESERVE, 0))
            raender = "blurred grey areas" if art == "spiegel" else "plain grey empty areas"
            prompt = ERWEITERN.format(raum=raum, raender=raender, zusatz=zusatz) + VERWEIS
            praefix, referenz = art, f"app:{k} mittig auf {W} × {kern.height}, Ränder {art}"
        ref = o / f"ref-{praefix}.png"
        leinwand.resize(arbeit, Image.LANCZOS).save(ref)
        kjs = json.loads((o / "kern.json").read_text())
        for seed in seeds:
            stem = f"{praefix}-s{seed}"
            if (o / f"{stem}.png").exists() and not neu:
                continue
            dauer = _erzeugen(prompt, o / f"{stem}.png", arbeit, seed, ref)
            (o / f"{stem}.json").write_text(json.dumps({
                "art": "erweitert", "schluessel": k, "seed": seed, "reserve": RESERVE, "naht_px": NAHT,
                "kern": kjs["quelle"], "kern_blob": kjs["blob"], "referenz": referenz, "arbeitsgroesse": list(arbeit),
                "stil": GEWAEHLT, "modell": qwen.MODELL_TURBO, "werkzeug": WERKZEUG, "prompt": prompt,
                "dauer": round(dauer, 1)}, ensure_ascii=False, indent=2) + "\n")
            meta = erweitern_auswerten(k, stem)
            m = meta.get("messung", {})
            print(f"{k} {stem}: {dauer:.0f} s · Kern {m.get('kern_rest')} · Naht {m.get('naht')} · {meta['urteil']}",
                  flush=True)


def erweitern_bogen(schluessel_liste: list[str]) -> None:
    for k in schluessel_liste:
        teile = []
        for js in sorted(erw_ordner(k).glob("*-s[0-9]*.json")):
            meta = json.loads(js.read_text())
            if not js.with_suffix(".webp").exists():
                continue
            bild = Image.open(js.with_suffix(".webp")).convert("RGB")
            d = ImageDraw.Draw(bild)
            for x in (RESERVE, bild.width - RESERVE):
                d.line([(x, 0), (x, 12)], fill=(220, 0, 0), width=3)
                d.line([(x, bild.height - 12), (x, bild.height)], fill=(220, 0, 0), width=3)
            n = meta.get("messung", {}).get("naht", {})
            teile.append(_zeile(bild, f"{js.stem}: {meta.get('urteil', '')} · Naht {n.get('links')}/{n.get('rechts')} "
                                      f"(Kern {n.get('kern_mitte')})", 1400))
        aus = PROBEBILDER / f"erweitern-{k.replace('/', '-')}.jpg"
        _stapeln(teile, 1).save(aus, quality=84)
        print(aus)


def liefern_breit(paare: list[str]) -> None:
    for paar in paare:
        k, _, stem = paar.partition("=")
        meta = json.loads((erw_ordner(k) / f"{stem}.json").read_text())
        if meta.get("urteil", "").startswith("niete"):
            raise SystemExit(f"{k}={stem}: {meta['urteil']}")
        ziel = APP_BILDER / f"{k}.webp"
        Image.open(erw_ordner(k) / f"{stem}.webp").convert("RGB").save(ziel, quality=80, method=6)
        alt = ziel.with_name(ziel.stem + ".herkunft.json")
        vorher = json.loads(alt.read_text()) if alt.exists() else {}
        herkunft_schreiben(ziel, {**vorher, "erweitert": {f: w for f, w in meta.items()}, "stem_erweitert": stem,
                                  "geliefert_erweitert": time.strftime("%Y-%m-%d %H:%M")})
        print(f"{k} ← erweitert {stem} ({meta.get('urteil')})")
    skript = WURZEL / "packages" / "app" / "werkzeuge" / "raumbilder.py"
    subprocess.run([sys.executable, "-I", str(skript)], check=True)


# ================================================================ Anbauen (Panorama nach rechts)
#
# Ein Raum ohne Panorama wird nach rechts zum Panorama verlängert (Kontor: Bauwinkel mit dem Zeichentisch,
# Rückmeldung des Auftraggebers 2026-11-14). Grundlage ist das gelieferte, schon erweiterte Bild (linke Reserve, Kern,
# rechte Reserve): Linke Reserve und Kern bis `schnitt` bleiben, die rechte Reserve wird verworfen (dort knickt die
# Wand zur Seitenwand ab) und das Modell malt rechts davon den neuen Teil bis zur neuen Kernbreite `breite`. Danach wird
# das Ergebnis auf die Grundlage gerichtet und die Grundlage exakt wieder eingesetzt (weiche Naht ANBAU_NAHT px links
# von `schnitt`, wie beim Erweitern). Anker, Masken und Flächen des alten Teils bleiben; das neue Bild ist
# RESERVE + breite breit, rechts ohne Reserve (Raumdaten `seitenreserve: { links: RESERVE, rechts: 0 }`).
#
# Varianten (Ausbaustufen) bekommen denselben neuen Teil (`--von=<schlüssel>:<stem>`): der neue Teil der Basis rechts
# an den eigenen Kern gesetzt, Naht wie oben. So steht der Zeichentisch (ein Requisit für alle Stufen) überall gleich.
#
#   python3 -I werkzeuge/raeume/umzeichnen.py anbauen kontor/kontor-2 [--seeds=3,4,5]
#   python3 -I werkzeuge/raeume/umzeichnen.py anbauen kontor/kontor-1 kontor/kontor-3 --von=kontor/kontor-2:s4
#   python3 -I werkzeuge/raeume/umzeichnen.py anbauen-bogen kontor/kontor-2
#   python3 -I werkzeuge/raeume/umzeichnen.py liefern-anbau kontor/kontor-2=s4 …
ANBAU_ORDNER = PAPIER / "anbauen"
ANBAU_NAHT = 40
ANBAU = {
    # Kern 0…1600 bleibt (der Pokalschrank endet bei x ≈ 1566, die Wand knickt bei ≈ 1650 zur Seitenwand ab); neu ist
    # der Bauwinkel bis 2500. Maßkette (design/reviews/2026-11-13-spieltest-befunde.md, Maßstab): an der Rückwand
    # ≈ 250 px/m (Täfelung 0,9 m = 225 px), Mensch 1,75 m ≈ 440 px, Zeichentisch ≈ 0,95 m. Rechts vom Bauwinkel
    # bleibt ein Stück leere Wand frei: Dort kann später die Tür zum Trophäenzimmer liegen (design/beobachtungen/raeume-und-bilder.md).
    "kontor/kontor-": {
        "schnitt": 1600, "breite": 2500,
        "raum": "a study in a farmhouse with plastered walls above wooden panelling and a wooden floor",
        "inhalt": ("The new part on the right is a quiet drawing corner of the same study: on the plastered wall above "
                   "the panelling several large sheets of building plans and floor plans of farm buildings are pinned "
                   "up with drawing pins, drawn in fine lines without any writing, and above them hangs a brass wall "
                   "lamp with a glass shade. In front of this wall the wooden floor stays empty and free. Further to "
                   "the right follows a long stretch of plain wall with the same panelling and nothing on it, and at "
                   "the far right edge of the picture the back wall meets the right side wall in a corner, mirroring "
                   "the left end of the room."),
    },
}
ANBAUEN = ("This picture shows {raum} on the left, with a plain grey empty area on the right. Extend the picture into "
           "the grey area so that the room continues naturally and seamlessly to the right: the back wall with its "
           "panelling, the beams and the floorboards continue straight and level, in exactly the same perspective, "
           "the same light and the same drawing technique; the grey area disappears completely. Keep the left part "
           "exactly as it is. {inhalt} No people, no animals, no text. ")


def anbau(k: str) -> dict:
    return next(v for pr, v in ANBAU.items() if k.startswith(pr))


def anbau_basis(k: str) -> Image.Image:
    """Geliefertes, erweitertes Bild (Reserve, Kern, Reserve), beim ersten Mal gesichert."""
    o = ANBAU_ORDNER / k
    o.mkdir(parents=True, exist_ok=True)
    ziel = o / "basis.webp"
    if not ziel.exists():
        app = APP_BILDER / f"{k}.webp"
        bild = Image.open(app)
        if bild.width != 1600 + 2 * RESERVE:
            raise SystemExit(f"{k}: App-Bild ist {bild.width} breit, Grundlage fehlt in {ziel}")
        bild.convert("RGB").save(ziel, lossless=True)
        ziel.with_suffix(".json").write_text(json.dumps({"schluessel": k, "quelle": str(app.relative_to(WURZEL)),
                                                         "blob": blob_sha1(app)}, ensure_ascii=False, indent=2) + "\n")
    return Image.open(ziel).convert("RGB")


def _naht_einsetzen(neu: np.ndarray, basis: np.ndarray, bis: int) -> np.ndarray:
    """Grundlage links von `bis` exakt einsetzen, über ANBAU_NAHT px vor `bis` weich ins Neue übergehen."""
    w = np.zeros(neu.shape[1], np.float32)
    w[:bis - ANBAU_NAHT] = 1
    w[bis - ANBAU_NAHT:bis] = np.linspace(1, 0, ANBAU_NAHT + 2)[1:-1]
    aus = neu.copy()
    aus[:, :bis] = neu[:, :bis] * (1 - w[None, :bis, None]) + basis[:, :bis] * w[None, :bis, None]
    return aus


def anbauen_auswerten(k: str, stem: str) -> dict:
    """Rohbild auf die neue Breite strecken, auf die Grundlage richten, Grundlage einsetzen, Naht messen."""
    o = ANBAU_ORDNER / k
    a_ = anbau(k)
    basis = anbau_basis(k)
    W, H = RESERVE + a_["breite"], basis.height
    bis = RESERVE + a_["schnitt"]
    roh = Image.open(o / f"{stem}.png").convert("RGB").resize((W, H), Image.LANCZOS)
    bo = grau(basis.crop((0, 0, bis, H)))
    fit = ausgleich(*_feld(bo, grau(roh.crop((0, 0, bis, H)))))
    meta = json.loads((o / f"{stem}.json").read_text())
    if not fit:
        meta["urteil"] = "niete: alter Teil nicht wiedergefunden"
        (o / f"{stem}.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n")
        return meta
    m = fit[0]
    rand = 80
    gross = Image.fromarray(np.pad(np.asarray(roh), ((rand, rand), (rand, rand), (0, 0)), mode="reflect"))
    koeff = (m[0, 0], m[0, 1], m[0, 2] + rand, m[1, 0], m[1, 1], m[1, 2] + rand)
    a = np.asarray(gross.transform((W, H), Image.AFFINE, koeff, resample=Image.BICUBIC), np.float32)
    rest = restfeld(bo, grau(Image.fromarray(a[:, :bis].astype(np.uint8))))
    from scipy import ndimage  # noqa: PLC0415
    bb = np.asarray(basis, np.float32)[:, :bis]
    d = np.abs(ndimage.gaussian_filter(a[:, :bis], (2, 2, 0)) - ndimage.gaussian_filter(bb, (2, 2, 0))).mean(axis=2)
    naht = {"rechts": round(float(d[:, bis - ANBAU_NAHT:bis].mean()), 1),
            "kern_mitte": round(float(d[:, RESERVE + 400:bis - 400].mean()), 1)}
    aus = _naht_einsetzen(a, np.pad(bb, ((0, 0), (0, W - bis), (0, 0))), bis)
    Image.fromarray(np.clip(aus, 0, 255).astype(np.uint8)).save(o / f"{stem}.webp", quality=92, method=6)
    nieten = []
    if max(abs(m[0, 0] - 1), abs(m[1, 1] - 1)) > 0.03:
        nieten.append(f"verzogen (Maßstab {m[0, 0]:.3f} × {m[1, 1]:.3f})")
    if not rest or rest["versatz_median_px"] > 2 or rest["anteil_bis_3px"] < 0.7:
        nieten.append(f"alter Teil nicht deckungsgleich ({rest})")
    meta["messung"] = {"ausgleich": {"massstab_x": round(float(m[0, 0]), 4), "massstab_y": round(float(m[1, 1]), 4)},
                       "rest": rest, "naht": naht,
                       "stil": stilmasse_breit(Image.fromarray(aus.astype(np.uint8)).crop((bis, 0, W, H)))}
    meta["urteil"] = ("niete: " + "; ".join(nieten)) if nieten else "ansehen"
    (o / f"{stem}.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n")
    return meta


def anbauen(schluessel_liste: list[str], seeds: tuple[int, ...], von: str | None, neu: bool) -> None:
    for k in schluessel_liste:
        o = ANBAU_ORDNER / k
        a_ = anbau(k)
        basis = anbau_basis(k)
        W, H = RESERVE + a_["breite"], basis.height
        bis = RESERVE + a_["schnitt"]
        bjs = json.loads((o / "basis.json").read_text())
        if von:
            # neuer Teil der Basis an den eigenen Kern; kein Modelllauf
            bk, _, bstem = von.partition(":")
            quelle = np.asarray(Image.open(ANBAU_ORDNER / bk / f"{bstem}.webp").convert("RGB"), np.float32)
            bb = np.pad(np.asarray(basis, np.float32)[:, :bis], ((0, 0), (0, W - bis), (0, 0)))
            aus = _naht_einsetzen(quelle, bb, bis)
            stem = f"von-{bstem}"
            Image.fromarray(np.clip(aus, 0, 255).astype(np.uint8)).save(o / f"{stem}.webp", quality=92, method=6)
            from scipy import ndimage  # noqa: PLC0415
            d = np.abs(ndimage.gaussian_filter(quelle[:, bis - ANBAU_NAHT:bis], (2, 2, 0))
                       - ndimage.gaussian_filter(bb[:, bis - ANBAU_NAHT:bis], (2, 2, 0))).mean()
            bmeta = json.loads((ANBAU_ORDNER / bk / f"{bstem}.json").read_text())
            (o / f"{stem}.json").write_text(json.dumps({
                **{f: w for f, w in bmeta.items() if f not in ("messung", "urteil", "schluessel")},
                "art": "angebaut", "schluessel": k, "neuer_teil_von": f"{bk}:{bstem}", "basis": bjs["quelle"],
                "basis_blob": bjs["blob"], "schnitt": a_["schnitt"], "breite": a_["breite"], "reserve_links": RESERVE,
                "messung": {"naht": {"rechts": round(float(d), 1)}}, "urteil": "ansehen"},
                ensure_ascii=False, indent=2) + "\n")
            print(f"{k} {stem}: Naht {d:.1f}", flush=True)
            continue
        import qwen  # noqa: PLC0415
        arbeit = _arbeit_breit(W)
        leinwand = Image.new("RGB", (W, H), GRUND)
        leinwand.paste(basis.crop((0, 0, bis, H)), (0, 0))
        ref = o / "ref.png"
        leinwand.resize(arbeit, Image.LANCZOS).save(ref)
        prompt = ANBAUEN.format(raum=a_["raum"], inhalt=a_["inhalt"]) + VERWEIS
        for seed in seeds:
            stem = f"s{seed}"
            if (o / f"{stem}.png").exists() and not neu:
                continue
            dauer = _erzeugen(prompt, o / f"{stem}.png", arbeit, seed, ref)
            (o / f"{stem}.json").write_text(json.dumps({
                "art": "angebaut", "schluessel": k, "seed": seed, "basis": bjs["quelle"], "basis_blob": bjs["blob"],
                "schnitt": a_["schnitt"], "breite": a_["breite"], "reserve_links": RESERVE, "naht_px": ANBAU_NAHT,
                "referenz": f"app:{k} (linke Reserve und Kern bis {a_['schnitt']}), rechts grau bis {W} × {H}",
                "arbeitsgroesse": list(arbeit), "stil": GEWAEHLT, "modell": qwen.MODELL_TURBO, "werkzeug": WERKZEUG,
                "prompt": prompt, "dauer": round(dauer, 1)}, ensure_ascii=False, indent=2) + "\n")
            meta = anbauen_auswerten(k, stem)
            mm = meta.get("messung", {})
            print(f"{k} {stem}: {dauer:.0f} s · Rest {mm.get('rest')} · Naht {mm.get('naht')} · {meta['urteil']}",
                  flush=True)


def anbauen_bogen(schluessel_liste: list[str]) -> None:
    for k in schluessel_liste:
        teile = []
        for js in sorted((ANBAU_ORDNER / k).glob("*s[0-9]*.json")):
            meta = json.loads(js.read_text())
            if not js.with_suffix(".webp").exists():
                continue
            bild = Image.open(js.with_suffix(".webp")).convert("RGB")
            d = ImageDraw.Draw(bild)
            x = RESERVE + meta["schnitt"]
            d.line([(x, 0), (x, 14)], fill=(220, 0, 0), width=3)
            d.line([(x, bild.height - 14), (x, bild.height)], fill=(220, 0, 0), width=3)
            n = meta.get("messung", {}).get("naht", {})
            teile.append(_zeile(bild, f"{js.stem}: {meta.get('urteil', '')} · Naht {n}", 1600))
        aus = PROBEBILDER / f"anbauen-{k.replace('/', '-')}.jpg"
        _stapeln(teile, 1).save(aus, quality=84)
        print(aus)


def liefern_anbau(paare: list[str]) -> None:
    for paar in paare:
        k, _, stem = paar.partition("=")
        meta = json.loads((ANBAU_ORDNER / k / f"{stem}.json").read_text())
        if meta.get("urteil", "").startswith("niete"):
            raise SystemExit(f"{k}={stem}: {meta['urteil']}")
        ziel = APP_BILDER / f"{k}.webp"
        Image.open(ANBAU_ORDNER / k / f"{stem}.webp").convert("RGB").save(ziel, quality=80, method=6)
        alt = ziel.with_name(ziel.stem + ".herkunft.json")
        vorher = json.loads(alt.read_text()) if alt.exists() else {}
        herkunft_schreiben(ziel, {**vorher, "angebaut": {f: w for f, w in meta.items()}, "stem_angebaut": stem,
                                  "geliefert_angebaut": time.strftime("%Y-%m-%d %H:%M")})
        print(f"{k} ← angebaut {stem} ({meta.get('urteil')})")
    skript = WURZEL / "packages" / "app" / "werkzeuge" / "raumbilder.py"
    subprocess.run([sys.executable, "-I", str(skript)], check=True)


# ================================================================ Aufruf

def main() -> None:
    argumente = [a for a in sys.argv[1:] if not a.startswith("--")]
    if not argumente:
        raise SystemExit(__doc__)

    def opt(name: str) -> str | None:
        return next((a.split("=", 1)[1] for a in sys.argv if a.startswith(f"--{name}=")), None)

    befehl, rest = argumente[0], argumente[1:]
    if befehl == "liste":
        for f, text in FASSUNGEN.items():
            print(f"--- Fassung {f}\n{text()}\n")
        print(f"--- Fassung c, Winter (Farben je Jahreszeit: {', '.join(ZEITEN)})\n{FASSUNGEN['c']('winter')}\n")
        for k in schluessel_waehlen(rest):
            v = Image.open(APP_BILDER / f"{k}.webp")
            art = "Sprite" if ist_sprite(v) else "Hintergrund"
            f = "objekt" if ist_sprite(v) else next(
                (f for pr, f in FASSUNG_JE_PRAEFIX.items() if k.startswith(pr)), "c" if k.startswith(AUSSEN) else "a")
            zeit = f" ({jahreszeit(k)})" if f == "c" else ""
            print(f"{k:36s} {art:11s} {v.width}×{v.height} → {arbeitsgroesse(v)}  Fassung {f}{zeit}")
    elif befehl == "erzeugen":
        seeds = tuple(int(s) for s in (opt("seeds") or ",".join(map(str, SEEDS))).split(","))
        fassung = opt("fassung")
        if fassung and fassung not in FASSUNGEN:
            raise SystemExit(f"Fassung {fassung}? (möglich: {', '.join(FASSUNGEN)})")
        zeit = opt("zeit")
        if zeit and zeit not in ZEITEN:
            raise SystemExit(f"Jahreszeit {zeit}? (möglich: {', '.join(ZEITEN)})")
        hell = "grau" if "--hell" in sys.argv else "papier" if "--licht" in sys.argv else ""
        erzeugen(schluessel_waehlen(rest), seeds, fassung, hell, "--neu" in sys.argv, zeit)
    elif befehl == "messen":
        messen(schluessel_waehlen(rest))
    elif befehl == "bogen":
        bogen(schluessel_waehlen(rest), Path(opt("ziel")) if opt("ziel") else None)
    elif befehl == "anker" and len(rest) == 2:
        anker(rest[0], rest[1])
    elif befehl == "liefern":
        liefern(rest, "--trotzdem" in sys.argv, Path(opt("app")) if opt("app") else None)
    elif befehl == "flicken" and len(rest) >= 3:
        flicken(rest[0], rest[1], rest[2:])
    elif befehl == "erweitern":
        seeds = tuple(int(x) for x in (opt("seeds") or "3,4").split(","))
        erweitern(rest, seeds, opt("art") or "spiegel", opt("von"), "--neu" in sys.argv)
    elif befehl == "erweitern-messen":
        for k in rest:
            for roh in sorted(erw_ordner(k).glob("*-s[0-9]*.png")):
                meta = erweitern_auswerten(k, roh.stem)
                print(k, roh.stem, meta.get("messung", {}).get("naht"), meta["urteil"])
    elif befehl == "erweitern-bogen":
        erweitern_bogen(rest)
    elif befehl == "liefern-breit":
        liefern_breit(rest)
    elif befehl == "anbauen":
        anbauen(rest, tuple(int(x) for x in (opt("seeds") or "3,4,5").split(",")), opt("von"), "--neu" in sys.argv)
    elif befehl == "anbauen-bogen":
        anbauen_bogen(rest)
    elif befehl == "liefern-anbau":
        liefern_anbau(rest)
    else:
        raise SystemExit(__doc__)


if __name__ == "__main__":
    main()
