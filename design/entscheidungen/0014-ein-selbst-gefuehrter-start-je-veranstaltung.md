# 0014 – Ein selbst geführter Start je Veranstaltung

- Status: angenommen (vom Auftraggeber am 2026-11-11 bestätigt; Zahlen sind Startwerte für das Balancing)
- Datum: 2026-11-11
- Geändert durch: [ADR 0033](0033-kampfliga.md), [ADR 0068](0068-jeden-start-selbst-fuehren.md) (keine Grenze mehr) – was dort entschieden ist, gilt vor diesem ADR
- Ergänzt: [ADR 0002](0002-minispiele-leistungskorridor-und-coaches.md) (Minispiel oder Coach), [ADR 0001](0001-genetik-sichtbar-durch-geraete-und-wissenschaftler.md) (Startaussicht)
- Belege: [Konzept-Überarbeitung](../reviews/2026-11-11-konzept-ueberarbeitung.md), [Langzeit-Probe](../../prototypen/experimente/2026-11-konzept/langzeit/ERGEBNISSE.md)

## Kontext

Der Leistungskorridor aus ADR 0002 bleibt unangetastet. Drei Dinge rund um ihn passen aber nicht zusammen:

- **Menge:** Jeder Start ist standardmäßig ein Minispiel. Gemessen sind das 28–32 Starts je Spieljahr, oft drei hintereinander an einem Wochenende. Wer gut spielt (p ≈ 0,8), verliert mit dem Stallburschen (p ≈ 0,30) spürbar und fühlt sich gezwungen, alles selbst zu spielen.
- **Assistenzmodus gegen Personal:** Der Assistenzmodus liefert kostenlos p = 0,5 und zählt für die Bindung als eigener Start. Der Stallbursche (0,30) und ein Coach der Stufe 3 (0,48 für 432 Gold im Jahr) sind damit nie die bessere Wahl. In der Langzeit-Probe wird der Coach in jedem Lauf wieder entlassen.
- **Startaussicht gegen ADR 0001:** Exakte Werte kosten ein Gerät. Das Anschlagbrett zeigt aber ohne Gerät die Basiswerte und Korridore des eigenen Drachen und aller Gegner. Ein „Favorit“ gewinnt in 93 % der Fälle, die Spannung ist vor dem Start weg.

## Entscheidung

1. **Je Veranstaltung führt der Züchter höchstens einen Drachen selbst.** Für diesen Start spielt er das Minispiel, und nur dieser Start stärkt die Bindung. Alle weiteren gemeldeten Drachen führt das Personal: der Stallbursche oder der Coach der Disziplin.
2. **Der Assistenzmodus ersetzt das Minispiel des selbst geführten Starts.** Er bleibt bei p = 0,5 und behält den Bindungszuwachs, damit niemand wegen einer Einschränkung schlechter gestellt ist. Weil er nur noch für einen Start je Veranstaltung gilt, verdrängt er das Personal nicht mehr.
3. **Personal lohnt sich ab dem zweiten Starter.** Der Stallbursche bekommt einen Erwartungswert von etwa 0,40. Gehälter und Skill der Coaches werden so eingestellt, dass sich ein Coach mit zwei regelmäßigen Startern trägt.
4. **Die Startaussicht folgt ADR 0001.**
   - Ohne Messstand zeigt sie die Einschätzung in Worten (Favorit, Podestkandidat, Außenseiter, chancenlos) und nennt die Gegner.
   - Mit Messstand zeigt sie die eigenen Zahlen.
   - Zahlen zu Gegnern stammen nur aus früheren Begegnungen („hat uns im Frühling geschlagen“). Die Tagesform der Gegner bleibt verborgen.

## Erwogene Alternativen

- **Nur Konstanten ändern** (Assistenzmodus ohne Bindung, billigere Coaches): Das behebt den Widerspruch zum Personal, aber nicht die Menge der Minispiele, und es benachteiligt Spieler, die auf den Assistenzmodus angewiesen sind.
- **Selbst führen kostet ein Tagewerk:** Das bestraft Spieler, die gern spielen, und vermischt zwei Budgets.
- **Alles automatisch, Minispiele nur in Finals:** Das nimmt den Wettbewerben das Erleben, das ADR 0002 ausdrücklich will.

## Konsequenzen

- Positiv: Mit dem Saisonkalender aus [ADR 0013](0013-zeit-im-fluss-saisonkalender-und-halte.md) bleiben etwa 8–10 Minispiele je Spieljahr. Jedes ist ein Höhepunkt statt Fließbandarbeit.
- Positiv: „Wen führe ich heute selbst?“ wird bei jeder Veranstaltung zu einer kleinen Entscheidung über Bindung und Ertrag. Die Startaussicht hilft dabei: Selbst führen lohnt am meisten, wo das Spiel den Platz entscheidet.
- Positiv: Coaches bekommen einen klaren Zweck, sobald zwei Drachen starten.
- **Neu einstellen:** Preisgelder und Gehälter, weil mehr Starts mit dem Personal laufen.
- **Risiko:** Wer die Minispiele liebt, spielt weniger davon. Falls das im Spieltest stört, kann eine Hausregel „alle Starts selbst führen“ in den Einstellungen folgen. Sie ist bewusst nicht der Standard.
- Die Garantie aus ADR 0002 gilt unverändert.

## Umsetzung im Langzeit-Slice (Startwerte, 2026-11-11)

- **Veranstaltung** meint den Festtag aus ADR 0013: Je Festtag führt der Züchter einen Drachen selbst.
- **Personal:** Stallbursche mit Erwartungswert 0,40; Coaches mit 0,40 + 0,05 je Skill-Punkt (Skill 10 ergibt 0,90). Die Gehälter werden so eingestellt, dass sich ein Coach der Stufe 3 mit zwei regelmäßigen Startern trägt.
- **Startaussicht:** ohne Messstand nur die Einschätzung in Worten und die Liste der Gegner (Gestüt und Art); mit Messstand oder einem Talentspäher der Stufe 3 Basiswert und Korridor des eigenen Drachen sowie sein Platz bei schwachem, durchschnittlichem und geübtem Spiel; zu einem Gegner-Gestüt das letzte bekannte Ergebnis in dieser Liga und Disziplin.
- **Tagesform der Gegner:** verborgen, etwa ± 3 %. Die Einschätzung rechnet ohne sie.

## Nachtrag 2026-11-17: Ligakampf zusätzlich (ADR 0033)

Der Auftraggeber am 2026-11-17, wörtlich: „Vielleicht sollte man erlauben den Kampf immer zusätzlich zu anderen Wettbewerben selbst auszutragen (oder von einem Coach).“ Vorläufig gebaut (abzunehmen im Spieltest, wegen des „vielleicht“): Der **Ligakampf** der Kampfliga ([ADR 0033](0033-kampfliga.md)) ist die Ausnahme von „ein selbst geführter Start je Festtag“. Er belegt keine der drei Nennungen und darf zusätzlich zum selbst geführten Start im Feld selbst gekämpft werden (`SELBST_GEFUEHRT_JE_FESTTAG = { feld: 1, liga: 1 }`); sonst führt ihn das Personal oder der Assistenzmodus. Je Drache bleibt ein Start je Festtag, also gibt kein Drache doppelt Bindung. Die übrigen Disziplinen bleiben bei dieser Entscheidung.

**Bewusste Folge:** Statt 8–10 Minispielen im Jahr sind es bis zu 15 (acht Festtage im Feld, sieben Spieltage der Liga); der simulierte Spieler der Langzeit-Probe spielt 13–15 im Jahr (vorher 8). Am Festtag laufen zwei Minispiele nacheinander: zuerst der Start im Feld, dann der Ligakampf; „Später antreten“ lässt den zweiten offen (er bleibt am Anschlagbrett und wird sonst am Wochenende vom Personal geführt).
