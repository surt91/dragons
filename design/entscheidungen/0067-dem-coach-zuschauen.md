# 0067 – Dem Coach beim Führen zuschauen

- Status: angenommen, erste Stufe gebaut (vorgezogen vom Auftraggeber 2026-12-29; Umsetzung abzunehmen)
- Datum: 2026-12-29
- Betrifft: [Roadmap, nach 1.0](../roadmap.md#nach-10); ergänzt [ADR 0002](0002-minispiele-leistungskorridor-und-coaches.md), [0033](0033-kampfliga.md) und [0061](0061-echtzeit-kampf.md)

## Kontext

Führt das Personal einen Start, sah der Spieler nur das Ergebnis. Der Auftraggeber wünscht zwei Schaltflächen, zuschauen oder gleich das Ergebnis (2026-12-27), und es soll klar sein, dass man nicht selbst führt.

## Entscheidung

1. **Gezeigt wird der gewertete Kampf, kein nachgestellter.** `personalLauf` (Kern) nennt Person und Führungsgüte, mit der derselbe Stand gewertet wird. Pilot, Aufgabe und Seed sind dieselben, also auch der Kampf.
2. **Erste Stufe: Kämpfe**, Bänderkampf und K.-o.-Turnier (dort Runde für Runde). `PERSONAL_ZUSCHAUEN` im Kern sagt je Disziplin, ob es geht. Schau, Rennen und Zielschießen brauchen erst einen Lauf, der zum Ergebnis des Coaches passt.
3. **Gewertet wird, sobald die Bühne erscheint.** Abbrechen oder Neuladen ändert nichts am Ausgang, und niemand sieht erst zu und führt dann doch selbst.
4. **Wo es angeboten wird:** am Anschlagbrett statt „Starts austragen“ und nach dem eigenen Start, bevor die Ergebnisse kommen. „Zum Ergebnis“ steht immer daneben und auch im laufenden Kampf.
5. **Aussehen** (Auftraggeber 2026-12-27): keine Kommandoknöpfe, an ihrer Stelle der Coach im Bild mit der Zeile „… führt“. Texte nennen den Drachen beim Namen statt „du“.

## Folgen

- Auch der Stallbursche führt Kämpfe; ihm sieht man ebenso zu.
- Wer am Wochenende einfach „Weiter“ drückt, bekommt wie bisher nur das Ergebnis.
- Test: `packages/app/test/zuschauen.test.ts` vergleicht den gezeigten Kampf mit der Wertung.
