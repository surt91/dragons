# Offene Bilder

Bilder, die gebraucht werden, aber noch nicht fertig sind, meist weil das enge Kontingent von Nano Banana erschöpft war. Das Wichtigste steht oben. Ein geliefertes Bild wird hier gelöscht.

**Über `agy`** (Skill `bilder-erzeugen`), nur bestimmte oder alle: `python3 werkzeuge/nano_banana.py design/grafik/bilder-offen.md --aus input/offen [--nur gruft-abstieg,gruft-ruhe]`

**Von Hand** (Auftraggeber, Gemini-App): Prompt kopieren, die Referenzbilder in der genannten Reihenfolge anhängen, das Ergebnis als `<Schlüssel>.png` oder `.jpg` in `input/offen/` ablegen.

**Szenenbilder ausliefern** (nach dem Ansehen; der Ordner darf nur Szenenbilder enthalten, das Werkzeug liefert alles darin als Ausflugsbild aus): `python3 werkzeuge/raeume/szenen_nachliefern.py --neu input/offen`, dann `python3 packages/app/werkzeuge/raumbilder.py`. Für neue Schlüssel einen Eintrag in `SZENENBILD_LAGE` setzen, außer bei Winterfassungen: Sie erben die Lage des Grundbilds und erscheinen im Winter von selbst.

**Aufbau eines Eintrags** (das Werkzeug liest ihn): Überschrift dritter Stufe, die drei Zeilen, dann der Prompt als Codeblock. Stehen mehrere Schlüssel in einem Eintrag, gilt der Prompt für jeden; `{grund}` ist der Schlüssel ohne `-fruehling`, `-herbst` oder `-winter`.

## Regionen der Wildfang-Reisen (ADR 0051)

**Konzept.** Das Planungsfenster der Expeditionen zeigt bisher nur Merle. Je Region ein Szenenbild, das neben ihrem Porträt steht: der Ort aus der Beschreibung (`daten/expeditionen.ts`), die wilden Tiere klein in der Mitte, dazu eine Beobachtung aus Merles Briefen. Kein Mensch, kein eigener Drache. Jede Region hat ihre eigene Lichtstimmung (Dämmerung, Glut, Seenebel, trübes Moor, Morgenrot), damit man sie auf einen Blick unterscheidet. „Die wilden Weiden“ teilen sich das Bild mit den „fernen Weiden“.

**Jahreszeiten** (Auftraggeber, 2026-12-31): Der Spieler startet die Reise selbst und zu jeder Zeit, deshalb bekommt jede Region alle vier Jahreszeiten. Das Grundbild (`region-<name>`) ist der Sommer; `-fruehling`, `-herbst` und `-winter` zeichnen genau dieses Bild um, mit gleichem Ausschnitt und denselben Tieren. Die Texte haben ihre Fassungen schon (`jeJahreszeit` in `daten/expeditionen.ts`).

**Einbau:** Der Platz im Planungsfenster steht (`raeume/reisebilder.ts`); ein Bild erscheint, sobald es im Manifest ist. Ausliefern nach dem Ansehen: `python3 werkzeuge/raeume/szenen_nachliefern.py --neu input/regionen --nach reisen`, Vignetten mit `--neu input/szenarien --nach szenarien`, dann `python3 packages/app/werkzeuge/raumbilder.py`. Die Prompts sind noch nicht erprobt; mit einem Bild anfangen.

**Erzeugen** (nicht nach `input/offen/`, sonst werden sie als Ausflugsbilder ausgeliefert): zuerst `node werkzeuge/drachen_referenzen.mjs` (zeichnet die Tiere als Referenz), dann `python3 werkzeuge/nano_banana.py design/grafik/bilder-offen.md --aus input/regionen --nur region-funkenlichtung,region-glutkluefte,region-ferne-weiden,region-steinmoor,region-wolkenterrassen`. Beim Ansehen Beine und Flügel zählen. Erst wenn die fünf Grundbilder gut sind, die Jahreszeiten holen (sie nehmen `input/regionen/{grund}.jpg` als Referenz): derselbe Befehl mit den Schlüsseln der gewünschten Fassungen, jedes Bild neben sein Grundbild legen.

### Funkenlichtung

- Schlüssel: region-funkenlichtung
- Format: 3:2 landscape
- Referenzen: packages/app/src/raeume/bilder/ausfluege/wald-vogelsang.webp, input/referenzen/funkendrache.png

```text
Hand-drawn European picture-book illustration in exactly the style of the FIRST attached picture: warm dark-brown ink outlines, fine hatching, translucent but saturated watercolour with a fully painted sky, soft irregular watercolour edge fading into cream paper. No text, no lettering, no frame, no people. The dragons are of the kind shown in the LAST attached picture: copy its body plan, head shape, wings, tail and colouring, but draw them in ink and watercolour like the landscape and in new natural poses. The first picture gives style and kind of place only; do not copy its objects. A hidden clearing deep in an old beech forest at dusk. Tall trunks frame it like a gate; the clearing is full of pale summer flowers, flowering shrubs and high grass, violet-blue shadow between the trees, a last warm band of light in the sky. Three small golden-green dragons with pearly lilac wings: two sleep curled up between the blossoms, one lifts its head and looks towards the viewer. A few tiny warm sparks of light hang in the twigs above them. The animals are wild and keep their distance: small in the middle distance, each no taller than a sixth of the picture, no collars, no harness. Every animal has the correct number of legs and wings. Four legs and two wings each.
```

### Glutklüfte

- Schlüssel: region-glutkluefte
- Format: 3:2 landscape
- Referenzen: packages/app/src/raeume/bilder/ausfluege/geroell-hoehle.webp, input/referenzen/glutdrache.png

```text
Hand-drawn European picture-book illustration in exactly the style of the FIRST attached picture: warm dark-brown ink outlines, fine hatching, translucent but saturated watercolour with a fully painted sky, soft irregular watercolour edge fading into cream paper. No text, no lettering, no frame, no people. The dragons are of the kind shown in the LAST attached picture: copy its body plan, head shape, wings, tail and colouring, but draw them in ink and watercolour like the landscape and in new natural poses. The first picture gives style and kind of place only; do not copy its objects. Deep warm rock clefts in ochre and rust-red stone behind old castle ruins; at the upper left edge a broken bit of castle wall stands small against a pale evening sky. A faint orange glow comes from the depth of the clefts and thin steam rises; no lava, no fire, no flames. Three sturdy red dragons with orange wings and curved horns: one old, heavy one lies on a warm ledge, two younger ones push playfully forehead against forehead on the cleft floor. The animals are wild and keep their distance: small in the middle distance, each no taller than a sixth of the picture, no collars, no harness. Every animal has the correct number of legs and wings. Four legs and two wings each. No eggs, no lizard.
```

### Ferne Weiden

- Schlüssel: region-ferne-weiden
- Format: 3:2 landscape
- Referenzen: packages/app/src/raeume/bilder/ausfluege/nebelinseln-heide.webp, input/referenzen/wyvern.png

```text
Hand-drawn European picture-book illustration in exactly the style of the FIRST attached picture: warm dark-brown ink outlines, fine hatching, translucent but saturated watercolour with a fully painted sky, soft irregular watercolour edge fading into cream paper. No text, no lettering, no frame, no people. The dragons are of the kind shown in the LAST attached picture: copy its body plan, head shape, wings, tail and colouring, but draw them in ink and watercolour like the landscape and in new natural poses. The first picture gives style and kind of place only; do not copy its objects. The outermost of a chain of grassy islands in the sea: steep cliffs, soft green pasture on top, further islands behind fading into white morning mist. A herd of sea-green wyverns: four fly in a loose line along the cliff edge, two graze on the pasture with folded wings, a young one hops after them. Fresh wind in the grass, pale sun in the haze. The animals are wild and keep their distance: small in the middle distance, each no taller than a sixth of the picture, no collars, no harness. Every animal has the correct number of legs and wings. Each wyvern has exactly TWO legs and two wings, no front legs.
```

### Steinmoor

- Schlüssel: region-steinmoor
- Format: 3:2 landscape
- Referenzen: packages/app/src/raeume/bilder/ausfluege/bergsee-einsiedelei.webp, input/referenzen/lindwurm.png

```text
Hand-drawn European picture-book illustration in exactly the style of the FIRST attached picture: warm dark-brown ink outlines, fine hatching, translucent but saturated watercolour with a fully painted sky, soft irregular watercolour edge fading into cream paper. No text, no lettering, no frame, no people. The dragons are of the kind shown in the LAST attached picture: copy its body plan, head shape, wings, tail and colouring, but draw them in ink and watercolour like the landscape and in new natural poses. The first picture gives style and kind of place only; do not copy its objects. A wide lonely bog behind a mountain lake: dark pools, tussocks of sedge and cotton grass, big flat grey stone slabs lying criss-cross, the lake and blue mountains behind, low clouds, soft damp light. Two brown wingless serpent dragons with stone-like scales and leaf-shaped back plates: one pushes its head and front legs out from under a tilted slab, the other winds between the pools; behind them low ridges of freshly raised earth show where they burrow. The animals are wild and keep their distance: small in the middle distance, each no taller than a sixth of the picture, no collars, no harness. Every animal has the correct number of legs and wings. Each has a long snake-like body, exactly two short front legs and NO wings. No hut, no house.
```

### Wolkenterrassen

- Schlüssel: region-wolkenterrassen
- Format: 3:2 landscape
- Referenzen: packages/app/src/raeume/bilder/ausfluege/wolkenkamm-aufwind.webp, input/referenzen/himmelsdrache.png

```text
Hand-drawn European picture-book illustration in exactly the style of the FIRST attached picture: warm dark-brown ink outlines, fine hatching, translucent but saturated watercolour with a fully painted sky, soft irregular watercolour edge fading into cream paper. No text, no lettering, no frame, no people. The dragons are of the kind shown in the LAST attached picture: copy its body plan, head shape, wings, tail and colouring, but draw them in ink and watercolour like the landscape and in new natural poses. The first picture gives style and kind of place only; do not copy its objects. High above a mountain ridge, layers of mist lie like broad floating steps one above the other, lit pink and gold from the side by the early morning sun; only a few rocky peaks stand out below. Three very long pale-blue sky dragons with a white mane along the back, thin antlers and tufted tail: one rests coiled on a step of mist, two glide in wide curves between the steps like ribbons. The animals are wild and keep their distance: small in the middle distance, each no taller than a sixth of the picture, no collars, no harness. Every animal has the correct number of legs and wings. Each has a very long slender body, four thin legs and NO wings.
```

### Funkenlichtung im Frühling

- Schlüssel: region-funkenlichtung-fruehling
- Format: 3:2 landscape
- Referenzen: input/regionen/{grund}.jpg

```text
Repaint the attached picture as the same place in another season, in exactly the same style: hand-drawn picture-book illustration, warm dark-brown ink outlines, fine hatching, translucent watercolour, soft irregular watercolour edge fading into cream paper. Keep composition, camera, every rock, tree and hill and every dragon exactly where they are, at the same size, with the same body plan and the same number of legs and wings; add no dragon and remove none. Only season, vegetation, light and weather change. Early spring dusk: thin fresh light-green leaves just opening on the beeches, white wood anemones covering the ground, a wild cherry in white blossom at the edge of the clearing. The dragons sleep between the blossoms. No text, no frame, no people.
```

### Funkenlichtung im Herbst

- Schlüssel: region-funkenlichtung-herbst
- Format: 3:2 landscape
- Referenzen: input/regionen/{grund}.jpg

```text
Repaint the attached picture as the same place in another season, in exactly the same style: hand-drawn picture-book illustration, warm dark-brown ink outlines, fine hatching, translucent watercolour, soft irregular watercolour edge fading into cream paper. Keep composition, camera, every rock, tree and hill and every dragon exactly where they are, at the same size, with the same body plan and the same number of legs and wings; add no dragon and remove none. Only season, vegetation, light and weather change. Autumn dusk: the beeches in copper, gold and rust, the shrubs without flowers, a thick bed of coloured fallen leaves in which the dragons sleep half hidden. No flowers. No text, no frame, no people.
```

### Funkenlichtung im Winter

- Schlüssel: region-funkenlichtung-winter
- Format: 3:2 landscape
- Referenzen: input/regionen/{grund}.jpg

```text
Repaint the attached picture as the same place in another season, in exactly the same style: hand-drawn picture-book illustration, warm dark-brown ink outlines, fine hatching, translucent watercolour, soft irregular watercolour edge fading into cream paper. Keep composition, camera, every rock, tree and hill and every dragon exactly where they are, at the same size, with the same body plan and the same number of legs and wings; add no dragon and remove none. Only season, vegetation, light and weather change. Winter dusk: deep fresh snow on the clearing, all beeches and shrubs completely bare with fine twigs, blue shadows. The two sleeping dragons lie close together in a hollow in the snow, the sparks of light hang between bare twigs. No leaves, no flowers, no ferns, no green grass. No text, no frame, no people.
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

## Szenarien (ADR 0056)

**Konzept.** Je Szenario eine kleine Vignette links auf der Karte in der Auswahl (`SzenarioWahlTeil.svelte`), dieselbe später im Schlussfenster. Ein Motiv, auf Daumengröße lesbar, Ränder laufen ins Papier aus. Sie zeigt das Ziel, das ohnehin auf der Karte steht: bei den Zuchtaufgaben genau den gesuchten Drachen, sonst den erreichten Moment. Sie verrät nichts über den Weg: keine Gründer, keine Eltern, kein Stammbaum. Das Weiß des „Schneekleids“ ist eine Farbe, kein Winter, deshalb kein Schnee.

**Erzeugen:** `node werkzeuge/drachen_referenzen.mjs`, dann `python3 werkzeuge/nano_banana.py design/grafik/bilder-offen.md --aus input/szenarien --nur szenario-vertrauen,szenario-schleife,szenario-schneekleid,szenario-maerchengeweih,szenario-glutnetz,szenario-weisser-hirsch`. Beim Ansehen Merkmale mit dem Zieltext vergleichen (Geweih, glatter Rücken, Netz, Keule); vor dem Einbau auf Kartengröße prüfen.

### Erstes Vertrauen

- Schlüssel: szenario-vertrauen
- Format: 3:2 landscape
- Referenzen: packages/app/src/raeume/bilder/ausfluege/wald-eichhoernchen.webp, input/referenzen/funkendrache.png

```text
Small picture-book vignette in exactly the style of the FIRST attached picture: warm dark-brown ink outlines, fine hatching, translucent but saturated watercolour. One clear subject, large in the picture and readable at thumbnail size; the background only lightly washed and running out in a soft irregular watercolour edge into plain cream paper on all sides. No text, no lettering, no numbers, no frame. The dragon is the one in the LAST attached picture: keep its body plan, head, wings, tail, horns and colouring exactly, but draw it in ink and watercolour and in the new pose. Four legs and two wings. A small golden-green dragon with pearly lilac wings carefully lays its chin into an open human hand. Of the person only the hand and a plain linen sleeve reach in from the right edge. The dragon's eyes are half closed, wings folded, one front paw still raised hesitantly. Behind it a hint of a stable door and straw.
```

### Die erste Schleife

- Schlüssel: szenario-schleife
- Format: 3:2 landscape
- Referenzen: packages/app/src/raeume/bilder/minispiele/kulisse-schau.webp, input/referenzen/funkendrache.png

```text
Small picture-book vignette in exactly the style of the FIRST attached picture: warm dark-brown ink outlines, fine hatching, translucent but saturated watercolour. One clear subject, large in the picture and readable at thumbnail size; the background only lightly washed and running out in a soft irregular watercolour edge into plain cream paper on all sides. No text, no lettering, no numbers, no frame. The dragon is the one in the LAST attached picture: keep its body plan, head, wings, tail, horns and colouring exactly, but draw it in ink and watercolour and in the new pose. Four legs and two wings. A small golden-green dragon with pearly lilac wings stands proudly on a low wooden podium on a village show ground, chest out, head high, a big plain red-and-gold rosette with two ribbons on its chest. Behind it, only lightly washed, a white wooden fence with a string of small pennants. No people.
```

### Das Schneekleid

- Schlüssel: szenario-schneekleid
- Format: 3:2 landscape
- Referenzen: packages/app/src/raeume/bilder/ausfluege/wald-eichhoernchen.webp, input/referenzen/funkendrache-hell.png

```text
Small picture-book vignette in exactly the style of the FIRST attached picture: warm dark-brown ink outlines, fine hatching, translucent but saturated watercolour. One clear subject, large in the picture and readable at thumbnail size; the background only lightly washed and running out in a soft irregular watercolour edge into plain cream paper on all sides. No text, no lettering, no numbers, no frame. The dragon is the one in the LAST attached picture: keep its body plan, head, wings, tail, horns and colouring exactly, but draw it in ink and watercolour and in the new pose. Four legs and two wings. A small dragon with white, faintly pearly scales stands sideways in fresh morning light on a meadow and looks back over its shoulder; one wing is half open so that the light shines through. Soft blue-grey wash behind it so that the white body stands out clearly. No snow, no other dragon.
```

### Das Märchengeweih

- Schlüssel: szenario-maerchengeweih
- Format: 3:2 landscape
- Referenzen: packages/app/src/raeume/bilder/ausfluege/wald-eichhoernchen.webp, input/referenzen/funkendrache-geweih.png

```text
Small picture-book vignette in exactly the style of the FIRST attached picture: warm dark-brown ink outlines, fine hatching, translucent but saturated watercolour. One clear subject, large in the picture and readable at thumbnail size; the background only lightly washed and running out in a soft irregular watercolour edge into plain cream paper on all sides. No text, no lettering, no numbers, no frame. The dragon is the one in the LAST attached picture: keep its body plan, head, wings, tail, horns and colouring exactly, but draw it in ink and watercolour and in the new pose. Four legs and two wings. A small golden-green dragon with a delicate branching antler and a completely smooth back without any spikes stands between two ferns like a creature from an old fairy-tale book, head raised, seen from the side so that antler and smooth back are both clearly visible against a light green wash. No other dragon.
```

### Das Netz in der Glut

- Schlüssel: szenario-glutnetz
- Format: 3:2 landscape
- Referenzen: packages/app/src/raeume/bilder/ausfluege/ruinen-warme-steine.webp, input/referenzen/glutdrache-netz.png

```text
Small picture-book vignette in exactly the style of the FIRST attached picture: warm dark-brown ink outlines, fine hatching, translucent but saturated watercolour. One clear subject, large in the picture and readable at thumbnail size; the background only lightly washed and running out in a soft irregular watercolour edge into plain cream paper on all sides. No text, no lettering, no numbers, no frame. The dragon is the one in the LAST attached picture: keep its body plan, head, wings, tail, horns and colouring exactly, but draw it in ink and watercolour and in the new pose. Four legs and two wings. A sturdy red dragon lies on warm stone slabs, seen from the side. Over its whole body runs a clear dark-red net pattern, like meshes laid over the lighter red scales. Its tail curves forward into the foreground and ends in a thick knobbed club. Warm orange evening light, plain background. No other dragon.
```

### Der Weiße Hirsch

- Schlüssel: szenario-weisser-hirsch
- Format: 3:2 landscape
- Referenzen: packages/app/src/raeume/bilder/ausfluege/wald-vogelsang.webp, input/referenzen/funkendrache-hirsch.png

```text
Small picture-book vignette in exactly the style of the FIRST attached picture: warm dark-brown ink outlines, fine hatching, translucent but saturated watercolour. One clear subject, large in the picture and readable at thumbnail size; the background only lightly washed and running out in a soft irregular watercolour edge into plain cream paper on all sides. No text, no lettering, no numbers, no frame. The dragon is the one in the LAST attached picture: keep its body plan, head, wings, tail, horns and colouring exactly, but draw it in ink and watercolour and in the new pose. Four legs and two wings. A small white, faintly pearly dragon with a delicate branching antler and a completely smooth back without any spikes stands still like a stag at the edge of a dark beech forest, head turned to the viewer, one front paw raised. Dark blue-green forest shadow behind it, one narrow beam of light on its back. No snow, no deer, no other dragon.
```
