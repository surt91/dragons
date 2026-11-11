"""Galerie der Stilproben bauen: prototypen/stilproben/index.html und prototypen/stilproben/bilder/.

Nimmt je Stil und Motiv den Seed aus auswahl.json, legt das Bild als WebP ab (Szenen auf Bühnengröße 1600 × 900
zugeschnitten), wendet die Nachbearbeitung des Stils an (90er-Raster als PNG, eigene Palette je Bild) und kopiert
die Angaben zum Bild (Prompt, Seed, Modell) als JSON daneben.

Aufruf (aus dem Projektwurzelverzeichnis):
    python3 -I werkzeuge/stile/galerie.py
"""

from __future__ import annotations

import html
import json
import shutil
import sys
from pathlib import Path

from PIL import Image, ImageOps

HIER = Path(__file__).resolve().parent
sys.path.insert(0, str(HIER))
sys.path.insert(0, str(HIER.parent / "comfyui"))
import nachbearbeitung  # noqa: E402
from proben import MOTIVE, PROBEN, ROH, WURZEL, Motiv, prompt  # noqa: E402
from stile import STILE, Stil  # noqa: E402

BILDER = PROBEN / "bilder"
AUSWAHL = json.loads((HIER / "auswahl.json").read_text())
BUEHNE = (1600, 900)
HAUPTMOTIVE = ("uebersicht", "box", "figur", "portraet")
TECHNIKMOTIVE = ("gebaeude", "teil-kopf")
UMZEICHNEN = "umzeichnen"      # vorhandenes Raumbild in den Stil umgezeichnet (nur Kandidaten)
# Breite eines Motivs auf der 1600er-Bühne – bestimmt, wie grob das 90er-Raster ausfällt
BUEHNENBREITE = {"uebersicht": 1600, "box": 1600, "figur": 1600, "umzeichnen": 1600, "portraet": 512,
                 "gebaeude": 512, "teil-kopf": 512}
REIHENFOLGE = ("vga", "studienblatt", "buchmalerei", "kupferstich", "papiertheater", "papier-studienblatt",
               "papier-feldskizze", "papier-federaquarell", "zeichentrick", "farbholzschnitt", "feldskizze",
               "bilderbuch")
# Nummern wie in design/grafik/stil-kandidaten.md; 5a und 5b sind Fassungen von Stil 5
NUMMER = {"vga": "1", "studienblatt": "2", "buchmalerei": "3", "kupferstich": "4", "papiertheater": "5",
          "papier-studienblatt": "5a", "papier-feldskizze": "5b", "papier-federaquarell": "5c", "zeichentrick": "6",
          "farbholzschnitt": "7",
          "feldskizze": "8", "bilderbuch": "–"}
HERKUNFT = {"vga": "Vorschlag des Auftraggebers", "studienblatt": "Vorschlag des Auftraggebers",
            "buchmalerei": "Vorschlag des Auftraggebers", "kupferstich": "Zusatzvorschlag, erste Runde",
            "papiertheater": "Zusatzvorschlag, zweite Runde", "zeichentrick": "Zusatzvorschlag, zweite Runde",
            "farbholzschnitt": "Zusatzvorschlag, zweite Runde", "feldskizze": "Zusatzvorschlag, zweite Runde",
            "papier-studienblatt": "dritte Runde: Stil 5 mit dem Druckbild von Stil 2, ohne weiße Kanten",
            "papier-feldskizze": "dritte Runde: Stil 5 mit dem Druckbild von Stil 8, ohne weiße Kanten",
            "papier-federaquarell": "dritte Runde: Stil 5 mit der Linie von Stil 2 und der Farbe von Stil 8, ohne weiße "
                                    "Kanten",
            "bilderbuch": "Vergleich"}
# Das heutige Spiel durch das 90er-Raster: Bühnenausschnitt (ohne Rahmen und Leiste) der App-Aufnahmen
IST_AUFNAHMEN = {"ist-uebersicht": ("02-uebersicht.jpg", "Übersicht des heutigen Spiels"),
                 "ist-box": ("08-boxansicht.jpg", "Boxansicht des heutigen Spiels (Drache aus Teilen)")}
IST_AUSSCHNITT = (88, 19, 1512, 820)


def quelle(stil: str, motiv: str) -> Path:
    seed = AUSWAHL[f"{stil}/{motiv}"]
    return ROH / stil / f"{motiv}-s{seed}.png"


def vorbereitet(stil: str, motiv: str) -> Image.Image:
    bild = Image.open(quelle(stil, motiv))
    if MOTIVE[motiv].referenz:
        # Umgezeichnete Räume strecken statt zuschneiden: so liegen sie bis auf wenige Pixel auf der Vorlage
        return bild.convert("RGB").resize(BUEHNE, Image.LANCZOS)
    if MOTIVE[motiv].breite > MOTIVE[motiv].hoehe:
        return ImageOps.fit(bild.convert("RGB"), BUEHNE, Image.LANCZOS)
    return bild.convert("RGBA" if MOTIVE[motiv].transparent else "RGB")


def ist_ausschnitt(datei: str) -> Image.Image:
    bild = Image.open(WURZEL / "packages" / "app" / "screenshots" / datei).convert("RGB")
    return bild.crop(IST_AUSSCHNITT).resize(BUEHNE, Image.LANCZOS)


def bilder_bauen() -> dict[str, dict[str, list[tuple[str, str]]]]:
    """Legt alle Galeriebilder ab. Ergebnis: stil → motiv → [(Dateiname, Beschriftung)]."""
    if BILDER.exists():
        shutil.rmtree(BILDER)
    BILDER.mkdir(parents=True)
    ergebnis: dict[str, dict[str, list[tuple[str, str]]]] = {}
    for s, stil in STILE.items():
        ergebnis[s] = {}
        raster = [n for n in stil.nachbearbeitung if n["art"] == "raster"]
        motive = (*HAUPTMOTIVE, *TECHNIKMOTIVE, *((UMZEICHNEN,) if stil.kandidat else ()))
        for m in motive:
            bild = vorbereitet(s, m)
            name = f"{s}-{m}.webp"
            bild.save(BILDER / name, quality=88, method=6)
            shutil.copy(quelle(s, m).with_suffix(".json"), BILDER / f"{s}-{m}.json")
            eintraege = [(name, "")]
            if m == UMZEICHNEN and raster:
                n = raster[0]
                ziel = f"{s}-{m}-{n['kennung']}.png"
                nachbearbeitung.raster(bild, faktor=BUEHNE[0] // n["breite"], farben=n["farben"],
                                       streuung=n["streuung"]).save(BILDER / ziel, optimize=True)
                eintraege = [(ziel, n["name"])]
            elif m in HAUPTMOTIVE and raster:
                eintraege = []
                for n in raster:
                    ziel = f"{s}-{m}-{n['kennung']}.png"
                    # eigene Palette je Bild, wie jeder Bildschirm eines VGA-Spiels seine eigene Palette lud
                    nachbearbeitung.raster(bild, faktor=BUEHNE[0] // n["breite"], farben=n["farben"],
                                           streuung=n["streuung"], buehne=BUEHNENBREITE[m]).save(
                        BILDER / ziel, optimize=True)
                    eintraege.append((ziel, n["name"]))
                eintraege.append((name, "Vorlage vor dem Raster"))
            ergebnis[s][m] = eintraege
        if raster:
            n = raster[0]
            for kennung, (datei, titel) in IST_AUFNAHMEN.items():
                ziel = f"{s}-{kennung}-{n['kennung']}.png"
                nachbearbeitung.raster(ist_ausschnitt(datei), faktor=BUEHNE[0] // n["breite"], farben=n["farben"],
                                       streuung=n["streuung"]).save(BILDER / ziel, optimize=True)
                ergebnis[s][kennung] = [(ziel, f"{titel} · {n['name']}")]
    return ergebnis


# ---------------------------------------------------------------- HTML

KOPF = """<!doctype html>
<html lang="de">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Stilproben – Überarbeitung der Optik</title>
<style>
  :root { color-scheme: dark; }
  body { margin: 0 auto; padding: 24px 32px 80px; max-width: 1900px; background: #1d1b19; color: #e9e3d8;
         font: 16px/1.5 system-ui, sans-serif; }
  h1 { font-size: 30px; margin: 0 0 8px; }
  h2 { font-size: 24px; margin: 56px 0 4px; padding-top: 16px; border-top: 1px solid #4a443c; }
  h3 { font-size: 16px; margin: 22px 0 8px; color: #cfc4b0; font-weight: 600; }
  p { margin: 6px 0; max-width: 110ch; }
  a { color: #f0c36a; }
  nav { margin: 14px 0 0; display: flex; flex-wrap: wrap; gap: 8px; }
  nav a { padding: 4px 12px; border: 1px solid #5a5247; border-radius: 16px; text-decoration: none; }
  .hinweis { color: #b9ae9c; font-size: 14.5px; }
  .reihe { display: grid; grid-template-columns: 16fr 16fr 16fr 9fr; gap: 12px; align-items: start; }
  .zwei { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
  .technik { display: flex; gap: 14px; flex-wrap: wrap; }
  .technik figure { width: 240px; }
  .matrix { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
  .matrix.hoch { grid-template-columns: repeat(6, 1fr); }
  figure { margin: 0; }
  figure img { display: block; width: 100%; height: auto; border-radius: 3px; background: #cfc8ba; }
  img.pixel { image-rendering: pixelated; }
  .technik img, .karo { background: repeating-conic-gradient(#d8d2c4 0 25%, #c8c1b2 0 50%) 0 0 / 24px 24px; }
  figcaption { font-size: 13.5px; color: #b9ae9c; margin-top: 4px; }
  details { margin-top: 14px; }
  summary { cursor: pointer; color: #cfc4b0; }
  dl { margin: 8px 0; display: grid; grid-template-columns: 130px 1fr; gap: 6px 14px; font-size: 13.5px; }
  dt { color: #cfc4b0; }
  dd { margin: 0; font-family: ui-monospace, monospace; color: #d9d1c2; }
</style>
<h1>Stilproben – Überarbeitung der Optik</h1>
<p><strong>Gewählt am 2026-11-11: <a href="#papier-federaquarell">5c, Papiertheater in kolorierter Federzeichnung</a></strong>,
ohne Schnittkante und mit leichtem Schatten
(<a href="../../design/entscheidungen/0015-optik-papiertheater-in-kolorierter-federzeichnung.md">ADR 0015</a>).</p>
<p>Dieselben Motive in jedem Stil-Kandidaten, erzeugt am 2026-11-11 lokal mit Qwen-Image 2.1 (Turbo) über ComfyUI.
Die Stile 1 bis 3 sind Vorschläge des Auftraggebers, 4 bis 8 Zusatzvorschläge; 5a bis 5c verbinden das Papiertheater
mit den Druckbildern von Stil 2 und 8 (5c mit beiden zugleich) und verzichten auf weiße Schnittkanten. Am Ende steht
der heutige Stil zum Vergleich. Den Spieldrachen als bewegte Gliederfigur zeigt
<a href="../spikes/papierdrache/aufnahmen.html">der Spike „Papierdrache“</a>.
Konzepte, Folgen für die Pipeline und Bewertung stehen in
<a href="../../design/grafik/stil-kandidaten.md">design/grafik/stil-kandidaten.md</a>, die Stile als Daten in
<a href="../../werkzeuge/stile/stile.py">werkzeuge/stile/stile.py</a>. Ein Klick auf ein Bild öffnet es in voller
Größe.</p>
<p class="hinweis">Wichtig beim Vergleichen: Die Drachen in den Szenen hat das Bildmodell gemalt. Im Spiel entsteht
jeder Drache aus gemalten Teilen und seinen Genen (ADR 0005); wie ein solches Teil im jeweiligen Stil aussieht, zeigt
die „Teileprobe“. Die Probebilder sind Entwürfe für den Stil, keine fertigen Spielbilder.</p>
"""


def figur(datei: str, text: str, klassen: str = "") -> str:
    pixel = " pixel" if datei.endswith(".png") else ""
    return (f'<figure><a href="bilder/{datei}"><img class="{(klassen + pixel).strip()}" loading="lazy" '
            f'src="bilder/{datei}" alt="{html.escape(text)}"></a><figcaption>{html.escape(text)}</figcaption>'
            f'</figure>')


def abschnitt(nr: str, stil: Stil, dateien: dict[str, list[tuple[str, str]]]) -> str:
    teile = [f'<h2 id="{stil.kennung}">{nr} · {html.escape(stil.name)}</h2>',
             f'<p>{html.escape(stil.kurz)} <span class="hinweis">({HERKUNFT[stil.kennung]})</span></p>']
    fassungen = len(dateien[HAUPTMOTIVE[0]])
    for i in range(fassungen):
        zusatz = dateien[HAUPTMOTIVE[0]][i][1]
        if zusatz:
            teile.append(f"<h3>{html.escape(zusatz)}</h3>")
        teile.append('<div class="reihe">')
        for m in HAUPTMOTIVE:
            datei, _ = dateien[m][i]
            teile.append(figur(datei, MOTIVE[m].titel))
        teile.append("</div>")
    ist = [dateien[k][0] for k in IST_AUFNAHMEN if k in dateien]
    if ist:
        teile.append("<h3>Das heutige Spiel durch dasselbe Raster (vorhandene Bilder, Drache aus Teilen)</h3>")
        teile.append('<div class="zwei">' + "".join(figur(d, t) for d, t in ist) + "</div>")
    if not stil.kandidat:
        teile.append("<h3>Zum Vergleich: Aufnahmen aus dem heutigen Spiel</h3>")
        teile.append('<div class="zwei">')
        for datei, titel in (("02-uebersicht.jpg", "Übersicht"), ("08-boxansicht.jpg", "Boxansicht")):
            teile.append(f'<figure><a href="../../packages/app/screenshots/{datei}"><img loading="lazy" '
                         f'src="../../packages/app/screenshots/{datei}" alt="{titel}"></a>'
                         f"<figcaption>{titel} (App-Aufnahme)</figcaption></figure>")
        teile.append("</div>")
    if UMZEICHNEN in dateien:
        teile.append("<h3>Umzeichnen: ein vorhandenes Raumbild in diesem Stil (Aufbau bleibt, Anker und Hotspots "
                     "der App gelten weiter)</h3>")
        vorlage = MOTIVE[UMZEICHNEN].referenz
        datei, zusatz = dateien[UMZEICHNEN][0]
        teile.append(f'<div class="zwei"><figure><a href="../../{vorlage}"><img loading="lazy" '
                     f'src="../../{vorlage}" alt="Vorlage"></a><figcaption>Vorlage: Kontor des heutigen Spiels'
                     f"</figcaption></figure>"
                     + figur(datei, "Umgezeichnet" + (f" · {zusatz}" if zusatz else "")) + "</div>")
    teile.append("<h3>Technikproben: freigestelltes Sprite und Drachen-Teil in Graustufen</h3>")
    teile.append('<div class="technik">' + "".join(figur(dateien[m][0][0], MOTIVE[m].titel) for m in TECHNIKMOTIVE)
                 + "</div>")
    teile.append("<details><summary>Prompt-Bausteine dieses Stils</summary><dl>")
    for schluessel, titel in (("szene", "Szene"), ("objekt", "Objekt"), ("teile", "Drachen-Teile"),
                              ("drache", "Drache in Szenen"), ("verweis", "Bearbeitung")):
        wert = getattr(stil, schluessel)
        if wert:
            teile.append(f"<dt>{titel}</dt><dd>{html.escape(wert)}</dd>")
    for art, wert in stil.darstellung.items():
        teile.append(f"<dt>Darstellung: {html.escape(art)}</dt><dd>{html.escape(wert)}</dd>")
    for m in (*HAUPTMOTIVE, *TECHNIKMOTIVE, *((UMZEICHNEN,) if UMZEICHNEN in dateien else ())):
        teile.append(f"<dt>Voller Prompt: {html.escape(MOTIVE[m].titel)} (Seed "
                     f"{AUSWAHL[f'{stil.kennung}/{m}']})</dt><dd>{html.escape(prompt(stil, MOTIVE[m]))}</dd>")
    teile.append("</dl></details>")
    return "\n".join(teile)


def main() -> None:
    dateien = bilder_bauen()
    stile = [STILE[s] for s in REIHENFOLGE]
    seiten = [KOPF, "<nav>" + "".join(
        f'<a href="#{s.kennung}">{NUMMER[s.kennung]} · {html.escape(s.name)}</a>' for s in stile) + "</nav>"]
    seiten.append('<h2 id="vergleich">Alle Stile nebeneinander</h2>')
    seiten.append('<p class="hinweis">Spalten in der Reihenfolge der Abschnitte: '
                  + " · ".join(html.escape(s.name) for s in stile) + ".</p>")
    for m in HAUPTMOTIVE:
        seiten.append(f"<h3>{html.escape(MOTIVE[m].titel)}</h3>")
        seiten.append(f'<div class="matrix{" hoch" if m == "portraet" else ""}">'
                      + "".join(figur(dateien[s.kennung][m][0][0],
                                      f"{NUMMER[s.kennung]} · {s.name.split(':')[-1].strip()}") for s in stile)
                      + "</div>")
    for s in stile:
        seiten.append(abschnitt(NUMMER[s.kennung], s, dateien[s.kennung]))
    (PROBEN / "index.html").write_text("\n".join(seiten) + "\n")
    groesse = sum(p.stat().st_size for p in BILDER.iterdir()) / 1e6
    print(f"{PROBEN / 'index.html'}: {len(list(BILDER.glob('*.webp')) + list(BILDER.glob('*.png')))} Bilder, "
          f"{groesse:.1f} MB")


if __name__ == "__main__":
    main()
