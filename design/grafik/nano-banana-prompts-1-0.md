# Nano-Banana-Prompts bis v1.0

Stand: 2026-12-01 · **Block 1 (11/11), Block 2 (7/7), Block 3 (3/3) sowie 4 Porträts aus Block 4 (`feinmechaniker`, `flugjockey-ilka`, `flugjockey-wendel`, `vermittlerin`) sind vollständig geprüft, aufbereitet und ins Spiel eingebaut.** Offen bleiben nur noch **5 optionale Porträts aus Block 4** (`handlerin-ammerland`, `talentspaeherin-marga`, `zuechter-ammerland`, `zuechter-glutgrund`, `zuechter-wolkenweid`), die bereits im Bestand gut aussehen und bei Bedarf später vereinheitlicht werden können.

> **Wichtige Lehre aus Block 4 (2026-12-01):** Für Porträt-Nachbearbeitungen **immer NUR das eigene bisherige Porträt** als Referenz anhängen – **niemals** eine zweite fremde Person (wie `farbkundler.webp` oder `anatomin.webp`), da Nano Banana sonst Gesichtszüge der zweiten Person übernimmt! Der Stil wird stattdessen rein textlich beschrieben.

---

## Bestandsaufnahme vor 1.0

Bereits vollständig geliefert und im Spiel (`packages/app/src/raeume/bilder/manifest.json`, 490 Einträge):
- **Alle 94 Ausflugs-, Schatzsuchen-, Abenteuer- und Abschiedsszenen** (`ausfluege/*`, L1–L5 + Skelettdrachen-Quest + `drachenruh`)
- **Alle 7 Bannstücke** (6× gebunden + 7× gelöst) und **alle 11 Fundstücke** (`trophaeenzimmer/fundstueck-*`, `bannstueck-*`)
- **Alle Trophäen & Wandstücke** (inkl. Meister-, Turnier-, Kampf-Pokale, Gründungs- und Meisterurkunde)
- **Alle 5 Rivalen-Siegel** und **alle 10 Laborgeräte**
- **5 gemalte 16:9-Minispiel-Kulissen** (`kulisse-schau`, `kulisse-bodenrennen`, `kulisse-kampf`, `kulisse-probe-schlucht`, `kulisse-probe-ranken`)
- **Alle 24 Porträts** (davon 11 bereits mit Nano Banana; 13 ältere noch aus Qwen-Image)

Was bis v1.0 noch offen ist, gliedert sich in **vier Blöcke**:

| Block | Umfang | Anzahl | Priorität |
|---|---|---:|---|
| **Block 1 – Verbindliche 1.0-Platzhalter** | 4 Proben-Kulissen, 2 Labor-Figuren (Verena, Lorenz), 3 Hort-Stufen, Erinnerung „Moment“, Trauerflor | 11 | **Muss vor 1.0** |
| **Block 2 – Spieltest-Korrekturen (Perspektive & Rieke)** | Porträt Drachenhändlerin Rieke, 3 Figuren auf strikter Augenhöhe (Hella, Rudi, Jost) + 3 passende Porträts | 7 | **Muss vor 1.0** |
| **Block 3 – Zielschießen-Kulissen** | 3 gemalte 16:9-Kulissen für Scheiben-, Weit- und Krugschießen | 3 | Empfohlen (optional) |
| **Block 4 – Porträt-Vereinheitlichung** | Die 9 übrigen älteren Qwen-Porträts auf einheitliches Nano-Banana-Niveau heben | 9 | Optional (Phase 6 Prio 2) |
| **Block 5 – Animierter Skelettdrache Grauschwinge** | 4 Graustufen-Drachenteile (`kopf`, `koerper`, `glied`, `membran`) als Skelett-Teilesatz für den Finale-Kampf | 4 | **Erledigt (2026-12-01)** |
| **Block 6 – Testbild-Vergleich: Halle des Wächters** | Hybrid-Gewölbe (`waechterhalle-gewoelbe-v2-3`) statt gotischer Kirche | 2 | **Erledigt (2026-12-01)** |

---

## Allgemeine Hinweise für Nano Banana

- **Stil:** Kolorierte Federzeichnung im Naturstudien-/Papiertheater-Stil ([ADR 0015](../entscheidungen/0015-optik-papiertheater-in-kolorierter-federzeichnung.md)): kräftige, lebendige Linien in warmbrauner Tusche, feine Parallelschraffur in den Schatten, transparente Aquarell-Lasuren, viel helles Cremepapier als Licht, kein Fotorealismus, keine glatten digitalen Farbverläufe, keine Schrift, kein Rahmen.
- **Referenzbilder anhängen:** Wo Referenzbilder aus dem Repo genannt sind, diese in Nano Banana direkt mit hochladen – das sichert Strichstärke, Farbtemperatur und Gesichtstreue.
- **Hintergrund:**
  - **Kulissen & Erinnerungsbildchen:** randfüllend (`edge to edge`), ohne weißen Rand.
  - **Figuren, Porträts, Hort, Trauerflor:** auf **einfarbig reinweißem Hintergrund (`pure solid white background #FFFFFF`)** ohne Schlagschatten und ohne Boden – so lassen sie sich beim Einbau verlustfrei freistellen.

---

## Block 1 – Verbindliche 1.0-Platzhalter (11 Bilder)

Diese 11 Bilder schließen alle verbliebenen Platzhalter und Stilbrüche im Spiel (Roadmap-Punkt *Platzhalter-Vollprüfung vor 1.0*).

### 1.1 Vier offene 16:9-Proben-Kulissen

*Alle 4 Kulissen:* Seitenverhältnis **16:9**, randfüllend, Zielgröße im Spiel **1280 × 720** (`vorladen: 'bedarf'`). **Keine Drachen, keine Menschen, keine Tribüne, kein Turnierrichter.**

#### 1. `kulisse-probe-steinkreis` — Am Steinkreis bestehen (Kampf-Probe)
- **Manifest-Schlüssel:** `minispiele/kulisse-probe-steinkreis`
- **Rohdateiname:** `kulisse-probe-steinkreis.png`
- **Format:** 16:9 · randfüllend
- **Referenzbilder:** `packages/app/src/raeume/bilder/ausfluege/steinkreis-waechter.webp`, `packages/app/src/raeume/bilder/minispiele/kulisse-kampf.webp`
- **Einbau-Hinweis:** Kampf-Probe gegen den wilden Wyvern auf den Nebelinseln (`proben.ts`: `steinkreis`). Beim Einbau Kampf-Renderer so anpassen, dass bei Proben kein Turnierrichter/Pult gezeichnet wird.

```text
A hand-coloured pen drawing like a naturalist's study, filling the whole image from edge to edge, 16:9 horizontal widescreen composition: firm, lively line work in warm brown ink with fine parallel hatching in the shadows, washed over with transparent watercolour in natural colours so that the ink lines show through everywhere, on cream paper that is left open for the lights. Everything is washed in clear, light watercolour colours – bright and airy with the paper showing through, no dark heavy areas, no opaque paint, no smooth digital shading, no painted light effects, no white borders, no frame and no text. Match the exact pen-and-watercolour style of the attached reference images. Subject: A wide, atmospheric paper-theatre arena backdrop set inside an ancient moss-covered standing stone circle on a windswept coastal island plateau of the Misty Isles. The entire lower half of the image is a wide, flat, unobstructed open circular clearing of pale sandy earth, worn flat stones and low coastal grass forming a clear battle stage floor for two dragons facing each other. Framing the midground in a wide semi-circle behind the clearing stand tall weathered grey-ochre monoliths draped with patches of green moss and heather, with thin airy ribbons of pale cream mist drifting between the stones. Beyond the stone circle stretches a wide luminous pale sea horizon and soft distant misty islands under a bright cream-and-pale-blue sky. Seen from a slightly elevated frontal eye-level theatre view; keep the entire lower half completely clear and flat with no boulders, no fences, no spectator stands, no judge podium, strictly no dragons, no people and no animals.
```

---

#### 2. `kulisse-probe-brandung` — Über die Brandung (Renn-Probe)
- **Manifest-Schlüssel:** `minispiele/kulisse-probe-brandung`
- **Rohdateiname:** `kulisse-probe-brandung.png`
- **Format:** 16:9 · randfüllend
- **Referenzbilder:** `packages/app/src/raeume/bilder/ausfluege/netzdieb-brandung.webp`, `packages/app/src/raeume/bilder/minispiele/kulisse-probe-schlucht.webp`
- **Einbau-Hinweis:** Renn-Probe an der Küste beim Kutter/Netzdieb (`proben.ts`: `brandung`). Offener Flugkorridor in der oberen/mittleren Bildfläche für Drache, Schrittmacher und Wimpeltore.

```text
A hand-coloured pen drawing like a naturalist's study, filling the whole image from edge to edge, 16:9 horizontal widescreen composition: firm, lively line work in warm brown ink with fine parallel hatching in the shadows, washed over with transparent watercolour in natural colours so that the ink lines show through everywhere, on cream paper that is left open for the lights. Everything is washed in clear, light watercolour colours – bright and airy with the paper showing through, no dark heavy areas, no opaque paint, no smooth digital shading, no painted light effects, no white borders, no frame and no text. Match the exact pen-and-watercolour style of the attached reference images. Subject: A wide, breezy paper-theatre side-view backdrop above foaming coastal surf for a flying race. Along the bottom third of the image, lively pale blue-green sea waves with crisp white foamy crests roll and break against jagged ochre-brown sea rocks and shallow rocky coves, with rugged coastal cliffs framing the far left and far right edges and a distant coastline with chalk headlands across a calm outer bay. The entire upper two-thirds of the image is a wide, open, luminous pale cream-and-sky-blue horizon with light wind-swept clouds, leaving an unobstructed airy flight corridor across the middle of the picture. Seen from an elevated side-view theatre perspective like a stage backdrop; strictly no dragons, no ships, no boats, no birds, no people and no racing gates.
```

---

#### 3. `kulisse-probe-firn` — Den Firn schmelzen (Zielschießen-Probe)
- **Manifest-Schlüssel:** `minispiele/kulisse-probe-firn`
- **Rohdateiname:** `kulisse-probe-firn.png`
- **Format:** 16:9 · randfüllend
- **Referenzbilder:** `packages/app/src/raeume/bilder/ausfluege/steinei-firn.webp`, `packages/app/src/raeume/bilder/minispiele/kulisse-probe-ranken.webp`
- **Einbau-Hinweis:** Zielschießen-Probe sowohl am Sternenkrater als auch am vereisten Horst (`proben.ts`: `firn`). Freier linker Vordergrund (dort stehen Brüstung und Drache) und ruhige vereiste Plattform in der Tiefe (dort klappen die Ziele hoch).

```text
A hand-coloured pen drawing like a naturalist's study, filling the whole image from edge to edge, 16:9 horizontal widescreen composition: firm, lively line work in warm brown ink with fine parallel hatching in the shadows, washed over with transparent watercolour in natural colours so that the ink lines show through everywhere, on cream paper that is left open for the lights. Everything is washed in clear, light watercolour colours – bright and airy with the paper showing through, no dark heavy areas, no opaque paint, no smooth digital shading, no painted light effects, no white borders, no frame and no text. Match the exact pen-and-watercolour style of the attached reference images. Subject: A wide paper-theatre shooting-range perspective on a high alpine mountain ridge covered in hard glacial firn ice and snow. The foreground and midground form a broad, flat, slightly receding frozen rocky ledge glazed with translucent pale ice-blue snow crust, smooth wind-scoured snowdrifts and rugged pale ochre mountain crags bordering the left and right sides. In the far distance beyond the icy terrace, crisp sunlit snow-capped alpine peaks rise above a luminous pale cream sea of clouds under a clear airy winter-blue sky. Keep the central frozen terrace and the entire lower-left foreground completely clear and unobstructed as stage space for targets and the dragon shooter. Strictly no dragons, no eggs, no targets, no wooden parapet, no people and no animals.
```

---

#### 4. `kulisse-probe-gruft` — Vor Grauschwinge bestehen (Finale Kampf-Probe)
- **Manifest-Schlüssel:** `minispiele/kulisse-probe-gruft`
- **Rohdateiname:** `kulisse-probe-gruft.png`
- **Format:** 16:9 · randfüllend
- **Referenzbilder:** `packages/app/src/raeume/bilder/ausfluege/gruft-begegnung.webp`, `packages/app/src/raeume/bilder/minispiele/kulisse-kampf.webp`
- **Einbau-Hinweis:** Finaler Bänderkampf gegen Grauschwinge (`proben.ts`: `gruft`). **Wichtig:** Im Bild selbst darf *kein* Skelettdrache stehen, weil Grauschwinge im Minispiel als animierte Kampffigur rechts auf dem Steinboden steht! Ohne Turnierrichter/Pult.

```text
A hand-coloured pen drawing like a naturalist's study, filling the whole image from edge to edge, 16:9 horizontal widescreen composition: firm, lively line work in warm brown ink with fine parallel hatching in the shadows, washed over with transparent watercolour in natural colours so that the ink lines show through everywhere, on cream paper that is left open for the lights. Everything is washed in clear, light watercolour colours – bright and airy with the paper showing through, no dark heavy areas, no opaque paint, no smooth digital shading, no painted light effects, no white borders, no frame and no text. Match the exact pen-and-watercolour style of the attached reference images. Subject: A vast, solemn ruined vaulted stone hall beneath an ancient hilltop castle, designed as an empty paper-theatre battle stage backdrop. The entire lower half of the image is a wide, completely empty, flat floor of pale worn stone flagstones with fine cracks and traces of pale frost dust, leaving an unobstructed stage for two facing dragons. Rising symmetrically in the background are tall, graceful weathered gothic limestone pillars, broken ribbed arches and high ruined lancet windows through which luminous shafts of pale silver-cream daylight stream across the hall, keeping all stone masonry airy and bright in pale ivory, warm sand and soft slate-grey washes. Seen from a slightly elevated frontal eye-level theatre view; no central plinth, no dais blocking the floor, no benches, no judge podium, strictly no skeletal dragon, no dragons, no people and no animals.
```

---

### 1.2 Zwei fehlende / veraltete Labor-Raumfiguren (strikte Augenhöhe)

*Wichtig (Befund aus Spieltest 1.0):* Alle Ganzkörper-Raumfiguren müssen in **strikter Augenhöhe (`straight eye-level camera`)** gezeichnet sein – **keine** Aufsicht von oben! Perfekte Referenz für Perspektive und Linie ist `packages/app/src/raeume/bilder/figuren/haendlerin.webp`. Seitenverhältnis **2:3** (Hochformat), Zielhöhe im Spiel **~700 px**, auf **reinweißem Hintergrund (`#FFFFFF`)** ohne Schatten und ohne Boden.

#### 5. `labor/anatomin` — Anatomin Verena (Raumfigur)
- **Manifest-Schlüssel:** `labor/anatomin`
- **Rohdateiname:** `labor-anatomin.png`
- **Format:** 2:3 (Hochformat) · auf reinweißem Hintergrund `#FFFFFF`
- **Referenzbilder:** `packages/app/src/raeume/bilder/portraets/anatomin.webp` (für Gesicht & Kleidung), `packages/app/src/raeume/bilder/figuren/haendlerin.webp` (für exakte Augenhöhe-Perspektive & Ganzkörper-Stil)
- **Einbau-Hinweis:** Ersetzt den bisherigen Stellvertreter-Platzhalter (`labor/tieraerztin`) in `packages/app/src/raeume/labor.ts`.

```text
A hand-coloured pen-and-watercolour full-body character illustration in the exact style of the attached reference images: firm, lively line work in warm brown ink with fine parallel hatching in the shadows, washed over with transparent watercolour in muted natural colours, bright and airy with cream paper highlights, no opaque paint, no glossy digital shading, no text. Full-body standing figure of the exact same woman shown in the attached portrait reference (Anatomin Verena): a composed, friendly woman in her early forties with warm brown hair loosely tied back in a low bun at the nape, hazel eyes and a gentle, attentive smile. She wears the exact same high-collared cream buttoned blouse and slate-blue tailored waistcoat with a brass compass divider and a wooden pencil tucked into the left breast pocket, paired with a neat ankle-length dark slate-grey wool skirt and sturdy brown laced leather boots. In her hands she holds a small open leather-bound anatomical sketchbook against her waist. She stands upright in a natural three-quarter front pose, facing slightly to the left, seen strictly from a straight eye-level frontal camera perspective – strictly NOT from above, NOT a high-angle view, matching the exact eye-level camera height and proportions of the attached standing merchant woman reference. The entire body from the top of her head to the soles of both shoes is completely visible with generous white margin around her. Isolated on a pure solid white background (#FFFFFF), strictly no floor, no ground, no cast shadow, no furniture, no background objects and no frame.
```

---

#### 6. `labor/farbkundler` — Farbkundler Lorenz (Raumfigur)
- **Manifest-Schlüssel:** `labor/farbkundler`
- **Rohdateiname:** `labor-farbkundler.png`
- **Format:** 2:3 (Hochformat) · auf reinweißem Hintergrund `#FFFFFF`
- **Referenzbilder:** `packages/app/src/raeume/bilder/portraets/farbkundler.webp` (für Gesicht & Kleidung), `packages/app/src/raeume/bilder/figuren/haendlerin.webp` (für exakte Augenhöhe-Perspektive & Ganzkörper-Stil)
- **Einbau-Hinweis:** Ersetzt das alte Spike-Bild vom 07.11.2026 (fotorealistischer alter Mann in grüner Robe), das stilistisch und personell nicht zum Spiel passt.

```text
A hand-coloured pen-and-watercolour full-body character illustration in the exact style of the attached reference images: firm, lively line work in warm brown ink with fine parallel hatching in the shadows, washed over with transparent watercolour in muted natural colours, bright and airy with cream paper highlights, no opaque paint, no glossy digital shading, no text. Full-body standing figure of the exact same man shown in the attached portrait reference (Farbkundler Lorenz): a friendly, scholarly man in his early forties with neatly brushed warm brown hair slightly greying at the temples, a short trimmed brown beard, round brass-rimmed spectacles and a warm smile. He wears the exact same open-collared cream shirt, muted burgundy-red waistcoat with a round brass magnifying glass hanging on a thin brown leather cord around his neck, and a warm brown herringbone tweed jacket with colourful painted dragon-scale swatch cards peeking from the left breast pocket, paired with neat dark brown wool trousers and worn brown leather lace-up shoes. In one hand he holds a small fan of painted colour sample cards. He stands upright in a relaxed three-quarter front pose, facing slightly to the right, seen strictly from a straight eye-level frontal camera perspective – strictly NOT from above, NOT a high-angle view, matching the exact eye-level camera height and proportions of the attached standing merchant woman reference. The entire body from the top of his head to the soles of both shoes is completely visible with generous white margin around him. Isolated on a pure solid white background (#FFFFFF), strictly no floor, no ground, no cast shadow, no furniture, no background objects and no frame.
```

---

### 1.3 Drei Hort-Stufen in der Box

*Alle 3 Stufen:* Seitenverhältnis **3:2** (Querformat), auf **reinweißem Hintergrund (`#FFFFFF`)** zum Freistellen, ohne Bodenplatte, ohne Stroh und ohne Schlagschatten. Zielgröße im Spiel ca. **264 × 164 px** (für 132 × 82 Bühnenpixel bei 2× Retina). Sie ersetzen die bisherigen SVG-Platzhalter in `packages/app/src/raeume/box.ts`.

#### 7. `requisiten/hort-1` — Kleiner Drachenhort (Stufe 1)
- **Manifest-Schlüssel:** `requisiten/hort-1`
- **Rohdateiname:** `requisiten-hort-1.png`
- **Format:** 3:2 · auf reinweißem Hintergrund `#FFFFFF`
- **Referenzbilder:** `packages/app/src/raeume/bilder/requisiten/buerste.webp`, `packages/app/src/raeume/bilder/box/box-stall.webp`

```text
A hand-coloured pen-and-watercolour prop illustration in the exact style of a naturalist's study and paper toy theatre: firm, lively line work in warm brown ink with fine parallel hatching in the shadows, washed over with transparent watercolour in warm natural colours, bright and airy with cream paper highlights, no glossy photographic reflections, no smooth digital shading, no text. Subject: A tiny, charming beginner's dragon hoard – a small compact cluster of just three treasured keepsakes nestled neatly together on a flat invisible surface: one smooth pale grey-ochre river pebble, one warm tarnished brass coin leaning against it, and one delicate reddish-brown feather resting across the stone. Viewed from the front and slightly above (matching the perspective of small props on a stall floor), lit softly from the upper left. Isolated on a pure solid white background (#FFFFFF) with generous margin all around; strictly no straw, no floor, no cast shadow, no chest, no dragon and no frame.
```

---

#### 8. `requisiten/hort-2` — Mittlerer Drachenhort (Stufe 2)
- **Manifest-Schlüssel:** `requisiten/hort-2`
- **Rohdateiname:** `requisiten-hort-2.png`
- **Format:** 3:2 · auf reinweißem Hintergrund `#FFFFFF`
- **Referenzbilder:** `packages/app/src/raeume/bilder/requisiten/buerste.webp`, (plus das erzeugte `hort-1`)

```text
A hand-coloured pen-and-watercolour prop illustration in the exact style of a naturalist's study and paper toy theatre: firm, lively line work in warm brown ink with fine parallel hatching in the shadows, washed over with transparent watercolour in warm natural colours, bright and airy with cream paper highlights, no glossy photographic reflections, no smooth digital shading, no text. Subject: A modest, lovingly arranged medium-sized dragon hoard – a neat low mound of collected keepsakes clustered tightly together: two small pale blue-white quartz crystal points, a pale scalloped sea shell, a smooth river pebble, several scattered warm brass and copper coins, a reddish-brown feather, and a short curled crimson-and-ochre ribbon tucked between the trinkets. Clearly richer and fuller than three tiny items, yet still a cozy personal pile. Viewed from the front and slightly above (matching the perspective of props on a stall floor), lit softly from the upper left. Isolated on a pure solid white background (#FFFFFF) with generous margin all around; strictly no straw, no floor, no cast shadow, no dragon and no frame.
```

---

#### 9. `requisiten/hort-3` — Großer Drachenhort (Stufe 3)
- **Manifest-Schlüssel:** `requisiten/hort-3`
- **Rohdateiname:** `requisiten-hort-3.png`
- **Format:** 3:2 · auf reinweißem Hintergrund `#FFFFFF`
- **Referenzbilder:** `packages/app/src/raeume/bilder/requisiten/buerste.webp`, (plus `hort-1` und `hort-2`)

```text
A hand-coloured pen-and-watercolour prop illustration in the exact style of a naturalist's study and paper toy theatre: firm, lively line work in warm brown ink with fine parallel hatching in the shadows, washed over with transparent watercolour in warm natural colours, bright and airy with cream paper highlights, no glossy photographic reflections, no smooth digital shading, no text. Subject: A proud, abundant large dragon hoard arranged as a compact dome-shaped treasure mound: at the back-right sits a small weathered wooden keepsake box bound with brass straps and its lid propped slightly open, spilling warm brass and gold coins, a simple gold ring and a small ornate brass key; clustered around and in front of it are several gleaming pale quartz crystals, pale sea shells, smooth colourful river stones, a bright feather and a folded ribbon. Rich and storybook-like yet grounded and natural in colour. Viewed from the front and slightly above (matching the perspective of props on a stall floor), lit softly from the upper left. Isolated on a pure solid white background (#FFFFFF) with generous margin all around; strictly no straw, no floor, no cast shadow, no dragon and no frame.
```

---

### 1.4 Zwei Erinnerungs-Elemente im Trophäenzimmer

#### 10. `trophaeenzimmer/erinnerung-moment` — Erinnerung „Bindungsmoment“
- **Manifest-Schlüssel:** `trophaeenzimmer/erinnerung-moment`
- **Rohdateiname:** `erinnerung-moment.png`
- **Format:** 3:4 (Hochformat) · randfüllend (sitzt im gemalten Bilderrahmen der Erinnerungswand, `ErinnerungBild.svelte`)
- **Referenzbilder:** `packages/app/src/raeume/bilder/trophaeenzimmer/erinnerung-brief.webp`, `packages/app/src/raeume/bilder/trophaeenzimmer/erinnerung-jahresbild.webp`
- **Einbau-Hinweis:** Schließt den letzten Platzhalter in `ERINNERUNG_BILD` (`packages/app/src/raeume/trophaeen.ts`) für Bindungsmomente („Verbunden“ / „Seelenband“).

```text
A hand-coloured pen drawing like a naturalist's study, filling the whole image from edge to edge, 3:4 vertical portrait composition: firm, lively line work in warm brown ink with fine parallel hatching in the shadows, washed over with transparent watercolour in warm natural colours so that the ink lines show through everywhere, on cream paper that is left open for the lights. Bright and airy watercolour wash, no dark heavy areas, no opaque paint, no smooth digital shading, no white borders, no frame and no text. Match the exact style and warm nostalgic tone of the attached reference images. Subject: A quiet, heartfelt still-life keepsake symbolizing the bond between breeder and dragon: resting on a weathered sunlit wooden pasture fence post in the foreground are a well-worn brown leather dragon-handler's glove, a single iridescent golden-ochre dragon feather or scale, and a small sprig of white meadow flowers; behind the fence stretches a soft sunlit green meadow and gentle rolling hills under a warm pale morning sky. Strictly no people, no dragons, no picture frame and no writing.
```

---

#### 11. `trophaeenzimmer/trauerflor` — Gemalter Trauerflor für Gedenktafeln
- **Manifest-Schlüssel:** `trophaeenzimmer/trauerflor`
- **Rohdateiname:** `trauerflor.png`
- **Format:** 1:1 (Quadrat) · auf reinweißem Hintergrund `#FFFFFF`
- **Referenzbilder:** `packages/app/src/raeume/bilder/requisiten/bilderrahmen.webp`
- **Einbau-Hinweis:** Ersetzt das schwarze SVG-Dreieck in `Requisite.svelte` (`raeume-und-bilder.md` Zeile 21); wird beim Einbau über die obere rechte Ecke des Rahmens einer Gedenktafel gelegt.

```text
A hand-coloured pen-and-watercolour prop illustration in the exact style of a naturalist's study: fine warm-brown and charcoal ink line work with delicate parallel hatching and transparent matte watercolour washes, no glossy digital shading, no text. Subject: A single dignified, understated black-and-charcoal matte silk mourning ribbon ("Trauerflor") draped cleanly diagonally across the upper-right corner area of the square canvas, as if folded neatly around the top-right corner of a picture frame, with two soft fabric folds and a tiny neat crease, tapering gracefully at both ends. The rest of the square canvas is completely empty. Isolated on a pure solid white background (#FFFFFF); strictly no picture frame, no portrait, no flowers, no cast shadow and no text.
```

---

## Block 2 – Spieltest-Korrekturen: Augenhöhe & Rieke-Porträt (7 Bilder)

Direkt abgeleitet aus den Spieltest-1.0-Notizen (`spieltest10_notes.md`):
1. Das Porträt von **Drachenhändlerin Rieke** passt nicht mehr zur neuen Augenhöhe-Figur (`figuren/haendlerin.webp`).
2. Die Raumfiguren im **Labor** (`labor/tieraerztin`, `labor/talentspaeher`) und im **Stall** (`figuren/stallbursche`) wurden früher stark von oben gezeichnet – sie sollen auf **strikter Augenhöhe** stehen (wie `figuren/haendlerin.webp`), samt aktualisierter Porträts.

*Alle 7 Bilder* auf **reinweißem Hintergrund (`#FFFFFF`)**, ohne Schatten, ohne Boden, ohne Rahmen.

#### 12. `portraets/haendlerin` — Porträt Drachenhändlerin Rieke (passend zur neuen Figur)
- **Manifest-Schlüssel:** `portraets/haendlerin`
- **Rohdateiname:** `portraet-haendlerin.png`
- **Format:** 3:4 (Hochformat, Brustbild) · auf reinweißem Hintergrund `#FFFFFF`
- **Referenzbilder:** `packages/app/src/raeume/bilder/figuren/haendlerin.webp` (Person & Kleidung 1:1 übernehmen!), `packages/app/src/raeume/bilder/portraets/anatomin.webp` (exakter Porträt-Ausschnitt & Stil)

```text
A hand-coloured pen-and-watercolour head-and-shoulders character portrait in the exact style and framing of the attached portrait reference (warm brown ink lines, fine parallel hatching in the shadows, transparent watercolour washes, bright cream paper highlights, soft light from the upper left, fading softly at the lower chest edge, no frame, no text). Portrait of the EXACT SAME woman shown in the attached full-body merchant reference (Drachenhändlerin Rieke): a shrewd, warm-hearted dragon dealer in her fifties with kind crinkles around her eyes, rosy weathered cheeks, a knowing gentle smile, and greying brown hair tucked beneath a soft ochre-tan cloth cap with a few loose strands framing her face. She wears the exact same ochre-olive hooded travel coat with rust-red trim and lining, a grey knitted collar underneath, and the brown leather strap of her satchel crossing her shoulder. Framed from mid-chest upwards, facing the viewer and turned very slightly to the left, eyes looking warmly at the viewer. Isolated on a pure solid white background (#FFFFFF), strictly no background objects, no shadow and no text.
```

---

#### 13. `labor/tieraerztin` (und `figuren/tieraerztin-hella`) — Tierärztin Hella auf Augenhöhe
- **Manifest-Schlüssel:** `labor/tieraerztin` und `figuren/tieraerztin-hella`
- **Rohdateiname:** `figur-tieraerztin-hella.png`
- **Format:** 2:3 (Hochformat, Ganzkörper) · auf reinweißem Hintergrund `#FFFFFF`
- **Referenzbilder:** `packages/app/src/raeume/bilder/labor/tieraerztin.webp` (Aussehen & Kleidung übernehmen), `packages/app/src/raeume/bilder/figuren/haendlerin.webp` (exakte Augenhöhe-Perspektive!)

```text
A hand-coloured pen-and-watercolour full-body character illustration in the exact style of the attached reference images: firm, lively line work in warm brown ink with fine parallel hatching in the shadows, washed over with transparent watercolour in muted natural colours, bright and airy with cream paper highlights, no opaque paint, no glossy digital shading, no text. Full-body standing figure of the same friendly dragon veterinarian woman (Tierärztin Hella) shown in the veterinarian reference: a warm, approachable woman in her early thirties with light brown wavy hair loosely pinned back and a cheerful, reassuring smile. She wears a cream linen blouse with rolled-up sleeves, a long worn brown leather work apron belted at the waist over a cream ankle-length skirt, a brass veterinary listening trumpet (stethoscope horn) hanging on a leather cord around her neck, and sturdy brown laced leather shoes; in her left hand she carries a worn brown leather doctor's satchel. She stands upright in a natural three-quarter front pose, seen STRICTLY from a straight eye-level frontal camera perspective – strictly NOT from above, NOT a high-angle view, matching the exact eye-level camera height and grounded foot perspective of the attached standing merchant woman reference. Entire body from head to shoe soles completely visible with generous white margin. Isolated on a pure solid white background (#FFFFFF), strictly no floor, no ground, no cast shadow and no background.
```

---

#### 14. `portraets/tieraerztin-hella` — Porträt Tierärztin Hella
- **Manifest-Schlüssel:** `portraets/tieraerztin-hella`
- **Rohdateiname:** `portraet-tieraerztin-hella.png`
- **Format:** 3:4 (Hochformat, Brustbild) · auf reinweißem Hintergrund `#FFFFFF`
- **Referenzbilder:** das neu erzeugte `figur-tieraerztin-hella.png` + `packages/app/src/raeume/bilder/portraets/anatomin.webp`

```text
A hand-coloured pen-and-watercolour head-and-shoulders character portrait in the exact style and framing of the attached portrait reference (warm brown ink lines, fine parallel hatching in the shadows, transparent watercolour washes, bright cream paper highlights, soft light from the upper left, fading softly at the lower chest edge, no frame, no text). Portrait of the EXACT SAME woman shown in the attached full-body veterinarian figure (Tierärztin Hella): a warm, approachable woman in her early thirties with light brown wavy hair loosely pinned back, warm brown eyes and a bright, reassuring smile. She wears the exact same cream linen blouse with open collar, brown leather work apron straps over the shoulders, and the cord of her brass listening trumpet around her neck. Framed from mid-chest upwards, facing the viewer and turned very slightly to the right, eyes looking warmly at the viewer. Isolated on a pure solid white background (#FFFFFF), strictly no background objects, no shadow and no text.
```

---

#### 15. `labor/talentspaeher` (und `figuren/talentspaeher-rudi`) — Talentspäher Rudi auf Augenhöhe
- **Manifest-Schlüssel:** `labor/talentspaeher` und `figuren/talentspaeher-rudi`
- **Rohdateiname:** `figur-talentspaeher-rudi.png`
- **Format:** 2:3 (Hochformat, Ganzkörper) · auf reinweißem Hintergrund `#FFFFFF`
- **Referenzbilder:** `packages/app/src/raeume/bilder/labor/talentspaeher.webp` (Aussehen & Kleidung übernehmen), `packages/app/src/raeume/bilder/figuren/haendlerin.webp` (exakte Augenhöhe-Perspektive!)

```text
A hand-coloured pen-and-watercolour full-body character illustration in the exact style of the attached reference images: firm, lively line work in warm brown ink with fine parallel hatching in the shadows, washed over with transparent watercolour in muted natural colours, bright and airy with cream paper highlights, no opaque paint, no glossy digital shading, no text. Full-body standing figure of the same earnest young dragon talent scout (Talentspäher Rudi) shown in the scout reference: an eager, observant young man in his mid-twenties with tousled brown hair under a soft ochre-tan wool flat cap and an attentive, friendly expression. He wears a cream shirt with rolled sleeves, a buttoned olive-green waistcoat with a pale cloth measuring tape draped neatly around his neck and a small brass pocket loupe clipped to his vest, brown wool trousers, and sturdy brown leather shoes; in his hands he holds a small spiral-bound notebook and a pencil ready to take notes. He stands upright in a natural three-quarter front pose, seen STRICTLY from a straight eye-level frontal camera perspective – strictly NOT from above, NOT a high-angle view, matching the exact eye-level camera height and grounded foot perspective of the attached standing merchant woman reference. Entire body from cap to shoe soles completely visible with generous white margin. Isolated on a pure solid white background (#FFFFFF), strictly no floor, no ground, no cast shadow and no background.
```

---

#### 16. `portraets/talentspaeher-rudi` — Porträt Talentspäher Rudi
- **Manifest-Schlüssel:** `portraets/talentspaeher-rudi`
- **Rohdateiname:** `portraet-talentspaeher-rudi.png`
- **Format:** 3:4 (Hochformat, Brustbild) · auf reinweißem Hintergrund `#FFFFFF`
- **Referenzbilder:** das neu erzeugte `figur-talentspaeher-rudi.png` + `packages/app/src/raeume/bilder/portraets/farbkundler.webp`

```text
A hand-coloured pen-and-watercolour head-and-shoulders character portrait in the exact style and framing of the attached portrait reference (warm brown ink lines, fine parallel hatching in the shadows, transparent watercolour washes, bright cream paper highlights, soft light from the upper left, fading softly at the lower chest edge, no frame, no text). Portrait of the EXACT SAME young man shown in the attached full-body scout figure (Talentspäher Rudi): an eager, observant young man in his mid-twenties with tousled brown hair under a soft ochre-tan wool flat cap, bright curious brown eyes and a friendly half-smile. He wears the exact same open-collared cream shirt, olive-green waistcoat, pale cloth measuring tape draped around his neck, and small brass loupe clipped to the vest. Framed from mid-chest upwards, facing the viewer and turned very slightly to the right, eyes looking attentively at the viewer. Isolated on a pure solid white background (#FFFFFF), strictly no background objects, no shadow and no text.
```

---

#### 17. `figuren/stallbursche` — Stallbursche Jost auf Augenhöhe
- **Manifest-Schlüssel:** `figuren/stallbursche`
- **Rohdateiname:** `figur-stallbursche.png`
- **Format:** 2:3 (Hochformat, Ganzkörper) · auf reinweißem Hintergrund `#FFFFFF`
- **Referenzbilder:** `packages/app/src/raeume/bilder/figuren/stallbursche.webp` (Aussehen & Kleidung übernehmen), `packages/app/src/raeume/bilder/figuren/haendlerin.webp` (exakte Augenhöhe-Perspektive!)

```text
A hand-coloured pen-and-watercolour full-body character illustration in the exact style of the attached reference images: firm, lively line work in warm brown ink with fine parallel hatching in the shadows, washed over with transparent watercolour in muted natural colours, bright and airy with cream paper highlights, no opaque paint, no glossy digital shading, no text. Full-body standing figure of the same cheerful young stable hand (Stallbursche Jost) shown in the stable hand reference: a good-natured young man around twenty with messy golden-blonde hair, warm brown eyes and an easy, open smile. He wears an off-white linen shirt with sleeves rolled to the forearms, a sturdy patched brown canvas work apron tied at the waist, olive-brown work trousers tucked into laced brown leather work boots, and holds an upright wooden-handled four-pronged iron pitchfork resting comfortably beside him in his right hand. He stands upright in a natural three-quarter front pose, seen STRICTLY from a straight eye-level frontal camera perspective – strictly NOT from above, NOT a high-angle view, matching the exact eye-level camera height and grounded foot perspective of the attached standing merchant woman reference. Entire body from the top of his hair and pitchfork tines down to the soles of both boots completely visible with generous white margin. Isolated on a pure solid white background (#FFFFFF), strictly no floor, no ground, no cast shadow and no background.
```

---

#### 18. `portraets/stallbursche` — Porträt Stallbursche Jost
- **Manifest-Schlüssel:** `portraets/stallbursche`
- **Rohdateiname:** `portraet-stallbursche.png`
- **Format:** 3:4 (Hochformat, Brustbild) · auf reinweißem Hintergrund `#FFFFFF`
- **Referenzbilder:** das neu erzeugte `figur-stallbursche.png` + `packages/app/src/raeume/bilder/portraets/farbkundler.webp`

```text
A hand-coloured pen-and-watercolour head-and-shoulders character portrait in the exact style and framing of the attached portrait reference (warm brown ink lines, fine parallel hatching in the shadows, transparent watercolour washes, bright cream paper highlights, soft light from the upper left, fading softly at the lower chest edge, no frame, no text). Portrait of the EXACT SAME young man shown in the attached full-body stable hand figure (Stallbursche Jost): a cheerful, good-natured young man around twenty with tousled golden-blonde hair, warm friendly eyes and an open smile. He wears the exact same off-white linen shirt open at the collar and sturdy brown canvas work apron with shoulder straps. Framed from mid-chest upwards, facing the viewer and turned very slightly to the right, eyes looking warmly at the viewer. Isolated on a pure solid white background (#FFFFFF), strictly no background objects, no shadow and no text.
```

---

## Block 3 – Empfohlene Abrundung: 3 Zielschießen-Kulissen (optional, 3 Bilder)

Ringvorführung, Bodenrennen, Kampf und alle Proben besitzen (nach Block 1) gemalte 16:9-Papiertheater-Kulissen. Nur die drei regulären **Zielschießen-Bahnen** zeichnen bisher noch flache Canvas-Farbflächen (`prospekt` + `bahn` in `zielschiessen/zeichnen.ts`), obwohl `ZielSpiel.svelte` `kulisseBild` bereits unterstützt!

*Alle 3 Kulissen:* Seitenverhältnis **16:9**, randfüllend, Zielgröße **1280 × 720** (`vorladen: 'bedarf'`). **Wichtig:** Horizont etwa bei 34 % von oben (`y ≈ 185/540`); der untere linke Vordergrund bleibt frei für Brüstung und Drache; keine Zielscheiben, keine Tonkrüge, keine Windwimpel, keine Brüstung, keine Wimpelkette, keine Drachen oder Menschen im Bild (die zeichnet das Spiel dynamisch darüber).

#### 19. `kulisse-zielschiessen-scheiben` — Scheibenschießen
- **Manifest-Schlüssel:** `minispiele/kulisse-zielschiessen-scheiben`
- **Rohdateiname:** `kulisse-zielschiessen-scheiben.png`
- **Format:** 16:9 · randfüllend
- **Referenzbilder:** `packages/app/src/raeume/bilder/minispiele/kulisse-schau.webp`, `packages/app/src/raeume/bilder/minispiele/kulisse-kampf.webp`

```text
A hand-coloured pen drawing like a naturalist's study, filling the whole image from edge to edge, 16:9 horizontal widescreen composition: firm, lively line work in warm brown ink with fine parallel hatching in the shadows, washed over with transparent watercolour in natural colours so that the ink lines show through everywhere, on cream paper that is left open for the lights. Bright and airy watercolour wash, no dark heavy areas, no opaque paint, no smooth digital shading, no white borders, no frame and no text. Match the exact pen-and-watercolour style of the attached reference images. Subject: A sunlit rural festival archery and dragon target-shooting lawn seen in depth as an empty paper-theatre backdrop. The horizon sits about one-third down from the top, with soft pale blue-and-cream morning sky, wispy clouds, and layered rolling green-and-ochre hills dotted with small woodland trees in the distance. The lower two-thirds is a broad, flat, neatly mowed sunlit green-ochre meadow range receding into the depth, softly framed along the far left and far right margins by low rustic wooden pasture fences and leafy summer trees. Keep the entire central lawn and the entire lower-left foreground completely clear and unobstructed as stage space. Strictly no targets, no wooden stands, no wind pennants, no bunting flags, no foreground parapet, no dragons and no people.
```

---

#### 20. `kulisse-zielschiessen-weite` — Weitschießen
- **Manifest-Schlüssel:** `minispiele/kulisse-zielschiessen-weite`
- **Rohdateiname:** `kulisse-zielschiessen-weite.png`
- **Format:** 16:9 · randfüllend
- **Referenzbilder:** `packages/app/src/raeume/bilder/minispiele/kulisse-schau.webp`, `packages/app/src/raeume/bilder/ausfluege/wolkenkamm-aufstieg.webp`

```text
A hand-coloured pen drawing like a naturalist's study, filling the whole image from edge to edge, 16:9 horizontal widescreen composition: firm, lively line work in warm brown ink with fine parallel hatching in the shadows, washed over with transparent watercolour in natural colours so that the ink lines show through everywhere, on cream paper that is left open for the lights. Bright and airy watercolour wash, no dark heavy areas, no opaque paint, no smooth digital shading, no white borders, no frame and no text. Match the exact pen-and-watercolour style of the attached reference images. Subject: A sweeping, breezy upland valley shooting range seen in long perspective as an empty paper-theatre backdrop. The horizon sits about one-third down from the top under an expansive pale sky-blue and cream sky with wind-streaked clouds and distant misty blue-grey mountain ridges. Stretching deep into the distance across the lower two-thirds is a wide, open grassy meadow plain with subtle ochre grass tracks and scattered stone boundary markers far to the left and right edges, conveying long distance and open crosswind. Keep the entire central meadow plain and the entire lower-left foreground completely clear and unobstructed. Strictly no targets, no poles, no wind pennants, no bunting flags, no foreground parapet, no dragons and no people.
```

---

#### 21. `kulisse-zielschiessen-kruege` — Krugschießen
- **Manifest-Schlüssel:** `minispiele/kulisse-zielschiessen-kruege`
- **Rohdateiname:** `kulisse-zielschiessen-kruege.png`
- **Format:** 16:9 · randfüllend
- **Referenzbilder:** `packages/app/src/raeume/bilder/minispiele/kulisse-kampf.webp`, `packages/app/src/raeume/bilder/minispiele/kulisse-bodenrennen.webp`

```text
A hand-coloured pen drawing like a naturalist's study, filling the whole image from edge to edge, 16:9 horizontal widescreen composition: firm, lively line work in warm brown ink with fine parallel hatching in the shadows, washed over with transparent watercolour in natural colours so that the ink lines show through everywhere, on cream paper that is left open for the lights. Bright and airy watercolour wash, no dark heavy areas, no opaque paint, no smooth digital shading, no white borders, no frame and no text. Match the exact pen-and-watercolour style of the attached reference images. Subject: A warm late-summer fairground shooting field seen in depth as an empty paper-theatre backdrop. The horizon sits about one-third down from the top under a warm cream-and-pale-ochre afternoon sky with soft hills and sun-warmed orchard trees in the background. The lower two-thirds is a wide, flat field of dry golden-ochre meadow grass and packed earth, bordered along the far left and far right sides by low dry-stone walls, wooden paddock posts and warm autumn-tinted shrubs. Keep the entire central field and the entire lower-left foreground completely clear and unobstructed. Strictly no clay jugs, no wooden benches, no targets, no wind pennants, no bunting flags, no foreground parapet, no dragons and no people.
```

*(Hinweis: Das **Flugrennen** bleibt bewusst beim parallax-scrollenden Canvas-Hintergrund, da die vorbeiziehenden Bergketten das Fluggefühl tragen.)*

---

## Block 4 – Optionale Porträt-Vereinheitlichung (4/9 erledigt, 5 optional offen)

Vier Porträts (`feinmechaniker`, `flugjockey-ilka`, `flugjockey-wendel`, `vermittlerin`) sind bereits am 2026-12-01 per Nano Banana neu erzeugt und eingebaut worden. Die folgenden **5 Porträts** sind bereits im Bestand gut brauchbar und können bei Bedarf optional vereinheitlicht werden.

*Wichtig (Lehre 2026-12-01):* Immer **NUR das eigene bisherige Porträt** als Referenz anhängen – **keine** zweite Person! Seitenverhältnis **3:4**, auf **reinweißem Hintergrund (`#FFFFFF`)**.

- ✅ **22. `portraets/feinmechaniker`** – eingebaut (2026-12-01)
- ✅ **23. `portraets/flugjockey-ilka`** – eingebaut (2026-12-01)
- ✅ **24. `portraets/flugjockey-wendel`** – eingebaut (2026-12-01)
- ✅ **27. `portraets/vermittlerin`** – eingebaut (2026-12-01)

#### 25. `portraets/handlerin-ammerland` — Schau-Handlerin Ammerland *(optional)*
- **Rohdateiname:** `portraet-handlerin-ammerland.png` · **Einzige Referenz:** `packages/app/src/raeume/bilder/portraets/handlerin-ammerland.webp`

```text
A hand-coloured pen-and-watercolour head-and-shoulders character portrait in a classic European naturalist's storybook illustration style: crisp, lively line work in warm brown ink with fine parallel hatching in the shadows, transparent watercolour washes in warm natural colours, bright cream paper highlights, soft light from the upper left, fading softly with an organic watercolour wash edge at the lower chest (no hard straight bottom cutoff). Redraw the EXACT SAME poised, elegant show-ring handler woman from the attached reference: a refined young woman around thirty with wavy chestnut-brown hair swept back cleanly, small gold stud earrings, calm confident hazel eyes and a composed polite smile, wearing her tailored russet-brown riding jacket with a brass button over a crisp cream high-collared blouse and neat cream cravat tie. Framed from mid-chest upwards, facing the viewer and turned very slightly to the right. Isolated on a pure solid white background (#FFFFFF), strictly no background objects, no shadow, no frame and no text.
```

---

#### 26. `portraets/talentspaeherin-marga` — Talentspäherin Marga *(optional)*
- **Rohdateiname:** `portraet-talentspaeherin-marga.png` · **Einzige Referenz:** `packages/app/src/raeume/bilder/portraets/talentspaeherin-marga.webp`

```text
A hand-coloured pen-and-watercolour head-and-shoulders character portrait in a classic European naturalist's storybook illustration style: crisp, lively line work in warm brown ink with fine parallel hatching in the shadows, transparent watercolour washes in warm natural colours, bright cream paper highlights, soft light from the upper left, fading softly with an organic watercolour wash edge at the lower chest (no hard straight bottom cutoff). Redraw the EXACT SAME seasoned, sharp-eyed senior dragon talent scout woman from the attached reference: a dignified woman in her late fifties with silver-grey hair pinned up in a neat top bun, small silver drop earrings, perceptive warm eyes and a calm knowing half-smile, wearing her practical slate-blue field coat with buttoned chest pocket over an olive-brown collared field shirt. Framed from mid-chest upwards, facing the viewer and turned very slightly to the right. Isolated on a pure solid white background (#FFFFFF), strictly no background objects, no shadow, no frame and no text.
```

---

#### 28. `portraets/zuechter-ammerland` — Gräfin Adelheid von Ammerland *(optional)*
- **Rohdateiname:** `portraet-zuechter-ammerland.png` · **Einzige Referenz:** `packages/app/src/raeume/bilder/portraets/zuechter-ammerland.webp`

```text
A hand-coloured pen-and-watercolour head-and-shoulders character portrait in a classic European naturalist's storybook illustration style: crisp, lively line work in warm brown ink with fine parallel hatching in the shadows, transparent watercolour washes in warm natural colours, bright cream paper highlights, soft light from the upper left, fading softly with an organic watercolour wash edge at the lower chest (no hard straight bottom cutoff). Redraw the EXACT SAME proud, aristocratic countess from the attached reference: a poised woman around fifty with silver-streaked dark hair pinned high in an elegant chignon, small pearl earrings, cool grey eyes, slightly raised chin and faint polite reserved smile, wearing her high-collared muted dark plum wool riding habit with fine silver embroidery, white lace jabot and tiny silver dragon brooch at the throat. Framed from mid-chest upwards, facing the viewer and turned slightly to the right. Isolated on a pure solid white background (#FFFFFF), strictly no background objects, no shadow, no frame and no text.
```

---

#### 29. `portraets/zuechter-glutgrund` — Meister Bertram Glutgrund *(optional)*
- **Rohdateiname:** `portraet-zuechter-glutgrund.png` · **Einzige Referenz:** `packages/app/src/raeume/bilder/portraets/zuechter-glutgrund.webp`

```text
A hand-coloured pen-and-watercolour head-and-shoulders character portrait in a classic European naturalist's storybook illustration style: crisp, lively line work in warm brown ink with fine parallel hatching in the shadows, transparent watercolour washes in warm natural colours, bright cream paper highlights, soft light from the upper left, fading softly with an organic watercolour wash edge at the lower chest (no hard straight bottom cutoff). Redraw the EXACT SAME broad-shouldered master dragon breeder from the attached reference: a dignified, weathered older man around seventy with clean unmarked skin, receding white hair on the sides, bushy white eyebrows, a short thick white beard and moustache, and a stern, steady, honest unsmiling gaze, wearing his heavy soot-darkened brown leather apron with brass buckles over an open-collared rust-red wool shirt. Framed from mid-chest upwards, facing the viewer and turned very slightly to the right. Isolated on a pure solid white background (#FFFFFF), strictly no background objects, no shadow, no frame and no text.
```

---

#### 30. `portraets/zuechter-wolkenweid` — Jakob Wolkenweid *(optional)*
- **Rohdateiname:** `portraet-zuechter-wolkenweid.png` · **Einzige Referenz:** `packages/app/src/raeume/bilder/portraets/zuechter-wolkenweid.webp`

```text
A hand-coloured pen-and-watercolour head-and-shoulders character portrait in a classic European naturalist's storybook illustration style: crisp, lively line work in warm brown ink with fine parallel hatching in the shadows, transparent watercolour washes in warm natural colours, bright cream paper highlights, soft light from the upper left, fading softly with an organic watercolour wash edge at the lower chest (no hard straight bottom cutoff). Redraw the EXACT SAME cheerful, kind-hearted farmer from the attached reference: a warm-hearted man around forty-five with a round sun-tanned face, rosy cheeks, laughing crinkled eyes, curly sandy-brown hair and short curly beard, wearing his battered wide straw hat pushed back with small wildflowers in the band, an open linen shirt with a red neckerchief and a brown corduroy waistcoat. Framed from mid-chest upwards, facing the viewer and turned very slightly to the right. Isolated on a pure solid white background (#FFFFFF), strictly no background objects, no shadow, no frame and no text.
```

---

## Block 5 – Animierter Skelettdrache Grauschwinge (4 Teile)

*Ziel:* Grauschwinge soll im Finale-Kampf (`ProbeFenster.svelte`, Kulisse `gruft`) nicht mehr nur als blass eingefärbter Glutdrache auftreten, sondern als **echtes animiertes Drachenskelett** – konsistent mit `ausfluege/gruft-begegnung.webp` und `waechterhalle/halle-skelett.webp`.

*Technik:* `packages/darstellung` rendert Drachen aus modularen **Graustufen-Federzeichnungs-Texturen** (`packages/darstellung/assets/teile/*.png`) und unterstützt über `DrachenRenderer.erzeugen(quellen)` bereits gezielte Textur-Übersteuerungen (`TeileQuellen`). Es genügen **4 Einzelteile** (reines Schwarzweiß/Graustufen auf reinweißem Hintergrund `#FFFFFF`, ohne Farbe – der WebGL-Shader tönt das Elfenbein selbst ein). Beim Einbau werden die Rohbilder auf die Zielmaße eingepasst, Alpha-Maske / Kachelung aufbereitet, der Schädel über `werkzeuge/teile/kiefer_teilen.py` fürs Maul-Öffnen geteilt, sowie im Skelett-Modus die Flügel-Hinterkante ausgeblendet und `skelett-glied` vollflächig über die volle Höhe (`v = 0..1`) statt als schmale Schuppenscheibe gerendert.

*Prüfstand 2026-12-01 (`input/`):* **Alle 4 Teile abgenommen und einbaubereit!**
- ✅ **31. `skelett-kopf`** (`input/skelett-kopf.jpg`) – abgenommen, nahezu pixel-deckungsgleich mit `kopf-schlank.png` (winziger schwarzer Streifen am rechten Rand wird beim Zuschneiden entfernt).
- ✅ **32. `skelett-koerper`** (`input/skelett-koerper-2.jpg`) – abgenommen; der leichte Verwisch-Schleier ganz rechts fällt weg, indem die gestochen scharfe linke Periode (`x ≈ 38…1656`) 2× nahtlos auf `1303 × 625` gekachelt wird.
- ✅ **33. `skelett-glied`** (`input/skelett-glied-2.jpg`) – abgenommen; schnurgerader, nahtlos kachelbarer Knochenschaft (nur die ~6 % weißer Außenrand oben/unten werden abgeschnitten).
- ✅ **34. `skelett-membran`** (`input/skellet-membran.jpg`) – abgenommen, Knoten und alle 5 Flügelfinger-Knochen liegen exakt auf `membran.png`; Weiß wird beim Einbau auf Transparenz freigestellt.

#### 31. `skelett-kopf` — Drachenschädel (aus `kopf-schlank.png`) ✅ abgenommen (`input/skelett-kopf.jpg`)
- **Rohdateiname:** `skelett-kopf.png`
- **Zielmaß:** 677 × 411 (Seitenverhältnis ca. 16:10, Profil exakt nach rechts!)
- **Referenzbilder:** `packages/darstellung/assets/teile/kopf-schlank.png` *(Silhouetten- und Gelenkvorlage – exakt beibehalten!)*, `packages/app/src/raeume/bilder/ausfluege/gruft-begegnung.webp` *(Schädel-Design von Grauschwinge)*

```text
Black-and-white fine-ink scientific pen drawing on a pure solid white background (#FFFFFF), strictly grayscale ink lines and fine parallel pen cross-hatching with zero colour, matching the exact pen-drawing technique of the first reference image. Transform the living dragon head in the FIRST reference image into a clean, articulated anatomical dragon SKULL matching the sleek horned dragon skull design in the SECOND reference image — keeping the EXACT same facing direction (strict side profile facing RIGHT), exact head proportions, exact snout length, exact jaw hinge line, exact eye position (now a dark hollow bone eye socket with a crisp brow ridge), exact swept-back twin horns and exact neck attachment at the bottom left (now articulated cervical vertebrae stacked cleanly inside the exact same neck outline). Keep every outer boundary, silhouette alignment and jaw line pixel-faithful to the first reference image so it remains a drop-in replacement part: bare bleached bone plates, slender nasal cavity, crisp visible interlocking dragon teeth along the closed mouth seam, articulated jawbone and neck vertebrae. Pure crisp black/grey ink linework and delicate hatching on pure white #FFFFFF, no colour, no beige paper, no background shadow, no text.
```

---

#### 32. `skelett-koerper` — Wirbelsäule, Rippenkorb & geschlossene Bauchplatten (v2)
- **Rohdateiname:** `skelett-koerper.png`
- **Zielmaß:** 1303 × 625 (Seitenverhältnis ca. 2:1, horizontal wiederholbar)
- **Referenzbild:** `input/skellet-koerper.jpg` *(Oberen 63 % mit Wirbelsäule & Rippen exakt behalten; NUR das untere Bauchdrittel korrigieren!)*
- **Hinweis zur Aufbereitung:** Beim Einbau wird exakt von Wirbel-Anfang zu Wirbel-Ende zugeschnitten, damit die horizontale Kachelung nahtlos ohne Doppelrippen sitzt.

```text
Edit the attached black-and-white scientific pen-and-ink dragon skeleton strip, keeping the EXACT pen style, line weight, crisp parallel cross-hatching, pure black/grey ink on pure solid white (#FFFFFF), and zero colour. Keep the ENTIRE upper 63% of the image — the continuous top row of dorsal spine vertebrae, the curved sweeping ivory ribs, and the dark cross-hatched hollow ribcage shadow behind them — UNCHANGED in exact position, rhythm and shading. Replace ONLY the lower 37% (everything below the horizontal rib-end sternum seam): completely remove the dangling downward-pointing hooked leg-like bones and all empty white gaps between them. Instead, fill the entire lower 37% edge-to-edge all the way down to a clean, continuous horizontal bottom edge with a solid, tightly fitted, interlocking row of broad, smooth curved ventral sternum and gastralia belly bone plates hugging the underside of the ribcage (structured like compact overlapping bony belly scutes curving smoothly around the underside, with fine parallel hatching along the shaded lower curve and crisp seams between plates — strictly NO downward-hanging spikes, NO dangling ribs, NO open white gaps in the belly band). Keep uniform rhythmic spacing from the far left edge to the far right edge so the strip repeats horizontally without visual breaks. Pure grayscale ink on pure white #FFFFFF, no colour, no paper tint, no text.
```

---

#### 33. `skelett-glied` — Gerader Knochenschaft für Beine & Flügelarme (v2)
- **Rohdateiname:** `skelett-glied.png`
- **Zielmaß:** 867 × 496 (Seitenverhältnis ca. 16:9, randfüllend, horizontal nahtlos wiederholbar)
- **Referenzbild:** `input/skelett-kopf.jpg` *(**NUR** für Strichstärke, Federzeichnungs-Stil und Knochen-Schraffur! **Nicht** `glied.png` anhängen, damit keine kugelförmigen Knorpel-/Schuppen-Knubbel entstehen.)*
- **Einbau-Hinweis:** Im Skelett-Modus rendert `packages/darstellung` diese Textur über die volle Höhe (`v = 0..1`) entlang jedes Beins und Flügelarms (statt der schmalen Schuppenscheibe `v = 0.27..0.41`).

```text
Black-and-white fine-ink scientific anatomical pen drawing, 16:9 horizontal texture strip, matching ONLY the crisp ink line weight, fine parallel cross-hatching and clean bleached-bone rendering style of the attached dragon skull reference (do NOT draw a skull or head). Subject: A completely STRAIGHT, uniform, cylindrical dragon limb BONE SHAFT running horizontally from the far left edge all the way to the far right edge and filling 100% of the canvas height from the very top edge to the very bottom edge — strictly NO bone joints, NO knobby condyles, NO knuckle ends at the left or right borders, NO pinched waist, and NO white margin or empty space along the top or bottom edges. Structure from top to bottom across the full height: along the top 22% and bottom 22% edges, continuous straight horizontal cylindrical shading built from crisp, neat fine parallel pen hatching and light cross-hatching running strictly parallel to the top and bottom borders; across the middle 56%, a smooth, bright pale ivory bone shaft surface with subtle horizontal bone grain lines, faint longitudinal fluted ridges, delicate weathered hairline cracks and tiny scattered bone pores. Completely straight, even diameter and completely uniform lighting from left edge to right edge so the strip tiles seamlessly horizontally without any visible seam. Pure crisp black/grey ink linework on pure white (#FFFFFF) highlights, zero colour, no beige paper, no border, no text.
```

---

#### 34. `skelett-membran` — Durchbrochene Skelettflügel (aus `membran.png`) ✅ abgenommen (`input/skellet-membran.jpg`)
- **Rohdateiname:** `skelett-membran.png`
- **Zielmaß:** 1019 × 1020 (Seitenverhältnis 1:1)
- **Referenzbild:** `packages/darstellung/assets/teile/membran.png` *(Exakte Lage des zentralen Knotens und der 5 ausstrahlenden Flügelfinger-Knochen beibehalten!)*

```text
Black-and-white fine-ink scientific pen drawing on a pure solid white background (#FFFFFF), strictly grayscale ink lines and fine parallel pen cross-hatching with zero colour. Keep the EXACT central bone joint node and the EXACT five radiating elongated wing-finger bones from the attached reference image in their exact pixel positions and angles, redrawing them as crisp, articulated ivory skeletal wing-finger bones with subtle knuckle joints and fine anatomical ink hatching. Remove almost all leathery wing skin between the five bone fingers so the spaces between the bones are clean pure solid white (#FFFFFF) with at most a few delicate wispy ragged remnants clinging right next to the bone joints (so the spaces can be keyed cleanly to transparency for bare skeletal wings). Strictly grayscale ink on pure white #FFFFFF, no colour, no text.
```

---

## Block 6 – Testbild-Vergleich: Halle des Wächters (2 Testbilder)

*Ziel:* Entscheidungshilfe vor 1.0, um die gotische Kirchen-Optik in `waechterhalle/halle-leer.webp` und `halle-skelett.webp` durch einen architektonisch stimmigen Keller-/Gewölberaum direkt unter dem Herrenhaus zu ersetzen – mit sichtbaren verschlossenen Nebendurchgängen für spätere epische Abenteuer, anschließende Naturhöhlen und ein mögliches verborgenes Büro.

*Format:* **16:9**, randfüllend, im Federaquarell-Stil der übrigen Räume (helles, warmes, luftiges Tages- und Laternenlicht, keine düstere Horror-Stimmung). Nach Wahl eines Favoriten entstehen die finale leere Halle, die Halle mit Grauschwinges drachenförmigem Skelett und die passenden 7 Sockel-Overlays.

#### 35. `waechterhalle-test-1-gewoelbe` — Option 1: Altes Fundamentgewölbe (Favorit)
- **Rohdateiname:** `waechterhalle-test-1-gewoelbe.png`
- **Format:** 16:9 · randfüllend
- **Referenzbilder:** `packages/app/src/raeume/bilder/waechterhalle/halle-skelett.webp` *(für Skelett-Pose, Größe & 7 Sockel im Vordergrund)*

```text
Hand-coloured pen-and-watercolour European storybook architectural illustration, 16:9 widescreen frontal symmetrical view, fine dark sepia ink outlines, delicate parallel pen cross-hatching, warm transparent watercolour washes, bright cream paper highlights. Replace the gothic church interior with a grand, ancient, spacious medieval MANOR HOUSE CELLAR VAULT built beneath an old country estate (strictly NO gothic cathedral windows, NO church tracery): wide sturdy Romanesque stone groin vaults and warm honey-ochre rough-hewn fieldstone and sandstone walls, heavy timber-and-stone wall arches. High near the top of the far back wall, three deep-set barred stone cellar light-wells / high clerestory openings let warm slanted golden daylight shafts pour down into the hall, supplemented by warm glowing wrought-iron wall lanterns along the stone piers. In the left and right side stone walls, show two quiet closed future passageways hinting at more underground chambers beyond: on the left a sturdy arched iron-barred gate leading into a dark rough-hewn natural rock passage, on the right an old heavy oak-and-iron cellar door set into a carved stone arch. On the wide rectangular carved limestone central dais stands the EXACT same colossal, four-legged, noble horned winged dragon skeleton from the reference image (slender horned dragon skull, four strong clawed legs, bare ivory wing-finger bones with no wing skin, subtle iron museum support rods). Across the lower foreground flagstone floor stand EXACTLY SEVEN empty, evenly spaced carved stone pedestals casting hatched shadows. Warm, dignified, inviting historical estate atmosphere — not dark or spooky. No people, no text.
```

---

#### 36. `waechterhalle-test-3-fels` — Option 3 (Hybrid): Gewölbe in den Fels
- **Rohdateiname:** `waechterhalle-test-3-fels.png`
- **Format:** 16:9 · randfüllend
- **Referenzbilder:** `packages/app/src/raeume/bilder/waechterhalle/halle-skelett.webp` *(für Skelett-Pose, Größe & 7 Sockel im Vordergrund)*

```text
Hand-coloured pen-and-watercolour European storybook architectural illustration, 16:9 widescreen frontal symmetrical view, fine dark sepia ink outlines, delicate parallel pen cross-hatching, warm transparent watercolour washes, bright cream paper highlights. Replace the gothic church interior with a breathtaking hybrid UNDERGROUND ESTATE VAULT OPENING INTO A NATURAL SANDSTONE CAVERN beneath an old manor house (strictly NO gothic church windows): the foreground and left/right entry arches are crafted from warm rough-hewn honey fieldstone masonry with sturdy rounded cellar arches and warm wrought-iron wall lanterns; beyond the masonry arches, the chamber opens naturally into a lofty, sunlit vaulted sandstone cave with layered warm limestone rock walls and a wide natural skylight opening high in the cavern ceiling, with trailing green ivy at the upper rim, pouring a broad warm shaft of golden daylight straight down onto the central stone display dais. In the side walls, hint at two closed future passages: a carved old oak cellar doorway in the masonry on the right and a partly shored-up timber-and-stone natural cave tunnel mouth with a closed iron gate on the left. Standing proudly on the central carved limestone dais in the sunlight is the EXACT same colossal, four-legged, noble horned winged dragon skeleton from the reference image (slender horned dragon skull, four strong clawed legs, bare ivory wing-finger bones with no wing skin, subtle iron museum support rods). Across the lower foreground stone floor stand EXACTLY SEVEN empty, evenly spaced carved stone pedestals casting hatched shadows. Bright, wondrous, warm natural-history storybook mood — not gloomy or horror. No people, no text.
```

---

## Bewusst NICHT mit Nano Banana (bleibt lokal über Qwen-Image 2.1 / ComfyUI)

Gemäß der Bildmodell-Regel ([AGENTS.md](../../AGENTS.md), [ADR 0032](../entscheidungen/0032-abenteuer-fuer-1-0-horn-bannstuecke-szenenbilder.md), [Roadmap](../roadmap.md)) entstehen Panoramen, Kachel-Abschnitte, In-situ-Umbauten und Laufzeit-Grafiken **nicht** in Nano Banana, sondern lokal über ComfyUI / Qwen-Image 2.1:

- **Trainingsplatz im Winter** (`trainingsplatz/trainingsplatz-winter`, 2800 × 900 Panorama) *(erledigt 2026-12-01)*
- **Kontor-Bautisch & Labor-Esse** (In-situ-Inpainting direkt in die bestehenden Raumbilder für stimmigen schraffierten Schatten und Schornstein-Lage, vgl. `spieltest10_notes.md`) *(erledigt 2026-12-01)*
- **Halle des Wächters / Skelettdrache als eigener Raum** (großes freistehendes Skelett + eingemalte Bannstücke auf Podesten per ComfyUI-Inpainting, vgl. `spieltest10_notes.md`) *(erledigt 2026-12-01)*
- **Atelier-Gebäude auf der Übersicht** (falls es als eigenes Gebäude-Sprite in alle 4 Jahreszeiten der Übersicht integriert wird)
- **Atelier zur Laufzeit** (Umdekorieren, Drachen-Porträts, generiertes Wappen/Siegel über den lokalen ComfyUI-Server, [ADR 0010](../entscheidungen/0010-kuenstler-bilder-zur-laufzeit.md))
- **Reguläre Drachen-Einzelteile** (`packages/darstellung/src/teile/`, Ausnahme: der 4-teilige Skelett-Satz in Block 5 oben)
