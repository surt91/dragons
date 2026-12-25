# Offene Bilder

Bilder, die gebraucht werden, aber noch nicht entstanden sind, meist weil das enge Kontingent von Nano Banana erschöpft war. Oben steht, was zuerst dran ist. Ein geliefertes Bild wird hier gelöscht.

**Über `agy`** (Skill `bilder-erzeugen`), nur bestimmte oder alle: `python3 werkzeuge/nano_banana.py design/grafik/bilder-offen.md --aus input/offen [--nur gruft-abstieg,gruft-ruhe]`

**Von Hand** (Auftraggeber, Gemini-App): Prompt kopieren, die Referenzbilder in der genannten Reihenfolge anhängen, das Ergebnis als `<Schlüssel>.png` oder `.jpg` in `input/offen/` ablegen.

**Ausliefern** (nach dem Ansehen): `python3 werkzeuge/raeume/szenen_nachliefern.py --neu input/offen`, dann `python3 packages/app/werkzeuge/raumbilder.py`. Für neue Schlüssel einen Eintrag in `SZENENBILD_LAGE` setzen, außer bei Winterfassungen: Sie erben die Lage des Grundbilds und erscheinen im Winter von selbst.

**Aufbau eines Eintrags** (das Werkzeug liest ihn): Überschrift dritter Stufe, die drei Zeilen, dann der Prompt als Codeblock. Stehen mehrere Schlüssel in einem Eintrag, gilt der Prompt für jeden; `{grund}` ist der Schlüssel ohne `-winter`.

## Winterfassungen (B2)

Im Winter liegt der Hof im Schnee, die Ausflugsbilder sind sommergrün. Bis dahin erscheint das Grundbild. Erst die häufigen Alltagsszenen, dann die Ketten. Beim Ansehen prüfen, ob das Motiv der Szene noch da ist (ein erster Versuch verlor die Pilze).

### Pilze im Winter

- Schlüssel: wald-pilze-winter
- Format: 3:2 landscape
- Referenzen: packages/app/src/raeume/bilder/ausfluege/{grund}.webp

```text
Hand-drawn European picture-book illustration: warm dark-brown ink outlines, fine hatching, translucent but saturated watercolour with a fully painted sky, soft irregular watercolour edge fading into cream paper. No text, no lettering, no frame. Repaint the attached picture as the same place in deep winter. Keep composition, camera and every building, rock, tree and object exactly where they are and at the same size. Fresh snow on ground, roofs, walls and branches; deciduous trees bare, conifers snow-laden; no green grass, no flowers, no heather in bloom, no autumn leaves; thin ice along still water, pale cold sky, soft blue shadows. Keep every mushroom of the picture: the clusters on both tree trunks and roots stay clearly visible in the same places, as orange-brown winter mushrooms with a little snow on their caps. Keep every person and animal that is in the picture, in the same place and pose; add no others. Keep the lower foreground and the free side empty – a dragon figure is placed there later.
```

### Alltagsszenen im Winter

- Schlüssel: ruinen-warme-steine-winter, ruinen-dohlen-winter, ruinen-gewitter-winter, bergsee-einsiedelei-winter, bergsee-bad-winter, bergsee-spiegel-winter, nebelinseln-heide-winter, nebelinseln-landung-winter, nebelinseln-lied-winter
- Format: 3:2 landscape
- Referenzen: packages/app/src/raeume/bilder/ausfluege/{grund}.webp

```text
Hand-drawn European picture-book illustration: warm dark-brown ink outlines, fine hatching, translucent but saturated watercolour with a fully painted sky, soft irregular watercolour edge fading into cream paper. No text, no lettering, no frame. Repaint the attached picture as the same place in deep winter. Keep composition, camera and every building, rock, tree and object exactly where they are and at the same size. Fresh snow on ground, roofs, walls and branches; deciduous trees bare, conifers snow-laden; no green grass, no flowers, no heather in bloom, no autumn leaves; thin ice along still water, pale cold sky, soft blue shadows. Keep every person and animal that is in the picture, in the same place and pose; add no others. Keep the lower foreground and the free side empty – a dragon figure is placed there later.
```

### Ketten im Winter

- Schlüssel: post-hohlweg-winter, post-forsthaus-winter, post-sennhuette-winter, bruch-geruecht-winter, brunnen-geruecht-winter, stern-geruecht-winter, geroell-geruecht-winter, reiter-graben-winter, reiter-burghof-winter, koehlerin-huette-winter, koehlerin-meiler-winter, odila-pfad-winter
- Format: 3:2 landscape
- Referenzen: packages/app/src/raeume/bilder/ausfluege/{grund}.webp

```text
Hand-drawn European picture-book illustration: warm dark-brown ink outlines, fine hatching, translucent but saturated watercolour with a fully painted sky, soft irregular watercolour edge fading into cream paper. No text, no lettering, no frame. Repaint the attached picture as the same place in deep winter. Keep composition, camera and every building, rock, tree and object exactly where they are and at the same size. Fresh snow on ground, roofs, walls and branches; deciduous trees bare, conifers snow-laden; no green grass, no flowers, no heather in bloom, no autumn leaves; thin ice along still water, pale cold sky, soft blue shadows. Keep every person and animal that is in the picture, in the same place and pose; add no others. Keep the lower foreground and the free side empty – a dragon figure is placed there later.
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
