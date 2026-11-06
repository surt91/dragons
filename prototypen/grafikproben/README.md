# Grafikproben

Proben aller Grafikstile aus [design/grafik/stil-optionen.md](../../design/grafik/stil-optionen.md). Einstieg: **[index.html](index.html)** im Browser öffnen (funktioniert direkt per Datei, ohne Server).

| Stil | Entstehung | Dateien |
|---|---|---|
| A – Vektor | prozedural, Browser (SVG) | `prozedural/drache.js`, `prozedural/stil-flach.js`, `prozedural/stil-a.html` |
| B – Naturkunde | prozedural, Browser (SVG-Filter) | `prozedural/stil-naturkunde.js`, `prozedural/stil-b.html` |
| C – Gemalte Teile | KI-Bild (gpt-image-2) | `genai/generieren.py`, Rohbilder in `genai/roh/` |
| D1 – Pixelart | prozedural (A gerastert + k-Means-Palette) | `prozedural/stil-pixel.js`, `prozedural/stil-d1.html` |
| D2 – Pixelart | KI-Bild, nachgerastert | `genai/generieren.py` |
| E – 3D | prozedural, Blender | `blender/drache3d.py`, `blender/glutdrache.glb` |

## Neu erzeugen

```bash
# Prozedurale Stile (A, B, D1) als PNG – braucht Chromium
./aufnehmen.sh "stil-a.html?nur=glutdrache&text=0" bilder/a-glutdrache.png 1040 640
./aufnehmen.sh "stil-a.html?nur=variation" bilder/a-variation.png 1400 700

# KI-Bilder (C, D2) – liest OPENAI_KEY aus der .env im Projektwurzelverzeichnis,
# vorhandene Rohbilder werden übersprungen
python3 -I genai/generieren.py

# 3D (E)
cd blender && blender -b --factory-startup -P drache3d.py -- --art glutdrache --out ../bilder/e-glutdrache.png --samples 64
```

Die Seiten `prozedural/stil-*.html` kennen die Parameter `?nur=<art>` (glutdrache, wyvern, lindwurm, himmelsdrache, hybrid, variation), `&breite=` und `&text=0`.

Die KI-Bilder (C, D2) wurden nachbearbeitet: verkleinert, die Pixelart per Rastererkennung auf ein sauberes Raster gebracht und die Farbvarianten per Farbton-Drehung erzeugt. Die Skript-Schnipsel dafür stehen nicht in einer eigenen Datei, weil es sich um einmalige Nacharbeit handelt.
