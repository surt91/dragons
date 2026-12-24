# Offene Bilder

Bilder, die gebraucht werden, aber noch nicht entstanden sind, meist weil das enge Kontingent von Nano Banana erschöpft war. Oben steht, was zuerst dran ist. Ein geliefertes Bild wird hier gelöscht.

**Über `agy`** (Skill `bilder-erzeugen`), nur bestimmte oder alle: `python3 werkzeuge/nano_banana.py design/grafik/bilder-offen.md --aus input/offen [--nur gruft-abstieg,gruft-ruhe]`

**Von Hand** (Auftraggeber, Gemini-App): Prompt kopieren, die Referenzbilder in der genannten Reihenfolge anhängen, das Ergebnis als `<Schlüssel>.png` oder `.jpg` in `input/offen/` ablegen.

**Ausliefern** (nach dem Ansehen): `python3 werkzeuge/raeume/szenen_nachliefern.py --neu input/offen`, dann `python3 packages/app/werkzeuge/raumbilder.py`. Für neue Schlüssel einen Eintrag in `SZENENBILD_LAGE` setzen, außer bei Winterfassungen: Sie erben die Lage des Grundbilds und erscheinen im Winter von selbst.

**Aufbau eines Eintrags** (das Werkzeug liest ihn): Überschrift dritter Stufe, die drei Zeilen, dann der Prompt als Codeblock. Stehen mehrere Schlüssel in einem Eintrag, gilt der Prompt für jeden; `{grund}` ist der Schlüssel ohne `-winter`.

## Bannstück-Reihe an den satten Stil angleichen (Prüfung 2026-12-24, B3)

Kontingent am 2026-12-24 erschöpft. Bis dahin zeigt das Spiel die blasseren alten Bilder.

### gruft-begegnung

- Schlüssel: gruft-begegnung
- Format: 3:2 landscape
- Referenzen: packages/app/src/raeume/bilder/ausfluege/gruft-begegnung.webp, packages/app/src/raeume/bilder/ausfluege/odila-harfe.webp

```text
Hand-drawn European picture-book illustration: warm dark-brown ink outlines, fine hatching, translucent but saturated watercolour with a fully painted sky, soft irregular watercolour edge fading into cream paper. No text, no lettering, no frame. Repaint the FIRST attached image in the richer, fuller colouring of the SECOND attached image (style reference only – do not take over its objects). Keep the composition, camera, place and every object of the first image exactly where they are and at the same size. Paint the empty cream paper areas (sky, distance, ground) as real watercolour landscape. Keep the lower foreground and the free side empty – a dragon figure is placed there later. Vast gothic crypt, the pale skeleton dragon on its low plinth at the right, frost crystals, cold light beams.
```

### gruft-epilog

- Schlüssel: gruft-epilog
- Format: 3:2 landscape
- Referenzen: packages/app/src/raeume/bilder/ausfluege/gruft-epilog.webp, packages/app/src/raeume/bilder/ausfluege/odila-harfe.webp

```text
Hand-drawn European picture-book illustration: warm dark-brown ink outlines, fine hatching, translucent but saturated watercolour with a fully painted sky, soft irregular watercolour edge fading into cream paper. No text, no lettering, no frame. Repaint the FIRST attached image in the richer, fuller colouring of the SECOND attached image (style reference only – do not take over its objects). Keep the composition, camera, place and every object of the first image exactly where they are and at the same size. Paint the empty cream paper areas (sky, distance, ground) as real watercolour landscape. Keep the lower foreground and the free side empty – a dragon figure is placed there later. Vault under the manor, torchlight, old Odila (grey hair, brown shawl) with her jackdaw at the right.
```

### gruft-ruhe

- Schlüssel: gruft-ruhe
- Format: 3:2 landscape
- Referenzen: packages/app/src/raeume/bilder/ausfluege/gruft-ruhe.webp, packages/app/src/raeume/bilder/ausfluege/odila-harfe.webp

```text
Hand-drawn European picture-book illustration: warm dark-brown ink outlines, fine hatching, translucent but saturated watercolour with a fully painted sky, soft irregular watercolour edge fading into cream paper. No text, no lettering, no frame. Repaint the FIRST attached image in the richer, fuller colouring of the SECOND attached image (style reference only – do not take over its objects). Keep the composition, camera, place and every object of the first image exactly where they are and at the same size. Paint the empty cream paper areas (sky, distance, ground) as real watercolour landscape. Keep the lower foreground and the free side empty – a dragon figure is placed there later. The same crypt, now warm calm light from above, a small old wooden ball on the floor tiles.
```

### gruft-abstieg

- Schlüssel: gruft-abstieg
- Format: 3:2 landscape
- Referenzen: packages/app/src/raeume/bilder/ausfluege/gruft-abstieg.webp, packages/app/src/raeume/bilder/ausfluege/odila-harfe.webp

```text
Hand-drawn European picture-book illustration: warm dark-brown ink outlines, fine hatching, translucent but saturated watercolour with a fully painted sky, soft irregular watercolour edge fading into cream paper. No text, no lettering, no frame. Repaint the FIRST attached image in the richer, fuller colouring of the SECOND attached image (style reference only – do not take over its objects). Keep the composition, camera, place and every object of the first image exactly where they are and at the same size. Paint the empty cream paper areas (sky, distance, ground) as real watercolour landscape. Keep the lower foreground and the free side empty – a dragon figure is placed there later. Stone stairway down into a frosty crypt beneath castle ruins, cold blue light below.
```

### odila-name

- Schlüssel: odila-name
- Format: 3:2 landscape
- Referenzen: packages/app/src/raeume/bilder/ausfluege/odila-name.webp, packages/app/src/raeume/bilder/ausfluege/odila-harfe.webp

```text
Hand-drawn European picture-book illustration: warm dark-brown ink outlines, fine hatching, translucent but saturated watercolour with a fully painted sky, soft irregular watercolour edge fading into cream paper. No text, no lettering, no frame. Keep the composition of the FIRST attached image (Odila at the table, leather collar with a shining brass plate, open book, quill, jackdaw at the window, fireplace). Change only her appearance so that she is clearly the SAME woman as in the SECOND image: short loose silver-grey hair, brown fringed wool shawl over a cream long-sleeved dress, same friendly old face. The brass plate carries no readable text.
```

### steinkreis-waechter

- Schlüssel: steinkreis-waechter
- Format: 3:2 landscape
- Referenzen: packages/app/src/raeume/bilder/ausfluege/steinkreis-waechter.webp, packages/app/src/raeume/bilder/ausfluege/steinkreis-harfe.webp

```text
Hand-drawn European picture-book illustration: warm dark-brown ink outlines, fine hatching, translucent but saturated watercolour with a fully painted sky, soft irregular watercolour edge fading into cream paper. No text, no lettering, no frame. Repaint the FIRST attached image in the richer, fuller colouring of the SECOND attached image (style reference only – do not take over its objects). Keep the composition, camera, place and every object of the first image exactly where they are and at the same size. Paint the empty cream paper areas (sky, distance, ground) as real watercolour landscape. Keep the lower foreground and the free side empty – a dragon figure is placed there later. The very same stone circle as in the second image without the harp, and a wild grey wyvern (two legs, two wings) on the mossy rock at the right, wings spread in warning.
```

### handschuh-spalte

- Schlüssel: handschuh-spalte
- Format: 3:2 landscape
- Referenzen: packages/app/src/raeume/bilder/ausfluege/handschuh-spalte.webp, packages/app/src/raeume/bilder/ausfluege/steinkreis-harfe.webp

```text
Hand-drawn European picture-book illustration: warm dark-brown ink outlines, fine hatching, translucent but saturated watercolour with a fully painted sky, soft irregular watercolour edge fading into cream paper. No text, no lettering, no frame. Repaint the FIRST attached image in the richer, fuller colouring of the SECOND attached image (style reference only – do not take over its objects). Keep the composition, camera, place and every object of the first image exactly where they are and at the same size. Paint the empty cream paper areas (sky, distance, ground) as real watercolour landscape. Keep the lower foreground and the free side empty – a dragon figure is placed there later. Deep ice crevasse between rock walls, blue ice, light from above.
```

## Winterfassungen (B2)

Im Winter liegt der Hof im Schnee, die Ausflugsbilder sind sommergrün. Bis dahin erscheint das Grundbild. Erst die häufigen Alltagsszenen, dann die Ketten.

### Alltagsszenen im Winter

- Schlüssel: ruinen-turm-winter, wald-baumstamm-winter, wald-pilze-winter, wald-eichhoernchen-winter, wald-vogelsang-winter, ruinen-mosaik-winter, ruinen-warme-steine-winter, ruinen-dohlen-winter, ruinen-gewitter-winter, bergsee-einsiedelei-winter, bergsee-bad-winter, bergsee-spiegel-winter, nebelinseln-heide-winter, nebelinseln-landung-winter, nebelinseln-lied-winter
- Format: 3:2 landscape
- Referenzen: packages/app/src/raeume/bilder/ausfluege/{grund}.webp

```text
Hand-drawn European picture-book illustration: warm dark-brown ink outlines, fine hatching, translucent but saturated watercolour with a fully painted sky, soft irregular watercolour edge fading into cream paper. No text, no lettering, no frame. Repaint the attached picture as the same place in deep winter. Keep composition, camera and every building, rock, tree and object exactly where they are and at the same size. Fresh snow on ground, roofs, walls and branches; deciduous trees bare, conifers snow-laden; no green grass, no flowers, no heather in bloom, no autumn leaves; thin ice along still water, pale cold sky, soft blue shadows. Do not add people or animals. Keep the lower foreground and the free side empty – a dragon figure is placed there later.
```

### Ketten im Winter

- Schlüssel: post-hohlweg-winter, post-forsthaus-winter, post-sennhuette-winter, bruch-geruecht-winter, brunnen-geruecht-winter, stern-geruecht-winter, geroell-geruecht-winter, reiter-graben-winter, reiter-burghof-winter, koehlerin-huette-winter, koehlerin-meiler-winter, odila-pfad-winter
- Format: 3:2 landscape
- Referenzen: packages/app/src/raeume/bilder/ausfluege/{grund}.webp

```text
Hand-drawn European picture-book illustration: warm dark-brown ink outlines, fine hatching, translucent but saturated watercolour with a fully painted sky, soft irregular watercolour edge fading into cream paper. No text, no lettering, no frame. Repaint the attached picture as the same place in deep winter. Keep composition, camera and every building, rock, tree and object exactly where they are and at the same size. Fresh snow on ground, roofs, walls and branches; deciduous trees bare, conifers snow-laden; no green grass, no flowers, no heather in bloom, no autumn leaves; thin ice along still water, pale cold sky, soft blue shadows. Do not add people or animals. Keep the lower foreground and the free side empty – a dragon figure is placed there later.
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
