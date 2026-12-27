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

## Aus der Bildprüfung 2026-12-26

Durchsicht aller Räume und Fenster am Bildschirmfoto. Wichtigstes zuerst; was ohne neues Bild zu beheben ist, steht in den [Beobachtungen](../beobachtungen/raeume-und-bilder.md). Freigestelltes liefert `werkzeuge/raeume/nano_liefern.py` aus; Bildmaße, Fußpunkt und Schatten danach gegen das alte Bild prüfen. Von den Anlagen gibt es auch `@2x`-Fassungen, sie werden mit ersetzt.

**Über den Bildserver** (Panoramen, Abschnitte und Kulissen; keine Einträge für `nano_banana.py`). Werkzeuge unter `werkzeuge/raeume/`, die genauen Schritte stehen in der `herkunft.json` neben dem Bild.

| Bild | Fehler | Was sich ändern soll | Werkzeug |
|---|---|---|---|
| `labor/labor-1`, rechter Raumteil | Pfosten (Bild-x 1830–1910) steht schräg, das gerahmte Bild daneben hängt perspektivisch verzerrt; ab Bild-x 1944 schließt `labor/werkecke-1` an | Zusammen mit der Werkecke (`esse-1`) erledigen, wie links: Pfosten senkrecht, Bild in reiner Vorderansicht | `ausbessern.py` (`labor-pfosten` als Muster) |
| `kontor/karte` | Kompassrose unten rechts ist am rechten Bildrand leicht angeschnitten | Rose ganz im Bild, übrige Karte unverändert | Ausschnitt umzeichnen (`umzeichnen.py flicken`) |

### Schießstand, Stufe 2

Weg: Nano Banana 3. Falsch: Rückwand ohne Pfosten schwebt über dem Boden, Scheiben und Bank haben ausgefranste, überschärfte Ränder.

- Schlüssel: schiessstand-2
- Format: 4:3 landscape
- Referenzen: packages/app/src/raeume/bilder/trainingsplatz/schiessstand-2.webp, packages/app/src/raeume/bilder/trainingsplatz/schiessstand-1.webp

```text
Redraw the object from the first attached image as a clean, high-resolution game asset: a shooting range for dragons: at the back a wide wall of upright wooden planks with four small round straw targets on wooden stands in front of it, a tall pole with a long white pennant at each end of the wall; in front of it three larger round straw targets with red and cream rings on three-legged wooden stands; at the front left a low wooden bench with five brown clay jugs. CORRECT ONE MISTAKE: the plank wall must not float. It stands on the ground on four sturdy wooden posts that are clearly visible below the planks, its two flag poles stand on the same ground line. Keep the same design, the same arrangement, the same proportions, the same viewing angle and the same colours as in the first image; repair its ragged cut-out edges and remove every remnant of green grass and every green or white fringe. The gaps between the targets, between the legs of the stands, under the bench, between the jugs and below the plank wall are EMPTY and fully transparent. The second attached image shows the matching smaller version, use the same line quality for targets and jugs. There is NO grass, meadow or ground around or under the object, so that it can stand on green grass, autumn leaves and snow alike. Hand-coloured pen drawing in European picture-book style: firm warm dark-brown ink outlines, fine hatching, translucent watercolour washes, warm light from the upper left. Generate on a true transparent background (RGBA PNG with alpha channel transparency - no white backdrop, no checkerboard pattern, no solid-background drop shadow). The dark ink outline is the outermost edge: no white, cream or green halo. No cast shadow, no text. Clear margins, nothing cropped at the edges.
```

### Präsentationsring, Stufe 2

Weg: Nano Banana 3. Falsch: grüne Grasreste zwischen den Latten und an Tribüne und Richterpult, im Schnee grell.

- Schlüssel: praesentationsring-2
- Format: 3:2 landscape
- Referenzen: packages/app/src/raeume/bilder/trainingsplatz/praesentationsring-2.webp, packages/app/src/raeume/bilder/trainingsplatz/praesentationsring-1.webp

```text
Redraw the object from the first attached image as a clean, high-resolution game asset: an oval show ring with pale sand, enclosed by a low brown wooden rail fence that is open at the front centre; behind it a wooden grandstand with rows of benches under a red-and-white striped awning on wooden posts; to the right of it a small raised wooden platform with a judge's desk and one step. Keep the same design, the same arrangement, the same proportions, the same viewing angle and the same colours as in the first image; repair its ragged cut-out edges and remove every remnant of green grass and every green or white fringe. The gaps between the fence rails outside the sand, between the awning posts above the benches and around the platform are EMPTY and fully transparent. The second attached image shows the matching smaller version of the same ring. There is NO grass, meadow or ground around or under the object, so that it can stand on green grass, autumn leaves and snow alike. Hand-coloured pen drawing in European picture-book style: firm warm dark-brown ink outlines, fine hatching, translucent watercolour washes, warm light from the upper left. Generate on a true transparent background (RGBA PNG with alpha channel transparency - no white backdrop, no checkerboard pattern, no solid-background drop shadow). The dark ink outline is the outermost edge: no white, cream or green halo. No cast shadow, no text. Clear margins, nothing cropped at the edges.
```

### Kampfring, Stufe 2

Weg: Nano Banana 3. Falsch: grüne Ränder um Bänder, Pfosten, Pavillon und Feuerschalen.

- Schlüssel: kampfring-2
- Format: 16:9 landscape
- Referenzen: packages/app/src/raeume/bilder/trainingsplatz/kampfring-2.webp, packages/app/src/raeume/bilder/trainingsplatz/kampfring-1.webp

```text
Redraw the object from the first attached image as a clean, high-resolution game asset: a round fighting ring with red-brown sand, edged by short round wooden logs and open at the front centre; six wooden posts with blue, red and white ribbons around it; behind it a small wooden grandstand with a carved front table under a dark green canvas roof on four posts; at the far left and the far right one dark iron fire bowl with a small flame on a round stone base. Keep the same design, the same arrangement, the same proportions, the same viewing angle and the same colours as in the first image; repair its ragged cut-out edges and remove every remnant of green grass and every green or white fringe. The spaces between the ribbons, between the posts, under the canvas roof and between ring and fire bowls are EMPTY and fully transparent. The second attached image shows the matching smaller version of the same ring. There is NO grass, meadow or ground around or under the object, so that it can stand on green grass, autumn leaves and snow alike. Hand-coloured pen drawing in European picture-book style: firm warm dark-brown ink outlines, fine hatching, translucent watercolour washes, warm light from the upper left. Generate on a true transparent background (RGBA PNG with alpha channel transparency - no white backdrop, no checkerboard pattern, no solid-background drop shadow). The dark ink outline is the outermost edge: no white, cream or green halo. No cast shadow, no text. Clear margins, nothing cropped at the edges.
```

### Flugparcours, Stufe 2

Weg: Nano Banana 3. Falsch: breite hellgrüne Streifen neben Masten und Wimpeln, Schotterfläche und Steinhügel hängen nicht zusammen.

- Schlüssel: flugparcours-2
- Format: 16:9 landscape
- Referenzen: packages/app/src/raeume/bilder/trainingsplatz/flugparcours-2.webp, packages/app/src/raeume/bilder/trainingsplatz/flugparcours-1.webp

```text
Redraw the object from the first attached image as a clean, high-resolution game asset: a flying course for dragons: a flat oval bed of grey gravel with a low mound of grey boulders and gravel directly behind it, and five slender wooden masts standing in the gravel, two with red, one with blue and two with yellow swallow-tailed pennants. The mound rests on the gravel bed without any gap between them. Keep the same design, the same arrangement, the same proportions, the same viewing angle and the same colours as in the first image; repair its ragged cut-out edges and remove every remnant of green grass and every green or white fringe. The space between the masts above the stones is EMPTY and fully transparent; no light strip runs along any mast or pennant. The second attached image shows the matching smaller version. There is NO grass, meadow or ground around or under the object, so that it can stand on green grass, autumn leaves and snow alike. Hand-coloured pen drawing in European picture-book style: firm warm dark-brown ink outlines, fine hatching, translucent watercolour washes, warm light from the upper left. Generate on a true transparent background (RGBA PNG with alpha channel transparency - no white backdrop, no checkerboard pattern, no solid-background drop shadow). The dark ink outline is the outermost edge: no white, cream or green halo. No cast shadow, no text. Clear margins, nothing cropped at the edges.
```

### Präsentationsring, Stufe 1

Weg: Nano Banana 3. Falsch: Grasreste hinter dem Zaun, grüner Rand.

- Schlüssel: praesentationsring-1
- Format: 16:9 landscape
- Referenzen: packages/app/src/raeume/bilder/trainingsplatz/praesentationsring-1.webp

```text
Redraw the object from the first attached image as a clean, high-resolution game asset: an oval show ring with pale sand, enclosed by a low brown wooden rail fence that is open at the front centre. Keep the same design, the same arrangement, the same proportions, the same viewing angle and the same colours as in the first image; repair its ragged cut-out edges and remove every remnant of green grass and every green or white fringe. The gaps between the fence rails outside the sand are EMPTY and fully transparent. There is NO grass, meadow or ground around or under the object, so that it can stand on green grass, autumn leaves and snow alike. Hand-coloured pen drawing in European picture-book style: firm warm dark-brown ink outlines, fine hatching, translucent watercolour washes, warm light from the upper left. Generate on a true transparent background (RGBA PNG with alpha channel transparency - no white backdrop, no checkerboard pattern, no solid-background drop shadow). The dark ink outline is the outermost edge: no white, cream or green halo. No cast shadow, no text. Clear margins, nothing cropped at the edges.
```

### Kampfring, Stufe 1

Weg: Nano Banana 3. Falsch: grüne Ränder um Pfosten, Bänder und Einfassung.

- Schlüssel: kampfring-1
- Format: 16:9 landscape
- Referenzen: packages/app/src/raeume/bilder/trainingsplatz/kampfring-1.webp

```text
Redraw the object from the first attached image as a clean, high-resolution game asset: a round fighting ring with red-brown sand, edged by short round wooden logs and open at the front centre; seven wooden posts with blue, red and white ribbons around it. Keep the same design, the same arrangement, the same proportions, the same viewing angle and the same colours as in the first image; repair its ragged cut-out edges and remove every remnant of green grass and every green or white fringe. The spaces between the ribbons and between the posts are EMPTY and fully transparent. There is NO grass, meadow or ground around or under the object, so that it can stand on green grass, autumn leaves and snow alike. Hand-coloured pen drawing in European picture-book style: firm warm dark-brown ink outlines, fine hatching, translucent watercolour washes, warm light from the upper left. Generate on a true transparent background (RGBA PNG with alpha channel transparency - no white backdrop, no checkerboard pattern, no solid-background drop shadow). The dark ink outline is the outermost edge: no white, cream or green halo. No cast shadow, no text. Clear margins, nothing cropped at the edges.
```

### Schießstand, Stufe 1

Weg: Nano Banana 3. Falsch: grüne Ränder um Scheiben und Krüge, Grasreste an den Füßen.

- Schlüssel: schiessstand-1
- Format: 16:9 landscape
- Referenzen: packages/app/src/raeume/bilder/trainingsplatz/schiessstand-1.webp

```text
Redraw the object from the first attached image as a clean, high-resolution game asset: three large round straw targets with red and cream rings on three-legged wooden stands, side by side; at the front left a low wooden bench with five brown clay jugs. Keep the same design, the same arrangement, the same proportions, the same viewing angle and the same colours as in the first image; repair its ragged cut-out edges and remove every remnant of green grass and every green or white fringe. The gaps between the targets, between the legs of the stands, under the bench and between the jugs and their handles are EMPTY and fully transparent. There is NO grass, meadow or ground around or under the object, so that it can stand on green grass, autumn leaves and snow alike. Hand-coloured pen drawing in European picture-book style: firm warm dark-brown ink outlines, fine hatching, translucent watercolour washes, warm light from the upper left. Generate on a true transparent background (RGBA PNG with alpha channel transparency - no white backdrop, no checkerboard pattern, no solid-background drop shadow). The dark ink outline is the outermost edge: no white, cream or green halo. No cast shadow, no text. Clear margins, nothing cropped at the edges.
```

### Flugparcours, Stufe 1

Weg: Nano Banana 3. Falsch: hellgrüne Ränder an Masten und Schotterfläche.

- Schlüssel: flugparcours-1
- Format: 16:9 landscape
- Referenzen: packages/app/src/raeume/bilder/trainingsplatz/flugparcours-1.webp

```text
Redraw the object from the first attached image as a clean, high-resolution game asset: a flying course for dragons: a flat oval bed of grey gravel with three slender wooden masts standing in it, with one red, one blue and one yellow swallow-tailed pennant. Keep the same design, the same arrangement, the same proportions, the same viewing angle and the same colours as in the first image; repair its ragged cut-out edges and remove every remnant of green grass and every green or white fringe. The space between the masts above the gravel is EMPTY and fully transparent. There is NO grass, meadow or ground around or under the object, so that it can stand on green grass, autumn leaves and snow alike. Hand-coloured pen drawing in European picture-book style: firm warm dark-brown ink outlines, fine hatching, translucent watercolour washes, warm light from the upper left. Generate on a true transparent background (RGBA PNG with alpha channel transparency - no white backdrop, no checkerboard pattern, no solid-background drop shadow). The dark ink outline is the outermost edge: no white, cream or green halo. No cast shadow, no text. Clear margins, nothing cropped at the edges.
```

### Feuer im Bruthaus

Weg: Nano Banana 3. Falsch: blasse Holzstücke und wandfarbene Reste neben und unter den Flammen (eines liegt lose auf dem Steinrand), heller Fleck mitten in der Flamme. Die Bilder einer Stufe sind Phasen derselben Flamme: Beim Ausliefern gleiche Leinwand und gleiche Fußlinie behalten, also nicht jedes für sich zuschneiden. `flammen-schwach` ist ebenso grob, gehört aber zu keinem Brutmodus mehr und fehlt hier deshalb.

- Schlüssel: flammen-mittel, flammen-mittel-2, flammen-mittel-3, flammen-stark, flammen-stark-2
- Format: 1:1 square
- Referenzen: packages/app/src/raeume/bilder/bruthaus/{grund}.webp

```text
Redraw the fire from the attached image as a clean, high-resolution game asset: a wood fire with orange and yellow flames rising from a low bed of dark glowing embers. Keep exactly the same flame shape, the same height and width, the same position in the picture and the same colours as in the attached image. Remove all pale, beige and wall-coloured remnants beside, behind and below the flames, also the pale log ends on the left and right and the loose piece of wood below the fire; the flames are closed, without pale holes inside. The lower edge is the soft irregular edge of the dark embers. No fireplace, no stones, no bowl. Hand-coloured pen drawing in European picture-book style: fine warm brown ink lines, translucent watercolour washes. Generate on a true transparent background (RGBA PNG with alpha channel transparency - no white backdrop, no checkerboard pattern). The space between the flame tongues is fully transparent. No glow around the fire, no white or cream halo, no smoke, no shadow, no text. Clear margins, nothing cropped at the edges.
```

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

### Pokal Rennen in Gold

Weg: Nano Banana 3. Falsch: heller Rand an Flügeln und Säule, nur auf dunklem Schrankgrund zu sehen; geringer Vorrang.

- Schlüssel: trophaee-rennen-gold
- Format: 2:3 portrait
- Referenzen: packages/app/src/raeume/bilder/trophaeenzimmer/trophaee-rennen-gold.webp

```text
Redraw the object from the first attached image as a clean, high-resolution game asset: a golden trophy: a seated dragon with spread wings on a crowned golden column on a dark wooden block. Keep the same design, the same arrangement, the same proportions, the same viewing angle and the same colours as in the first image; repair its ragged cut-out edges and remove every remnant of green grass and every green or white fringe. The spaces between wings, head and body are EMPTY and fully transparent. Hand-coloured pen drawing in European picture-book style: firm warm dark-brown ink outlines, fine hatching, translucent watercolour washes, warm light from the upper left. Generate on a true transparent background (RGBA PNG with alpha channel transparency - no white backdrop, no checkerboard pattern, no solid-background drop shadow). The dark ink outline is the outermost edge: no white, cream or green halo. No cast shadow, no text. Clear margins, nothing cropped at the edges.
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

Weg: Nano Banana 3. Falsch: weiße Doppelbilder neben Pfosten und Masten, grüne Kanten, als einziger Bau ohne Schnee.

- Schlüssel: hof-trainingsplatz-winter
- Format: 3:2 landscape
- Referenzen: packages/app/src/raeume/bilder/hof/trainingsplatz.webp, packages/app/src/raeume/bilder/hof/stall-1-winter.webp

```text
Redraw the object from the first attached image as a clean, high-resolution game asset: a small training ground seen from above at an angle: a rectangular paddock with a low brown wooden rail fence, an oval sand pit in the middle, two tall wooden poles with red swallow-tailed pennants, and one round straw target on a wooden stand in the back corner. It is WINTER: thin caps of snow with cool blue-grey shading lie on the fence rails, on the posts, on the pole tops and on the target, and a little snow lies along the edge of the sand pit. Keep the same design, the same arrangement, the same proportions, the same viewing angle and the same colours as in the first image; repair its ragged cut-out edges and remove every remnant of green grass and every green or white fringe. Inside the paddock, between the rails and around the sand pit everything is EMPTY and fully transparent, there is no snow surface on the ground. Every post and pole appears exactly once, without a pale double beside it. The second attached image shows only how snow is drawn on the neighbouring building, do not draw it. There is NO grass, meadow or ground around or under the object, so that it can stand on green grass, autumn leaves and snow alike. Hand-coloured pen drawing in European picture-book style: firm warm dark-brown ink outlines, fine hatching, translucent watercolour washes, warm light from the upper left. Generate on a true transparent background (RGBA PNG with alpha channel transparency - no white backdrop, no checkerboard pattern, no solid-background drop shadow). The dark ink outline is the outermost edge: no white, cream or green halo. No cast shadow, no text. Clear margins, nothing cropped at the edges.
```

### Glasprisma

Weg: Nano Banana 3. Falsch: kleines Loch in der rechten Fläche; geringer Vorrang.

- Schlüssel: glasprisma
- Format: 1:1 square
- Referenzen: packages/app/src/raeume/bilder/hort/glasprisma.webp

```text
Redraw the object from the first attached image as a clean, high-resolution game asset: a three-sided glass pyramid prism with rainbow light along its edges and a small brass cap at the lower right corner. Keep the same design, the same arrangement, the same proportions, the same viewing angle and the same colours as in the first image; repair its ragged cut-out edges and remove every remnant of green grass and every green or white fringe. The rainbow-coloured right face of the prism has a small ragged hole: close it. The whole glass body is opaque and painted, without any transparent spot inside. Hand-coloured pen drawing in European picture-book style: firm warm dark-brown ink outlines, fine hatching, translucent watercolour washes, warm light from the upper left. Generate on a true transparent background (RGBA PNG with alpha channel transparency - no white backdrop, no checkerboard pattern, no solid-background drop shadow). The dark ink outline is the outermost edge: no white, cream or green halo. No cast shadow, no text. Clear margins, nothing cropped at the edges.
```

## Nachbesserung: Schießbahn Tonkrüge im Winter (A1)

Eine Fassung ist ausgeliefert. Ihr Laub ist nur umrissen statt kahl, und das Feld ist fast papierweiß. Ein neues Bild ersetzt `minispiele/kulisse-zielschiessen-kruege-winter` (1920 × 1080, danach `werkzeuge/raeume/upscale_2x.py`). Es muss deckungsgleich mit der Referenz bleiben.

### Tonkrüge im Winter, kahle Büsche

- Schlüssel: kulisse-zielschiessen-kruege-winter
- Format: 16:9 landscape
- Referenzen: input/kulisse-zielschiessen-kruege.jpg

```text
Edit the attached picture: repaint the very same scene in winter. This is an overlay-exact edit: keep the camera, framing, crop, horizon line and EVERY built object exactly as it is, at exactly the same position, size, shape and perspective, line for line: the dry-stone walls on the left and right, every wooden post, the leaning beam at the lower left, the stones, the wide open field between them, the tree line and the hills behind. Tree trunks, the outlines of the hills and the edges of the ground stay in the same places too. Change ONLY season, foliage, ground cover, light and sky: Deep winter. Every bush and tree has lost ALL its leaves: replace the leaf outlines by bare dark brown twigs and branches carrying soft caps of snow, with blue-grey shadow between them; no leaf shapes remain anywhere. The field is an even, calm blanket of snow, painted all over in a pale blue-grey wash, slightly darker towards the lower edge and a few dry blades of grass at the lower edge. Snow lies on the hills and as a thin cap on the stone walls, posts and the leaning beam. Cool, bright winter daylight, pale blue sky with light clouds. The snow of the field is slightly shaded pale blue-grey, clearly darker than the paper white of the clouds. The field in the middle is where the game is played: keep it calm, even and uncluttered, without strong patterns or high contrast. Same hand-coloured pen drawing technique as the attached picture: warm brown ink outlines, fine hatching, transparent watercolour on cream paper, soft light. No new objects, no additional people, no animals, no dragons, no lettering, no frame.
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

## Eigenes Hoffest (ADR 0049)

Das Fest nutzt bisher die vorhandenen Bilder der Stadt und der Minispiele. Ein Szenenbild für die Einladung fehlt; beim Einbau bekommt es einen Platz im Fenster „Hoffest“.

### Hoffest auf dem Gestüt

- Schlüssel: hoffest
- Format: 3:2 landscape
- Referenzen: packages/app/src/raeume/bilder/hof/hof-sommer.webp

```text
Hand-drawn European picture-book illustration: warm dark-brown ink outlines, fine hatching, translucent but saturated watercolour with a fully painted sky, soft irregular watercolour edge fading into cream paper. No text, no lettering, no frame. The courtyard from the attached picture, a half-timbered dragon stud farm, now decorated for a private feast: garlands and paper lanterns between stable and house, long wooden tables with bread, cakes and jugs, a small roped-off show ring in the middle. A few well-dressed guests chat at the tables, two calm dragons with folded wings rest beside the ring. Late afternoon light, cheerful and welcoming.
```

## Besuch auf dem Gestüt (ADR 0054)

Die Züchter zeigen im Fenster „Besuch“ ihr vorhandenes Porträt. Für die Dorfkinder gibt es keines; bis dahin steht dort nur ihr Name. Das Fenster nimmt das Bild, sobald es unter `portraets/dorfkinder` im Manifest steht; dazu braucht es einen Eintrag in `PORTRAET_KOPF`.

### Porträt der Dorfkinder

- Schlüssel: portraets/dorfkinder
- Format: Hochformat wie die übrigen Porträts, freigestellt (RGBA)
- Referenzen: packages/app/src/raeume/bilder/portraets/zuechter-wolkenweid.webp

```text
Hand-drawn European picture-book portrait in the style of the attached picture: warm dark-brown ink outlines, fine hatching, translucent but saturated watercolour. Two village children, head and shoulders, close together: a curious girl of about nine with brown braids and a linen apron, and a shy younger boy with tousled fair hair holding an apple, half hidden behind her shoulder. Simple rural clothes of a storybook past. Friendly, wide-eyed. Fully transparent background, no frame, no text, no lettering.
```

## Regionen der Wildfang-Reisen (ADR 0051)

Bildwunsch, noch ohne Prompt und ohne Platz in der App: Das Planungsfenster zeigt bisher nur Merle. Je Region ein Szenenbild (3:2, 1500 × 1000 px) mit wilden Drachen der Art in der Ferne: Funkenlichtung (Wald, Dämmerung, Funkendrachen), Glutklüfte (warme Felsspalten, Glutdrachen), ferne Weiden (Inseln im Nebel, Wyvern), Steinmoor (Moor am Bergsee, Lindwürmer), Wolkenterrassen (Nebelstufen im Hochgebirge, Himmelsdrachen).

## Szenarien (ADR 0056)

Bildwunsch, noch ohne Prompt und ohne Platz in der App: Auswahl und Schlussfenster kommen ohne eigenes Bild aus. Je Szenario eine kleine Vignette (3:2) für die Karte in der Auswahl. Sie darf nur zeigen, was das Ziel ohnehin nennt.
