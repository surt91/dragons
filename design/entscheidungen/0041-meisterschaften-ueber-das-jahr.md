# 0041 – Meisterschaften über das Jahr verteilt

- Status: angenommen (Entscheidung des Auftraggebers am 2026-12-03); Namen und Texte vorläufig, abzunehmen
- Datum: 2026-12-05
- Ändert: [ADR 0013](0013-zeit-im-fluss-saisonkalender-und-halte.md) (eine Meisterschaft aller Disziplinen in Woche 11), [ADR 0034](0034-kampfturnier.md) (Kampfturnier in Woche 11, Setzliste aus der Halbjahrestabelle), den Termin des echten Rennens aus Task C8 der [Taskliste Notizen 10](../taskliste-notes-10/c-umbauten.md)
- Grundlage: [Taskliste Notizen 10](../taskliste-notes-10/c-umbauten.md), Task C9
- Betrifft: [Wettbewerbe](../systeme/wettbewerbe.md#festtage-und-meisterschaft), [Beobachtungen](../beobachtungen/wettbewerbe.md)

## Kontext

Bisher war der Festtag in Woche 11 „die Meisterschaft“: Alle Disziplinen aller Ligen trugen dort zugleich ihre
Meisterschaft aus, dazu lief das K.-o.-Kampfturnier. Das Jahr hatte damit einen einzigen Höhepunkt im Sommer, an dem
sich alles drängte, während Frühling, Herbst und Winter nur gewöhnliche Festtage hatten. Die Kampfliga spielte nur
vier ihrer sieben Spieltage vor dem Turnier, die Setzliste war eine Halbjahrestabelle. Für das echte Rennen gegen das
Feld (C8) und die eigenen Formate von Schau und Zielschießen (C10) braucht jede Meisterschaft einen eigenen Termin.

## Entscheidung

1. **Je Disziplin eine Meisterschaft in einer anderen Jahreszeit, jeweils am zweiten Festtag der Jahreszeit**
   (Auftraggeber 2026-12-03): Schau im Frühling (Woche 5, Blütenfest), Rennen im Sommer (Woche 11), Zielschießen im
   Herbst (Woche 17, Herbstmarkt), Kampf im Winter (Woche 23, Wintersonnwende). An diesen Tagen laufen die übrigen
   Disziplinen als gewöhnlicher Festtag.
2. **Kern:** `FesttagDef.meisterschaft` ist die Disziplin der Meisterschaft (`meisterschaft?: Disziplin`) statt eines
   Wahrheitswerts; die Zuordnung steht nur in `FESTTAGE`. `Festtag.meisterschaft` ist die Disziplin oder `null`,
   `Veranstaltung.meisterschaft` bleibt ein Wahrheitswert und gilt nur für die Veranstaltungen dieser Disziplin
   (Preisgeld mal `MEISTERSCHAFT.preisgeldFaktor`, Meistertitel, Meisterpokal). `meisterschaftsWoche(disziplin)` und
   `naechsteMeisterschaft(disziplin, woche)` leiten den Termin ab; der Test „jede Disziplin genau eine Meisterschaft im
   Jahr, am zweiten Festtag ihrer Jahreszeit“ prüft die Tabelle. Der Name je Disziplin steht in
   `DISZIPLIN[d].meisterschaft` („Schaumeisterschaft“, „Rennmeisterschaft“, „Schießmeisterschaft“,
   „Kampfmeisterschaft“).
3. **Meistertitel je Disziplin:** Ein Meistertitel gilt bis zur nächsten Meisterschaft derselben Disziplin und Liga,
   also ein Jahr (`ehrentitel` über `naechsteMeisterschaft`). Vorher endete jeder Titel an der nächsten Meisterschaft
   überhaupt, was bei einem Termin je Jahr dasselbe war.
4. **Kampf:** Woche 11 ist ein gewöhnlicher Spieltag der Kampfliga, das Kampfturnier läuft an der Wintersonnwende
   (`FesttagDef.kampf: 'turnier'`, nur am Festtag der Kampfmeisterschaft – vom Test geprüft). Die Liga spielt ihre
   sieben Spieltage vor dem Turnier, die Setzliste ist die ganze Tabelle (`ligatabelleBisWoche` vor Woche 23).
   Kampfliga-Ehrung, Ligapokal und Jahreswertung in Woche 24 bleiben unverändert: Die Tabelle ist nach Woche 20 fertig,
   das Turnier zählt wie bisher nicht in der Jahreswertung. Der Zeitungsausschnitt zum Turniersieger erscheint in
   Woche 24 neben der Ehrung.
5. **Festtag in Woche 11:** Er heißt nicht mehr „Meisterschaft“, sondern **Rosenfest** (vorläufig, abzunehmen). Die
   Einladungen der vier Festtage nennen ihre Meisterschaft, der Halt am Festtag nennt sie („Blütenfest mit
   Schaumeisterschaft: Wer holt den Meistertitel?“).
6. **App:** Anschlagbrett (Untertitel, Abzeichen über den Plakaten, Abzeichen auf dem Plakat der Meisterschaft,
   nächste Festtage) und Wandkalender zeigen den Namen der jeweiligen Meisterschaft statt „Meisterschaft“. Der Umbau
   des Anschlagbretts mit hervorgehobenem Plakat bleibt Task C11.
7. **Spielstand:** Die gespeicherte Form ändert sich nicht (`StartErgebnis.meisterschaft` bleibt ein Wahrheitswert);
   alte Ergebnisse aus Woche 11 behalten ihre Meisterschaft. Kein Versionssprung (ADR 0038).

## Vorläufig, abzunehmen

- Name des Festtags in Woche 11 („Rosenfest“) und die Namen der vier Meisterschaften.
- Texte der vier Einladungen und des Halts.
- Ob das Kampfturnier am Jahresende neben Ehrung und Ligapokal zu viel auf einmal ist (Beobachtung in
  [Wettbewerbe](../beobachtungen/wettbewerbe.md)).

## Konsequenzen

- Jede Jahreszeit hat einen Höhepunkt; das Preisgeld der Meisterschaften verteilt sich über das Jahr. Langzeit-Probe
  (16 Seeds, 15 Jahre, bindungsorientiert, p ≈ 0,55) vor/nach: Preisgeld und Ehrung je Jahr (Jahre 3–15) 4599 → 4469,
  Meisterschafts-Preisgeld je Jahr 714 → 728 (18 % → 19 % des Preisgelds aus Starts), Meistersiege je Lauf
  Schau/Rennen/Zielschießen/Kampf 19,7/2,3/0,5/0,7 → 20,3/2,6/1,0/0,4, Kampfturnier-Teilnahmen je Lauf 8,2 → 9,1,
  eigener Setzplatz (Median) 3 → 4, Turnierplatz (Median) 5 → 5. Alle Abweichungen im Rauschen der Probe.
- Der Kampfmeister wird erst zum Jahresende bestimmt; ein junger Kämpfer hat bis dahin alle Spieltage zum Einkämpfen.
- C8 (echtes Rennen) läuft an der Rennmeisterschaft in Woche 11, C10 baut auf Schau im Frühling und Zielschießen im
  Herbst, C11 hebt die jeweilige Meisterschaft am Anschlagbrett hervor.
