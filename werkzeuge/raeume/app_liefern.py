"""Lieferung in die App: Bilder aus werkzeuge/raeume/export/ unter den Schlüsseln der App ablegen (Ebenenpaare).

Ziel: packages/app/src/raeume/bilder/<schlüssel>.webp – Format siehe packages/app/src/raeume/README.md.
- Hintergründe werden kopiert (optional skaliert, damit der Weltmaßstab der App stimmt, siehe SKALIERUNG).
- Sprites (Requisiten, Figuren, Gebäude) kommen als **Ebenenpaar**: `<name>.webp` (nur Objektpixel) und
  `<name>-schatten.webp` (Abdunklungsfaktor, weiß = unverändert) aus ebenen.sprite_schatten mit der Lichtrichtung des
  Raums, in dem das Bild hauptsächlich steht. Weicht der Ausschnitt ab, steht `schattenVersatz` im Manifest.
- In-situ-Ausschnitte (Verfahren A) des Labors: `labor/insitu/<variante>-<gerät>` + `-schatten` mit Versatz; die
  passenden Anker `<gerät>-insitu` stehen in packages/app/src/raeume/daten/labor.ts (Ausgabe dieses Skripts).
- Danach: python3 -I packages/app/werkzeuge/raumbilder.py (Manifest), dann trägt dieses Skript die Versätze ein und
  ruft das Manifest-Skript erneut auf (handgepflegte Felder bleiben erhalten).
- Herkunft: Neben jedes gelieferte Bild schreibt es `<schlüssel>.herkunft.json` (Prompt, Seed, Referenzen, Stil,
  Modell aus dem JSON des Rohbilds; die Rohbilder selbst liegen nicht im Repo). Schatten-Ebenen sind abgeleitet und
  bekommen keine eigene Herkunft.
- Umgezeichnete Bilder (ADR 0015) liefert nicht dieses Skript, sondern `umzeichnen.py liefern`.
- Schutz der neuen Bilder: Ein Schlüssel, dessen `<schlüssel>.herkunft.json` ein anderes Werkzeug nennt (umzeichnen.py,
  insitu.py, figuren_freistellen.py …), wird übersprungen; überschreiben nur mit `--ueberschreiben`. Das alte
  In-situ-Verfahren A des Labors (`labor/insitu/…`) läuft nur noch mit `--alte-insitu`; die Geräte entstehen heute mit
  `insitu.py app-liefern`.

Aufruf: python3 -I werkzeuge/raeume/app_liefern.py [--nur=praefix,…] [--ueberschreiben] [--alte-insitu]
"""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
from aufbereiten import standflaeche  # noqa: E402
from bausteine import EXPORT, WURZEL, herkunft_schreiben, rohpfad  # noqa: E402
from ebenen import sprite_schatten  # noqa: E402
from raeume import LICHT  # noqa: E402

APP = WURZEL / "packages" / "app" / "src" / "raeume" / "bilder"
MANIFEST = APP / "manifest.json"

# Hintergründe: App-Schlüssel ← Export-Ziel (Skalierung, damit der Weltmaßstab der App gilt)
HINTERGRUENDE: dict[str, tuple[str, float]] = {
    "hof/hof-fruehling": ("hof/hof-fruehling", 1.0),
    "labor/labor-3": ("labor/labor-3", 1.0),
    # Stall von vorn: Boxfronten mit Halbtür, Drachen schauen über die Tür (layout.STALL_FRONT, Blockout-Skizzen;
    # Entscheidung 2026-11-08). Die breiten Seiten-Ställe vom 2026-11-07 (stall/stall-breit-<stufe>) sind abgelöst.
    "stall/stall-1": ("stall/stall-front-1", 1.0),
    "stall/stall-2": ("stall/stall-front-2", 1.0),
    "stall/stall-3": ("stall/stall-front-3", 1.0),
    "kontor/kontor-1": ("kontor/kontor-1", 1.0),
    "kontor/kontor-2": ("kontor/kontor-2", 1.0),
    "kontor/kontor-3": ("kontor/kontor-3", 1.0),
    "stadt/stadt": ("stadt/markt", 1.0),
    # Händlerhof mit Koppel in Drachenmaß (Neuaufbau im Papierstil 2026-11-13: Gatter und Scheunentor ≈ 4,7–4,8 m)
    "haendlerhof/haendlerhof": ("haendlerhof/haendlerhof-koppel", 1.0),
    "box/box-stall": ("box/box-1", 1.0),
    # Boxansicht im Bruthaus und auf der Sonnenwiese (Bearbeitungen der Stall-Box, 2026-11-07)
    "box/box-nest": ("box/box-nest", 1.0),
    "box/box-wiese": ("box/box-wiese", 1.0),
    # Bruthaus als Panorama mit Kinderstube (Neuaufbau im Papierstil 2026-11-13, layout.BRUTHAUS_PANORAMA)
    "bruthaus/bruthaus-1": ("bruthaus/bruthaus-panorama-1", 1.0),
    "bruthaus/bruthaus-2": ("bruthaus/bruthaus-panorama-2", 1.0),
    "bruthaus/bruthaus-3": ("bruthaus/bruthaus-panorama-3", 1.0),
    # Trainingsplatz (ADR 0022, 2026-11-16): leere Wiese in Menschenmaß, die Anlagen zeichnet insitu.py darauf
    "trainingsplatz/trainingsplatz": ("trainingsplatz/trainingsplatz", 1.0),
    # Wandkarte im Kontor (Fenster `karte`, 2026-11-16): alte Landkarte ohne Schrift, 1200 × 900
    "kontor/karte": ("kontor/karte", 1.0),
    # Erinnerungen im Rahmen der Erinnerungswand (Trophäenzimmer, 2026-11-16): deckende Bildchen im Innenmaß 84 × 106
    **{f"trophaeenzimmer/erinnerung-{a}": (f"trophaeenzimmer/erinnerung-{a}", 1.0)
       for a in ("schleife", "zuchterfolg", "brief", "jahresbild")},
    # Kulisse der Laternen-Probe (L2, 2026-12-07): 1920 × 1080, die Laternen zeichnet die App
    "minispiele/kulisse-probe-laterne": ("minispiele/kulisse-probe-laterne", 1.0),
    # Kulisse der Ranken-Probe an der alten Eiche (P3, 2026-12-08): 1920 × 1080, die Ranken zeichnet die App
    "minispiele/kulisse-probe-eiche": ("minispiele/kulisse-probe-eiche", 1.0),
    # Kampf-Kulisse der Gruft (P4, 2026-12-08): dämmrig und frostig, 1920 × 1080, Grauschwinge zeichnet die App
    "minispiele/kulisse-probe-gruft": ("minispiele/kulisse-probe-gruft", 1.0),
}

# Flicken: Bearbeitung eines Ausschnitts (Export-Ziel, Ausschnitt im Hintergrund x0, y0, x1, y1), die nur innerhalb
# eines Rechtecks (weich, Rand in px) zurück in den Hintergrund gesetzt wird – z. B. das leere Anschlagbrett
FLICKEN: dict[str, list[tuple[str, tuple[int, int, int, int], tuple[int, int, int, int], int]]] = {
    "stadt/stadt": [("stadt/brett-leer", (1480, 450, 1880, 675), (1579, 486, 1791, 621), 4)],
}

# Fensterausblick im Kontor: Ausschnitt der Übersicht (Wald und Hügel oben rechts) je Jahreszeit – deckungsgleich
AUSBLICK = {f"kontor/ausblick-{j}": f"hof/hof-{j}" for j in ("fruehling", "sommer", "herbst", "winter")}
AUSBLICK_AUSSCHNITT = (1200, 0, 1365, 300)   # Seitenverhältnis der Fensterscheibe im Kontor (146 × 266)

# Sprites: App-Schlüssel ← (Export-Ziel, Licht des Raums oder None = ohne Schatten-Ebene)
_HOF = [f"hof/{g}-{s}{w}" for g, n in (("stall", 3), ("labor", 3), ("bruthaus", 3), ("kontor", 3))
        for s in range(1, n + 1) for w in ("", "-winter")]
SPRITES: dict[str, tuple[str, str | None]] = {
    **{k: (k, "hof") for k in _HOF},
    "labor/messstand": ("labor/messstand", "labor"),
    "labor/pigmentprisma": ("labor/pigmentprisma", "labor"),
    "labor/abakus": ("labor/erbfolgeAbakus", "labor"),
    "labor/blutprobenkasten": ("labor/blutprobenkasten", "labor"),
    "labor/tieraerztin": ("figuren/hella", "labor"),
    "labor/talentspaeher": ("figuren/rudi", "labor"),
    "labor/schierlampe": ("bruthaus/schierlampe", "bruthaus"),
    **{f"stall/trog-{f}": (f"gemeinsam/trog-{f}", "stall") for f in ("leer", "hammel", "fisch", "kohle", "erz", "beeren")},
    "figuren/stallbursche": ("figuren/jost", "stall"),
    "figuren/flugjockey-wendel": ("figuren/wendel", "stall"),
    "figuren/flugjockey-ilka": ("figuren/ilka", "stall"),
    "figuren/handlerin-ammerland": ("figuren/ammerland", "stall"),
    "figuren/talentspaeher-rudi": ("figuren/rudi", "stadt"),
    "figuren/talentspaeherin-marga": ("figuren/marga", "stadt"),
    "figuren/tieraerztin-hella": ("figuren/hella", "stadt"),
    "figuren/haendlerin": ("figuren/haendlerin", "stadt"),
    "portraets/stallbursche": ("figuren/jost-portraet", None),
    "portraets/flugjockey-wendel": ("figuren/wendel-portraet", None),
    "portraets/flugjockey-ilka": ("figuren/ilka-portraet", None),
    "portraets/handlerin-ammerland": ("figuren/ammerland-portraet", None),
    "portraets/talentspaeher-rudi": ("figuren/rudi-portraet", None),
    "portraets/talentspaeherin-marga": ("figuren/marga-portraet", None),
    "portraets/tieraerztin-hella": ("figuren/hella-portraet", None),
    "portraets/haendlerin": ("figuren/haendlerin-portraet", None),
    "portraets/vermittlerin": ("figuren/vermittlerin-portraet", None),
    "portraets/feinmechaniker": ("figuren/geraetehaendler-portraet", None),
    "requisiten/rosette-silber": ("kontor/rosette-silber", "kontor"),
    "requisiten/rosette-bronze": ("kontor/rosette-bronze", "kontor"),
    "requisiten/buerste": ("box/buerste", "box"),
    "requisiten/ball": ("box/spielzeug", "box"),
    "requisiten/sattel": ("box/sattel", "box"),
    "requisiten/lebensbuch": ("requisiten/lebensbuch", "box"),
    "requisiten/pergament": ("requisiten/pergament", None),
    # requisiten/bilderrahmen: liefert schaustuecke.py (Eintrag bilderrahmen, mit lichter Weite)
    "requisiten/strohlager": ("requisiten/strohlager", "stall"),
    # Gemalte Wert-Requisiten (statt gezeichneter): Aushänge, Schiefertafel, Abreißkalender, Thermometer, Flammen, Post
    "stadt/aushang-schau": ("stadt/aushang-schau", "wand"),
    "stadt/aushang-rennen": ("stadt/aushang-rennen", "wand"),
    "stall/schiefertafel": ("stall/schiefertafel", "wand"),
    "kontor/abreisskalender": ("kontor/abreisskalender", "wand"),
    "bruthaus/thermometer-leer": ("bruthaus/thermometer-leer", "wand"),
    "bruthaus/thermometer-voll": ("bruthaus/thermometer-voll", None),
    **{f"bruthaus/flammen-{s}{n}": (f"bruthaus/flammen-{s}{n}", None)
       for s in ("schwach", "mittel", "stark") for n in ("", "-2", "-3")
       if (s, n) not in (("schwach", "-3"), ("stark", "-3"))},
    **{f"kontor/post-{h}": (f"kontor/post-{h}", "kontor") for h in ("wenig", "mittel", "viel")},
    # Stall von vorn (2026-11-08): Namensschild, Warnschild der Notunterbringung, Trog an der Tür je Futter, Rosette Gold
    "stall/namensschild": ("stall/namensschild", "wand"),
    "stall/warnschild": ("stall/warnschild", "wand"),
    **{f"stall/tuertrog-{f}": (f"stall/tuertrog-{f}", "wand") for f in ("leer", "hammel", "fisch", "kohle", "erz", "beeren")},
    "requisiten/rosette-gold": ("kontor/rosette-gold", "kontor"),
}


def _sichern(bild: Image.Image, ziel: Path, **kw) -> None:
    ziel.parent.mkdir(parents=True, exist_ok=True)
    bild.save(ziel, **kw)


_HERKUNFT_FELDER = ("seed", "breite", "hoehe", "transparent", "referenzen", "stil", "modell", "prompt", "urteil")


def _rohherkunft(stem: str) -> dict:
    """Herkunft eines Rohbilds aus dem JSON daneben (für „a+b“ je Teil)."""
    daten: dict = {"stem": stem}
    try:
        js = rohpfad(stem).with_suffix(".json")
    except FileNotFoundError:
        return {**daten, "hinweis": "Rohbild nicht gefunden"}
    if js.exists():
        meta = json.loads(js.read_text())
        daten.update({k: meta[k] for k in _HERKUNFT_FELDER if k in meta})
    return daten


def herkunft(app_key: str, ziel: str, manifest_export: dict, **zusatz) -> None:
    quelle = manifest_export[ziel].get("quelle", "")
    herkunft_schreiben(APP / f"{app_key}.webp", {
        "art": "erzeugt", "schluessel": app_key, "werkzeug": "werkzeuge/raeume/app_liefern.py", "export_ziel": ziel,
        "quellen": [_rohherkunft(s) for s in quelle.split("+") if s], **zusatz})


def flicken(bild: Image.Image, app_key: str) -> Image.Image:
    from PIL import ImageFilter  # noqa: PLC0415
    for ziel, (x0, y0, x1, y1), (r0, s0, r1, s1), weich in FLICKEN.get(app_key, []):
        teil = Image.open(EXPORT / f"{ziel}.webp").convert("RGB").resize((x1 - x0, y1 - y0), Image.LANCZOS)
        maske = Image.new("L", teil.size, 0)
        maske.paste(255, (r0 - x0 + weich, s0 - y0 + weich, r1 - x0 - weich, s1 - y0 - weich))
        bild.paste(teil, (x0, y0), maske.filter(ImageFilter.GaussianBlur(weich)))
    return bild


def hintergrund(app_key: str, quelle: Path, skala: float) -> None:
    bild = Image.open(quelle).convert("RGB")
    if skala != 1.0:
        # vergrößern und senkrecht mittig auf 900 px zuschneiden (unten etwas mehr Boden behalten)
        bild = bild.resize((round(bild.width * skala), round(bild.height * skala)), Image.LANCZOS)
        rest = bild.height - 900
        oben = round(rest * 0.6)
        bild = bild.crop((0, oben, bild.width, oben + 900))
    bild = flicken(bild, app_key)
    _sichern(bild, APP / f"{app_key}.webp", quality=80, method=6)


def sprite(app_key: str, quelle: Path, meta: dict, licht: str | None, versaetze: dict) -> None:
    bild = Image.open(quelle).convert("RGBA")
    _sichern(bild, APP / f"{app_key}.webp", quality=86, alpha_quality=90, method=6)
    schatten_pfad = APP / f"{app_key}-schatten.webp"
    if licht is None:
        schatten_pfad.unlink(missing_ok=True)
        return
    # typische Anzeigehöhe: halbe Bildhöhe (Weichzeichnung des Schattens in Bildpixeln skaliert mit)
    s_bild, lage = sprite_schatten(quelle, meta, LICHT[licht], bild.height * 0.6)
    _sichern(s_bild, schatten_pfad, quality=85, method=6)
    versaetze[app_key] = [round(lage["x"] * bild.width), round(lage["y"] * bild.height)]


def geschuetzt(app_key: str) -> bool:
    """Ein Bild, das ein anderes Werkzeug geliefert hat (Herkunft), nicht stillschweigend mit dem alten Export überschreiben."""
    if "--ueberschreiben" in sys.argv:
        return False
    pfad = APP / f"{app_key}.herkunft.json"
    if not pfad.exists():
        return False
    werkzeug = json.loads(pfad.read_text()).get("werkzeug", "")
    if werkzeug and not werkzeug.endswith("app_liefern.py"):
        print(f"übersprungen (geliefert von {werkzeug}): {app_key}")
        return True
    return False


def insitu(versaetze: dict) -> dict:
    """Ausschnitte (Verfahren A) als Ebenenpaar; liefert die Anker (Fußpunkt, Höhe) je Variante und Gerät."""
    daten = json.loads((EXPORT / "insitu.json").read_text()) if (EXPORT / "insitu.json").exists() else {}
    anker: dict = {}
    for alt in (APP / "labor" / "insitu").glob("*.webp"):
        alt.unlink()
    namen = {"wissenschaftler-tieraerztin": "tieraerztin", "wissenschaftler-talentspaeher": "talentspaeher"}
    for kennung, e in daten.items():
        raum, hg, aid = kennung.split("/")
        if raum != "labor":
            continue
        name = namen.get(aid, aid)
        key = f"labor/insitu/labor-{hg}-{name}"
        obj = Image.open(EXPORT / e["bild"]["datei"]).convert("RGBA")
        _sichern(obj, APP / f"{key}.webp", quality=88, alpha_quality=95, method=6)
        herkunft_schreiben(APP / f"{key}.webp", {"art": "in situ", "schluessel": key, "kennung": kennung,
                                                 "werkzeug": "werkzeuge/raeume/insitu.py",
                                                 **{k: v for k, v in e.items() if k not in ("bild", "schatten")}})
        sch = Image.open(EXPORT / e["schatten"]["datei"]).convert("RGB")
        _sichern(sch, APP / f"{key}-schatten.webp", quality=85, method=6)
        versaetze[key] = [e["schatten"]["x"] - e["bild"]["x"], e["schatten"]["y"] - e["bild"]["y"]]
        st = standflaeche(np.asarray(obj)[..., 3])
        x = e["bild"]["x"] + st["fuss"][0] * obj.width
        y = e["bild"]["y"] + st["fuss"][1] * obj.height
        anker.setdefault(f"labor-{hg}", {})[f"{name}-insitu"] = {"x": round(x), "y": round(y), "h": obj.height}
    return anker


def main() -> None:
    nur = next((a.split("=", 1)[1].split(",") for a in sys.argv if a.startswith("--nur=")), [])
    manifest_export = json.loads((EXPORT / "bilder.json").read_text())
    versaetze: dict[str, list[int]] = {}
    fehlend = []
    for app_key, (ziel, skala) in HINTERGRUENDE.items():
        if nur and not any(app_key.startswith(p) for p in nur):
            continue
        if ziel not in manifest_export:
            fehlend.append(ziel)
            continue
        if geschuetzt(app_key):
            continue
        hintergrund(app_key, EXPORT / manifest_export[ziel]["datei"], skala)
        herkunft(app_key, ziel, manifest_export, skalierung=skala,
                 flicken=[{"export_ziel": z, "rechteck": list(r), "quellen": [_rohherkunft(s) for s in
                           manifest_export.get(z, {}).get("quelle", "").split("+") if s]}
                          for z, _, r, _ in FLICKEN.get(app_key, [])])
    for app_key, ziel in AUSBLICK.items():
        if ziel in manifest_export and (not nur or any(app_key.startswith(p) for p in nur)) and not geschuetzt(app_key):
            bild = Image.open(EXPORT / manifest_export[ziel]["datei"]).convert("RGB").crop(AUSBLICK_AUSSCHNITT)
            _sichern(bild.resize((292, 532), Image.LANCZOS), APP / f"{app_key}.webp", quality=82, method=6)
            herkunft(app_key, ziel, manifest_export, abgeleitet=f"Ausschnitt {list(AUSBLICK_AUSSCHNITT)} der Übersicht")
    for app_key, (ziel, licht) in SPRITES.items():
        if nur and not any(app_key.startswith(p) for p in nur):
            continue
        if ziel not in manifest_export:
            fehlend.append(ziel)
            continue
        if geschuetzt(app_key):
            continue
        sprite(app_key, EXPORT / manifest_export[ziel]["datei"], manifest_export[ziel], licht, versaetze)
        herkunft(app_key, ziel, manifest_export)
    alte_insitu = "--alte-insitu" in sys.argv
    anker = insitu(versaetze) if alte_insitu and (not nur or any("labor".startswith(p) or p.startswith("labor") for p in nur)) else {}
    # Nest in zwei Ebenen (Ei liegt dazwischen): eigenes Skript-Teil
    if (not nur or any(p.startswith("requisiten") for p in nur)) and not any(
            geschuetzt(k) for k in ("requisiten/nest-hinten", "requisiten/nest-vorn")):
        nest_teilen(manifest_export, versaetze)
    skript = WURZEL / "packages" / "app" / "werkzeuge" / "raumbilder.py"
    skript_aufruf = [sys.executable, "-I", str(skript)]
    if nur:
        skript_aufruf.append(f"--nur={','.join(nur)}")
    subprocess.run(skript_aufruf, check=True)
    manifest = json.loads(MANIFEST.read_text())
    for key, v in versaetze.items():
        if key in manifest and v != [0, 0]:
            manifest[key]["schattenVersatz"] = v
        elif key in manifest:
            manifest[key].pop("schattenVersatz", None)
    for key in manifest:
        # nur die gelieferten Schlüssel: Umgezeichnete Bilder (umzeichnen.py liefern) tragen ihre eigene Quelle
        if nur and not any(key.startswith(p) for p in nur):
            continue
        quelle = next((z for k, (z, _) in {**SPRITES, **HINTERGRUENDE}.items() if k == key), None)
        if quelle and quelle in manifest_export:
            manifest[key]["quelle"] = f"werkzeuge/raeume: {manifest_export[quelle]['quelle']}"
    MANIFEST.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n")
    subprocess.run(skript_aufruf, check=True)
    (EXPORT / "app-insitu-anker.json").write_text(json.dumps(anker, indent=1, ensure_ascii=False))
    print(f"In-situ-Anker: {json.dumps(anker)}")
    if fehlend:
        print("Fehlt im Export:", ", ".join(sorted(set(fehlend))))


def nest_teilen(manifest_export: dict, versaetze: dict) -> None:
    """Nest-Sprite in hintere Hälfte (Rückwand der Mulde) und vordere (vorderer Rand) teilen: Das Ei liegt dazwischen.
    Trennlinie: Ellipse durch die Mulde – oberhalb ihres unteren Bogens hinten, darunter vorn."""
    meta = manifest_export.get("bruthaus/nest")
    if not meta:
        return
    bild = Image.open(EXPORT / meta["datei"]).convert("RGBA")
    a = np.asarray(bild).copy()
    h, w = a.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w]
    # Mulde: Mitte (0,5 b, 0,42 h), Halbachsen 0,34 b und 0,24 h – vorn ist alles unterhalb des unteren Muldenbogens
    cx, cy, rx, ry = 0.5 * w, 0.42 * h, 0.34 * w, 0.24 * h
    innen = ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 <= 1
    vorn = (yy > cy) & ~innen
    hinten = a.copy()
    vorne = a.copy()
    vorne[..., 3] = (vorne[..., 3] * vorn).astype(np.uint8)
    for key, teil in (("requisiten/nest-hinten", hinten), ("requisiten/nest-vorn", vorne)):
        _sichern(Image.fromarray(teil), APP / f"{key}.webp", quality=86, alpha_quality=90, method=6)
        herkunft(key, "bruthaus/nest", manifest_export, abgeleitet="Nest-Sprite geteilt (nest_teilen)")
    s_bild, lage = sprite_schatten(EXPORT / meta["datei"], meta, LICHT["bruthaus"], h * 0.6)
    _sichern(s_bild, APP / "requisiten/nest-hinten-schatten.webp", quality=85, method=6)
    versaetze["requisiten/nest-hinten"] = [round(lage["x"] * w), round(lage["y"] * h)]


if __name__ == "__main__":
    main()
