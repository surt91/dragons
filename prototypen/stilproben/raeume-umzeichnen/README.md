# Probe: Raumbilder umzeichnen oder neu generieren?

Frage: Sollen die Raumbilder der App für den gewählten Stil ([ADR 0015](../../../design/entscheidungen/0015-optik-papiertheater-in-kolorierter-federzeichnung.md), `papier-federaquarell`) aus den vorhandenen Bildern **umgezeichnet** (Bildbearbeitung) oder **neu generiert** werden?

**Antwort: umzeichnen – für alle vier Bildarten.** Umgezeichnete Hintergründe liegen nach einem affinen Ausgleich („Richten“) im Median 0–1 px neben der Vorlage; Anker, Flächen und Schatten-Ebenen der App gelten weiter. Neu generierte Bilder treffen den Stil nicht besser, haben einen anderen Aufbau und verlangen alle Raumdaten neu. Der Stil-Satz der Papierbühne (`Stil.szene`) taugt dafür aber nur bei Innenräumen; Außenbilder und Sprites brauchen eigene Sätze (unten).

Stand 2026-11-13. Modell: Qwen-Image 2.1 Turbo über ComfyUI, 76 Bilder (54 umgezeichnete Hintergründe, 12 neu generierte, 10 Sprites), 4–28 s je Bild (GPU geteilt). Alles lässt sich mit `umzeichnen.py` nachstellen; Prompt und Seed stehen als JSON neben jedem Bild.

## Empfehlung je Bildart

| Bildart | Empfehlung | Prompt-Fassung | Ausbeute (brauchbar / erzeugt) | Deckung nach dem Richten |
|---|---|---|---|---|
| Innenraum (Labor 2) | umzeichnen | `a` (wie die Box: `UMZEICHNEN` + `Stil.szene`) | 6 / 6 | Median 0–1,4 px; 77–84 % der Ausschnitte ≤ 3 px |
| Übersicht (Hof, Sommer) | umzeichnen | `c` (nur Druckbild, Farben benannt) | 5 / 6 | Median 0 px; 99–100 % ≤ 3 px |
| Stadt (Panorama) | umzeichnen | `c` | 5 / 6 | Median 0–1 px; 95–100 % ≤ 3 px |
| Außenraum (Händlerhof, Panorama) | umzeichnen, mehr Seeds einplanen | `c` | 3 / 6 (+ 1 / 1 mit aufgehellter Vorlage) | Median 1–2 px; 71–86 % ≤ 3 px |
| Sprite (Stall der Übersicht, Messstand) | umzeichnen auf Unterlage, Alpha der Vorlage übernehmen | `objekt` (`Stil.objekt`) | 2 / 4 (IoU ≥ 0,96) | Silhouette IoU 0,96–0,99 |

„Brauchbar“ heißt: Stil getroffen (angesehen) und nach dem Richten deckungsgleich. Die Stichprobe ist klein (ein Motiv je Bildart, 4–7 Seeds); die Ausbeuten sind Anhaltswerte.

## Motive

| Kennung | Bild der App | Raumdaten |
|---|---|---|
| `uebersicht` | `hof/hof-sommer` (1600 × 900) | `daten/hof.ts`: 26 Anker, 2 Flächen |
| `stadt` | `stadt/stadt` (2607 × 900) | `daten/stadt.ts`: 13 Anker, 7 Flächen |
| `haendlerhof` | `haendlerhof/haendlerhof` (2607 × 900) | `daten/haendlerhof.ts`: 5 Anker, 2 Flächen |
| `labor` | `labor/labor-2` (1600 × 900) | `daten/labor.ts`, `LABOR_2`: 13 Anker, 3 Flächen |
| `sprite-stall` | `hof/stall-2` (430 × 460, RGBA) mit `hof/stall-2-schatten` | Manifest: `fuss`, `stand`, `schattenVersatz` |
| `sprite-messstand` | `labor/messstand` (299 × 460, RGBA) | Manifest |

Die Übersicht der App ist der Hof; als weiterer Außenraum dient der Händlerhof.

## Bögen

- [`bogen-uebersicht.webp`](bogen-uebersicht.webp), [`bogen-stadt.webp`](bogen-stadt.webp), [`bogen-haendlerhof.webp`](bogen-haendlerhof.webp), [`bogen-labor.webp`](bogen-labor.webp): Original · bestes Ergebnis gerichtet · Überlagerung roh und gerichtet (Kanten: rot nur Original, blau nur Ergebnis) · beide je 50 % · Anker und Flächen der App · zweiter Seed · Nieten · neu generiert.
- [`anker-<motiv>.webp`](anker-uebersicht.webp): Anker (rot, mit gemessenem Versatz und Güte) und Flächen (gelb) auf dem gerichteten Ergebnis in voller Größe.
- [`bogen-sprite-stall.webp`](bogen-sprite-stall.webp), [`bogen-sprite-messstand.webp`](bogen-sprite-messstand.webp): Original · je Fassung und Seed das umgezeichnete Blatt und das Ergebnis mit dem Alpha der Vorlage.
- [`probeszene-uebersicht.webp`](probeszene-uebersicht.webp): umgezeichneter Stall mit Alpha und Schatten-Ebene der App auf der umgezeichneten Übersicht, am Anker `stall-2`.
- `bilder/`: Ergebnisse in Bühnengröße (WebP) mit JSON; `…-gerichtet.webp` = bestes Ergebnis je Motiv nach dem Ausgleich; `…-blatt.webp` = Sprite samt Unterlage. `messwerte.json`: alle Messwerte.

## Messverfahren

Alle Maße in Bühnenpixeln (Ergebnis auf die Größe der Vorlage gestreckt, nicht zugeschnitten).

- **Kanten:** Graubild mit σ = 3 geglättet (unterdrückt Schraffur), die stärksten 10 % der Gradienten sind Kanten. Maß: Anteil der Original-Kanten, die im Ergebnis innerhalb von 3 px wiederkehren. Vergleichswert „Zufall“: dasselbe gegen das verschobene, gestürzte Kantenbild (0,16–0,32).
- **Versatzfeld:** Raster alle 100 px; je Ausschnitt (120 × 90 px) die beste Lage im Ergebnis per normierter Kreuzkorrelation der Kantenstärke, Suche ±60 px. Das strukturärmste Viertel der Ausschnitte (Himmel, Wiese) zählt nicht mit; Güte ≥ 0,4 gilt als wiedergefunden.
- **Richten:** affine Abbildung aus den wiedergefundenen Ausschnitten (kleinste Quadrate, Ausreißer zweimal aussortiert), Ergebnis damit auf die Vorlage gelegt; fehlende Ränder gespiegelt ergänzt. Danach dasselbe Versatzfeld mit Suche ±15 px.
- **Anker:** derselbe Ausschnitt-Vergleich an jedem Anker der App (wie `werkzeuge/raeume/anker.py nachfuehren`, aber auf der Kantenstärke, weil sich die Helligkeit stark ändert).
- **Sprite:** Silhouette des umgezeichneten Blatts (Abweichung von der Unterlage) gegen das Alpha der Vorlage: IoU, Anteil „Figur außerhalb des Alphas“ (ginge beim Übernehmen verloren), Anteil „Unterlage im Randband“ (6 px innen an der Silhouette; dort sähe man Unterlage statt Figur).
- **Stil (grob):** mittlere Helligkeit und Sättigung, Anteil dunkler Pixel (V < 80). Die Stiltreue selbst ist angesehen, nicht gemessen.

Grenzen der Messung: An langen waagrechten Kanten (Tischkante im Labor) ist der Versatz längs der Kante unbestimmt; dort meldet die Ankermessung ±15 px in x bei 0–1 px in y. Sich wiederholende Muster (Bücher, Dielen, Teppich) geben Fehltreffer, deshalb ist das 90-%-Quantil schlechter als der Augenschein.

## Messwerte: Hintergründe

Jeweils die brauchbaren Seeds der empfohlenen Fassung. „roh“ = nur gestreckt, „gerichtet“ = nach dem Ausgleich.

| Motiv, Fassung, Seeds | Kanten ±3 px roh (Zufall) | Versatz roh: Median / 90 % | Maßstab des Ausgleichs (x, y) | Kanten ±3 px gerichtet | Versatz gerichtet: Median / 90 % | Anteil ≤ 3 px |
|---|---|---|---|---|---|---|
| Übersicht `c`, 3–7 | 0,69–0,78 (0,22) | 2,2–3,6 / 4,1–6,1 px | 0,997–1,000 · 0,989–0,998 | 0,74–0,82 | 0 / 0,1–1,0 px | 99–100 % |
| Stadt `c`, 3–7 | 0,51–0,78 (0,28) | 4,1–14,1 / 9,5–25,7 px | 0,981–0,994 · 0,996–1,012 | 0,83–0,90 | 0–1,0 / 1,0–2,1 px | 95–100 % |
| Händlerhof `c`, 5, 6; `ch`, 3 | 0,46–0,63 (0,22) | 10,0–17,0 / 22,0–41,2 px | 0,979–0,988 · 0,997–1,012 | 0,78–0,82 | 1,0–2,0 / 6,0–12,0 px | 71–86 % |
| Händlerhof `c`, 3, 4, 7 (ungleichmäßig verzogen) | 0,36–0,47 | 24,7–25,9 / 32,6–59,0 px | 0,968–0,979 · 1,004–1,025 | 0,73–0,75 | 1,4–5,0 / 7,1–15,0 px | 22–69 % |
| Labor `a`, 2–5; `ah`, 2, 3 | 0,71–0,80 (0,17) | 3,0–5,7 / 8,1–46,2 px | 0,994–0,998 · 0,985–1,005 | 0,77–0,83 | 0–1,4 / 4,0–12,6 px | 77–84 % |
| zum Vergleich: neu generiert (alle 12) | 0,24–0,45 (0,17–0,28) | – | – | – | – | – |

Stilkennzahlen (Original → brauchbare Ergebnisse): Labor Helligkeit 87 → 172–196, dunkle Pixel 56 % → 2–14 %; Übersicht 106 → 191–207, 34 % → 2–6 %; Stadt 147 → 191–209, 26 % → 3–7 %; Händlerhof 159 → 204–216, 10 % → 4–6 %.

### Anker, Flächen, Masken

Geprüft am besten Ergebnis je Motiv, gerichtet ([`anker-<motiv>.webp`](anker-labor.webp)). Die vier Varianten haben keine Prioritätsmasken (`masken: []`); geprüft sind Anker und Flächen.

| Motiv (Bild) | Anker | gemessen | angesehen |
|---|---|---|---|
| Übersicht (`c-s6`) | `stall-2`, `labor-2`, `kontor-1`, `frei-2` | roh (−1, +2…3), gerichtet (0…1, 0); Güte 0,76–0,83 | Standlinien der Gebäude liegen auf den Bauplätzen, Fläche `tor` auf dem Weg, `sonnenwiese` auf der Wiese |
| Übersicht, alle 26 | – | gerichtet 24 von 26 höchstens 1 px; `ausbau-stall` (Güte 0,26) und `ausbau-labor` (−13, −13; Wiese ohne Struktur) unsicher | Bauschilder stehen neben den Plätzen |
| Stadt (`c-s5`) | `haendler`, `bewerber-3`, `plakat-2` | roh (0, +5), (−4, +5), (−8, +5); gerichtet (−1, 0), (0, 0), (−1, 0); Güte 0,68–0,87 | Plakate auf dem Brett, Bewerber auf der Veranda, alle 7 Flächen auf ihren Gebäuden |
| Stadt, alle 13 | – | gerichtet höchstens 1 px | – |
| Händlerhof (`ch-s3`) | `platz-1`, `platz-2`, `haendlerin` | roh (+2, +13), (−3, +12), unsicher; gerichtet (−1, 0), (0, 0), (+1, 0; Güte 0,36) | Fläche `scheune` deckt die Scheune; die Plätze liegen auf strukturlosem Boden und sind unkritisch |
| Labor (`ah-s3`) | `messstand`, `tieraerztin`, `pigmentprisma` | gerichtet (0, +1), (0, +1), (±15, −1: Tischkante, x unbestimmt) | Geräte-Rahmen stehen auf der Tischplatte, Flächen `regal` und `geraete` decken Regal und Tafel |
| Labor, Tisch direkt | Hinterkante der Platte, Enden des linken Tischs | y 465 → 463; x 108 → 108 und 720 → 720 | – |

Ohne Richten wären die Anker in der Stadt 5–8 px und im Händlerhof 12–13 px daneben; die Übersicht und das Labor liegen auch roh bei 2–6 px.

## Messwerte: Sprites

Vorlage 2-fach vergrößert auf grauer Unterlage (1024 × 1024), umgezeichnet, zurückskaliert, **Alpha der Vorlage übernommen**. Das Modell ersetzt die graue Unterlage von sich aus durch cremefarbenes Papier.

| Sprite, Fassung, Seed | IoU | Figur außerhalb des Alphas | Unterlage im Randband | Urteil |
|---|---|---|---|---|
| Stall `objekt` s3 | 0,986 | 0,0 % | 3 % | gut |
| Stall `objekt` s2 | 0,936 | 0,7 % | 47 % | Niete: Figur geschrumpft, heller Saum |
| Stall `objekt-b` s3 | 0,979 | 0,0 % | 7 % | deckungsgleich, aber blass |
| Stall `objekt-b` s2 | 0,962 | 1,0 % | 23 % | Saum |
| Stall `a` (Szenen-Satz) s2, s3 | 0,905–0,912 | 6–7 % | 3–26 % | Niete: weißer Schnittrand und gemalter Schatten |
| Messstand `objekt` s3 | 0,961 | 0,6 % | 4 % | gut |
| Messstand `objekt` s2 | 0,854 | 9,2 % | 15 % | Niete: verschoben, Teile abgeschnitten |
| Messstand `objekt-b` s3 | 0,965 | 0,1 % | 11 % | fast farblos, leichter Saum |
| Messstand `objekt-b` s2 | 0,876 | 6,1 % | 18 % | Niete |

- Bleibt die Silhouette (IoU ≥ 0,96, Randband ≤ 5 %), lässt sich das Alpha der Vorlage sauber übernehmen; `fuss`, `stand`, `schwerpunkt` und die Schatten-Ebene gelten weiter. Auf der Übersicht eingesetzt ([`probeszene-uebersicht.webp`](probeszene-uebersicht.webp)): kein weißer Rand, Schatten-Ebene passt.
- Seed 2 verschob oder schrumpfte beide Sprites, Seed 3 hielt beide. Zwei Seeds sind zu wenig für eine Ausbeute.
- `Stil.objekt` hält die Farbe; der reine Druckbild-Satz (`objekt-b`) macht Sprites blass bis einfarbig.

## Befunde

1. **Innenräume gelingen mit dem Satz der Box.** Alle sechs Labor-Bilder sind hell, zart getönt, mit brauner Linie und Schraffur, ohne weiße Ränder; Seed 2 ist fleckiger (Wand) und dunkler (14 % dunkle Pixel) als die übrigen. Die warmen Lichtkegel des Originals verschwinden.
2. **Außenbilder scheitern am Satz der Papierbühne.** `Stil.szene` beschreibt eine Bühne aus Bogen und Kulissen; bei Außenbildern zeichnet das Modell sie wörtlich: einen Papierbogen mit Rand und Schatten (Übersicht s4, s5; Händlerhof s3–s5: Bühne verkleinert, bis 54 px verschoben), Kulissenschatten hinter jedem Haus und cremefarbenen Himmel (Stadt s4, s5; s3 ist sauber, aber um 4,6 % gestaucht). „same room“ machte aus den Bauplätzen der Übersicht Zimmer mit Möbeln (s3) oder umzäunte Flächen (s5). Übersicht und Händlerhof: 0 von 4 brauchbar.
3. **Nur das Druckbild, Farben benannt (`c`), löst das.** Ohne die Sätze zur Bühne bleiben Aufbau und Ausschnitt erhalten. „pale, restrained washes“ allein (`b`) ergab fast farblose Federzeichnungen (Sättigung 27–43 statt 50–79); erst benannte Farben („meadows in fresh light green …“) bringen die Lasuren. Die Farbstärke schwankt zwischen Seeds (Übersicht s7 blasser als s6); in der Stadt wurde die rote Scheune bei s7 braun.
4. **Benannte Farben ziehen Inhalte.** Im Labor malte `c` Bäume und Himmel in die Fenster. Für Innenräume deshalb `a`.
5. **Nieten „Original mit Flecken“ hängen am Seed, nicht am Text.** Seed 2 gab bei Übersicht, Stadt und Händlerhof in allen Fassungen das nachgeschärfte Original zurück (dunkle Pixel 26–32 %, gute Außenbilder ≤ 9 %). Die Vorlage vorher aufzuhellen und zu entsättigen (`…h`) änderte daran nichts. Diese Nieten sind deckungsgleich und fallen in der Kantenmessung nicht auf; der Anteil dunkler Pixel (≥ 20 %) erkennt sie.
6. **Das Modell staucht leicht, aber gleichmäßig.** Besonders die Panoramen kommen 1–2 % schmaler zurück (bis 26 px am Rand). Ein affiner Ausgleich nimmt das heraus; danach liegen Übersicht und Stadt praktisch pixelgenau. Der Händlerhof verzieht sich bei der Hälfte der Seeds ungleichmäßig (Scheune und Zaun wandern verschieden); dort hilft nur ein anderer Seed.
7. **Ränder:** Nach dem Richten fehlt am Rand ein Streifen von wenigen Pixeln (Händlerhof unten 9 px); er wird gespiegelt ergänzt. Einzelne Ergebnisse hellen zu den Ecken hin auf (Vignette; Händlerhof `c-s5`, `c-s7`, Übersicht `c-s3` oben links).
8. **Kein weißer Rand um Gebäude.** Das bekannte Risiko trat nur mit dem Szenen-Satz auf (Sprite `a`, Stadt `a`). Mit `c` (Hintergrund) und `objekt` (Sprite, Alpha der Vorlage) zeigt die Probeszene keinen Rand.
9. **Gemalte Schatten bleiben.** Die Schlagschatten des Originals (Anschlagbrett und Zaun in der Stadt, Bäume der Übersicht) zeichnet das Modell als Schraffur nach. Das sind Schatten fester Dinge im Hintergrund; Figuren und Drachen sind in keinem der Bilder.

## Neu generieren im Vergleich

Je zwei Seeds für Übersicht, Stadt und Labor, Text der Raum-Pipeline (Kamera aus `bausteine.KAMERA`, Inhalt aus `katalog.py` bzw. dem Spike).

- **Mit `Stil.szene` (so, wie `werkzeuge/stile/README.md` die Übernahme vorsieht): 6 von 6 unbrauchbar.** Das Modell malt ein Papiermodell von außen: schräg stehender Bogen auf weißem Grund, Seitenwände als Kulissen, weißer Rand rundum. „No white background around the stage“ wirkt nicht.
- **Nur mit dem Druckbild (`--druck`): Stil getroffen**, aber kräftiger gefärbt als die Umzeichnungen (Sättigung Übersicht 134–136 gegen 50–75), mit Vignette an den Rändern. Inhaltlich weicht jedes Bild ab: Übersicht mit vier statt sechs Bauplätzen, Labor mit Schranktischen bzw. anderem Blickwinkel, Stadt mit anderen Häusern.
- **Folge für die Raumdaten:** Kein Anker passt mehr (Kanten ±3 px 0,24–0,45, Zufall 0,17–0,28). Neu zu setzen wären je Hintergrund: alle Anker (in den sechs gezählten Datendateien 130, dazu Kontor und Stall), Flächen, Weltmaßstab (jeder Hintergrund muss in seinem Maßstab gemalt sein), die Türmessung der Ställe (`anker.py tueren`, `layout.STALL_FRONT_GEMESSEN`), die In-situ-Ausschnitte des Labors (8 Ebenenpaare), der Flicken des Anschlagbretts (`app_liefern.FLICKEN`), die Jahreszeiten der Übersicht (vier deckungsgleiche Bilder) samt Fensterausblick im Kontor, die Ausbauketten (Stufe 1 → 2 → 3 als Bearbeitung), Proportionen über Blockout-Skizzen (Box, Ställe, Händlerhof), danach `pruefen.py` (Überlappungen) und die Tests in `packages/app/test/raeume.test.ts`. Sprites bräuchten neue `fuss`-Werte, neue Schatten-Ebenen und neue Ankerbreiten.

## Empfohlener Ablauf

1. **Vorlage:** Bild der App als PNG in Arbeitsgröße (1664 × 928, Panorama 2688 × 928); Sprites 2-fach vergrößert mittig auf einfarbiger Unterlage (1024 × 1024).
2. **Umzeichnen** mit 4–6 Seeds ab Seed 3 (Seed 1 und 2 gaben Nieten): Innenräume Fassung `a`, Außenbilder und Übersicht Fassung `c`, Sprites Fassung `objekt`.
3. **Nieten aussortieren:** dunkle Pixel ≥ 20 % (Original mit Flecken); Maßstab des Ausgleichs weiter als 3 % von 1 (Bühne verkleinert); bei Sprites IoU < 0,96 oder Unterlage im Randband > 5 %. Den Rest ansehen: Papierrand, Kulissenschatten, fremde Inhalte (Möbel, Zäune, Bäume im Fenster), Farbdrift.
4. **Richten:** affinen Ausgleich auf das gewählte Bild anwenden (`umzeichnen.py richten`), Rest prüfen (Median ≤ 2 px, mindestens 70 % der Ausschnitte ≤ 3 px), Anker-Bild ansehen.
5. **Sprites:** Alpha der Vorlage übernehmen; Manifest-Werte und Schatten-Ebenen bleiben.
6. **Liefern** unter demselben Schlüssel; Raumdaten bleiben unverändert. `pruefen.py` und die Tests laufen lassen.

Varianten eines Raums (Jahreszeiten der Übersicht, Ausbaustufen) einzeln umzeichnen und jede auf ihre eigene Vorlage richten: Dann sind sie untereinander so deckungsgleich wie die Vorlagen. Das ist abgeleitet, nicht erprobt.

## Prompts

Vollständig über `umzeichnen.py liste`. Kern:

- **`a` – funktioniert für Innenräume, versagt außen:** `proben.UMZEICHNEN` mit `Stil.szene`: „Redraw this picture in a completely different technique. A 19th-century paper toy theatre seen exactly from the front … Keep exactly the same room, composition, viewpoint, objects and proportions as in the picture; only the technique changes.“
- **`c` – funktioniert für Übersicht, Stadt, Außenraum:** „Redraw this picture in a completely different technique. A hand-coloured pen drawing like a naturalist's study, filling the whole image from edge to edge: firm, lively line work in warm brown ink with fine parallel hatching in the shadows, washed over with transparent watercolour in natural colours so that the ink lines show through everywhere, on cream paper that is left open for the lights. Everything is washed in clear, light watercolour colours – meadows in fresh light green, trees in soft greens, earth and paths in warm ochre, roofs, walls and wood in their natural colours, the sky a very pale blue wash – bright and airy with the paper showing through, no dark areas, no opaque paint, no smooth digital shading, no painted light effects, no white borders or white outlines around anything. Keep exactly the same scene, composition, viewpoint, objects and proportions as in the picture, every object stays at exactly the same place and size; only the technique changes.“
- **`b` – versagt (farblos):** wie `c`, aber statt der benannten Farben „Everything is tinted in pale, restrained washes: bright, light and airy“.
- **`objekt` – funktioniert für Sprites:** „Redraw this picture in a completely different technique. “ + `Stil.objekt` + „ Keep exactly the same object, outline, silhouette, viewpoint, details and proportions as in the picture, at exactly the same place and size, on the same plain background; only the technique changes.“
- **`objekt-b` – versagt (blass):** dasselbe mit dem reinen Druckbild statt `Stil.objekt`.
- **Aufgehellte Vorlage (`ah`, `bh`, `ch`) – ohne Wirkung auf Nieten;** im Händlerhof gab `ch-s3` das gleichmäßigste Ergebnis (ein Bild, kein Beleg).
- **Neu mit `Stil.szene` – versagt (Papiermodell auf weißem Grund);** neu mit Druckbild + Kamera + Inhalt trifft den Stil.

## Vorschläge für die Werkzeuge (hier nicht umgesetzt)

- `werkzeuge/stile/stile.py`: Der Stil braucht neben `szene` einen Satz **ohne Bühne** für Übersicht, Straße und Außenräume (das Druckbild `bogen` als eigener Baustein, Farben benannt) – für Bearbeitungen und für Neu-Prompts. Die Darstellung `uebersicht` (aufgestellte Kulissen) widerspricht der App, die Gebäude als Sprites setzt.
- `werkzeuge/stile/proben.py`: `UMZEICHNEN` sagt „same room“; für Außenbilder „scene“, für Sprites „object, outline, silhouette“.
- `werkzeuge/stile/README.md`, Abschnitt „Einen Stil in die Pipelines übernehmen“: `STIL` → `szene` gilt nur für Innenräume.
- `werkzeuge/raeume/`: Richten (affiner Ausgleich) und die beiden Nieten-Kennzahlen (dunkle Pixel, Maßstab) als Schritt zwischen Erzeugen und Aufbereiten; der vorhandene Nieten-Filter (Anteil geänderter Pixel) erkennt die Flecken-Nieten nicht sicher, weil sie sich stark vom Original unterscheiden.

## Nicht geprüft

- Die übrigen Räume: Stall (Türöffnungen, Boxtür-Pose mit `tuerAusschnitt`), Bruthaus, Kontor, Boxansichten Nest und Wiese, Labor 1 und 3, die Jahreszeiten der Übersicht.
- In-situ-Ausschnitte des Labors, Figuren, Porträts, Flammen, Thermometer, Aushänge, UI-Texturen.
- Sprites, deren Silhouette sich verschiebt, per Ausgleich zu retten; Alpha direkt vom Modell (RGBA-Ausgabe einer Bearbeitung).
- Das Ergebnis in der laufenden App (nur zusammengesetzt in `probeszene-uebersicht.webp`), auch nicht mit Papierdrachen und Figuren davor.
- Das Basismodell statt Turbo; mehr als 2 Seeds je Sprite, mehr als 6 je Hintergrund.
- Ob die Farbstärke der Räume zueinander passt (Labor aus `a` ist bräunlicher als die Außenbilder aus `c`).

## Dateien

| Datei | Zweck |
|---|---|
| `umzeichnen.py` | Motive, Prompt-Fassungen, Erzeugen (`erzeugen`, `neu`), `richten`, `messen`, `boegen`, `probeszene`, `liste` |
| `messwerte.json` | Messwerte aller 76 Bilder (auch der neun deckungsgleichen Flecken-Nieten, deren Bild nicht abgelegt ist; ihr JSON liegt in `bilder/`) |
| `bilder/` | Ergebnisse (WebP + JSON). Im Repo liegen nur die besten je Motiv (`…-gerichtet.webp`); die übrigen lassen sich mit `umzeichnen.py` über Prompt und Seed neu erzeugen |
| `bogen-*.webp`, `anker-*.webp`, `probeszene-uebersicht.webp` | Vergleichsbögen |
| `roh/` | Rohbilder und Vorlagen in Arbeitsgröße, nicht versioniert (`.gitignore`) |

`messen` schreibt `messwerte.json` aus den Bildern in `bilder/` neu; die Einträge der nicht abgelegten Nieten entfallen dann, bis sie per Seed wieder erzeugt sind.
