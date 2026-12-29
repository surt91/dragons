# 0067 – Dem Coach beim Führen zuschauen; das Personal führt einen simulierten Lauf

- Status: angenommen, gebaut (vorgezogen vom Auftraggeber 2026-12-29; Umsetzung abgenommen am 2026-12-29)
- Datum: 2026-12-29
- Betrifft: [Roadmap, nach 1.0](../roadmap.md#nach-10); ändert [ADR 0021](0021-anschauliche-wertung.md) (Ergebnis des Personals); ergänzt [ADR 0002](0002-minispiele-leistungskorridor-und-coaches.md), [0033](0033-kampfliga.md) und [0061](0061-echtzeit-kampf.md)

## Kontext

Führt das Personal einen Start, sah der Spieler nur das Ergebnis. Der Auftraggeber wünscht zwei Schaltflächen, zuschauen oder gleich das Ergebnis (2026-12-27), und es soll klar sein, dass man nicht selbst führt.

Im Kampf gab es schon einen ganzen Lauf zum Zeigen. In Schau, Rennen und Zielschießen legte die Führungsgüte das Ergebnis nur zwischen zwei Bezugsläufe. Der Auftraggeber gab diese Methode frei (2026-12-29): Das Ergebnis soll wie beim Kampf aus einem simulierten Lauf kommen, den man dann auch zeigen kann.

## Entscheidung

1. **Gezeigt wird der gewertete Lauf, kein nachgestellter.** `personalLauf` (Kern) nennt Person, Führungsgüte und Seed, mit denen derselbe Stand gewertet wird. Pilot, Aufgabe und Seed sind dieselben, also auch der Lauf.
2. **Alle Disziplinen werten einen ganzen Lauf** (`wettbewerb-lauf.ts`), wenn der Spieler nicht selbst führt: Personal, Assistenzmodus und aufgegebene Starts. Ein Coach der Güte p fliegt, schießt oder führt vor und macht dabei Fehler. Er ist so geeicht (`COACH_PILOT`, `COACH_SCHUETZE`, `COACH_SCHAU`), dass er im Mittel die Güte p erreicht. Das gespeicherte `p` ist in Schau, Rennen und Zielschießen die im Lauf erreichte Führung, im Kampf bleibt es die Güte des Piloten.
3. **Gewertet wird, sobald die Bühne erscheint.** Abbrechen oder Neuladen ändert nichts am Ausgang, und niemand sieht erst zu und führt dann doch selbst.
4. **Wo es angeboten wird:** am Anschlagbrett statt „Starts austragen“ („Dem Personal zuschauen“) und nach dem eigenen Start, bevor die Ergebnisse kommen. „Zum Ergebnis“ steht immer daneben und auch im laufenden Spiel; dort überspringt es alle übrigen Starts.
5. **Aussehen** (Auftraggeber 2026-12-27): keine Kommandoknöpfe, an ihrer Stelle der Coach im Bild mit der Zeile „… führt“. Texte nennen den Drachen beim Namen statt „du“.

6. **Gegner und Startaussicht bleiben, wie sie sind** (ADR 0021): Gegner bekommen ihr Ergebnis zwischen den Bezugsläufen, die Aussicht nennt den Erwartungswert.

## Folgen

- **Balancing** (gemessen 2026-12-29 über 40 Seeds, Anteil der Podestplätze des Personals vorher → nachher): Schau 11 → 11 %, Flugrennen 19 → 20 %, Bodenrennen 23 → 25 %, Zielschießen 14 → 20 %, Schaumeisterschaft 13 → 12 %, Rennmeisterschaft unverändert, **Schießmeisterschaft 77 → 26 %**. Dort maß die alte Methode die Punkte aller sieben Ziele an Gegnern, die nach den Cuts ausscheiden; das war ein Fehler zugunsten des Personals.
- Scheidet das Personal in einer Meisterschaft früh aus, ist seine erreichte Führung niedrig, wie beim Spieler auch.

- Auch der Stallbursche führt; ihm sieht man ebenso zu.
- Wer am Wochenende einfach „Weiter“ drückt, bekommt wie bisher nur das Ergebnis.
- Tests: `packages/kern/test/spiel/simulierte-laeufe.test.ts` (Eichung, Wiederholbarkeit), `packages/app/test/zuschauen.test.ts` (Kampf) und im Durchspieltest „Dem Coach zuschauen“ (gezeigtes gleich gewertetes Ergebnis in allen Disziplinen).
