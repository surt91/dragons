"""Figuren und Porträts im Papierstil: umgezeichnet (umzeichnen.py, Fassung objekt) und neu freigestellt.

Beim Umzeichnen zeichnet das Modell die Figur etwas kleiner und versetzt; das Alpha der Vorlage (Nieten-Filter von
umzeichnen.py: Deckung der Silhouette ≥ 0,96) passt dann nicht. Figuren müssen aber nicht deckungsgleich sein: Die
App setzt sie über Fußpunkt und Höhe (Anker `h`), Porträts über ihren Rahmen. Deshalb hier: das Rohbild der
Umzeichnung (roh/papier/umzeichnen/<schlüssel>/<stem>.png) mit derselben Grün-Bearbeitung wie bei den In-situ-Teilen
(insitu.KEY_APP) freistellen, auf den Umriss zuschneiden und liefern. Kein gemalter Schatten (der Bodenschatten der
Umzeichnung liegt im Grün); die Schatten-Ebene rechnet ebenen.py (`papier-figur` für Figuren, keine für Porträts).

    python3 -I werkzeuge/raeume/figuren_freistellen.py freistellen <schlüssel>=<stem> …   # Grün, Alpha, Bogen
    python3 -I werkzeuge/raeume/figuren_freistellen.py liefern <schlüssel>=<stem> … [--ohne-schatten] # in die App (Sperre!)

Ergebnis je Schlüssel in roh/papier/figuren/<schlüssel>/<stem>.webp (+ JSON); Bogen /tmp/figuren-<name>.jpg.

Neue Figuren ohne Vorlage (katalog.py, Einträge `neu-…`, erzeugt mit erzeugen.py) nennen statt des Stems der Umzeichnung
das Rohbild „papier/<name>-s<seed>“ (roh/papier/<name>-s<seed>.png); gespeichert und geliefert wird unter
„<name>-s<seed>“:

    python3 -I werkzeuge/raeume/figuren_freistellen.py freistellen figuren/richter=papier/neu-richter-s4
    python3 -I werkzeuge/raeume/figuren_freistellen.py liefern figuren/richter=neu-richter-s4

Porträts, die schon gemalt auf hellem Papiergrund vorliegen (Nano Banana, Original außerhalb von Git, etwa unter
`input/`), stellt `papiergrund` ohne Bildserver frei (`freistellen.alpha_papier`) und liefert sie gleich in die App;
die übrigen Angaben der Herkunft (Modell, Datum, Entscheidung) kommen als `feld=wert` dazu:

    python3 -I werkzeuge/raeume/figuren_freistellen.py papiergrund portraets/verband=input/verband.jpg \
        modell="Nano Banana (Gemini)" datum=2026-11-28

Blasser Stoff auf reinweißem Grund: `--blass=9,560` (Schwelle, ab Zeile); fester Zuschnitt im Rohbild: `--rahmen=l,o,r,u`. Geräte mit
offenen Zwischenräumen auf reinweißem Grund: `weissgrund <schlüssel>=<datei> … --hoehe=440 --anzeige=92 [--glas=x,y,radius]`.
"""

from __future__ import annotations

import json
import sys
import time
from pathlib import Path

from PIL import Image

HIER = Path(__file__).resolve().parent
sys.path.insert(0, str(HIER))
sys.path.insert(0, str(HIER.parent / "comfyui"))
from bausteine import PAPIER, herkunft_schreiben  # noqa: E402

UMGEZEICHNET = PAPIER / "umzeichnen"
ORDNER = PAPIER / "figuren"
WERKZEUG = "werkzeuge/raeume/figuren_freistellen.py"


def _was(schluessel: str) -> tuple[str, str]:
    return ("portrait of the person", "it is") if schluessel.startswith("portraets/") else ("standing person", "they are")


def _rohbild(schluessel: str, stem: str) -> tuple[Path, str]:
    """Rohbild (PNG, JSON daneben) und Name der Ergebnisse: Umzeichnung oder neues Rohbild „papier/<name>“."""
    if stem.startswith("papier/"):
        return PAPIER / f"{stem.removeprefix('papier/')}.png", stem.removeprefix("papier/")
    return UMGEZEICHNET / schluessel / f"{stem}.png", stem


def freistellen(schluessel: str, rohstem: str) -> Path:
    import freistellen as fs  # noqa: PLC0415 – gemeinsamer Baustein (auch für Schaustücke)
    quelle, stem = _rohbild(schluessel, rohstem)
    o = ORDNER / schluessel
    o.mkdir(parents=True, exist_ok=True)
    key = o / f"{stem}-key.png"
    was, wer = _was(schluessel)
    info = fs.key_erzeugen(quelle, key, was, wer)
    # Farben aus der Umzeichnung (nicht aus dem Grün-Bild); Löcher ganz gefüllt, Saum leicht nach innen
    bild = fs.freistellen(quelle, key, loecher="alle")
    ziel = o / f"{stem}.webp"
    bild.save(ziel, quality=92, alpha_quality=95, method=6)
    meta_quelle = json.loads(quelle.with_suffix(".json").read_text())
    meta = {**{k_: v for k_, v in meta_quelle.items() if k_ not in ("messung", "urteil")},
            **({"umgezeichnet": {"stem": stem, "urteil_silhouette": meta_quelle.get("urteil", "")}}
               if quelle.is_relative_to(UMGEZEICHNET) else {"rohbild": rohstem}),
            "freistellen": {"prompt": info["prompt"], "seed": info["seed"], "werkzeug": WERKZEUG},
            "urteil": "ok (freigestellt)"}
    (o / f"{stem}.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n")
    print(f"{schluessel} {stem}: {bild.size}", flush=True)
    return ziel


def liefern(paare: list[str], ohne_schatten: bool = False) -> None:
    """`ohne_schatten`: keine Schatten-Ebene, auch für Figuren (Richter hinter dem Pult der Ringvorführung)."""
    import insitu  # noqa: PLC0415
    versaetze: dict[str, list[int]] = {}
    quellen: dict[str, str] = {}
    for paar in paare:
        k, _, stem = paar.partition("=")
        quelle = ORDNER / k / f"{stem}.webp"
        meta = json.loads((ORDNER / k / f"{stem}.json").read_text())
        ziel = insitu.APP_BILDER / f"{k}.webp"
        bild = Image.open(quelle)
        hoechstens = 600 if k.startswith("portraets/") else 700   # Anzeige ≤ 380 px (Figuren) bzw. Porträtrahmen
        if bild.height > hoechstens:
            bild = bild.resize((round(bild.width * hoechstens / bild.height), hoechstens), Image.LANCZOS)
        bild.save(ziel, quality=88, alpha_quality=92, method=6)
        herkunft_schreiben(ziel, {**meta, "stem": f"{k}:{stem}", "werkzeug": WERKZEUG,
                                  "geliefert": time.strftime("%Y-%m-%d %H:%M")})
        if ohne_schatten or k.startswith("portraets/"):
            insitu.schatten_ebene(k, "-", 1)
        else:
            # Anzeigehöhe der Figuren ≈ 180–380 px bei 700 px Bildhöhe: Weichzeichnung für Bildpixel × 2
            v = insitu.schatten_ebene(k, "papier-figur", 2)
            if v is not None:
                versaetze[k] = v
        quellen[k] = f"{WERKZEUG}: {k} {stem}"
        print(f"{k} ← {stem}")
    insitu._manifest_eintraege([p.partition("=")[0] for p in paare], versaetze, quellen)


def papiergrund(paar: str, angaben: dict[str, str], ohne_schatten: bool = False, **zuschnitt: tuple[int, ...]) -> None:
    """Gemaltes Porträt oder Figur auf Papiergrund lokal freistellen und liefern (`zuschnitt`: `blass`, `rahmen` aus `papier_freistellen`)."""
    import freistellen as fs  # noqa: PLC0415
    import insitu  # noqa: PLC0415
    k, _, datei = paar.partition("=")
    quelle = Path(datei)
    bild = fs.papier_freistellen(quelle, **zuschnitt)
    roh_groesse = list(Image.open(quelle).size)
    ist_portraet = k.startswith("portraets/")
    hoechstens = 600 if ist_portraet else 700   # Porträtrahmen bzw. Figuren wie `liefern`
    if bild.height > hoechstens:
        bild = bild.resize((round(bild.width * hoechstens / bild.height), hoechstens), Image.LANCZOS)
    ziel = insitu.APP_BILDER / f"{k}.webp"
    bild.save(ziel, quality=88, alpha_quality=92, method=6)
    herkunft_schreiben(ziel, {"art": "portraet" if ist_portraet else "figur", "schluessel": k,
                              "stil": "papier-federaquarell", **angaben,
                              "groesse": list(bild.size), "roh": quelle.name, "roh_groesse": roh_groesse,
                              "freistellen": {"verfahren": "Papiergrund lokal (freistellen.alpha_papier)",
                                              "werkzeug": WERKZEUG, "datum": time.strftime("%Y-%m-%d"), **zuschnitt}})
    versaetze: dict[str, list[int]] = {}
    if ohne_schatten or ist_portraet:
        insitu.schatten_ebene(k, "-", 1)
    else:
        v = insitu.schatten_ebene(k, "papier-figur", 2)
        if v is not None:
            versaetze[k] = v
    insitu._manifest_eintraege([k], versaetze, {k: f"{angaben.get('modell', '')}: {k}, {WERKZEUG} papiergrund"})
    print(f"{k} ← {quelle}: {bild.size}")


def weissgrund(paar: str, angaben: dict[str, str], hoehe: int, anzeige: int, glas: tuple[int, int, int] | None) -> None:
    """Gerät auf reinweißem Grund mit seinen Zwischenräumen freistellen und liefern; der seitliche Fußpunkt bleibt (wie nano_liefern.py)."""
    import freistellen as fs  # noqa: PLC0415
    import insitu  # noqa: PLC0415
    k, _, datei = paar.partition("=")
    quelle = Path(datei)
    bild = fs.weiss_freistellen(quelle, glas)
    bild = bild.convert("RGBa").resize((round(bild.width * hoehe / bild.height), hoehe), Image.LANCZOS).convert("RGBA")
    ziel = insitu.APP_BILDER / f"{k}.webp"
    bild.save(ziel, quality=88, alpha_quality=95, method=6)
    herkunft_schreiben(ziel, {"art": "objekt", "schluessel": k, "stil": "papier-federaquarell", **angaben,
                              "groesse": list(bild.size), "roh": quelle.name, "roh_groesse": list(Image.open(quelle).size),
                              "freistellen": {"verfahren": "Weißgrund lokal (freistellen.weiss_freistellen)", "werkzeug": WERKZEUG,
                                              "datum": time.strftime("%Y-%m-%d"), **({"glas": glas} if glas else {})}})
    fuss = json.loads(insitu.APP_MANIFEST.read_text()).get(k, {}).get("fuss")
    v = insitu.schatten_ebene(k, "papier-boden", hoehe / anzeige)
    insitu._manifest_eintraege([k], {k: v} if v else {}, {k: f"{angaben.get('modell', '')}: {k}, {WERKZEUG} weissgrund"})
    if fuss:
        daten = json.loads(insitu.APP_MANIFEST.read_text())
        daten[k]["fuss"][0] = fuss[0]
        insitu.APP_MANIFEST.write_text(json.dumps(daten, indent=2, ensure_ascii=False) + "\n")
    print(f"{k} ← {quelle}: {bild.size}")


def bogen(paare: list[str], datei: Path) -> None:
    bilder = []
    for paar in paare:
        k, _, stem = paar.partition("=")
        im = Image.open(ORDNER / k / f"{stem}.webp").convert("RGBA")
        im.thumbnail((300, 420))
        g = Image.new("RGBA", (310, 430), (60, 140, 60, 255))
        g.alpha_composite(im, ((310 - im.width) // 2, 430 - im.height))
        bilder.append(g.convert("RGB"))
    blatt = Image.new("RGB", (310 * min(6, len(bilder)), 430 * ((len(bilder) + 5) // 6)), "white")
    for i, b in enumerate(bilder):
        blatt.paste(b, ((i % 6) * 310, (i // 6) * 430))
    blatt.save(datei, quality=85)


def zahlen(schalter: str) -> tuple[int, ...] | None:
    """`--schalter=1,2,3` als Zahlen."""
    wert = next((a.split("=", 1)[1] for a in sys.argv if a.startswith(f"--{schalter}=")), None)
    return tuple(int(x) for x in wert.split(",")) if wert else None


if __name__ == "__main__":
    befehl, paare = sys.argv[1], [a for a in sys.argv[2:] if not a.startswith("--")]
    if befehl == "freistellen":
        for p in paare:
            freistellen(*p.split("="))
        paare = [p.replace("=papier/", "=") for p in paare]
        bogen(paare, Path(next((a.split("=", 1)[1] for a in sys.argv if a.startswith("--bogen=")),
                               "/tmp/figuren-bogen.jpg")))
    elif befehl == "liefern":
        liefern(paare, "--ohne-schatten" in sys.argv)
    elif befehl == "papiergrund":
        ist_ziel = lambda a: a.startswith(("portraets/", "figuren/"))
        angaben = dict(a.split("=", 1) for a in paare if not ist_ziel(a) and "=" in a)
        for p in (a for a in paare if ist_ziel(a)):
            papiergrund(p, angaben, "--ohne-schatten" in sys.argv, **{n: zahlen(n) for n in ("blass", "rahmen") if zahlen(n)})
    elif befehl == "weissgrund":
        ziel, *rest = paare
        weissgrund(ziel, dict(a.split("=", 1) for a in rest), *(zahlen("hoehe") or (440,)), *(zahlen("anzeige") or (100,)), zahlen("glas"))
    else:
        raise SystemExit(__doc__)
