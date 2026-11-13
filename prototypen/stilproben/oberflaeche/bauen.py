"""Die drei Oberflächen-Proben bauen und aufnehmen.

Alle Proben zeigen denselben Bildschirm mit demselben HTML (VORLAGE): Boxansicht, Leiste, Steckbrief-Fenster mit
Reitern, Werten, Knöpfen, Info-Zeichen und einem offenen Erklärzettel. Die Richtung steckt allein im Stylesheet
(`a.css`, `b.css`, `c.css`) über `gemeinsam.css`. So lassen sich die Richtungen vergleichen, und das Ergebnis zeigt,
was sich mit CSS allein über dem heutigen Aufbau der App erreichen lässt.

Aufruf (aus dem Projektwurzelverzeichnis):
    python3 -I prototypen/stilproben/oberflaeche/bauen.py [--ohne-aufnahmen]
Schreibt `a-papier-und-karton.html`, `b-zuchtbuch.html`, `c-buehnenrahmen.html`, das Bühnenbild und die kleinen
Mauszeiger nach `texturen/` und die Bildschirmfotos (1280 × 720, headless Chromium) nach `aufnahmen/`.
"""

from __future__ import annotations

import subprocess
import sys
from pathlib import Path

from PIL import Image

HIER = Path(__file__).resolve().parent
WURZEL = HIER.parents[2]
TEXTUREN = HIER / "texturen"
AUFNAHMEN = HIER / "aufnahmen"
BOX = WURZEL / "prototypen" / "spikes" / "papierdrache" / "aufnahmen" / "box.jpg"

# kennung → (Datei, Titel, Mauszeiger im Bildschirmfoto)
RICHTUNGEN = {
    "a": ("a-papier-und-karton", "A · Papier und Karton", "zeiger-pfeil"),
    "b": ("b-zuchtbuch", "B · Zuchtbuch", "zeiger-feder-dunkel"),
    "c": ("c-buehnenrahmen", "C · Bühnenrahmen", "zeiger-hand"),
}

# Piktogramme der App (packages/app/src/lib/komponenten/Piktogramm.svelte), 24er-Raster
ZEICHEN = {
    "gestuet": '<path d="M3 11.5 12 4l9 7.5"/><path d="M5 10v10h14V10"/><path d="M9.5 20v-5.5h5V20"/>',
    "stall": '<path d="M3 20V9l9-5 9 5v11"/><path d="M3 20h18M8 20v-6h8v6M8 14l8 6M16 14l-8 6"/>',
    "ei": '<path d="M12 3c-3.9 0-7 6-7 11a7 7 0 0 0 14 0c0-5-3.1-11-7-11Z"/><path d="M8 13.5l2 1.5 2-2 2 2 2-1.5"/>',
    "kolben": '<path d="M9.5 3h5M10.5 3v6L5.2 18.2A1.9 1.9 0 0 0 6.9 21h10.2a1.9 1.9 0 0 0 1.7-2.8L13.5 9V3"/><path d="M7.4 15h9.2"/>',
    "buch": '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5Z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/><path d="M8 7h8M8 10.5h6"/>',
    "waage": '<path d="M12 4v16M7 20h10M5 7h14"/><path d="M5 7 2.5 13a2.6 2.6 0 0 0 5 0L5 7ZM19 7l-2.5 6a2.6 2.6 0 0 0 5 0L19 7Z"/>',
    "herz": '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"/>',
    "futter": '<path d="M3 11.5h18a9 6.5 0 0 1-18 0Z"/><circle cx="8.5" cy="8.6" r="1.9"/><circle cx="13" cy="7.6" r="2.1"/><path d="m15.8 9.6 3.4-4.4"/>',
    "pfeil": '<path d="M4 12h15M13 6l6 6-6 6"/>',
    "regler": '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
    "brief": '<rect x="3" y="6" width="18" height="13" rx="1.5"/><path d="m3.5 7 8.5 7 8.5-7"/>',
    "auge": '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>',
}


def pikto(name: str) -> str:
    return ('<svg class="pikto" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" '
            f'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{ZEICHEN[name]}</svg>')


INFO = '<button type="button" class="info" aria-label="Erklärung">i</button>'


def wert(name: str, zahl: int) -> str:
    return (f'<div class="wertzeile"><span class="name">{name}</span>'
            f'<span class="balken" role="meter" aria-valuenow="{zahl}" aria-valuemin="0" aria-valuemax="100">'
            f'<i style="width:{zahl}%"></i></span><span class="zahl">{zahl}</span></div>')


def stufe(name: str, stufen: int, wort: str) -> str:
    felder = "".join(f'<i class="{"voll" if i < stufen else ""}"></i>' for i in range(5))
    return (f'<div class="wertzeile"><span class="name">{name}</span>'
            f'<span class="stufen" aria-hidden="true">{felder}</span><span class="zahl wort">{wort}</span></div>')


WERTE = [("Stärke", 20), ("Ausdauer", 31), ("Geschwindigkeit", 27), ("Wendigkeit", 36), ("Odem-Kraft", 22),
         ("Präzision", 46), ("Glanz", 100), ("Symmetrie", 100)]
WESEN = [("Gelassenheit", 4, "stark"), ("Mut", 3, "mittel"), ("Ehrgeiz", 1, "sehr schwach"),
         ("Fruchtbarkeit", 4, "stark")]
NAVIGATION = [("gestuet", "Übersicht"), ("stall", "Stall"), ("ei", "Bruthaus"), ("kolben", "Labor"),
              ("buch", "Kontor"), ("waage", "Stadt")]

VORLAGE = """<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<title>Oberflächen-Probe {titel}</title>
<meta name="viewport" content="width=1280">
<link rel="stylesheet" href="gemeinsam.css">
<link rel="stylesheet" href="{kennung}.css">
</head>
<body class="richtung-{kennung}">
<main class="schirm">
  <div class="buehne">
    <img class="raum" src="texturen/buehne-box.webp" alt="Boxansicht: Funkel steht im Stroh ihrer Box">
    <div class="buehnenrahmen" aria-hidden="true"></div>
  </div>

  <section class="fenster" role="dialog" aria-labelledby="titel">
    <header class="fenster-kopf">
      <h2 id="titel">Funkel vom Aschenhorst</h2>
      <p class="untertitel">Funkendrache · ♀ Weibchen · Adult, 14 Wochen</p>
      <button type="button" class="schliessen" aria-label="Schließen (Esc)"><span>×</span></button>
    </header>
    <div class="reiter" role="tablist" aria-label="Seiten des Steckbriefs">
      <button type="button" role="tab" aria-selected="true">Steckbrief</button>
      <button type="button" role="tab" aria-selected="false">Lebensbuch</button>
      <button type="button" role="tab" aria-selected="false">Gene</button>
      <button type="button" role="tab" aria-selected="false">Abstammung</button>
    </div>
    <div class="fenster-koerper">
      <section class="seite links">
        <h3>Bindung{info}</h3>
        <div class="wertzeile breit"><span class="name">Stufe: Verbunden</span><span class="balken" role="meter" aria-valuenow="66" aria-valuemin="0" aria-valuemax="100"><i style="width:66%"></i></span><span class="zahl">66</span></div>
        <p class="klein">Nächste Stufe ab 80.</p>
        <p class="klein">Stimmung{info}: <strong>übermütig</strong></p>
        <p class="klein">Schwerpunkte{info}: <strong>Spielen</strong> · lässt sich reiten</p>
        <h3>Eigenheiten{info}</h3>
        <ul class="liste-schlicht">
          <li><strong>Naschkatze</strong> – Bettelt um Leckerbissen.<br><span class="klein leise">Lieblingsfutter wirkt doppelt auf Stimmung und Bindung.</span></li>
          <li><strong>Gesellig</strong> – Braucht Gesellschaft im Stall.<br><span class="klein leise">Froh mit vielen Drachen im Stall, allein missmutig.</span></li>
        </ul>
        <h3>Vorlieben{info}</h3>
        <p class="klein">Lieblingsfutter: <strong>Hammel und Wild</strong> · Abneigung: <strong>Erze und Kristalle</strong> · Lieblingsbeschäftigung: <strong>Fliegen</strong></p>
        <p class="stempel" aria-label="Zuchtreif"><span>Zuchtreif</span></p>
      </section>
      <section class="seite rechts">
        <h3>Werte<button type="button" class="info offen" aria-label="Erklärung" aria-expanded="true">i</button></h3>
        <div class="werte">{werte}</div>
        <p class="klein leise">Genau gemessen.</p>
        <h3>Wesen und Zucht{info}</h3>
        <div class="werte">{wesen}</div>
      </section>
    </div>
    <footer class="fenster-fuss">
      <button type="button" class="knopf">{herz} Zuwendung</button>
      <button type="button" class="knopf leise">{futter} Plan: Aufzucht</button>
      <button type="button" class="knopf leise" disabled>In den Ruhestand</button>
    </footer>
  </section>

  <aside class="zettel" role="status">
    <p class="zettel-titel">Werte</p>
    <p>Was ein Drache heute kann. Ohne Messstand siehst du nur grobe Stufen.</p>
    <p class="zettel-fuss"><a href="#">Im Handbuch: Potenzial, Messstand</a></p>
  </aside>

  <footer class="leiste" aria-label="Leiste">
    <div class="leiste-gruppe">
      <button type="button" class="leistenknopf zurueck" title="Zurück: Stall (Esc)"><span aria-hidden="true">◄</span> Stall</button>
    </div>
    <nav class="leiste-gruppe" aria-label="Schnellnavigation">{navigation}</nav>
    <div class="statuszeile"><span>Funkel, übermütig – klicke auf Bürste, Ball oder Sattel.</span></div>
    <div class="leiste-gruppe">
      <span class="leiste-feld" title="Gold in der Truhe"><span class="muenze" aria-hidden="true"></span> 3.490</span>
      <span class="leiste-feld zweizeilig" title="Datum und Jahreszeit"><span>❦ Herbst</span><small>Woche 17 · Jahr 1</small></span>
      <span class="leiste-feld tage" title="Besondere Tage: noch 3"><i></i><i></i><i></i><b>3</b></span>
      <button type="button" class="leistenknopf post" title="Post: 3 ungelesen">{brief}<span class="zahl">3</span></button>
      <button type="button" class="leistenknopf weiter">{pfeil} Weiter</button>
      <button type="button" class="leistenknopf" title="Nur eine Woche">+1</button>
      <button type="button" class="leistenknopf" title="Menü">{regler}</button>
    </div>
  </footer>

  <img class="zeiger" src="texturen/{zeiger}.png" alt="" aria-hidden="true">
</main>
</body>
</html>
"""


def baue_html() -> None:
    navigation = "".join(
        f'<button type="button" class="leistenknopf"{" aria-current=\"page\"" if name == "Stall" else ""} '
        f'title="{name}">{pikto(z)}</button>' for z, name in NAVIGATION)
    for kennung, (datei, titel, zeiger) in RICHTUNGEN.items():
        html = VORLAGE.format(
            kennung=kennung, titel=titel, zeiger=zeiger, info=INFO,
            werte="".join(wert(n, z) for n, z in WERTE), wesen="".join(stufe(*w) for w in WESEN),
            navigation=navigation, herz=pikto("herz"), futter=pikto("futter"), brief=pikto("brief"),
            pfeil=pikto("pfeil"), regler=pikto("regler"))
        (HIER / f"{datei}.html").write_text(html, encoding="utf-8")


def baue_bilder() -> None:
    """Bühnenbild aus der Aufnahme des Spikes (oberstes Feld, ohne Beschriftung) und kleine Mauszeiger."""
    TEXTUREN.mkdir(exist_ok=True)
    feld = Image.open(BOX).convert("RGB").crop((0, 18, 1200, 675))
    feld.resize((1280, 701), Image.LANCZOS).save(TEXTUREN / "buehne-box.webp", quality=86, method=6)
    for zeiger in TEXTUREN.glob("zeiger-*.png"):
        if zeiger.stem.endswith("-klein"):
            continue
        bild = Image.open(zeiger).convert("RGBA")
        bild.thumbnail((40, 40), Image.LANCZOS)
        bild.save(zeiger.with_name(f"{zeiger.stem}-klein.png"), optimize=True)


def nimm_auf() -> None:
    AUFNAHMEN.mkdir(exist_ok=True)
    for datei, _, _ in RICHTUNGEN.values():
        roh = AUFNAHMEN / f"{datei}.png"
        subprocess.run(
            ["chromium", "--headless=new", "--hide-scrollbars", "--no-sandbox", "--disable-gpu",
             "--force-device-scale-factor=1", "--window-size=1280,720", "--virtual-time-budget=3000",
             f"--screenshot={roh}", f"file://{HIER / (datei + '.html')}"],
            check=True, capture_output=True, timeout=120)
        Image.open(roh).convert("RGB").save(AUFNAHMEN / f"{datei}.jpg", quality=90)
        roh.unlink()
        print(AUFNAHMEN / f"{datei}.jpg")


def main() -> None:
    baue_bilder()
    baue_html()
    if "--ohne-aufnahmen" not in sys.argv:
        nimm_auf()


if __name__ == "__main__":
    main()
