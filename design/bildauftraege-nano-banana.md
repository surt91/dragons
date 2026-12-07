# Bildaufträge für Nano Banana

Arbeitsliste für eine Sitzung in Antigravity mit `image-generator` (Nano Banana), Freigabe des Auftraggebers 2026-11-22 (Wurzel-`AGENTS.md`, *Arbeitsweise*). Herkunft: Taskliste Abnahme Block K, L7; Bildwünsche aus [beobachtungen/raeume-und-bilder.md](beobachtungen/raeume-und-bilder.md).

- **Pflicht je Bild:** Nachbearbeitung (Freistellen bzw. Zuschnitt, WebP) und eine Herkunfts-JSON `<name>.herkunft.json` neben dem Bild (Stil `papier-federaquarell`, Modell, Datum, Größe, Rohgröße, Prompt, Entscheidung), Manifest über das genannte Werkzeug bzw. `packages/app/werkzeuge/raumbilder.py`.
- **Originale** bleiben außerhalb von Git und werden nicht gelöscht: `input/<name>.jpg` (Figuren, Szenenbilder wie bisher), Zwischenstände unter `werkzeuge/raeume/roh/`.
- Referenzbilder je Auftrag anhängen, für Gesicht und Kleidung **nur** das Porträt derselben Person (Lehre aus Block 4 in [grafik/nano-banana-prompts-1-0.md](grafik/nano-banana-prompts-1-0.md)).
- Erledigte Aufträge hier löschen, die Beobachtungszeile schließen; sind alle erledigt, die Datei löschen (und ihre Zeile in `design/README.md`).

## Figuren (Augenhöhe wie Block 2 vom 2026-12-01)

Gemeinsam: Format 2:3 hoch, reinweißer Grund, ganze Figur auf strikter Augenhöhe wie `figuren/stallbursche` und `figuren/haendlerin`; geliefert 700 px hoch, freigestellt, Schatten-Ebene `papier-boden` (wie die vorhandenen Coach-Figuren, siehe Manifest-Einträge `figuren/stallbursche`, `figuren/schiessmeister-konrad`: `schatten`, `schattenVersatz`, `fuss`).

**Nachbearbeitung Figuren:** `werkzeuge/raeume/figuren_freistellen.py papiergrund` stellt Nano-Banana-Bilder auf hellem Grund lokal frei (`freistellen.alpha_papier`), nimmt aber bisher nur `portraets/…` an (600 px, ohne Schatten). Vorher dort für `figuren/…` erweitern: Höhe 700 wie `liefern`, Schatten über `insitu.schatten_ebene(k, "papier-boden", 2)` samt Versatz ins Manifest. Dann:

```
python3 -I werkzeuge/raeume/figuren_freistellen.py papiergrund figuren/<name>=input/<datei>.jpg modell="Nano Banana (Antigravity image-generator)" datum=<JJJJ-MM-TT> entscheidung="Auftraggeber 2026-12-07 (L7)"
```

Danach Fußpunkt `fuss` im Manifest und die Stellung im Raum am Bildschirmfoto prüfen (Größe über Anker `h`, Maßstab `packages/app/src/raeume/drachenmassstab.ts`).

### 1. `figuren/arenameister-bruno` – Arenameister Bruno

- **Ziel:** `packages/app/src/raeume/bilder/figuren/arenameister-bruno.webp` (ersetzt die Figur vom 2026-11-16), Original `input/figur-arenameister-bruno.jpg`.
- **Vorlagen:** `packages/app/src/raeume/bilder/portraets/arenameister-bruno.webp` (Gesicht, Kleidung), `packages/app/src/raeume/bilder/figuren/stallbursche.webp` (Augenhöhe, Ganzfigur-Stil). Achtung: Die „Pfeife“ im Porträt ist eine Messing-Trillerpfeife an einer Schnur, keine Tabakpfeife.
- **Prompt:**

```text
A hand-coloured pen-and-watercolour full-body character illustration in the exact style of the attached reference images: firm, lively line work in warm brown ink with fine parallel hatching in the shadows, washed over with transparent watercolour in muted natural colours, bright and airy with cream paper highlights, no opaque paint, no glossy digital shading, no text. Full-body standing figure of the exact same man shown in the attached portrait reference (arena master Bruno): a calm, weathered man in his early fifties with short greying brown hair swept back, a short grey-flecked full beard and a steady, friendly look. He wears the exact same open-collared cream linen shirt and dark brown leather waistcoat with brass buttons and lighter leather trim, a small brass whistle on a cord around his neck, dark brown wool trousers and sturdy laced leather boots. A few coloured ribbons of the fighting ring hang from his belt, and he holds a rolled cloth ribbon loosely in his right hand. Relaxed, upright posture, arms not on the hips, a quiet authority rather than a show of strength. He stands in a natural three-quarter front pose, seen STRICTLY from a straight eye-level frontal camera perspective – strictly NOT from above, NOT a high-angle view, matching the eye-level camera height and grounded foot perspective of the attached standing stable-hand reference. Entire body from the top of his hair down to the soles of both boots completely visible with generous white margin. Isolated on a pure solid white background (#FFFFFF), strictly no floor, no ground, no cast shadow and no background.
```

- **Im Code danach:** nichts außer Manifest (Schlüssel bleibt). Beobachtung „🍌 Figur Arenameister Bruno“ in `raeume-und-bilder.md` schließen (Archiv).
- **Prüfung:** Trainingsplatz im Vorführstand `kampf` (`?demo=kampf#/trainingsplatz`) am Bildschirmfoto neben Stallbursche und Kampfring; Porträt und Figur nebeneinander vergleichen.

### 2. `figuren/schiessmeister-konrad` – Schießmeister Konrad

- **Ziel:** `packages/app/src/raeume/bilder/figuren/schiessmeister-konrad.webp`, Original `input/figur-schiessmeister-konrad.jpg`.
- **Vorlagen:** `packages/app/src/raeume/bilder/portraets/schiessmeister-konrad.webp` (Gesicht, Kleidung), `packages/app/src/raeume/bilder/figuren/stallbursche.webp` (Augenhöhe). Requisiten der bisherigen Figur behalten (Fernrohr, Zielscheibe).
- **Prompt:**

```text
A hand-coloured pen-and-watercolour full-body character illustration in the exact style of the attached reference images: firm, lively line work in warm brown ink with fine parallel hatching in the shadows, washed over with transparent watercolour in muted natural colours, bright and airy with cream paper highlights, no opaque paint, no glossy digital shading, no text. Full-body standing figure of the exact same man shown in the attached portrait reference (shooting master Konrad): a lean, composed man in his late fifties with neatly combed grey hair, clean-shaven except for a trimmed grey moustache, no beard, and a calm, attentive face. He wears the exact same worn dark-green wool coat with brass buttons and a brown leather shoulder strap with a leather shoulder pad, a cream shirt with a standing collar, dark trousers and laced brown leather boots. A brass spyglass hangs on his belt, and he holds a small round wooden target board with painted rings under his left arm. He stands upright in a natural three-quarter front pose, seen STRICTLY from a straight eye-level frontal camera perspective – strictly NOT from above, NOT a high-angle view, matching the eye-level camera height and grounded foot perspective of the attached standing stable-hand reference. Entire body from the top of his hair down to the soles of both boots completely visible with generous white margin. Isolated on a pure solid white background (#FFFFFF), strictly no floor, no ground, no cast shadow and no background.
```

- **Im Code danach:** nur Manifest. Beobachtung „Figur und Porträt von Schießmeister Konrad passen nicht ganz zusammen“ in `raeume-und-bilder.md` schließen.
- **Prüfung:** Vorführstand `zielschiessen` (Trainingsplatz bzw. Stall), Oberflächenprüfung-Eintrag `56f-zielschiessen-schiessmeister` (Porträt im Fenster).

## Szenenbilder (1500 × 1000 WebP, 3:2)

Gemeinsam: Stilkopf `STIL_KOPF` aus `werkzeuge/raeume/szenen_import.py` (steht dort einmal; unten ausgeschrieben, damit der Prompt sich kopieren lässt), Bildaufbau wie dort mit freiem Vordergrundstreifen, eigener Drache nie gemalt (die App stellt ihn davor). Stil-/Ortsreferenz anhängen wie genannt.

**Nachbearbeitung Szenenbilder:** Rohbild (etwa 1264 × 848) als `input/<szene>.jpg` ablegen, auf 3:2 zuschneiden und auf 1500 × 1000 hochskalieren (Lanczos), WebP Qualität 82 nach `packages/app/src/raeume/bilder/ausfluege/<szene>.webp`, Herkunft wie `ausfluege/wolkenkamm-adler.herkunft.json` (dazu `prompt` und `entscheidung`), dann `python3 -I packages/app/werkzeuge/raumbilder.py` fürs Manifest. `szenen_import.py` schneidet noch auf 960 × 640 und taugt dafür nur mit angepasster `ZIEL_GROESSE`.

**Im Code danach (alle):** in `packages/app/src/raeume/ausfluege.ts` den Eintrag der Szene aus `AUSFLUG_SZENEN_ERSATZBILD` löschen und die Lage in `SZENENBILD_LAGE` eintragen (Pflicht, `test/abenteuer.test.ts` prüft es), mit Kommentar zum Hauptmotiv; Beobachtungszeile schließen. **Prüfung:** `npm test`, Kontaktbogen `SZENENBILDER=1 npx playwright test szenenbilder` (im Paket `app`) ansehen.

### 3. Ausklänge nach den Proben (K9)

Ein Bild dient beiden Fassungen des Ausklangs (gelungen und misslungen, Texte in `packages/kern/src/spiel/daten/abenteuerketten/wilddrachenhorn.ts` bzw. `schatzsuchen.ts`); es zeigt den Ort, nicht den Ausgang. Lage jeweils `ganz-links`.

**3a. `ausfluege/horn-scharte-heimweg` – „Über den Wolken“** (Wolkenkamm, nach der Windscharte). Referenz: `ausfluege/horn-kessel.webp` (Ort), `ausfluege/wolkenkamm-aufstieg.webp` (bisheriges Ersatzbild).

```text
A hand-coloured pen drawing like a naturalist's study, filling the whole image from edge to edge, 3:2 horizontal landscape composition: firm, lively line work in warm brown ink with fine parallel hatching in the shadows, washed over with transparent watercolour in natural colours so that the ink lines show through everywhere, on cream paper that is left open for the lights. Everything is washed in clear, light watercolour colours – bright and airy with the paper showing through, no dark heavy areas, no opaque paint, no smooth digital shading, no painted light effects, no white borders, no frame and no text. Match the exact pen-and-watercolour style of the attached reference images. Subject: The rim of a high alpine rocky basin above a sea of clouds in warm late-afternoon light, the sun low on the horizon. Far below in the RIGHT half, small and indistinct on a flat stone slab at the bottom of the basin, lies a large, motionless grey shape. Behind it a narrow wind-torn mountain notch with drifting cloud wisps. A sheltering boulder stands on the rim at the right. Seen from a slightly elevated frontal view like a flat paper-theatre backdrop; keep the entire lower foreground strip and the entire left half clear and unobstructed as a stage floor of pale rock and sparse moss. Strictly no dragons in the foreground, no people.
```

**3b. `ausfluege/reiter-burghof` – „Im Burghof“** (Ruinen, nach dem Burgkeller). Referenz: `ausfluege/ruinen-warme-steine.webp` (Ort, bisheriges Ersatzbild).

```text
A hand-coloured pen drawing like a naturalist's study, filling the whole image from edge to edge, 3:2 horizontal landscape composition: firm, lively line work in warm brown ink with fine parallel hatching in the shadows, washed over with transparent watercolour in natural colours so that the ink lines show through everywhere, on cream paper that is left open for the lights. Everything is washed in clear, light watercolour colours – bright and airy with the paper showing through, no dark heavy areas, no opaque paint, no smooth digital shading, no painted light effects, no white borders, no frame and no text. Match the exact pen-and-watercolour style of the attached reference images. Subject: The sunlit courtyard of an old castle ruin in the afternoon. On warm flat stones in the RIGHT half lies an unrolled old parchment plan held down by small stones, showing walls, towers and a moat drawn in faded ink, without any letters. Behind it worn stone steps and, at the side, a cellar door overgrown with dense bramble tendrils. Crumbling towers and an old gateway in the background, a few jackdaws on the battlements. Seen from a slightly elevated frontal view like a flat paper-theatre backdrop; keep the entire lower foreground strip and the entire left half clear and unobstructed as a stage floor of warm paving stones. Strictly no dragons, no people.
```

**3c. `ausfluege/krone-horst` – „Am alten Horst“** (Wolkenkamm, am Ende der Klamm). Referenz: `ausfluege/wolkenkamm-horst.webp` (Ort, bisheriges Ersatzbild).

```text
A hand-coloured pen drawing like a naturalist's study, filling the whole image from edge to edge, 3:2 horizontal landscape composition: firm, lively line work in warm brown ink with fine parallel hatching in the shadows, washed over with transparent watercolour in natural colours so that the ink lines show through everywhere, on cream paper that is left open for the lights. Everything is washed in clear, light watercolour colours – bright and airy with the paper showing through, no dark heavy areas, no opaque paint, no smooth digital shading, no painted light effects, no white borders, no frame and no text. Match the exact pen-and-watercolour style of the attached reference images. Subject: An ancient, abandoned dragon eyrie of stacked branches and stones on a high rocky ledge at the end of a narrow gorge, in evening light. In the RIGHT half, set into the rock beside the nest, a dusty amber tablet with small stars engraved in a ring, no letters. Beyond the ledge a wide view west over a sea of clouds, with faint misty islands far on the horizon. Seen from a slightly elevated frontal view like a flat paper-theatre backdrop; keep the entire lower foreground strip and the entire left half clear and unobstructed as a stage floor of pale rock. Strictly no dragons, no people, no birds.
```

Beobachtung: Zeile „Ausklänge nach den Proben (K9)“ in `raeume-und-bilder.md` schließen; „Ausklang nach Proben mitten in einer Kette“ (`drachenleben-und-abenteuer.md`) nennt dann keine Ersatzbilder mehr.

### 4. `ausfluege/glocke-sichtung-ruhe` – Burghof im Nebel, Mauer leer (K10)

Fassung von `glocke-sichtung` nach Grauschwinges Ruhe (`packages/kern/src/spiel/daten/abenteuerketten/stumme-glocke.ts`, `bild: 'glocke-sichtung-ruhe'`). Referenz: `packages/app/src/raeume/bilder/ausfluege/glocke-sichtung.webp` (Bildaufbau, Ort; als Bearbeitung des Bildes, damit alles außer der Mauer gleich bleibt). Lage: `ganz-links` (das Vorbild steht auf `nah-links`; ohne den Fahlen gibt die Mauer den Platz frei – am Kontaktbogen entscheiden).

```text
Edit the attached picture and keep its exact pen-and-watercolour technique, composition, viewpoint, buildings, colours and light. Only change this: the large pale skeletal dragon on the broken wall is gone completely; the wall is empty, and a few blackbirds sit on top of it. Thin morning mist lies over the cobblestones of the castle courtyard. Keep the entire lower foreground strip and the left half clear as a stage floor. No dragons, no people, no text, no frame.
```

### 5. `ausfluege/glocke-mittag-ruhe` – Glocke zur Mittagsstunde, Mauer mit Amseln (L6)

Fassung von `glocke-mittag` nach Grauschwinges Ruhe (`stumme-glocke.ts`, `bild: 'glocke-mittag-ruhe'`). Referenz: `packages/app/src/raeume/bilder/ausfluege/glocke-mittag.webp` (als Bearbeitung). Lage: wie das Vorbild `nah-links`, falls der Glockenrahmen die Bildmitte füllt; sonst `ganz-links`.

```text
Edit the attached picture and keep its exact pen-and-watercolour technique, composition, viewpoint, bell, hoarfrost, buildings, colours and midday light. Only change this: the small pale skeletal dragon on the wall behind the archway is gone completely; the wall is empty, and a few blackbirds sit on top of it. Keep the lower foreground strip clear as a stage floor. No dragons, no people, no text, no frame.
```

Beobachtungen: Zeilen „Bildfassung `glocke-sichtung-ruhe`“ und „Bildfassung `glocke-mittag-ruhe`“ in `raeume-und-bilder.md` schließen.
