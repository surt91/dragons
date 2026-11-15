# Konzept-Überarbeitung vom 2026-11-11

- **Durchgeführt von:** Hauptsession (Claude Fable 5.2), auf Wunsch des Auftraggebers
- **Gegenstand:** das gesamte Spielkonzept einschließlich der Grundsatzentscheidungen (ADRs)
- **Ergebnis:** vier Entscheidungen ([ADR 0011](../entscheidungen/0011-zucht-mit-ertrag.md), [0012](../entscheidungen/0012-jedes-ei-erzaehlt.md), [0013](../entscheidungen/0013-zeit-im-fluss-saisonkalender-und-halte.md), [0014](../entscheidungen/0014-ein-selbst-gefuehrter-start-je-veranstaltung.md)), vom Auftraggeber am selben Tag angenommen, dazu Messwerte in [balancing.md](../balancing.md#langzeit-probe-über-15-spieljahre-2026-11-11) und neue Punkte in den [Beobachtungen](../beobachtungen/spielgefuehl-und-balancing.md)
- **Stand:** Der Auftraggeber hat alle Vorschläge angenommen. Vision, Systemdokumente und Roadmap sind eingearbeitet; die Umsetzung läuft als Langzeit-Slice ([Roadmap](../roadmap.md)).

## Kurzfassung

Mit ADR 0007 hat sich das Spiel zu Recht von der Bestandsverwaltung verabschiedet. Dabei ist aber die Zucht als Motor verloren gegangen, und ein anderer Motor läuft noch nicht. Über 15 Spieljahre simuliert, hat Züchten nach den heutigen Regeln **weder Durchsatz noch Ertrag**: Es schlüpft weniger als ein Drache je Jahr, 87 % der Eier verschwinden ungesehen, und der Bestand wird über die Generationen nicht besser. Nach etwa zwei Jahren ist jeder Drache fertig entwickelt, nach drei Jahren ist die Wettbewerbsleiter zu Ende.

Die Überarbeitung lässt die Zahl der Drachen, wie sie ist. Sie gibt der Zucht ein Ziel (Idealstandard und drei Ligen), macht jedes Ei sichtbar und wählbar (Schlupfbriefe, Auswahl am Ei, Zuchtbuch mit zwölf Plätzen), bringt die Zeit in Fluss (Halte statt Wochenritual) und macht das Minispiel zum Höhepunkt statt zur Fließbandarbeit.

## Vorgehen

| Experiment | Frage | Ausführung | Ablage |
|---|---|---|---|
| Langzeit-Probe | Wie verhält sich das Spiel nach den heutigen Regeln über 15 Spieljahre? Varianten: halbe Lebensspanne, fünf Boxen ab Start, bereitwillige Abgabe, Idealstandard mit Liga-Leiter | Subagent (Claude Opus 5.5, hoher Denkaufwand), echter Spielkern, 16 Seeds je Variante | [`langzeit/`](../../prototypen/experimente/2026-11-konzept/langzeit/ERGEBNISSE.md) |
| Zuchtprogramm-Modell | Wie schnell erreicht ein zielgerichteter Spieler Zuchtziele, und wie viel beobachtet er dabei? 22 Regelvarianten, fünf Ziele | Subagent (Claude Opus 5.5, hoher Denkaufwand), echte Genetik des Kerns, 300 Läufe je Variante über 20 Jahre | [`zuchtprogramm/`](../../prototypen/experimente/2026-11-konzept/zuchtprogramm/ERGEBNISSE.md) |
| Unabhängige Durchsicht und Gegenprüfung | Welche Risiken sieht jemand, der meine Schlüsse nicht kennt? Danach: Was spricht gegen meine Vorschläge? | Subagent (Claude Opus 5.5, hoher Denkaufwand), nur lesend | in diesem Dokument eingearbeitet |
| Genre-Vergleich | Wie lang sind Laufbahnen in vergleichbaren Spielen, wie viele Tiere betreut man? | Subagent (Claude Sonnet 5.5, mittlerer Denkaufwand), Websuche | Abschnitt [Genre-Vergleich](#genre-vergleich) |

Die Durchsicht kam ohne Kenntnis meiner Analyse zu denselben Hauptbefunden. Die Gegenprüfung hat zwei meiner Vorschläge deutlich verändert, und die Simulationen haben drei weitere widerlegt (siehe [Geprüft und verworfen](#geprüft-und-verworfen)).

## Befunde

### 1 – Zucht ohne Durchsatz

- In 15 Jahren werden 111 Eier gelegt, 13 ausgebrütet und 97 für etwa 40 Gold abgegeben. Schon das erste Gelege in Woche 13 geht vollständig weg.
- Es schlüpft weniger als ein Drache je Spieljahr. Die längste Strecke ohne Schlupf dauert im Median 102 Wochen.
- Der Spieler beobachtet 1,4 Nachkommen und trifft etwa zwei Verpaarungsentscheidungen im Jahr.
- Der erste Enkel schlüpft im Median im neunten Jahr. Mit einem Gründerpaar ist er ohne fremden Partner unmöglich, weil alle Paare eine Inzucht von 0,25 hätten. „Eine Generation dauert etwa ein Spieljahr“ gilt nur auf dem Papier.
- Eine Rasse mit eingekreuztem Merkmal gelingt in 98 % der Läufe auch nach 20 Jahren nicht, selbst mit gelockerten Schwellen.

Ursache: Ein Platz wird erst durch Ruhestand (frühestens mit acht Jahren) oder Abschied frei. Der Engpass ist der Platz zu Hause, nicht die Zahl der Eier.

### 2 – Zucht ohne Ertrag

- Gründer, F1, F2 und F3 haben alle ein Schau-Potenzial von 92–93. Der beste Nachkomme liegt 2 Punkte über dem besseren Gründer.
- Ein Spieler, der Erwachsene bereitwillig abgibt, hat 31 statt 13 Schlüpfe und erreicht die vierte Generation. Sein Bestand ist trotzdem nicht besser (4 Punkte), seine Siegquote gleich (27 % gegenüber 29 %).
- Die Siegquote liegt ab dem zweiten Jahr flach bei 24–36 %. Ruf 100 ist im dritten Jahr erreicht, die Regionalliga ist die höchste Liga und nur sechs Wochen im Jahr offen. Die NPC-Felder werden nie stärker.

Ursache: Der Schau-Standard beschreibt den Durchschnitt der Art. Schon Wildtiere erreichen 85–99 % Standardtreue. Säule 6 („Zucht entscheidet“) ist damit nicht eingelöst; in der Schau entscheidet die Erfahrung.

### 3 – Die Lebensmitte ist leer

- Ein Drache hat mit einem halben Jahr 96 % seines Schau-Werts. Nach dem zweiten Jahr kommt jede Veränderung aus der Erfahrung (+5 % bis zum zwölften Jahr).
- Eigenheiten und Vorlieben sind nach 10–15 Wochen aufgedeckt, die Bindung steht nach etwa anderthalb Jahren auf dem Plateau.
- Die Inhalte, die diese Mitte füllen sollen (Ausflüge, Techniken, Hort, Rivalen, Briefe abgegebener Drachen), stehen in Phase 5. Im Kern sind Ausflug und Technik abgeschaltet.
- Ein Funkendrache lebt 358–468 Wochen-Runden. Nach etwa 50 davon ist seine Entwicklung abgeschlossen.

### 4 – Wochenritual und Minispiel-Menge

- Nur in 3 % der Wochen geben die Regeln einen Anlass, die Tagewerke anders zu verteilen als in der Vorwoche.
- In 37 % der Wochen gibt es weder einen Start noch ein Zucht-Ereignis, einen Kauf oder einen Verkauf.
- 20 Veranstaltungen im Jahr ergeben 28–32 Starts, über 15 Jahre 416 Minispiele in zwei Spielarten. Bei 45–75 Minuten je Spieljahr ist das ein Minispiel alle anderthalb bis zweieinhalb Minuten.
- Der Assistenzmodus (p = 0,5, kostenlos, mit Bindung) schlägt den Stallburschen und den Coach der Stufe 3. In der Probe wird der Coach in jedem Lauf wieder entlassen.

### 5 – Die erste Stunde

- In 9 der ersten 24 Wochen passiert gar nichts. Der erste eigene Sieg fällt in Woche 23.
- Im ersten Sommer gibt es sechs Wochen lang keinen Wettbewerb. Das Geld sinkt bis Woche 12 von 1200 auf rund 600 Gold.
- Der stärkste Moment, der Schlupf des Start-Eis, liegt in Woche 2. Danach kommt lange nichts Vergleichbares.
- Das Gründerpaar ist im Stall optisch kaum zu unterscheiden.
- Das Lehrgen Albino zeigt sich nur in jedem vierten Ei. In den ersten zwei Jahren schlüpfen im Median zwei Tiere; alle übrigen Eier sieht der Spieler nur als Schale.

### 6 – Zahlen, die dem Konzept widersprechen

| Punkt | gemessen | Konzept |
|---|---|---|
| bemerkenswerte Mutation | eine je etwa 1200 Eier | eine je 15–25 Eier (ADR 0007 sagt die Anhebung zu, im Kern fehlt sie) |
| Hybrid-Element fixieren | im Mittel 29 Gelege | 2–4 Gelege |
| Schau-Leistung im Alter | unverändert bis zum Lebensende | Veteranen werden langsam schwächer |
| Ruheständler | frisst weiter das Trainingsfutter | Ruhestand ohne Training |
| Startaussicht | zeigt exakte Werte aller Gegner ohne Gerät | exakte Werte erst mit Messstand (ADR 0001) |
| Einnahmen | durch Kalender und Nennungslimit auf 2400–3300 Gold im Jahr gedeckelt; jeder Drache kostet 300–340 | acht Boxen als lohnender Ausbau |
| Lebensspanne der Funkendrachen | alt mit 11–14, Abschied mit 14,9–19,5 Jahren | 10–16 und 14–22 Jahre |

### 7 – Der Lebensbogen ist ungespielt, und Inhalte sind teuer

- Ruhestand, Mentor, Abschied und Ahnengalerie liegen nach der Zeitschätzung des Konzepts in Spielstunde 9–26. Die bisherigen Proben deckten drei Jahre ab; gespielt hat diesen Bogen noch niemand.
- Die Regel „Was man besitzt, sieht man“ macht jeden neuen Inhalt zu einem Bildauftrag. Die Beobachtungsliste führte vor dieser Überarbeitung 30 Punkte zu Optik und Darstellung und 9 zum Spielgefühl.
- Die Roadmap will in Phase 6 den Grafikstil ersetzen. Jedes Bild, das bis dahin entsteht, wird zweimal bezahlt.

## Vorschläge

Die vier Entwürfe greifen ineinander: ADR 0011 gibt der Zucht ein Ziel, ADR 0012 den Durchsatz, um es zu erreichen. Die Probe zeigt, dass keines ohne das andere genügt. ADR 0013 und 0014 ordnen den Rhythmus.

| Nr. | Vorschlag | Kern | Beleg |
|---|---|---|---|
| 1 | [ADR 0011](../entscheidungen/0011-zucht-mit-ertrag.md) – Zucht mit Ertrag | Der Standard beschreibt ein Ideal statt des Durchschnitts; drei Ligen als Leiter; Anerkennung in Stufen (Farbschlag, Schlag, Rasse); die Schau altert | Mit Idealstandard und starker Auslese +7 bis +10 Punkte in 15 Jahren und Aufstieg bis in die Königliche Liga; heute +2 bis +4 ohne Wirkung |
| 2 | [ADR 0012](../entscheidungen/0012-jedes-ei-erzaehlt.md) – Jedes Ei erzählt | Schlupfbriefe mit Bild, Auswahl am Ei mit den Laborgeräten, Zuchtbuch mit zwölf Plätzen, Rückdeckung, fremde Deckdienste ab dem ersten Jahr, Kinderstube mit einem Platz | 9,3 statt 1,4 beobachtete Nachkommen je Jahr; Farbschlag nach 5 statt 11 Jahren; Potenzial +20 nach 6 statt 13 Jahren; alle Mütter bleiben zu Hause |
| 3 | [ADR 0013](../entscheidungen/0013-zeit-im-fluss-saisonkalender-und-halte.md) – Zeit im Fluss | „Weiter“ bis zum nächsten Halt; 8–10 gewichtige Festtage statt 20 Veranstaltungen; Meisterschaft jeder Liga im Sommer; Zuwendung je Jahreszeit plus wenige besondere Tage | 3 % der Wochen mit Anlass zur Änderung, 37 % ohne Ereignis |
| 4 | [ADR 0014](../entscheidungen/0014-ein-selbst-gefuehrter-start-je-veranstaltung.md) – Ein selbst geführter Start | Je Veranstaltung führt der Züchter einen Drachen selbst, die übrigen das Personal; die Startaussicht zeigt Zahlen erst mit Messstand | 416 Minispiele in 15 Jahren; Assistenzmodus schlägt Personal |
| 5 | Lehrgen und Sichtbarkeit (kein ADR) | siehe unten | Durchsicht, Gegenprüfung |
| 6 | Seltene Ereignisse und Fehler im Kern (kein ADR) | siehe unten | Zuchtprogramm-Modell, Langzeit-Probe |
| 7 | Drachenleben zuerst als Text (kein ADR) | siehe unten | Befund 3 und 7 |
| 8 | Roadmap: Langzeit-Slice vor Phase 5 | siehe [nächste Schritte](#vorschlag-für-die-nächsten-schritte) | Befund 7 |

### Zu 5 – Lehrgen und Sichtbarkeit

- **Erstes Lehrgen intermediär.** Ein gut sichtbares Merkmal, bei dem Mischerbige anders aussehen als beide Reinerbigen (zum Beispiel der Grundton der Farbe). Sind beide Gründer mischerbig, spaltet der Nachwuchs 1 : 2 : 1 auf, und jedes Ei ist informativ. Albino bleibt als zweite Lektion über verdeckte Träger.
- **Gründer sichtbar verschieden.** Die Gründer unterscheiden sich in zwei bis drei Merkmalen (Horn, Muster, Kamm). Das macht sie zu Individuen und zeigt an ihrem ersten Kind, welches Merkmal sich durchsetzt.
- **Nachwuchs-Vorschau als Bild.** Der Erbfolge-Abakus zeigt neben den Prozentwerten einige gezeichnete mögliche Kinder aus den bekannten Genen; unbekannte Bereiche bleiben als Fragezeichen. Die Vorschau gehört zum Gerät und wird nicht verschenkt, damit ADR 0001 gewahrt bleibt.
- **Grundsatz für kleine Stichproben:** Merkmale, die im Standard und im Lehrgang wichtig sind, sollten überwiegend bei Mischerbigen sichtbar sein. Rezessive Merkmale bleiben für Überraschungen, Erbkrankheiten und das Labor.

### Zu 6 – Seltene Ereignisse und Fehler im Kern

- **Mutation als Ereignis je Ei** mit etwa 5 % Chance statt einer sechzigfachen Rate je Locus. Die Rate je Locus bleibt, damit nicht auch Defekt-Allele und die Erblast vervielfacht werden.
- **Hybrid-Fixierung** von 0,01 auf etwa 0,1 je Keimzelle.
- **Fehler beheben:** Schau ohne Altersabbau, Ruhestand behält den Trainingsplan.
- **Wirtschaft:** Preisgelder nach Liga staffeln und Einnahmen aus der Linie vorsehen (Deckgebühren, Zuchtprädikate für Eltern erfolgreicher Nachkommen), damit ein größerer Stall sich trägt.

### Zu 7 – Drachenleben zuerst als Text

- Ausflüge, Techniken sowie Briefe über vermittelte Drachen kommen als Text-Szenen mit Platzhalterbild in den nächsten Slice. Erst wenn sie im Spieltest tragen, entstehen Bilder.
- Bindungsstufen werden zu Momenten: Beim Erreichen einer Stufe gibt es eine kleine Szene und eine neue Möglichkeit (Reiten, Begleiten), nicht nur zwei Prozentpunkte Korridor.

## Geprüft und verworfen

| Idee | Herkunft | Warum verworfen |
|---|---|---|
| Volles Partner-Zuchtbuch mit Partnerplätzen und Zuchtrecht für beide Geschlechter | mein erster Vorschlag | Die Gegenprüfung nannte es „ADR 0007 rückwärts“. Die Messung bestätigt: 28 % der Gelege lägen bei Partnern, dazu laufende Verwaltung. Das schlanke Paket aus ADR 0012 erreicht fast dieselbe Wirkung. |
| Früher Zucht-Ruhestand mit fünf Jahren | meine Idee | Im Modell kaum Wirkung, aber drei Drachen mehr zu Hause. |
| Doppelte Gelege, bestes Ei ausbrüten | meine Idee | Früh stark, bei langen Zielen schwächer. Drei von vier Eiern würden verworfen; das widerspricht „jedes Ei zählt“. Die Auswahl am Ei bei normalem Gelege leistet mehr. |
| Lebensspanne halbieren | meine Idee und die Durchsicht | Bringt sieben Abschiede statt einem, aber nicht mehr Schlüpfe. Mit ADR 0013 wird ein Spieljahr ohnehin kürzer. Zurückgestellt, bis das gemessen ist. |
| Mehr Boxen ab Start | naheliegend | Der erste Nachkomme kommt elf Wochen früher, danach kein Unterschied. |
| Kürzere Legepause | Gegenprüfung | Ein Drittel mehr Eier, keine Wirkung auf die Ziele. |
| Mutationsrate je Locus mal sechzig | mein erster Vorschlag | Würde auch Defekt-Allele vervielfachen. Ersetzt durch ein Ereignis je Ei. |
| Gründer gepflegter starten lassen | Beobachtungsliste | Ersetzt durch die Leiter: In der Dorfliga halten die Gründer von Anfang an mit, der Aufstieg kommt durch Zucht. |
| Nur Schlupfbriefe ohne weitere Regeln | Gegenprüfung | 7,7 beobachtete Nachkommen, aber kaum Fortschritt bei den Zielen. Den Unterschied macht die Auswahl am Ei. |

## Was bleiben soll

- **Der Leistungskorridor mit Garantie** (ADR 0002): sauber, testbar, ehrlich.
- **Wenige Drachen zu Hause** (ADR 0007): Die Zahlen zu Boxen, Gelegen und Legepause bleiben unverändert.
- **Lehrgen und Eier lesen:** Genetik als Fertigkeit des Spielers statt als Tabelle.
- **Bindung ohne Verfall unter den Sockel:** Zuwendung ist ein Angebot, keine Pflicht.
- **Ein Gerät je Detail** (ADR 0001): Mit der Auswahl am Ei bekommt jedes Gerät bei jedem Gelege Arbeit.
- **Das begehbare Gestüt** (ADR 0008): Die Boxansicht trifft den Wunsch nach persönlichen Drachen genau.
- **Der deterministische Kern mit Balancing-Probe:** Bei knapper Spieltest-Zeit ist er das wichtigste Werkzeug.

## Hinterfragte Grundsatzentscheidungen

| Entscheidung | Urteil |
|---|---|
| ADR 0001 – Geräte und Wissenschaftler | bleibt; ergänzt um Geräte am Ei (ADR 0012) und eine Startaussicht, die der Regel folgt (ADR 0014) |
| ADR 0002 – Leistungskorridor und Coaches | Korridor bleibt; „jeder Start ein Minispiel“ wird zu „ein selbst geführter Start je Veranstaltung“ (ADR 0014) |
| ADR 0003 – Zeitmodell | 24-Wochen-Jahr bleibt; die Woche ist nicht mehr die Zugeinheit (ADR 0013) |
| ADR 0007 – wenige Drachen | Absicht und Zahlen bleiben; „jedes Ei zählt“ wird erst mit ADR 0012 eingelöst; die Lebensdauer ist offen |
| ADR 0008 – begehbares Gestüt | bleibt; „Was man besitzt, sieht man“ gilt im ersten Durchgang auch mit Platzhalterbild als erfüllt; die Stilentscheidung gehört vor weitere Bilder |
| ADR 0010 – Künstler | bleibt als optionales Modul; liegt nicht auf dem kritischen Pfad |
| Roadmap, Kern-1.0 | Umfang bleibt; die Reihenfolge ändert sich (Langzeit-Slice zuerst, Kampf zuletzt) |

## Offene Entscheidungen für den Auftraggeber

1. **ADR 0011** annehmen, ändern oder ablehnen: Idealstandard, drei Ligen, Anerkennung in Stufen.
2. **ADR 0012** annehmen, ändern oder ablehnen. Abstufungen sind möglich: nur Schlupfbriefe und Auswahl am Ei, zusätzlich Zuchtbuch und Rückdeckung, zusätzlich die Kinderstube.
3. **ADR 0013** annehmen, ändern oder ablehnen. Der strittigste Teil ist die Zuwendung je Jahreszeit statt der fünf Tagewerke je Woche.
4. **ADR 0014** annehmen, ändern oder ablehnen.
5. **Lebensdauer:** Wie viele echte Spielstunden soll ein Drache den Spieler begleiten? Heute sind es vom Start bis zum Abschied der Gründer etwa 14 Spieljahre, nach der Zeitschätzung des Konzepts 11–18 Stunden. Vorschlag: die Lebensdauer in Spieljahren vorerst lassen und nach dem Umbau auf ADR 0013 messen.
6. **Bilder:** Soll der Feinschliff der Optik ruhen, bis der Langzeit-Slice spielbar ist, und soll der endgültige Stil vor weiteren Bildern entschieden werden?
7. **Fehler und Zahlen im Kern** (Vorschlag 6): Sollen sie sofort behoben werden, unabhängig von den übrigen Entscheidungen?

## Vorschlag für die nächsten Schritte

Ein **Langzeit-Slice** vor der Breite von Phase 5. Jeder Schritt hat ein sichtbares Ergebnis.

1. **Fehler und Zahlen im Kern** beheben (Vorschlag 6). Die Langzeit-Probe wird dabei zum festen Werkzeug mit den Messgrößen Schlüpfe je Jahr, Zuchtfortschritt je Generation, Halte und Minispiele je Jahr.
2. **ADR 0012 im Kern und in der App:** Schlupfbrief mit Bild, Auswahl am Ei, Zuchtbuch im Kontor, Deckkatalog, Kinderstube.
3. **ADR 0011:** Idealstandard für die drei Arten des Slice, Standardtafel, dritte Liga, abgeleitete NPC-Felder.
4. **ADR 0013 und 0014:** Saisonkalender, „Weiter“, Zuwendung je Jahreszeit, ein selbst geführter Start.
5. **Drachenleben als Text:** zehn bis fünfzehn Ausflugsszenen, erste Techniken, Briefe der Halter.
6. **Spieltest durch den Auftraggeber:** die ersten zwei Stunden, dazu ein vorbereiteter Spielstand im achten Jahr, damit Ruhestand und Abschied spielbar werden.
7. Danach Phase 5 wie geplant, mit dem Kampf als letzter Disziplin.

## Genre-Vergleich

Die Recherche fand belastbare Zahlen nur zu einem Teil der Spiele.

| Spiel | Laufbahn | gleichzeitig betreut |
|---|---|---|
| Uma Musume (Karriere) | 72 Züge plus Finale, 20–40 Minuten | eine Läuferin |
| Princess Maker 2 | acht Jahre in Monatsschritten | eine Tochter |
| Monster Rancher 2 | Lebensspanne höchstens 350–600 Wochen; Training und Kämpfe verkürzen sie | ein Monster, weitere eingefroren |
| Pocket Card Jockey | Ruhestand nach drei Niederlagen, dann Zucht | ein Rennpferd |
| Drachengestüt heute | 358–468 Wochen je Drache | 3–8 Drachen |

- Wenige Tiere gleichzeitig sind üblich. Die Laufbahnen sind dann aber kurz oder durch feste Termine und Zielvorgaben gegliedert.
- Vererbung wird bei wenigen Nachkommen über wählbare Eltern mit bekannten Werten und über viele kurze Durchläufe erlebbar, nicht über beobachtete Verhältnisse.
- Bei Niche lobt die Kritik die Genetik und bemängelt eine flache, sich wiederholende Schleife. Sichtbare Genetik allein trägt kein Spiel.

## Grenzen dieser Überarbeitung

- Alle Zahlen stammen von simulierten Spielern mit einfachen Regeln. Unterschiede zwischen Varianten sind belastbarer als absolute Jahre.
- Die Langzeit-Probe hält nur Funkendrachen; Kreuzungen, Rennspezialisten und die Inhalte aus Phase 5 fehlen.
- Die Zeitangaben in echten Stunden beruhen auf der Schätzung von 45–75 Minuten je Spieljahr. Gemessen ist sie nicht.
- Ob sich das Ergebnis gut anfühlt, kann nur ein Spieltest zeigen.
