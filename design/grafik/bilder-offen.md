# Offene Bilder

Bilder, die gebraucht werden, aber noch nicht entstanden sind, meist weil das enge Kontingent von Nano Banana erschöpft war. Oben steht, was zuerst dran ist. Ein geliefertes Bild wird hier gelöscht.

**Über `agy`** (Skill `bilder-erzeugen`), nur bestimmte oder alle: `python3 werkzeuge/nano_banana.py design/grafik/bilder-offen.md --aus input/offen [--nur gruft-abstieg,gruft-ruhe]`

**Von Hand** (Auftraggeber, Gemini-App): Prompt kopieren, die Referenzbilder in der genannten Reihenfolge anhängen, das Ergebnis als `<Schlüssel>.png` oder `.jpg` in `input/offen/` ablegen.

**Ausliefern** (nach dem Ansehen): `python3 werkzeuge/raeume/szenen_nachliefern.py --neu input/offen`, dann `python3 packages/app/werkzeuge/raumbilder.py`. Für neue Schlüssel einen Eintrag in `SZENENBILD_LAGE` setzen, außer bei Winterfassungen: Sie erben die Lage des Grundbilds und erscheinen im Winter von selbst.

**Aufbau eines Eintrags** (das Werkzeug liest ihn): Überschrift dritter Stufe, die drei Zeilen, dann der Prompt als Codeblock. Stehen mehrere Schlüssel in einem Eintrag, gilt der Prompt für jeden; `{grund}` ist der Schlüssel ohne `-winter`.

## Labor: Werkecke, Resonator und Figuren (Auftraggeber 2026-12-26)

Weiße Ränder an Freigestelltem, Esse nicht am Schornstein, Rückwand mit falscher Perspektive. Die übrigen Laborgeräte sind geliefert. Vorlagen und fertige Rohbilder liegen lokal unter `input/werkecke-2026-12-26/`; `esse-3` braucht zuerst `leer-3`. Freigestelltes liefert `werkzeuge/raeume/nano_liefern.py` aus.

### Werkbank mit Esse, Laborkammer

- Schlüssel: esse-1
- Format: 3:2 landscape
- Referenzen: input/werkecke-2026-12-26/leer-1.jpg, input/werkecke-2026-12-26/werkbank-vorbild.png

```text
Edit the first attached picture of a laboratory room: keep EVERYTHING in it exactly as it is, at exactly the same position, size, colour and crop (window, shelves, table, post, cabinet, framed picture, ceiling beam, wall, skirting, floorboards). Only ADD in the empty right half, standing on the floor directly against the back wall: (1) a sturdy wooden workbench with a black iron vice, tongs, pliers and a hammer lying on it, and to the right of it (2) a small blacksmith's forge, built as ONE single solid piece of red-brown brickwork: a brick hearth about as high as the workbench with a fire opening with glowing embers in front, an arched wood store below it, and directly on top of the hearth, resting on its full width without any gap, a brick smoke hood that tapers evenly upwards into a straight vertical chimney which passes behind the ceiling beam. Hearth, hood and chimney share the same centre axis, the same back wall and the same bricks; the mortar joints run through; the hood visibly rests on the side walls of the hearth and is closed, there is no open pit on top. A leather bellows hangs on a hook at the right side of the hearth. Both pieces are drawn frontally in the same perspective as the long table on the left, their feet a little in front of the skirting, with only soft contact shading on the floor. Leave a clear strip of empty wall at the right edge of the picture so that nothing is cut off. The second attached picture shows only which workbench, tools and bricks are meant; its drawing of the chimney is wrong, do not copy it. Same hand-coloured pen drawing technique as the first picture: warm brown ink outlines, fine hatching, transparent watercolour. No people, no lettering.
```

### Leere Werkecke, Turmlabor

- Schlüssel: leer-3
- Format: 3:2 landscape
- Referenzen: input/werkecke-2026-12-26/vorlage-3.png

```text
Edit the attached picture of a laboratory room and keep the left 38 percent of it (window, shelves, long table, rug) exactly as it is, at exactly the same position and size. Same framing and crop, same straight frontal view. Correct the right part, which has a perspective mistake: The room has ONE single flat back wall, parallel to the picture plane, running straight behind the post to the right edge. The line where this back wall meets the floor is one continuous horizontal line across the whole picture, at the same height to the right of the post as behind the long table to the left of it, with the same thin wooden skirting. The small cabinet with its jars stands upright against this back wall just right of the post, drawn from the front in the same perspective as the long table; the framed plant picture hangs straight above it. Remove the dark brick smoke hood completely: the right half is just the plain empty cream plaster wall and the empty wooden floor. The horizontal ceiling beam runs straight and level to the right edge. The floorboards continue to the right in the same warm brown tone and brightness as on the left, all converging to the same vanishing point. Hand-coloured pen drawing: warm brown ink outlines, fine hatching, transparent watercolour, cream paper wall, exactly the same drawing technique, colours and light as in the attached picture. No people, no animals, no lettering.
```

### Werkbank mit Esse, Werkstatt

- Schlüssel: esse-2
- Format: 3:2 landscape
- Referenzen: input/werkecke-2026-12-26/leer-2.jpg, input/werkecke-2026-12-26/werkbank-vorbild.png

```text
Edit the first attached picture of a laboratory room: keep EVERYTHING in it exactly as it is, at exactly the same position, size, colour and crop (window, shelves, table, post, cabinet, framed picture, ceiling beam, wall, skirting, floorboards). Only ADD in the empty right half, standing on the floor directly against the back wall: (1) a sturdy wooden workbench with a black iron vice, tongs, pliers and a hammer lying on it, and to the right of it (2) a small blacksmith's forge, built as ONE single solid piece of red-brown brickwork: a brick hearth about as high as the workbench with a fire opening with glowing embers in front, an arched wood store below it, and directly on top of the hearth, resting on its full width without any gap, a brick smoke hood that tapers evenly upwards into a straight vertical chimney which passes behind the ceiling beam. Hearth, hood and chimney share the same centre axis, the same back wall and the same bricks; the mortar joints run through; the hood visibly rests on the side walls of the hearth and is closed, there is no open pit on top. A leather bellows hangs on a hook at the right side of the hearth. Both pieces are drawn frontally in the same perspective as the long table on the left, their feet a little in front of the skirting, with only soft contact shading on the floor. Leave a clear strip of empty wall at the right edge of the picture so that nothing is cut off. The second attached picture shows only which workbench, tools and bricks are meant; its drawing of the chimney is wrong, do not copy it. Same hand-coloured pen drawing technique as the first picture: warm brown ink outlines, fine hatching, transparent watercolour. No people, no lettering.
```

### Werkbank mit Esse, Turmlabor

- Schlüssel: esse-3
- Format: 3:2 landscape
- Referenzen: input/werkecke-2026-12-26/leer-3.jpg, input/werkecke-2026-12-26/werkbank-vorbild.png

```text
Edit the first attached picture of a laboratory room: keep EVERYTHING in it exactly as it is, at exactly the same position, size, colour and crop (window, shelves, table, post, cabinet, framed picture, ceiling beam, wall, skirting, floorboards). Only ADD in the empty right half, standing on the floor directly against the back wall: (1) a sturdy wooden workbench with a black iron vice, tongs, pliers and a hammer lying on it, and to the right of it (2) a small blacksmith's forge, built as ONE single solid piece of red-brown brickwork: a brick hearth about as high as the workbench with a fire opening with glowing embers in front, an arched wood store below it, and directly on top of the hearth, resting on its full width without any gap, a brick smoke hood that tapers evenly upwards into a straight vertical chimney which passes behind the ceiling beam. Hearth, hood and chimney share the same centre axis, the same back wall and the same bricks; the mortar joints run through; the hood visibly rests on the side walls of the hearth and is closed, there is no open pit on top. A leather bellows hangs on a hook at the right side of the hearth. Both pieces are drawn frontally in the same perspective as the long table on the left, their feet a little in front of the skirting, with only soft contact shading on the floor. Leave a clear strip of empty wall at the right edge of the picture so that nothing is cut off. The second attached picture shows only which workbench, tools and bricks are meant; its drawing of the chimney is wrong, do not copy it. Same hand-coloured pen drawing technique as the first picture: warm brown ink outlines, fine hatching, transparent watercolour. No people, no lettering.
```

### Elementar-Resonator

- Schlüssel: elementarResonator
- Format: 2:3 portrait
- Referenzen: packages/app/src/raeume/bilder/labor/elementarResonator.webp, packages/app/src/raeume/bilder/labor/gemuetspendel.webp

```text
Redraw the object from the first attached image as a clean, high-resolution game asset: a brass scientific instrument: a glass sphere with an amber crystal inside two crossed brass rings, on a turned column with side arms, tuning fork and small dish, on a round dark wooden base with curled brass feet. The spaces between the rings, rods and the sphere are EMPTY and fully transparent. Keep the same object, the same design, the same proportions, the same viewing angle and the same colours as in the first image; repair its ragged cut-out edges and white fringes. The second attached image shows only the required finish and line quality, do not draw that object. Hand-coloured pen drawing in European picture-book style: firm warm dark-brown ink outlines, fine hatching, translucent watercolour washes, warm light from the upper left. Generate on a true transparent background (RGBA PNG with alpha channel transparency - no white backdrop, no checkerboard pattern, no solid-background drop shadow). The dark ink outline is the outermost edge: no white or cream halo around it. Centered composition with clear margins so nothing is cropped. No table, no floor, no cast shadow, no letters, no numbers, no text.
```

### Tierärztin Hella

- Schlüssel: tieraerztin-hella
- Format: 2:3 portrait
- Referenzen: packages/app/src/raeume/bilder/figuren/tieraerztin-hella.webp, packages/app/src/raeume/bilder/portraets/tieraerztin-hella.webp

```text
Redraw the full-body figure of the first attached image as a clean, high-resolution game asset: a friendly young veterinarian with brown hair loosely pinned up, cream rolled-sleeve shirt, long brown leather apron over a cream skirt, a brass ear trumpet on a cord, laced brown boots, a brown leather doctor bag in her left hand; there is a visible gap between each arm and the body. Exactly the same person, pose, clothing, colours, proportions and strict eye-level view as in the first image; the second image shows the face of the same person, match it closely. Hand-coloured pen-and-watercolour illustration: firm warm brown ink outlines, fine hatching, transparent watercolour. Generate on a true transparent background (RGBA PNG with alpha channel transparency - no white backdrop, no checkerboard pattern, no solid-background drop shadow). Everything outside the figure is fully transparent, ALSO the gaps enclosed by the figure: between arm and body, between hand, bag or tool and body, and inside loops of hair. The dark ink outline is the outermost edge, no white or cream halo. No floor, no cast shadow, no text. Entire body from hair to boot soles visible with clear margins.
```

### Arenameister Bruno

- Schlüssel: arenameister-bruno
- Format: 2:3 portrait
- Referenzen: packages/app/src/raeume/bilder/figuren/arenameister-bruno.webp, packages/app/src/raeume/bilder/portraets/arenameister-bruno.webp

```text
Redraw the full-body figure of the first attached image as a clean, high-resolution game asset: a calm arena master in his fifties with greying hair and beard, open cream shirt with rolled sleeves, dark brown leather waistcoat, brass whistle on a cord, dark trousers with coloured ribbons at the belt, a rolled cloth in one hand, laced boots; there is a visible gap between his arm and the body. Exactly the same person, pose, clothing, colours, proportions and strict eye-level view as in the first image; the second image shows the face of the same person, match it closely. Hand-coloured pen-and-watercolour illustration: firm warm brown ink outlines, fine hatching, transparent watercolour. Generate on a true transparent background (RGBA PNG with alpha channel transparency - no white backdrop, no checkerboard pattern, no solid-background drop shadow). Everything outside the figure is fully transparent, ALSO the gaps enclosed by the figure: between arm and body, between hand, bag or tool and body, and inside loops of hair. The dark ink outline is the outermost edge, no white or cream halo. No floor, no cast shadow, no text. Entire body from hair to boot soles visible with clear margins.
```

### Stallbursche

- Schlüssel: stallbursche
- Format: 2:3 portrait
- Referenzen: packages/app/src/raeume/bilder/figuren/stallbursche.webp, packages/app/src/raeume/bilder/portraets/stallbursche.webp

```text
Redraw the full-body figure of the first attached image as a clean, high-resolution game asset: a cheerful blond stable boy, cream rolled-sleeve shirt, stained brown leather apron, grey trousers, brown boots, holding a pitchfork upright in his right hand; there is a visible gap between arm and apron. Exactly the same person, pose, clothing, colours, proportions and strict eye-level view as in the first image; the second image shows the face of the same person, match it closely. Hand-coloured pen-and-watercolour illustration: firm warm brown ink outlines, fine hatching, transparent watercolour. Generate on a true transparent background (RGBA PNG with alpha channel transparency - no white backdrop, no checkerboard pattern, no solid-background drop shadow). Everything outside the figure is fully transparent, ALSO the gaps enclosed by the figure: between arm and body, between hand, bag or tool and body, and inside loops of hair. The dark ink outline is the outermost edge, no white or cream halo. No floor, no cast shadow, no text. Entire body from hair to boot soles visible with clear margins.
```

### Schießmeister Konrad

- Schlüssel: schiessmeister-konrad
- Format: 2:3 portrait
- Referenzen: packages/app/src/raeume/bilder/figuren/schiessmeister-konrad.webp, packages/app/src/raeume/bilder/portraets/schiessmeister-konrad.webp

```text
Redraw the full-body figure of the first attached image as a clean, high-resolution game asset: a stern grey-haired shooting master with a moustache, long dark green leather coat, brass telescope on his belt, a round striped target under his left arm, dark trousers, laced boots. Exactly the same person, pose, clothing, colours, proportions and strict eye-level view as in the first image; the second image shows the face of the same person, match it closely. Hand-coloured pen-and-watercolour illustration: firm warm brown ink outlines, fine hatching, transparent watercolour. Generate on a true transparent background (RGBA PNG with alpha channel transparency - no white backdrop, no checkerboard pattern, no solid-background drop shadow). Everything outside the figure is fully transparent, ALSO the gaps enclosed by the figure: between arm and body, between hand, bag or tool and body, and inside loops of hair. The dark ink outline is the outermost edge, no white or cream halo. No floor, no cast shadow, no text. Entire body from hair to boot soles visible with clear margins.
```

### Porträt Züchter Wolkenweid (Ärmel mit Loch)

- Schlüssel: portraet-zuechter-wolkenweid
- Format: 3:4 portrait
- Referenzen: packages/app/src/raeume/bilder/portraets/zuechter-wolkenweid.webp

```text
Repair the attached portrait and keep everything else exactly the same: the same man, face, straw hat with flowers, red neckerchief, brown waistcoat, drawing technique and colours. The white shirt sleeve on the right side of the picture has a ragged hole: paint this shoulder and sleeve complete, as a cream linen sleeve with fine brown hatching, mirroring the other sleeve. The bust fades out at the bottom in the same soft watercolour edge. Generate on a true transparent background (RGBA PNG with alpha channel transparency - no white backdrop, no checkerboard pattern, no solid-background drop shadow). Everything outside the figure is fully transparent, ALSO the gaps enclosed by the figure: between arm and body, between hand, bag or tool and body, and inside loops of hair. The dark ink outline is the outermost edge, no white or cream halo. No floor, no cast shadow, no text. Clear margins, nothing cropped.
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

## Kleine Auflösung ohne größeres Original (B4)

Diese Bilder liegen nur in 960 × 640 vor und wirken auf großen Bildschirmen weicher. Niedrige Dringlichkeit.

### In voller Größe nachzeichnen

- Schlüssel: drachenruh, krone-klamm, reiter-keller, ruinen-turm, wolkenkamm-horst
- Format: 3:2 landscape
- Referenzen: packages/app/src/raeume/bilder/ausfluege/{grund}.webp

```text
Hand-drawn European picture-book illustration: warm dark-brown ink outlines, fine hatching, translucent but saturated watercolour with a fully painted sky, soft irregular watercolour edge fading into cream paper. No text, no lettering, no frame. Redraw the attached picture as faithfully as possible at the highest available resolution: same composition, camera, objects, colours and light, only with crisper ink lines and finer watercolour texture. Do not add or remove anything.
```
