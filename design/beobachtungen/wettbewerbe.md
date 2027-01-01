# Wettbewerbe

Disziplinen, Klassen, Lindwurm und Bodenrennen (ADR 0017), Zielschießen (ADR 0018), anschauliche Wertung (ADR 0021) und die Minispiele. Konzept: [Wettbewerbe](../systeme/wettbewerbe.md). Regeln und Status: [README](README.md).

## Lindwurm und Bodenrennen

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| **Annahme zur Bestätigung:** Der Lindwurm ist eine seltene Art. Ab Ruf 25 bringt der Händler zusätzlich einen Lindwurm, der Deckkatalog zusätzlich einen Lindwurm-Rüden | ADR 0017 | beobachten | Schwelle in `SPIEL_ART`; früher oder als gemischtes Angebot wäre auch möglich |
| **Annahme zur Bestätigung:** Der Idealstandard des Lindwurms hat nur ein rezessives Zuchtziel (glatter Rücken), die Keule zählt halb | ADR 0017 | beobachten | ein zweites rezessives Ziel ginge nur mit anderem Wildtyp (Schwanz, Muster) |
| Minispiel am Boden: seit 2026-12-06 Geröllhang mit gemalten Parallax-Ebenen und Gelände-Sprites ohne Tore (ADR 0044, Stellwerte `BODENLAUF`/`BODENSTRECKEN` vorläufig); der Schrittmacher ist immer ein Lindwurm und sieht dem eigenen Lindwurm sehr ähnlich | Bodenrennen in der App | beobachten | im Spieltest: Lesbarkeit, ob der Hang „hangauf/hangab“ verständlich ist, ob Brocken, Geröll und Felsplatten am Bild erkennbar sind; Schrittmacher farbig absetzen |
| Balancing nach ADR 0044: Vierbeiner dürfen ins Dorf-Bodenrennen, dessen Feld nur Glut- und Funkendrachen der Rivalen hat (keine Wyvern, keine Lindwurm-Gäste, `NPC_FELD.dorf`). Langzeit-Probe lokal (6 Seeds, 10 Jahre, `--alle`) gegen den Stand davor: Dorf-Siegquote Jahre 1–2 bei p 0,3 / 0,55 / 0,85 (Zucht) 29/39/42 % → 33/44/57 %, bei Bindung 29/37/47 % → 33/42/56 %; erster Sieg früher (Woche 2–7 statt 3–11); Ruf, Podeste, Geld und Bindung im Rahmen der Streuung | I3 (2026-12-06) | beobachten | im Spieltest prüfen, ob das Dorf zu leicht wird; Stellschrauben: `NPC_FELD.dorf.rennGaeste.boden` (ein Lindwurm-Gast schon im Dorf) oder `rennArten.boden`; mit dem Rechenserver und mehr Seeds nachmessen |

## Himmelsdrache (ADR 0029)

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| **Zur Abnahme:** Rufschwelle 40, Idealstandard mit neuem Merkmal „Schillern“ (Opal im Wildbestand 15 % statt 5 %), Gastgestüte von der Wolkenterrasse, Felder (Flugrennen Regional 1, Königlich 1,5), Rivalin Kaltfurt | Himmelsdrache 2026-11-17 | beobachten | **Auftraggeber 2026-12-07:** vorläufig abgenommen (ADR 0029); im Spieltest der Regionalliga ansehen. Zahlen in `SPIEL_ART`, `IDEALSTANDARD`, `NPC_FELD`, `GAST_GESTUETE` |
| Der Odem ist bei allen Arten ein Feuerball, auch beim Himmelsdrachen (Wind), Wyvern (Gift) und Lindwurm (Erde); das Element wirkt im Zielschießen nicht | Himmelsdrache 2026-11-17 | beobachten | Odem je Element zeichnen (Farbe, Form), wenn Elemente im Spiel eine Rolle bekommen |
| In der Ringvorführung fehlt dem Himmelsdrachen wie dem Lindwurm das Merkmal „Flügel“; mag ein Richter Flügel nicht, ist diese Abneigung für ihn wirkungslos | Himmelsdrache 2026-11-17 | beobachten | – |

## Zielschießen

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| **Annahme zur Bestätigung:** Keine Klassen im Zielschießen; der Lindwurm ist dort Außenseiter (Präzision und Reichweite schwach, Gelassenheit stark), Funkendrachen sind auf den Scheiben vorn | ADR 0018 | beobachten | Gewichte je Zielbahn in `ZIELBAHNEN`; falls der Lindwurm zu chancenlos ist, die Gelassenheit stärker gewichten |
| **Annahme zur Bestätigung:** Familie Moosgrund hat jetzt die Vorliebe Zielschießen (vorher keine) | ADR 0018 | beobachten | – |
| Bei sehr schwachen Drachen (Werte um 15) landet ein mittlerer Spieler etwas tiefer als bei mittleren Drachen. Nach der Überarbeitung (Kreuz am Einschlag, Atemtakt) kleiner geworden: Testschütze „mittel“ p ≈ 0,42–0,56 bei Werten um 15, ≈ 0,57–0,61 bei Werten um 50; am größten auf den Tonkrügen | Zielschießen in der App | beobachten | im Spieltest prüfen; Stellschrauben `ZIELSCHIESSEN.zittern` (Kern, nur fürs Minispiel) oder `atemRest` |
| Bei starken Drachen auf den Tonkrügen ist der saubere Bezug fast so gut wie der bestmögliche; p reagiert dann stark auf wenige Punkte | Zielschießen in der App | beobachten | seit 2026-11-15 hält der saubere Bezug nicht mehr vor und liegt höchstens bei 65 % des bestmöglichen (`sauberAnteil`); im Spieltest prüfen |
| Die Hinweise am Kreuz („halten lädt“, „loslassen schießt“) und die ganze Flugbahn kommen in jedem Schießen beim ersten Ziel, nicht nur beim allerersten Mal; es wird nichts gespeichert | Zielschießen überarbeitet 2026-11-15 | beobachten | falls sie Kenner stören: einmal je Spiel in den Einstellungen merken |
| Über der Leinwand des Zielschießens ist der Mauszeiger verborgen (`--zeiger-verborgen`), weil das Kreuz neben der Hand am Einschlag steht; die Hand selbst sieht der Spieler nicht | Zielschießen überarbeitet 2026-11-15 | beobachten | im Spieltest prüfen, ob die Maus „schwimmt“; sonst einen kleinen Punkt an der Hand zeichnen |
| Anschlagbrett mit drei Plakaten: Zahlen, Einflüsse und Gegner der Aussicht stehen aufklappbar, rechts nur noch zwei Festtage und Knöpfe zu Jahreswertung und letzten Ergebnissen (statt der Liste). Bei 1600 × 900 passt alles; bei 1280 × 720 rutscht das dritte Plakat nach unten und das Fenster scrollt | Zielschießen in der App | beobachten | im Spieltest prüfen, ob die aufgeklappte Aussicht fehlt |
| Der Odem fliegt als prozeduraler Feuerball vom Maul zum Ziel; Flamme am Maul aus der Darstellung (`feuerspucken`, Ansatz über `SpielFigur.flamme`). Feuer im Flug braucht das Zielschießen nicht | Zielschießen in der App | beobachten | – |

## Anschauliche Wertung (ADR 0021) und Minispiele

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| Rennen: Die Garantie ist schwächer als im alten Korridor. Mit mittlerer Führung schlägt ein gleich gebauter Drache erst mit 35 % mehr Rennwert sicher jeden schwächeren mit bester Führung; vorher reichten 15 % | ADR 0021, Eigenschaftstest | beobachten | Exponent des Grundtempos (`RENNLAUF.exponent`) anheben, wenn das Rennen zu sehr vom Können abhängt; Langzeit-Probe in [balancing.md](../balancing.md) |
| Zielschießen: Feinabstimmung nur mit simulierten Schützen; der Auftraggeber will sie mit Spieltests machen; *Auftraggeber 2026-12-10: bleibt offen* | ADR 0021 | offen | `FUEHRUNG.gegnerHoechstens`, `SCHIESSSTAND.sauberAnteil`, `SCHUSS_PUNKTE` |
| Rennen: Die Marken der Gegner auf der Streckenleiste nehmen ein gleichmäßiges Tempo an; „auf Kurs für Platz …“ ist eine Hochrechnung. Nur das Podest hat Marken | ADR 0021 | beobachten | im Spieltest prüfen, ob es verständlich ist |
| Rennen: Ein sehr schneller Drache ist auf dem Sprint nach gut 10 s im Ziel, ein sehr langsamer braucht über 50 s (gleiche Strecke für alle) | ADR 0021 | beobachten | Exponent oder Streckenlängen (`RENNSTRECKEN`) anpassen |
| Sogflug: Im Windschatten rückt der Drache an den Schrittmacher heran; mehr als `MEISTERTECHNIK.sog` bringt nichts mehr (der Gewinn ist der Abstand zum Schrittmacher) | ADR 0022, Messung | beobachten | wenn zu schwach: eine andere Wirkung im Flug, die der beste Lauf nutzt |
| Renn-Proben (Schlucht, Brandung) fliegen ohne Schrittmacher und Windschatten (`PROBE.schrittmacher`, `SCHRITTMACHER` in `daten/minispiele.ts`; Wettbewerbe unverändert mit); auch die Bezugsläufe. Die Schwelle (sauberer Lauf des Bezugsdrachen, ohne Sprint) bleibt gleich, der beste Lauf wird 0,1–0,35 s langsamer (Kurzstrecke 12–14 s): Bei Schwierigkeit 38 und einem Drachen mit Werten 32 schaffen p ≈ 0,85 die Schlucht weiter in 72 % (vorher 75 %), die Brandung in 93 % (93 %), p ≈ 0,7 keine mehr (vorher 20 % bzw. 48 %); bei Schwierigkeit 40 die Brandung mit p ≈ 0,85 in 15 % (vorher 60 %). Langzeit-Probe (8 Seeds × 8 Jahre, sechs Profile): gelungene Proben insgesamt nur in einem Profil verschoben (21 → 18 %), Renn-Proben sind selten. Sogflug wirkt in Proben nicht (Wirkungstext). Ein Feldrennen (C8) kann `Schrittmacher` wiederverwenden | C2, Messung 2026-12-04 | beobachten | im Spieltest: Ist die Probe ohne Windschatten für schwächere Drachen mit guter Führung noch schaffbar? Sonst Schwierigkeit der Renn-Proben (38–40) um 2 senken |
| Drachen in den Minispielen werden als Papierfigur mit fester Dichte (2) gezeichnet; bei großer Leinwand und hoher Pixeldichte (Leinwand bis 2 × 1300 px) wird die Figur hochgezogen und kann weich wirken. Schrift und Linien auf der Leinwand wachsen mit, folgen aber nicht der Einstellung „große Schrift“ | Minispiele füllender 2026-11-15 | beobachten | Dichte der Spielfigur aus Leinwandmaßstab und `devicePixelRatio` ableiten, falls es auf großen Bildschirmen auffällt |
| Renn-Proben mit Schwellen-Zuschlag (P7): Ein Drache knapp unter der Schwierigkeit schafft sie allein nie mehr – der Nachlass früherer Versuche ist auf 4 Punkte gedeckelt (`PROBE.maxErleichterung`), der Zuschlag hebt die Schwelle um etwa 4–5 Punkte Schwierigkeit. Funkel (Vorführstand `horn`) besteht allein bis Schwierigkeit 34, vorher bis 36; die Windscharte ist deshalb von 40 auf 36 gesenkt. Ein gleich starker Drache besteht allein knapp („machbar“: p 0,5 gegen 0,48/0,49) | Taskliste Proben-Orte P7, Messung 2026-12-08 | beobachten | im Spieltest: Sind Renn-Proben jetzt zu streng für etwas schwächere Drachen? Dann Zuschlag je Aufgabe senken (`schwellenZuschlag`) oder `maxErleichterung` für Rennen erhöhen |
| Nebelschlucht ohne Sonnensteine (Q2, ADR 0045 Nachtrag): Der Lauf streut weniger, die Stufe um die Schwierigkeit wird steiler. Zuschlag 0,18 → 0,16: gleich stark (Pilot „mittel“) bei 34–40 öfter bestanden als vorher (92–99 % statt 84–91 %), bei 30 etwas seltener (65 statt 72 %); einen Punkt darunter nur noch 1–4 % statt 15–65 %. Allein unverändert Nachtrag 2026-12-15: Geröll und Felsplatten liegen nicht mehr über `BODENLAUF.feldOben` (dort zeigen die Hangbilder Grat und Nebel, die Platten schienen zu schweben). Danach Zuschlag 0,16 → 0,165, gemessen über 200 Seeds: bei 40 97,5 % (vorher 98,5 %), bei 36 88 %, bei 30 44 %. | Taskliste Proben-Feinschliff Q2, Messung 2026-12-08 und 2026-12-15 | beobachten | im Spieltest: Ist die Glocke für einen knapp schwächeren Läufer selbst gespielt zu streng? Dann Schwierigkeit der Szene (38) senken oder Zuschlag weiter herab |

## Rivalen mit Gesichtern (ADR 0027)

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| Briefe sind in der Dorfliga häufig: Ein guter Spieler gewinnt dort oft gegen Felder mit allen Rivalen, so schreibt fast jeder Züchter seine zwei Glückwünsche im Jahr (Vorführstand: acht Briefe der Rivalen im ersten Jahr) | Rivalen 2026-11-17 | beobachten | Glückwunsch nur, wenn das Aushängeschild im Feld stand, oder `RIVALEN_POST.chance` senken |
| Im Minispiel-Abschluss (Rangliste nach dem eigenen Lauf) steht das Aushängeschild nur mit Namen, ohne Kopf und Verweis zur Karte (der Rahmen kennt die Veranstaltung nicht) | Rivalen 2026-11-17 | beobachten | Veranstaltung an `Minispielrahmen` durchreichen |
| Zeitungsausschnitte (nur über Rivalen, denen das Gestüt persönlich begegnet ist, `bekannteRivalen`): Sieg eines Aushängeschilds (auch in Feldern ohne eigenen Start, aus dem Gegnerfeld), Abschied nach dem letzten Festtag, Vorstellung des Nachfolgers; je vier Wochen | Zweig `kontor-arbeitswand` 2026-11-17 (ADR 0030) | beobachten | Häufigkeit und Dauer in `PINNWAND` (`daten/pinnwand.ts`) |
| Championpokal schon nach drei gewonnenen Rennen (`CHAMPION_SIEGE`), auch in der Dorfliga: kommt überraschend | Spieltest 2027-01-01 | offen, Entscheidung beim Auftraggeber | Auftraggeber 2027-01-01: „Sieg in allen drei Ligen“ reicht nicht; erwogen sind je Wettkampfart ein Sieg, drei Meisterschaften oder drei verschiedene Meisterschaften. Probe (12 Läufe zu 15 Jahren, je 6 mit p 0,55 und 0,85, alles selbst geführt; erster Champion): heute Jahr 1 in allen; drei Meisterschaften in allen, Jahr 3–8; drei verschiedene in 6 von 12, Jahr 5–11; je Wettkampfart ein Sieg in 5 von 12, Jahr 5–12; alle drei Ligen in 5 von 12, Jahr 7–14. Empfehlung: drei Meisterschaften, gleich welche; drei verschiedene als seltener Zusatztitel |

## Meisterschaften über das Jahr (ADR 0041)

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| Das Kampfturnier liegt jetzt in Woche 23, eine Woche vor Ehrung, Ligapokal und Jahresbrief (Woche 24); der Zeitungsausschnitt zum Turniersieger erscheint in Woche 24 neben der Ehrung. Möglicherweise zu viel auf einmal am Jahresende | C9 2026-12-05 | beobachten | im Spieltest ansehen; notfalls den Ausschnitt eine Woche später |
| Langzeit-Probe vor/nach C9 (16 Seeds, 15 Jahre): Preisgeld und Ehrung je Jahr 4599 → 4469, Meisterschafts-Preisgeld je Jahr 714 → 728; Turnier-Teilnahmen je Lauf 8,2 → 9,1, eigener Setzplatz (Median) 3 → 4, Turnierplatz 5 → 5 – im Rauschen. Die Probe misst jetzt Meistersiege je Disziplin, Meisterschafts-Preisgeld und den eigenen Setzplatz im Turnier | C9 2026-12-05 | beobachten | – |
| Die Vorführstände `?trophaeen=viele` tragen Meisterschafts- und Turnierpokale mit der Woche der Meisterschaft im ersten Jahr, höchstens bis zur Woche vor dem Stand (so kann ein Kampfpokal vor Woche 23 liegen) | C9 2026-12-05 | beobachten | – |

## Kampf (ADR 0028)

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| Je Gestüt kämpft ein Drache je Veranstaltung | Kampf im Kern 2026-11-17 | gewollt | in der Kampfliga je Gestüt und Spieltag ein Kämpfer (Auftraggeber 2026-11-17: „ja, je Gestüt“, ADR 0033) |
| Der Spieler antwortet immer, der Gegner sagt immer an. „Der Gegner liest den Spieler“ heißt im Kern: Er meidet, was die letzten Kommandos des Spielers schlagen, sucht, was sie schlägt, sagt lieber an, was die Lehrbuch-Antwort des Spielerdrachen nicht kontern kann, und fintet öfter gegen Lehrbuch-Antworten (alles mit seiner Führungsgüte). Unter Gegnern antwortet der erste einer Paarung | Kampf im Kern 2026-11-17 | beobachten | im Spieltest prüfen, ob der Gegner lesbar bleibt |
| Unter Gleichen entscheidet das Lesen stark: bestmöglich 83 % Siege, geübt 62 %, durchschnittlich 26 %, nach Lehrbuch 15 % (Funkendrache gegen Funkendrache, 400 Kämpfe). Gegen 1,1-fache Werte gewinnt der bestmögliche Pilot noch die Hälfte, gegen 1,5-fache ein Zehntel | Simulation 2026-11-17 | beobachten | nach dem Spieltest `KAMPF.vorteil`, `ANSAGE.finte` und die Lesart der Gegner stellen |
| Funkendrachen haben keine Stärke und verlieren gegen Wyvern auch mit bestem Spiel (15 % Siege); gegen Glutdrachen gewinnen sie nur durch Lesen (bestmöglich 52 %, durchschnittlich 6 %) | Simulation 2026-11-17 | beobachten | die Gründer sind keine Kämpfer; das ist gewollt, sollte aber im Spieltest nicht frustrieren |
| Präzision zählt im Kampf nicht, Odem-Reichweite nur wenig | Kampf im Kern 2026-11-17 | beobachten | – (die Idee einer Ringregel „Fernkampf“ entfällt: keine Ringregeln seit ADR 0037) |
| Halter-Erfolge im Zuchtbuch ziehen ihre Disziplin aus allen vier; ein Halter-Tier kann jetzt auch „Platz 2 im Dorfkampf“ holen (nur der Text ändert sich) | Kampf im Kern 2026-11-17 | beobachten | – |
| Der Erfahrungsaufschlag des Händlers zählt die drei erfahrensten Disziplinen (`MARKT.erfahrungsDisziplinen`), damit ein Drache ohne Kampferfahrung nicht billiger wird | Kampf im Kern 2026-11-17 | beobachten | – |

### Echtzeit-Kampf (ADR 0061)

- **Neue Stärken von Grauschwinge und Wyvern am Steinkreis** *(2026-12-27, abzunehmen)*: nach Proberechnung mit geführten Drachen gesetzt. Mit allen Bannstücken gewinnt gute Führung meist, mit einem weniger selten, ohne praktisch nie. Beim Probespiel beobachten, ob sich das von Hand genauso anfühlt.
- **Reihenfolge der Arten** ist gewollt *(Auftraggeber 2026-12-27)* und kein offener Punkt.
- **Kampftempo „ruhig“** macht den Kampf leichter und zählt trotzdem voll. Beobachten, ob das im Turnier stört.

### Kampfliga (ADR 0033)

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| Punkte 2/1/0 mit Unentschieden bei gleich vielen Bändern (gemessen 4,7 % der Kämpfe); nicht angetreten: kein Kampf gewertet; Ligapokal für den Ersten, Zweiter und Dritter Geld wie bisher | Auftraggeber 2026-11-17 | entschieden | – |

### Kampf in der App (2026-11-16)

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| Funkendrachen sind keine Kämpfer (gewollt): nach der Abstimmung gegen Glutdrachen 3 % (aufmerksam), gegen Lindwürmer 3 %, gegen Wyvern 56 %. Die Einschätzung am Plakat folgt jetzt der Siegquote gegen den Losgegner (`kampfSiegquote`, `KAMPF_AUSSICHT`) statt dem Platz unter allen Startern, der unter vier Siegern an wenigen Punkten hing; vorher hieß auch ein klar überlegener Glutdrache „chancenlos“. Beispiel Vorführstand `ausgebaut`, Dorfkampf: Glutdrache Favorit (gewinnt etwa 100 %), Funkendrachen Außenseiter bzw. Podestkandidat (30 bzw. 70 %), in der Königlichen Liga alle chancenlos | Abstimmung 2026-11-16 | gewollt | die Stufen (75/50/15 %) im Spieltest prüfen |
| Abwechslung: Etwa jede dritte Ansage gleicht der vorigen (Gegner mit eigener Handschrift bleiben eine Idee); vier Zeichen mit festen Bedeutungen sind nach wenigen Kämpfen gelernt. Was dann trägt, sind Finten (im Mittel knapp eine je Kampf), Kraft und die Kampftechniken (Ringregeln entfallen seit ADR 0037) | Simulation und eigene Kämpfe 2026-11-16 | beobachten | Gegner mit eigener Handschrift (ein Aushängeschild fintet immer mit demselben Köder, verrät sich mit demselben feinen Zeichen), Kraft sichtbarer machen (der Gegner keucht bei leerer Kraft) |
| **Lesbarkeit:** Grobe Zeichen sind an der Figur gut zu unterscheiden. Feine Zeichen sind klein. Das Einblendbild „genauer hinsehen“ (Gegner in der Ansage 1,3- bis 2,6-mal vergrößert) ist entfallen: Der Auftraggeber wollte am 2026-11-17 den „Zoom auf den Gegner Drachen einfach weg lassen“; die Bühne bleibt im selben Ausschnitt. Beim kleinen Funkendrachen und beim Lindwurm sind die feinen Zeichen damit knapp lesbar | Bildfolgen 2026-11-16; Wunsch 2026-11-17 | beobachten | im Spieltest prüfen, ob die feinen Zeichen ohne Vergrößerung reichen; sonst größer zeichnen oder die Ansage länger |
| Zwei gleiche Arten sind nur an den Bänderfarben (blau eigen, violett Gegner) zu unterscheiden; ein Gegner ohne Aushängeschild steht im Referenzaussehen seiner Art | Kampf in der App 2026-11-16 | beobachten | Gegnern eine Farbvariante geben |
| **Himmelsdrache im Kampf** (ADR 0029, seit 2026-11-16 spielbar): Kampfwerte wie bei den anderen Arten gemessen (Konstitution 34, Mut 40, Aggression 26); Rivalen schicken ihn nicht in den Kampf (`kampfArten` 0). Seine vier Kommandos liegen eng beieinander (stärkstes zu schwächstem 1,34, die anderen Arten 1,54–1,76) und er hat die meiste Kraft: Im Spiegelkampf gewinnt der aufmerksame Pilot 92 %, der bestmögliche 98 % – Lesen allein reicht hier fast immer. Über Kreuz ist er Außenseiter gegen Glutdrachen (11 %) und Lindwürmer (7 %), schlägt aber Wyvern (92 %) und Funkendrachen (90 %). Bild: lange, schwebende Figur, die Ansagen sind an ihr schwerer zu lesen als an Vierbeinern; im Spiegelkampf überlappen beide Figuren beim Vorstoß | Abstimmung 2026-11-16 | beobachten | nicht an der Art gedreht; wenn der Spiegelkampf zu leicht ist: Spreizung je Art statt einer für alle, oder dem Himmelsdrachen mehr Unterschied zwischen Odem und Vorstoß |
| **Erschöpfung nach dem Kampf:** Im Kern erschöpft kein Start, in keiner Disziplin. Entschieden am 2026-11-17 („Keine Erschöpfung ist ok, denke ich.“) | Abstimmung 2026-11-16 | gewollt | – |

### Kampf: Arbeitslisten für die Folgezweige

**(a) App.** Erledigt im Zweig `kampf-app` (2026-11-16); was gebaut ist, steht im Entwurf ([Wettbewerbe, Kampf: In der App gebaut](../systeme/wettbewerbe.md#kampf-arena)) und in `packages/app/src/minispiele/kampf/`. Offen daraus: die Punkte „Kampf in der App“ unten.

**(b) Darstellung.** Bewegungen der Figur für alle Baupläne (Vierbeiner mit Flügeln, Wyvern, Himmelsdrache, Lindwurm ohne Flügel): Ansagen *Ducken*, *Luftholen*, *Schweif heben*, *Zurückweichen*, dazu die feinen Zeichen (Krallen graben, Nüstern glühen, Schweifspitze zuckt, Schuppen sträuben sich); Ausführung *Vorstoß*, *Schweifhieb* (Konter nach gelungenem Ausweichen), *Odem* (wie `feuerspucken`, kürzer), *Abwehr* (Schuppen und Flügel als Schild), *Ausweichen*; *Getroffen* (ein Band reißt ab), *Aufgeben* bzw. Verbeugen am Ende; die drei Bänder an Hals, Flanke und Schweif als Teile der Figur.

**(c) Bilder** (lokaler Bildserver). Kampfring Stufe 1 und 2 als Bildteile auf dem vierten Stellplatz des Trainingsplatzes (Anker `anlage-kampfring-*` nachmessen), Ringkulisse fürs Minispiel je Ringregel (Sandkreis, Feuerschalen, Pfosten mit Bändern), Aushang „Kampf“ für die Stadt, Kampf-Pokal in Zinn, Messing und Gold (Einzelbild in hoher Auflösung, siehe [Bild-Pipeline](bild-pipeline.md)), Arenameister als Figur und Porträt, Verband für Boxtür und Steckbrief. Erledigt im Zweig `kampf-bilder` (2026-11-16) bis auf die Ringkulisse, die wie alle Kulissen der Minispiele gezeichnet bleibt ([Räume und Bilder](raeume-und-bilder.md)).
| Gastgestüte (`GAST_GESTUETE`) haben keine Zeile in der Jahreswertung, belegen aber Plätze: Gewinnt ein Gast, bekommt der beste gewertete Teilnehmer die Punkte für Platz 2 (`jahreswertung`, `wertungsRangliste`) | Gespräch mit dem Auftraggeber 2026-12-07 (B9) | gewollt | **Auftraggeber 2026-12-07: „So lassen“** – Gäste werden bei der Punktvergabe nicht übersprungen |
| Personal holt ab Jahr 11 rund zwei Drittel des Preisgelds, bei „Bindung“ meist in der Dorfliga (G5) | [Game-Design-Review 2026-12-26](../reviews/2026-12-26-game-design-review.md) | gewollt | Auftraggeber 2026-12-26: nichts ändern, keine Siegprämie |
| Das Feldrennen (sieben Gegner zugleich) hat keinen Vorführstand und keinen Browsertest; die Anzeigen auf der füllenden Bühne wurden nur einmal von Hand angesehen | M2, 2026-12-27 | beobachten | Vorführstand anlegen, sobald am Feldrennen wieder gebaut wird |
| Richtertafel im Kampf: „Punkt für den Gegner“ und „Beide halten stand“ haben im Vollbild keine feste Prüfadresse, sie wurden mit der Tastatur erspielt; im Zweispieler-Kampf belegt nur der Test der Texte den Punkt für den Gegner | A8, 2026-12-27 | beobachten | Vorführstand mit festem Verlauf, sobald am Kampf wieder gebaut wird |
| Schau: Die Einzeltafeln der Erscheinung blenden auf der Stelle ein, statt sich wie die Rundentafel zu heben (schon vor dem gemeinsamen Richter-Modul so, unverändert gelassen) | A8, 2026-12-27 | beobachten | `hochgehalten` auch dort verwenden |
