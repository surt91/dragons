# Wettbewerbe

Disziplinen, Klassen, Lindwurm und Bodenrennen (ADR 0017), Zielschießen (ADR 0018), anschauliche Wertung (ADR 0021) und die Minispiele. Konzept: [Wettbewerbe](../systeme/wettbewerbe.md). Regeln und Status: [README](README.md).

## Schau, Klassen und Standards

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| Artklassen der Schau stehen nur Drachen dieser Art offen; Mischlinge starten in der offenen Klasse (neue Regel aus der Umsetzung) | Kern-Bericht Block 1 | beobachten | im Spieltest prüfen, ob Kreuzungen dadurch zu wenig Startmöglichkeiten haben |
| Idealstandard für Lindwurm und Himmelsdrache fehlt | Kern-Bericht Block 1 | geplant | Lindwurm erledigt (`b53e94c`, [ADR 0017](../entscheidungen/0017-lindwurm-als-vierte-art.md)); Himmelsdrache nach 1.0 |
| Schau-Minispiel wertet die Schwanzlänge (`minispiele/schau/logik.ts`): Der längere Schwanz des Himmelsdrachen (245 statt 220) hebt diesen Teilwert leicht | Überarbeitung 2026-11-11 | beobachten | beim nächsten Balancing der Schau mitprüfen |

## Lindwurm und Bodenrennen

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| **Annahme zur Bestätigung:** Der Lindwurm ist eine seltene Art. Ab Ruf 25 bringt der Händler zusätzlich einen Lindwurm, der Deckkatalog zusätzlich einen Lindwurm-Rüden | ADR 0017 | beobachten | Schwelle in `SPIEL_ART`; früher oder als gemischtes Angebot wäre auch möglich |
| **Annahme zur Bestätigung:** Der Idealstandard des Lindwurms hat nur ein rezessives Zuchtziel (glatter Rücken), die Keule zählt halb | ADR 0017 | beobachten | ein zweites rezessives Ziel ginge nur mit anderem Wildtyp (Schwanz, Muster) |
| Lindwurm-Gestüt gewinnt in den ersten zwei Jahren öfter als das Funkendrachen-Gestüt (43–58 % statt 30–40 %); Grund sind die zufälligen Gründer der Probe, das Bodenrennen der Dorfliga ist so leicht wie das Flugrennen für Funkendrachen | Langzeit-Probe 2026-11-15 ([balancing.md](../balancing.md#lindwurm-als-vierte-art-und-bodenrennen-2026-11-15)) | beobachten | mit der Startdrachen-Wahl ein Lindwurm-Lehrpaar wie beim Funkendrachen |
| Flugtechniken (Blitzstart, Thermikflug, Steilkurve) und Bodentechniken (Schnellstoß, Gleichschritt, Geröllgang) sind neue Texte ohne Spieltest | ADR 0017 (Nachtrag) | beobachten | im Spieltest lesen |
| Minispiel am Boden: Kulisse gezeichnet wie das Flugrennen (prozedural, kein Bild); Geröllhang statt Himmel, Felstore, Sonnensteine; der Schrittmacher ist immer ein Lindwurm und sieht dem eigenen Lindwurm sehr ähnlich | Bodenrennen in der App | beobachten | im Spieltest: Lesbarkeit, ob der Hang „hangauf/hangab“ verständlich ist; Schrittmacher farbig absetzen |

## Zielschießen

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| **Annahme zur Bestätigung:** Keine Klassen im Zielschießen; der Lindwurm ist dort Außenseiter (Präzision und Reichweite schwach, Gelassenheit stark), Funkendrachen sind auf den Scheiben vorn | ADR 0018 | beobachten | Gewichte je Zielbahn in `ZIELBAHNEN`; falls der Lindwurm zu chancenlos ist, die Gelassenheit stärker gewichten |
| Zielschießen in der Langzeit-Probe: Geld und Ruf kaum verschoben, die Dorf-Siegquote der Jahre 1–2 2–4 Punkte höher (zwei Profile bei 45 %, Ziel 30–40 %). Der simulierte Spieler startet selten im Zielschießen, das Lindwurm-Gestüt in 24 Läufen einmal | Langzeit-Probe 2026-11-15 ([balancing.md](../balancing.md#zielschießen-im-kern-2026-11-15)) | beobachten | im Spieltest mit Minispiel prüfen, ob das Zielschießen gewählt wird; Stellschraube `NPC_FELD[liga].zielschiessen` |
| **Annahme zur Bestätigung:** Keine Eigenheit wirkt eigens im Zielschießen (wie Angeber und Draufgänger) | ADR 0018 | offen | mit dem vollständigen Katalog der Eigenheiten eine passende ergänzen (`DISZIPLIN.zielschiessen.eigenheit`) |
| **Annahme zur Bestätigung:** Familie Moosgrund hat jetzt die Vorliebe Zielschießen (vorher keine) | ADR 0018 | beobachten | – |
| Ranglisten von vor dem Feld `gast` kennen keine Gastgestüte mehr (kein Info-Zeichen) | Feld `gast` | beobachten | – |
| Der Startplan „Schießtraining“ steht nur in neuen Spielen; ältere Stände haben ihn nicht (der Spieler kann ihn selbst anlegen) | Wartbarkeitsprüfung 2026-11-15 | beobachten | Startpläne je Disziplin beim Laden ergänzen, falls es im Spieltest fehlt |
| Strecke und Zielbahn rotieren mit derselben Formel; bei je drei Werten läuft der Sprint immer mit den Scheiben | Wartbarkeitsprüfung 2026-11-15 | beobachten | Versatz in der Formel, wenn die feste Paarung auffällt |
| Bei sehr schwachen Drachen (Werte um 15) landet ein mittlerer Spieler etwas tiefer als bei mittleren Drachen. Nach der Überarbeitung (Kreuz am Einschlag, Atemtakt) kleiner geworden: Testschütze „mittel“ p ≈ 0,42–0,56 bei Werten um 15, ≈ 0,57–0,61 bei Werten um 50; am größten auf den Tonkrügen | Zielschießen in der App | beobachten | im Spieltest prüfen; Stellschrauben `ZIELSCHIESSEN.zittern` (Kern, nur fürs Minispiel) oder `atemRest` |
| Bei starken Drachen auf den Tonkrügen ist der saubere Bezug fast so gut wie der bestmögliche; p reagiert dann stark auf wenige Punkte | Zielschießen in der App | beobachten | seit 2026-11-15 hält der saubere Bezug nicht mehr vor und liegt höchstens bei 65 % des bestmöglichen (`sauberAnteil`); im Spieltest prüfen |
| **Zur Bestätigung:** Überarbeitetes Zielschießen (Kreuz am Einschlag, ein Ziel zur Zeit, Rückmeldung mit Grund, ruhiger Auftakt, Wackeln im Atemtakt) vom Auftraggeber noch nicht gespielt | Spieltest Auftraggeber 2026-11-15 | offen | von Hand spielen; prüfen, ob der Einschlag lesbar ist und ob das Kreuz am Einschlag das Vorhalten zu leicht macht |
| Die Hinweise am Kreuz („halten lädt“, „loslassen schießt“) und die ganze Flugbahn kommen in jedem Schießen beim ersten Ziel, nicht nur beim allerersten Mal; es wird nichts gespeichert | Zielschießen überarbeitet 2026-11-15 | beobachten | falls sie Kenner stören: einmal je Spiel in den Einstellungen merken |
| Über der Leinwand des Zielschießens ist der Mauszeiger verborgen (`--zeiger-verborgen`), weil das Kreuz neben der Hand am Einschlag steht; die Hand selbst sieht der Spieler nicht | Zielschießen überarbeitet 2026-11-15 | beobachten | im Spieltest prüfen, ob die Maus „schwimmt“; sonst einen kleinen Punkt an der Hand zeichnen |
| Anschlagbrett mit drei Plakaten: Zahlen, Einflüsse und Gegner der Aussicht stehen aufklappbar, rechts nur noch zwei Festtage und Knöpfe zu Jahreswertung und letzten Ergebnissen (statt der Liste). Bei 1600 × 900 passt alles; bei 1280 × 720 rutscht das dritte Plakat nach unten und das Fenster scrollt | Zielschießen in der App | beobachten | im Spieltest prüfen, ob die aufgeklappte Aussicht fehlt |
| Der Odem fliegt als prozeduraler Feuerball vom Maul zum Ziel; Flamme am Maul aus der Darstellung (`feuerspucken`, Ansatz über `SpielFigur.flamme`). Feuer im Flug braucht das Zielschießen nicht | Zielschießen in der App | beobachten | – |

## Anschauliche Wertung (ADR 0021) und Minispiele

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| **Zur Bestätigung:** Einzelheiten von ADR 0021 (Grundtempo aus dem Rennwert mit Exponent, Punkte je Schuss 10 … 1, Krug 10 bzw. 3, Gegner höchstens Güte 0,92, Schau-Korridor ± 12 %) sind ein Vorschlag | ADR 0021 | offen | Spieltest des Auftraggebers; Stellwerte in `daten/minispiele.ts` und `daten/wettbewerb.ts` |
| Rennen: Die Garantie ist schwächer als im alten Korridor. Mit mittlerer Führung schlägt ein gleich gebauter Drache erst mit 35 % mehr Rennwert sicher jeden schwächeren mit bester Führung; vorher reichten 15 % | ADR 0021, Eigenschaftstest | beobachten | Exponent des Grundtempos (`RENNLAUF.exponent`) anheben, wenn das Rennen zu sehr vom Können abhängt; Langzeit-Probe in [balancing.md](../balancing.md) |
| Zielschießen: Feinabstimmung nur mit simulierten Schützen; der Auftraggeber will sie mit Spieltests machen | ADR 0021 | offen | `FUEHRUNG.gegnerHoechstens`, `SCHIESSSTAND.sauberAnteil`, `SCHUSS_PUNKTE` |
| Schau: Die Richterpunkte im Minispiel nutzen das Rauschen, das die Auswertung mit dem jetzigen Spielstand zieht (`Startvorbereitung.rauschen`). Ändert sich der Spielstand zwischen Öffnen des Minispiels und Auswertung, weicht das Ergebnis um Bruchteile eines Punktes ab | ADR 0021 | beobachten | heute ändert sich in der Zeit nichts; sonst das Rauschen beim Nennen ziehen und im Start speichern (Versionssprung) |
| Rennen: Die Marken der Gegner auf der Streckenleiste nehmen ein gleichmäßiges Tempo an; „auf Kurs für Platz …“ ist eine Hochrechnung. Nur das Podest hat Marken | ADR 0021 | beobachten | im Spieltest prüfen, ob es verständlich ist |
| Rennen: Ein sehr schneller Drache ist auf dem Sprint nach gut 10 s im Ziel, ein sehr langsamer braucht über 50 s (gleiche Strecke für alle) | ADR 0021 | beobachten | Exponent oder Streckenlängen (`RENNSTRECKEN`) anpassen |
| `Start.basiswert` ist in Rennen und Zielschießen nur noch Auskunft, `Start.korridor` gibt es nur noch in der Schau | ADR 0021 | beobachten | bei der nächsten Änderung der Speicherform aufräumen |
| Ergebnisse alter Spielstände in Rennen und Zielschießen (ohne `direkt`) zeigen „Wertung 39,7“; die Jahreswertung (auch die des laufenden Jahres) und ein beim Laden halb ausgetragener Festtag reihen sie nicht mehr ein | ADR 0021, Wartbarkeitsprüfung | beobachten | ggf. alte Einträge über ihren gespeicherten Platz einreihen; Test mit `version-6.json` |
| Stellwerte, die jetzt die Wertung bestimmen, stehen noch im Code: Fahrwerte und Pilotenprofile in `rennlauf.ts`, Schützenprofile in `schiessstand.ts`, die Grenze „zu schnell“ in `wettbewerb-leistung.ts` | Wartbarkeitsprüfung 2026-11-15 | offen | vor der Feinabstimmung nach dem Spieltest nach `daten/minispiele.ts` holen |
| `ASSISTENZ_P` steht im Kern auch für „mittlere Führung“ (Worte zum Drachen im Feld); die App hat Kopien von `ASSISTENZ_P` und `SPIELSTAERKEN` | Wartbarkeitsprüfung 2026-11-15 | beobachten | eigene Konstante, sobald jemand den Assistenzmodus abstimmt |
| **Zur Abnahme:** Die Spielfläche der Minispiele füllt jetzt das Minispielfenster (Bühne so groß, wie Höhe und Breite im Format der Spielwelt erlauben; `Spielbuehne.svelte`), „Später antreten“ steht während des Spiels neben der Pause statt im Fuß des Fensters. Anteil der Leinwand an der Bildschirmfläche bei 1920 × 1080: Schau 34 → 35 %, Bodenrennen 34 → 41 %, Zielschießen 38 → 46 %; bei 1280 × 720: 14 → 16 %, 14 → 23 %, 18 → 27 %. Vorher lief das Spiel bei 1920 × 1080 unten aus dem Fenster („weiter unten“) | Auftraggeber 2026-11-15 („können wir das Bild füllender machen?“) | zur Abnahme | mehr ginge nur mit weniger Rahmen: Spiel über die ganze Bühne (ohne Fensterkopf, Blattrand und Fuß, Titel als Zeile über dem Spiel), bei 1920 × 1080 etwa 1700 × 960 statt 1296 × 729; vom Auftraggeber zu entscheiden |
| Die Ringvorführung wächst kaum mit (bei 1280 × 720 16 % der Fläche): Ihre Steuerung hält eine feste Mindesthöhe (7,5 rem, Platz für die Präsentation), der Kopf ist zweizeilig | Minispiele füllender 2026-11-15 | beobachten | Präsentation als Überlagerung unten auf der Bühne statt eigener Zeile |
| Drachen in den Minispielen werden als Papierfigur mit fester Dichte (2) gezeichnet; bei großer Leinwand und hoher Pixeldichte (Leinwand bis 2 × 1300 px) wird die Figur hochgezogen und kann weich wirken. Schrift und Linien auf der Leinwand wachsen mit, folgen aber nicht der Einstellung „große Schrift“ | Minispiele füllender 2026-11-15 | beobachten | Dichte der Spielfigur aus Leinwandmaßstab und `devicePixelRatio` ableiten, falls es auf großen Bildschirmen auffällt |
