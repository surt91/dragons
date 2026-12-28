# Offene Bilder

Bilder, die gebraucht werden, aber noch nicht fertig sind, meist weil das enge Kontingent von Nano Banana erschöpft war. Das Wichtigste steht oben. Ein geliefertes Bild wird hier gelöscht.

**Über `agy`** (Skill `bilder-erzeugen`), nur bestimmte oder alle: `python3 werkzeuge/nano_banana.py design/grafik/bilder-offen.md --aus input/offen [--nur gruft-abstieg,gruft-ruhe]`

**Von Hand** (Auftraggeber, Gemini-App): Prompt kopieren, die Referenzbilder in der genannten Reihenfolge anhängen, das Ergebnis als `<Schlüssel>.png` oder `.jpg` in `input/offen/` ablegen.

**Szenenbilder ausliefern** (nach dem Ansehen; der Ordner darf nur Szenenbilder enthalten, das Werkzeug liefert alles darin als Ausflugsbild aus): `python3 werkzeuge/raeume/szenen_nachliefern.py --neu input/offen`, dann `python3 packages/app/werkzeuge/raumbilder.py`. Für neue Schlüssel einen Eintrag in `SZENENBILD_LAGE` setzen, außer bei Winterfassungen: Sie erben die Lage des Grundbilds und erscheinen im Winter von selbst.

**Aufbau eines Eintrags** (das Werkzeug liest ihn): Überschrift dritter Stufe, die drei Zeilen, dann der Prompt als Codeblock. Stehen mehrere Schlüssel in einem Eintrag, gilt der Prompt für jeden; `{grund}` ist der Schlüssel ohne `-winter`.

## Figuren (Auftraggeber 2026-12-26)

Weiße Ränder an Figuren. Freigestelltes liefert `werkzeuge/raeume/nano_liefern.py` aus.

### Schießmeister Konrad

- Schlüssel: schiessmeister-konrad
- Format: 2:3 portrait
- Referenzen: input/figur-schiessmeister-konrad.jpg, packages/app/src/raeume/bilder/portraets/schiessmeister-konrad.webp

```text
Redraw the full-body figure of the first attached image as a clean, high-resolution game asset: a stern grey-haired shooting master with a moustache, long dark green leather coat, brass telescope on his belt, a round striped target under his left arm, dark trousers, laced boots. Exactly the same person, pose, clothing, colours, proportions and strict eye-level view as in the first image; the second image shows the face of the same person, match it closely. Hand-coloured pen-and-watercolour illustration: firm warm brown ink outlines, fine hatching, transparent watercolour. Generate on a true transparent background (RGBA PNG with alpha channel transparency - no white backdrop, no checkerboard pattern, no solid-background drop shadow). Everything outside the figure is fully transparent, ALSO the gaps enclosed by the figure: between arm and body, between hand, bag or tool and body, and inside loops of hair. The dark ink outline is the outermost edge, no white or cream halo. No floor, no cast shadow, no text. Entire body from hair to boot soles visible with clear margins.
```

## Aus der Bildprüfung 2026-12-26

Freigestelltes liefert `werkzeuge/raeume/nano_liefern.py` aus; Bildmaße, Fußpunkt und Schatten danach gegen das alte Bild prüfen.

### Rosette in Bronze

Weg: Nano Banana 3. Falsch: überschärft gezeichnet, gezackter weißer Rand, Stilbruch gegen die Ehrenrosetten und Pokale. Am auffälligsten, sie steht groß im Schrank.

- Schlüssel: trophaee-rosette-bronze
- Format: 2:3 portrait
- Referenzen: packages/app/src/raeume/bilder/trophaeenzimmer/trophaee-rosette-bronze.webp, packages/app/src/raeume/bilder/trophaeenzimmer/trophaee-ehrenrosette-regional.webp

```text
Redraw the object from the first attached image as a clean, high-resolution game asset: a prize rosette of pleated bronze-coloured satin with a plain bronze button in the centre and two broad ribbon tails, mounted on an upright dark wooden board on a flat dark wooden base. Keep the same design, the same arrangement, the same proportions, the same viewing angle and the same colours as in the first image; repair its ragged cut-out edges and remove every remnant of green grass and every green or white fringe. The space beside and between ribbons and board outside the object is EMPTY and fully transparent. The second attached image shows only the required finish and line quality, do not draw that object. Soft watercolour shading instead of harsh, over-sharpened black strokes. Hand-coloured pen drawing in European picture-book style: firm warm dark-brown ink outlines, fine hatching, translucent watercolour washes, warm light from the upper left. Generate on a true transparent background (RGBA PNG with alpha channel transparency - no white backdrop, no checkerboard pattern, no solid-background drop shadow). The dark ink outline is the outermost edge: no white, cream or green halo. No cast shadow, no text. Clear margins, nothing cropped at the edges.
```

### Rosette in Silber

Weg: Nano Banana 3. Falsch: überschärft gezeichnet, gezackter weißer Rand, Stilbruch gegen die Ehrenrosetten und Pokale. Schwächer als bei Bronze, gehört aber zur selben Reihe.

- Schlüssel: trophaee-rosette-silber
- Format: 2:3 portrait
- Referenzen: packages/app/src/raeume/bilder/trophaeenzimmer/trophaee-rosette-silber.webp, packages/app/src/raeume/bilder/trophaeenzimmer/trophaee-ehrenrosette-regional.webp

```text
Redraw the object from the first attached image as a clean, high-resolution game asset: a prize rosette of pleated silver-white satin with a plain silver button in the centre and two broad ribbon tails, mounted on an upright dark wooden board on a flat dark wooden base. Keep the same design, the same arrangement, the same proportions, the same viewing angle and the same colours as in the first image; repair its ragged cut-out edges and remove every remnant of green grass and every green or white fringe. The space beside and between ribbons and board outside the object is EMPTY and fully transparent. The second attached image shows only the required finish and line quality, do not draw that object. Soft watercolour shading instead of harsh, over-sharpened black strokes. Hand-coloured pen drawing in European picture-book style: firm warm dark-brown ink outlines, fine hatching, translucent watercolour washes, warm light from the upper left. Generate on a true transparent background (RGBA PNG with alpha channel transparency - no white backdrop, no checkerboard pattern, no solid-background drop shadow). The dark ink outline is the outermost edge: no white, cream or green halo. No cast shadow, no text. Clear margins, nothing cropped at the edges.
```

### Trainingsplatz auf der Übersicht

Weg: Nano Banana 3. Falsch: Zaun und Masten mit weißen und grünen Rändern (im Herbst sind die Masten zur Hälfte weiß). Eine Fassung ohne Gras reicht für Frühling, Sommer und Herbst (`hof/trainingsplatz`, `-fruehling`, `-herbst`).

- Schlüssel: hof-trainingsplatz
- Format: 3:2 landscape
- Referenzen: packages/app/src/raeume/bilder/hof/trainingsplatz.webp, packages/app/src/raeume/bilder/hof/stall-1.webp

```text
Redraw the object from the first attached image as a clean, high-resolution game asset: a small training ground seen from above at an angle: a rectangular paddock with a low brown wooden rail fence, an oval sand pit in the middle, two tall wooden poles with red swallow-tailed pennants, and one round straw target on a wooden stand in the back corner. Keep the same design, the same arrangement, the same proportions, the same viewing angle and the same colours as in the first image; repair its ragged cut-out edges and remove every remnant of green grass and every green or white fringe. Inside the paddock, between the rails and around the sand pit everything is EMPTY and fully transparent. The second attached image shows only the required finish of the neighbouring building, do not draw it. There is NO grass, meadow or ground around or under the object, so that it can stand on green grass, autumn leaves and snow alike. Hand-coloured pen drawing in European picture-book style: firm warm dark-brown ink outlines, fine hatching, translucent watercolour washes, warm light from the upper left. Generate on a true transparent background (RGBA PNG with alpha channel transparency - no white backdrop, no checkerboard pattern, no solid-background drop shadow). The dark ink outline is the outermost edge: no white, cream or green halo. No cast shadow, no text. Clear margins, nothing cropped at the edges.
```

### Trainingsplatz auf der Übersicht im Winter

Erst erzeugen, wenn `hof-trainingsplatz` ausgeliefert ist: Die erste Referenz ist dann schon das neue Bild, und beide passen zusammen. Weg: Nano Banana 3. Falsch: weiße Doppelbilder neben Pfosten und Masten, grüne Kanten, als einziger Bau ohne Schnee.

- Schlüssel: hof-trainingsplatz-winter
- Format: 3:2 landscape
- Referenzen: packages/app/src/raeume/bilder/hof/trainingsplatz.webp, packages/app/src/raeume/bilder/hof/stall-1-winter.webp

```text
Redraw the object from the first attached image as a clean, high-resolution game asset: a small training ground seen from above at an angle: a rectangular paddock with a low brown wooden rail fence, an oval sand pit in the middle, two tall wooden poles with red swallow-tailed pennants, and one round straw target on a wooden stand in the back corner. It is WINTER: thin caps of snow with cool blue-grey shading lie on the fence rails, on the posts, on the pole tops and on the target, and a little snow lies along the edge of the sand pit. Keep the same design, the same arrangement, the same proportions, the same viewing angle and the same colours as in the first image; repair its ragged cut-out edges and remove every remnant of green grass and every green or white fringe. Inside the paddock, between the rails and around the sand pit everything is EMPTY and fully transparent, there is no snow surface on the ground. Every post and pole appears exactly once, without a pale double beside it. The second attached image shows only how snow is drawn on the neighbouring building, do not draw it. There is NO grass, meadow or ground around or under the object, so that it can stand on green grass, autumn leaves and snow alike. Hand-coloured pen drawing in European picture-book style: firm warm dark-brown ink outlines, fine hatching, translucent watercolour washes, warm light from the upper left. Generate on a true transparent background (RGBA PNG with alpha channel transparency - no white backdrop, no checkerboard pattern, no solid-background drop shadow). The dark ink outline is the outermost edge: no white, cream or green halo. No cast shadow, no text. Clear margins, nothing cropped at the edges.
```

## Winterfassungen (B2)

Im Winter liegt der Hof im Schnee, die Ausflugsbilder sind sommergrün. Bis dahin erscheint das Grundbild. Erst die häufigen Alltagsszenen, dann die Ketten. Beim Ansehen prüfen, ob das Motiv der Szene noch da ist und zum Wintertext passt (ein erster Versuch verlor die Pilze, an der Sennhütte standen Kühe im Schnee).

### Alltagsszenen im Winter

- Schlüssel: nebelinseln-lied-winter
- Format: 3:2 landscape
- Referenzen: packages/app/src/raeume/bilder/ausfluege/{grund}.webp

```text
Hand-drawn European picture-book illustration: warm dark-brown ink outlines, fine hatching, translucent but saturated watercolour with a fully painted sky, soft irregular watercolour edge fading into cream paper. No text, no lettering, no frame. Repaint the attached picture as the same place in deep winter. Keep composition, camera and every building, rock, tree and object exactly where they are and at the same size. Fresh snow on ground, roofs, walls and branches; deciduous trees bare, conifers snow-laden; no green grass, no flowers, no heather in bloom, no autumn leaves; thin ice along still water, pale cold sky, soft blue shadows. Keep every person, animal, basket, cart and mushroom that is in the picture, in the same place and pose; add no others. Keep the lower foreground and the free side empty – a dragon figure is placed there later.
```

### Ketten im Winter

- Schlüssel: bruch-geruecht-winter, brunnen-geruecht-winter, stern-geruecht-winter, geroell-geruecht-winter, reiter-graben-winter, reiter-burghof-winter, koehlerin-huette-winter, koehlerin-meiler-winter, odila-pfad-winter
- Format: 3:2 landscape
- Referenzen: packages/app/src/raeume/bilder/ausfluege/{grund}.webp

```text
Hand-drawn European picture-book illustration: warm dark-brown ink outlines, fine hatching, translucent but saturated watercolour with a fully painted sky, soft irregular watercolour edge fading into cream paper. No text, no lettering, no frame. Repaint the attached picture as the same place in deep winter. Keep composition, camera and every building, rock, tree and object exactly where they are and at the same size. Fresh snow on ground, roofs, walls and branches; deciduous trees bare, conifers snow-laden; no green grass, no flowers, no heather in bloom, no autumn leaves; thin ice along still water, pale cold sky, soft blue shadows. Keep every person, animal, basket, cart and mushroom that is in the picture, in the same place and pose; add no others. Keep the lower foreground and the free side empty – a dragon figure is placed there later.
```

## Eigenes Hoffest (ADR 0049)

Das Fest nutzt bisher die vorhandenen Bilder der Stadt und der Minispiele. Ein Szenenbild für die Einladung fehlt; beim Einbau bekommt es einen Platz im Fenster „Hoffest“.

### Hoffest auf dem Gestüt

- Schlüssel: hoffest
- Format: 3:2 landscape
- Referenzen: packages/app/src/raeume/bilder/hof/hof-sommer.webp, packages/app/src/raeume/bilder/hof/kontor-2.webp, packages/app/src/raeume/bilder/hof/stall-2.webp

```text
Hand-drawn European picture-book illustration: warm dark-brown ink outlines, fine hatching, translucent but saturated watercolour with a fully painted sky, soft irregular watercolour edge fading into cream paper. No text, no lettering, no frame. The courtyard of a half-timbered dragon stud farm, seen from eye level: the first attached picture shows only the meadow and the fir forest around it, the second the main house, the third the stable; draw exactly these two buildings facing each other on this meadow. The courtyard is decorated for a private feast: garlands and paper lanterns between stable and house, long wooden tables with bread, cakes and jugs, a small roped-off show ring in the middle. A few well-dressed guests chat at the tables, two calm dragons with folded wings rest beside the ring. Late afternoon light, cheerful and welcoming.
```

## Besuch auf dem Gestüt (ADR 0054)

Die Züchter zeigen im Fenster „Besuch“ ihr vorhandenes Porträt. Für die Dorfkinder gibt es keines; bis dahin steht dort nur ihr Name. Das Fenster nimmt das Bild, sobald es unter `portraets/dorfkinder` im Manifest steht; dazu braucht es einen Eintrag in `PORTRAET_KOPF`.

### Porträt der Dorfkinder

- Schlüssel: portraet-dorfkinder
- Format: 3:4 portrait
- Referenzen: packages/app/src/raeume/bilder/portraets/stallbursche.webp

```text
Hand-drawn European picture-book portrait in the style of the attached picture (style only, not the person): warm dark-brown ink outlines, fine hatching, translucent but saturated watercolour. Two village children, head and shoulders, close together: a curious girl of about nine with brown braids and a linen apron, and a shy younger boy with tousled fair hair holding an apple, half hidden behind her shoulder. Simple rural clothes of a storybook past. Friendly, wide-eyed. Generate on a true transparent background (RGBA PNG with alpha channel transparency - no white backdrop, no checkerboard pattern). The dark ink outline is the outermost edge, no white or cream halo. The bust fades out at the bottom in a soft watercolour edge. Clear margins, nothing cropped, no frame, no text, no lettering.
```

## Regionen der Wildfang-Reisen (ADR 0051)

Bildwunsch, noch ohne Prompt und ohne Platz in der App: Das Planungsfenster zeigt bisher nur Merle. Je Region ein Szenenbild (3:2, 1500 × 1000 px) mit wilden Drachen der Art in der Ferne: Funkenlichtung (Wald, Dämmerung, Funkendrachen), Glutklüfte (warme Felsspalten, Glutdrachen), ferne Weiden (Inseln im Nebel, Wyvern), Steinmoor (Moor am Bergsee, Lindwürmer), Wolkenterrassen (Nebelstufen im Hochgebirge, Himmelsdrachen).

## Szenarien (ADR 0056)

Bildwunsch, noch ohne Prompt und ohne Platz in der App: Auswahl und Schlussfenster kommen ohne eigenes Bild aus. Je Szenario eine kleine Vignette (3:2) für die Karte in der Auswahl. Sie darf nur zeigen, was das Ziel ohnehin nennt.
