# Siegel der Rivalen

Je Rivalen-Gestüt mit Züchter ein Wachssiegel, das seine Briefe siegelt ([ADR 0027](../../design/entscheidungen/0027-rivalen-mit-gesichtern.md), Nachtrag 2026-11-17). Werkzeug: [`siegel.py`](siegel.py), Aufträge in `SIEGEL` (Wachsfarbe, Zeichen, Bänder, Seeds, gewählter Seed).

## Verfahren

Wie die vorhandenen Siegel rot und gold (`packages/app/src/stil/papier/siegel-rot.json`): gemalt mit Qwen-Image 2.1 Turbo über den lokalen Bildserver, **direkt als RGBA** (Prompt-Hülle `qwen.transparent`, kein Freistellen), 1024 × 1024, mit demselben Prompt-Gerüst und Stil-Satz; nur Wachsfarbe, Zeichen der Prägung und Farben der Bänder wechseln. Geliefert wird auf den deckenden Bereich zugeschnitten (Alpha > 40) als WebP nach `packages/app/src/stil/papier/siegel-<rivale>.webp`, Herkunft als JSON daneben.

```bash
export COMFY_URL=…                                         # aus der .env
python3 -I werkzeuge/siegel/siegel.py erzeugen [rivale …] [--seeds=2,3] [--neu]
python3 -I werkzeuge/siegel/siegel.py bogen /tmp/siegel.jpg  # groß und in Briefgröße nebeneinander
python3 -I werkzeuge/siegel/siegel.py liefern [rivale …]     # gewählten Seed (`seed` im Eintrag) in die App
```

Rohbilder liegen in `werkzeuge/siegel/roh/` (nicht versioniert). `liefern` schreibt nur `siegel-<rivale>.*`.

## Größe

320 px breit, je Siegel etwa 70 KB (rot und gold: 480 px, etwa 170 KB). Im Spiel ist ein Siegel höchstens etwa 120 CSS-Pixel breit (Fuß des Briefs 3,6 rem); 320 px reichen bis zu einer Pixeldichte von gut 2,5. Die App lädt sie in Stufe 2 (`PAPIER_SPAETER`, ADR 0020).

## Fallen

- Kleine Zeichen trägt das Modell zuverlässig, wenn der Prompt sie „large“ nennt und sagen lässt, dass sie den Innenkreis füllen.
- **Zwei Dinge übereinander verschmelzen:** „a puffy cloud above an ear of wheat“ wurde in Briefgröße ein Baum oder ein Pilz. Das zweite Ding ausdrücklich „clearly apart“ und waagerecht (Weidezaun) halten.
- Die neuen Siegel sind etwas glänzender und kräftiger schattiert als rot und gold, obwohl der Satz „matt, without any gloss“ derselbe ist.
- Ausbeute (2026-11-17, je vier Seeds): Krone 4 von 4, Amboss mit Flamme 4 von 4, Pfeil über Wellen 4 von 4, Tropfen mit Federkiel 3 von 4 (einmal fast ohne Feder), Wolke über Ähre 0 von 4 eindeutig, Wolke über Weidezaun 4 von 4.

# Siegel des eigenen Gestüts

Je Figur des Wappens ein Wachssiegel (ADR 0031, Nachtrag 2026-11-17), Aufträge in `EIGENE` (Name `eigen-<symbol>`, Kennung wie `WappenSymbol` im Kern). Ein Test der App prüft, dass jede Figur ihr Bild mit Herkunft hat.

## Verfahren

- **Gemalt in neutralem Wachs:** derselbe Prompt wie bei den Rivalen, Wachs „pale silver grey and cool pewter grey“ (wie Silberquell), Bänder „both in clear bright cobalt blue“. Das Blau dient nur als Maske.
- **`liefern` trennt die Ebenen** (`ebenen`): Bänder = deutlich blaue Pixel, um 7 px erweitert (ihre Tintenränder); Wachs = größte zusammenhängende Fläche des Rests, Löcher gefüllt, Rand weich. Das Wachs wird auf ein Quadrat von 320 px gesetzt (längste Seite füllt es) und nach `packages/app/src/stil/siegel/<symbol>.webp` geliefert; vom leeren Rohling (`eigen-rohling`) nur die Bänder als `baender.webp` (320 px breit, Leinwand so, wie sie unter dessen Wachs hingen). Beide bleiben grau.
- **Tönen in der App** (`GestuetSiegel.svelte`): SVG-Filter `k1·Bild·Farbe + k2·Bild + k3·Farbe + k4` (sRGB). Der mittlere Grauton des Wachses ergibt etwa die Wappenfarbe; Glanz wird heller, Tinte und Schatten dunkler, auch bei Schwarz und Nachtblau. Wachs und linkes Band in der Feldfarbe, rechtes Band in der Figurenfarbe.

```bash
python3 -I werkzeuge/siegel/siegel.py erzeugen --eigene              # alle Figuren, Seeds 2–5
python3 -I werkzeuge/siegel/siegel.py bogen /tmp/eigene.jpg --nur=eigen-
python3 -I werkzeuge/siegel/siegel.py liefern --eigene               # gewählte Seeds nach stil/siegel/
python3 -I werkzeuge/siegel/siegel.py liefern eigen-ei --nach=/tmp/x # zum Ausprobieren woanders hin
```

Eine neue Figur: Kennung im Kern, Form in `lib/wappen.ts`, Eintrag in `EIGENE`, erzeugen, Seed wählen, liefern. Das Raster der Figuren bleibt voll (`SYMBOLE_SPALTEN` in `lib/wappen.ts`): in ganzen Zeilen ergänzen oder die Spaltenzahl ändern.

## Größe

Je Figur etwa 45 KB, die Bänder etwa 21 KB. Sie liegen in `stil/siegel/`, nicht bei den Papiertexturen: Das Vorladen holt in Stufe 2 nur das Siegel der gewählten Figur und die Bänder (`eigenesSiegelUrls`), nicht alle.

## Fallen

- Der leere Rohling malt manchmal den Innenkreis durchsichtig (Seed 3): Er taugt dann nicht als Unterlage, für die Bänder aber schon.
- Das Tönen setzt neutrales Wachs voraus. Ein Wachs mit eigenem Farbstich färbt jede Wappenfarbe mit.
- Verworfen (Vergleichsbogen 2026-11-17): leerer Rohling mit der Figur als gezeichneter Prägung. Neben den gemalten Siegeln wirkt sie flach und aufgesetzt.
