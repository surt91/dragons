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
| Meldungen im Raum: Die Platzwahl misst Hotspots als Rechtecke (große Gebäude zählen ganz); im Steinstall streift der Zettel oben links ein Namensschild | Oberflächen-Befunde 2026-11-15 | beobachten | genauer messen (Umriss), falls es stört |
| Technikfenster: Meistertechniken zeigen „Zum Trainingsplatz“ auch, wenn der Drache sie nicht lernen kann (falsche Rennklasse); den Grund nennt erst das Lehrauftrag-Fenster | App-Teil Trainingsplatz 2026-11-16 | beobachten | Knopf nur, wenn `technikLernGrund` des Kerns nichts einwendet (dafür müsste der Kern ihn je Technik-Id anbieten) |
| Schnellnavigation hat mit dem Trainingsplatz sieben Räume (Taste 7, erst ab der ersten Anlage); mit großer Schrift bricht die Leiste unter etwa 1425 px in zwei Zeilen um (ohne große Schrift ab 1200 px einzeilig) | App-Teil Trainingsplatz 2026-11-16 | beobachten | – |
| Briefsiegel ohne Bänder (`Siegel` mit `baender={false}`, Brieffenster): Der feste Zuschnitt 1 : 0,9 schneidet das Wachs knapp an (rot reicht bis 0,92 der Breite, die Rivalen-Siegel bis 0,93–0,97); im Dossier zeigt das Siegel deshalb jetzt die Bänder | Spieltest 2, Nr. 13 | beobachten | Zuschnitt je Siegel aus dem Bild messen (Wachshöhe in der Herkunft) statt fest |
| Gestütschronik (ADR 0052): Im Kontor liegt noch kein Buch dafür, der Weg führt über Menü, Jahreswertung und Pinnwand. Abzunehmen sind Auswahl und Gewicht der Momente, das Bild des Jahres, der Ort und die Texte (`daten/chronik.ts`) | Post-1.0, Gestütschronik 2026-12-24 | abzunehmen | gemaltes Buch im Regal des Kontors als Hotspot, falls gewünscht |
| Zurück im Browser, bevor der Spieler auf der Seite irgendetwas gedrückt hat: Chromium überspringt den Eintrag der von selbst geöffneten Gründung und verlässt die Seite (Schutz gegen Seiten, die das Zurück festhalten). Ab der ersten Eingabe schließt Zurück das Fenster. In Firefox noch nicht geprüft | U11, 2026-12-26 | beobachten | Firefox-Lauf am Phasenende; am Überspringen ist nichts zu ändern |
| Unterkante scrollender Fenster (A6): Solange Inhalt folgt, blendet er unten immer über gut eine Zeile ins Papier aus (`lib/komponenten/Schnittrand.svelte`), in jeder Fensterart und bei jeder Zahl von Spalten | A6 2026-12-27 | zur Abnahme | – |
| Im Rennen überdecken sich die Wimpel der Gegner auf der Streckenleiste in den ersten Sekunden, wenn das Feld dicht beieinander liegt (Platz 2 halb hinter 3); die Prüfung `55-bodenrennen` sieht deshalb erst nach 8 s hin | Abschlussprüfung 2027-01-01 | beobachten | Wimpel bei zu kleinem Abstand auseinanderrücken |
| Browser-Prüfung „Vollbild: ab dem ersten Tippen“ war in einem von zwei vollen Läufen rot, danach einzeln 12 von 12 grün; Ursache nicht geklärt, vermutet: Das nächste Tippen kommt, bevor das Verlassen des Vollbilds verarbeitet ist | Abschlussprüfung 2027-01-01 | beobachten | bei Wiederholung in der Prüfung auf das Ereignis warten |
| Hintergrundmusik fehlt | Spieltest 2027-01-01 | liegt beim Auftraggeber | entschieden 2027-01-01: Lyria im Gemini-Abo testen; Prompts in [Klang und Musik](../oberflaeche/klang-und-musik.md#musik) |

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
| Spielen ohne Netz am iPhone (Safari 27.2, 2027-01-01) geprüft und in Ordnung: alle Pakete heruntergeladen (246 MB), Start ohne erreichbaren Server samt Gestüt, Bildern und Ton, Wechsel zur neuen Fassung. Offen: dasselbe vom Startbildschirm und im Flugmodus | ADR 0069, 2026-12-29 | offen | nach der ersten Veröffentlichung von Hand |
| Zielschießen am iPhone (Safari 27.2): Kreuz folgt dem Steuerknüppel, Laden mit dem zweiten Finger und Schuss gehen zugleich. Geprüft mit nachgestellten Fingern, nicht mit echten Daumen | Gerätetest 2027-01-01 | beobachten | nach der ersten Veröffentlichung einmal von Hand |
| Das iPhone zeigte auf dem Startbildschirm ein „D“ statt des Symbols, obwohl es hinterlegt und abrufbar war. Vermutung: iOS holt es außerhalb des Tabs und lehnt dort das selbst ausgestellte Zertifikat der Gerätetests ab | Auftraggeber 2026-12-29 | offen | mit gültigem Zertifikat (nach der ersten Veröffentlichung) neu zum Startbildschirm hinzufügen |
| Mitlaufende Zahlen auf dem iPhone (Safari): Ändert sich ein Text in jedem Bild, ordnet Safari die ganze Spielfläche neu an, und das Spiel läuft mit halber Bildrate, obwohl das Skript nur 1–2 ms braucht. Im Rennen war es die Uhr; seit 2026-12-29 steht sie in einem abgeschotteten Kasten (`.laufzahl`, `stil/bausteine.css`). Bilder/s am iPhone 12 Pro Max, vor den Verbesserungen (`e7c0e37d`) → danach → mit Kasten: Rennen 8–10 → 30 → 59, Bodenrennen 4–5 → 31 → 58, Feldrennen 1 → 27 → 54. Schau, Kampf, Echtzeit-Kampf und Zielschießen: 54–61 | Messung 2026-12-29, [Skill](../../.agents/skills/handys-verbinden/SKILL.md) | beobachten | neue Uhren und Zähler, die in jedem Bild laufen, als `.laufzahl` |
| Safari ab iOS 27 führt JavaScript auf http-Seiten absichtlich ohne JIT aus ([WebKit 324968](https://bugs.webkit.org/show_bug.cgi?id=324968)): Über den Devserver im Heimnetz dauert ein Schuppenmuster am iPhone 12 Pro Max 17 s statt 0,2 s, die Drachen fehlen entsprechend lange | ADR 0066, Messung 2026-12-28 | offen | iPhones nur über https testen und dort nachmessen; Leistung am iPhone über http sagt nichts aus |
| Firefox am Pixel 7 Pro bleibt der langsamste Fall. Gemessen in der gebauten Fassung, `?demo=ausgebaut#/haendlerhof`, einzelne Läufe: alle drei Drachen da nach etwa 5 bis 8 s (vorher 24), 60 Bilder/s bei 30 je Drache (vorher 33 bei 8). Läuft das Gerät warm und drosselt auf den halben Takt oder darunter, sind es rund 45 bis 70 bei 8 bis 15 je Drache. Chrome gedrosselt: 41 bis 55 bei 21 bis 27; iPhone 12 Pro Max (Safari, https): 60 bei 30, alle da nach etwa 3 s (vorher 8,4), auch mit 12 ms Zusatzlast je Bild | ADR 0066, Messung 2026-12-28/29 | beobachten | in Firefox zählen die Pixel, nicht die Aufrufe (Scheiben zusammenzufassen brachte nichts); nächster Hebel wäre eine geringere Auflösung in den langsamen Stufen von `lib/bewegungstempo.ts`. Ein wirklich schwächeres Gerät ist nicht erprobt |
| Große Schrift: Der Fuß des Steckbriefs braucht zwei Zeilen und nimmt dem Inhalt Platz | ADR 0066, 2026-12-28 | beobachten | seltene Knöpfe in ein Menü |
