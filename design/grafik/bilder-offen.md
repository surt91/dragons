# Offene Bilder

Bilder, die gebraucht werden, aber noch nicht fertig sind, meist weil das enge Kontingent von Nano Banana erschöpft war. Das Wichtigste steht oben. Ein geliefertes Bild wird hier gelöscht.

**Über `agy`** (Skill `bilder-erzeugen`), nur bestimmte oder alle: `python3 werkzeuge/nano_banana.py design/grafik/bilder-offen.md --aus input/offen [--nur gruft-abstieg,gruft-ruhe]`

**Von Hand** (Auftraggeber, Gemini-App): Prompt kopieren, die Referenzbilder in der genannten Reihenfolge anhängen, das Ergebnis als `<Schlüssel>.png` oder `.jpg` in `input/offen/` ablegen.

**Szenenbilder ausliefern** (nach dem Ansehen; der Ordner darf nur Szenenbilder enthalten, das Werkzeug liefert alles darin als Ausflugsbild aus): `python3 werkzeuge/raeume/szenen_nachliefern.py --neu input/offen`, dann `python3 packages/app/werkzeuge/raumbilder.py`. Für neue Schlüssel einen Eintrag in `SZENENBILD_LAGE` setzen, außer bei Winterfassungen: Sie erben die Lage des Grundbilds und erscheinen im Winter von selbst.

**Aufbau eines Eintrags** (das Werkzeug liest ihn): Überschrift dritter Stufe, die drei Zeilen, dann der Prompt als Codeblock. Stehen mehrere Schlüssel in einem Eintrag, gilt der Prompt für jeden; `{grund}` ist der Schlüssel ohne `-winter`.

## Regionen der Wildfang-Reisen (ADR 0051)

**Konzept.** Das Planungsfenster der Expeditionen zeigt bisher nur Merle. Je Region ein Szenenbild, das neben ihrem Porträt steht: der Ort aus der Beschreibung (`daten/expeditionen.ts`), die wilden Tiere klein in der Mitte, dazu eine Beobachtung aus Merles Briefen. Kein Mensch, kein eigener Drache. Jede Region hat ihre eigene Lichtstimmung (Dämmerung, Glut, Seenebel, trübes Moor, Morgenrot), damit man sie auf einen Blick unterscheidet. „Die wilden Weiden“ teilen sich das Bild mit den „fernen Weiden“.

**Vor dem Einbau zu klären:** Platz im Fenster (`ExpeditionFenster.svelte`) und Winter. Bisher ist keiner der Prompts erprobt (Kontingent erschöpft am 2026-12-31); mit einem Bild je Gruppe anfangen. Die Reisen gehen das ganze Jahr; entweder kommen danach Winterfassungen wie bei den Ausflügen, oder Funkenlichtung („zwischen Blüten“) und Weiden ruhen im Winter.

**Erzeugen** (nicht nach `input/offen/`, sonst werden sie als Ausflugsbilder ausgeliefert): zuerst `node werkzeuge/drachen_referenzen.mjs` (zeichnet die Tiere als Referenz), dann `python3 werkzeuge/nano_banana.py design/grafik/bilder-offen.md --aus input/regionen --nur region-funkenlichtung,region-glutkluefte,region-ferne-weiden,region-steinmoor,region-wolkenterrassen`. Beim Ansehen Beine und Flügel zählen.

### Funkenlichtung

- Schlüssel: region-funkenlichtung
- Format: 3:2 landscape
- Referenzen: packages/app/src/raeume/bilder/ausfluege/wald-vogelsang.webp, input/referenzen/funkendrache.png

```text
Hand-drawn European picture-book illustration in exactly the style of the FIRST attached picture: warm dark-brown ink outlines, fine hatching, translucent but saturated watercolour with a fully painted sky, soft irregular watercolour edge fading into cream paper. No text, no lettering, no frame, no people. The dragons are of the kind shown in the LAST attached picture: copy its body plan, head shape, wings, tail and colouring, but draw them in ink and watercolour like the landscape and in new natural poses. The first picture gives style and kind of place only; do not copy its objects. A hidden clearing deep in an old beech forest at dusk. Tall trunks frame it like a gate; the clearing is full of pale flowering shrubs and high grass, violet-blue shadow between the trees, a last warm band of light in the sky. Three small golden-green dragons with pearly lilac wings: two sleep curled up between the blossoms, one lifts its head and looks towards the viewer. A few tiny warm sparks of light hang in the twigs above them. The animals are wild and keep their distance: small in the middle distance, each no taller than a sixth of the picture, no collars, no harness. Every animal has the correct number of legs and wings. Four legs and two wings each.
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
