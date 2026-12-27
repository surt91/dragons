# 0013 – Zeit im Fluss: Saisonkalender, Halte statt Wochenritual

- Status: angenommen (vom Auftraggeber am 2026-11-11 bestätigt; Zahlen sind Startwerte für das Balancing)
- Datum: 2026-11-11
- Ergänzt: [ADR 0003](0003-zeitmodell.md) (Zugeinheit und Kalender), [ADR 0007](0007-wenige-drachen-tiefe-bindung.md) (Tagewerke)
- Geändert durch: [ADR 0041](0041-meisterschaften-ueber-das-jahr.md) (je Disziplin eine Meisterschaft in einer anderen Jahreszeit statt einer Meisterschaft in Woche 11), [ADR 0037](0037-mechanik-entschlackung-vor-1-0.md), [ADR 0060](0060-techniken-ohne-grenze.md) (keine Grenze für Techniken), [ADR 0062](0062-vorhaben-der-jahreszeit.md) (ein Vorhaben statt der Schwerpunkte)
- Belege: [Konzept-Überarbeitung](../reviews/2026-11-11-konzept-ueberarbeitung.md), [Langzeit-Probe](../../prototypen/experimente/2026-11-konzept/langzeit/ERGEBNISSE.md)

## Kontext

Der Spieler beendet heute jede Woche einzeln und vergibt dabei fünf Tagewerke. Die Langzeit-Probe über 15 Spieljahre zeigt, wie wenig davon eine Entscheidung ist:

- Nur in 3 % der Wochen geben die Regeln einen Anlass, die Tagewerke anders zu verteilen als in der Vorwoche.
- In 37 % der Wochen gibt es weder einen Start noch ein Zucht-Ereignis, einen Kauf oder einen Verkauf. In den ersten 24 Wochen eines typischen Laufs passiert in 9 Wochen gar nichts.
- Der Kalender hat 20 Veranstaltungen im Jahr. Daraus werden 28–32 Starts je Jahr, über 15 Jahre 416 Minispiele in zwei Spielarten.
- Im ersten Sommer gibt es sechs Wochen lang keinen Wettbewerb, weil dort nur Regionalturniere stattfinden. Die höchste Liga ist nur in diesen sechs Wochen offen.

Die Schätzung von 45–75 Minuten je Spieljahr geht nur auf, wenn „Wie letzte Woche“ die Entscheidungen ersetzt. Ein Ritual, das man 24-mal im Jahr wegklickt, trägt keine Bindung.

## Entscheidung

1. **Die Woche bleibt die Recheneinheit, ist aber nicht mehr die Zugeinheit.** Das 24-Wochen-Jahr, die Lebensphasen und alle Wochenwerte aus ADR 0003 gelten weiter. Der Spieler drückt „Weiter“, und die Zeit läuft bis zum nächsten **Halt**:
   - eine Veranstaltung mit eigenem Start oder ihr Meldeschluss
   - Gelege, Schlupf, Phasenwechsel, Erwachsenwerden, Zuchtreife
   - ein Brief, der eine Antwort verlangt
   - der Beginn einer Jahreszeit
   - eine Warnung (Geld, Gesundheit, Übertraining)

   Was dazwischen geschah, fasst ein gebündelter Brief zusammen. „Nur eine Woche weiter“ bleibt jederzeit möglich.
2. **Saisonkalender mit weniger, gewichtigeren Veranstaltungen.** Statt 20 Veranstaltungen gibt es je Jahr und Liga etwa 8–10 Festtage, an denen beide Disziplinen ausgetragen werden. Das Jahr bekommt einen Bogen:
   - Frühling: Dorffeste und Punkte für die Jahresrangliste
   - Sommer: die Meisterschaft **jeder** Liga, auch der Dorfliga
   - Herbst: Markt, Vermittlung, Zuchtschau und Zuchtplanung
   - Winter: Hallenschau, Ausbau, Ruhe

   Die Jahresrangliste vergibt einen Titel je Liga und Disziplin.
3. **Zuwendung je Jahreszeit statt je Woche.** Zu Beginn jeder Jahreszeit legt der Spieler fest, wem er sich womit widmet. Die heutigen Tagewerke werden damit zu einem Plan für sechs Wochen. Dazu kommen je Jahreszeit wenige **besondere Tage** (Startwert: drei), die er einzeln einsetzt: Ausflug, Technik üben, Schauvorbereitung, Brutpflege. Jeder besondere Tag ist ein Halt mit eigener Szene.

## Erwogene Alternativen

- **Wochenzug behalten, Tagewerke als stehende Routine:** Das spart Klicks, lässt aber 24 Halte je Jahr ohne Inhalt bestehen. Eine Mechanik, die man nie anfasst, ist tot.
- **Nur „Weiter bis zum nächsten Ereignis“, Kalender unverändert:** Das wirkt nicht, weil in 20 von 24 Wochen eine Veranstaltung liegt.
- **Jahr auf 12 Runden kürzen:** Das verschiebt alle Wochenwerte und löst die leeren Runden nicht.

## Konsequenzen

- Positiv: Jeder Halt hat einen Inhalt. Aus 24 Planungsrunden je Jahr werden 4, dazu die besonderen Tage.
- Positiv: Zusammen mit [ADR 0014](0014-ein-selbst-gefuehrter-start-je-veranstaltung.md) sinkt die Zahl der Minispiele von etwa 30 auf etwa 8–10 je Jahr.
- **Neu einstellen:** Bindungszuwachs, Erfahrung je Start und Preisgelder, weil weniger Starts jeweils mehr wiegen. Die Balancing-Probe muss danach neu laufen.
- **Umbau:** Kalenderdaten im Kern, „Woche beenden“ wird zu „Weiter“, der Wochenbrief wird zum Brief über einen Zeitraum.
- **Risiko:** Das gemütliche Wochenritual geht verloren. Der Einzelschritt bleibt deshalb erhalten, und der Spieltest muss zeigen, ob er vermisst wird.
- Ein Spieljahr wird in echter Zeit kürzer (geschätzt 25–40 Minuten, noch zu messen). Das wirkt auf die offene Frage, wie viele Spieljahre ein Drache leben soll.

## Umsetzung im Langzeit-Slice (Startwerte, 2026-11-11)

- **Festtage:** acht je Jahr in den Wochen 2 und 5 (Frühling), 8 und 11 (Sommer), 14 und 17 (Herbst), 20 und 23 (Winter). Je Festtag und Liga gibt es eine Schau (abwechselnd Artklasse und offene Klasse) und ein Rennen (wechselndes Streckenprofil).
- **Artklassen:** An einem Festtag mit Artklasse startet jeder reinrassige Drache in der Klasse seiner Art, gegen ein Feld dieser Art. Mischlinge starten in der offenen Klasse.
- **Nennungen:** höchstens drei Starts je Festtag, je Drache ein Start.
- **Meisterschaft:** der Festtag in Woche 11. Preisgeld mal 1,5; der Sieger trägt den Titel Dorfmeister, Regionalmeister oder Königlicher Meister der Disziplin.
- **Jahreswertung der Gestüte:** Je Liga und Disziplin sammeln das eigene Gestüt und die acht Rivalen-Gestüte Punkte (5 / 3 / 2 / 1 für Platz 1–4). In Woche 24 ehrt der Verband die besten Gestüte mit Brief, Ruf und Preisgeld; das beste trägt den Jahrestitel der Liga und Disziplin.
- **Weiter:** Die Zeit läuft wochenweise bis zum nächsten Halt. Halte sind: Festtag (dort wird gemeldet und gestartet), legebereites Weibchen, Gelege, Schlupf, Phasenwechsel eines Jungtiers, Erwachsenwerden und Zuchtreife, Brief mit Entscheidung, Beginn einer Jahreszeit, Warnung. Der Einzelschritt bleibt.
- **Zuwendung:** fünf Schwerpunkte je Jahreszeit (trainieren, pflegen, spielen). Sie wirken jede Woche wie bisher die Tagewerke und lassen sich jederzeit umstellen.
- **Besondere Tage:** drei je Jahreszeit, sie verfallen am Ende der Jahreszeit.
  - **Ausflug:** mindestens zwölf Text-Szenen mit je zwei Wahlmöglichkeiten; Ziele Wald, Küste, Bergsee und Ruinen, ab der Stufe „Verbunden“ weitere (Reiten)
  - **Technik üben:** je Disziplin drei Techniken, ein Tag bringt ein Drittel des Wegs; höchstens vier aktive Techniken je Drache; eine Technik hebt den Basiswert in ihrem Anwendungsfall um 2 %
  - **Schauvorbereitung:** Glanz und Präsentation für den nächsten Festtag
  - **Brutpflege:** wie bisher, für ein Ei im Nest oder ein Jungtier
- **Bindungsmomente:** Beim Erreichen von „Verbunden“ und „Seelenband“ gibt es eine kurze Szene und eine neue Möglichkeit.
- **Lebensdauer:** bleibt vorerst unverändert. Nach dem Umbau wird gemessen, wie viele echte Stunden ein Drachenleben dauert.
