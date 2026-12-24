# Prüfung Abenteuerlogik und Bildqualität 2026-12-24

Im Auftrag des Auftraggebers, geprüft von Claude Opus 5.6 auf Stand `f094a277`. An Code und Bildern wurde nichts geändert.

**Kennzeichnung:** *nachgespielt* = mit Aufrufen des Kerns ausgelöst; *gesehen* = am Bild oder im laufenden Spiel angesehen; *gezählt* = Auswertung der Daten oder Bilddateien; *gelesen* = nur aus Code und Texten geschlossen.

## Stand der Behebung (2026-12-24)

- **Abenteuerlogik:** A1–A13 behoben. „Umkehren zählt als Versuch“ und „alle Drachen speien Feuer“ bleiben wie entschieden.
- **Bilder behoben:** B1, B5–B12 und B15, bis auf eine schwache Schneekante der Übersicht (B1) und die Spitze des Leuchters in Laborstufe 2 (B12).
- **Bilder teilweise:** B2 (Spiel wählt Winterfassungen, 27 Bilder fehlen), B3 (7 Bilder fehlen), B4 (5 Bilder noch klein). Sie stehen mit Prompts in [Offene Bilder](../grafik/bilder-offen.md); das Kontingent von Nano Banana war erschöpft.
- **Nicht nachvollzogen:** B13 und die Tonkante im Regal aus B14 waren in den Bilddateien nicht zu erkennen.
- **Offen:** Vitrine aus B14 und B16, beide brauchen den Rechenserver ([Beobachtungen](../beobachtungen/raeume-und-bilder.md)).

Der Bericht darunter gibt den Stand vor der Behebung wieder.

## Urteil

Die Abenteuer sind technisch heil: Jedes Gerücht hat mindestens eine Quelle, keine Kette ist tot, kein Fassungsbild fehlt. Zwei Regeln lassen sich aber aushebeln oder führen ohne Hinweis ins Leere (A1, A2).

Die Räume sind scharf, alle Hintergründe liegen in doppelter Auflösung vor. Die Schwächen sind Flickstellen, Nähte und Farbbrüche, am deutlichsten in der Übersicht (B1). Bei den Szenenbildern stören die fehlende Jahreszeit (B2) und zwei verschiedene Zeichenstile (B3).

Blockierende Fehler (Absturz, verlorener Spielstand) wurden nicht gefunden.

## Schwer

### A1 – Aufgeben umgeht die Blessur (*nachgespielt*)
- **Befund:** Steinkreis-Kampf mit schwachem Wyvern, 60 Seeds: „allein“ endet 60-mal mit K. o. und Blessur, Aufgeben 0-mal mit Blessur. Wer kurz vor dem K. o. aufgibt, entgeht der Folge. Der Gruft-Kampf nutzt denselben Code.
- **Ursache:** `waehleImAusflug` (`kern/src/spiel/ausflug.ts:528`) vergibt die Blessur nur mit `eigenLp`; `werteProbeAus` (`abenteuer-probe.ts`) liefert es bei `'aufgegeben'` nicht.
- **Vorschlag:** Beim Aufgeben den Stand der Lebenspunkte mitgeben und dieselbe Regel anwenden. Vorher festlegen, ob Aufgeben mit vielen Lebenspunkten folgenlos bleibt (ADR 0037 und 0046 regeln es nicht).

### A2 – Materialspuren ohne Odila enden ohne Hinweis (*nachgespielt*)
- **Befund:** Laterne, Windharfe, Handschuh und Namensband lassen sich vor dem Besuch bei Odila bergen. Danach gibt es für Harzöl, Harfe, Bienenwachs und Kreideklippe keine Spur, nur „Diese Spur führt erst später weiter.“, und das Buch nennt keinen nächsten Schritt. Dass Odila fehlt, steht nirgends. Zugleich fällt das Wort „Bannstück“ unerklärt; für die Glocke ist das gelöst, für die anderen Einstiege nicht.
- **Ursache:** `nachStationen: ['odila-stube']` in `harzoel`, `odila-harfe`, `bienenwachs`, `kreideklippe` (auch `meilerasche`, dort praktisch nicht erreichbar).
- **Vorschlag:** Meldung mit Ziel („Odila am Bergsee weiß vielleicht mehr“) und im Buch die Spur zu Odila als nächsten Schritt.

### B1 – Übersicht: Farbbruch und Flickstellen (*gesehen*)
- **Sommer:** Die Seitenränder sind braun-entsättigt, die Mitte ist grün. Der Bruch geht links bei etwa 15 % und rechts bei etwa 85 % der Breite mitten durch den Wald.
- **Winter:** Im Schnee links der Mitte (um 32 % der Breite) ist eine Fleckkante sichtbar, auch im Spiel neben dem Kontor.
- **Alle Jahreszeiten:** Die Brücke steht neben dem Weg und führt nirgendwohin; der Bach endet unter ihr.
- **Vorschlag:** Sommerränder farblich angleichen, Schneekante übermalen, Brücke entfernen oder an den Weg anschließen. Als erstes Bild, das man sieht, hat die Übersicht Vorrang.

## Mittel

### Abenteuerlogik

| Nr. | Befund | Beleg | Vorschlag |
|---|---|---|---|
| A3 | **Nur eine offene Wahl in 25 von 133 Szenen**, fast die ganze Bannstück-Reihe. Wer die passende Eigenschaft nicht hat, sieht einen einzigen Knopf; die Doku verspricht zwei bis vier Wahlen (Liste unten) | *gezählt* | je Szene eine zweite Wahl ohne Bedingung, zuerst Odila und Glocke |
| A4 | **Kein Ausklang nach misslungener Probe in 15 Szenen.** Vorhanden ist er nur an Windscharte, Burgkeller und Klamm (Liste unten) | *gezählt* | `ausklang` an weiteren Proben |
| A5 | **Wildfang bei vollem Stall:** Freie Boxen werden nur beim Aufbruch geprüft (`expedition.ts:110`). Ist der Stall bis zur Rückkehr voll, kommt der Drache trotzdem: 4 Drachen auf 3 Plätzen, ohne Warnung oder Wahl | *nachgespielt* | Box beim Aufbruch freihalten oder bei der Rückkehr fragen |
| A6 | **Name zu früh verraten:** Im Gruft-Kampf heißt der Gegner immer „Grauschwinge“, auch bevor `odila-name` den Namen enthüllt (`ProbeFenster.svelte:92`) | *gelesen* | „Der Fahle“, bis der Name bekannt ist |
| A7 | **Bienen im Winter:** `handschuh-bode` und `handschuh-schwarm` (Bienenschwarm im Grünen) haben keine Jahreszeit | *gezählt* | Jahreszeit setzen oder Winterfassung; bei einer Sperre den Hinweis aus A2 mitdenken |

### Bilder

| Nr. | Befund | Beleg | Vorschlag |
|---|---|---|---|
| B2 | **Szenenbilder ohne Jahreszeit:** Im Winter liegt der Hof im Schnee, der Burggraben daneben blüht grün mit Heidekraut. Betrifft die meisten Szenen in Wald, Ruinen und am Bergsee | *gesehen* | nicht alles neu zeichnen: zuerst häufige Alltagsszenen mit Winterfassung |
| B3 | **Zwei Zeichenstile in einer Reihe:** Ältere Szenen sind blass mit viel Papier, neuere satt und dicht. Deutlich bei `steinkreis-nebel` und `steinkreis-harfe` (derselbe Ort) sowie `laterne-klippe` und `laterne-wiebke`. Odila trägt in `odila-harfe` und `odila-name` verschiedene Kleidung und Frisur | *gesehen* | blasse Bilder der Bannstück-Reihe angleichen |
| B4 | **Uneinheitliche Auflösung:** 78 Szenenbilder haben 960 × 640, 57 haben 1500 × 1000 (Vorgabe für neue) | *gezählt* | beim Angleichen aus B3 mit erledigen |
| B5 | **Fehlendes Bild:** `laterne-kessel` zeigt ersatzweise den Kai von `laterne-wiebke` (`app/src/raeume/ausfluege.ts:223`) | *gezählt* | eigenes Bild |
| B6 | **Box:** wolkenförmige Flickkanten an Rück- und rechter Wand, im Spiel über dem Drachenrücken sichtbar | *gesehen* | Wand übermalen |
| B7 | **Ställe:** Die dunklen Boxöffnungen haben harte senkrechte Kanten und je Box einen anderen Farbstich (Stufe 2 und 3); in Stufe 1 ein Gewebemuster | *gesehen* | Öffnungen einheitlich abdunkeln |
| B8 | **Trophäenzimmer:** sichtbare Naht zwischen den Abschnitten in Boden, Täfelung und Deckenleiste; Leuchter je Abschnitt verschieden, in Stufe 3 teils rosa-lila | *gesehen* | Abschnitte farblich angleichen, ein Leuchter für alle |
| B9 | **Weiße Fenster** ohne Ausblick und Jahreszeit in Box, Labor und Unterstand der Sonnenwiese; das Kontor hat einen Ausblick | *gesehen* | Ausblicke wie im Kontor |

## Gering

### Abenteuerlogik

| Nr. | Befund | Beleg |
|---|---|---|
| A8 | Weitere Szenen passen nicht in den Winter: `wald-pilze`, `post-sennhuette`, `nebelinseln-heide`, `koehlerin-meiler` | *gelesen* |
| A9 | `laterne-licht`: Der Docht flackert nach der Probe auf, `laterne-heimweg` nennt ihn gleich danach verglast und das Öl erstarrt | *gelesen* |
| A10 | Das Gerücht zur Gruft nennt sechs Bannstücke, andere Texte sieben (sechs lösbare und die Holzkugel) | *gelesen* |
| A11 | Die Fassung von `odila-stube` für die ruhende Grauschwinge ist nicht erreichbar | *gelesen* |
| A12 | `post-poststube` zeigt das Ziel des laufenden Ausflugs (etwa Bergsee), das Lebensbuch schreibt „in den Wald“ | *gelesen* |
| A13 | `handschuh-schwarm` und die Harfe lassen den Drachen etwas hochheben, ohne Flug zu verlangen | *gelesen* |

### Bilder

| Nr. | Befund | Beleg |
|---|---|---|
| B10 | Stadt: Die Scheune ist im Sommer rosa, im Herbst und Winter orange-braun. Am unteren Bildrand des Sommerbilds liegt ein schmaler Streifen gespiegelter Pixel | *gesehen* |
| B11 | Übersicht im Herbst: Fichten sind gelb-orange wie Laubbäume, einzelne zweifarbig. Gebäude haben kaum Bodenschatten und wirken aufgesetzt | *gesehen* |
| B12 | Labor: Die gestrichelten Ellipsen der leeren Stellplätze wirken wie Bildfehler; der Leuchter ragt vor Lehrtafel und Titelschild; Pflanzenbild in Stufe 3 verwaschen | *gesehen* |
| B13 | Kontor Stufe 1: Tonkante auf der Schreibtischplatte. Bruthaus Stufe 1: Flecken im Putz rechts | *gesehen* |
| B14 | Trophäenzimmer: Tonkante im Regal der Stufe 1, Vitrine in Stufe 1 und 3 perspektivisch unsauber | *gesehen* |
| B15 | Trainingsplatz im Winter sehr leer; Wassertrog im Händlerhof im Winter eisfrei | *gesehen* |
| B16 | Keine doppelte Auflösung haben Werkbank, Trainingsanlagen und Minispiel-Kulissen; auf 4K werden sie weicher | *gezählt* |

## Zu entscheiden, kein Fehler

- **Umkehren zählt als Versuch** (*nachgespielt*): Nach „Vor der Scharte abdrehen“ sinkt die Schwierigkeit der Windscharte von 36 auf 32; an der Sandbank streicht jedes „Muscheln sammeln“ ein falsches Feld. ADR 0024 zählt ausdrücklich jedes Erleben der Szene. Es kostet einen besonderen Tag, fühlt sich aber nicht wie Üben an.
- **Alle Drachen speien Feuer**, auch Arten mit Gift, Wind oder Erde. Für das Minispiel steht das schon in den Beobachtungen; die Abenteuertexte machen es ebenso.

## Reihenfolge

1. A1, A2 und A6: kleine Änderungen am Code, große Wirkung.
2. B1 und B5–B8: Bildkorrekturen am Bestand und das eine fehlende Bild.
3. A3 und A4: Textarbeit, am besten je Kette.
4. A5, A7, B2 und B3: brauchen vorher eine Entscheidung zu Umfang oder Regel.

## Listen

- **A3:** `glocke-kapelle`, `glocke-sichtung`, `glocke-mittag`, `glocke-giesshuette`, `glocke-barren`, `laterne-klippe`, `laterne-wiebke`, `odila-pfad`, `odila-stube`, `odila-harfe`, `odila-name`, `steinkreis-nebel`, `harfe-saiten`, `post-poststube`, `handschuh-ufer`, `handschuh-fund`, `handschuh-bode`, `handschuh-schwarm`, `namensband-lichtung`, `namensband-kreide`, `steinei-grat`, `steinei-meiler`, `gewoelbe-grundriss`, `gewoelbe-schluessel`, `gewoelbe-pforte`
- **A4:** `koehlerin-meiler`, `wrack-sandbank`, `reiter-graben`, `krone-steinkreis`, `glocke-schlucht`, `laterne-licht`, `laterne-bernstein`, `steinkreis-waechter`, `post-hafen`, `netzdieb-brandung`, `stern-krater`, `handschuh-spalte`, `namensband-wurzel`, `steinei-firn`, `gruft-begegnung`

## Umfang und Lücken

- **Abenteuer:** alle Ketten, Schatzsuchen und Expeditionen gelesen, die 133 Szenen per Skript ausgewertet, vier Verdachtsfälle nachgespielt (A1, A2, A5, Umkehren als Versuch).
- **Bilder:** Raumhintergründe einzeln angesehen, Szenenbilder am Kontaktbogen (nur wenige in groß). Im laufenden Spiel bei 1600 × 900: Übersicht, Kontor, Stall, Labor, Bruthaus, Box, Trainingsplatz, Stadt, Trophäenzimmer (erster Ausschnitt) und eine Abenteuerszene.
- **Nicht geprüft:** Händlerhof, Wächterhalle und Sonnenwiese im laufenden Spiel, Minispiel-Kulissen, Ansicht auf einem 4K-Bildschirm, Proben von Hand gespielt. Tests und Typprüfung liefen nicht, da kein Code geändert wurde.
