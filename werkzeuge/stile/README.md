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
| `stile.py` | **Stile als Daten:** `szene`, `objekt`, `teile`, `verweis`, `darstellung` je Bildart, `drache`, `nachbearbeitung` |
| `proben.py` | Motive (stilneutraler Inhalt) und Erzeugung; Vorlage `UMZEICHNEN` für das Übertragen eines vorhandenen Bilds |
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

Nach der Stilentscheidung beziehen die Pipelines ihre Sätze aus `stile.py` statt aus festen Konstanten:

- `werkzeuge/raeume/bausteine.py`: `STIL` → `szene` bzw. `objekt`; `KAMERA` → `darstellung`, wo der Stil eine eigene Darstellung braucht; „Same painting style“ in den Vorlagen für Bearbeitungen → `verweis`
- `werkzeuge/raeume/katalog.py`: `_STIL_SKIZZE` und die Einträge mit festem Stilverweis
- `werkzeuge/teile/teile_generieren.py`: `STIL` → `teile`
- vorhandene Hintergründe mit `UMZEICHNEN` übertragen, das Ergebnis auf Bühnengröße strecken (nicht zuschneiden)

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
