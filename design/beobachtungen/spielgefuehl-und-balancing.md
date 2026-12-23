# Spielgefühl und Balancing

Zucht, Wirtschaft, Ruf, Ablauf des Jahres, Ergebnisse der Langzeit-Proben und der Konzept-Überarbeitung. Belege der Konzept-Überarbeitung: [Konzept-Überarbeitung](../reviews/2026-11-11-konzept-ueberarbeitung.md), Zahlen in [balancing.md](../balancing.md); ADR 0011–0014 sind angenommen und im Langzeit-Slice umgesetzt. Regeln und Status: [README](README.md).

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| **Eier gehen ohne Halt weg:** Der dringende Anlass hat denselben Schlüssel wie der schon gesehene (`ei:<id>`, `zeit.ts`) | [Spiel-Review 2026-12-23](../reviews/2026-12-23-spiel-review.md) F1 | offen | eigener Schlüssel für dringende Anlässe |
| **Letzter Drache verkäuflich und vermittelbar** (`pruefeVerkauf`, `pruefeVermittlung`); mit leerer Kasse kein Ausweg | [Spiel-Review 2026-12-23](../reviews/2026-12-23-spiel-review.md) F3 | offen | Prüfung wie in `pruefeAuftragLiefern` |
| **Ruf aus Aufträgen und Deckanfragen** läuft am Deckel vorbei (`auftraege.ts`, ohne `zuchtRuf`) | [Spiel-Review 2026-12-23](../reviews/2026-12-23-spiel-review.md) F5 | offen | Auftraggeber entscheidet: deckeln oder in ADR 0035 festhalten |
| **Rufverlust beim Verkauf** unter Qualität 0,5 wird nirgends angezeigt | [Spiel-Review 2026-12-23](../reviews/2026-12-23-spiel-review.md) F6 | offen | in der Nachfrage nennen |
| **Angeschriebene Startgebühr** löst ohne Preisgeld den Gönner aus (Ruf 10 → 2) | [Spiel-Review 2026-12-23](../reviews/2026-12-23-spiel-review.md) F9 | offen | Schuld bis zum nächsten Preisgeld stehen lassen |
| **Bindungsorientierte Spieler** stagnieren beim Ruf um 60 und erreichen die Königliche Liga kaum | [Spiel-Review 2026-12-23](../reviews/2026-12-23-spiel-review.md) Balance | offen | Weg über Bindung; mit mehr Seeds nachmessen |
| Gründungspunkte Normal 25, Sandbox ohne Grenze (vom Auftraggeber am 2026-11-17 entschieden, ADR 0031). Normal liegt mit gezielten Paaren um den klassischen Start (Dorf-Siegquote 38–46 % gegen 39 %); nach Geschmack gewürfelte Paare sind schwächer als klassisch | Spielstart 2026-11-17 ([ADR 0031](../entscheidungen/0031-spielstart-gruendung-werkstatt-markt.md)) | beobachten | **Auftraggeber 2026-12-07:** „klingt gut, aber noch nicht spielgetestet“. Im Spieltest: Fühlt sich Normal (25 Punkte) wie „ein guter eigener Anfang“ an? |
| Werkstatt-Gründer sind an allen nicht gewählten Genen reinerbig Wildtyp: Die Nachkommen spalten dort nicht auf, die ersten Generationen sind eintöniger als mit Wildtieren | Spielstart 2026-11-17 | beobachten | Ausgangspunkt „Wildtier aus dem Weltsamen“ statt Wildtyp (Kosten dann gegenüber diesem Tier) |
| Reichen 5 Tagewerke auch bei 8 Boxen, ohne zur Pflicht zu werden? | Konzept, Probe | beobachten | im Spieltest mit vollem Stall prüfen |
| Kalibrierung der Minispiele: simulierte Spielerprofile (p ≈ 0,3 / 0,55 / 0,85) gegen echtes Spiel abgleichen | Phase 3 | beobachten | Messwerte aus Spieltests |
| Albino-Eier sind fast weiß: Das Lehrgen ist schon am Ei lesbar (gewollt als „Eier lesen“) | Kern-Bericht | gewollt | falls die Überraschung beim Schlupf fehlt: Albino nur leicht aufhellen |
| Das Gründerpaar ist im Stall optisch kaum zu unterscheiden | Durchsicht | beobachten | umgesetzt (510a425, ba9f817); Gründer unterscheiden sich in Muster, Kamm und Helligkeit |
| Ruhestand, Mentor, Abschied und Ahnengalerie liegen in Spielstunde 9–26 und wurden noch nie gespielt | Durchsicht | in Arbeit | vorbereitete Spielstände für Jahr 8 und kurz vor einem Abschied liegen bereit; Spieltest steht aus |
| Für den Idealstandard wurden zwei Allelfrequenzen der Wildpopulation angehoben (Keule beim Glutdrachen, Prachtkamm beim Wyvern, je 5 auf 12 %) | Kern-Bericht Block 1 | beobachten | – |
| Bemerkenswerte Mutationen: Nur Kristallschuppen ist ein echtes Mutations-Allel; ergänzt um seltene sichtbare Allele der Art (Melanismus, Opalschimmer, Prachtkamm) | Kern-Bericht Block 2 | beobachten | weitere Mutations-Allele in Phase 5 |
| Gelagerte Eier gehen nach zwei Wochen von selbst an einen Halter (mit Erlös), statt zu verderben | Kern-Bericht Block 2 | beobachten | – |
| Der Plan der Jahreszeit muss nicht bestätigt werden; wer nicht bestätigt, spielt mit dem alten Plan weiter | Kern-Bericht Block 3 | beobachten | – |
| Ruhewochen des Personals: Plantraining pausiert von selbst vor der Erschöpfung – prüfen, ob Drachen dadurch spürbar langsamer lernen | Spieltest 2026-11-13 | beobachten | Schwelle `AUFZUCHT.planPauseAb` (0,6) anpassen |
| Der Spieltest beantwortet noch nicht: Anrede in Briefen, Dichte der Info-Zeichen, Verständlichkeit der Ruf-Regeln | Spieltest 2026-11-13 | offen | beim nächsten Spieltest erfragen |
| Der Marktwert rechnet den Erfahrungsbonus jetzt als Mittel über drei Disziplinen; ein reiner Spezialist bringt etwas weniger als vorher | Zielschießen im Kern | beobachten | – |
| **Futter-Mikro-Editor (`aufzucht.ts`, `PlanEditor.svelte`):** 5 Sorten × 5 Nährstoffe × 0,5-Schritte × Saisonpreise (1–2 G/Woche) werden praktisch über die 6 Standardpläne umgangen | Mechanik-Durchsicht 2026-12-01 ([ADR 0037](../entscheidungen/0037-mechanik-entschlackung-vor-1-0.md)) | gewollt | vor 1.0 bewusst unangetastet lassen; größerer Umbau frühestens nach 1.0 |
