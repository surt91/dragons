# Maßstabs-Durchsicht der Räume (2026-11-13)

Auftrag: vor dem Umzeichnen jeden Raum in jeder Ausbaustufe am Menschen messen und festlegen, welche Räume neu aufgebaut werden ([Spieltest-Befund 7](../../../design/reviews/2026-11-13-spieltest-befunde.md#maßstab-der-räume), [Umsetzung, Arbeitspaket 4](../../../design/grafik/papiertheater-umsetzung.md#arbeitspaket-4-räume)). Richtwerte: Mensch 1,75 m, Tür 2 m, Strohballen kniehoch bis hüfthoch; Tore und Gatter passen für den größten Drachen.

## Verfahren

- **Bezug:** die Figuren der App in ihrer Höhe am Anker (Stall und Händlerhof 244 px, Labor 1 und 2 rund 380 px, Labor 3 rund 250 px, Stadt 165 bis 190 px). Räume ohne Menschen: Wandtäfelung (Kontor), Möbel und Drachenmaß (Box, Bruthaus), Kartenmaßstab mit Drachen (Übersicht).
- **Perspektive:** Menschen stehen meist vorn, Dinge an der Rückwand weiter hinten und damit kleiner gezeichnet. Verglichen wird deshalb mit einem Menschen *in der Tiefe des Gegenstands*: Pixel je Meter = (Menschenhöhe am Anker / 1,75 m) · (y − y_h) / (y_Anker − y_h), mit dem Horizont y_h. Der Horizont kommt aus zusammenlaufenden Bodenfugen oder Kanten; wo er sich nicht bestimmen lässt, stehen beide Grenzfälle da.
- **Größter Drache:** im Nahraum (Stall, Händlerhof) der aufrechte Wyvern mit 521 px Höhe (≈ 3,85 m neben einem Menschen von 244 px), der Glutdrache mit 488 px; in der Boxansicht 660 px.
- **Werkzeug:** `werkzeuge/raeume/massstab.py` (Messbogen mit Bezugsmenschen und Lineal, Horizont aus Bodenfugen).

## Ergebnis

| Raum | Gemessen | Urteil |
|---|---|---|
| **Stall 1–3** | Horizont y ≈ 270 (Fliesenfugen in Stall 3, Quartile 268–290; Stall 1 und 2 stammen aus derselben Skizze). Die Boxfront steht bei y ≈ 740, also 0,75-fach gegenüber den Menschen vorn bei y 886: Ein Mensch an der Wand wäre 184 px hoch. Daran gemessen: Halbtür 225 px ≈ 2,2 m, Türöffnung 590 px ≈ 5,8 m. Stall 1: Strohballen an der rechten Stirnwand je ≈ 100 px (≈ 1,0 m), gestapelt 235 px (≈ 2,3 m), so hoch wie der Mensch vorn. Stall 2 und 3 haben keine Ballen. | **Umzeichnen mit Korrektur.** Die Wand ist so gemalt, wie sie geplant war (Halbtür 1,6 m, Tür 4,3 m) – aber für Menschen, die an der Wand stehen, nicht im Gang davor. Korrektur: Personen-Anker an den Fuß der Stirnwand (y ≈ 742, weiter 244 px); dann misst die Halbtür ≈ 1,65 m, die Tür ≈ 4,3 m, ein Ballen ≈ 0,75 m. In Stall 1 die Ballen auf eine Lage kürzen (Flicken beim Umzeichnen). Drachen in der Notunterbringung vorn im Gang bleiben, wie sie sind: Vorn ist größer. |
| **Händlerhof** | Rieke 244 px bei y 868. Zaun und Scheune stehen bei y ≈ 600; die Malerei ist fast ohne Tiefenverkleinerung (Zaun und Tor treffen die Planwerte). Koppelzaun 165–245 px ≈ 1,2–1,8 m, steinerne Tränke ≈ 50 px (≈ 0,4 m), Heuballen ≈ 80 px. Die Drachen stehen vor dem Zaun und überragen ihn um das Doppelte. Scheunentor 440 × 340 px ≈ 3,2 m hoch; der aufrechte Wyvern ist vorn 521 px hoch – er passt nur, wenn die Scheune deutlich weiter hinten steht, was das Bild nicht zeigt. | **Neu aufbauen.** Koppel mit Gatter in Drachenmaß (Gatteröffnung höher als der größte Drache, ≈ 4,5 m), Tränke und Heu in Drachenmaß, Scheunentor ≥ 4,5 m. Anker `platz-1` bis `platz-4` und die Flächen neu setzen. |
| **Stadt** | Menschen 165–190 px. Gesindebörse (Vordach ≈ 2 m, Banksitz ≈ 0,45 m), Feinmechaniker, Anschlagbrett und Verbandshaus (Tür ≈ 2 m) passen. Drachenhändler: Scheunenöffnung ≈ 175 × 255 px, je nach Tiefe 1,7–2,9 m hoch; Gehegezaun ≈ 1 m. Beide führen zum Händlerhof mit den Drachen. | **Teilneubau** des linken Abschnitts (Scheune und Gehege, x 0–735) in Drachenmaß, den Rest umzeichnen. Flächen `drachenhaendler` und `gehege` neu. |
| **Labor 1, 2** | Figuren 381/397 bzw. 369/384 px. Mit Tisch 0,95 m und Mensch 1,75 m ergibt sich eine stimmige Kamera (Horizont y ≈ 40–110, Kamera ≈ 3,5 m hoch; die Bodendielen geben y ≈ 110). Fenster ≈ 3,6 m, Brüstung ≈ 0,5 m: hoch, aber für eine Halle möglich. | **Umzeichnen.** |
| **Labor 3** | Figuren 243/254 px. Neben den Tischen (161 px, Fuß y 773) gibt es dafür keine mögliche Kamera: Der Horizont müsste unter dem Bild liegen, obwohl man auf die Tischplatten schaut. Mit 340/350 px passt es (Horizont y ≈ 110, Tisch 0,95 m), ebenso zum Weltmaßstab 0,6. | **Umzeichnen**, Figurhöhen in `LABOR_3` auf ≈ 340/350 px. Ein Datenfehler, kein Bildfehler. |
| **Kontor 1–3** | Keine Menschen. Wandtäfelung ≈ 255 px (0,9 m), daran Fenster ≈ 1,25 m, Brüstung ≈ 1,1 m, Schrank ≈ 2,3 m; Schreibtisch je nach Horizont 0,84–0,93 m; Truhe ≈ 0,6 m. | **Umzeichnen.** Zuchtbuch, Briefe und Bautisch für ihren Platz zeichnen (Arbeitspaket 5). |
| **Bruthaus 1–3** | Keine Menschen. Pult des Paarungsbuchs ≈ 270 px, Feuerstelle ≈ 330 px breit. Bei Drachenmaß (1 E ≈ 1 cm, Weltmaßstab 1,5: Mensch ≈ 260 px) wäre das Pult 1,8 m hoch, beim Menschenmaß der übrigen Innenräume (1 E ≈ 3,2 mm: Mensch ≈ 820 px) 0,6 m. Keins passt. | **Neu aufbauen** (ohnehin: Panorama mit Kinderstube). Vorher den Maßstab festlegen; Empfehlung: Drachenmaß wie Stall und Box, Mensch ≈ 260 px. |
| **Boxansicht (Box, Nest, Wiese)** | Keine Menschen; Architektur in Drachenmaß. Horizont y ≈ 170 (Kanten der Seitenwand), Rückwand 0,58-fach: Mensch dort ≈ 133 px. Rückwand ≈ 6,4 m hoch, Fenster und Raufe ≈ 3,4 m über dem Boden – für Drachen gemacht. Der größte Drache (660 px) passt vorn unter die Decke (≈ 840 px). | **Umzeichnen.** An der Rückwand gemessen sind die Gegenstände groß: Porträt ≈ 3,5 m, Pergament ≈ 2 m, Sattel ≈ 1,7 m. Beim Zeichnen für ihren Platz (Arbeitspaket 5) Größen festlegen. |
| **Übersicht (vier Jahreszeiten)** | Kartenmaßstab 0,15 px/E, Drachen aber 2,2-fach vergrößert (`HOF_FIGUREN` in `raeume/hof.ts`): ein Glutdrache ist dort ≈ 105 px hoch, ein Mensch wäre ≈ 26 px. Stalltore auf der Übersicht ≈ 50 px (Stufe 1), ≈ 80 px (Stufe 2), ≈ 75 px (Stufe 3) – kleiner als die Drachen, die davor auf der Wiese stehen. Türen von Labor, Kontor und Bruthaus 1,9 bis 2,6 Menschenhöhen (für eine Karte vertretbar). Weg, Brücke und Bauplätze ohne Befund. | **Hintergründe umzeichnen.** Die drei Stallgebäude als Sprite neu zeichnen (Arbeitspaket 5) mit einem Tor, das höher ist als ein Drache auf der Übersicht (≥ 110 px) – oder den Faktor der Drachen senken (Rückfrage). |

**Vom Auftraggeber am 2026-11-13 freigegeben**, mit zwei Entscheidungen: Bruthaus in Drachenmaß (Mensch ≈ 260 px); die Stalltore der Übersicht werden vergrößert, der Faktor der Drachen bleibt.

**Neu aufzubauen:** Händlerhof, Bruthaus 1–3 (ohnehin neu), Stadt im Abschnitt Drachenhändler.

**Neu aufgebaut am 2026-11-13** (Arbeitspaket 4, gemessen mit `werkzeuge/raeume/massstab.py` und `layout.py`):

- Händlerhof: an der Koppel (Fuß y 640) ≈ 119 px/m, Horizont y −560. Scheunentor 535 × 577 px ≈ 4,5 × 4,8 m, Gatteröffnung unter dem Torbalken 474 × 562 px ≈ 4,0 × 4,7 m, Zaun ≈ 2,5 m, Heuhaufen ≈ 2,45 m, Tränke ≈ 1 m hoch und 3 m lang. Der aufrechte Wyvern (521 px vorn) passt unter Tor und Torbalken. Belege: `packages/app/screenshots/papiertheater/haendlerhof/` (Messbogen, vorher/nachher).
- Bruthaus 1–3: Panorama 2902 px mit Kinderstube in Drachenmaß, Mensch vorn 260 px, Horizont y −100, Rückwand ≈ 98 px/m. Pult ≈ 1,3 m, Feuerbecken ≈ 1 m, Eierkiste ≈ 0,8 m, Wandbord ≈ 1,2 m, Tor der Kinderstube ≈ 4,0 × 4,6 m. Belege: `packages/app/screenshots/papiertheater/bruthaus/`. **Mit Korrektur umzuzeichnen:** Stall 1–3 (Personen-Anker an die Wand, in Stall 1 Ballen), Labor 3 (Figurhöhen). **Ohne Befund im Hintergrund:** Labor 1–2, Kontor 1–3, Boxansicht, Übersicht (dort aber die Stalltore der Gebäude-Sprites, Arbeitspaket 5).

## Grenzen

- Der Horizont ist nur im Stall 3 (Fliesen) gemessen; in Labor und Box ist er aus Kanten und aus der Bedingung abgeleitet, dass Tisch und Mensch zusammenpassen. In Kontor, Händlerhof, Stadt und Bruthaus sind die Werte deshalb als Spanne angegeben.
- Gemessen sind die Hintergründe. Requisiten und Gebäude-Sprites prüft Arbeitspaket 5 an ihrem Platz.
- Die Box und die Drachenräume folgen dem Weltbild „Drachen sind größer als Menschen“ (1 E ≈ 1 cm); Labor, Kontor und Stadt dem Menschenmaß (1 E ≈ 3,2 mm). Das Bruthaus hat noch keins.

## Belege

| Datei | Inhalt |
|---|---|
| `stall-1-ballen.jpg` | links heute: Mensch vorn 244 px, an der Wand perspektivisch 184 px; rechts der Vorschlag: Mensch an der Wand mit 244 px |
| `stall-3-boden.jpg` | Fliesenboden von Stall 3, aus dem der Horizont stammt |
| `labor.jpg` | Labor 1 mit den Figurhöhen der App, Labor 3 heute und mit 340/350 px |
| `haendlerhof-app.jpg` | Händlerhof in der App: Drachen vor einer Koppel in Menschenmaß |
| `stadt-scheune.jpg` | Scheune und Gehege des Drachenhändlers in der Stadt |
