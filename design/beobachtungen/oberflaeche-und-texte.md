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
| Abzeichen am Zeilenanfang (Anschlagbrett, Techniken) stehen etwa 3 px weiter rechts als der Text darunter (`margin-inline` in `.abzeichen`) | Fehlersuche an den Abnahmebildern 2026-12-27 | beobachten | am Zeilenanfang ohne linken Außenabstand, wie beim Abzeichen „neu“ |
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
| Gestütschronik (ADR 0052): Im Kontor liegt noch kein Buch dafür, der Weg führt über Menü, Jahreswertung und Pinnwand. Abzunehmen sind Auswahl und Gewicht der Momente, das Bild des Jahres, der Ort und die Texte (`daten/chronik.ts`) | Post-1.0, Gestütschronik 2026-12-24 | abzunehmen | gemaltes Buch im Regal des Kontors als Hotspot, falls gewünscht |
| Zurück im Browser, bevor der Spieler auf der Seite irgendetwas gedrückt hat: Chromium überspringt den Eintrag der von selbst geöffneten Gründung und verlässt die Seite (Schutz gegen Seiten, die das Zurück festhalten). Ab der ersten Eingabe schließt Zurück das Fenster. In Firefox noch nicht geprüft | U11, 2026-12-26 | beobachten | Firefox-Lauf am Phasenende; am Überspringen ist nichts zu ändern |
| Im Menü heißen die Einträge „Finanzen“ und „Trophäentruhe“, beide Fenster tragen aber noch den Titel „Truhe“ | Menü ordnen (U4) 2026-12-26 | beobachten | Fenstertitel angleichen |
| Unterkante scrollender Fenster (A6): Solange Inhalt folgt, blendet er unten immer über gut eine Zeile ins Papier aus (`lib/komponenten/Schnittrand.svelte`), in jeder Fensterart und bei jeder Zahl von Spalten | A6 2026-12-27 | zur Abnahme | – |

## Tablet

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| Nichts davon lief auf einem echten Gerät: Größe der Tippflächen, Schrift bei 14 px, Ruckeln beim Wischen, langes Drücken in Safari auf dem iPad | ADR 0064, 2026-12-28 | offen | im Heimnetz über `app-netz` öffnen, Räume, Rennen, Zielschießen und Echtzeit-Kampf spielen |
| Beim Wischen gleitet der Raum nicht nach, er steht mit dem Finger | ADR 0064, 2026-12-28 | beobachten | auslaufen lassen, falls es sich zäh anfühlt |
| Was in der Statuszeile nur beim Überfahren steht, sieht ein Finger nicht; dafür gibt es das Auge (alle Hotspots) | ADR 0064, 2026-12-28 | beobachten | im Spieltest fragen, ob jemand etwas nicht gefunden hat |
| Zwei Spieler im Echtzeit-Kampf an einem Tablet: zwei Finger zugleich wirken (Test), ob beide bequem daran Platz haben, ist offen | ADR 0064, 2026-12-28 | offen | auf dem Gerät zu zweit spielen |
| Große Schrift bei 1024 × 680: alles erreichbar, aber viel Scrollen, weil die Leiste zwei Zeilen braucht; lange Drachennamen sind im Bänderkampf gekürzt | Durchsicht aller Fenster, 2026-12-28 | beobachten | Leiste auch dort einzeilig (Zeichen ohne Namen), falls es stört |

## Smartphone

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| Auf echten Geräten erst teilweise erprobt (Pixel 7 Pro; iPhone 12 Pro Max in Safari: Händlerhof, Abenteuer, Gründung und Werkstatt angesehen, 2026-12-28): in Safari Leisten, langes Drücken und Minispiele, Größe der Tippflächen (Leiste ab 31 px), Erreichbarkeit mit dem Daumen, Start vom Startbildschirm | ADR 0066, 2026-12-28 | offen | im Heimnetz über `app-netz` öffnen und einen Spieltag durchspielen |
| Mitlaufende Zahlen auf dem iPhone (Safari): Ändert sich ein Text in jedem Bild, ordnet Safari die ganze Spielfläche neu an, und das Spiel läuft mit halber Bildrate, obwohl das Skript nur 1–2 ms braucht. Im Rennen war es die Uhr; seit 2026-12-29 steht sie in einem abgeschotteten Kasten (`.laufzahl`, `stil/bausteine.css`). Bilder/s am iPhone 12 Pro Max, vor den Verbesserungen (`e7c0e37d`) → danach → mit Kasten: Rennen 8–10 → 30 → 59, Bodenrennen 4–5 → 31 → 58, Feldrennen 1 → 27 → 54. Schau, Kampf, Echtzeit-Kampf und Zielschießen: 54–61 | Messung 2026-12-29, [Skill](../../.agents/skills/handys-verbinden/SKILL.md) | beobachten | neue Uhren und Zähler, die in jedem Bild laufen, als `.laufzahl` |
| Kampf und Echtzeit-Kampf laufen in Chrome am Pixel 7 Pro nicht flüssig, sobald das Gerät warm ist (Drosselstufe 1: rund 27 Bilder/s, kühl 43). Eine geringere Auflösung hilft dort nicht, das Spiel nimmt sie von selbst zurück; vermutlich kosten die beiden großen Papierfiguren | Android-Prüfung 2026-12-29 | offen | im Profil nachsehen; Umfang der Figuren je Bild senken oder Teile der Bewegung vormalen wie bei den Gegnern im Feldrennen (`rennen/gegnerbilder.ts`) |
| Leiste links am Smartphone: „Trainingsplatz“ füllt den Knopf bis an den Rand (850 × 411 und 897 × 414) | Android-Prüfung 2026-12-29 | offen | schmalere Schrift oder Trennstelle für lange Namen |
| Safari ab iOS 27 führt JavaScript auf http-Seiten absichtlich ohne JIT aus ([WebKit 324968](https://bugs.webkit.org/show_bug.cgi?id=324968)): Über den Devserver im Heimnetz dauert ein Schuppenmuster am iPhone 12 Pro Max 17 s statt 0,2 s, die Drachen fehlen entsprechend lange | ADR 0066, Messung 2026-12-28 | offen | iPhones nur über https testen und dort nachmessen; Leistung am iPhone über http sagt nichts aus |
| Firefox am Pixel 7 Pro bleibt der langsamste Fall. Gemessen in der gebauten Fassung, `?demo=ausgebaut#/haendlerhof`, einzelne Läufe: alle drei Drachen da nach etwa 5 bis 8 s (vorher 24), 60 Bilder/s bei 30 je Drache (vorher 33 bei 8). Läuft das Gerät warm und drosselt auf den halben Takt oder darunter, sind es rund 45 bis 70 bei 8 bis 15 je Drache. Chrome gedrosselt: 41 bis 55 bei 21 bis 27; iPhone 12 Pro Max (Safari, https): 60 bei 30, alle da nach etwa 3 s (vorher 8,4), auch mit 12 ms Zusatzlast je Bild | ADR 0066, Messung 2026-12-28/29 | beobachten | in Firefox zählen die Pixel, nicht die Aufrufe (Scheiben zusammenzufassen brachte nichts); nächster Hebel wäre eine geringere Auflösung in den langsamen Stufen von `lib/bewegungstempo.ts`. Ein wirklich schwächeres Gerät ist nicht erprobt |
| Die bisherigen Bildraten der Rennen auf dem iPhone stammen von der kleinen Bühne der Entwicklerseite (bei 844 × 390 rund ein Drittel der Pixel des Spiels). Seit 2026-12-29 füllt die Bühne dort auf dem Smartphone wie im Spiel | Untersuchung 2026-12-29 | offen | Rennen, Bodenrennen und Feldrennen am iPhone neu messen; mit älteren Werten nicht vergleichbar |
| K.-o.-Kampf zu zweit auf dem Telefon: Das Bild füllt nur 43 % (844 × 390) bzw. 27 % (667 × 331), weil die beiden Steuerkreuze die Breite nehmen | Untersuchung 2026-12-29 | offen | Kreuze schmaler oder durchscheinend über dem Bildrand; der Steuerknüppel geht auch ohne sie |
| Schau: Titel auf den gesteckten Wertungstafeln („Standard“, „Glanz“) sind bei 667 × 331 nicht zu lesen, die Zahlen schon | ADR 0066, 2026-12-28 | offen | Tafeln auf dem Telefon größer stecken |
| Schaumeisterschaft, Finalring auf dem Smartphone (iPhone 12 Pro Max): Die Rangliste links verdeckt das Namensschild eines Gegners am linken Rand der Bahn, und die Punkte rechts schneiden die Sprechblase der mittleren Richterin an | iPhone-Prüfung 2026-12-29 | offen | Rangliste am Smartphone einzeilig je Drache, Sprechblase nach links klappen |
| Große Schrift: Der Fuß des Steckbriefs braucht zwei Zeilen und nimmt dem Inhalt Platz | ADR 0066, 2026-12-28 | beobachten | seltene Knöpfe in ein Menü |
