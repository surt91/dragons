# 0071 – Merle fragt zur Halbzeit einer Expedition, zwei Antworten mit Folgen

- Status: angenommen (vom Auftraggeber am 2027-01-01 nach dem Konzept zum Bauen freigegeben); Texte und Zahlen sind noch abzunehmen
- Datum: 2027-01-01
- Ergänzt: [ADR 0025](0025-werkbank-und-expeditionen.md) (Brief von unterwegs), [ADR 0051](0051-wiederholbare-wildfang-reisen.md) (Wildfang-Reisen)
- Betrifft: [Abenteuer](../systeme/abenteuer.md), `reisefrage.ts` und `daten/expeditionen.ts` im Kern, Brieffenster

## Kontext

Nach dem Aufbruch entschied der Spieler nichts mehr, und der Brief zur Halbzeit erzählte nur. Der Entwurf sah dort eine Entscheidung vor. Antworten auf Briefe gab es schon bei Lieferaufträgen, Deckanfragen und Besuchen: Die Antwort steht dort an der Sache, nicht im Brief.

## Entscheidung

1. **Zur Halbzeit stellt Merle eine Frage mit zwei Antworten** in den Worten der Reise. „Zeit“ verlängert die Reise und macht sie leichter, „Wagnis“ lässt sie seltener gelingen, aber öfter glänzen (`REISE_ANTWORTEN`).
2. **Ohne Antwort bleibt alles wie geplant.** Die Frage hält „Weiter“ einmal an und bleibt bis zur Rückkehr offen; der Zettel „Unterwegs“ an der Pinnwand führt zu ihr. Eine Antwort lässt sich nicht ändern.
3. **Die Folge steht in Worten unter jedem Knopf,** nie als Prozentzahl. Beide Knöpfe sehen gleich aus.
4. **Eine nachgeschobene Woche zählt weniger als eine geplante.** Sonst wäre es immer klüger, kurz zu planen und später zu verlängern.
5. **Die Frage steht unter dem Brief, nicht in seinem Text.** So passen die vorhandenen Aufnahmen und Jahreszeitfassungen weiter, und ein Gestüt, dessen Drache beim Laden schon unterwegs ist, bekommt sie auch. Gespeichert ist nur die Antwort (`LaufendeExpedition.antwort`, darf fehlen).

## Verworfen

- *Ein Feld „Wahl“ an jedem Brief:* Außer Merle hat niemand eine Frage, die etwas bewirkt. Es entstünde ein zweiter Weg neben Aufträgen, Anfragen und Besuch.
- *Antworten auf Briefe der Rivalen und Halter:* reizvoll, braucht aber eine Wirkung auf das Verhältnis; nach 1.0 eigens entwerfen.
- *Vor dem Aufbruch wählen:* Die Planung hat schon Drache und Dauer.
- *Antwort kostet Gold:* ein Nachkauf ohne Abwägung.

## Folgen

- Gemessen an 450 Wildfang-Reisen: Ein Wagnis glänzt öfter, bringt im Mittel aber nicht mehr seltene Merkmale als der Plan, ist also keine Pflicht. Nur wer weit über der höchsten Chance liegt, wagt ohne Nachteil; solche Reisen kamen in der Messung nicht vor. „Zeit“ bringt je Reise mehr und kostet dafür eine Woche.
- Wer reist, hat je Reise einen Halt mehr. Ohne Antwort spielt sich eine Partie sonst gleich (Langzeit-Probe, `--reise-antwort` für den Vergleich).
- Die Fragen und die Sätze zur Antwort im Rückkehrbrief haben noch keine Aufnahme ([Beobachtungen](../beobachtungen/drachenleben-und-abenteuer.md)).
