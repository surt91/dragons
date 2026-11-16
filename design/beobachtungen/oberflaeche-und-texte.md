# Oberfläche und Texte

Spieltexte (ADR 0016), Fenster, Schrift, Zeiger, Meldungen, Briefe. Regeln: [Texte und Hilfen](../oberflaeche/texte-und-hilfen.md), Gestaltung: [Papiertheater, Abschnitt 5.3](../grafik/papiertheater-umsetzung.md#53-oberfläche). Regeln und Status: [README](README.md).

## Texte und Briefe

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| Info-Zeichen-Dichte: Ei-Vergleich und Anschlagbrett tragen je etwa zwölf Zeichen, Labortafel zehn – im Spieltest prüfen, ob das unruhig wirkt | App-Bericht Texte | beobachten | je Fenster nur das erste Vorkommen; notfalls Zeichen nur an Überschriften |
| Paarungsbuch bleibt das wortreichste Fenster (Auswahllisten, Kennzahlen, Gene je möglichem Kind) – Gene der Kinder jetzt eingeklappt | App-Bericht Texte | beobachten | Kennzahlen als Tafel; Gene nur bei Unterschieden |
| Beschreibungen von Tätigkeiten und Techniken aus dem Kern werden nicht mehr gezeigt (Info-Zeichen statt Text); die Technik-Beschreibungen sind eher Stimmung | App-Bericht Texte | beobachten | eine Zeile Stimmungstext je Technik zurückholen, falls er fehlt |
| Bindungsmomente aus alten Spielständen haben kein `folgen` und zeigen nur die Stufe | App-Bericht Texte | beobachten | erledigt sich mit neuen Spielständen |
| Die Prüfung „keine erklärenden Absätze“ liest Quelltexte: Sie misst ganze `p`/`li`/`dd` samt beider `{#if}`-Zweige und zwingt manchmal zu `div` statt `li` | App-Bericht Texte | beobachten | Zweige getrennt messen oder gerenderte Vorführstände prüfen |
| Sprachfehler in Spieltexten des Kerns: „des Funkendraches“ (Farbschlag-Urkunde, richtig „des Funkendrachen“), „in der Dorfrennen“ (Halterbrief, richtig „im Dorfrennen“), „ist das Wintersonnwende“ (Einladung, richtig „ist die Wintersonnwende“); „Ruf +0“ in der Liste der Ehrungen | Fensterproben Papiertheater 2026-11-13 | offen | Texte im Kern korrigieren; Ruf-Zeile bei 0 weglassen |
| Der Spielstand „Jahr 8, Frühling“ hat 154 ungelesene Briefe; die Post zeigt dann nur noch „neu“ | Fensterproben Papiertheater 2026-11-13 | beobachten | prüfen, ob Briefe sich zu schnell stapeln (Sammelbriefe, alte Routinebriefe automatisch als gelesen) |
| Ton der Briefe: der Titel des Ergebnisfensters („Urkunde: …“) weicht vom neuen Betreff ab | Ton-System 2026-11-13 (1c2563d) | beobachten | Briefpapier nach dem Ton ist umgesetzt (`c8ca996`) |
| Texte der Pinnwand (Gruppen, Zeilen wie „Gerücht: Küste.“, „Bei Flugjockey Wendel: 2 von 6 Wochen.“), Schlagzeilen der Zeitungsausschnitte („Hof Wolkenweid stellt Sonnenfleck vor“, „Abschied von Löwenzahn“, „{Aushängeschild} siegt im Regionalrennen“), Katalog „Pinnwand“ und „Dossier“, leere Mappe „Noch nicht begegnet“ | Zweig `kontor-arbeitswand` 2026-11-17 (ADR 0030) | zur Abnahme | `PINNWAND_TEXTE`, `AUSSCHNITT_TEXTE` (`kern/…/daten/pinnwand.ts`), `katalog.ts`; Schlagzeile mit dem Gestütsnamen („Kaltfurt siegt …“) statt des Drachens ginge über einen Kurznamen je Gestüt |

## Fenster, Schrift und Zeiger

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| „Gestüt gründen“ bei 1280 × 720: Auf dem Blatt der Urkunde und in der Werkstatt muss man scrollen (Urkunde ragt unter den Rand, lange Gen-Gruppen); mit großer Schrift schon bei den Wappen | Spielstart 2026-11-17 | beobachten | Urkunde kleiner setzen oder ihre Vorschau einklappbar; Werkstatt-Gruppen „Leistung“ und „Gesundheit“ teilen |
| Wappen (Nachtrag 2026-11-17): Palette aus zwanzig Farben, vierundzwanzig Figuren und ihre Namen sind vorläufig; die Figuren Klaue und Schweif sind in Briefgröße am schwächsten zu erkennen; die Farbfelder sind bei 1280 × 720 mit normaler Schrift nur gut 1,3 rem groß | Wappen 2026-11-17 | zur Abnahme | Namen und Auswahl mit dem Auftraggeber durchgehen; Figuren nachzeichnen |
| Wappen: Liegen Feld und Figur unter Kontrast 2, bekommt die Figur von selbst einen Rand, und eine Zeile sagt es; nicht verboten | Wappen 2026-11-17 | beobachten | im Spieltest prüfen, ob der Rand gefällt oder eine Warnung genügt |
| Siegel des Gestüts: gemalt je Figur, getönt; Figur im Wappen (gezeichnet) und im Siegel (gemalt) sind sich ähnlich, nicht gleich. Die Krone der ersten Fassung ähnelt dem Zeichen von Haus Ammerland (ihr Siegel ist bewusst schlicht) | Wappen 2026-11-17 | beobachten | bei Bedarf Figur und Prompt angleichen |
| Wappen ändern (Idee des Auftraggebers, Malerin): Alte Briefe und die Gründungsurkunde zeigen immer das aktuelle Wappen aus dem Stand | Wappen 2026-11-17 | offen | beim Bau des Dienstes entscheiden, ob die Urkunde das alte Wappen behält |
| Werkstatt: Die Auswahl je Anlage ist ein Ausklappfeld mit Name und Punkten („Stufe 3 (+16)“); Leistungsanlagen heißen „Stufe 0–5“, ohne was sie im Attribut bringen | Spielstart 2026-11-17 | zur Abnahme | Wirkung als Zahl („Odem-Kraft +7“) aus dem Katalog; Erklärungen je Gen aus dem Gen-Katalog als Info-Einträge |
| Der Name des Züchters steht auf der Urkunde, aber noch in keinem Brief | Spielstart 2026-11-17 | offen | Anrede in amtlichen Briefen („Sehr geehrte …“) |
| Lange Fenster: Ei-Vergleich mit allen Geräten und die Tabellen des Skelettspiegels brauchen Scrollen; der Knopf „Vermitteln“ im Steckbrief liegt weit unten | App-Bericht Teil 2 | beobachten | im Spieltest prüfen |
| Die „?“-Marken der Nachwuchs-Vorschau sitzen pauschal und passen nicht zu jeder Haltung (aufrechter Wyvern) | App-Bericht Teil 2 | beobachten | Lage aus der Geometrie des Drachen ableiten |
| Der Treffertest der Bühne beachtet Masken nicht: Ein Klick auf den vom Pult verdeckten Teil eines großen Tiers öffnet die Kinderstube statt des Paarungsbuchs | Umsetzung offene Punkte | offen | Masken im Treffertest berücksichtigen |
| Einspaltige Fenster: Nach dem Scrollen rastet die Unterkante an einer ganzen Zeile ein, oben kann eine halbe Zeile stehen bleiben (z. B. Lindwurm-Ei, Zeile unter dem Kopf) | Oberflächen-Befunde 2026-11-15 | beobachten | im Spieltest prüfen, ob es stört; sonst oben ebenfalls einrasten |
| Zuchtbuch bei 1280 × 720, gescrollt: Die rechte Seite endet über „Abstammung“, weil im Stammbaum keine freie Kante liegt (der Name steht mitten im hohen Kasten); die Seite ist knapp zur Hälfte gefüllt | Oberflächen-Befunde 2026-11-15 | beobachten | Stammbaum als eine Einheit behandeln oder den Namen oben in den Kasten setzen |
| Deckkatalog: „Verpaaren“ und „Kein Rüde gewählt.“ stehen doppelt, im Kasten „Gewählt“ und im Fuß | Oberflächen-Befunde 2026-11-15 | beobachten | eins davon streichen, wenn es im Spieltest stört |
| Meldungen im Raum: Die Platzwahl misst Hotspots als Rechtecke (große Gebäude zählen ganz); im Steinstall streift der Zettel oben links ein Namensschild | Oberflächen-Befunde 2026-11-15 | beobachten | genauer messen (Umriss), falls es stört |
| Oberfläche: Den Zeiger über Scrollleisten setzt der Browser selbst; `b-buch.webp` geliefert, aber ungenutzt | Arbeitspaket 6 | beobachten | Die Oberflächenprüfung (Playwright) läuft mit `GRAFIK=gpu` bzw. über `aufnehmen.sh --fenster` mit der Grafikkarte; die Ehrung mit goldenem Siegel nimmt `aufnehmen.sh` mit einem Stand zur Laufzeit auf (`674cc45`) |
| Oberfläche „Zuchtbuch“, Leiste: Mit IM Fell English und EB Garamond bleiben bei 1280 px nur rund 200 px für die Statuszeile (Halt-Hinweis in der Probe nur als ⚑); die Leiste wächst bei großer Schrift nicht mit | Fensterproben 2026-11-13 | offen | in Arbeitspaket 6 eine Regel festlegen, was bei Platzmangel weicht |
| Oberfläche „Zuchtbuch“, nicht geprobt: Meldungen, Hinweiskasten, Raumtitel und Namensschild, Hotspot-Marken, Schieberegler, Radioknöpfe | Fensterproben 2026-11-13 | offen | beim Umbau (Arbeitspaket 6) mitgestalten und im Bildschirmfoto prüfen |
| Minispiele im Holzfenster: bei kleinen Browserfenstern muss man scrollen | App-Bericht | offen | eigenes Bühnenlayout für Minispiele |
| Technikfenster: Meistertechniken zeigen „Zum Trainingsplatz“ auch, wenn der Drache sie nicht lernen kann (falsche Rennklasse); den Grund nennt erst das Lehrauftrag-Fenster | App-Teil Trainingsplatz 2026-11-16 | beobachten | Knopf nur, wenn `technikLernGrund` des Kerns nichts einwendet (dafür müsste der Kern ihn je Technik-Id anbieten) |
| Schnellnavigation hat mit dem Trainingsplatz sieben Räume (Taste 7, erst ab der ersten Anlage); bei 1280 px und großer Schrift bricht die Leiste schon in zwei Zeilen um | App-Teil Trainingsplatz 2026-11-16 | beobachten | – |
