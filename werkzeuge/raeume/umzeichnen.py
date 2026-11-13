"""Vorhandene Bilder der App in den gewählten Stil umzeichnen (ADR 0015), richten, prüfen, sichten und liefern.

Übernommen aus der Probe prototypen/stilproben/raeume-umzeichnen/ (Verfahren, Prompt-Fassungen und Messwerte dort im
README; Ablauf in design/grafik/papiertheater-umsetzung.md, Abschnitt 5.2). Das Bild der App ist die Vorlage, nur die
Technik ändert sich; nach dem Richten passen Anker, Masken, Flächen und Schatten-Ebenen der App weiter.

Fassungen (Prompt-Vorlagen aus werkzeuge/stile/proben.py, Stil-Sätze aus werkzeuge/stile/stile.py):
    a       Innenräume: UMZEICHNEN mit Stil.szene (Papierbühne)                     – Standard für Innenräume
    dunkel  wie a, die Türöffnungen über den Halbtüren bleiben dunkel (Schraffur)   – Standard für stall/stall-*
    filz    wie a, die grüne Filztafel bleibt eine durchscheinende Lasur             – Standard für kontor/kontor-*
    ziegel  wie a, die Ziegelwände bleiben rötlich                                    – Standard für box/box-nest
    c       Übersicht, Stadt, Außenräume: UMZEICHNEN_GENAU mit Stil.aussen          – Standard für hof/, stadt/,
            (nur das Druckbild, Farben benannt, ohne Bühne)                           haendlerhof/
    objekt  Sprites: UMZEICHNEN_OBJEKT mit Stil.objekt; das Sprite liegt vergrößert   – Standard für Bilder mit Alpha
            auf grauer Unterlage, das Ergebnis bekommt das Alpha der Vorlage

Aufruf (aus dem Projektwurzelverzeichnis; erzeugt lokal über ComfyUI, nacheinander):
    python3 -I werkzeuge/raeume/umzeichnen.py liste [schlüssel|muster* …]
    python3 -I werkzeuge/raeume/umzeichnen.py erzeugen <schlüssel|muster*> … [--seeds=3,4,5,6] [--fassung=a|c|objekt]
                                                                             [--zeit=winter] [--hell] [--neu]
    python3 -I werkzeuge/raeume/umzeichnen.py messen <schlüssel|muster*> …       # Kennzahlen und Urteil neu
    python3 -I werkzeuge/raeume/umzeichnen.py bogen <schlüssel|muster*> … [--ziel=pfad.jpg]
    python3 -I werkzeuge/raeume/umzeichnen.py anker <schlüssel> <stem>             # Anker-Bild und Überlagerung
    python3 -I werkzeuge/raeume/umzeichnen.py liefern <schlüssel>=<stem> … [--trotzdem] [--app=ordner]

Schlüssel sind die der App (packages/app/src/raeume/bilder/<schlüssel>.webp, z. B. „hof/hof-sommer“, „labor/labor-2“,
„hof/stall-2“); Stems heißen „<fassung>-s<seed>“ (mit --hell „<fassung>h-s<seed>“, Fassung c außerhalb des Sommers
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
from bausteine import (GEWAEHLT, PAPIER, PROBEBILDER, SATZ, STIL_GEWAEHLT, WURZEL, blob_sha1,  # noqa: E402
                       herkunft_schreiben)
from proben import UMZEICHNEN, UMZEICHNEN_GENAU, UMZEICHNEN_OBJEKT  # noqa: E402  (werkzeuge/stile, über bausteine)
from richten import (GRUND, ankerbild, ankermasse, grau, kanten, richten, schrift, sprite_blatt,  # noqa: E402
                     sprite_freistellen)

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
# Fassung je Schlüssel-Präfix (Hintergründe; sonst a bzw. c)
FASSUNG_JE_PRAEFIX = {"stall/stall-": "dunkel", "kontor/kontor-": "filz", "box/box-nest": "ziegel"}
FASSUNGEN = {
    "a": lambda zeit="": UMZEICHNEN.format(stil=SATZ["szene"]),
    "dunkel": lambda zeit="": UMZEICHNEN.replace(" Keep exactly", f" {DUNKLE_OEFFNUNGEN} Keep exactly").format(
        stil=SATZ["szene"]),
    "filz": lambda zeit="": UMZEICHNEN.replace(" Keep exactly", f" {FILZTAFEL} Keep exactly").format(stil=SATZ["szene"]),
    "ziegel": lambda zeit="": UMZEICHNEN.replace(" Keep exactly", f" {ZIEGEL} Keep exactly").format(stil=SATZ["szene"]),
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


def referenz(schluessel: str, hell: bool) -> Path:
    """Vorlage als PNG in Arbeitsgröße (Sprites auf grauer Unterlage). `hell`: vorher halb entsättigen und zur Hälfte
    mit Papierweiß mischen (Probe: im Händlerhof das gleichmäßigste Ergebnis; gegen Flecken-Nieten wirkungslos)."""
    v = vorlage(schluessel)
    ziel = ordner(schluessel) / f"ref{'-hell' if hell else ''}.png"
    arbeit = arbeitsgroesse(v)
    if ist_sprite(v):
        sprite_blatt(v, arbeit).save(ziel)
        return ziel
    bild = v.convert("RGB").resize(arbeit, Image.LANCZOS)
    if hell:
        bild = Image.blend(bild, bild.convert("L").convert("RGB"), 0.5)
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


def erzeugen(schluessel_liste: list[str], seeds: tuple[int, ...], fassung: str | None, hell: bool, neu: bool,
             zeit: str | None = None) -> None:
    import qwen  # noqa: PLC0415
    for k in schluessel_liste:
        v = vorlage(k)
        f = fassung or fassung_standard(k)
        if hell and ist_sprite(v):
            raise SystemExit("--hell gilt nur für Hintergründe")
        ref = referenz(k, hell)
        z = (zeit or jahreszeit(k)) if f == "c" else ""
        text = FASSUNGEN[f](z)
        arbeit = arbeitsgroesse(v)
        for seed in seeds:
            stem = f"{f}{'h' if hell else ''}{'-' + z if z and z != 'sommer' else ''}-s{seed}"
            roh = ordner(k) / f"{stem}.png"
            if roh.exists() and not neu:
                continue
            dauer = _erzeugen(text, roh, arbeit, seed, ref)
            vjs = json.loads((ordner(k) / "vorlage.json").read_text())
            (ordner(k) / f"{stem}.json").write_text(json.dumps({
                "art": "umgezeichnet", "schluessel": k, "fassung": f, **({"jahreszeit": z} if z else {}), "seed": seed,
                "vorlage": vjs["quelle"], "vorlage_blob": vjs["blob"], "vorlage_aufgehellt": hell,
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
            bild.convert("RGB").crop(AUSBLICK_AUSSCHNITT).resize((292, 532), Image.LANCZOS).save(ausblick, quality=82,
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
        erzeugen(schluessel_waehlen(rest), seeds, fassung, "--hell" in sys.argv, "--neu" in sys.argv, zeit)
    elif befehl == "messen":
        messen(schluessel_waehlen(rest))
    elif befehl == "bogen":
        bogen(schluessel_waehlen(rest), Path(opt("ziel")) if opt("ziel") else None)
    elif befehl == "anker" and len(rest) == 2:
        anker(rest[0], rest[1])
    elif befehl == "liefern":
        liefern(rest, "--trotzdem" in sys.argv, Path(opt("app")) if opt("app") else None)
    else:
        raise SystemExit(__doc__)


if __name__ == "__main__":
    main()
