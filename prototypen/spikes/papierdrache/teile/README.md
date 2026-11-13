# Teilesätze des Spikes „Papierdrache“

Umgezeichnete Fassungen der Teilebibliothek (`packages/darstellung/assets/teile/`), erzeugt mit [`teile_umzeichnen.py`](../teile_umzeichnen.py). Alle Teile sind Graustufe + Alpha, gleich groß wie das Original und mit unverändertem Alphakanal; Maße und Metadaten der Bibliothek gelten weiter.

| Ordner | Inhalt |
|---|---|
| `federaquarell/` | erster Satz im Druckbild 5c (19 Teile, ohne Ei): Linien dünn und bleistiftgrau, kaum Schraffur |
| `federzeichnung/` | **neuer Satz, 2026-11-13** (20 Teile, mit Ei): Tuschezeichnung mit kräftiger Kontur und sichtbarer Schraffur |
| `vergleich/` | Vergleichsbilder beider Sätze (links bzw. oben `federaquarell`, rechts bzw. unten `federzeichnung`) |

Ansehen auf der Bühne: `?teile=teile/federzeichnung` (das Ei kommt dabei aus dem Paket).

**Geliefert am 2026-11-13 (Arbeitspaket 2):** Die 19 Drachen-Teile aus `federaquarell/` und `ei.png` aus `federzeichnung/` liegen jetzt in `packages/darstellung/assets/teile/` (Pixel unverändert, verlustfrei neu kodiert; Herkunft je Teil als `.json` daneben). Die gemalten Originale, aus denen `teile_umzeichnen.py` umzeichnet, liegen in `packages/darstellung/assets/teile-gemalt/`. Abnahmebilder: [`../aufnahmen/teile-ap2/`](../aufnahmen/teile-ap2/index.html).

## Verfahren für `federzeichnung`

```bash
python3 -I prototypen/spikes/papierdrache/teile_umzeichnen.py federzeichnung federzeichnung
```

Alle Werte sind Voreinstellungen: Seed 2, Turbo, Arbeitsbild mit 1344 Bildpunkten an der längeren Seite, `--dichte=0.5 --papier=0.03 --schwelle=0.06 --gamma=1 --breite=0 --rand=0.008`. Je Teil stehen Prompt, Seed und Parameter in der `.json` daneben. Das Rohbild des Modells liegt im Temp-Ordner; wer nur die Nachbearbeitung ändert, zeichnet nicht neu (`--neu` ohne `--frisch`).

### 1. Zeichnen (Qwen-Image 2.1 Turbo, Bearbeitung mit dem Teil als Vorlage)

Prompt (`EIGENE["federzeichnung"]` im Skript):

> Redraw this grayscale picture as a bold pen-and-ink drawing on white paper, drawn with a thick reed pen. Heavy, thick dark ink outlines around every form. Shadows only as a few coarse, widely spaced parallel hatching strokes, each stroke clearly separate; most of the surface is left as blank white paper. No grey tones, no soft shading, no gradients, no pencil, no wash, no fine detail lines: only thick dark ink lines on white paper, completely flat like a part of a jointed paper puppet, without any white border. Keep exactly the same shape, silhouette, position, size and proportions as in the picture, every scale, plate and detail stays where it is; only the technique changes. The background stays plain light grey.

Zusätze je Teil (`ZUSATZ`):

- **Ei:** „The egg is smooth: draw only its outline and a narrow band of light, open hatching along the lower right edge; at least three quarters of the egg, including the whole upper left, stay blank white paper.“
- **Flügelhaut:** „This is a piece of wing skin stretched between the wing fingers: shade the skin with long, light parallel hatching strokes running alongside each finger, fading out towards the middle of each panel.“

Die Kacheltexturen (`koerper`, `koerper-gepanzert`, `glied`) gehen waagrecht um 64 Bildpunkte je Seite periodisch erweitert an das Modell.

### 2. Nachbearbeitung

1. **Zugelaufene Schraffur lichten** (`daempfen`, im Rohbild): Wo die mittlere Dunkelheit der Umgebung (Gauß, 36 Bildpunkte) über `dichte` = 0,5 liegt, werden die Striche aufgehellt, bis das Mittel 0,5 erreicht. Konturen (5 bis 15 Bildpunkte breit) sind ausgenommen.
2. **Auf das Papierweiß beziehen** (`tinte`): Papierweiß je Stelle ist der hellste Wert der Umgebung (3 % der längeren Seite). Dunkelheit unter 0,06 gilt als Papier. Feste Abbildung Papier → 245, Tinte → 10, keine Perzentil-Streckung: Blankes Papier ist in jedem Teil gleich hell.
3. **Kontur bis zur Alphakante:** In einem Streifen von höchstens 6 Bildpunkten an der Kante wandert die Dunkelheit nach außen. Außerhalb der Silhouette setzen sich die Randwerte fort.
4. **Grundton** (`GRUNDTON`, nur Ei: 0,12): siehe „Ei“.
5. **Kachelnaht** (`ueberblenden`): Die Umgebung der Naht liegt durch die Erweiterung zweimal gezeichnet vor; über ±16 Bildpunkte wird von der einen in die andere Fassung überblendet.
6. **Alpha** kommt unverändert vom Original.

## Ei

Der Zeichenplan (`packages/darstellung/src/ei/plan.ts`) legt über das Teil die Schalenfarbe, die prozedurale Zeichnung (Sprenkel, Streifen, Marmor; sie nutzt dieselbe Helligkeit wie die Schale) und ein Glanzlicht oben links. Daraus folgt für das Teil:

- Silhouette und Alpha unverändert (der deckende Bereich bestimmt die Abbildung in die Welt).
- Viel blankes Papier, oben links ganz frei; Schraffur nur am Schattenrand unten rechts. Sonst verschwindet die Zeichnung unter Tinte.
- Ein leichter Grundton (Dunkelheit 0,12, Helligkeit etwa 217 statt 245). Auf blankem Papier trägt die Lasur nur dünn auf: Ohne Grundton wurden ein ziegelrotes und ein dunkelviolettes Ei lachsrosa und graulila. Mit Grundton liegt die Schalenfarbe voll auf.

Geprüft mit sechs Eiern (alle vier Muster, helle und dunkle Schalen) über eine eigene Testseite außerhalb des Repos: `vergleich/ei.webp` (oben das bisherige gemalte Ei in der Papier-Einfärbung, unten das neue).

## Befund am fertigen Drachen

Bilder: `vergleich/glutdrache.webp`, `funkendrache.webp`, `lindwurm.webp`, `himmelsdrache.webp`, `wyvern.webp` (Bühne, 1200 × 675), `nah-kopf.webp` und `nah-leib.webp` (Glutdrache, direkt gerendert mit 5 Bildpunkten je Welt-Einheit), `teilebogen.webp` (alle Teile).

- **In der Nähe eine Federzeichnung:** braune Tintenkontur um jede Schuppe, Schraffur in Schuppen, Bauchplatten und am Kopf, klare Kontur um den Kopf.
- **In Box-Größe** (ein Teil ist dort auf rund ein Fünftel verkleinert) bleiben die Konturen als braune Linien lesbar, die Schraffur verschmilzt zu Ton. Der Drache wirkt klarer gezeichnet als mit `federaquarell`, der Unterschied ist aber kleiner als in der Nahaufnahme.
- **Nähte:** An der Kachelnaht des Leibs und an den Gelenken fiel nichts auf. Die Naht selbst zeigt im Teil einen schwachen Doppelstrich über etwa 30 Bildpunkte.
- **Deckung:** Alpha ist bei allen 20 Teilen identisch mit dem Original. Die Linien liegen auf den Formen der Vorlage (Köpfe mit Auge und Hornansatz als Überlagerung angesehen). Ein Maß für den Versatz gibt es nicht.
- **Seeds 2, 3 und 4** gaben fast dieselben Zeichnungen, keine Niete.

### Schlechter als `federaquarell` oder offen

- **Köpfe werden dunkler.** Dichte Schraffur an Kiefer, Stirn und Ohrflossen wird verkleinert zu Tintenbraun, am stärksten beim Lindwurm (`kopf-wurm`) und an den Ohrflossen des Funkendrachen. `--dichte` mildert das, hebt es nicht auf; unter 0,5 werden Pupillen blass.
- **Mähne und Quaste werden dunkel.** Beim Himmelsdrachen stehen die weißen Mähnenstücke jetzt als dunkel gestrichelte Büschel auf dem blassen Leib; die Haarlinien liegen verkleinert zu dicht.
- **Die Flügelhaut ist glatter.** Sie hat Schraffur an den Fingern, die Feldmitte ist leer; die feinen Adern des alten Satzes fehlen.
- **Stellenweise fehlt die Kontur,** wo das Modell die Form etwas größer zeichnet als die Silhouette (Schnauzenrücken von `kopf-himmel`).
- **Gelichtete Schwarzflächen** bleiben als grauer Ton stehen (unten am Stachel, an der Rückenplatte).
- **Fleck an der Wange** des Glutdrachen: Er ist in beiden Sätzen da und kommt vermutlich aus dem Shader (Zahnband), nicht aus dem Teil; nicht geprüft.
- Nicht geprüft: Jungtiere, Bewegung, Eier in kleiner Darstellung, Mischlinge, die Papier-Einfärbung auf echter Hardware.

## Was versagt hat

- **Erster Prompt mit feiner Schraffur** („bold … outlines drawn with a broad nib … clearly visible parallel hatching and cross-hatching“): schöne Zeichnungen, aber die dichte, feine Schraffur läuft verkleinert zu dunklen Flächen zusammen; Bauchplatten bekamen einen braunen Balken.
- **Sepia-Prompt** („dark sepia ink“): Das Modell tönt dann auch das Papier und schattiert wieder weich.
- **Linien nachträglich verbreitern und abdunkeln** (`--breite=1 --gamma=0.7`): macht die Teile schmutzig. Beides ist deshalb abgeschaltet; die Linienbreite kommt aus dem Prompt.
- **Kleineres Arbeitsbild** (`--lang=672`) für gröbere Striche: Die Striche wurden nicht breiter, die Zeichnung nur unschärfer.
- **Schraffurstriche und Schwarzflächen getrennt abschwächen:** traf auch die dünnen Schuppenlinien der Köpfe und machte Pupillen blass. Ersetzt durch die Obergrenze der mittleren Dunkelheit.
- **Weißen Saum an der Kante fluten:** füllte durch Lücken in der Kontur dünne Formen (Geweih) und setzte Balken an konturlose Kanten. Ersetzt durch die Ausbreitung nach außen.
- **Naht durch Spiegeln überblenden** (bisheriges `naht`): gibt bei Linien sichtbare Doppelbilder. Senkrechtes Kacheln von `glied` war ohnehin falsch: Der Renderer wiederholt nur die Schuppenscheibe `[v0, v1)`.

## Lasur im Shader

Der Shader ist nicht geändert. Probiert wurde mit einer Vite-Konfiguration außerhalb des Repos, die `lasur` beim Laden umschreibt:

- **Schwellen der Tinte (`0.28`, `0.44`) und der Exponent `0.72` sollten bleiben.** Mit Exponent 1,0 und auch mit späterem Einsatz der Tinte (`0.10`, `0.36`) verloren die verkleinerten Schuppenlinien ihr Braun und wurden blasse Farblinien. Der frühe Einsatz ist genau das, was die Kontur in Box-Größe trägt.
- Der Preis dafür sind die dunklen Köpfe (siehe oben). Das ließe sich nur je Teil lösen, nicht über die Schwellen.
