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

## Fenster, Schrift und Zeiger

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| Lange Fenster: Ei-Vergleich mit allen Geräten und die Tabellen des Skelettspiegels brauchen Scrollen; der Knopf „Vermitteln“ im Steckbrief liegt weit unten | App-Bericht Teil 2 | beobachten | im Spieltest prüfen |
| Die „?“-Marken der Nachwuchs-Vorschau sitzen pauschal und passen nicht zu jeder Haltung (aufrechter Wyvern) | App-Bericht Teil 2 | beobachten | Lage aus der Geometrie des Drachen ableiten |
| Der Treffertest der Bühne beachtet Masken nicht: Ein Klick auf den vom Pult verdeckten Teil eines großen Tiers öffnet die Kinderstube statt des Paarungsbuchs | Umsetzung offene Punkte | offen | Masken im Treffertest berücksichtigen |
| Einspaltige Fenster: Nach dem Scrollen rastet die Unterkante an einer ganzen Zeile ein, oben kann eine halbe Zeile stehen bleiben (z. B. Lindwurm-Ei, Zeile unter dem Kopf) | Oberflächen-Befunde 2026-11-15 | beobachten | im Spieltest prüfen, ob es stört; sonst oben ebenfalls einrasten |
| Zuchtbuch bei 1280 × 720, gescrollt: Die rechte Seite endet über „Abstammung“, weil im Stammbaum keine freie Kante liegt (der Name steht mitten im hohen Kasten); die Seite ist knapp zur Hälfte gefüllt | Oberflächen-Befunde 2026-11-15 | beobachten | Stammbaum als eine Einheit behandeln oder den Namen oben in den Kasten setzen |
| Deckkatalog: „Verpaaren“ und „Kein Rüde gewählt.“ stehen doppelt, im Kasten „Gewählt“ und im Fuß | Oberflächen-Befunde 2026-11-15 | beobachten | eins davon streichen, wenn es im Spieltest stört |
| Anschlagbrett mit großer Schrift: vier Spalten (drei Plakate, Nennungen) lassen keine gemeinsame freie Kante; früher schrumpfte die Sicht auf rund 200 px, jetzt nimmt der Schnitt höchstens die halbe Sicht und unten bleibt ein Knopf („Stallbursche Jost führt“) angeschnitten. Die Oberflächenprüfung meldet das (`36-anschlagbrett-gross`) | Oberflächen-Befunde 2026-11-15 | offen | beim Umbau des Anschlagbretts (anderer Zweig): Plakate als eigene Scrollbereiche oder Abdeckung je Spalte wie im Buch |
| Meldungen im Raum: Die Platzwahl misst Hotspots als Rechtecke (große Gebäude zählen ganz); im Steinstall streift der Zettel oben links ein Namensschild | Oberflächen-Befunde 2026-11-15 | beobachten | genauer messen (Umriss), falls es stört |
| Oberfläche: Den Zeiger über Scrollleisten setzt der Browser selbst; `b-buch.webp` geliefert, aber ungenutzt | Arbeitspaket 6 | beobachten | Die Oberflächenprüfung (Playwright) läuft mit `GRAFIK=gpu` bzw. über `aufnehmen.sh --fenster` mit der Grafikkarte; die Ehrung mit goldenem Siegel nimmt `aufnehmen.sh` mit einem Stand zur Laufzeit auf (`674cc45`) |
| Oberfläche „Zuchtbuch“, Leiste: Mit IM Fell English und EB Garamond bleiben bei 1280 px nur rund 200 px für die Statuszeile (Halt-Hinweis in der Probe nur als ⚑); die Leiste wächst bei großer Schrift nicht mit | Fensterproben 2026-11-13 | offen | in Arbeitspaket 6 eine Regel festlegen, was bei Platzmangel weicht |
| Oberfläche „Zuchtbuch“, nicht geprobt: Meldungen, Hinweiskasten, Raumtitel und Namensschild, Hotspot-Marken, Schieberegler, Radioknöpfe | Fensterproben 2026-11-13 | offen | beim Umbau (Arbeitspaket 6) mitgestalten und im Bildschirmfoto prüfen |
| Minispiele im Holzfenster: bei kleinen Browserfenstern muss man scrollen | App-Bericht | offen | eigenes Bühnenlayout für Minispiele |
