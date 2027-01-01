# Offene Bilder

Bilder, die gebraucht werden, aber noch nicht fertig sind, meist weil das enge Kontingent von Nano Banana erschöpft war. Das Wichtigste steht oben. Ein geliefertes Bild wird hier gelöscht.

**Über `agy`** (Skill `bilder-erzeugen`), nur bestimmte oder alle: `python3 werkzeuge/nano_banana.py design/grafik/bilder-offen.md --aus input/offen [--nur gruft-abstieg,gruft-ruhe]`

**Von Hand** (Auftraggeber, Gemini-App): Prompt kopieren, die Referenzbilder in der genannten Reihenfolge anhängen, das Ergebnis als `<Schlüssel>.png` oder `.jpg` in `input/offen/` ablegen.

**Szenenbilder ausliefern** (nach dem Ansehen; der Ordner darf nur Szenenbilder enthalten, das Werkzeug liefert alles darin als Ausflugsbild aus): `python3 werkzeuge/raeume/szenen_nachliefern.py --neu input/offen`, dann `python3 packages/app/werkzeuge/raumbilder.py`. Für neue Schlüssel einen Eintrag in `SZENENBILD_LAGE` setzen, außer bei Winterfassungen: Sie erben die Lage des Grundbilds und erscheinen im Winter von selbst.

**Aufbau eines Eintrags** (das Werkzeug liest ihn): Überschrift dritter Stufe, die drei Zeilen, dann der Prompt als Codeblock. Stehen mehrere Schlüssel in einem Eintrag, gilt der Prompt für jeden; `{grund}` ist der Schlüssel ohne `-fruehling`, `-herbst` oder `-winter`.

## Regionen der Wildfang-Reisen (ADR 0051)

**Konzept.** Je Region ein Szenenbild im Planungsfenster der Expedition: der Ort aus der Beschreibung (`daten/expeditionen.ts`), die wilden Tiere klein in der Mitte, dazu eine Beobachtung aus Merles Briefen. Kein Mensch, kein eigener Drache. Jede Region hat ihre eigene Lichtstimmung (Dämmerung, Glut, Seenebel, trübes Moor, Morgenrot), damit man sie auf einen Blick unterscheidet. „Die wilden Weiden“ teilen sich das Bild mit den „fernen Weiden“.

**Jahreszeiten** (Auftraggeber, 2026-12-31): Der Spieler startet die Reise selbst und zu jeder Zeit, deshalb bekommt jede Region alle vier Jahreszeiten. Das Grundbild (`region-<name>`) ist der Sommer; `-fruehling`, `-herbst` und `-winter` zeichnen genau dieses Bild um, mit gleichem Ausschnitt und denselben Tieren. Die Texte haben ihre Fassungen schon (`jeJahreszeit` in `daten/expeditionen.ts`).

**Einbau:** Der Platz im Planungsfenster steht (`raeume/reisebilder.ts`); ein Bild erscheint, sobald es im Manifest ist. Ausliefern nach dem Ansehen: `python3 werkzeuge/raeume/szenen_nachliefern.py --neu input/regionen --nach reisen`, dann `python3 packages/app/werkzeuge/raumbilder.py`. Bis auf Herbst und Winter der Wolkenterrassen ist alles geliefert; fehlt eine Fassung, zeigt das Fenster in dieser Jahreszeit kein Bild.

**Erzeugen** (nicht nach `input/offen/`, sonst werden sie als Ausflugsbilder ausgeliefert): `python3 werkzeuge/nano_banana.py design/grafik/bilder-offen.md --aus input/regionen`. Referenz ist jeweils das Grundbild `input/regionen/{grund}.jpg`. Jedes Bild neben sein Grundbild legen, Beine und Flügel zählen.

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
