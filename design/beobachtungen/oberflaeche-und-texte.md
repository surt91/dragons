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
| Lange Fenster: Ei-Vergleich mit allen Geräten und die Tabellen des Skelettspiegels brauchen Scrollen | App-Bericht Teil 2 | beobachten | im Spieltest prüfen |
| Die „?“-Marken der Nachwuchs-Vorschau sitzen pauschal und passen nicht zu jeder Haltung (aufrechter Wyvern) | App-Bericht Teil 2 | beobachten | Lage aus der Geometrie des Drachen ableiten |
| Scrollende Fenster: Oben kann nach dem Scrollen eine halbe Zeile stehen bleiben (z. B. Lindwurm-Ei, Zeile unter dem Kopf); seit A6 rastet der Bildlauf auch unten nicht mehr ein, dort blendet der Inhalt aus | Oberflächen-Befunde 2026-11-15, A6 2026-12-27 | beobachten | im Spieltest prüfen, ob es stört; sonst oben ebenfalls ausblenden |
| Zuchtbuch bei 1280 × 720, gescrollt: Die rechte Seite endet über „Abstammung“, weil im Stammbaum keine freie Kante liegt (der Name steht mitten im hohen Kasten); die Seite ist knapp zur Hälfte gefüllt | Oberflächen-Befunde 2026-11-15 | beobachten | Stammbaum als eine Einheit behandeln oder den Namen oben in den Kasten setzen |
| Deckkatalog: „Verpaaren“ und „Kein Rüde gewählt.“ stehen doppelt, im Kasten „Gewählt“ und im Fuß | Oberflächen-Befunde 2026-11-15 | beobachten | eins davon streichen, wenn es im Spieltest stört |
| Meldungen im Raum: Die Platzwahl misst Hotspots als Rechtecke (große Gebäude zählen ganz); im Steinstall streift der Zettel oben links ein Namensschild | Oberflächen-Befunde 2026-11-15 | beobachten | genauer messen (Umriss), falls es stört |
| Technikfenster: Meistertechniken zeigen „Zum Trainingsplatz“ auch, wenn der Drache sie nicht lernen kann (falsche Rennklasse); den Grund nennt erst das Lehrauftrag-Fenster | App-Teil Trainingsplatz 2026-11-16 | beobachten | Knopf nur, wenn `technikLernGrund` des Kerns nichts einwendet (dafür müsste der Kern ihn je Technik-Id anbieten) |
| Schnellnavigation hat mit dem Trainingsplatz sieben Räume (Taste 7, erst ab der ersten Anlage); mit großer Schrift bricht die Leiste unter etwa 1425 px in zwei Zeilen um (ohne große Schrift ab 1200 px einzeilig) | App-Teil Trainingsplatz 2026-11-16 | beobachten | – |
| Briefsiegel ohne Bänder (`Siegel` mit `baender={false}`, Brieffenster): Der feste Zuschnitt 1 : 0,9 schneidet das Wachs knapp an (rot reicht bis 0,92 der Breite, die Rivalen-Siegel bis 0,93–0,97); im Dossier zeigt das Siegel deshalb jetzt die Bänder | Spieltest 2, Nr. 13 | beobachten | Zuschnitt je Siegel aus dem Bild messen (Wachshöhe in der Herkunft) statt fest |
| UI/UX-Review: 25 Befunde zu Navigation, Minispielen und Ästhetik | [UI/UX-Review 2026-12-26](../reviews/2026-12-26-ui-ux-review.md) | eingeplant vor 1.0 | [Taskliste](../taskliste-ui-ux/README.md) |
| Zurück im Browser, bevor der Spieler auf der Seite irgendetwas gedrückt hat: Chromium überspringt den Eintrag der von selbst geöffneten Gründung und verlässt die Seite (Schutz gegen Seiten, die das Zurück festhalten). Ab der ersten Eingabe schließt Zurück das Fenster. In Firefox noch nicht geprüft | U11, 2026-12-26 | beobachten | Firefox-Lauf am Phasenende; am Überspringen ist nichts zu ändern |
| Im Menü heißen die Einträge „Finanzen“ und „Trophäentruhe“, beide Fenster tragen aber noch den Titel „Truhe“ | Menü ordnen (U4) 2026-12-26 | beobachten | Fenstertitel angleichen |
| Die Karte des Lehrjahr-Tutorials liegt oben links über breiten Fenstern (etwa Anschlagbrett) und verdeckt dort Kopf und Reiter; über dem Menü ruht sie deshalb | Menü ordnen (U4) 2026-12-26 | beobachten | Karte über Fenstern einklappen oder an eine freie Ecke setzen |
| Fenster „Technik üben“: Üben lassen sich nur Kampftechniken, sie stehen aber als letzte Gruppe unter den Meistertechniken; bei 1280 × 720 muss man dafür rollen. Fällt mehr auf, seit Sattel und Plan direkt dorthin führen | Ausflug und Technik direkt erreichen (U9) 2026-12-27 | beobachten | Gruppen mit übbaren Techniken nach oben |
| Plan der Jahreszeit bei 1920 × 1080: Der Name im Schwerpunktfeld bricht mitten im Wort („Moosschwing-e: Spielen“); bei 1280 × 720 passt er | Ausflug und Technik direkt erreichen (U9) 2026-12-27 | beobachten | Feld breiter oder Name und Tätigkeit in zwei Zeilen |
| Codex und Atelier stehen nicht in der Oberflächenprüfung (`fenster.ts`). Probeweise aufgenommen, fallen auf: im Codex „Noch nicht im Gestüt“ auf den Karten unbekannter Arten mit Kontrast 3,4 : 1; im Atelier der Systemzeiger über dem Feld der Server-Adresse (`input type=url` fehlt in `grundlagen.css`) | Knopffarben (A8) 2026-12-27 | offen | beides beheben, dann beide Fenster in die Prüfung aufnehmen |
| Unterkante scrollender Fenster (A6): höchstens eine Zeilenhöhe leer, sonst Verlauf ins Papier (`lib/komponenten/schnittkante.ts`, `Schnittrand.svelte`). Beim Scrollen wechselt eine Spalte zwischen „ganze Zeile“ und Verlauf | A6 2026-12-27 | zur Abnahme | wirkt der Wechsel unruhig: immer ausblenden, dann entfällt das Messen der Zeilen |
