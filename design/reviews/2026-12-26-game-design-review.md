# Game-Design-Review 2026-12-26

Im Auftrag des Auftraggebers, geprüft von Claude Opus 5.6 auf Stand `bc6cd8dc`. Schwerpunkt: Entscheidungen, Anreize, Lernkurve, Spannungsbogen und Spätspiel. Am Spiel wurde beim Prüfen nichts geändert. Die Empfehlungen sind Vorschläge; was daraus wurde, steht unter [Entscheidungen](#entscheidungen-des-auftraggebers-2026-12-26).

**Kennzeichnung:** *gemessen* = aus simulierten Partien oder mit dem Kern berechnet; *gesehen* = im laufenden Spiel angesehen; *gelesen* = aus Code und Dokumenten geschlossen; *Einschätzung* = Urteil ohne Messung.

## Urteil

Der Einstieg trägt: Schon in Woche 2 gibt es Schlupf, Namensgebung und das erste Fest, und das Anschlagbrett sagt genau, was zum Podest fehlt. Bis etwa Jahr 8 ist Gold knapp, und die nächste Liga ist ein klares Ziel.

Danach lässt die Spannung nach. Zwischen Jahr 8 und 18 enden nacheinander die Investitionen, die neuen Ausflugsszenen und der Aufstieg. Zugleich führt die Zucht alle auf denselben Drachen zu. Bei etwa 10 Minuten je Spieljahr ([Balancing](../balancing.md)) beginnt das nach rund anderthalb bis zwei Stunden.

**Empfohlene Reihenfolge:**

1. **Vor 1.0, falls noch Platz ist:** Zuchtziele in der Prognose (G4) und ein Zettel „Nächstes Ziel“ (G8). Beide zeigen nur Vorhandenes an und ändern keine Regel.
2. **Als Erstes nach 1.0:** der schon beschlossene eigene Festtag (G3) und die Zuchtschau im Herbst mit eigenem Ideal je Farbschlag (G1, G2).
3. **Danach:** Siegprämie des Personals (G5) und wiederkehrende Ausflüge mit neuem Anlass (G6).
4. **Nur beobachten:** Plan der Jahreszeit (G7) und später Abschied (G9).

## Entscheidungen des Auftraggebers (2026-12-26)

- **G1, G2:** wie empfohlen, Zuchtschau mit eigenem Ideal je Farbschlag und Kundenbriefe, nach 1.0
- **G3:** eigener Festtag zuerst, die Zuchtschau direkt danach
- **G4, G8:** umgesetzt und abgenommen (2026-12-27)
- **G5:** nichts ändern
- **G6:** wie empfohlen, erst die Andeutung, dann der Rückblick, nach 1.0
- **G7:** anders als empfohlen: [Vorhaben der Jahreszeit](../ideen-pool.md#vorhaben-der-jahreszeit-2026-12-26) statt der fünf Plätze, nach 1.0 mit dem Festtag; Pflegen und Spielen entfallen
- **G9:** wie empfohlen, Würdigung in der Gestütschronik; die Lebensdauer bleibt

## Messwerte

16 simulierte Partien mit dem Spieler aus `packages/kern/werkzeuge/spieler.ts`. Haltung „Zucht“ sucht das beste Zuchttier, „Bindung“ behält ihre Drachen. Die Tabelle zeigt Mediane aus je vier Partien über 35 Jahre bei mittlerem Können (p = 0,55).

| Jahr | Gold Zucht | Gold Bindung | Ruf Zucht | Ruf Bindung | Standardtreue im Stall, Zucht | Standardtreue im Stall, Bindung |
|---|---|---|---|---|---|---|
| 1 | 575 | 670 | 18 | 18 | 57 % | 57 % |
| 8 | 2.600 | 2.000 | 60 | 49 | 69 % | 57 % |
| 12 | 18.200 | 5.600 | 67 | 61 | 78 % | 55 % |
| 20 | 69.700 | 17.600 | 100 | 61 | 89 % | 58 % |
| 35 | 181.400 | 43.700 | 100 | 65 | 97 % | 62 % |

Je zwei weitere Partien mit schwachem und starkem Können (p = 0,3 und 0,85) über 20 Jahre zeigen dieselbe Richtung.

**Grenzen:** Der simulierte Spieler dekoriert nicht, kauft 8 der 10 Geräte und baut nicht alles aus. Er sucht Ausflugsszenen nicht vollständig ab. Vier Partien je Haltung zeigen Größenordnungen, keine genauen Werte.

## Probleme und Empfehlungen

### G1 – Die Zucht führt alle zum selben Drachen (schwer)

- **Beleg:** Je Art gibt es genau ein Ideal (`IDEALSTANDARD`). Bei „Zucht“ liegt der ganze Stall in Jahr 35 im Mittel bei 97 % Standardtreue (*gemessen*). [ADR 0011](../entscheidungen/0011-zucht-mit-ertrag.md) nennt das Risiko selbst und vier Gegenmittel. Davon wirkt heute keines auf die Zucht: Farbschlag-Klassen und Moden gibt es nicht, die eigene Rasse kommt nach 1.0, und Richtervorlieben zählen nur im Minispiel, gemessen am eigenen Drachen (*gelesen*).
- **Wirkung:** Zuchtentscheidungen haben auf Dauer eine richtige Antwort. Eigene Vorlieben kosten Punkte.
- **Mögliche Gegenmaßnahmen:**

| Maßnahme | Aufwand | Dafür | Dagegen |
|---|---|---|---|
| A: Eigenes Ideal je anerkanntem Farbschlag in einer Zuchtschau | mittel | Mehrere gleichwertige Zuchtziele; passt zur Richtung für den Schlag | Braucht eine neue Veranstaltung und Abstimmung |
| B: Jährlich wechselndes Motto der Zuchtschau | klein, sobald A steht | Vielfalt im Stall lohnt sich | Zucht dauert Jahre; das Motto muss lange vorher bekannt sein |
| C: Richtervorlieben in den Schauwert einrechnen | klein | Wenig neuer Code | Wirkt zufällig und ist nicht planbar |
| D: Gewicht der Standardtreue senken (heute 65 % des Schauwerts) | klein | Sofort wirksam | Schwächt die Zucht insgesamt, ohne ein zweites Ziel zu schaffen |

- **Empfehlung: A, nach 1.0; später B dazu.** Die Richtung des Auftraggebers (2026-11-17) sieht für den Schlag bereits ein Ideal vor, das die festgelegten Merkmale im Ideal der Art ersetzt. Dasselbe Verfahren sollte schon für den Farbschlag gelten. C und D nicht umsetzen.
- **Erfolg messen:** Ein perfekter Farbschlag-Drache erreicht in seiner Klasse denselben Schauwert wie das Ideal in der offenen Schau.

### G2 – Der Farbschlag lohnt sich nach der Urkunde nicht mehr (schwer, hängt an G1)

- **Beleg:** Lohn sind die Urkunde, ein Eintrag auf der Standardtafel und einmalig bis zu 10 Ruf, der gedeckelt ist. Danach hat der Farbschlag keine Spielwirkung (*gelesen*). In der Schau erreicht ein perfekter Albino 84 % des Ideals, das Mittel der Gegner in der Königlichen Liga liegt bei 86 %. Abweichende Muster und Hörner kommen meist auf 93–94 %. Helle, dunkle und schwarze Schläge kosten nichts (*gemessen*).
- **Wirkung:** Ausgerechnet der auffälligste Farbschlag wird in der Schau benachteiligt. Das erste eigene Zuchtziel des Spielers endet als Eintrag.
- **Mögliche Gegenmaßnahmen:**

| Maßnahme | Aufwand | Dafür | Dagegen |
|---|---|---|---|
| A: Eigene Klasse in der Zuchtschau (G1, A) | mittel | Dauerhafter Zweck | Erst nach 1.0 |
| B: Kunden fragen gezielt nach anerkannten Farbschlägen | klein | Nutzt Lieferaufträge und Briefe | Bringt vor allem Gold, das später ohnehin übrig ist |
| C: Mehr Ruf bei der Anerkennung | sehr klein | Schnell gemacht | Bleibt einmalig und stößt an den Deckel |

- **Empfehlung: A zusammen mit G1, dazu B als kleine Ergänzung.** Bei B nennt der Brief den Namen, den der Spieler dem Farbschlag gegeben hat. Der Lohn sollte eher Zuchtmaterial oder ein Andenken sein als Gold.
- **Beim Bauen beachten:** Albino verändert mehrere Merkmale zugleich. Das eigene Ideal muss alle davon betroffenen Merkmale ersetzen, nicht nur die Farbe.

### G3 – Ab Jahr 10 fehlen Gold und Ruf ein Zweck (schwer, bekannt)

- **Beleg:** Alle Gebäudestufen kosten zusammen 23.300 Gold, alle Geräte 3.850. „Zucht“ hat in Jahr 15 im Median 35.600 Gold übrig, also mehr, als das ganze Gestüt kostet. Danach wächst der Bestand um rund 7.000 bis 8.000 Gold im Jahr. Ruf 100 ist im Median nach 17,5 Jahren erreicht (*gemessen*).
- **Wirkung:** Preisgeld, Verkauf und Aufträge verlieren ihren Reiz; ein nächstes großes Ziel fehlt.
- **Mögliche Gegenmaßnahmen:**

| Maßnahme | Aufwand | Dafür | Dagegen |
|---|---|---|---|
| A: Eigener Festtag auf dem Gestüt | groß | Verbindet Gold, Ruf, Rivalen und Minispiele | Größter Brocken |
| B: Wildfang-Expeditionen mit hohen Kosten | mittel | Gold wird zu frischem Blut für die Zucht | Verkaufserlös darf die Kosten nicht decken |
| C: Höherer Unterhalt oder höhere Gebühren | sehr klein | Bremst das Wachstum | Bestraft Erfolg und trifft Schwächere härter |
| D: Weniger Preisgeld in der Königlichen Liga | sehr klein | Bremst das Wachstum | Der Aufstieg lohnt sich weniger; ein Ziel entsteht nicht |

- **Empfehlung: Bei der Roadmap bleiben – A zuerst, danach B.** Vor 1.0 nichts ändern, wie am 2026-12-10 entschieden. C und D nicht als Ersatz verwenden. Der Festtag sollte mit dem Einsatz wachsen (Preisgeld, Gäste, Ausstattung), damit er auch bei 50.000 Gold eine Entscheidung bleibt.
- **Erfolg messen:** In der Langzeit-Probe wächst das Gold zwischen Jahr 15 und 25 deutlich langsamer, ohne dass schwache Spieler in Not geraten.

### G4 – Das Paarungsbuch zeigt den Weg zum Ideal nicht (mittel)

- **Beleg:** Im Vorführstand listet die Prognose 26 Gene gleichrangig auf, teils mit Kürzeln wie „s0/s1“ oder „h2/h4“ (*gesehen*). Welche davon Zuchtziele des Standards sind, steht nicht dabei. Eivergleich, Kinderstube und Deckkatalog zeigen die Zuchtziele dagegen (*gelesen*).
- **Wirkung:** Bei der wichtigsten Zuchtentscheidung muss der Spieler die Verbindung zum Ziel selbst herstellen. Der Erbfolge-Abakus wirkt dadurch schwächer, als er ist.
- **Mögliche Gegenmaßnahmen:**

| Maßnahme | Aufwand | Dafür | Dagegen |
|---|---|---|---|
| A: Zuchtziele als eigene Gruppe oben, übrige Gene eingeklappt | klein | Nur Anzeige, keine neue Regel | Bei Mischlingen gibt es keine Gruppe |
| B: Erwartete Standardtreue der Jungen als eine Zahl | mittel | Sehr schnell zu lesen | Nimmt das Rätsel ab und kann verdeckte Gene verraten |
| C: Kürzel durch Worte ersetzen | klein | Verständlicher | Löst die fehlende Gewichtung nicht |

- **Empfehlung: A und C, möglichst noch vor 1.0; B nicht.** Eine Zeile könnte lauten: „Hörner – Zuchtziel des Standards. Ein Kind trägt das Ideal-Gen zu 50 % doppelt.“ Unbekannte Gene bleiben „noch unbekannt“, damit das Labor seinen Wert behält. Ansatzpunkte: `prognose` in `packages/kern/src/spiel/wissen.ts` und `PrognoseTeil.svelte`.

### G5 – Das Personal verdient das meiste Preisgeld, die Dorfliga bleibt Alltag (mittel)

- **Beleg:** Ab Jahr 11 kommen rund zwei Drittel des Preisgelds nach Abzug der Startgebühren aus Starts des Personals: bei „Bindung“ etwa 66 %, bei „Zucht“ etwa 70 %. „Bindung“ bestreitet in den Jahren 11 bis 20 je nach Partie 68–75 % der Starts in der Dorfliga (*gemessen*, p = 0,55).
- **Wirkung:** Der selbst gespielte Wettbewerb ist wirtschaftlich Nebensache. Wer an seinen Drachen hängt, sieht jahrelang dieselbe Liga.
- **Mögliche Gegenmaßnahmen:**

| Maßnahme | Aufwand | Dafür | Dagegen |
|---|---|---|---|
| A: Personal behält eine Siegprämie vom Preisgeld | klein | Wertet eigene Starts auf und bremst das Gold | Trifft „Bindung“ stärker, wenn sie zu früh greift |
| B: Erfahrene Drachen von der Dorfliga ausschließen | klein | Erzwingt Abwechslung | Nimmt „Bindung“ die einzige Liga, in der sie sicher mithält |
| C: Personal darf nur noch einmal je Festtag starten | sehr klein | Weniger Anmelderoutine | Weniger Platz für den übrigen Stall |
| D: Besondere Anlässe in der Dorfliga, etwa Ehrenstart oder Schaukampf | mittel | Macht den Alltag erzählerisch | Braucht neue Texte |

- **Empfehlung: A nach 1.0, erst ab Ruf 60, mit 30 % als Startwert für die Probe.** So bleibt der Aufbau unberührt. Der eigene Festtag (G3) schafft zusätzlich Abwechslung für „Bindung“. B nicht umsetzen.
- **Erfolg messen:** Der Anteil des Personals sinkt auf etwa die Hälfte, und die Haltung „Bindung“ bei p = 0,3 bleibt zahlungsfähig.

### G6 – Ausflüge werden zur Wiederholung (mittel)

- **Beleg:** In den Jahren 1 bis 5 kommen auf 10 Ausflüge je nach Partie 7 bis 14 neue Szenen. In den Jahren 11 bis 20 sind es je nach Partie 0 bis 38 %, in 6 von 16 Partien gar keiner, bei weiterhin meist 12 Ausflügen im Jahr. Erlebt wurden 65 bis 120 von 148 Szenen (*gemessen*).
- **Wirkung:** Der erzählerische Teil versiegt, während das Spiel weiterläuft. Ein Teil der Szenen bleibt liegen; ein echter Spieler findet mit gezielter Suche vermutlich mehr davon (*Einschätzung*).
- **Mögliche Gegenmaßnahmen:**

| Maßnahme | Aufwand | Dafür | Dagegen |
|---|---|---|---|
| A: Mehr Szenen schreiben | groß, laufend | Echter neuer Inhalt | Verschiebt das Problem nur |
| B: Bekannte Szenen mit Rückblick, etwa „Hier warst du mit Funke“ | mittel | Nutzt die gespeicherten Erlebnisse und stärkt die Bindung | Braucht je Ort einige Textvarianten |
| C: Bei der Ortswahl andeuten, wo noch Unentdecktes wartet | klein | Führt zu vorhandenem Inhalt | Kann Überraschung nehmen |
| D: Weniger Ausflüge im Spätspiel | sehr klein | Weniger Wiederholung | Nimmt eine beliebte Tätigkeit weg |

- **Empfehlung: C zuerst, dann B; beides nach 1.0.** C sollte nur eine Andeutung je Ort geben („Hier gibt es noch etwas zu entdecken“), keine Bedingungen. Das Abenteuerbuch sagt je Ziel bereits, dass noch etwas offen ist (`mehrText`); dieser Hinweis gehört auch dorthin, wo der Ausflug gewählt wird. B passt zur Gestütschronik.

### G7 – Der Plan der Jahreszeit ist kaum eine Entscheidung (leicht)

- **Beleg:** Zur Wahl stehen nur Pflegen und Spielen. Im neuen Spiel sind vier von fünf Plätzen vorbelegt (*gesehen*). Ohne Bestätigung läuft der alte Plan weiter (*gelesen*).
- **Wirkung:** Spielen gibt mehr Bindung, Pflegen Glanz für die Schau. Der Unterschied ist da, aber selten spürbar. Der Schritt wirkt wie eine Bestätigung.
- **Mögliche Gegenmaßnahmen:**

| Maßnahme | Aufwand | Dafür | Dagegen |
|---|---|---|---|
| A: Folgen am Platz zeigen („+Bindung“, „+Glanz bis zur Schau“) | klein | Macht die vorhandene Wahl lesbar | Ändert die Tiefe nicht |
| B: Einen Drachen der Jahreszeit wählen, mit kleinem Moment am Ende | mittel | Eine persönliche Wahl statt fünf kleiner | Neue Texte, Umbau des Plans |
| C: Weitere Tätigkeiten | mittel | Mehr Auswahl | Widerspricht der Entschlackung ([ADR 0037](../entscheidungen/0037-mechanik-entschlackung-vor-1-0.md)) |

- **Empfehlung: Vor 1.0 nichts ändern, nach 1.0 mit A beginnen.** B nur, wenn der Plan im Spieltest weiter als Pflichtklick auffällt. C nicht umsetzen.

### G8 – Langfristige Ziele fehlen auf der Pinnwand (mittel)

- **Beleg:** Die zwölf Arten von Zetteln betreffen Termine, Aufträge, Hinweise und Laufendes (`PINNWAND_ARTEN`, *gelesen*). Im Vorführstand hingen nur Festtag und Ei (*gesehen*). Der Weg zur nächsten Liga, zum Farbschlag oder zum Ehrengast steht in anderen Fenstern.
- **Wirkung:** Zwischen zwei Festtagen fehlt die Antwort auf „Woran arbeite ich gerade?“. Das trifft Neulinge und die Haltung „Bindung“ am meisten.
- **Mögliche Gegenmaßnahmen:**

| Maßnahme | Aufwand | Dafür | Dagegen |
|---|---|---|---|
| A: Ein Zettel „Nächstes Ziel“, vom Spiel gewählt | klein | Reine Abfrage vorhandener Fortschritte | Kann als Vorgabe wirken |
| B: Der Spieler heftet ein Ziel selbst an | mittel | Eigene Absicht statt Vorgabe | Neues Feld im Spielstand |
| C: Vollständige Zielliste mit Belohnungen | groß | Sehr deutlich | Macht aus dem ruhigen Spiel eine Aufgabenliste |

- **Empfehlung: A, möglichst noch vor 1.0; B später bei Bedarf; C nicht.** Höchstens ein Zettel mit niedriger Dringlichkeit. Er zeigt das Ziel, das am nächsten ist, zum Beispiel „Noch 4 Ruf bis zur Regionalliga“ oder „Farbschlag Albino: 2 von 3 Tieren“. Ansatzpunkte: `farbschlagFortschritt`, `ehrengastWeg`, `pinnwand`.

### G9 – Der Abschied kommt spät, bei „Zucht“ oft gar nicht (leicht, teils gewollt)

- **Beleg:** Bei „Bindung“ kommt der erste Abschied im Median in Jahr 30 (Spanne 29–32), also nach rund fünf Stunden. Bei „Zucht“ gab es in 35 Jahren in keiner der vier Partien einen Abschied, weil ältere Tiere vorher vermittelt werden (*gemessen*).
- **Wirkung:** Lebenslauf und Vermächtnis bleiben vielen Spielern verborgen (*Einschätzung*).
- **Mögliche Gegenmaßnahmen:**

| Maßnahme | Aufwand | Dafür | Dagegen |
|---|---|---|---|
| A: Lebensdauer verkürzen | sehr klein | Früher sichtbar | Widerspricht der Entscheidung für lange Drachenleben (2026-11-13) |
| B: Vermittelte und pensionierte Drachen in der Gestütschronik würdigen | klein, sobald die Chronik steht | Gibt auch „Zucht“ einen Rückblick | Erst nach 1.0 |
| C: Größerer Moment beim Ruhestand | mittel | Kommt bei „Bindung“ schon um Jahr 14 | Neue Texte |

- **Empfehlung: Lebensdauer nicht ändern; B mit der Gestütschronik umsetzen.** C danach prüfen.

## Was gut funktioniert und so bleiben sollte

- **Einstieg:** erstes Podest in jeder Partie im ersten oder zu Beginn des zweiten Jahres, erster Sieg meist ebenfalls (*gemessen*).
- **Aufstieg:** Ruf 25 nach 2,4 bis 2,9 Jahren in allen 16 Partien, unabhängig vom Können. Das entspricht dem Ziel aus ADR 0011 (*gemessen*).
- **Halte:** im Median 17 bis 22 im eingespielten Jahr, einzelne Jahre 14 bis 24. Fast alle verlangen eine Entscheidung, ohne blieb meist höchstens einer im Jahr (*gemessen*). Ob jede davon interessant ist, sagt das nicht.
- **Anschlagbrett:** Punktzahl für Sieg und Podest und das Gegnerfeld stehen vor der Anmeldung da (*gesehen*).
- **Eigene Zuchtziele ohne Belohnung** ([ADR 0048](../entscheidungen/0048-eigene-zuchtziele.md)): richtig so. G1 ergänzt sie um ein Ziel mit Spielwirkung, ersetzt sie aber nicht.

## Nicht geprüft

- Spielgefühl und Schwierigkeit der Minispiele: Eine Schau wurde bis zum Startbildschirm geöffnet, keines zu Ende gespielt.
- Verhalten echter Spieler. Die Partien zeigen, was die Regeln belohnen, nicht was Spaß macht.
- Firefox, kleine Bildschirme und die Schwierigkeitsgrade Schwer und Sandbox.
