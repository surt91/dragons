# Oberfläche und Texte

Spieltexte (ADR 0016), Fenster, Schrift, Zeiger, Meldungen, Briefe. Regeln: [Texte und Hilfen](../oberflaeche/texte-und-hilfen.md), Gestaltung: [Papiertheater, Abschnitt 5.3](../grafik/papiertheater-umsetzung.md#53-oberfläche). Regeln und Status: [README](README.md).

## Texte und Briefe

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| Paarungsbuch bleibt das wortreichste Fenster (Auswahllisten, Kennzahlen, Gene je möglichem Kind) – Gene der Kinder jetzt eingeklappt | App-Bericht Texte | beobachten | Kennzahlen als Tafel; Gene nur bei Unterschieden |
| Beschreibungen von Tätigkeiten und Techniken aus dem Kern werden nicht mehr gezeigt (Info-Zeichen statt Text); die Technik-Beschreibungen sind eher Stimmung | App-Bericht Texte | beobachten | eine Zeile Stimmungstext je Technik zurückholen, falls er fehlt |
| Der Spielstand „Jahr 8, Frühling“ hat 154 ungelesene Briefe; die Post zeigt dann nur noch „neu“ | Fensterproben Papiertheater 2026-11-13 | beobachten | prüfen, ob Briefe sich zu schnell stapeln (Sammelbriefe, alte Routinebriefe automatisch als gelesen) |
| Ton der Briefe: der Titel des Ergebnisfensters („Urkunde: …“) weicht vom neuen Betreff ab | Ton-System 2026-11-13 (1c2563d) | beobachten | Briefpapier nach dem Ton ist umgesetzt (`c8ca996`) |
| Abenteuerbuch: Die Anmerkung zu einem gegangenen geöffneten Weg sagt „unser Drache“, weil nicht gespeichert ist, welcher Drache ihn gegangen ist (`ErlebteSzene.ersterDrache` merkt nur den Drachen des ersten Besuchs); seit den Abenteuern (ADR 0032) im Spiel zu sehen | Spieltest 2, Nr. 16 | beobachten | den Drachen der Wahl in `ErlebteSzene` merken, wenn der Name fehlt |

## Fenster, Schrift und Zeiger

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| „Gestüt gründen“ bei 1280 × 720: Auf dem Blatt der Urkunde und in der Werkstatt muss man scrollen (Urkunde ragt unter den Rand, lange Gen-Gruppen); mit großer Schrift schon bei den Wappen | Spielstart 2026-11-17 | beobachten | Urkunde kleiner setzen oder ihre Vorschau einklappbar; Werkstatt-Gruppen „Leistung“ und „Gesundheit“ teilen |
| Wappen: Liegen Feld und Figur unter Kontrast 2, bekommt die Figur von selbst einen Rand, und eine Zeile sagt es; nicht verboten | Wappen 2026-11-17 | beobachten | im Spieltest prüfen, ob der Rand gefällt oder eine Warnung genügt |
| Siegel des Gestüts: gemalt je Figur, getönt; Figur im Wappen (gezeichnet) und im Siegel (gemalt) sind sich ähnlich, nicht gleich. Die Krone der ersten Fassung ähnelt dem Zeichen von Haus Ammerland (ihr Siegel ist bewusst schlicht) | Wappen 2026-11-17 | beobachten | bei Bedarf Figur und Prompt angleichen |
| Lange Fenster: Ei-Vergleich mit allen Geräten und die Tabellen des Skelettspiegels brauchen Scrollen; der Knopf „Vermitteln“ im Steckbrief liegt weit unten | App-Bericht Teil 2 | beobachten | im Spieltest prüfen |
| Die „?“-Marken der Nachwuchs-Vorschau sitzen pauschal und passen nicht zu jeder Haltung (aufrechter Wyvern) | App-Bericht Teil 2 | beobachten | Lage aus der Geometrie des Drachen ableiten |
| Einspaltige Fenster: Nach dem Scrollen rastet die Unterkante an einer ganzen Zeile ein, oben kann eine halbe Zeile stehen bleiben (z. B. Lindwurm-Ei, Zeile unter dem Kopf) | Oberflächen-Befunde 2026-11-15 | beobachten | im Spieltest prüfen, ob es stört; sonst oben ebenfalls einrasten |
| Zuchtbuch bei 1280 × 720, gescrollt: Die rechte Seite endet über „Abstammung“, weil im Stammbaum keine freie Kante liegt (der Name steht mitten im hohen Kasten); die Seite ist knapp zur Hälfte gefüllt | Oberflächen-Befunde 2026-11-15 | beobachten | Stammbaum als eine Einheit behandeln oder den Namen oben in den Kasten setzen |
| Deckkatalog: „Verpaaren“ und „Kein Rüde gewählt.“ stehen doppelt, im Kasten „Gewählt“ und im Fuß | Oberflächen-Befunde 2026-11-15 | beobachten | eins davon streichen, wenn es im Spieltest stört |
| Meldungen im Raum: Die Platzwahl misst Hotspots als Rechtecke (große Gebäude zählen ganz); im Steinstall streift der Zettel oben links ein Namensschild | Oberflächen-Befunde 2026-11-15 | beobachten | genauer messen (Umriss), falls es stört |
| Große Bildschirme (4k ohne Systemskalierung): Fenster, Leiste und Szenenbilder wirkten winzig, weil alles in `rem` bei festen 16 px stand. Die Grundgröße wächst jetzt oberhalb von 1920 × 1080 mit dem kleineren Maß von Breite und Höhe mit (`grundlagen.css`, bis 2,5 rem; „große Schrift“ multipliziert darauf). Medienabfragen in `rem` messen weiter mit 16 px, darum zeigt die Leiste bei 4k ihre Beschriftungen | Spieltest 2026-12-02 | zur Abnahme | **Auftraggeber 2026-12-07:** prüft er später am 4k-Monitor; Drachenbilder in Fenstern sind in festen Pixeln gemalt und können bei 4k weich wirken |
| Technikfenster: Meistertechniken zeigen „Zum Trainingsplatz“ auch, wenn der Drache sie nicht lernen kann (falsche Rennklasse); den Grund nennt erst das Lehrauftrag-Fenster | App-Teil Trainingsplatz 2026-11-16 | beobachten | Knopf nur, wenn `technikLernGrund` des Kerns nichts einwendet (dafür müsste der Kern ihn je Technik-Id anbieten) |
| Schnellnavigation hat mit dem Trainingsplatz sieben Räume (Taste 7, erst ab der ersten Anlage); bei 1280 px und großer Schrift bricht die Leiste schon in zwei Zeilen um | App-Teil Trainingsplatz 2026-11-16 | beobachten | – |
| Briefsiegel ohne Bänder (`Siegel` mit `baender={false}`, Brieffenster): Der feste Zuschnitt 1 : 0,9 schneidet das Wachs knapp an (rot reicht bis 0,92 der Breite, die Rivalen-Siegel bis 0,93–0,97); im Dossier zeigt das Siegel deshalb jetzt die Bänder | Spieltest 2, Nr. 13 | beobachten | Zuschnitt je Siegel aus dem Bild messen (Wachshöhe in der Herkunft) statt fest |
| Gestütschronik (ADR 0052): Im Kontor liegt noch kein Buch dafür, der Weg führt über Menü, Jahreswertung und Pinnwand. Abzunehmen sind Auswahl und Gewicht der Momente, das Bild des Jahres, der Ort und die Texte (`daten/chronik.ts`) | Post-1.0, Gestütschronik 2026-12-24 | abzunehmen | gemaltes Buch im Regal des Kontors als Hotspot, falls gewünscht |
