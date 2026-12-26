# Spielgefühl und Balancing

Zucht, Wirtschaft, Ruf, Ablauf des Jahres, Ergebnisse der Langzeit-Proben und der Konzept-Überarbeitung. Belege der Konzept-Überarbeitung: [Konzept-Überarbeitung](../reviews/2026-11-11-konzept-ueberarbeitung.md), Zahlen in [balancing.md](../balancing.md); ADR 0011–0014 sind angenommen und im Langzeit-Slice umgesetzt. Regeln und Status: [README](README.md).

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| Gründungspunkte Normal 25, Sandbox ohne Grenze (vom Auftraggeber am 2026-11-17 entschieden, ADR 0031). Normal liegt mit gezielten Paaren um den klassischen Start (Dorf-Siegquote 38–46 % gegen 39 %); nach Geschmack gewürfelte Paare sind schwächer als klassisch | Spielstart 2026-11-17 ([ADR 0031](../entscheidungen/0031-spielstart-gruendung-werkstatt-markt.md)) | beobachten | **Auftraggeber 2026-12-07:** „klingt gut, aber noch nicht spielgetestet“. Im Spieltest: Fühlt sich Normal (25 Punkte) wie „ein guter eigener Anfang“ an? |
| Werkstatt-Gründer sind an allen nicht gewählten Genen reinerbig Wildtyp: Die Nachkommen spalten dort nicht auf, die ersten Generationen sind eintöniger als mit Wildtieren | Spielstart 2026-11-17 | beobachten | Ausgangspunkt „Wildtier aus dem Weltsamen“ statt Wildtyp (Kosten dann gegenüber diesem Tier) |
| Reichen 5 Tagewerke auch bei 8 Boxen, ohne zur Pflicht zu werden? | Konzept, Probe | beobachten | im Spieltest mit vollem Stall prüfen |
| Kalibrierung der Minispiele: simulierte Spielerprofile (p ≈ 0,3 / 0,55 / 0,85) gegen echtes Spiel abgleichen | Phase 3 | beobachten | Messwerte aus Spieltests |
| Albino-Eier sind fast weiß: Das Lehrgen ist schon am Ei lesbar (gewollt als „Eier lesen“) | Kern-Bericht | gewollt | falls die Überraschung beim Schlupf fehlt: Albino nur leicht aufhellen |
| Das Gründerpaar ist im Stall optisch kaum zu unterscheiden | Durchsicht | beobachten | umgesetzt (510a425, ba9f817); Gründer unterscheiden sich in Muster, Kamm und Helligkeit |
| Für den Idealstandard wurden zwei Allelfrequenzen der Wildpopulation angehoben (Keule beim Glutdrachen, Prachtkamm beim Wyvern, je 5 auf 12 %) | Kern-Bericht Block 1 | beobachten | – |
| Bemerkenswerte Mutationen: Nur Kristallschuppen ist ein echtes Mutations-Allel; ergänzt um seltene sichtbare Allele der Art (Melanismus, Opalschimmer, Prachtkamm) | Kern-Bericht Block 2 | beobachten | weitere Mutations-Allele in Phase 5 |
| Gelagerte Eier gehen nach zwei Wochen von selbst an einen Halter (mit Erlös), statt zu verderben | Kern-Bericht Block 2 | beobachten | – |
| Der Plan der Jahreszeit muss nicht bestätigt werden; wer nicht bestätigt, spielt mit dem alten Plan weiter | Kern-Bericht Block 3 | beobachten | – |
| Ruhewochen des Personals: Plantraining pausiert von selbst vor der Erschöpfung – prüfen, ob Drachen dadurch spürbar langsamer lernen | Spieltest 2026-11-13 | beobachten | Schwelle `AUFZUCHT.planPauseAb` (0,6) anpassen |
| Der Marktwert rechnet den Erfahrungsbonus jetzt als Mittel über drei Disziplinen; ein reiner Spezialist bringt etwas weniger als vorher | Zielschießen im Kern | beobachten | – |
| **Futter-Mikro-Editor (`aufzucht.ts`, `PlanEditor.svelte`):** 5 Sorten × 5 Nährstoffe × 0,5-Schritte × Saisonpreise (1–2 G/Woche) werden praktisch über die 6 Standardpläne umgangen | Mechanik-Durchsicht 2026-12-01 ([ADR 0037](../entscheidungen/0037-mechanik-entschlackung-vor-1-0.md)) | gewollt | vor 1.0 bewusst unangetastet lassen; größerer Umbau frühestens nach 1.0 |
| **Personal ohne eigene Höchststufe:** Jeder Coach kann Können 10 erreichen, jeder Wissenschaftler Stufe 3 (`PERSONAL_HOECHSTSTUFE`); das Gehalt steigt dabei nicht. Auch Stallbursche Jost (5 Gold je Woche, alle Disziplinen) wächst durch geführte Starts bis 10, ohne Fortbildung | Auftraggeber 2026-12-26 | beobachten | Machen günstige Langzeitkräfte Ilka und Marga überflüssig, Handgeld oder Gehalt anpassen |
| Zucht führt alle zum selben Ideal, der Farbschlag hat nach der Urkunde keine Wirkung (G1, G2) | [Game-Design-Review 2026-12-26](../reviews/2026-12-26-game-design-review.md) | offen | nach 1.0: Zuchtschau mit eigenem Ideal je Farbschlag (abzunehmen) |
| Prognose im Paarungsbuch zeigt nicht, welche Gene Zuchtziele sind (G4) | [Game-Design-Review 2026-12-26](../reviews/2026-12-26-game-design-review.md) | offen | Zuchtziele als Gruppe oben, Kürzel als Worte; möglichst vor 1.0 (abzunehmen) |
| Pinnwand nennt kein langfristiges Ziel (G8) | [Game-Design-Review 2026-12-26](../reviews/2026-12-26-game-design-review.md) | offen | ein Zettel „Nächstes Ziel“; möglichst vor 1.0 (abzunehmen) |
| Plan der Jahreszeit wirkt wie eine Bestätigung (G7) | [Game-Design-Review 2026-12-26](../reviews/2026-12-26-game-design-review.md) | beobachten | nach 1.0 zuerst die Folgen am Platz zeigen |
