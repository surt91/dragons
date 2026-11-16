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
