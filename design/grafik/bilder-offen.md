# Offene Bilder

Bilder, die gebraucht werden, aber noch nicht fertig sind, meist weil das enge Kontingent von Nano Banana erschöpft war. Das Wichtigste steht oben. Ein geliefertes Bild wird hier gelöscht.

**Über `agy`** (Skill `bilder-erzeugen`), nur bestimmte oder alle: `python3 werkzeuge/nano_banana.py design/grafik/bilder-offen.md --aus input/offen [--nur gruft-abstieg,gruft-ruhe]`

**Von Hand** (Auftraggeber, Gemini-App): Prompt kopieren, die Referenzbilder in der genannten Reihenfolge anhängen, das Ergebnis als `<Schlüssel>.png` oder `.jpg` in `input/offen/` ablegen.

**Szenenbilder ausliefern** (nach dem Ansehen; der Ordner darf nur Szenenbilder enthalten, das Werkzeug liefert alles darin als Ausflugsbild aus): `python3 werkzeuge/raeume/szenen_nachliefern.py --neu input/offen`, dann `python3 packages/app/werkzeuge/raumbilder.py`. Für neue Schlüssel einen Eintrag in `SZENENBILD_LAGE` setzen, außer bei Winterfassungen: Sie erben die Lage des Grundbilds und erscheinen im Winter von selbst.

**Aufbau eines Eintrags** (das Werkzeug liest ihn): Überschrift dritter Stufe, die drei Zeilen, dann der Prompt als Codeblock. Stehen mehrere Schlüssel in einem Eintrag, gilt der Prompt für jeden; `{grund}` ist der Schlüssel ohne `-fruehling`, `-herbst` oder `-winter`.

## Regionen der Wildfang-Reisen (ADR 0051)

**Konzept.** Je Region ein Szenenbild im Planungsfenster der Expedition: der Ort aus der Beschreibung (`daten/expeditionen.ts`), die wilden Tiere klein in der Mitte, dazu eine Beobachtung aus Merles Briefen. Kein Mensch, kein eigener Drache. Jede Region hat ihre eigene Lichtstimmung (Dämmerung, Glut, Seenebel, trübes Moor, Morgenrot), damit man sie auf einen Blick unterscheidet. „Die wilden Weiden“ teilen sich das Bild mit den „fernen Weiden“.

**Jahreszeiten** (Auftraggeber, 2026-12-31): Der Spieler startet die Reise selbst und zu jeder Zeit, deshalb bekommt jede Region alle vier Jahreszeiten. Das Grundbild (`region-<name>`) ist der Sommer; `-fruehling`, `-herbst` und `-winter` zeichnen genau dieses Bild um, mit gleichem Ausschnitt und denselben Tieren. Die Texte haben ihre Fassungen schon (`jeJahreszeit` in `daten/expeditionen.ts`).

**Einbau:** Der Platz im Planungsfenster steht (`raeume/reisebilder.ts`); ein Bild erscheint, sobald es im Manifest ist. Ausliefern nach dem Ansehen: `python3 werkzeuge/raeume/szenen_nachliefern.py --neu input/regionen --nach reisen`, dann `python3 packages/app/werkzeuge/raumbilder.py`. Die fünf Grundbilder sowie Herbst und Winter der Funkenlichtung sind geliefert; fehlt eine Fassung, zeigt das Fenster in dieser Jahreszeit kein Bild.

**Erzeugen** (nicht nach `input/offen/`, sonst werden sie als Ausflugsbilder ausgeliefert): `python3 werkzeuge/nano_banana.py design/grafik/bilder-offen.md --aus input/regionen`. Referenz ist jeweils das Grundbild `input/regionen/{grund}.jpg`. Jedes Bild neben sein Grundbild legen, Beine und Flügel zählen.

### Funkenlichtung im Frühling

- Schlüssel: region-funkenlichtung-fruehling
- Format: 3:2 landscape
- Referenzen: input/regionen/{grund}.jpg

```text
Repaint the attached picture as the same place in another season, in exactly the same style: hand-drawn picture-book illustration, warm dark-brown ink outlines, fine hatching, translucent watercolour, soft irregular watercolour edge fading into cream paper. Keep composition, camera, every rock, tree and hill and every dragon exactly where they are, at the same size, with the same body plan and the same number of legs and wings; add no dragon and remove none. Only season, vegetation, light and weather change. Early spring dusk: thin fresh light-green leaves just opening on the beeches, white wood anemones covering the ground, a wild cherry in white blossom at the edge of the clearing. The dragons sleep between the blossoms. No text, no frame, no people.
```

### Glutklüfte im Frühling

- Schlüssel: region-glutkluefte-fruehling
- Format: 3:2 landscape
- Referenzen: input/regionen/{grund}.jpg

```text
Repaint the attached picture as the same place in another season, in exactly the same style: hand-drawn picture-book illustration, warm dark-brown ink outlines, fine hatching, translucent watercolour, soft irregular watercolour edge fading into cream paper. Keep composition, camera, every rock, tree and hill and every dragon exactly where they are, at the same size, with the same body plan and the same number of legs and wings; add no dragon and remove none. Only season, vegetation, light and weather change. Spring: fresh green tufts and small yellow flowers in the cracks at the cool outer edge of the rocks, light green hills behind the wall, soft rain-washed evening sky. No text, no frame, no people.
```

### Glutklüfte im Herbst

- Schlüssel: region-glutkluefte-herbst
- Format: 3:2 landscape
- Referenzen: input/regionen/{grund}.jpg

```text
Repaint the attached picture as the same place in another season, in exactly the same style: hand-drawn picture-book illustration, warm dark-brown ink outlines, fine hatching, translucent watercolour, soft irregular watercolour edge fading into cream paper. Keep composition, camera, every rock, tree and hill and every dragon exactly where they are, at the same size, with the same body plan and the same number of legs and wings; add no dragon and remove none. Only season, vegetation, light and weather change. Autumn: dry russet grass and red creeper on the castle wall, a few brown leaves blown into the clefts, low golden evening light, thicker white steam in the cool air. No text, no frame, no people.
```

### Glutklüfte im Winter

- Schlüssel: region-glutkluefte-winter
- Format: 3:2 landscape
- Referenzen: input/regionen/{grund}.jpg

```text
Repaint the attached picture as the same place in another season, in exactly the same style: hand-drawn picture-book illustration, warm dark-brown ink outlines, fine hatching, translucent watercolour, soft irregular watercolour edge fading into cream paper. Keep composition, camera, every rock, tree and hill and every dragon exactly where they are, at the same size, with the same body plan and the same number of legs and wings; add no dragon and remove none. Only season, vegetation, light and weather change. Winter: the castle wall, the hills and the outer rocks lie under snow, but in the clefts and around the dragons the warm stone is bare and dry; at the border the snow melts into dark wet edges. Thick white steam in the cold air. No green plants. No text, no frame, no people.
```

### Ferne Weiden im Frühling

- Schlüssel: region-ferne-weiden-fruehling
- Format: 3:2 landscape
- Referenzen: input/regionen/{grund}.jpg

```text
Repaint the attached picture as the same place in another season, in exactly the same style: hand-drawn picture-book illustration, warm dark-brown ink outlines, fine hatching, translucent watercolour, soft irregular watercolour edge fading into cream paper. Keep composition, camera, every rock, tree and hill and every dragon exactly where they are, at the same size, with the same body plan and the same number of legs and wings; add no dragon and remove none. Only season, vegetation, light and weather change. Spring: very fresh bright green grass with many small pink thrift flowers along the cliff edge, clear cool light, thin mist. No text, no frame, no people.
```

### Ferne Weiden im Herbst

- Schlüssel: region-ferne-weiden-herbst
- Format: 3:2 landscape
- Referenzen: input/regionen/{grund}.jpg

```text
Repaint the attached picture as the same place in another season, in exactly the same style: hand-drawn picture-book illustration, warm dark-brown ink outlines, fine hatching, translucent watercolour, soft irregular watercolour edge fading into cream paper. Keep composition, camera, every rock, tree and hill and every dragon exactly where they are, at the same size, with the same body plan and the same number of legs and wings; add no dragon and remove none. Only season, vegetation, light and weather change. Autumn: straw-yellow and rust-brown grass bent by the wind, heavy grey clouds with a gap of pale light, darker sea with white crests. No text, no frame, no people.
```

### Ferne Weiden im Winter

- Schlüssel: region-ferne-weiden-winter
- Format: 3:2 landscape
- Referenzen: input/regionen/{grund}.jpg

```text
Repaint the attached picture as the same place in another season, in exactly the same style: hand-drawn picture-book illustration, warm dark-brown ink outlines, fine hatching, translucent watercolour, soft irregular watercolour edge fading into cream paper. Keep composition, camera, every rock, tree and hill and every dragon exactly where they are, at the same size, with the same body plan and the same number of legs and wings; add no dragon and remove none. Only season, vegetation, light and weather change. Winter: a thin blanket of snow on the island tops, single tufts of dry grass sticking out, frost on the cliffs, dark steel-blue sea without ice, white misty air. The two grazing wyverns scrape in the snow for food. No green grass, no flowers. No text, no frame, no people.
```

### Steinmoor im Frühling

- Schlüssel: region-steinmoor-fruehling
- Format: 3:2 landscape
- Referenzen: input/regionen/{grund}.jpg

```text
Repaint the attached picture as the same place in another season, in exactly the same style: hand-drawn picture-book illustration, warm dark-brown ink outlines, fine hatching, translucent watercolour, soft irregular watercolour edge fading into cream paper. Keep composition, camera, every rock, tree and hill and every dragon exactly where they are, at the same size, with the same body plan and the same number of legs and wings; add no dragon and remove none. Only season, vegetation, light and weather change. Spring: brown moor with fresh green sedge shoots, yellow marsh marigolds at the pools, high water, last snow only on the far mountains. No text, no frame, no people.
```

### Steinmoor im Herbst

- Schlüssel: region-steinmoor-herbst
- Format: 3:2 landscape
- Referenzen: input/regionen/{grund}.jpg

```text
Repaint the attached picture as the same place in another season, in exactly the same style: hand-drawn picture-book illustration, warm dark-brown ink outlines, fine hatching, translucent watercolour, soft irregular watercolour edge fading into cream paper. Keep composition, camera, every rock, tree and hill and every dragon exactly where they are, at the same size, with the same body plan and the same number of legs and wings; add no dragon and remove none. Only season, vegetation, light and weather change. Autumn: sedge and moor grass in orange, rust and ochre, no cotton grass, low fog over the pools, muted grey light. No text, no frame, no people.
```

### Steinmoor im Winter

- Schlüssel: region-steinmoor-winter
- Format: 3:2 landscape
- Referenzen: input/regionen/{grund}.jpg

```text
Repaint the attached picture as the same place in another season, in exactly the same style: hand-drawn picture-book illustration, warm dark-brown ink outlines, fine hatching, translucent watercolour, soft irregular watercolour edge fading into cream paper. Keep composition, camera, every rock, tree and hill and every dragon exactly where they are, at the same size, with the same body plan and the same number of legs and wings; add no dragon and remove none. Only season, vegetation, light and weather change. Winter: the moor is frozen, the pools covered with grey-blue ice with fine cracks, snow on the stone slabs, tussocks and mountains, frosted dry sedge. Where the dragons break through and along the ridges the dark earth is freshly thrown up on the snow. No green plants. No text, no frame, no people.
```

### Wolkenterrassen im Frühling

- Schlüssel: region-wolkenterrassen-fruehling
- Format: 3:2 landscape
- Referenzen: input/regionen/{grund}.jpg

```text
Repaint the attached picture as the same place in another season, in exactly the same style: hand-drawn picture-book illustration, warm dark-brown ink outlines, fine hatching, translucent watercolour, soft irregular watercolour edge fading into cream paper. Keep composition, camera, every rock, tree and hill and every dragon exactly where they are, at the same size, with the same body plan and the same number of legs and wings; add no dragon and remove none. Only season, vegetation, light and weather change. Spring: the rocky peaks half covered with melting snow, small green alpine cushions with tiny flowers on the nearest rock, very clear fresh morning light. No text, no frame, no people.
```

### Wolkenterrassen im Herbst

- Schlüssel: region-wolkenterrassen-herbst
- Format: 3:2 landscape
- Referenzen: input/regionen/{grund}.jpg

```text
Repaint the attached picture as the same place in another season, in exactly the same style: hand-drawn picture-book illustration, warm dark-brown ink outlines, fine hatching, translucent watercolour, soft irregular watercolour edge fading into cream paper. Keep composition, camera, every rock, tree and hill and every dragon exactly where they are, at the same size, with the same body plan and the same number of legs and wings; add no dragon and remove none. Only season, vegetation, light and weather change. Autumn: the mist denser and higher, the nearest rock with rust-red alpine grass, warm copper and violet morning light, first dusting of snow on the farthest peaks only. No text, no frame, no people.
```

### Wolkenterrassen im Winter

- Schlüssel: region-wolkenterrassen-winter
- Format: 3:2 landscape
- Referenzen: input/regionen/{grund}.jpg

```text
Repaint the attached picture as the same place in another season, in exactly the same style: hand-drawn picture-book illustration, warm dark-brown ink outlines, fine hatching, translucent watercolour, soft irregular watercolour edge fading into cream paper. Keep composition, camera, every rock, tree and hill and every dragon exactly where they are, at the same size, with the same body plan and the same number of legs and wings; add no dragon and remove none. Only season, vegetation, light and weather change. Winter: all peaks and the nearest rock under deep snow with blue shadows, pale icy sky, the mist steps white and pale blue with only a thin line of cold pink light. No plants. No text, no frame, no people.
```
