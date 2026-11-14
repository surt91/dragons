# Stile: Kandidaten als Daten und Probebilder

Werkzeug zur Überarbeitung der Optik ([Stil-Kandidaten](../../design/grafik/stil-kandidaten.md)). **Gewählt ist `papier-federaquarell`** (5c, Papiertheater in kolorierter Federzeichnung, [ADR 0015](../../design/entscheidungen/0015-optik-papiertheater-in-kolorierter-federzeichnung.md)); in `stile.py` steht die Kennung als `GEWAEHLT`. Jeder Stil ist ein Satz von Prompt-Bausteinen in `stile.py`. `proben.py` erzeugt damit dieselben Motive in jedem Stil, `galerie.py` baut daraus die [Galerie](../../prototypen/stilproben/index.html). Bilder entstehen lokal mit Qwen-Image 2.1 über ComfyUI ([`werkzeuge/comfyui/`](../comfyui/README.md)); Lizenz `qwen-research`, nicht-kommerziell.

## Ablauf

```bash
python3 -I werkzeuge/stile/proben.py --liste                      # alle Prompts ansehen
python3 -I werkzeuge/stile/proben.py [stil,…|alle] [motiv,…|alle] [--seeds=1,2] [--basis] [--neu]
python3 -I werkzeuge/stile/galerie.py                             # Auswahl → prototypen/stilproben/
python3 -I werkzeuge/stile/nachbearbeitung.py quelle.png ziel.png --faktor=4 --farben=256 --streuung=20
```

- `proben.py` schreibt `prototypen/stilproben/roh/<stil>/<motiv>-s<seed>.png` mit JSON daneben (Prompt, Seed, Größe, Modell, Dauer). Vorhandene Dateien werden übersprungen. `roh/` ist nicht versioniert; alles lässt sich über Prompt und Seed neu erzeugen.
- `auswahl.json` nennt je Stil und Motiv den Seed für die Galerie.
- `galerie.py` legt die gewählten Bilder als WebP in `prototypen/stilproben/bilder/` ab (Szenen auf 1600 × 900), wendet die Nachbearbeitung des Stils an und schreibt `index.html`.

## Dateien

| Datei | Zweck |
|---|---|
| `stile.py` | **Stile als Daten:** `szene`, `aussen` (Satz ohne Bühne für Außenbilder), `objekt`, `teile`, `verweis`, `darstellung` je Bildart, `drache`, `nachbearbeitung` |
| `proben.py` | Motive (stilneutraler Inhalt) und Erzeugung; Vorlagen für das Übertragen eines vorhandenen Bilds: `UMZEICHNEN` (Innenräume, Fassung `a`), `UMZEICHNEN_GENAU` (Übersicht, Stadt, Außenräume, Fassung `c`), `UMZEICHNEN_OBJEKT` (Sprites, Fassung `objekt`) |
| `nachbearbeitung.py` | 90er-Raster: verkleinern, geordnet rastern (Bayer 8 × 8), Palette, hart vergrößern |
| `galerie.py`, `auswahl.json` | Auswahl und Galerie |

## Stile

| Kennung | Stil | Nachbearbeitung |
|---|---|---|
| `vga` | Voll in den 90ern: VGA-Pixelgrafik | Raster 400 × 225 und 800 × 450, 256 Farben je Bild |
| `studienblatt` | Pergament: Renaissance-Studienblatt | – |
| `buchmalerei` | Pergament: mittelalterliche Buchmalerei | – |
| `kupferstich` | Alte Bücher: kolorierter Kupferstich | – |
| `papiertheater` | Papiertheater: Kulissen und Gliederfiguren aus Papier | – (Schnittrand, Schatten und Ebenen wären Sache der Bühne) |
| `papier-studienblatt` | 5a: Papiertheater in Federzeichnung, ohne weiße Kanten | – |
| `papier-feldskizze` | 5b: Papiertheater in Bleistift und Aquarell, ohne weiße Kanten | – |
| `papier-federaquarell` | 5c: Papiertheater in kolorierter Federzeichnung, ohne weiße Kanten | – |
| `zeichentrick` | Voll in den 90ern: Zeichentrick-Folie | – |
| `farbholzschnitt` | Farbholzschnitt um 1900 | – |
| `feldskizze` | Feldskizzenbuch: Bleistift und Aquarell | – |
| `bilderbuch` | Ist-Stand (Vergleich), Sätze wie in der Raum- und Teile-Pipeline | – |

## Motive

| Kennung | Baustein | Zweck |
|---|---|---|
| `uebersicht`, `box`, `figur`, `portraet` | `szene` | Eindruck des Stils: Landschaft mit Gebäuden, Innenraum mit Drache, Person im Raum (Tierärztin im Labor), Porträt |
| `gebaeude` | `objekt`, transparent | freigestelltes Sprite |
| `teil-kopf` | `teile`, transparent | Drachen-Teil in Graustufen, derselbe Kopf wie in `werkzeuge/teile/` |
| `umzeichnen` | `szene` als Bearbeitung | Kontor der App in den Stil übertragen, Aufbau bleibt |

## Einen Stil in die Pipelines übernehmen

Seit 2026-11-13 (Arbeitspaket 1 der [Umsetzung](../../design/grafik/papiertheater-umsetzung.md)) beziehen die Pipelines ihre Sätze aus `stile.py` (`STILE[GEWAEHLT]`) statt aus festen Konstanten:

- `werkzeuge/raeume/bausteine.py`: Neu-Prompts bekommen je Kamera `szene` (Innenräume), `aussen` (Übersicht, Straße) oder `objekt` (Gebäude, Gegenstände, Figuren); die Vorlagen für Bearbeitungen enden mit `verweis` statt „Same painting style“. `KAMERA` beschreibt nur noch Blickwinkel und Ausschnitt; die `darstellung` des Stils wird nicht übernommen (sie verlangt aufgestellte Kulissen bzw. die Papierbühne, die das Modell bei Neu-Prompts als Papiermodell auf weißem Grund malt).
- `werkzeuge/raeume/katalog.py`: Skizzen- und Ausschnitt-Einträge nehmen `szene` bzw. `aussen`, Bearbeitungen `verweis`; kein Eintrag trägt mehr einen festen Stil-Satz.
- `werkzeuge/teile/teile_generieren.py`: `teile`.
- Vorhandene Bilder: `werkzeuge/raeume/umzeichnen.py` (Fassungen `a`, `c`, `objekt` mit den Vorlagen aus `proben.py`), Ergebnis auf die Größe der Vorlage strecken (nicht zuschneiden) und richten.
- Neuaufbau von Innenräumen nach Skizze (Bruthaus-Panorama): das Druckbild ohne Bühne mit gedämpft benannten Innenraumfarben (`_STIL_INNEN_DRUCK` in `werkzeuge/raeume/katalog.py`, abgeleitet von `aussen`); mit `szene` malte das Modell ein Papiermodell mit Rand.
- Stand 2026-11-14: Alle Bilder der App sind mit diesen Sätzen umgezeichnet, neu aufgebaut oder in situ gezeichnet; die Herkunft (`stil`, Prompt, Seed, Modell) steht je Bild in `packages/app/src/raeume/bilder/<schlüssel>.herkunft.json`.

Für `papier-federaquarell` gilt: `szene` (Papierbühne) nur für Innenräume; bei Außenbildern zeichnet das Modell die Bühne wörtlich (Papierbogen mit Rand, verkleinerte Bühne, Kulissenschatten), dort `aussen` (nur das Druckbild, Farben benannt; [Probe](../../prototypen/stilproben/raeume-umzeichnen/README.md)). Der `verweis` ist eigens formuliert: Der abgeleitete („Renaissance … parchment“, „separated only by soft shadows“) zog zum Studienblatt und verlangte gemalte Schatten, die laut ADR 0015 die Bühne zeichnet.

## Erfahrungswerte

- Allgemeine Stil-Sätze reichen nicht: Erst benannte Vorbilder und ausdrückliche Verbote (keine deckenden Flächen, keine Verläufe, keine Tiefe) trennen die Stile vom jetzigen Look.
- Turbo genügt; das Basismodell (`--basis`) brauchte 17–18 statt 6 Sekunden und traf den Stil nicht besser.
- Gleiche Seeds geben über alle Stile fast denselben Bildaufbau.
- Umzeichnen: Seed 1 lieferte in allen acht Stilen das Original mit Flecken, Seed 2 saubere Ergebnisse. Immer mehrere Seeds erzeugen und Nieten aussortieren. Gestreckt auf 1600 × 900 liegt das Ergebnis 0–8 Pixel neben der Vorlage, meist unter 5.
- Die vier Stile der zweiten Runde gelangen beim ersten Versuch, weil ihre Sätze von Anfang an Vorbild, Technik und Verbote nennen.
- Papiertheater ist eine Bühnenform und wird mit einem Druckbild verbunden (`_papierbuehne()` in `stile.py`). Weiße Schnittkanten verschwinden, wenn der Satz sie ausdrücklich ausschließt („without any white border, white outline or sticker edge“) und den Prospekt als einen Bogen ohne Kanten beschreibt; in der Übersicht zeichnet das Modell sie bei farbigen Druckbildern trotzdem um die Gebäude.
- Auch die Drachen-Teile lassen sich umzeichnen: `prototypen/spikes/papierdrache/teile_umzeichnen.py`.
- 90er-Raster: Eine gemeinsame Palette über mehrere Bilder ließ den blassgoldenen Drachen grauweiß werden, deshalb eine Palette je Bild. Mit 48 Farben verschwinden einzelne Farben ganz (Flieder der Flügel, Rot des Fleischs).
- Wörter ziehen Inhalte: „about the size of a pony“ machte aus dem Drachen ein Pferd.
