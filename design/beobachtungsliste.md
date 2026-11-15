# Beobachtungsliste

Alles, was beobachtet oder verbessert werden muss, an einer Stelle. Quellen sind Spieltests des Auftraggebers, Balancing-Proben, Berichte der Subagenten und eigene Durchsichten. Details zu Balancing-Zahlen stehen in [balancing.md](balancing.md), offene Designentscheidungen in [offene-fragen.md](offene-fragen.md).

**Status:**
- **offen:** muss gemacht werden
- **in Arbeit:** jemand ist dran
- **beobachten:** im Spieltest prüfen, ob es stört
- **erledigt:** mit Commit, wandert nach unten

**Pflege:** Jeder Spieltest-Befund und jeder offene Punkt aus einem Bericht wird hier eingetragen. Erledigte Punkte bekommen den Commit und wandern in den Abschnitt „Erledigt“.

## Spielgefühl und Balancing

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| Texte sind oft lang und kompliziert bis unverständlich; Erklärungen stehen dauerhaft im Bild | Auftraggeber (Spieltest) | beobachten | umgesetzt (6ff45d2, 3c14039): kurze Texte in Kern und App, Erklärungen hinter dem Info-Zeichen, Handbuch im Kontor; im Spieltest prüfen, ob die Texte jetzt verständlich sind |
| Für 1.0 fehlt ein optionales Tutorial, das durch alle wichtigen Funktionen führt | Auftraggeber (Spieltest) | offen | Lehrjahr in Phase 6 ([Texte und Hilfen](oberflaeche/texte-und-hilfen.md#tutorial-geplant-für-10)) |
| Wirtschaft nach dem Balancing knapper: ein mittlerer Spieler hat nach 3 Jahren etwa 1000 Gold statt 2000; Steinstall und Coaches rücken weit weg | Balancing-Probe v3 | beobachten | Preisgelder oder Ausbaupreise nachstellen |
| Leerer erster Sommer: im Sommer nur Regionalturniere ab Ruf 20, in Woche 12 liegt der Ruf im Schnitt bei 13 | Balancing-Probe v3 | beobachten | Dorffeste parallel zu den Sommerturnieren |
| Gründer starten als Außenseiter und werden erst um Woche 13 zu Podestkandidaten | Balancing-Probe v3 | beobachten | Gründer gepflegter starten lassen |
| Mit 3 Boxen werden fast alle Eier abgegeben; der Bestand wächst erst mit dem Fachwerkstall (meist im 2. Jahr) | Balancing-Probe v2 | beobachten | Fachwerkstall günstiger (etwa 1000) |
| Reichen 5 Tagewerke auch bei 8 Boxen, ohne zur Pflicht zu werden? | Konzept, Probe | beobachten | im Spieltest mit vollem Stall prüfen |
| Kalibrierung der Minispiele: simulierte Spielerprofile (p ≈ 0,3 / 0,55 / 0,85) gegen echtes Spiel abgleichen | Phase 3 | beobachten | Messwerte aus Spieltests |
| Erfahrung bringt in der besten Disziplin nach 2–3 Jahren etwa +5 % Basiswert | Balancing-Probe v2 | beobachten | – |
| Albino-Eier sind fast weiß: Das Lehrgen ist schon am Ei lesbar (gewollt als „Eier lesen“) | Kern-Bericht | beobachten | falls die Überraschung beim Schlupf fehlt: Albino nur leicht aufhellen |
| Ruf wirkt bis 100, Ligen nach Ruf fehlen noch | Balancing-Probe | offen | Phase 5 |

### Aus der Konzept-Überarbeitung (2026-11-11)

Belege und Einordnung: [Konzept-Überarbeitung](reviews/2026-11-11-konzept-ueberarbeitung.md), Zahlen in [balancing.md](balancing.md#langzeit-probe-über-15-spieljahre-2026-11-11). ADR 0011–0014 sind angenommen; die Umsetzung läuft im Langzeit-Slice.

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| Zucht ohne Durchsatz: weniger als ein Schlupf je Spieljahr, 97 von 111 Eiern werden ungesehen abgegeben, der erste Enkel schlüpft im Median im neunten Jahr | Langzeit-Probe | beobachten | umgesetzt (510a425, ba9f817); [ADR 0012](entscheidungen/0012-jedes-ei-erzaehlt.md) |
| Zucht ohne Ertrag: Schau-Potenzial in allen Generationen 92–93, die Siegquote bleibt auch bei harter Auslese gleich | Langzeit-Probe | beobachten | umgesetzt (510a425, ba9f817); [ADR 0011](entscheidungen/0011-zucht-mit-ertrag.md) |
| Die Leiter endet im dritten Jahr: Ruf 100, Regionalliga als höchste Liga nur sechs Wochen im Jahr, NPC-Felder werden nie stärker | Langzeit-Probe | beobachten | umgesetzt (510a425, ba9f817); ADR 0011 |
| Eine Rasse mit eingekreuztem Merkmal gelingt in 20 Spieljahren in 98 % der Läufe nicht | Zuchtprogramm-Modell | offen | Farbschlag als erste Stufe ist umgesetzt; Schlag und Rasse folgen in Phase 5 |
| Ohne Zukauf kein Enkel: Mit einem Gründerpaar haben alle möglichen Paare eine Inzucht von 0,25; Deckdienste kommen erst in Phase 5 | Langzeit-Probe | beobachten | umgesetzt (510a425, ba9f817); Deckkatalog und Rückdeckung sind umgesetzt |
| 28–32 Minispiel-Starts je Spieljahr (416 in 15 Jahren) in zwei Spielarten | Langzeit-Probe | beobachten | umgesetzt (510a425, ba9f817); jetzt etwa 8 Minispiele je Jahr |
| Nur 3 % der Wochen geben einen Anlass, die Tagewerke zu ändern; 37 % der Wochen haben weder Start noch Zucht, Kauf oder Verkauf | Langzeit-Probe | beobachten | umgesetzt (510a425, ba9f817); jetzt 16–18 Klicks auf „Weiter“ je Jahr |
| Ein Drache ist nach etwa zwei Jahren fertig: Training gesättigt, Eigenheiten und Vorlieben nach 10–15 Wochen bekannt, Bindung auf dem Plateau | Langzeit-Probe, Durchsicht | beobachten | Ausflüge, Techniken, Bindungsmomente und Halterbriefe sind als Text umgesetzt; im Spieltest prüfen, ob sie die Lebensmitte tragen |
| Assistenzmodus (p 0,5, kostenlos, mit Bindung) schlägt Stallbursche und Coach der Stufe 3; der Coach wird in jedem Lauf wieder entlassen | Durchsicht, Langzeit-Probe | beobachten | umgesetzt (510a425, ba9f817); ADR 0014 |
| Das Gründerpaar ist im Stall optisch kaum zu unterscheiden | Durchsicht | beobachten | umgesetzt (510a425, ba9f817); Gründer unterscheiden sich in Muster, Kamm und Helligkeit |
| Ruhestand, Mentor, Abschied und Ahnengalerie liegen in Spielstunde 9–26 und wurden noch nie gespielt | Durchsicht | in Arbeit | vorbereitete Spielstände für Jahr 8 und kurz vor einem Abschied liegen bereit; Spieltest steht aus |

### Aus der Umsetzung des Langzeit-Slice (ab 2026-11-11)

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| Artklassen der Schau stehen nur Drachen dieser Art offen; Mischlinge starten in der offenen Klasse (neue Regel aus der Umsetzung) | Kern-Bericht Block 1 | beobachten | im Spieltest prüfen, ob Kreuzungen dadurch zu wenig Startmöglichkeiten haben |
| Für den Idealstandard wurden zwei Allelfrequenzen der Wildpopulation angehoben (Keule beim Glutdrachen, Prachtkamm beim Wyvern, je 5 auf 12 %) | Kern-Bericht Block 1 | beobachten | – |
| Idealstandard für Lindwurm und Himmelsdrache fehlt | Kern-Bericht Block 1 | Lindwurm erledigt (`b53e94c`, [ADR 0017](entscheidungen/0017-lindwurm-als-vierte-art.md)); Himmelsdrache nach 1.0 | – |
| Migration von Version 3: alte Ergebnisse bekommen nur ungefähre Veranstaltungsnamen, offene Starts entfallen (Startgebühr erstattet) | Kern-Bericht Block 1 | beobachten | – |
| Lehrgen der Gründer: Bernstein, Gold und Zitrin liegen je etwa 12° Farbton auseinander | Kern-Bericht Block 2 | beobachten | im Spieltest prüfen, ob die drei Töne im Stall auf einen Blick zu unterscheiden sind; sonst weiter auseinanderliegende Allele wählen |
| Bemerkenswerte Mutationen: Nur Kristallschuppen ist ein echtes Mutations-Allel; ergänzt um seltene sichtbare Allele der Art (Melanismus, Opalschimmer, Prachtkamm) | Kern-Bericht Block 2 | beobachten | weitere Mutations-Allele in Phase 5 |
| Tiere bei Haltern entwickeln ihre Attribute nicht weiter; es gibt kein Zurückholen, und verabschiedete Halter-Tiere kommen nicht in die Ahnengalerie | Kern-Bericht Block 2 | beobachten | – |
| Wissenschaftler wirken nicht am Ei, nur Geräte | Kern-Bericht Block 2 | beobachten | – |
| Gelagerte Eier gehen nach zwei Wochen von selbst an einen Halter (mit Erlös), statt zu verderben | Kern-Bericht Block 2 | beobachten | – |
| Halte je Spieljahr: etwa 17 Klicks auf „Weiter“ und 12 besondere Tage (Ziel waren 20–35 Halte mit Inhalt) | Kern-Bericht Block 3 | beobachten | im Spieltest prüfen, ob das Jahr zu schnell oder zu zäh läuft |
| Der Plan der Jahreszeit muss nicht bestätigt werden; wer nicht bestätigt, spielt mit dem alten Plan weiter | Kern-Bericht Block 3 | beobachten | – |
| „Höchstens vier aktive Techniken“ zählt begonnene mit; Reiten verlangt „Verbunden“, ein erwachsenes Tier und Flugfähigkeit | Kern-Bericht Block 3 | beobachten | – |
| Drachen, die beim Laden eines alten Spielstands schon „Verbunden“ sind, bekommen keinen nachträglichen Bindungsmoment | Kern-Bericht Block 3 | beobachten | – |
| `zeit.halte` enthält nur neue Anlässe: Ein unbestätigter Plan taucht beim nächsten Halt nicht mehr auf | App-Bericht Teil 1 | beobachten | – |
| Ruf läuft der Leiter davon: Ruf 60 im fünften, Ruf 100 im siebten bis neunten Jahr (Ziel war das zwölfte); mit ganzen Ruf-Punkten je Platzierung nicht einstellbar | Zahlen-Abstimmung | beobachten | umgesetzt (510a425, ba9f817); drei Regeln: Deckel je Liga (25, 60, 100), Deckel für Zucht und Handel, je Festtag zählt nur der beste Platz. Ruf 100 jetzt im Median im Jahr 13; ein Lauf von zwölf erreicht ihn im elften. Im Spieltest prüfen, ob Erstspieler die Regeln verstehen |
| Gründer sind nach etwa neun Wochen „Verbunden“, weil ihre Startbindung (30–42) im Code steht | Zahlen-Abstimmung | beobachten | umgesetzt (510a425, ba9f817); Startbindung 20–22 in den Daten; „Verbunden“ nach 13–14 Wochen, das Seelenband nach etwa 65 Wochen und nur in 8 von 12 Läufen |
| Spätes Geld: Ab dem zwölften Jahr häuft sich Gold an (zuchtorientiert 17 700 im Jahr 15), weil alles gekauft ist | Zahlen-Abstimmung | offen | Geldsenken des Spätspiels in Phase 5 (Aufträge, Habitate, Künstler); nach der Nachbesserung hat der zuchtorientierte Spieler im Jahr 15 rund 32 900 Gold |
| Bindungsorientierter Spieler mit bis zu 13 Drachen braucht in einem von zwölf Läufen ab dem zehnten Jahr wiederholt den Gönner | Zahlen-Abstimmung | beobachten | Unterhalt der Ruheständler prüfen |
| Bindungsorientierter Spieler macht je behaltenem Tier kaum Zuchtfortschritt; seine Kohorten steigen trotzdem von 70 auf 78 (zuchtorientiert: 70 auf 87) | Zahlen-Abstimmung | beobachten | im Spieltest prüfen, ob sich Zucht ohne Abgeben lohnend anfühlt |
| Platzhalter: Die Schreiberin im Verbandshaus hat noch ein Platzhalter-Porträt | App-Bericht Teil 2 | offen | Laborgeräte (`8534799`) und Zuchtbuch (`bf01e9f`) sind gezeichnet |
| Lange Fenster: Ei-Vergleich mit allen Geräten und die Tabellen des Skelettspiegels brauchen Scrollen; der Knopf „Vermitteln“ im Steckbrief liegt weit unten | App-Bericht Teil 2 | beobachten | im Spieltest prüfen |
| Die „?“-Marken der Nachwuchs-Vorschau sitzen pauschal und passen nicht zu jeder Haltung (aufrechter Wyvern) | App-Bericht Teil 2 | beobachten | Lage aus der Geometrie des Drachen ableiten |
| Bindungsorientierter Spieler bleibt lange bei Ruf 25 bzw. 60 hängen (Ruf 60 im Median erst im Jahr 9,5) und erreicht das Königlich-Podest nur in 4 von 12 Läufen | Nachbesserung | beobachten | im Spieltest prüfen, ob sich das wie ein Zielkonflikt oder wie eine Strafe anfühlt |
| Im ersten Jahr gibt es gelegentlich nur einen Schlupf | Nachbesserung | beobachten | – |
| Zwei Testschwellen gelockert: Podestkandidaten am ersten Festtag mindestens 50 % statt über 55 % | Nachbesserung | beobachten | – |
| Magma mit Müttern, die nur ein Ei legen (Lindwurm), braucht etwa fünf Gelege bis zum fixierten Allel; Ziel sind zwei bis vier | Umsetzung offene Punkte | beobachten | beim Einführen des Rituals prüfen: Gelegegröße oder Fixierungsrate |
| Der Treffertest der Bühne beachtet Masken nicht: Ein Klick auf den vom Pult verdeckten Teil eines großen Tiers öffnet die Kinderstube statt des Paarungsbuchs | Umsetzung offene Punkte | offen | Masken im Treffertest berücksichtigen |
| Die Anker der Kinderstube hängen an der heutigen Drachengröße | Umsetzung offene Punkte | beobachten | mit den Gliederfiguren der neuen Optik neu prüfen |
| Im Labor der Stufen 1 und 2 steht die Mütze des Talentspähers knapp vor dem Abakus | Umsetzung offene Punkte | beobachten | – |

### Aus der Text-Überarbeitung der App (ADR 0016, 2026-11-11)

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| Info-Zeichen-Dichte: Ei-Vergleich und Anschlagbrett tragen je etwa zwölf Zeichen, Labortafel zehn – im Spieltest prüfen, ob das unruhig wirkt | App-Bericht Texte | beobachten | je Fenster nur das erste Vorkommen; notfalls Zeichen nur an Überschriften |
| Paarungsbuch bleibt das wortreichste Fenster (Auswahllisten, Kennzahlen, Gene je möglichem Kind) – Gene der Kinder jetzt eingeklappt | App-Bericht Texte | beobachten | Kennzahlen als Tafel; Gene nur bei Unterschieden |
| Beschreibungen von Tätigkeiten und Techniken aus dem Kern werden nicht mehr gezeigt (Info-Zeichen statt Text); die Technik-Beschreibungen sind eher Stimmung | App-Bericht Texte | beobachten | eine Zeile Stimmungstext je Technik zurückholen, falls er fehlt |
| Namen aus dem Kern tragen Klammern („Wolkenkralle (Zucht Dornenhag)“, „Mischling (Funkendrache × Glutdrache)“) – widerspricht der Sprachregel | App-Bericht Texte | im Kern erledigt (`62949a6`: „Wolkenkralle, Zucht Dornenhag“, `art` und `mischung` getrennt); die App zeigt `mischung` noch nicht | im Kern als „Wolkenkralle, Zucht Dornenhag“ bzw. Art und Mischung getrennt liefern |
| Bindungsmomente aus alten Spielständen haben kein `folgen` und zeigen nur die Stufe | App-Bericht Texte | beobachten | erledigt sich mit neuen Spielständen |
| Die Prüfung „keine erklärenden Absätze“ liest Quelltexte: Sie misst ganze `p`/`li`/`dd` samt beider `{#if}`-Zweige und zwingt manchmal zu `div` statt `li` | App-Bericht Texte | beobachten | Zweige getrennt messen oder gerenderte Vorführstände prüfen |
| Sprachfehler in Spieltexten des Kerns: „des Funkendraches“ (Farbschlag-Urkunde, richtig „des Funkendrachen“), „in der Dorfrennen“ (Halterbrief, richtig „im Dorfrennen“), „ist das Wintersonnwende“ (Einladung, richtig „ist die Wintersonnwende“); „Ruf +0“ in der Liste der Ehrungen | Fensterproben Papiertheater 2026-11-13 | offen | Texte im Kern korrigieren; Ruf-Zeile bei 0 weglassen |
| Der Spielstand „Jahr 8, Frühling“ hat 154 ungelesene Briefe; die Post zeigt dann nur noch „neu“ | Fensterproben Papiertheater 2026-11-13 | beobachten | prüfen, ob Briefe sich zu schnell stapeln (Sammelbriefe, alte Routinebriefe automatisch als gelesen) |

### Aus dem Spieltest des Auftraggebers (2026-11-13)

Alle Befunde mit Einordnung, Abnahmekriterien und Konzepten: [Spieltest-Befunde](reviews/2026-11-13-spieltest-befunde.md). Die Grafik-Punkte werden mit dem [Papiertheater](grafik/papiertheater-umsetzung.md) umgesetzt, nicht mehr im alten Stil.

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| Maßstab der Räume: Strohballen im Stall riesig, Gatter der Händlerin zu klein für Drachen; viele Bilder müssen unter diesem Gesichtspunkt neu gezeichnet werden. Deckungsgleiches Umzeichnen behält die Fehler | Spieltest 2026-11-13 | offen (bis 1.0) | alle Räume am Menschen messen, fehlerhafte neu aufbauen und Anker neu setzen; Abnahmekriterium in den [Spieltest-Befunde](reviews/2026-11-13-spieltest-befunde.md#maßstab-der-räume) |
| Maßstab, Händlerhof: Koppel und Scheunentor in Menschenmaß, die Drachen überragen den Zaun um das Doppelte | [Maßstabs-Durchsicht](../prototypen/stilproben/massstab/README.md), freigegeben 2026-11-13 | neu aufgebaut (`56616e2`, `ec9428c`), wartet auf den Auftraggeber | Tor 4,5 × 4,8 m, Gatteröffnung ≈ 4,0 × 4,7 m; Fotos in `packages/app/screenshots/papiertheater/haendlerhof/` |
| Maßstab, Stall 1–3: Personen stehen vorn, gemessen wird an der Wand; in Stall 1 wirken die Ballen deshalb riesig | [Maßstabs-Durchsicht](../prototypen/stilproben/massstab/README.md), freigegeben 2026-11-13 | umgezeichnet (`27dceb7`, `395cbd8`), wartet auf den Auftraggeber | Personen am Wandfuß (y 742/726/724), Ballen in Stall 1 einlagig ≈ 0,8–0,95 m; Stall 2 und 3 messen nur Halbtür 1,5 bzw. 1,4 m, Tür ≈ 4,1 m (so gemalt) |
| Schlafende Drachen: geschlossene Lider halb durchsichtig und nicht auf dem Auge | Spieltest 2026-11-13 | behoben (`22be3f1`), wartet auf den Auftraggeber | eigener Kopf mit geschlossenem Auge je Kopfform statt Lid als Auflage ([Beleg](../prototypen/spikes/papierdrache/aufnahmen/auflagen-ap3/30-augen.webp)); das Lid des Lindwurms wirkt blass; der gemalte Teilesatz behält das Lid des Shaders (Arbeitspaket 7) |
| Gegenstände wirken eingeklebt und haben falsche Perspektive: in der Stallbox, Schierlampe in der Brutkammer, Zuchtbuch und Briefe im Kontor | Spieltest 2026-11-13 | erledigt (`114efcc`, `bfaf2f5`, `bf01e9f`, `6fb1881`): in situ gezeichnet, wartet auf den Auftraggeber | jedes Requisit für seinen Platz zeichnen („in situ“), Arbeitspaket 5 |
| Trophäen: Plakette mit der Anzahl auf der Bühne sehr klein; der Schrank für nicht ausgestellte Stücke fehlt | Spieltest 2026-11-13 | offen (bis 1.0) | Formen je Disziplin und Liga sind gezeichnet (`9a175d5`, `3d730ea`); prüfen, ob man ohne Hinweis versteht, dass ein Klick ein Stück ins Regal stellt; Trophäenzimmer für Phase 5 im Ideen-Pool ([Spieltest-Befunde](reviews/2026-11-13-spieltest-befunde.md#trophäen-und-hort)) |
| Bautisch im Kontor ersetzt die Hammerschilder (in situ gezeichnet, `bf01e9f`, `3d730ea`; seit 2026-11-15 groß im Bauwinkel des Kontor-Panoramas, `0557bfe`; einen eigenen Hinweis auf einen bezahlbaren Ausbau will der Auftraggeber nicht, `0758bf2`); die abgesteckten Bauplätze sind auf Wunsch des Auftraggebers entfallen (`3ccfa91`); Gerüst nach dem Ausbau und Baumeisterin fehlen | Spieltest 2026-11-13 | offen (bis 1.0) | prüfen, ob der aufgerollte Plan als Signal genügt ([Spieltest-Befunde](reviews/2026-11-13-spieltest-befunde.md#bauen-ohne-hammerschilder)) |
| Ruhewochen des Personals: Plantraining pausiert von selbst vor der Erschöpfung – prüfen, ob Drachen dadurch spürbar langsamer lernen | Spieltest 2026-11-13 | beobachten | Schwelle `AUFZUCHT.planPauseAb` (0,6) anpassen |
| Drachen auf der Übersicht stehen 2,2-fach größer als maßstabsgetreu | Spieltest 2026-11-13 | beobachten | Faktor `HOF_FIGUREN` in `raeume/hof.ts` |
| Der Spieltest beantwortet noch nicht: Anrede in Briefen, Dichte der Info-Zeichen, Verständlichkeit der Ruf-Regeln | Spieltest 2026-11-13 | offen | beim nächsten Spieltest erfragen |
| Lange Drachenleben: Abschiede werden selten (in 30 Jahren höchstens die Gründer); Veteranen bleiben bis zum 16. Jahr im Wettbewerb | Auftraggeber 2026-11-13, Langzeit-Probe | beobachten | im Spieltest prüfen, ob der Abschied als Moment noch vorkommt und ob Nachzucht gegen alte Champions lohnt |
| Spielstand wächst mit langen Partien: „Vor dem Abschied“ im Jahr 31 ist 1,8 MB groß (rund 60 kB je Spieljahr). Zwei Drittel sind die 425 Drachen der Linie samt Lebensbüchern, ein Drittel die 718 Festtags-Ergebnisse. Der Browser-Speicher fasst etwa 5 MB | Spielstand-Erzeugung 2026-11-13 | offen (bis 1.0) | Ergebnisse älter als einige Jahre verdichten; Lebensbücher langer Leben kürzen; vermittelte und verstorbene Tiere ohne lebende Nachkommen auf Stammbaum-Daten eindampfen; Warnung vor der Speichergrenze |
| Ton der Briefe: der Titel des Ergebnisfensters („Urkunde: …“) weicht vom neuen Betreff ab | Ton-System 2026-11-13 (1c2563d) | beobachten | Briefpapier nach dem Ton ist umgesetzt (`c8ca996`) |

### Aus dem Lindwurm im Kern (ADR 0017, 2026-11-15)

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| **Annahme zur Bestätigung:** Der Lindwurm ist eine seltene Art. Ab Ruf 25 bringt der Händler zusätzlich einen Lindwurm, der Deckkatalog zusätzlich einen Lindwurm-Rüden | ADR 0017 | beobachten | Schwelle in `SPIEL_ART`; früher oder als gemischtes Angebot wäre auch möglich |
| **Annahme zur Bestätigung:** Der Idealstandard des Lindwurms hat nur ein rezessives Zuchtziel (glatter Rücken), die Keule zählt halb | ADR 0017 | beobachten | ein zweites rezessives Ziel ginge nur mit anderem Wildtyp (Schwanz, Muster) |
| Kein Rivale züchtet Lindwürmer, trotzdem schicken sieben Rivalen Lindwürmer in die Artklasse | ADR 0017 | erledigt (`51d2145`): Gastgestüte aus dem Felsengrund bestreiten Artklasse Lindwurm und Bodenrennen | mit den Rivalen mit Gesichtern prüfen, ob ein Rivale Lindwürmer züchten soll |
| In der Jahreswertung der Schau zählt für die Rivalen der beste Platz aus vier statt drei Artklassen | ADR 0017 | erledigt (`51d2145`): Gastgestüte zählen nicht in der Wertung | – |
| Futterbedarf und Habitat je Art gibt es für keine Art; der Felsengrund fehlt | ADR 0017 | offen | Habitate nach 1.0 laut Wirtschaft |
| Der simulierte Spieler kauft und züchtet nur Funkendrachen; ein Lindwurm-Gestüt misst die Langzeit-Probe nicht | ADR 0017 | erledigt (`3b3ecba`): `--art lindwurm`, Gründer werden für die Probe zu Lindwürmern | Gründerart als Option von `neuesSpiel` mit der Startdrachen-Wahl, dann entfällt der Umweg |
| Stummelflügel zeichnet die Darstellung als verkleinerte normale Flügel (Spannweite folgt `aussehen.fluegel`); beim jungen Kriechwyvern kaum von Jungtierflügeln zu unterscheiden | Lindwurm in der App | beobachten | eigener Stummel-Umriss in der Darstellung, falls der Kriechwyvern im Spieltest nicht erkennbar ist |
| Händlerhof hat vier Plätze: Ab Ruf 50 bringt die Händlerin im Frühling und Herbst sechs Tiere (vier, Lindwurm, namhafte Zucht); zwei warten dann in der Scheune (Statuszeile sagt es, das Fenster zeigt alle). Tiere seltener Arten stehen vorn auf Platz 1 | Lindwurm in der App | beobachten | fünfter Platz nur mit neuem Hintergrund (Panorama ist mit vier großen Drachen voll) |
| Kinderstube zeigt auch für Mischlinge „Im Vergleich zum Standard“ (Kriechwyvern: 29 %). Der Kern will das so: `standardvergleich` nimmt für Mischlinge den best passenden Standard der spielbaren Arten, wie die offene Klasse (`standardtreue(…, 'offen')`). Die App sagt aber nicht, welcher Standard das ist, und der Katalog sagt „Mischling: kein Standard“ | Lindwurm in der App | beobachten | Überschrift „Im Vergleich zum Standard Wyvern“ aus `Standardvergleich.art`; Katalogtext „Mischling“ um die offene Klasse ergänzen |
| Pose „fliegend“ des Lindwurms ist ein Kriechen am Boden | Lindwurm in der App | beobachten | das Minispiel am Boden nimmt die Gangfigur (`gehen`), nicht die Flugfigur; beim Kriechwyvern läuft sie zweibeinig |
| Lindwurm-Gestüt gewinnt in den ersten zwei Jahren öfter als das Funkendrachen-Gestüt (43–58 % statt 30–40 %); Grund sind die zufälligen Gründer der Probe, das Bodenrennen der Dorfliga ist so leicht wie das Flugrennen für Funkendrachen | Langzeit-Probe 2026-11-15 ([balancing.md](balancing.md#lindwurm-als-vierte-art-und-bodenrennen-2026-11-15)) | beobachten | mit der Startdrachen-Wahl ein Lindwurm-Lehrpaar wie beim Funkendrachen |
| Flugtechniken (Blitzstart, Thermikflug, Steilkurve) und Bodentechniken (Schnellstoß, Gleichschritt, Geröllgang) sind neue Texte ohne Spieltest | ADR 0017 (Nachtrag) | beobachten | im Spieltest lesen |
| Die Regel „seltene Art ab Ruf“ wird an mehreren Stellen ausgewertet (Händler, Deckkatalog, App) | Wartbarkeitsprüfung 2026-11-15 | beobachten | vor den Habitaten eine Funktion `artZugaenglich(stand, art)` |
| Rennklasse ist ein Ja/Nein „fliegt“; `RENNKLASSE_REIHENFOLGE` hängt nicht am Typ | Wartbarkeitsprüfung 2026-11-15 | beobachten | vor einer dritten Rennklasse (Schwimmrennen) Typ aus einer Liste ableiten und je Klasse eine Bedingung |
| Gastgestüte erkennt das Ergebnisfenster am Namen (`GAST_GESTUETE`); die Rangliste trägt kein Feld „Gast“ | Bodenrennen in der App | erledigt: `Gegner.gast` und `Platzierung.gast`; das Ergebnisfenster liest das Feld. Ranglisten von vor dem Feld nennen keine Gäste | – |
| Minispiel am Boden: Kulisse gezeichnet wie das Flugrennen (prozedural, kein Bild); Geröllhang statt Himmel, Felstore, Sonnensteine; der Schrittmacher ist immer ein Lindwurm und sieht dem eigenen Lindwurm sehr ähnlich | Bodenrennen in der App | beobachten | im Spieltest: Lesbarkeit, ob der Hang „hangauf/hangab“ verständlich ist; Schrittmacher farbig absetzen |
| „Verdeckt“ erschließt die App aus dem Text: `genZusatz` (`lib/texte.ts`) vergleicht `auspraegung` des Kerns mit `phaenotypLabel` und prüft `mischerbigName` selbst | Wartbarkeitsprüfung (App) 2026-11-15 | erledigt: `auspraegungArt` an `BekannterGenotyp` und `EiGenbefund` (`auspraegungImTier`); `genZusatz` liest nur noch das Feld | – |
| Art und Mischung von Eiern stehen an drei Stellen von Hand (Ei, Eierkiste, Zuchtbuch ohne Artanteile), mit uneinheitlichem Trenner | Wartbarkeitsprüfung (App) 2026-11-15 | beobachten | `ArtAngabe` nimmt auch `{art, mischung}` an; besser `artanteile` an `EiInfo` |
| Technikfenster liest die Rennklasse einer Technik aus `TECHNIKEN` am `TechnikInfo` vorbei | Wartbarkeitsprüfung (App) 2026-11-15 | erledigt: `TechnikInfo.rennklasse`, das Technikfenster liest nur noch das Feld | – |

### Aus dem Zielschießen im Kern (ADR 0018, 2026-11-15)

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| **Annahme zur Bestätigung:** Keine Klassen im Zielschießen; der Lindwurm ist dort Außenseiter (Präzision und Reichweite schwach, Gelassenheit stark), Funkendrachen sind auf den Scheiben vorn | ADR 0018 | beobachten | Gewichte je Zielbahn in `ZIELBAHNEN`; falls der Lindwurm zu chancenlos ist, die Gelassenheit stärker gewichten |
| Zielschießen in der Langzeit-Probe: Geld und Ruf kaum verschoben, die Dorf-Siegquote der Jahre 1–2 2–4 Punkte höher (zwei Profile bei 45 %, Ziel 30–40 %). Der simulierte Spieler startet selten im Zielschießen, das Lindwurm-Gestüt in 24 Läufen einmal | Langzeit-Probe 2026-11-15 ([balancing.md](balancing.md#zielschießen-im-kern-2026-11-15)) | beobachten | im Spieltest mit Minispiel prüfen, ob das Zielschießen gewählt wird; Stellschraube `NPC_FELD[liga].zielschiessen` |
| **Annahme zur Bestätigung:** Keine Eigenheit wirkt eigens im Zielschießen (wie Angeber und Draufgänger) | ADR 0018 | offen | mit dem vollständigen Katalog der Eigenheiten eine passende ergänzen (`DISZIPLIN.zielschiessen.eigenheit`) |
| **Annahme zur Bestätigung:** Familie Moosgrund hat jetzt die Vorliebe Zielschießen (vorher keine) | ADR 0018 | beobachten | – |
| Kein Versionssprung für die dritte Disziplin: Die Erfahrung im Zielschießen füllt das Laden auf (`ergaenzeAufzaehlungen`). Ein älteres Spiel kann einen neuen Stand nicht lesen (seine Prüfung der Veranstaltungs-IDs kennt `-zielschiessen` nicht) | ADR 0018, Code-Review F2 | erledigt 2026-11-15 | Version 6 kam mit den erlebten Ausflugsszenen; ein älteres Spiel lehnt einen neuen Stand jetzt sauber ab („neuer als dieses Spiel“) |
| `stand.gebaeude` ist ein `Record<GebaeudeId, …>` und wächst mit den Gebäuden; das Laden füllt es nicht auf | Code-Review F2 | offen | mit dem nächsten Gebäude in `ergaenzeAufzaehlungen` aufnehmen (Anfangsstufe festlegen) |
| Der Marktwert rechnet den Erfahrungsbonus jetzt als Mittel über drei Disziplinen; ein reiner Spezialist bringt etwas weniger als vorher | Zielschießen im Kern | beobachten | – |
| Ausflüge geben Erfahrung nur in Schau und Rennen | Zielschießen im Kern | erledigt 2026-11-15 | drei Wahlen geben etwas Erfahrung im Zielschießen (Ebbe, Bergsee, Wolkenkamm-Horst) |
| Ranglisten von vor dem Feld `gast` kennen keine Gastgestüte mehr (kein Info-Zeichen) | Feld `gast` | beobachten | – |
| Kern-Regel 5 ist unscharf: „jede Änderung der gespeicherten Form erhöht die Version“ gegen „Felder, die mit einer Aufzählung wachsen, werden beim Laden aufgefüllt“. Neue Aufzählungswerte (`…-zielschiessen`) und optionale Felder mit festgelegter Bedeutung beim Fehlen (`Platzierung.gast`) kamen ohne Versionssprung | Wartbarkeitsprüfung 2026-11-15 | erledigt 2026-11-15 | Vom Auftraggeber so entschieden und in `packages/kern/CLAUDE.md` übernommen: „Neue Aufzählungswerte und optionale Felder, deren Fehlen eine festgelegte Bedeutung hat, brauchen keinen Versionssprung; alles andere schon.“ |
| Der Startplan „Schießtraining“ steht nur in neuen Spielen; ältere Stände haben ihn nicht (der Spieler kann ihn selbst anlegen) | Wartbarkeitsprüfung 2026-11-15 | beobachten | Startpläne je Disziplin beim Laden ergänzen, falls es im Spieltest fehlt |
| Strecke und Zielbahn rotieren mit derselben Formel; bei je drei Werten läuft der Sprint immer mit den Scheiben | Wartbarkeitsprüfung 2026-11-15 | beobachten | Versatz in der Formel, wenn die feste Paarung auffällt |
| **App fehlt:** drittes Plakat am Anschlagbrett (`plakate` kennt nur Schau und Rennen), Minispiel (das Minispielfenster startet bei einem Zielschießen das Rennen, `rennart` wirft), Zielschieß-Techniken im Technikfenster, Pokal- und Aushangbild (fallen auf die Schau zurück), Piktogramm in Jahreswertung, Erfahrung im Steckbrief, Coach-Texte in `fenster/hilfen.ts`, Info-Begriffe | Zielschießen im Kern | offen | App-Paket Zielschießen |

### Aus der Vorbereitung der Abenteuer im Kern (2026-11-15)

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| Gerüchte und Gegenstände sind vorbereitet (`stand.ausfluege.geruechte`, `.gegenstaende`), aber ohne Katalog: `GeruechtId` und `GegenstandId` sind noch `string` | [Abenteuer](systeme/abenteuer.md#was-der-kern-schon-kann) | offen | mit der Probe-Schatzsuche zu Aufzählungen machen; ein Test prüft dann die IDs in Voraussetzungen |
| Wahlen mit unerfüllten Voraussetzungen (`AusflugSzene.wahl[].moeglich`) zeigt die App noch nicht eigens an; heute hat keine Szene Voraussetzungen | Abenteuer, Kern | offen | mit der Probe-Schatzsuche entscheiden: ausgegraut mit Hinweis oder verborgen |
| Szenen, die vor Version 6 erlebt wurden, haben keine bekannte Wahl (`ErlebteSzene.gewaehlt` leer) | Migration `vonVersion5` | beobachten | – |
| `ErlebteSzene.ersterDrache` ist eine Drachen-ID; das Buch braucht später den Namen | Abenteuer, Kern | beobachten | bei der Archivform für Tiere außerhalb des Gestüts (Code-Review F14) Name und ID erhalten |

## Räume und Optik

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| Fressen an der Boxtür: Die Schnauze endet an der Türkante, der Trog hängt deshalb mit dem Rand knapp darüber; ob der Kopf „im“ Trog wirkt, im Spieltest prüfen | Stall-Bericht | beobachten | Trog tiefer und Kopf der Pose weiter hinab (Darstellung) |
| `REFERENZ_LAENGE` und `REFERENZ_HOEHE` in `drachenmassstab.ts` folgen der Geometrie der Haltungsprofile (Test vergleicht); ändern sich die Profile, müssen sie nachgezogen werden | Stall-Bericht | beobachten | Werte aus `bauen(REFERENZ_AUSSEHEN[art]).bbox` übernehmen |
| Freie Box ist nur am dunklen, leeren Türausschnitt zu erkennen (ohne Schild und Trog) | Stall-Bericht | beobachten | geschlossener oberer Türflügel als gemalte Ebene je Stufe |
| Tiere der Notunterbringung liegen im Gang vor den Türen und verdecken Rosetten und Tröge (Prüfung meldet „prüfen“, gewollt) | Stall-Bericht | beobachten | Strohlager weiter nach vorn, falls es stört |
| An einer Tür haben höchstens drei Rosetten Platz; weitere Titel nennt nur die Statuszeile | Stall-Bericht | beobachten | Rosettenbrett am Pfosten |
| Boxansichten (Box, Nest, Sonnenwiese) behalten ihre Bilder: Drachenmaß nur über die größeren Drachen und die Gegenstände (Sattel, Bürste) | Stall-Bericht | beobachten | falls sie zu klein wirken: neue Blockouts mit höherer Decke und Raufe in Drachenhöhe |
| Auf der Gestütsübersicht liegen die Ruheständler der Sonnenwiese im Kartenmaßstab (≈ 60 px) | Stall-Bericht | offen | wie in der Stadt keine winzigen Drachen: Wiese leer oder als Symbol, Drachen erst in der Nahansicht |
| Händlerhof und Box auf der Sonnenwiese nur in einer Jahreszeit | Optik-Bericht | offen | Herbst- und Winterfassung per Bearbeitung |
| Kontor: Der Abreißkalender deckt den gemalten Monatskalender nur ab | Optik-Bericht | offen | Hintergrund ohne Kalender flicken |
| Anschlagbrett zeigt höchstens drei Aushänge; weitere Termine nur im Fenster | Optik-Bericht | beobachten | – |
| Pipeline: `app_liefern.py` ohne `--nur` kodiert alle App-Bilder aus verlustbehafteten Rohbildern neu | Optik-Bericht | beobachten | nur mit `--nur=…` liefern (steht im README); Rohbilder verlustfrei halten |
| Pipeline-Modell der Stadt zeigt noch die alten gemalten Zettel (Flicken erst bei der Lieferung) | Optik-Bericht | offen | Flicken in das Modell übernehmen |
| Grafikstil wirkt generisch und „KI-generiert“; für 1.0 braucht das Spiel einen eigenen Stil ([Roadmap, Phase 6](roadmap.md#phase-6--feinschliff-und-veröffentlichung)) | Auftraggeber | in Arbeit (Abschluss) | Papiertheater in kolorierter Federzeichnung ([ADR 0015](entscheidungen/0015-optik-papiertheater-in-kolorierter-federzeichnung.md)), Arbeitspakete 1–6 abgenommen; offen: zwei Auflagen vom 2026-11-14, Abschlussfotos, Rückfrage „alte Fassung“ ([Umsetzung](grafik/papiertheater-umsetzung.md#stand-der-pakete)) |
| Oberfläche „Zuchtbuch“: nur der Steckbrief ist geprobt; Blatt, Pergament, Dialog, Tabelle, Übersicht und die Zustände fehlen; Mauszeiger und Abdunkeln sind Vorschlag | Proben Oberfläche 2026-11-13 | umgebaut (`cfb1097`, `43188c2`, `c8ca996`, `be5d83a`, `fcb0198`); Prüfung D und E ohne Befund in 60 Ansichten | Auflagen: keine Lineatur durch Schrift; jeder Zeiger-Zustand im Stil; Abdunkeln 32 %, Feder und Hand, Karteikarte, grünes Etikett, goldenes Siegel ([Umsetzung, 5.3](grafik/papiertheater-umsetzung.md#53-oberfläche)) |
| Pipeline, Jahreszeiten: Fassung `c` mit festen Sommerfarben machte aus der Winter-Übersicht eine grüne Wiese, ohne dass eine Nieten-Kennzahl anschlug; behoben mit Farben je Jahreszeit, erprobt nur am Winter (3 von 3) | Arbeitspaket 1 (2026-11-13) | beobachten | Herbst und Frühling am Anfang von Arbeitspaket 4 ansehen |
| Pipeline, Hinweis „Farbdrift“ (Median > 25) ist an nur sieben Bildern geeicht; kein Nieten-Urteil | Arbeitspaket 1 | beobachten | Schwelle im Serienlauf nachziehen |
| Pipeline, Sprites: Ausbeute im Probelauf 1 von 3; die Kennzahl „Saum“ schlägt bei hellen Wänden fälschlich an (17–32 % ohne sichtbaren Saum) | Arbeitspaket 1 | beobachten | 4–6 Seeds je Sprite einplanen; Saum-Kennzahl nur als Hinweis |
| Umgezeichnetes Kontor: Der Wandkalender trägt Pseudo-Ziffern (Text im Bild), die grüne Filztafel ist fast deckend; Anker in Kontor und Stall werden errechnet, `umzeichnen.py anker` zeigt sie nicht | Arbeitspaket 1 | offen | prüfen, ob der Abreißkalender die Ziffern verdeckt, sonst Kalender flicken; Filztafel mit anderem Seed |
| Probebilder des Neuaufbaus: beim Bruthaus nach Skizze ein schmaler heller Streifen oben; Scheunenrot des Händlerhofs kräftig; neues Tor-Sprite flacher als 45° gesehen, bei Seed 3 mit Bodenstück | Arbeitspaket 1 | beobachten | im Serienlauf von Arbeitspaket 4/5 gegen die Übersicht prüfen |
| Text zu Bild für Innenräume mit `Stil.szene` ergibt ohne Referenz ein Papiermodell auf weißem Grund | Arbeitspaket 1 | beobachten | Innenräume nur umzeichnen oder nach Blockout-Skizze aufbauen |
| Alte Katalog-Einträge zeigen mit `@ziel`, `spike:` und alten Stems auf Bilder im alten Malstil; unverändert neu erzeugt ziehen sie den alten Stil zurück | Arbeitspaket 1 | beobachten | steht im Kopf von `katalog.py` und im README; neue Bilder nur mit `umzeichnen:`/`app:`-Referenzen |
| Die Probe `prototypen/stilproben/raeume-umzeichnen/` und `grund_umzeichnen.py` erzeugen nach den Änderungen an `UMZEICHNEN` und `KAMERA` nicht mehr wörtlich die dokumentierten Prompts (deren JSON behalten die alten) | Arbeitspaket 1 | beobachten | – |
| Alte Rohbilder im Repo: 132 WebP und 190 JSON in `werkzeuge/raeume/roh/`, PNGs in `werkzeuge/teile/roh/`; `teile/uebersicht.py` und `aufbereiten.py --aufraeumen` kennen nur das alte `roh/` | Arbeitspaket 1 | offen | in Arbeitspaket 7 entscheiden: entfernen oder auslagern |
| Briefpapier nach Ton: amtliche Briefe (`ton: 'amtlich'`) auf förmlichem Papier mit Briefkopf, Alltagspost auf schlichtem Papier; das Feld `ton` entsteht im Kern (andere Sitzung) | Auftraggeber 2026-11-13 | umgesetzt (`c8ca996`) | `briefTon(brief)`; Duzton-Hinweise der Oberfläche als eigener Zettel neben amtlichen Briefen |
| Oberfläche: Den Zeiger über Scrollleisten setzt der Browser selbst; `b-buch.webp` geliefert, aber ungenutzt | Arbeitspaket 6 | beobachten | `oberflaeche.mjs` läuft mit `GRAFIK=gpu` bzw. über `aufnehmen.sh --fenster` mit der Grafikkarte; die Ehrung mit goldenem Siegel nimmt `aufnehmen.sh` mit einem Stand zur Laufzeit auf (`674cc45`) |
| Farbangleichung (Sepia, `stil/spiel.css`) liegt auf allen Sprites der Bühne, obwohl alle Sprites im neuen Stil sind (seit `016f1de`) | Arbeitspaket 6 | offen | entfernen; Teil der Rückfrage „alte Fassung“ |
| Oberfläche „Zuchtbuch“, Leiste: Mit IM Fell English und EB Garamond bleiben bei 1280 px nur rund 200 px für die Statuszeile (Halt-Hinweis in der Probe nur als ⚑); die Leiste wächst bei großer Schrift nicht mit | Fensterproben 2026-11-13 | offen | in Arbeitspaket 6 eine Regel festlegen, was bei Platzmangel weicht |
| Oberfläche „Zuchtbuch“, Schrift: IM Fell English hat Mediävalziffern, in Kapitälchen wird die „1“ zum „I“; die Regel „kein ß in IM Fell English SC“ betrifft auch Knöpfe, Reiter und Zettel-Titel („Schließen“) | Fensterproben 2026-11-13 | offen | Ziffern 0–9 aus EB Garamond (wie in den Proben); ß-Prüfung aus den Proben in die App übernehmen |
| Oberfläche „Zuchtbuch“: Mauszeiger der Proben sind 40 px (App 32 px, manche Systeme verkleinern größere) | Fensterproben 2026-11-13 | offen | Zeiger bei 32 px prüfen; das goldene Siegel ist geliefert (`c8ca996`, `672d4bc`) |
| Oberfläche „Zuchtbuch“, nicht geprobt: Meldungen, Hinweiskasten, Raumtitel und Namensschild, Hotspot-Marken, Schieberegler, Radioknöpfe | Fensterproben 2026-11-13 | offen | beim Umbau (Arbeitspaket 6) mitgestalten und im Bildschirmfoto prüfen |
| Gliederfigur: Boxtür-Pose bleibt ein gerendertes Standbild; kein Übergang zwischen Stand- und Flugfigur (Abheben, Landen); überkreuzte Beine im Liegen; der schlängelnde Lindwurm taucht leicht in den Boden; beim Fressen knickt der kurze Hals des Schlüpflings stark | Spike Papierdrache | offen | Boxtür später als Figur aus Hals und Kopf hinter der Tür; Halsbeugung bei Jungtieren auf den Vorderkörper verteilen |
| Papiertheater: In der Übersicht zeichnet das Bildmodell bei farbigen Druckbildern (5b, 5c) weiße Ränder um die Gebäude | Stilproben | beobachten | Gebäude ohnehin als eigene Sprites ohne Kante erzeugen; Kante und Schatten zeichnet die Bühne |
| Leitbilder der Arten im Druckbild 5c hat das Bildmodell frei gemalt; der Drache aus Teilen erreicht sie noch nicht ganz (Schraffur) | Stilproben | beobachten | als Ziel für das Umzeichnen der Teilebibliothek nutzen |
| Studienblatt: Aquarell-Lasuren sind blass, die Flügelfarbe der Probe kam erst nach einer eigenen Regel; unklar, ob kräftige und blasse Gen-Farben unterscheidbar bleiben | Stilproben | beobachten | im Teile-Spike mit zwei Farbschlägen prüfen |
| Schraffur-Stile (Studienblatt, Kupferstich): Strichdichte auf Teilen, die entlang der Körperkurve gestreckt werden, ist ungeprüft | Stilproben | beobachten | im Teile-Spike prüfen |
| 90er-Raster: bei Faktor 4 ist ein Drache im Stall etwa 140 Pixel lang, feine Gen-Unterschiede gehen verloren; gemeinsame Palette verfälscht blasse Drachenfarben | Stilproben | beobachten | Faktor 2, Palette je Raum mit festen Plätzen für Drachenfarben |
| Papiertheater: starke Biegungen zeigen die Glieder – am Hals fächern Bauchplatten und Schuppen an den Laschen auf | Spike Papierdrache | beobachten | mehr Glieder an stark gebogenen Stellen oder Laschen ohne Bauchplatten-Naht; beim Lindwurm senkt sich schon der Vorderkörper mit |
| Farbholzschnitt: begrenzte Palette der Räume gegen frei vererbbare Drachenfarben; Zeichentrick: Ton kippt ins Kindliche | Stilproben | beobachten | nur relevant, falls einer der beiden Stile in die engere Wahl kommt |
| Umzeichnen vorhandener Räume: nur am Kontor erprobt, Versatz 0–8 Pixel; Seed 1 war in allen acht Stilen eine Niete; Masken und Flicken ungeprüft | Stilproben | beobachten | nach der Stilentscheidung an Stall und Labor wiederholen, Deckung mit `anker.py` prüfen |
| Papierfigur im Nest: Schlüpflinge von Lindwurm und Himmelsdrache liegen gestreckt in Bögen und ragen deutlich aus dem Nest (Einrollen ließ den Schwanz senkrecht stehen); beim Wyvern-Schlüpfling ragen Kopf und Schwanzspitze, beim Glutdrachen-Schlüpfling die Schnauze knapp heraus | Arbeitspaket 3 (2026-11-13) | offen | eigene Neststellung für Schlangenformen (Spirale) |
| Box: Lindwurm und Himmelsdrache legen im Schlaf den Kopf hinter den Trog | Auflagen A–C (2026-11-13) | erledigt (`ce2d744`): Trog vorn links | Tiefenordnung der Box (Arbeitspaket 4/5) |
| Junger Lindwurm und junger Himmelsdrache sind an der Boxtür zu sehen, aber sehr klein (Maßstab, nicht Pose) | Arbeitspaket 3 | beobachten | im Spieltest prüfen |
| Box: Der Trog steht vor dem Kopf des schlafenden Glutdrachen | Arbeitspaket 3 | erledigt (`ce2d744`): Trog vorn links | Tiefenordnung bzw. Grenzen der Box beim Umzeichnen (Arbeitspaket 4/5) |
| Kontakt- und Schlagschatten der Drachen folgen dem Standbild, nicht der laufenden Bewegung (fällt beim Kopfheben im Fressen leicht auf) | Arbeitspaket 3 | beobachten | Schatten je Bild aus der Figur |
| Der CSS-Filter der Farbangleichung liegt weiter auf laufenden Papierfiguren: `stil/spiel.css` nimmt ihn Figuren ab (`filter: none`), aber `buehne/Figur.svelte:227` setzt `saturate(0.9) sepia(0.12) …` auf `canvas.bewegt` nicht hervorgehobener Drachen und gewinnt durch die höhere Spezifität. Bewegte Drachen sind damit leicht sepia, Standbilder nicht | Arbeitspaket 3, nachgeprüft in Arbeitspaket 7 | offen | Regel in `Figur.svelte` auf die Hervorhebung beschränken |
| Ohne Grafikbeschleunigung schaltet die Bewegung ab, acht Drachen brauchen 11,6 s bis zum Aufbau (mit Grafikkarte 2,8–3,9 s, Hauptthread ohne Aufgabe über 50 ms); unter virtueller Zeit hing die Entwicklerseite des Flugrennens beim Laden | Arbeitspaket 3 | beobachten | – |
| Stall im Papierstil: Fassung `a` machte die Türöffnungen hell; neue Fassung `dunkel` hält sie als dicht schraffierte Fläche (bewusste Ausnahme von „keine deckenden Flächen“); Nieten-Regel „dunkel ≥ 20 %“ zählt jetzt nur Dunkles außerhalb gewollt dunkler Flächen | Arbeitspaket 4, Stall (2026-11-13) | entschieden: Öffnungen dunkel wie geliefert | vor Labor, Kontor, Box und Übersicht an einem Seed prüfen, ob gewollt dunkle Stellen (Kamin, Ofen, Nacht im Fenster) erhalten bleiben |
| Stall 3: Halbtüren, Banner und Laternen kräftiger getönt als die Box (Sättigung 86 gegen 72) | Arbeitspaket 4, Stall | beobachten | Kriterium „Räume 6“ im Blick behalten |
| Händlerhof: nur ein Gatterflügel (≈ 2 m, zaunhoch) für eine 4 m breite Öffnung; Scheuneninneres hell statt dunkel (wegen der Helligkeit); linke untere Ecke leicht aufgehellt; Sättigung 88 etwas über den Vorbildern | Arbeitspaket 4, Händlerhof | entschieden: Inneres hell, ein Flügel | – |
| Händlerhof: Die Drachen werfen weiter lange Schlagschatten nach links unten (`schlag` in `raeume/haendlerhof.ts`); ob das zu „Schatten leicht, die Bühne zeichnet ihn“ passt, ist ungeprüft | Arbeitspaket 4, Händlerhof | offen | mit Arbeitspaket 5/6 prüfen |
| Der Markt bietet nur Wyvern, Glut- und Funkendrache an; Himmelsdrache und Lindwurm lassen sich auf dem Händlerhof nicht zeigen (Lindwurm ab Ruf 25 seit ADR 0017) | Arbeitspaket 4, Händlerhof | beobachten | für Aufnahmen einen Vorführstand mit allen Arten |
| Neuaufbau von Innenräumen mit dem Bühnen-Satz `szene` ergibt Papiermodelle mit Rand; besser das Druckbild ohne Bühne mit gedämpft benannten Innenraumfarben (`_STIL_INNEN_DRUCK`); Kennzahlen je Seed: Helligkeit 175–195, Sättigung ≤ 90, weiße Pixel unten, in Ecken und äußeren Spalten | Arbeitspaket 4, Bruthaus | beobachten | für spätere Räume so verfahren |
| Stadt: Die Scheune des Drachenhändlers ist jetzt das größte Gebäude; der Raumtitel „Stadt · Markt“ wird oben angeschnitten (Oberfläche) | Arbeitspaket 4, Stadt | offen | Titel in Arbeitspaket 6 prüfen |
| Umzeichnen mit Fassung `a` nimmt gewollt Dunkles und Farbiges weg (Türöffnungen, Filztafel, Ziegel); eigene Fassungen `dunkel`, `filz`, `ziegel` je Raum (`FASSUNG_JE_PRAEFIX`) | Arbeitspaket 4, Serie (2026-11-13) | beobachten | je Raum zuerst einige Seeds mit `a` ansehen |
| Labor 1 ist mit 71 % der Ausschnitte ≤ 3 px knapp über der Grenze (nur mit aufgehellter Vorlage deckungsgleich); Fenster 3–5 px daneben, Anker passen | Arbeitspaket 4, Labor | beobachten | – |
| Übersicht: Alle sechs abgesteckten Flächen sind geflickt; der Weg endet jetzt in der Wiese, wo früher frei-1 lag | Arbeitspaket 4, Übersicht | beobachten | gewollt |
| Pipeline: `ankermasse` in `richten.py` findet die errechneten Anker von Kontor und Stall nicht; geprüft wird dort nur über die Kantenüberlagerung | Arbeitspaket 4 | beobachten | – |
| Stalltore der Übersicht: Stufe 1 ≈ 90 px, Stufe 2 ≈ 95 px, Stufe 3 ≈ 110 px; verlangt waren ≥ 110 px (Glutdrache ≈ 105 px). In situ macht das Tor stets 0,35–0,4 der Gebäudehöhe aus; größer zeichnen ließe das Dach von Stufe 1/2 bis an das Bruthaus reichen | Arbeitspaket 5, Übersicht (2026-11-14) | abgenommen wie geliefert (Auftraggeber 2026-11-14: „Die Stalltore sind gut.“) | – |
| Briefkasten: Die Fahne „unten“ ist ein kleines rotes Quadrat an der Seite und schwer vom Zustand „oben“ zu unterscheiden; Winter-Ställe tragen Schnee nur auf dem Dach | Arbeitspaket 5, Übersicht | beobachten | im Spieltest prüfen |
| Angebotsbilder der Händlerin brauchten rund 49 s: überwiegend ein Messfehler (Prüfwerkzeug verband sich mit einem liegengebliebenen SwiftShader-Chromium auf Port 9341), dazu ein echter Mangel: Bildchen in Fenstern warteten hinter den Raumfiguren | Arbeitspaket 7 (2026-11-14) | erledigt (`8e93cb4`, `4c7cff2`) | Zeitplaner mit Vorrang für Fenster-Bildchen; mit Grafikkarte 1,4–1,9 s; Fotos aus `oberflaeche.mjs` vor dem Fix neu aufnehmen; Konstruktor des Renderers bleibt eine lange Aufgabe (≈ 200 ms); Zuchtbuch mit 20 Bildern ≈ 6 s (ein Muster-Worker) |
| Seitenreserve 344 px je Seite für Übersicht, Kontor, Labor und Wiese (`f67c642`); die Ränder der vier Jahreszeiten der Übersicht sind ähnlich, aber nicht Baum für Baum deckungsgleich; Box und Nest ohne Reserve (geschlossener Raum, das Modell malte nur leeres Papier), dort füllt die Füllung | Auflage Bühne (2026-11-14) | beobachten | – |
| Aufnahmen: `werkzeuge/staende.mts` schreibt `stabilerWert` aus `raeume/geometrie.ts` ab (Node lädt die Datei wegen des JSON-Manifests nicht); ändert sich das Original, fressen im Stall nicht mehr alle Drachen | Arbeitspaket 7 | beobachten | – |
| Übersicht, Bodenkontakt: Grasbüschel stehen je Jahreszeit an leicht anderer Stelle; die Winterfassungen sitzen ein paar Pixel anders als die übrigen | Sitzungsleitung 2026-11-14 | beobachten | je Jahreszeit eigenes Bild aus `bodenkontakt.py`; beim Wechsel der Jahreszeit prüfen, ob es stört |
| Übersicht, Bodenkontakt: Labor 1 und 2 nehmen am Kamin etwas Baumgrün in die Matte mit | Sitzungsleitung 2026-11-14 | offen | Matte oben am Dach enger fassen oder Seed wechseln (`bodenkontakt.py`) |
| Deckkatalog: Die Prüfung meldet zwei angeschnittene Zeilen (Karte eines Deckrüden am unteren Rand der linken Seite, „bei Dorflehrerin Mathilde …“) | Abschlusslauf 2026-11-14 (`fenster/28-deckkatalog`) | offen | Zeilenende wie in den übrigen Büchern |
| Demo der Darstellung, `?nur=vergleich`: Die Konzeptbilder fehlen (nur Alternativtext), weil der Vite-Server der Demo `prototypen/grafikproben/` nicht ausliefert; die Boxtür der Demo ist eine braune Fläche | Abschlusslauf 2026-11-14 (`screenshots/demo/vergleich-konzept`, `boxtuer`) | beobachten | Bilder in die Demo kopieren oder den Pfad freigeben |
| Bruthaus-Nester sind nur in der Aufsicht gezeichnet (flach); die vordere Ebene deckt das Ei kaum | Arbeitspaket 5, Bruthaus (2026-11-13) | beobachten | – |
| Figuren im Papierstil wirken etwas schlanker als die alten (Höhe über den Anker, Breite aus dem Bild); das Kinderstuben-Schild bleibt HTML, weil Namen und Warnung wechseln | Arbeitspaket 5, Figuren | beobachten | – |
| Alte Bilder: `labor/farbkundler` (Spike, alter Stil) bleibt Rückfall für `labor/talentspaeher` (`raeume/labor.ts:35`) und steht in `test/buehne.test.ts:167`; `ui/holz`, `ui/pergament`, `ui/ecke` setzt `main.ts:29–31` als CSS-Variablen, aber keine Regel nutzt sie | Arbeitspaket 5, Bestand Arbeitspaket 7 | offen | Rückfall und Test auf ein Bild im neuen Stil umstellen; die drei Zeilen in `main.ts` und `uiUrl` streichen, danach die Bilder entfernen. `schierlampe` und `nest-*` sind im Papierstil, die Schatten-Ebenen der Box geliefert (`4a24f6c`) |
| Kontor 3: Am linken Rand des Abreißkalenders schaut ein schmaler Streifen des gemalten Monatskalenders hervor; Wanderpokal (64 px) und Ehrenteller (61 px) sind breiter als der Abstand der Schrankplätze (55 px) | Arbeitspaket 5, Kontor (2026-11-13) | offen | Kalender im Hintergrund flicken; Plätze im Schrank breiter |
| Kontor-Panorama (2026-11-15): An der freien rechten Seitenwand des Bauwinkels (x ≈ 2075–2500) kann später die Tür zum Trophäenzimmer liegen ([Ideen-Pool](ideen-pool.md)); dort ist bewusst nichts gezeichnet | Rückmeldung Auftraggeber 2026-11-14 | vorgemerkt | Tür als Bearbeitung des Bauwinkels (`umzeichnen.py anbauen`), Fläche → Trophäenzimmer |
| Kontor-Panorama: Das Modell setzte die Ecke zur Seitenwand früher als verlangt; der Bauwinkel ist ≈ 1,8 m Rückwand breit, der Rest ist leere Seitenwand. Ob das Ende des Panoramas leer wirkt, im Spieltest prüfen | Kontor-Panorama 2026-11-15 | beobachten | Breite auf ≈ 2300 kürzen oder die Tür (Zeile oben) dorthin |
| Kontor: Die In-situ-Aufträge `kontor-post-*`, `kontor-zuchtbuch` und `kontor-trophaee-*` nennen ihre Rahmen in Koordinaten des alten 1600-px-Bilds; seit Seitenreserve und Panorama läge ihr Fenster daneben (der Bautisch ist umgestellt) | Kontor-Panorama 2026-11-15 | offen | vor einem neuen Lauf auf Bildpixel umrechnen (+ 344) |
| Labor: Die Geräte und Figuren sind auf den blassen Hintergründen gezeichnet worden; im neu eingefärbten Labor fallen sie nicht heraus (Sättigung der Geräte 0,22–0,54 wie die Requisiten des Kontors), sind aber nicht neu gezeichnet | Labor farbig 2026-11-15 | beobachten | bei Auffälligkeit einzelne Geräte in situ neu (`insitu.py app-erzeugen labor-*`) |
| Labor: Prisma, Musterlinse und Skelettspiegel sind 15–40 px von ihrem In-situ-Platz gerückt (frei von Fenstern und Nachbarn); Raumtitel der Vorführstände zeigt „12 von 10 Stellplätzen“, in Labor 1 „12 von 6“ (Vorführstand `zucht` mit `stufen=labor:1`) | Arbeitspaket 5, Labor | beobachten | Belegung des Vorführstands prüfen |
| Ein hoher Futterhaufen (Hammel, Beeren) verdeckt dösende Jungtiere an der Boxtür fast ganz | Arbeitspaket 5, Stall | beobachten | – |
| Freistell-Kennzahlen im In-situ-Modus der App sind locker (Drift bis 40, Maßstab bis 1,6); ausgewählt wurde nach Ansicht | Arbeitspaket 5 | beobachten | – |
| Stil nicht ganz aus einem Guss: Hintergründe eher realistisch gemalt, Gebäude eher wie Spiel-Assets | Spike | beobachten | Stil-Satz nachschärfen, gemeinsame Farbangleichung |
| In-situ-Ausschnitte stoßen bei Figuren an Grenzen; Blutprobenkasten, Talentspäher und Messstand (Stufe 3) fallen auf das Sprite zurück | Pipeline-Bericht | beobachten | Masken verbessern oder bei Sprites bleiben |
| Sonnenwiese und Tor liegen als Sprites vor, die App hat dafür keine Logik; Box je Stall-Stufe nur im Export | Pipeline-Bericht | offen | – |
| Wo Winterbilder fehlen, gleicht nur ein CSS-Filter an | App-Bericht | offen | fehlende Winterfassungen erzeugen |
| Schnee- und Regenpartikel, Postbote als Figur fehlen | App-Bericht | offen | Phase 6 |
| Trainingsplatz und Personalhaus erscheinen nirgends mehr (keine Bauplätze auf der Übersicht, kein Abschnitt in den Bauplänen); Ahnengalerie als Buch im Kontor | App-Bericht, ergänzt 2026-11-13 | offen | Phase 5: neue Gebäude erscheinen erst mit ihrem Bauplan am Bautisch |

## Drachen-Darstellung

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| Vierbeiner liegend: Kopf etwas tiefer als im Weltbild vorgesehen (0,46 statt 0,54 der Länge) | Darstellungs-Bericht (Profile) | beobachten | – |
| Liegender und schlafender Himmelsdrache wirkt raupenartig; echte überlappende Schleifen gehen mit dem 2D-Körperstreifen nicht | Darstellungs-Bericht (Profile) | beobachten | Tiefenordnung für Körperabschnitte |
| Liegender Wyvern: hoher Schwanzbogen, steiler Hals | Darstellungs-Bericht (Profile) | offen | – |
| Lindwurm mit Keule hebt im Schlaf die Spitze sichtbar vor dem Kopf | Darstellungs-Bericht (Profile) | offen | – |
| Jungtiere in der Boxtür-Pose schauen nur knapp über die Tür | Darstellungs-Bericht (Profile) | beobachten | gewollt („gerade so“); im Stall prüfen |
| Angelegte Flügel sind in kleinen Bildern nur ein schmaler Kamm | Darstellungs-Bericht | offen | – |
| Schlafender Lindwurm und Himmelsdrache wirken ausgestreckt statt eingerollt | Darstellungs-Bericht | offen | – |
| Beim Fressen drehen die Hörner mit dem Kopf nach vorn | Darstellungs-Bericht | offen | – |
| Marmorierung der Eier erinnert an Höhenlinien; das gemalte Ei wirkt glatter als die Drachen | Darstellungs-Bericht | offen | – |
| Ei im Papierstil: „marmoriert“ ist ab Raumgröße kaum von „glatt“ zu unterscheiden; das Glanzlicht bleibt ein weicher Fleck; am rechten Rand liegt ein schmaler heller Saum im Teil selbst | Arbeitspaket 2 | offen | Muster-Kontrast des Eis anheben; Glanzlicht flach; Saum nur durch neu erzeugtes Ei |
| Papierfigur: Am Oberschenkel des Glutdrachen läuft das Bein weich über die Bauchplatten aus, Schuppen scheinen durch (schwächer am Flügelansatz); kleine Stufen an den Schwanzgliedern des Himmelsdrachen; der Flügel des Glutdrachen endet über dem Rumpf fast gerade (Kriterium 6 knapp) | Arbeitspaket 2 | offen | harte Kante am Gliedrand im Zeichenplan; Flügelbogen in der Geometrie |
| Lauf ohne Schwebephase; ein flügelloser Vierbeiner „fliegt“ mit Körperwelle | Darstellungs-Bericht | beobachten | – |
| Mähne wirkt wolkig; gemalter und prozeduraler Kamm überlappen; Schwanzspitze verdickt; Naht zwischen Flügel und Rücken | Phase 2/3 | offen | – |
| Die langen Arten sind länger geworden: Himmelsdrache Referenzlänge 597 statt 521 (Nahraum 897 px, knapp unter der Obergrenze von 900 px; Boxansicht 1282 px statt 1141), Lindwurm 511 statt 440 (Nahraum 786 px); die gestreckte Leibform des Himmelsdrachen stößt an die Kappung | Überarbeitung 2026-11-11 | beobachten | Boxansicht und Händlerhof im Spiel ansehen; Bildschirmfotos der App zeigen beide Arten noch in alter Form |
| Schau-Minispiel wertet die Schwanzlänge (`minispiele/schau/logik.ts`): Der längere Schwanz des Himmelsdrachen (245 statt 220) hebt diesen Teilwert leicht | Überarbeitung 2026-11-11 | beobachten | beim nächsten Balancing der Schau mitprüfen |
| Kiefergelenk, Himmelsdrache: Unter dem Barthaar fehlen dem Unterkiefer am Lippenrand rund 12 Pixel Lippenstrich (der Schnitt der Maullinie weicht dort dem Strich aus); nur stark vergrößert zu sehen, bei offenem Maul liegt das Barthaar davor | Nachbesserung Kiefergelenk 2026-11-15 | beobachten | wenn es stört: Wegpunkte der Maullinie dort enger setzen oder den Lippenstrich im eigenen Kieferbild ergänzen |
| Kiefergelenk: Beim ersten Bildtakt des Öffnens wechselt die Figur vom ganzen Kopfbild auf die Stücke; dabei ändern sich wenige Pixel an Schnittkanten im halbdurchsichtigen Saum (Messwert in der Demo `?nur=ruhe`) | Kiefergelenk 2026-11-15 | beobachten | in Raumgröße nicht zu sehen; sonst die Säume beim Teilen weiter in ein Stück legen |
| Kiefergelenk: Die Falte an der Wange ist ein prozeduraler Tuschestrich, kein gezeichnetes Bild; sie zeichnen noch Wyvern, Lindwurm und Himmelsdrache (Funkendrache und Glutdrache brauchen keine, ihre Naht liegt hinter Stacheln bzw. im Schuppenfeld). Beim Funkendrachen ist der Versatz der Musterflecken an der Naht seit der schrägen Hinterkante nicht mehr zu sehen | Kiefergelenk 2026-11-15, Nachbesserung | beobachten | wenn sie bei einer der drei stört: Hinterkante wie beim Funkendrachen zu Stacheln oder Schuppen legen, sonst Falte per Inpainting |
| Maulinneres: Glutdrache, Wyvern und Lindwurm sind noch mit dem alten Verfahren gezeichnet (dunkler Spalt, breiter Maskenrand); `maulinneres.py` erkennt Luft jetzt nur in glattem Grau. Beim nächsten Liefern dieser Köpfe Rohbilder mit `--frisch` erzeugen und das Ergebnis ansehen | Nachbesserung Kiefergelenk 2026-11-15 | beobachten | bei Bedarf dieselben Angaben (`prompt_zusatz`, `spalt`, `rand`) wie beim Funkendrachen setzen |
| Flamme beim Feuerspucken: prozedural aus drei Papierzungen, nur in der Standfigur (Bewegung `feuerspucken`); ob das Zielschießen Feuer im Flug braucht, ist offen | Kiefergelenk 2026-11-15 | offen | mit dem Minispiel Zielschießen entscheiden; die Flamme hängt nur am Kiefer und geht auch an der Flugfigur |
| Boxtür „fressen“: Das Maul steht offen, der Kopf hängt aber zum Trog hinter die Tür; vom offenen Maul ist im Stall wenig zu sehen. Eine eigene Fütter-Bewegung in der Box gibt es nicht – das Maul öffnet sich, wenn der Drache in der Box frisst (Pose „fressend“) | Kiefergelenk 2026-11-15 | beobachten | im Spiel prüfen, ob das Füttern einen eigenen Anlass braucht |
| Gähnen im Raum: Stehende Drachen gähnen alle 40 s einmal (Bewegung `stehen`, je Drache versetzt) | Kiefergelenk 2026-11-15 | beobachten | Häufigkeit im Spieltest prüfen |

## Technik und Pflege

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| Dokumente verlinken Bildschirmfotos unter `packages/app/screenshots/` und Aufnahmen des Papierdrachen-Spikes; diese liegen seit dem 2026-11-14 nur lokal. Auf GitHub zeigen die Links ins Leere | Bereinigung der Historie | beobachten | bei Gelegenheit auf `design/bilder/` oder auf das Aufnahme-Werkzeug verweisen; `werkzeuge/stile/galerie.py` braucht zwei lokale Bildschirmfotos |
| Eingefrorene Teststände der Versionen 2 und 3 sind mit dem damaligen Kern erzeugt, nicht aus echten Spielständen der Historie | Code-Review J3 | beobachten | genügt, solange kein echter alter Stand anders aussieht |
| Code-Review 2026-11-14: Umbauten, die erst mit ihrem Feature fällig werden (Riesenfunktionen der Darstellung vor Lindwurm und Kiefergelenk, Fenster-Registrierung, Browser-Prüfung in der Pipeline vor dem Tutorial u. a.) | [Code-Review](reviews/2026-11-14-code-review.md#was-vor-einem-bestimmten-feature-getan-werden-sollte) | beobachten | Punkte F3–F14; beim Planen des jeweiligen Features nachlesen. F1 und F2 (Disziplin als Tabelle, Auffüllen beim Laden) sind mit dem Zielschießen umgesetzt (`c2f99b1`) |
| Ein JS-Chunk ist größer als 500 kB | App-Bericht | beobachten | Minispiele und Fenster nachladen |
| Minispiele im Holzfenster: bei kleinen Browserfenstern muss man scrollen | App-Bericht | offen | eigenes Bühnenlayout für Minispiele |
| Der Editor-Modus schreibt nichts selbst; die Ausgabe wird von Hand in die Raumdaten kopiert | App-Bericht | beobachten | Schreiben über einen Vite-Endpunkt im Entwicklungsbetrieb |
| `werkzeuge/raeume/raeume.py` rechnet noch mit 200 Einheiten je Meter; zwei Bruthaus-Fassungen im Export | Pipeline-Bericht | offen | aufräumen |
| Das Repository wächst durch Bilder (Spikes, Teile, Räume zusammen ~70 MB) | eigene Durchsicht | beobachten | ausgewählte Rohbilder notfalls auslagern (Git LFS) |
| Qwen-Image 2.1 ist nur nicht-kommerziell lizenziert | ADR 0005 | beobachten | vor einer kommerziellen Veröffentlichung neu erzeugen. Kandidaten laut Recherche vom 11.11.2026: FLUX 3 Image Klein (Kommunity-Lizenz, kommerziell frei unter 5 Mio. $ Umsatz, LICENSE.md noch prüfen), HiDream-O1-Image (MIT), Z-Image Turbo (Apache 2.0, ohne Bearbeitung) |

## Erledigt

| Punkt | Quelle | Commit |
|---|---|---|
| Vorbereitung der Abenteuer im Kern: erlebte Ausflugsszenen dauerhaft, Voraussetzungen und Abschluss an Szenen, Spielstand-Version 6; Erfahrung im Zielschießen aus Ausflügen | Auftraggeber 2026-11-15 ([Abenteuer](systeme/abenteuer.md)) | `973a962`, `be7e932` |
| Kiefergelenk nachgebessert: Funkendrache ohne harte Falte (Hinterkante schräg zu den Wangenstacheln), Himmelsdrache mit nur einem Barthaar (Kiefer aus eigenem, retuschiertem Bild) und ohne rote Sprenkel am Kinn; Maulinneres beider Köpfe mit lesbarer Zunge und Rachen | Abnahme Kiefergelenk 2026-11-15 | `6b8ac83`, `f697d78`, `9b8c748` |
| Kiefergelenk für alle fünf Kopfformen: Kopf in Oberkopf, Unterkiefer und Kehle geteilt, Maulinneres per Inpainting (mit Zähnen und zahnlos), Kiefer als Glied der Gliederfigur; Fressen mit offenem Maul, Gähnen, Feuerspucken mit Flamme; Boxtür „fressen“ mit offenem Maul; Werkzeuge aus dem Spike nach `werkzeuge/teile/` (F6, Teil Kiefer) | Auftraggeber 2026-11-14, entschieden 2026-11-15 ([Spike](../prototypen/spikes/kiefergelenk/README.md)) | `52f760d`, `7b10f23`, `b27f0c4`, `bfd7a38`, `d49f03c`, `4e7692d`, `a14316d`, `f62cc53`, `10bb2f4` |
| Testmodus und Halt eines Minispiels (`test=gut&halt=4`) wirkten nur hinter dem Hash; die Aufnahme `37-minispiel` zeigte deshalb seit jeher den Startbildschirm | Bodenrennen in der App | `9c76775` |
| Lindwurm im Rennen: Bodenrennen als Rennklasse (Variante A) im Kern und in der App – Plakat mit Flug- und Bodenrennen, Minispiel über den Felspfad, Bodentechniken, Gastgestüte im Ergebnis | ADR 0017 | Kern `645307d`, `51d2145`; App `7c6bba1`, `7aa6f15`, `48c8352`, `6c096fc`, `9c76775` |
| Kriechwyvern und andere Hybride mit Namen; die App zeigt Hybridname und Mischung getrennt (`ArtAngabe`), das Paarungsbuch die Art des Nachwuchses; das Ei wertet `mischung` aus | Lindwurm in der App | Kern `62949a6`; App `84d1a44` |
| Verdeckte Gene: Steckbrief, Zuchtbuch, Schlupfbrief und Ei nehmen die Ausprägung des Kerns (`BekannterGenotyp.auspraegung`), kein eigener Aufruf von `verdecktIm` mehr | Lindwurm in der App | Kern `62949a6`; App `84d1a44` |
| Deckkatalog: Rüdenkarten nur halb zu sehen – auch im Spiel, nicht nur in der Aufnahme. Hohe Karten auf beiden Buchseiten ließen der Schnittkante keine gemeinsame freie Zeile; der Körper endete weit oben. Jetzt dürfen hohe Einheiten ab einem Viertel der Sicht angeschnitten werden | Lindwurm in der App | `5dbef5f`, `0c3492e` |
| `STRECKENPROFILE[s].gewichte` (nur Fluggewichte) am Plakat: Die App nimmt `rennGewichte(v)`, die Gewichte stehen nur noch in `RENNKLASSEN` | Wartbarkeitsprüfung 2026-11-15 | `7c6bba1`, `1bbd893` |
| App für den Lindwurm (ohne Rennen): `SPIEL_ARTEN` statt `SLICE_ARTEN`, Tabellen je Art vollständig (Genitiv, `ART_INFO`); Standardtafel, Händlerin, Deckkatalog und Händlerhof mit Lindwurm (seltene Art vorn, Abzeichen „selten“); Artklasse Lindwurm am Anschlagbrett; „verdeckt: …“ und „Stummelflügel“ an Ei, Steckbrief, Zuchtbuch und Schlupfbrief; Kapitel „Die Arten“ im Handbuch; Vorführstand `lindwurm` | ADR 0017 | `8a292cd`, `ecac913`, `42c0c55`, `9cd7925`, `6c395c3`, `972d615`, `bc8b283` |
| Boxansicht (Box, Nest, Wiese) blasser als die übrigen Innenräume (Sättigung 0,26/0,25/0,28): graue Bretter wie im alten Labor | Prüfung Farbigkeit 2026-11-15 | `4581781` (Auftraggeber: „Ja, neu zeichnen.“; Fassungen `farbig-box/-nest/-wiese`, jetzt 0,39/0,35/0,38; Drachen heben sich weiter ab) |
| Alte Fassung der Darstellung (`einfaerbung: 'gemalt'`, Sepia-Angleichung der Sprites, `assets/teile-gemalt/`) war noch im Code: Auftraggeber am 2026-11-15 „die gemalte Fassung kann weg“. Einfärbung `gemalt` aus Shader, Renderer, Papierfigur, App und Demo entfernt, Sepia-Angleichung entfernt (Ausgrauen abwesender Tiere und unbekannter Farben bleibt); `teile-gemalt` bleibt als Vorlage der Werkzeuge (README dort), nicht im Bundle. Bilder im Spiel unverändert (Pixelvergleich) | Abschluss Papiertheater, Code-Review J6 | `b9835ec`, `d07dde8`, `517a509` |
| Eine Animations-Bildfolge (Sprite-Blatt) kostete neun Zeichenpläne je Drache: entfällt, `DrachenRenderer.animation` ist entfernt; Bewegung läuft nur über die Papierfigur | Darstellungs-Bericht | `fa4b354` |
| Code-Review J1: Git-Historie durch Bilder 578 MB – Bildschirmfotos und Aufnahmen nicht mehr versioniert, Historie bereinigt (jetzt 267 MB; der Rest sind Vorlagen, Teile und Proben, die gebraucht werden). Alle Commit-Kennungen haben sich dadurch geändert; die Verweise in den Dokumenten sind umgeschrieben | Code-Review 2026-11-14 | Bereinigung am 2026-11-14, Sicherung der alten Historie liegt beim Auftraggeber |
| Code-Review J2–J6: Programmfehler in der Konsole, eingefrorene Spielstände je Version und entkoppelte Migrationen, Kern-README ohne gespiegelte Zahlen, `werkzeuge/requirements.txt`, Voreinstellung `papier` im Renderer | Code-Review 2026-11-14 | siehe `git log` vom 2026-11-14 |
| Daumenregister kürzer, mit Symbolen statt Text | Auftraggeber 2026-11-14 | `a1af395` |
| Graskranz der Gebäude auf der Übersicht gepflegter | Auftraggeber 2026-11-14 | `2043177` |
| Übersicht, Bodenkontakt: Der Graskranz der Gebäude ist im Herbst recht dunkel und buschig | Eindruck der Sitzungsleitung 2026-11-14 | `2043177` (gepflegter Rasen) |
| Händlerhof mit vier großen Drachen: Der Drache auf Platz 4 (hinten rechts) steht fast ganz hinter dem auf Platz 3, der Schwanz des Himmelsdrachen auf Platz 2 hinter dessen Flügel (Vorlauf der Abschlussfotos, `haendlerhof-arten-rechts`) | Arbeitspaket 7 | `ae225c6` (Plätze neu) |
| Box: Der erwachsene Himmelsdrache legt im Schlaf Kopf und Geweih über den Sattel (Vorlauf der Abschlussfotos, `box-himmelsdrache-schlaf`) | Arbeitspaket 7 | `ae225c6` (lange Drachen schlafen gespiegelt) |
| Zuchtbuch mit großer Schrift: Die Prüfung meldet eine angeschnittene Zeile („Was du weißt“ auf der rechten Seite) | Vorlauf der Abschlussfotos (`26-zuchtbuch-gross`) | `cac3a27`; im Abschlusslauf ohne Befund |
| Die Bildschirmfotos in `packages/app/screenshots/*.jpg` (flach, nummeriert), `papierfiguren/`, `papiertheater/` und `packages/darstellung/demo/screenshots/` zeigen alte oder Zwischenstände | Arbeitspaket 7 | `68080eb`, `a3bf386`; Abschlusslauf auf `6481209` (67 Räume, 245 Fenster, 15 Demo-Seiten). Fotos liegen nur lokal (Code-Review J1): `packages/app/screenshots/index.html`, erzeugt mit `aufnehmen.sh --fenster --demo` |
| Kinderstube ist nur ein Stück Wand im Bruthaus | Spieltest 2026-11-13 | `8c15988`, `bfaf2f5` (Panorama mit eingerichteter Kinderstube, Requisiten in situ) |
| Oberfläche: Bühne ohne Beschnitt, breite Formate zeigen mehr vom Raum, gezeichnete Füllung statt Farbfläche (gewählt: Ornament); Griffregister als echtes Daumenregister (Papier in der Mulde, gewählter Abschnitt ohne Mulde); Buchfalz; kein abgeschnittenes Zeilenende | Auftraggeber 2026-11-14 | `87755d9`, `98207b1`, `cc32394`, `050cc42`, `6bb6d9b` (Bühne ohne Beschnitt mit Seitenreserve, Füllung Ornament, Daumenregister, Buchfalz, ganze Zeilen) |
| Die drei Angebotsbilder der Händlerin brauchen 49–55 s, bis sie gezeichnet sind, **auch mit Grafikkarte** (49 s, AMD Radeon 780M, 2026-11-14); Raumfiguren brauchen dort 5–7 s | Arbeitspaket 6, Arbeitspaket 7 | `8e93cb4`, `4c7cff2` (überwiegend Messfehler über einen liegengebliebenen Browser; Bildchen in Fenstern haben jetzt Vorrang) |
| Übersicht: Laborturm und Bruthauskuppel oben angeschnitten (ap5-stufe3-herbst); Gebäude wirken aufgelegt statt in die Wiese gesetzt (kein Gras am Sockel, harte Unterkante, eigener Bodenfleck) | Auftraggeber 2026-11-14 | `dffaa79` (Anker versetzt, Bodenkontakt je Gebäude, Stufe und Jahreszeit) |
| Räume ohne Panorama zeigen mit Seitenreserve Schiebepfeile (Welt 2288 px breiter als die Sicht) | Auflage Bühne (2026-11-14) | `98207b1` |
| Pipeline: `app_liefern.py` kennt in `SPRITES` noch die entfernten Schlüssel `hof/bauplatz`, `requisiten/bauschild`, `requisiten/pokal-gold`, `stadt/aushang-zettel`; ein Lauf mit passendem `--nur` legte sie wieder an | Bestand Arbeitspaket 7 | `90a08b4` |
| Übersicht: Ein langer Gestütsname (30 Zeichen, „Gestüt …“ ≈ 600 px) überdeckte als Raumtitel Labor und Bruthaus (Stufe 2 und 3; große Schrift ändert den Titel nicht) | Auftrag Arbeitspaket 7 (2026-11-14) | `f4ea90f` (Titel bricht ab 290 px um, Mitte zwischen Labor und Bruthaus, höchstens vier Zeilen; Test für alle Stufen und Jahreszeiten) |
| Maßstab, Übersicht: Stalltore der Gebäude-Sprites kleiner als die Drachen davor | [Maßstabs-Durchsicht](../prototypen/stilproben/massstab/README.md), freigegeben 2026-11-13 | `d7e2fa7`, `016f1de` (Stallgebäude mit Drachentor, auch im Winter) |
| Maßstab, Stadt: Scheune und Gehege des Drachenhändlers (linker Abschnitt) zu klein für Drachen | [Maßstabs-Durchsicht](../prototypen/stilproben/massstab/README.md), freigegeben 2026-11-13 | `c96226d`, `56225e1` |
| Maßstab, Bruthaus 1–3: passt weder zum Drachen- noch zum Menschenmaß | [Maßstabs-Durchsicht](../prototypen/stilproben/massstab/README.md), freigegeben 2026-11-13 | `8c15988`, `0a7c729` |
| Maßstab, Labor 3: Figurhöhen 243/254 px passen nicht zu den Tischen (Datenfehler, kein Bildfehler) | [Maßstabs-Durchsicht](../prototypen/stilproben/massstab/README.md), freigegeben 2026-11-13 | `b0b64ab` |
| Futterpose im Stall: Schnauze liegt hinter Tür und Trog statt vor der Tür im Trog | Spieltest 2026-11-13 | `efc2b16`, `bf2c348` |
| Briefsymbol auf der Übersicht passt nicht | Spieltest 2026-11-13 | `4372039`, `1430e49` (Briefkasten am Weg, Fahne oben und unten, Winter) |
| Urkunde und Jahreswertung sind neu gebaut, aber noch im alten Stil gezeichnet | Spieltest 2026-11-13 | `c8ca996` (Urkunde und Siegel im Stil) |
| Nicht mehr genutzte Bilder liegen noch im Manifest: `requisiten/bauschild`, `hof/bauplatz` (Requisit „bauplatz“ entfernt), `requisiten/pokal-gold`, `rosette-silber`, `rosette-bronze` (Rosetten prüfen: die Stalltüren nutzen sie weiter) | Umbau Bautisch und Trophäen | `113cea6` (Bauschild, Bauplatz, Pokal Gold entfernt; die Rosetten sind im Papierstil neu und an der Stalltür in Gebrauch) |
| Handbuch sitzt bis zu einem gemalten Buch auf dem oberen Drittel des Regals im Kontor (Platzhalter) | App-Bericht Texte | `bf01e9f` (Handbuch in situ im Regal) |
| Papier-Einfärbung ist nur eine Option des Renderers; das Spiel zeichnet weiter „gemalt“ | Überarbeitung 2026-11-11 | `81852a9`, `48e1384` |
| Stil-Satz der Papierbühne taugt nur für Innenräume; Richten und Nieten-Kennzahlen fehlen in `werkzeuge/raeume/`; `UMZEICHNEN` sagt „room“ | Probelauf Räume 2026-11-13 | `c1849a9`, `2e43b3f`, `ebcb8d3` |
| Gliederfigur liegt in der Darstellung (`packages/darstellung/src/figur/`), aber die App nutzt sie nicht: Räume zeigen weiter gerenderte Einzelbilder und Bildfolgen | Übernahme 2026-11-13 | `6dd795e`, `98edc9a`, `76e90d8` |
| `werkzeuge/raeume/insitu.py`: `MARKE_REF` verlangt noch „matching warm lighting; it casts a soft shadow“ und hat keinen Stilverweis | Arbeitspaket 1 | `206f294` (Stilverweis, kein gemalter Schatten) |
| Oberfläche: Der Raumtitel (und womöglich andere Bedienelemente auf der Bühne) wird oben angeschnitten, seit die Bühne bis zu 10 % beschnitten statt mit Rändern eingepasst wird | Durchsicht Arbeitspaket 6 (2026-11-13) | `495a898` |
| `design/oberflaeche/raumansichten.md` spricht noch vom Atmen per CSS | Arbeitspaket 3 | `fa3d94a` |
| Pipeline-Modell des Stalls (`werkzeuge/raeume/raeume.py`, Personen y 886; `layout.STALL_FRONT_GEMESSEN`) kennt die neuen Personen-Anker nicht; `pruefen.py` prüft sie an der alten Stelle | Arbeitspaket 4, Stall | `39c8628` |
| Tröge, Rosetten, Namensschilder, Tafel, Warnschild, Strohlager im Stall und Rieke im Händlerhof sind noch im alten Stil und fallen vor den hellen Räumen deutlich heraus | Arbeitspaket 4 | `efc2b16`, `aa30f4e`, `46844e5`, `96b1b50` (in situ bzw. als Figur im Papierstil) |
| Alte Händlerhof-Maße stehen noch in `werkzeuge/raeume/README.md` (Weltmaßstab: „Scheunentor ≈ 4 m, Zaun ≈ 1,5 m“) und `prototypen/stilproben/massstab/README.md`; alte Einträge `haendlerhof-drachenmass(-skizze)` in `katalog.py` und `skizzen.py` | Arbeitspaket 4, Händlerhof | `a820678` |
| Bruthaus-Panorama: Ein klickbarer Durchgang zur Kinderstube fehlt | Arbeitspaket 4, Bruthaus (2026-11-13) | Entscheidung des Auftraggebers 2026-11-14: Scrollen genügt, kein klickbarer Durchgang |
| `app_liefern.py` schrieb bei jedem Lauf die `quelle` aller Manifest-Einträge neu, auch mit `--nur` | Arbeitspaket 4 | `0a7c729` |
| Kontor ist farbiger als die Vorbild-Box (Sättigung 88–90 gegen 72: Wandkarte, Truhe, Bücher) | Arbeitspaket 4, Kontor | Entscheidung des Auftraggebers 2026-11-14: Die Farbigkeit bleibt |
| Skelett-Tafel in Labor 2 und 3 trägt Pseudo-Schrift aus der Vorlage (Text im Bild) | Arbeitspaket 4, Labor | `93e1ddc` |
| Aufnahmen: Mit SwiftShader und virtueller Zeit zeichnet die App die Papierfiguren nicht zuverlässig; Aufnahmen in Echtzeit mit Grafikkarte, Arbeitskopie aus `git archive HEAD` | Arbeitspaket 4 | `674cc45` (`aufnehmen.sh`: Arbeitskopie, Grafikkarte über CDP, Warten auf alle Drachen) |
| Stall: Der Raumtitel überdeckt seit dem Beschnitt der Bühne die Namensschilder der Boxen | Durchsicht Arbeitspaket 5 (2026-11-13) | `7bf96f7` |
| Nicht mehr genutzte Manifest-Einträge: `labor/insitu/labor-{1,2}-{erbfolgeAbakus,messstand,pigmentprisma}`, `labor/insitu/labor-3-pigmentprisma` samt Schatten, `requisiten/pokal-gold`, `requisiten/bauschild`, `hof/bauplatz`; der SVG-Ersatz in `Requisite.svelte` (trophaee, bautisch, brief, geraet) bleibt als Rückfall | Arbeitspaket 5 | `113cea6` (samt Schatten; der SVG-Ersatz in `Requisite.svelte` bleibt als Rückfall) |
| Papier-Einfärbung: Die Turing-Muster der Drachen werden in der Lasur sehr schwach (Kriterium 8), am stärksten bei Glutdrache und Glutfunke; Ursache ist die Lasur im Shader, die Haut- und Musterfarbe auf blankem Papier gleich dünn aufträgt ([Vergleich](../prototypen/spikes/papierdrache/aufnahmen/teile-ap2/17-muster.webp)) | Arbeitspaket 2 (2026-11-13) | `4244484`; Stufe 0,6 vom Auftraggeber am 2026-11-14 abgenommen |
| Ei neben Schlüpfling: Das Ei ist als einziges Objekt dunkel konturiert, der Drache hat keinen Umriss (am stärksten beim dunklen Lindwurm-Ei) | Arbeitspaket 2 | `46f9fc2`; Kontur 30 % vom Auftraggeber am 2026-11-14 abgenommen |
| Lebensdauer: alle Altersgrenzen verdoppelt (Abschied mit etwa 28–44 Jahren); die offene Frage zur Lebensdauer ist damit entschieden | Auftraggeber 2026-11-13 | siehe Commit „Drachenleben verdoppelt“; Messung in [balancing.md](balancing.md#lange-drachenleben-2026-11-13) |
| Meldung „übertrainiert“, obwohl nur gepflegt und gespielt wurde | Spieltest 2026-11-13 | c71b91a (Personal legt Ruhewochen ein) |
| Papiertextur kachelte mit Naht im Zuchtbuch und in der Tabelle des Messstands | Spieltest 2026-11-13 | 9de3701 (Textur füllt die Fläche) |
| Urkunden sahen nicht nach Urkunde aus | Spieltest 2026-11-13 | 9de3701 (Urkundenblatt mit Rahmen, Überschrift, Wachssiegel) |
| Jahreswertung unübersichtlich | Spieltest 2026-11-13 | 9de3701 (Karten je Liga und Disziplin, eine Rangliste mit Medaillen und Balken) |
| Drachen mit Seelenband auf der Übersicht zu klein | Spieltest 2026-11-13 | 9de3701 (2,2-fach) |
| Darstellungsfehler am Schwanzende von Lindwurm und Himmelsdrache (verwaschener Stummel, Schatten an der Quaste, Doppelbild im Spike) | Auftraggeber | 3f8ef16 (Renderer), 4f3176a (Zuschnitt im Spike) |
| Papierdrache: zerschnittene Rückenplatten (Splitter beim Lindwurm) | Spike Papierdrache | 4f3176a (Rückenkamm als eigene Papierteile) |
| Himmelsdrache wirkt zu dick, soll grazil und geschwungen sein | Auftraggeber | 1fd8733 |
| Lindwurm: Bögen falten sich im Laufen; Kopf taucht an der Boxtür beim Fressen ab | Überarbeitung 2026-11-11 | 1fd8733 |
| Lindwurm braucht eine überarbeitete Form: lang in zwei Bögen (Wahl des Auftraggebers) | Auftraggeber | 1fd8733, 9df8e45 |
| Papierdrache: weich abgeschnittener Hals am Kopf, auffällig in der Fresspose des Funkendrachen | Auftraggeber | 20341de (Kopf ohne Halsstück) |
| Papierdrache: Der weich schattierte Drache passt nicht in den gezeichneten Raum | Spike Papierdrache | a448d70 (Papier-Einfärbung im Renderer), 5ff8130 (Teile als Zeichnung) |
| Papier-Einfärbung: feine Schuppenlinien nahmen den Ton der Körperfarbe an statt brauner Tinte | Spike Papierdrache | 45e6ea3 (Tinte setzt in der Lasur früher ein) |
| Papierdrache: Gliederfigur lag nur im Spike; Jungtiere ungeprüft | Spike Papierdrache | 4f05fec (Modul `figur/` in der Darstellung mit Tests über alle Arten und Jungtiere) |
| Papierdrache: Der Lindwurm hob sich beim Hinlegen leicht an | Tests der Gliederfigur | 4f05fec |
| Gliederfigur konnte nicht fliegen | Auftraggeber | f818ce3 (Flugfigur aus der Flugpose, Fliegen und Gleiten) |
| Papier-Einfärbung: Die Flügelhaut endete über dem Rumpf mit einer geraden Kante | Spike Papierdrache | f1e274e (Flügelansatz als Bogen) |
| Gliederfigur: Laufzeit nur ohne Grafikkarte gemessen – mit Grafikkarte rund 0,1 s je Figur, dazu einmal je Muster 0,3 s wie bisher | Übernahme 2026-11-13 | f818ce3 (Messung im README des Spikes) |
| Papier-Einfärbung: blasse Farbschläge heben sich wenig vom hellen Raum ab – vom Auftraggeber am 2026-11-13 so belassen | Spike Papierdrache | ADR 0015, Nachtrag |
| Musterklammern der Gliederfigur: nicht anzeigen (Auftraggeber, 2026-11-13) | Auftraggeber | f818ce3 (abgeschaltet, als Option erhalten) |
| Teilesatz der Drachen im neuen Stil – vom Auftraggeber am 2026-11-13 gewählt: zarter Satz `federaquarell` für die Drachen, Ei aus `federzeichnung` | Probelauf Teile | [Umsetzung](grafik/papiertheater-umsetzung.md), Abschnitt 5.1 |
| Papier-Einfärbung: Eier ungeprüft, das Ei nicht umgezeichnet – neues Ei als Federzeichnung zeigt Schalenfarbe und Muster klar | Spike Papierdrache | e052dae (Teilesatz `federzeichnung`) |
| Weiße Seite beim Start ohne Fehlermeldung | Auftraggeber | cf81793 (Notfallanzeige) |
| Überlappende Laborgeräte übermalen einander | Auftraggeber | 9424527 (Ebenenpaare, Überlappungsprüfung) |
| Laborgeräte ohne Schatten, falsche Perspektive | Auftraggeber | 7e9caa1, 9424527 |
| Schau zu leicht für Funkendrachen; Rennen ohne erkennbare Chance; Gönner-Falle bei 0 Gold; Ruf über 20 wirkungslos | Balancing-Probe v2 | 2fbc0ab |
| Zu viele Drachen und Eier; Oberfläche wie eine Tabellenkalkulation | Auftraggeber | ADR 0007/0008, 5f9fb43, aa44fa9 |
| Drache im Rennen nicht animiert | Auftraggeber | da8ad2e |
| Wyvern sieht seltsam aus; lange Drachen zu wenig geschwungen (Haltungsprofile je Bauplan) | Auftraggeber | 1276a63 |
| Unter Last reißt der statistische Kern-Test das Zeitlimit | Pipeline-Bericht | 1276a63 |
| Drachen zu klein (zentraler Drachenmaßstab, Funkendrache ≈ 500 px) | Auftraggeber bzw. Berichte | 4bd2b98 |
| Ställe mit zu schmalen Boxen; Namensschild kollidiert mit dem Raumtitel | Auftraggeber bzw. Berichte | 4bd2b98 |
| Fressender Drache steht im Gang | Auftraggeber bzw. Berichte | 4bd2b98 |
| Markt: angebotene Drachen winzig (neuer Händlerhof) | Auftraggeber bzw. Berichte | 4bd2b98 |
| Zettel am Anschlagbrett nicht im Stil (gemalte Aushänge) | Auftraggeber bzw. Berichte | 4bd2b98 |
| Tafel im Labor (entfernt) | Auftraggeber bzw. Berichte | 4bd2b98 |
| Wochentafel im Stall (gemalte Schiefertafel) | Auftraggeber bzw. Berichte | 4bd2b98 |
| Bruthaus: Feuer und Thermometer gemalt | Auftraggeber bzw. Berichte | 4bd2b98 |
| Kontor: Poststapel und Abreißkalender gemalt | Auftraggeber bzw. Berichte | 4bd2b98 |
| Nahansichten für Nest und Sonnenwiese | Auftraggeber bzw. Berichte | 4bd2b98 |
| Startaussicht am Anschlagbrett, „Nenngeld angeschrieben“ | Auftraggeber bzw. Berichte | 4bd2b98 |
| Drachen wirken kleiner als Menschen: Weltbild „Drachen größer als Menschen“ – Funkendrache 560 px (Kopf ≈ 2 m), schwache Dämpfung (Glutdrache 792 px), Höhengrenze für den aufrechten Wyvern, Boxansicht 800 px, Menschen in Drachenräumen 244 px, Händlerhof mit Drachenscheune | Auftraggeber | 745de68 |
| Stallübersicht neu: Boxen von vorn mit Halbtür, Kopf über der Tür in der Boxtür-Pose, Namensschild, Rosetten und Trog an der Tür gemalt, freie Box leer, Notunterbringung mit gemaltem Warnschild; damit entfallen Box 2 im Holzstall und die doppelte Hälfte im Steinstall | Auftraggeber | 745de68 |
| Namensschilder im Stall und in der Boxansicht als HTML statt gemalt | Konzept „alles auf der Bühne ist gemalt“ | 745de68 |
| Boxtür-Pose der Darstellung im Stall eingebaut (Türkante auf der Halbtür, Halsausschnitt, Fressen über dem Trog; Porträt-Ausschnitt nur noch als Rückfall), Jungtiere mit der Türhöhe des ausgewachsenen Tiers | Stall-Bericht | 745de68 |
| Mutationen: eine bemerkenswerte je etwa 1200 Eier, Ziel ist eine je 15–25; die in ADR 0007 zugesagte Anhebung fehlt im Kern – Ereignis mit 5 % je Ei | Zuchtprogramm-Modell | 510a425 |
| Hybrid-Element fixieren: im Mittel 29 Gelege, Ziel sind 2–4 – Rate 0,1 im Spiel | Zuchtprogramm-Modell | 510a425 |
| Die Schau altert nicht: Der Altersfaktor wirkt nur auf die Ausprägung, die die Schau nicht nutzt | Langzeit-Probe | 510a425 |
| `schickeInRuhestand` setzt den Plan nicht zurück: Der Ruheständler frisst weiter das Trainingsfutter | Langzeit-Probe | 510a425 |
| Einnahmen wachsen nicht mit dem Stall: Preisgeld durch Kalender und Nennungslimit gedeckelt, jeder Drache kostet 300–340 Gold im Jahr; acht Drachen tragen sich kaum, fünf horten 13 650 Gold – Preisgeld nach Liga; offen bleibt das späte Geld (siehe unten) | Langzeit-Probe | 510a425, ba9f817 |
| Die Startaussicht zeigt ohne Messstand exakte Basiswerte und Korridore aller Gegner; das widerspricht ADR 0001 | Durchsicht | 510a425, ba9f817 |
| Dorfliga für trainierte Gründer zu leicht: 55–58 % Siege und über 90 % Podest, Ruf 100 schon im dritten Jahr – jetzt 35 % Siege in den ersten zwei Jahren | Kern-Bericht Block 1 | 510a425 |
| Der Probe-Spieler der Balancing-Probe sieht Startzahlen, als hätte er einen Messstand – der Spieler der Langzeit-Probe weiß nur, was das Spiel zeigt | Kern-Bericht Block 1 | e2185b4 |
| Ruf erreicht in der Probe schon im dritten Jahr 100; Halterbriefe bringen bei vollem Zuchtbuch bis zu etwa 10 Ruf im Jahr dazu – siehe Ruf-Deckel | Kern-Bericht Block 2 | 510a425 |
| Qualitätsschwellen für Ruf beim Verkauf sind seit dem Idealstandard zu hoch: Typische Tiere bringen keinen Ruf mehr | Kern-Bericht Block 2 | 510a425 |
| Besondere Tage heben die mittlere Bindung um 3–5 Punkte gegenüber den Schwerpunkten allein – Bindung je Ausflug von 3 auf 2 gesenkt | Kern-Bericht Block 3 | 510a425 |
| `ZEITRAUM_BRIEFE_MAX` und `POST_MAX` stehen in `post.ts` statt unter `daten/` | Kern-Bericht Block 3 | 510a425 |
| Der Kern meldet den Festtag-Halt erst als erledigt, wenn alle drei Nennungen vergeben sind, auch wenn nur zwei Drachen starten dürfen; die App rechnet deshalb selbst | App-Bericht Teil 1 | 510a425, ba9f817 |
| Das Anschlagbrett ist lang und muss gescrollt werden – neu angeordnet; bei 1600 × 900 ohne Scrollen | App-Bericht Teil 1 | ba9f817 |
| Kommentar zu `EiInfo.verfaelltWoche` spricht noch von „verdorben“; `brutpflege` am Ei zählt Einheiten (drei je Tag) | App-Bericht Teil 1 | 510a425 |
| Artklassen wechseln durch die drei Arten: Ein reines Funkendrachen-Gestüt hat an zwei von vier Artklassen-Festtagen keine Schau – an Artklassen-Festtagen startet jeder reinrassige Drache in der Klasse seiner Art; Mischlinge haben dort weiter keine Schau | Zahlen-Abstimmung | 510a425, ba9f817 |
| Fernhybride praktisch gesperrt (Gelege aus zwei Ritual-Hybriden brauchte Hunderte Versuche) – Ritual-Regel: Ein Ritual wirkt je Verpaarung und hebt die Unfruchtbarkeit von Ritual-Hybriden auf; die Aktion bleibt bis zum Alchemisten gesperrt | Zuchtprogramm-Modell | 7c1d924 |
| Spielstände wuchsen bis zum 14. Jahr auf etwa 1 MB – Genome kompakt gespeichert, alte Ranglisten und Einladungen gekürzt (Version 5); jetzt 621 KiB und etwa 40 kB je Spieljahr | Zahlen-Abstimmung | 7c1d924 |
| Lage des zweiten Kinderstuben-Platzes ungetestet – Vorführstand mit zwei Jungtieren, Anker je Stufe | App-Bericht Teil 2 | 81c14fc |
| Anker der drei neuen Laborgeräte waren geschätzt – in allen drei Laborstufen neu gesetzt und auf Überlappung geprüft | App-Bericht Teil 1 | 81c14fc |
