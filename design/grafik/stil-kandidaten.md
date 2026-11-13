# Stil-Kandidaten für die Überarbeitung der Optik

> **Für die Umsetzung gilt [papiertheater-umsetzung.md](papiertheater-umsetzung.md).** Dieses Dokument hält fest, wie die Entscheidung entstand: Kandidaten, Runden, Rückmeldungen. Wo es dem Umsetzungsdokument widerspricht, gilt jenes.

Status: entschieden – Papiertheater in kolorierter Federzeichnung (5c), ohne Schnittkante, mit leichtem Schatten ([ADR 0015](../entscheidungen/0015-optik-papiertheater-in-kolorierter-federzeichnung.md)) · Stand: 2026-11-11 (fünfte Runde: Papier-Einfärbung im Renderer)

- **Probebilder:** [prototypen/stilproben/index.html](../../prototypen/stilproben/index.html) (im Browser öffnen, funktioniert direkt per Datei)
- **Stile als Daten:** [werkzeuge/stile/stile.py](../../werkzeuge/stile/stile.py), Werkzeug und Ablauf in [werkzeuge/stile/README.md](../../werkzeuge/stile/README.md)
- **Drache als Gliederfigur:** [Aufnahmen](../../prototypen/spikes/papierdrache/aufnahmen.html) und [README](../../prototypen/spikes/papierdrache/README.md) des Spikes „Papierdrache“

## Anlass

Der jetzige Stil wirkt generisch und vermittelt den Eindruck „KI-generiert“ ([Beobachtungsliste](../beobachtungsliste.md#räume-und-optik), [Roadmap, Phase 6](../roadmap.md#phase-6--feinschliff-und-veröffentlichung)). Die [Konzept-Überarbeitung](../reviews/2026-11-11-konzept-ueberarbeitung.md) empfiehlt, den Stil zu entscheiden, bevor weitere Bilder entstehen. Dieses Dokument beschreibt die Kandidaten so, dass nach der Entscheidung alle Bilder im gewählten Stil erzeugt werden können.

| Nr. | Kandidat | Herkunft |
|---|---|---|
| 1 | Voll in den 90ern: VGA-Pixelgrafik | Vorschlag des Auftraggebers |
| 2 | Pergament: Renaissance-Studienblatt | Vorschlag des Auftraggebers |
| 3 | Pergament: mittelalterliche Buchmalerei | Vorschlag des Auftraggebers |
| 4 | Alte Bücher: kolorierter Kupferstich | Zusatzvorschlag, erste Runde |
| 5 | Papiertheater: Kulissen und Gliederfiguren aus Papier | Zusatzvorschlag, zweite Runde; **vom Auftraggeber als Richtung gewählt** |
| 5a | Papiertheater in Federzeichnung | dritte Runde: Stil 5 mit dem Druckbild von Stil 2 |
| 5b | Papiertheater in Bleistift und Aquarell | dritte Runde: Stil 5 mit dem Druckbild von Stil 8 |
| 5c | Papiertheater in kolorierter Federzeichnung | dritte Runde: Linie von Stil 2, Farbe von Stil 8 |
| 6 | Voll in den 90ern: Zeichentrick-Folie | Zusatzvorschlag, zweite Runde |
| 7 | Farbholzschnitt um 1900 | Zusatzvorschlag, zweite Runde |
| 8 | Feldskizzenbuch: Bleistift und Aquarell | Zusatzvorschlag, zweite Runde |
| – | Ist-Stand: gemaltes Bilderbuch | Vergleich mit denselben Motiven |

Die Vorschläge der zweiten Runde folgen einem Gedanken: Stile, in denen flache, zusammengesetzte Teile kein Mangel sind, sondern zum Stil gehören. Das betrifft die Drachen aus Teilen und die Sprites auf den Hintergründen.

## Die Proben

Jeder Stil bekam dieselben Motive, erzeugt lokal mit Qwen-Image 2.1 (Turbo) über ComfyUI, 4–10 Sekunden je Bild, zwei Seeds je Motiv:

- vier Bilder für den Eindruck: Gestütsübersicht, Boxansicht mit Drache, Person im Raum (Tierärztin im Labor), Porträt der Drachenhändlerin
- drei Technikproben: freigestelltes Gebäude (Sprite), Drachenkopf in Graustufen (Teil), ein vorhandenes Raumbild in den Stil umgezeichnet (Kontor)

| | Gestütsübersicht | Boxansicht mit Drache | Person im Raum | Porträt |
|---|---|---|---|---|
| 1 VGA | <img src="../../prototypen/stilproben/bilder/vga-uebersicht-vga.png" width="230"> | <img src="../../prototypen/stilproben/bilder/vga-box-vga.png" width="230"> | <img src="../../prototypen/stilproben/bilder/vga-figur-vga.png" width="230"> | <img src="../../prototypen/stilproben/bilder/vga-portraet-vga.png" width="130"> |
| 2 Studienblatt | <img src="../../prototypen/stilproben/bilder/studienblatt-uebersicht.webp" width="230"> | <img src="../../prototypen/stilproben/bilder/studienblatt-box.webp" width="230"> | <img src="../../prototypen/stilproben/bilder/studienblatt-figur.webp" width="230"> | <img src="../../prototypen/stilproben/bilder/studienblatt-portraet.webp" width="130"> |
| 3 Buchmalerei | <img src="../../prototypen/stilproben/bilder/buchmalerei-uebersicht.webp" width="230"> | <img src="../../prototypen/stilproben/bilder/buchmalerei-box.webp" width="230"> | <img src="../../prototypen/stilproben/bilder/buchmalerei-figur.webp" width="230"> | <img src="../../prototypen/stilproben/bilder/buchmalerei-portraet.webp" width="130"> |
| 4 Kupferstich | <img src="../../prototypen/stilproben/bilder/kupferstich-uebersicht.webp" width="230"> | <img src="../../prototypen/stilproben/bilder/kupferstich-box.webp" width="230"> | <img src="../../prototypen/stilproben/bilder/kupferstich-figur.webp" width="230"> | <img src="../../prototypen/stilproben/bilder/kupferstich-portraet.webp" width="130"> |
| 5 Papiertheater | <img src="../../prototypen/stilproben/bilder/papiertheater-uebersicht.webp" width="230"> | <img src="../../prototypen/stilproben/bilder/papiertheater-box.webp" width="230"> | <img src="../../prototypen/stilproben/bilder/papiertheater-figur.webp" width="230"> | <img src="../../prototypen/stilproben/bilder/papiertheater-portraet.webp" width="130"> |
| 5a Feder | <img src="../../prototypen/stilproben/bilder/papier-studienblatt-uebersicht.webp" width="230"> | <img src="../../prototypen/stilproben/bilder/papier-studienblatt-box.webp" width="230"> | <img src="../../prototypen/stilproben/bilder/papier-studienblatt-figur.webp" width="230"> | <img src="../../prototypen/stilproben/bilder/papier-studienblatt-portraet.webp" width="130"> |
| 5b Aquarell | <img src="../../prototypen/stilproben/bilder/papier-feldskizze-uebersicht.webp" width="230"> | <img src="../../prototypen/stilproben/bilder/papier-feldskizze-box.webp" width="230"> | <img src="../../prototypen/stilproben/bilder/papier-feldskizze-figur.webp" width="230"> | <img src="../../prototypen/stilproben/bilder/papier-feldskizze-portraet.webp" width="130"> |
| 5c Feder und Aquarell | <img src="../../prototypen/stilproben/bilder/papier-federaquarell-uebersicht.webp" width="230"> | <img src="../../prototypen/stilproben/bilder/papier-federaquarell-box.webp" width="230"> | <img src="../../prototypen/stilproben/bilder/papier-federaquarell-figur.webp" width="230"> | <img src="../../prototypen/stilproben/bilder/papier-federaquarell-portraet.webp" width="130"> |
| 6 Zeichentrick | <img src="../../prototypen/stilproben/bilder/zeichentrick-uebersicht.webp" width="230"> | <img src="../../prototypen/stilproben/bilder/zeichentrick-box.webp" width="230"> | <img src="../../prototypen/stilproben/bilder/zeichentrick-figur.webp" width="230"> | <img src="../../prototypen/stilproben/bilder/zeichentrick-portraet.webp" width="130"> |
| 7 Farbholzschnitt | <img src="../../prototypen/stilproben/bilder/farbholzschnitt-uebersicht.webp" width="230"> | <img src="../../prototypen/stilproben/bilder/farbholzschnitt-box.webp" width="230"> | <img src="../../prototypen/stilproben/bilder/farbholzschnitt-figur.webp" width="230"> | <img src="../../prototypen/stilproben/bilder/farbholzschnitt-portraet.webp" width="130"> |
| 8 Feldskizze | <img src="../../prototypen/stilproben/bilder/feldskizze-uebersicht.webp" width="230"> | <img src="../../prototypen/stilproben/bilder/feldskizze-box.webp" width="230"> | <img src="../../prototypen/stilproben/bilder/feldskizze-figur.webp" width="230"> | <img src="../../prototypen/stilproben/bilder/feldskizze-portraet.webp" width="130"> |
| Ist-Stand | <img src="../../prototypen/stilproben/bilder/bilderbuch-uebersicht.webp" width="230"> | <img src="../../prototypen/stilproben/bilder/bilderbuch-box.webp" width="230"> | <img src="../../prototypen/stilproben/bilder/bilderbuch-figur.webp" width="230"> | <img src="../../prototypen/stilproben/bilder/bilderbuch-portraet.webp" width="130"> |

**Was die Proben nicht zeigen:**

- Die Drachen in den Szenen hat das Bildmodell gemalt. Im Spiel entsteht jeder Drache aus gemalten Teilen und seinen Genen ([ADR 0005](../entscheidungen/0005-grafik-bemalte-teile.md)). Die Teileprobe zeigt nur, dass sich ein Teil im Stil erzeugen lässt. Ein Drache aus solchen Teilen ist für keinen der neuen Stile gebaut. Allein die Aufnahme „das heutige Spiel durch das 90er-Raster“ zeigt einen echten Spieldrachen.
- Auch die Person im Raum ist in einem Stück gemalt. Im Spiel steht eine freigestellte Figur vor einem Hintergrund.

## Aufbau eines Stils

Ein Stil ist ein Satz von Prompt-Bausteinen. Sie werden zusammengesetzt wie in der Raum-Pipeline: Stil-Satz, Darstellung der Bildart, Inhalt.

| Baustein | Wofür | Entspricht heute |
|---|---|---|
| `szene` | Räume, Landschaften, ganze Szenen | `STIL` in `werkzeuge/raeume/bausteine.py` |
| `objekt` | freigestellte Gebäude, Requisiten, Figuren | `STIL` (derselbe Satz) |
| `teile` | Drachen-Teile in Graustufen | `STIL` in `werkzeuge/teile/teile_generieren.py` |
| `verweis` | Schlusssatz für Bearbeitungen (Ausbau, Winter, Inhalt) | „Same painting style“ in den Vorlagen |
| `darstellung` | je Bildart, wie der Stil sie zeigt (Übersicht, Innenraum, Porträt, Gebäude) | `KAMERA` |
| `drache` | Regel für gemalte Drachen in Szenen und Künstler-Porträts | – |
| `nachbearbeitung` | feste Nacharbeit je Bild, zum Beispiel Raster und Palette | – |

Die vollständigen Sätze stehen in `stile.py` und, je Probebild mit Seed, in der Galerie und in den JSON-Dateien neben den Bildern.

## 1 – Voll in den 90ern: VGA-Pixelgrafik

**Leitbild:** Das Spiel sieht aus wie ein DOS-Spiel um 1993: gemalte Hintergründe in geringer Auflösung, 256 Farben, sichtbare Rasterung.

- **Merkmale:** deckende Gouache mit klaren Flächen, festen dunklen Konturen und wenigen Schattierungsstufen. Darüber liegt ein festes Raster: das Bild wird verkleinert, geordnet gerastert (Bayer-Matrix), auf 256 Farben gebracht und mit harten Pixeln vergrößert.
- **Zwei Fassungen** in der Galerie: 400 × 225 („VGA“, Faktor 4 auf der 1600er-Bühne) und 800 × 450 („SVGA“, Faktor 2).
- **Der Stil ist vor allem ein Filter.** Er wirkt auch auf die vorhandenen Bilder. Die Galerie zeigt Übersicht und Boxansicht des heutigen Spiels durch dasselbe Raster.

| Bildart | Umsetzung |
|---|---|
| Räume, Gebäude, Requisiten, Figuren | wie bisher erzeugen, danach `raster()` aus `nachbearbeitung.py`; vorhandene Bilder können bleiben |
| Drachen | unverändert aus Teilen; das Raster läuft als Shader über die ganze Bühne (verkleinern, Bayer-Muster, Farbtabelle) |
| Fenster und Schrift | Pixelschrift und Rahmen im Raster der Bühne; Fließtext braucht die feinere Fassung oder eine eigene, ungerasterte Textebene |

- **Stärken:**
  - passt zur Vision „Management-Spiel der 90er“
  - mit Abstand der kleinste Aufwand, kein Bild muss neu entstehen
  - das Raster nimmt den glatten KI-Glanz weg und gleicht Hintergründe und Sprites einander an
- **Risiken:**
  - Bei Faktor 4 ist ein Drache im Stall etwa 140 Pixel lang. Feine Gen-Unterschiede (Hornkrümmung, Musterdichte) gehen verloren. Das war schon der Einwand gegen Pixelart in den [Stil-Optionen](stil-optionen.md). Faktor 2 hält sie, wirkt aber weniger nach 90ern.
  - Die Motive darunter bleiben dieselben. Wer den Stil als generisch empfindet, bekommt ihn hier mit Filter.
  - Eine gemeinsame Palette für alle Bilder verfälscht blasse Farben: Der blassgoldene Drache wurde im Versuch grauweiß. Die Proben nutzen deshalb eine eigene Palette je Bild. Im Spiel braucht die Farbtabelle feste Plätze für die Drachenfarben.
  - Auf Bildschirmen, deren Breite kein Vielfaches der Bühne ist, werden die Pixel ungleich breit.

## 2 – Pergament: Renaissance-Studienblatt

**Leitbild:** Das Spiel ist das Skizzenbuch eines Naturforschers um 1500. Jede Ansicht ist ein Blatt daraus.

- **Merkmale:** reine Federzeichnung in brauner Tinte auf gealtertem Pergament. Schatten entstehen aus Parallel- und Kreuzschraffur, dazu wenig Sepia-Lavierung und Rötel. Das Pergament bleibt überall sichtbar, Konstruktionslinien bleiben stehen.
- **Farbregel:** Die Welt ist Tinte, das Lebendige trägt Farbe. Drachen sind über der Zeichnung aquarelliert; Figuren und Gegenstände kamen in den Proben zarter getönt heraus (deutlich bei der Tierärztin im Labor). Daraus lässt sich eine Spielregel machen: Was Farbe trägt, lässt sich anklicken.

| Bildart | Umsetzung |
|---|---|
| Übersicht | Vogelschau wie eine topografische Zeichnung; Gebäude als Sprites darauf |
| Innenräume | Bühne in Zentralperspektive, sichtbare Fluchtlinien |
| Gebäude, Requisiten | Federzeichnung, freigestellt; auf dem Blatt per „Multiplizieren“ eingesetzt, dann sitzt die Tinte auf dem Pergament |
| Figuren, Porträts | Kopf fein in Rötel und Tinte, Kleidung locker skizziert |
| Drachen | Teile als Schraffur-Zeichnung in Graustufen; Einfärbung als Lasur über der Zeichnung (multiplizieren) statt als Farbverlauf, damit die Linien dunkel bleiben |
| Schatten-Ebenen | wirken als Lavierung, können bleiben |
| Fenster und Schrift | die vorhandenen Pergament-Fenster passen; Überschriften in einer Schreibschrift der Zeit, Fließtext in einer gut lesbaren Antiqua |

- **Stärken:**
  - sehr eigenständig und nah am Thema Zucht, Forschung und Zuchtbuch
  - die Drachen sind der Farbakzent jeder Ansicht
  - Linien verdecken die typische weiche KI-Malerei; die Proben wirken handgezeichnet
  - ein Pergament-Ton über der ganzen Bühne bindet Hintergrund, Sprites und Drachen zusammen
- **Risiken:**
  - Die Lasuren sind blass. Die Flügelfarbe der Probe (Flieder) kam erst nach einer eigenen Regel und bleibt zart. Im Spiel steuert der Renderer die Farbstärke selbst; ob kräftige und blasse Gen-Farben unterscheidbar bleiben, muss ein Teile-Spike zeigen.
  - Schraffur auf Teilen, die entlang der Körperkurve gestreckt werden: Die Strichdichte ändert sich mit der Streckung. Ungeprüft.
  - Wenig Farbe über viele Spielstunden. Jahreszeiten lassen sich nur über den Inhalt zeigen (kahle Bäume, Schneekonturen), ein Winter ist auf Pergament kaum heller als ein Sommer.
  - Alle Bilder und Teile müssen neu entstehen.

## 3 – Pergament: mittelalterliche Buchmalerei

**Leitbild:** Das Spiel ist ein illuminiertes Bestiarium des frühen 14. Jahrhunderts.

- **Merkmale:** Deckfarben auf Pergament in kräftigen Flächen (Ultramarin, Zinnober, Blattgrün, Ocker), schwarze Konturen, feine weiße Linienhöhungen, Blattgold. Keine Zentralperspektive, keine Schlagschatten, alles steht nebeneinander auf einer Ebene.

| Bildart | Umsetzung |
|---|---|
| Übersicht | wie eine mittelalterliche Karte: Land flach zum Betrachter gekippt, Gebäude klein im Aufriss, Goldgrund als Himmel |
| Innenräume | flacher Architekturrahmen (Säulen, Bogen, Dach) vor einem Rautenmuster, der Boden ein schmales Band |
| Gebäude, Requisiten | im Aufriss, flächig, mit Kontur |
| Figuren, Porträts | Halbfigur im Medaillon mit Goldgrund und Rankenwerk |
| Drachen | flächig mit Kontur wie ein Wappentier, Schuppen als Ornament; die Turing-Muster des Renderers passen als flaches Muster |
| Schatten-Ebenen | entfallen |
| Fenster und Schrift | Rankenbordüren und Initialen; gebrochene Schrift nur für Überschriften, Fließtext bleibt gut lesbar |

- **Stärken:**
  - der auffälligste Look, im Genre ohne Vorbild
  - kräftige Flächen machen Gen-Farben und Muster gut lesbar
  - flache Darstellung passt gut zum Drachen-Renderer und erspart Perspektive, Maßstabsketten und Schatten
- **Risiken:**
  - Das Modell fällt in die Modellierung zurück: Der Drache der Probe ist noch schattiert, der umgezeichnete Raum behält seine Perspektive. Für rund 130 Bilder braucht es strenge Prompts und einen Filter für Ausreißer.
  - Die Welt des Spiels (Fachwerk, Messinggeräte, Fernrohr, Labor) gehört eher ins 18. Jahrhundert. Im Mittelalter-Stil wirkt das als Stilbruch oder als Witz; das Laborbild zeigt es.
  - Stilisierte Gesichter und Ornamente halten Abstand. Säule 1 (Bindung an wenige Drachen) lebt von Nähe.
  - Alle Bilder und Teile müssen neu entstehen; die Räume brauchen neue Kompositionen, weil der Aufbau ein anderer ist.

## 4 – Alte Bücher: kolorierter Kupferstich

**Leitbild:** Das Spiel ist ein Naturkundewerk des 18. Jahrhunderts mit handkolorierten Tafeln.

- **Merkmale:** feine schwarze Stichlinien, Schattierung nur aus dichter Parallel- und Kreuzschraffur, darüber dünne, gedeckte Aquarell-Lasuren. Leicht vergilbtes Papier.
- **Abgrenzung zu Stil 2:** gedruckt statt skizziert, genauer und ruhiger, mit durchgehender Farbe.

| Bildart | Umsetzung |
|---|---|
| Übersicht | Vogelschau wie die Tafeln alter Landschafts- und Gutsbeschreibungen |
| Innenräume | Bühne wie eine Lehrtafel einer Enzyklopädie (Werkstatt-Ansicht) |
| Gebäude, Requisiten | gestochen und koloriert, freigestellt |
| Figuren, Porträts | Stichporträt vor waagerecht schraffiertem Grund |
| Drachen | Teile mit Schraffur in Graustufen; Einfärbung als Lasur wie in Stil 2; der Drache ist das am kräftigsten kolorierte Element |
| Schatten-Ebenen | bleiben, besser mit Schraffur-Textur |
| Fenster und Schrift | Tafelrahmen mit Plattenrand, Antiqua und Kursive der Zeit |

- **Stärken:**
  - passt zur Welt des Spiels (Messinggeräte, Fachwerk, Gestütswesen) ohne Stilbruch
  - behält Perspektive, Kamera-Bausteine, Ebenen und Schatten der jetzigen Pipeline
  - volle, wenn auch gedeckte Farbe: Jahreszeiten, Stimmungen und Gen-Farben bleiben möglich
  - das Umzeichnen eines vorhandenen Raums gelang hier sehr sauber
- **Risiken:**
  - weniger auffällig als Stil 2 und 3; die gedeckte Palette kann blass wirken
  - Schraffur auf gestreckten Teilen wie bei Stil 2
  - alle Bilder und Teile müssen neu entstehen

## 5 – Papiertheater: Kulissen und Gliederfiguren aus Papier

**Leitbild:** Jede Ansicht ist die Bühne eines Papiertheaters des 19. Jahrhunderts.

- **Merkmale:** Alles besteht aus flachen, bedruckten und handkolorierten Papierbögen (feine schwarze Konturen, leichte Schraffur, flache Aquarelltöne, Papierkorn). Jedes Ding ist ein Ausschnitt mit schmalem weißem Schnittrand und wirft einen weichen Schatten auf die Ebene dahinter. Tiefe entsteht nur aus den Ebenen.
- **Der Gedanke:** Was heute als Mangel auffällt, wird zum Stil. Sprites, die auf dem Hintergrund „kleben“, sind hier Ausschnitte auf einer Bühne. Der Drache aus Teilen mit seinen sichtbaren Übergängen ist hier eine Gliederfigur, deren Gelenke Musterklammern tragen.

| Bildart | Umsetzung |
|---|---|
| Übersicht | wie ein Aufklappbuch: Hügel, Bäume und Gebäude als stehende Ausschnitte in Reihen |
| Innenräume | Bühne mit bedrucktem Prospekt hinten, Seitenkulissen und Bodenstreifen; jedes Ding ein eigener Ausschnitt |
| Gebäude, Requisiten, Figuren | flache Ausschnitte; Schnittrand und Schatten kann die Bühne selbst erzeugen (Rand aus dem Alphakanal, Schatten-Ebenen gibt es schon) |
| Drachen | Gliederfigur aus flachen, bedruckten Teilen, an Hals, Schultern, Hüften, Flügelansatz und Schwanz mit Klammern verbunden; Einfärbung als Handkolorierung |
| Bewegung | Bewegungen an den Gelenken wie bei einem Hampelmann; beim Scrollen verschieben sich die Ebenen gegeneinander |
| Fenster und Schrift | der Bühnenrahmen als Rahmen der Ansicht; Schrift wie auf alten Bilderbogen |

- **Stärken:**
  - macht aus der Technik des Spiels (Bühne, Ebenen, Sprites, Teile) den Stil
  - eigenständig und verspielt, passt in die Zeit der Spielwelt
  - den Papiereffekt erzeugt die Bühne und nicht das Bildmodell: Rand, Schatten und Ebenen sind Code und damit über alle Bilder gleich
  - verträgt sich mit Stil 4 als Druckbild der Bögen
- **Risiken:**
  - Die Probebilder von Übersicht und Box zeigen fotografierte Papiermodelle vor weißem Grund. Für das Spiel braucht es flache Bögen; Ebenen, Rand und Schatten müsste die App liefern. Das ist ungebaut.
  - Schlangenartige Körper (Lindwurm, Himmelsdrache) entstehen heute als Textur entlang einer Kurve. Als Gliederfigur bräuchten sie viele Segmente.
  - Die Farben der Proben sind blass, die Flügel des Drachen kamen fast weiß.
  - Papier-Optik ist als KI-Motiv verbreitet. Sie trägt nur, wenn die Ebenen im Spiel echt sind.

### Dritte Runde: Druckbild, Schnittkanten und der Drache als Gliederfigur

Rückmeldung des Auftraggebers (2026-11-11): Stil 5 gefällt. Das Druckbild der Bögen ist noch zu wählen, Stil 2 und 8 gefallen beide. Die vielen weißen Kanten der Umzeichnung stören. Die Gelenke könnten die Drachenanimation lösen, dazu wären weitere Morphs denkbar.

**Druckbild der Bögen** (Galerie, Abschnitte 5a bis 5c):

| Fassung | Bögen | Eindruck |
|---|---|---|
| 5a | Federzeichnung wie Stil 2 | Räume in brauner Tinte, nur Drache, Figuren und Gegenstände tragen Farbe. Stärkster Gegensatz zwischen Welt und Lebendigem, die Räume wirken karg. |
| 5b | Bleistift und Aquarell wie Stil 8 | volle Farbe, weich. Dem heutigen Look am nächsten. |
| 5c | kolorierte Federzeichnung: Linie von Stil 2, Farbe von Stil 8 | Räume zart getönt, Drache und Figuren kräftiger. Die Tintenlinie hält Raum und Figur zusammen. |

**Schnittkanten:**

- In Box, Person im Raum, Porträt und Umzeichnung sind die weißen Kanten in allen drei Fassungen verschwunden. Die Ebenen trennt nur noch ein weicher Schatten, der umgezeichnete Raum ist ein Bogen ohne Kanten.
- Ausnahme: In der Übersicht von 5b und 5c zeichnet das Modell weiter weiße Ränder um die Gebäude.
- Für das Spiel folgt daraus: Raumbilder und Sprites entstehen ohne Kante. Kante und Schatten zeichnet die Bühne, dann sind sie überall gleich und lassen sich einstellen.

**Der Drache als Gliederfigur** ([Spike „Papierdrache“](../../prototypen/spikes/papierdrache/README.md), [Aufnahmen](../../prototypen/spikes/papierdrache/aufnahmen.html)):

- Der Spike zerlegt echte Spieldrachen aus dem vorhandenen Renderer in 24 bis 30 Papierteile und bewegt sie in 2D an den Gelenken. Geprüft sind fünf Arten, ein Mischling und eine Gründerin.
- **Bewegungen:** Ruhe, Gehen, Flügelschlag, Fressen, Hinlegen und Schlafen. Die Füße bleiben am Boden, Knie und Hüfte folgen dem Rumpf. Posen sind Zahlen und lassen sich mischen; Übergänge zwischen Bewegungen entstehen durch Überblenden.
- **Morphs:** Atmen, Stauchen des Flügels im Schlag und Blinzeln machen den Unterschied zwischen Scharnier und Lebewesen. Dazu ein Legetrick-Takt mit 12 Bildern je Sekunde und leichtem Papierwackeln.
- **Aufwand:** Die Teile entstehen einmal je Drache, danach braucht eine Bewegung keinen Renderdurchgang mehr. Heute kostet jede Bildfolge neun Zeichenpläne und Renderdurchgänge. Gemessen ist die Laufzeit nicht.
- **Schnittkante am Drachen:** ohne Kante, mit feiner Tuschelinie, papierfarben und breit weiß verglichen. Die breite weiße Kante zerlegt den Drachen in Aufkleber, die Tuschelinie zeichnet jedes Glied nach, ohne Kante zeigen erst Bewegung und Schatten die Teile.
- **Druckbild am Drachen:** Die 19 Teile ließen sich deckungsgleich in beide Druckbilder umzeichnen, Auge, Hornansatz und Schuppenreihen bleiben an ihrem Platz. Im fertigen Drachen ändert das wenig, weil der Renderer weiter weich schattiert und über einen Farbverlauf einfärbt. **Der Drache passt deshalb noch nicht zum gezeichneten Raum.** Dafür braucht der Renderer eine eigene Einfärbung für Papier: Lasur über der Zeichnung, keine Rundung, kein Schillern, harte Kante an der Flügelhaut.
- **Grenzen:** kein beweglicher Kiefer, zerschnittene Rückenplatten (Splitter beim Lindwurm), überkreuzte Beine im Liegen; Fliegen, Boxtür-Pose, Jungtiere und Eier sind ungeprüft.

### Vierte Runde: Entscheidung, Schwanzenden und neue Formen

Rückmeldung des Auftraggebers (2026-11-11): 5c gefällt sehr, auch der Drache als Gliederfigur. Am besten gefällt die Fassung ohne Tuschelinie mit leichtem Schatten. Am Schwanzende von Lindwurm und Himmelsdrache gibt es einen Darstellungsfehler. Beide Arten brauchen eine überarbeitete Form; der Himmelsdrache wirkt zu dick, er soll grazil und geschwungen sein.

**Entschieden** ([ADR 0015](../entscheidungen/0015-optik-papiertheater-in-kolorierter-federzeichnung.md)): Papiertheater, Druckbild 5c, keine Schnittkante, leichter Schatten. Box und Teilesatz liegen jetzt auch in 5c vor; die [Aufnahmen](../../prototypen/spikes/papierdrache/aufnahmen.html) zeigen diese Fassung zuerst.

**Schwanzende.** Der Fehler hatte drei Ursachen, zwei davon im Renderer des Spiels:

| Ursache | Wo | Behebung |
|---|---|---|
| Ohne Schwanzspitze endete der Körperstreifen stumpf und wurde nur weich ausgeblendet. Am eingerollten Ende des Lindwurms blieb ein verwaschener Stummel. | Renderer (`plan.ts`) | Der Schwanz läuft in eine runde Spitze aus. |
| Das gemalte Schwanzstück vor der Quaste ist gerade. Am dünnen, eingerollten Ende des Himmelsdrachen ragte es als dunkler Schatten aus der Rolle. | Renderer (`plan.ts`) | Das Schwanzstück reicht nur so weit zurück, wie der Schwanz gerade verläuft. |
| Das Papierteil der Schwanzspitze schnitt wegen der großen Quaste ein Stück des darüberliegenden Schwanzes mit aus; es bewegte sich als Doppelbild mit. | Spike (`figur.ts`) | Die Schwanzspitze ist ein eigenes Papierteil mit Gelenk und schwingt nach. |

Aus demselben Grund sind Stacheln, Platten und Mähne jetzt eigene Papierteile, die hinter den Leib geklebt sind: Jedes Element gehört ganz zu einem Leibglied. Die Splitter an den Rückenplatten des Lindwurms sind damit weg.

**Neue Formen** (im Spiel umgesetzt: Leib- und Kopfformen im Kern, Haltungsprofile in der Darstellung):

| Art | Vorher | Jetzt |
|---|---|---|
| Himmelsdrache | kräftiger Leib (Dicke 24) in einem Bogen, gerader Schwanz mit engem Haken, wolkige Mähne | grazil und geschwungen: Dicke 17, Leib in drei Bögen, längerer Hals mit mehr Schwung, der Schwanz setzt die Bögen fort und läuft offen aus, feinere Mähne und Beine |
| Lindwurm | kleiner Kopf, kleine Platten, kurze Vorderbeine, ein Bogen, stark eingerollter Schwanz | lang in zwei Bögen: schlankerer Leib, längerer Schwanz, größerer Kopf, große Rückenplatten, kräftige Vorderbeine, Brust höher aufgerichtet, Schwanz nur noch halb eingerollt |

- Vergleich „bisher – neu – Alternative“ und Leitbilder der beiden Arten im Druckbild 5c stehen in den Aufnahmen des Spikes. Die Alternativen (Himmelsdrache noch schlanker, Lindwurm massig mit einem hohen Bogen) sind in `prototypen/spikes/papierdrache/entwuerfe.ts` als Zahlen hinterlegt.
- Für den Lindwurm hat der Auftraggeber die Fassung mit zwei Bögen gewählt (2026-11-11). Der erste Vorschlag, massig mit einem hohen Bogen, bleibt als Alternative hinterlegt.
- Der Kopf der Gliederfigur kommt ohne Halsstück: Das gemalte Kopfbild bringt einen Halsstumpf mit, der am gedrehten Kopf als weich abgeschnittener Rest abstand (Fresspose des Funkendrachen). Der Hals reicht jetzt bis unter den Hinterkopf.
- Dabei behoben: Im Laufen falteten sich die Bögen des Lindwurms (die Bogenhöhe ist jetzt an die Bogenbreite gebunden), und an der Boxtür tauchte ein großer Kopf beim Fressen ganz ab.
- Die langen Drachen schlängeln im Spike: Eine Biegewelle läuft vom Kopf zum Schwanzende durch die Leibglieder.

### Fünfte Runde: Papier-Einfärbung

Der Renderer kann den Drachen jetzt als kolorierte Federzeichnung zeichnen (Option `einfaerbung: 'papier'`; das Spiel nutzt bis zum Umzeichnen von Teilen und Räumen weiter die bisherige Fassung „gemalt“).

- **Lasur statt Farbverlauf.** Die Teile sind Federzeichnungen: dunkel ist die Linie, hell das blanke Papier. Die Gen-Farbe liegt als Aquarell-Lasur darüber. Linien bleiben braune Tinte, in den hellen Flächen scheint das Papier durch, Schraffuren bekommen eine zweite Lasur. Muster, Bauch und Auge sind weitere Lasuren.
- **Flach und hart.** Die zylindrische Rundung entfällt bis auf einen Hauch Schatten an der Unterseite, der Glanz des Schillerns entfällt (es bleibt als zarter Farbwechsel), gemalte weiche Ränder werden zur Schnittkante, die Flügelhaut ist deckend.
- **Die Teile müssen Zeichnungen sein.** Das Bildmodell behielt bei Körper und Kopf die weiche Schattierung der Vorlage; mit solchen Teilen bleibt die Lasur flau. `teile_umzeichnen.py` rechnet die Schattierung deshalb heraus: Jeder Bildpunkt wird auf die mittlere Helligkeit seiner Umgebung bezogen. Flächen werden zu Papier, Linien bleiben.
- **Ergebnis** ([Aufnahmen](../../prototypen/spikes/papierdrache/aufnahmen.html), Abschnitt „Papier-Einfärbung“): Der Drache steht als kolorierte Zeichnung im gezeichneten Raum. Kräftige Farbschläge wie der Glutdrache überzeugen sofort; blasse wie Funken- und Himmelsdrache bleiben zart und heben sich weniger vom hellen Raum ab.
- **Offen:** Schraffur fehlt fast ganz, weil die Linien der Teile bleistiftgrau und dünn sind (die Linienfarbe selbst ist in der sechsten Runde nachgebessert). Die Flügelhaut endet über dem Rumpf mit einer geraden Kante. Eier und Schlüpflinge sind ungeprüft.

### Sechste Runde: Gliederfigur in der Darstellung

Die Gliederfigur des Spikes liegt seit dem 2026-11-13 im Paket (`packages/darstellung/src/figur/`). Der Spike nutzt das Paket und ist nur noch die Bühne zum Ausprobieren.

- **Aufbau in vier Teilen.** `gliederfigur(aussehen)` zerlegt den stehenden Drachen in Glieder mit Gelenken; Ebenen und Schnittformen sind Daten und ohne Browser prüfbar. `papierfigur(renderer, aussehen)` zeichnet die Teile einmal. `stellung(figur, bewegung, t)` liefert Gelenkwinkel, Fußziele und Morphs als Zahlen, `loese` daraus die Lage jedes Teils. `zeichneFigur` setzt die Teile in 2D zusammen und zeichnet Schatten und Klammern.
- **„Stellung“ statt „Pose“.** `Pose` heißt im Kern schon die Haltung (stehend, liegend, fressend …). Die Zahlen der Gliederfigur heißen deshalb Stellung.
- **Geprüft:** 119 Tests über alle fünf Arten, einen Mischling und vier Jungtiere: Kein Befehl des Zeichenplans geht beim Zerlegen verloren, Glieder bleiben am Gelenk verbunden, Knochen behalten ihre Länge, Füße sinken beim Gehen nicht ein, Übergänge springen nicht. Das Bild ist gegenüber dem Spike unverändert bis auf die Kantenglättung.
- **Dabei behoben:** Der Lindwurm hob sich beim Hinlegen leicht an, weil sein Bauch schon am Boden liegt.
- **Linienfarbe.** Die Lasur lässt die Tinte früher einsetzen: Auch die bleistiftgrauen Schuppenlinien der Teile werden braun. Echte Schraffur fehlt weiter.
- **Jungtiere** aller Baupläne lassen sich gliedern und bewegen ([Aufnahmen](../../prototypen/spikes/papierdrache/aufnahmen.html), „Andere Drachen“). Beim Fressen knickt der kurze Hals des Schlüpflings stark.
- **Laufzeit:** Das einmalige Zeichnen der Teile dauerte rund 0,5 s je Drache, gemessen nur im Aufnahme-Browser ohne Grafikkarte.
- **Offen:** Einbau in die App (Räume zeigen weiter gerenderte Einzelbilder und Bildfolgen), Boxtür-Pose, Eier.

### Siebte Runde: Fliegen, Flügelansatz, Klammern, Brücke zur App

Nach den Antworten des Auftraggebers vom 2026-11-13 (Klammern aus; Fliegen ist wichtig; blasse Farben bleiben; Oberfläche vollständig; gemischter Stand auf `main` erlaubt):

- **Fliegen:** Die Standfigur lässt sich nicht in den Flug drehen (Flügel gespreizt, Beine angezogen, Leib gestreckt). Deshalb gibt es je Drache eine zweite Figur, geschnitten aus der Flugpose. Der Flügelschlag kippt die Flügel um die Längsachse wie im Renderer: Die Spannweite staucht sich und schlägt unter den Rumpf durch. Drachen ohne Flügel schlängeln.
- **Flügelansatz:** Die Kante der Flughaut am Rücken wölbt sich in den Rumpf hinein; als Papierteil endet der Flügel in einem Bogen statt in einer geraden Linie.
- **Klammern:** abgeschaltet, als Option der Bühne erhalten.
- **Brücke zur App:** `figurBild` liefert die Figur in einer Stellung als Bild mit Bodenpunkt, Auflage, Anker und Auge wie die bisherigen Drachenbilder; Anker und Masken der Räume bleiben gültig.
- **Laufzeit:** Auf einer Grafikkarte (AMD Radeon 780M) kostet das Zeichnen der Teile rund 0,1 s je Figur; die zuvor gemessenen 0,5 s waren überwiegend die Musterberechnung, die jedes Drachenbild einmal braucht.
- Alles Weitere steht im [Umsetzungsdokument](papiertheater-umsetzung.md).

## 6 – Voll in den 90ern: Zeichentrick-Folie

**Leitbild:** Das Spiel sieht aus wie ein handgezeichneter Trickfilm der frühen 90er. Das ist eine zweite Lesart von „voll in den 90ern“.

- **Merkmale:** Hintergründe in Gouache gemalt. Alles Bewegliche (Drachen, Figuren, Gegenstände) liegt als Folie darüber: gleichmäßige Tuschekontur, Farbflächen, genau ein Schattenton, keine Verläufe.

| Bildart | Umsetzung |
|---|---|
| Übersicht, Innenräume | gemalte Hintergründe, flächiger als heute; Umzeichnen genügt |
| Gebäude, Requisiten, Figuren | Folien mit Kontur und Farbfläche |
| Drachen | Folien: Kontur, Farbflächen aus den Genen, ein Schattenton, Muster als flache Formen; die Teileprobe ist bereits zweitonig |
| Schatten-Ebenen | bleiben, hart begrenzt |
| Fenster und Schrift | können nah am heutigen Stand bleiben |

- **Stärken:**
  - Der Unterschied zwischen gemaltem Hintergrund und flacher Figur gehört zum Medium. Heute steht er als Mangel in der Beobachtungsliste („nicht aus einem Guss“).
  - Für den Drachen-Renderer der einfachste Stil: Farben und Muster kommen direkt aus den Genen, Konturen halten feine Formen lesbar.
  - ausdrucksstarke Gesichter, nah an Säule 1
  - Bewegung gehört zum Stil
- **Risiken:**
  - Der Ton kippt schnell ins Kindliche; das Porträt der Probe zeigt es.
  - Der Stil ist verbreitet. Ohne eigene Figurengestaltung bleibt er austauschbar.
  - Dieselbe Figur über viele Bilder gleich zu halten ist bei Folien auffälliger als bei Malerei.

## 7 – Farbholzschnitt um 1900

**Leitbild:** Das Spiel sieht aus wie die Farbholzschnitte und Plakate des Jugendstils.

- **Merkmale:** kräftige, fließende schwarze Konturen und wenige flache Druckfarben (Ocker, Ziegelrot, Salbeigrün, Petrol, Creme, Schwarz), dazu sichtbare Holzmaserung und leichter Passerversatz. Keine Verläufe.

| Bildart | Umsetzung |
|---|---|
| Übersicht | Vogelschau, zu dekorativen Flächen vereinfacht |
| Innenräume | Bühne mit flächigen Wänden in zwei bis drei Tönen |
| Gebäude, Requisiten, Figuren | Kontur und Fläche, freigestellt |
| Drachen | Kontur, flache Farben wie von eigenen Druckstöcken, Schuppen als geschnittenes Muster |
| Schatten-Ebenen | als flacher dunkler Ton oder als Schnittlinien |
| Fenster und Schrift | Rahmen und Überschriften im Jugendstil, Fließtext in einer ruhigen Antiqua |

- **Stärken:**
  - auffällig und in sich geschlossen, nimmt den KI-Eindruck stark
  - flach und konturiert, dadurch robust für Drachen aus Teilen: keine feine Schraffur, die sich beim Strecken verändert
  - kräftige Gen-Farben
  - das Umzeichnen eines vorhandenen Raums gelang sauber
- **Risiken:**
  - Die begrenzte Palette der Räume steht gegen frei vererbbare Drachenfarben. Der Drache braucht eigene Farben und kann aus dem Bild fallen.
  - Schwere Konturen und kräftige Flächen über viele Spielstunden; kleine Gegenstände werden grob.
  - Jahreszeiten und Lichtstimmungen gehen nur über den Wechsel der Flächenfarben.
  - Alle Bilder und Teile müssen neu entstehen.

## 8 – Feldskizzenbuch: Bleistift und Aquarell

**Leitbild:** Das Spiel ist das Reisetagebuch eines Naturforschers des 19. Jahrhunderts.

- **Merkmale:** lockere Bleistiftzeichnung mit leuchtenden, transparenten Aquarell-Lasuren. Das Papier bleibt für die Lichter frei, die Ränder laufen aus. Keine Tuschekontur, keine Schraffur.
- **Abgrenzung:** die farbige Schwester von Stil 2 und weicher als Stil 4.

| Bildart | Umsetzung |
|---|---|
| Übersicht | Vogelschau wie eine aquarellierte Karte im Reisetagebuch |
| Innenräume | Bühne, zu den Rändern hin auslaufend |
| Gebäude, Requisiten, Figuren | Aquarellstudien, freigestellt |
| Drachen | Teile weich laviert wie heute; der Farbverlauf des Renderers kann bleiben |
| Schatten-Ebenen | bleiben |
| Fenster und Schrift | Tagebuchseiten, Handschrift für Überschriften |

- **Stärken:**
  - volle Farbe bei gezeichnetem Charakter
  - der Drachen-Renderer kann fast so bleiben, wie er ist
  - nah am Thema Forschung und Zuchtbuch
- **Risiken:**
  - Am nächsten am heutigen Look. Aquarell ist ein häufiges KI-Motiv, der Gewinn an Eigenständigkeit ist hier am kleinsten.
  - Auslaufende Ränder vertragen sich schlecht mit Bühnen, die das Bild füllen.
  - Alle Bilder und Teile müssen neu entstehen.

## Vergleich

| Stil | Eigenständigkeit | Nimmt den KI-Eindruck | Gen-Farben lesbar | Drache aus Teilen | Passt zur Welt | Größtes Risiko |
|---|:-:|:-:|:-:|---|:-:|---|
| 1 VGA | + | + | ++ | unverändert, Shader über die Bühne | ++ | Detailverlust bei Faktor 4 |
| 2 Studienblatt | +++ | +++ | + | Schraffur-Teile und Lasur, ungeprüft | ++ | blasse Farben |
| 3 Buchmalerei | +++ | ++ | +++ | flächig mit Kontur, günstig | + | Stiltreue über viele Bilder, Stilbruch zur Welt |
| 4 Kupferstich | ++ | ++ | ++ | Schraffur-Teile und Lasur, ungeprüft | +++ | wirkt brav |
| 5 Papiertheater | +++ | ++ | ++ | Gliederfigur, günstig für Vierbeiner | +++ | Effekt muss aus der Bühne kommen, ungebaut |
| 6 Zeichentrick | + | + | +++ | Folie, am einfachsten | ++ | kindlicher Ton |
| 7 Farbholzschnitt | +++ | +++ | +++ | Kontur und Fläche, günstig | ++ | Drachenfarben gegen die Palette der Räume |
| 8 Feldskizze | + | + | ++ | wie heute | +++ | bleibt nah am heutigen Look |

Die Wertungen sind eine Einschätzung nach den Proben, keine Messung.

## Befunde aus den Proben

- **Der Inhalt zieht den Stil zurück.** Mit allgemeinen Stil-Sätzen („Renaissance study drawing“) blieben die ersten vier Kandidaten nah am jetzigen Look. Erst benannte Vorbilder (Leonardos Notizbücher und Dürers Federzeichnungen, Codex Manesse und Bestiarien, die Tafeln der Encyclopédie) und ausdrückliche Verbote (keine deckenden Flächen, keine Verläufe, keine Tiefe) trennten die Stile. Die Vorschläge der zweiten Runde gelangen mit dieser Bauart beim ersten Versuch.
- **Wörter ziehen Inhalte:** „about the size of a pony“ machte aus dem Drachen ein Pferd mit Flügeln.
- **Turbo genügt.** Das Basismodell brauchte 17–18 statt 6 Sekunden und traf den Stil nicht besser.
- **Gleiche Seeds geben über alle Stile fast denselben Bildaufbau.** Das macht den Vergleich fair.
- **Freigestellte Sprites und Graustufen-Teile** gelingen in allen Stilen. Die Teile unterscheiden sich vor allem in der Binnenzeichnung: weiche Schattierung, Stufen, Schraffur, Kontur oder zwei flache Töne.
- **Umzeichnen vorhandener Räume funktioniert in allen acht Stilen.** Das Kontor der App wurde als Bearbeitung in jeden Stil übertragen. Auf 1600 × 900 gestreckt (nicht zugeschnitten) liegen die Ergebnisse 0–8 Pixel neben der Vorlage, meist unter 5, gemessen über Kantenprofile. Anker und Hotspots der App blieben damit brauchbar; Masken und Flicken wären zu prüfen. Seed 1 war in allen acht Stilen eine Niete (das Original mit Flecken), Seed 2 sauber. Es braucht also mehrere Seeds und den Nieten-Filter.
- **Die Boxansicht** kam in jedem Stil als Guckkasten mit Vorderkante. Das Problem ist aus der Raum-Pipeline bekannt und dort über eine Blockout-Skizze gelöst.
- **Person im Raum:** Die Figur steht in allen Stilen stimmig im Raum. In Stil 2 trägt sie als Einzige Farbe, in Stil 5 ist sie ein Ausschnitt mit weißem Rand, in Stil 6 eine Folie vor gemaltem Grund.

## Mehrere Stile wählbar?

Die Roadmap fragt, ob mehrere Stile gleichzeitig ausgeliefert werden können.

- **Das 90er-Raster** ist ein Filter über der Bühne. Es lässt sich zu jedem Hauptstil als Darstellungsoption anbieten und kostet einen Shader und eine Pixelschrift.
- **Zwei gezeichnete Stile** bedeuten zwei Sätze Raumbilder, Sprites und Teile und doppelte Prüfung. Über das Umzeichnen ist der zweite Satz günstiger als ein Neuanfang, weil die Raumdaten bleiben. Stil 3 braucht eigene Kompositionen und damit eigene Raumdaten.
- **Papiertheater und Kupferstich** sind kein Entweder-oder: Stil 4 kann das Druckbild der Bögen von Stil 5 sein.

## Entscheidung und nächste Schritte

Der Auftraggeber hat am 2026-11-11 entschieden ([ADR 0015](../entscheidungen/0015-optik-papiertheater-in-kolorierter-federzeichnung.md)):

- **Bühnenform:** Papiertheater (5).
- **Druckbild:** kolorierte Federzeichnung (5c). Sie verbindet, was an Stil 2 und 8 gefiel: die Linie der Federzeichnung und die Farbe des Aquarells.
- **Papierteile:** keine Schnittkante und keine Tuschelinie, leichter Schatten. Beides zeichnet die Bühne.
- **Drachen:** Gliederfiguren aus Papier wie im Spike.

Nächste Schritte in dieser Reihenfolge:

1. **Papier-Einfärbung im Renderer:** liegt als Option vor (fünfte Runde). Zu prüfen bleibt, ob blasse und kräftige Gen-Farben auch in kleinen Bildern unterscheidbar bleiben.
2. **Gliederfigur in die Darstellung übernehmen:** begonnen (sechste Runde). Das Modul liegt in `packages/darstellung/src/figur/`; offen ist der Einbau in die Räume der App. Erst damit entfallen die Bildfolgen je Pose.
3. **Teile und Räume umzeichnen** (Abschnitt „Nach der Entscheidung“).

Nicht entschieden: Das 90er-Raster (1) bleibt eine mögliche Darstellungsoption, die Buchmalerei (3) ein Stil für Schmuckstücke wie Urkunden und Rassetafeln. Die übrigen Kandidaten (2, 4, 6, 7, 8) sind keine Hauptstile mehr; ihre Prompt-Bausteine bleiben in `stile.py`.

## Nach der Entscheidung

So entstehen alle Bilder im gewählten Stil:

1. **Stil-Satz einhängen.** `werkzeuge/raeume/bausteine.py` (`STIL`, `KAMERA`, Vorlagen für Bearbeitungen mit „painting style“), `werkzeuge/raeume/katalog.py` (`_STIL_SKIZZE` und zwölf Zeilen mit festem Stilverweis) und `werkzeuge/teile/teile_generieren.py` (`STIL`) beziehen ihre Sätze aus `werkzeuge/stile/stile.py`.
2. **Teilebibliothek** (20 Teile) in den Stil umzeichnen (`prototypen/spikes/papierdrache/teile_umzeichnen.py`, Maße und Metadaten bleiben gültig; ein erster Satz in 5c liegt unter `prototypen/spikes/papierdrache/teile/federaquarell/`) und den Renderer anpassen: Papier-Einfärbung, danach die Gliederfigur aus dem Spike.
3. **Räume umzeichnen** statt neu komponieren, wo der Aufbau bleiben darf: je Hintergrund zwei bis drei Seeds, Nieten-Filter, auf Bühnengröße strecken, Deckung mit `anker.py` prüfen. Heute liegen rund 130 Bilder in der App (ohne Schatten-Ebenen), 161 gewählte Ziele in der Raum-Pipeline.
4. **Sprites** (Gebäude, Requisiten, Figuren, Porträts) über den Baustein `objekt` neu erzeugen oder umzeichnen; Varianten (Ausbau, Winter, Inhalt) weiter als Bearbeitung der neuen Basis.
5. **Oberfläche** nachziehen: Rahmen, Fenster, Schrift, Mauszeiger.
6. **Lizenz** bleibt wie in ADR 0005: Qwen-Image 2.1 ist nicht-kommerziell lizenziert.
