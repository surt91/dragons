# 0045 – Zielschieß-Proben „alle Ziele“: Mindest-Ring und begrenzte Schüsse statt Punktzahl

- Status: angenommen (Entscheidung des Auftraggebers am 2026-12-07); Stellwerte vorläufig, abzunehmen
- Datum: 2026-12-07
- Ändert: [ADR 0024](0024-schatzsuchen-proben-abenteuerbuch.md) (Schwelle aus einem Bezugsdrachen – gilt nicht mehr für Ranken und Laternen), [ADR 0032](0032-abenteuer-fuer-1-0-horn-bannstuecke-szenenbilder.md) (Laterne mit kaltem Licht: Probe Zielschießen)
- Betrifft: [Abenteuer](../systeme/abenteuer.md#proben), [Beobachtungen](../beobachtungen/wettbewerbe.md)

## Kontext

Die Zielschieß-Proben mit stehenden Zielen (Ranken im Burgkeller, Laternen im Leuchtturm) maßen sich bisher an einer Punktzahl: drei Ziele, je ein Schuss, Ringe 1–10 als Punkte, „Zu schlagen: N Punkte“ aus einem Bezugslauf (ADR 0024). Ein Treffer setzte die Ranke in Brand, egal mit welchem Ring – das Bild sagte „alles brennt“, die Wertung „zu wenig Punkte“. Am Ende stand zudem eine Sekunde lang „Geschafft!“, auch wenn die Probe misslang.

## Entscheidung

Auftraggeber am 2026-12-07: „es sollte keine punktzahl als ziel geben, sondern das ziel muss sein alle ranken zu verbrennen/laternen anzuzünden. das sollte ab bspw 5 punkte bei einem treffer passieren und der drache hat eine gewisse anzahl versuche. vielleicht 4. die anzahl der übrigen versuche muss irgendwie visualisiert werden. am besten sollte es beim zielschießen genauso dargestellt werden“

1. **Ziel ist, dass alle Ziele fallen.** Ein Ziel fällt bei einem Treffer ab dem **Mindest-Ring**; ein schwächerer Treffer sengt es nur an („zu schwach“), es bleibt stehen. Die Probe gelingt, wenn alle Ziele gefallen sind (Schwelle = Zahl der Ziele, Ergebnis = gefallene Ziele).
2. **Begrenzte Versuche:** vier Schüsse auf drei Ziele (`PROBEN_KULISSEN`, Wertung `ziele`). Die gemeinsame Zeit bleibt, je Schuss die Zeit eines Ziels (50 s): Ohne Uhr könnte man beliebig lange auf den ruhigen Moment warten, und die Probe bliebe im Fluss; die Schüsse sind die eigentliche Grenze.
3. **Die Schwierigkeit wirkt über den Mindest-Ring:** Ring 5 bei Schwierigkeit 40, je 15 Punkte ein Ring mehr oder weniger (`PROBE.ring`), dazu der Zuschlag der Probe – die Ranken behalten ihren Zuschlag als +1 Ring (bei Schwierigkeit 40 also Ring 6), die Laternen keinen. Der Nachlass früherer Versuche senkt die Schwierigkeit wie bisher.
4. **Allein** schießt ein simulierter Schütze mit der Führungsgüte des Assistenzmodus auf derselben Aufgabe; Einschätzung und Ausgang kommen aus demselben Lauf: „schwer“, wenn ein Ziel stehen bleibt, „leicht“, wenn ein Schuss übrig bleibt, sonst „machbar“.
5. **Anzeige wie im Zielschießen:** Das Schussbrett unten rechts hat so viele Plättchen wie Schüsse; leere Plättchen sind die übrigen Versuche, zu schwache Treffer sind orange. Oben steht, wie viele Ziele noch stehen. Die Einführung nennt den Auftrag statt „Zu schlagen“, die Schlussmeldung folgt dem Ausgang.

Die Firn-Probe (Tonkrüge, nacheinander) bleibt bei Punkten (Wertung `ergebnis`); nacheinander hochklappende Ziele passen nicht zu freien Versuchen.

## Folgen

- Messung 2026-12-07 (40 Seeds, Drache gleich stark wie die Schwierigkeit, Ranken mit Zuschlag): „mittel“ besteht bei Schwierigkeit 25/40/55 zu 73/60/65 %, „gut“ zu 95–98 %, „schwach“ zu 5–18 % (Test in `zielschiessen.test.ts`). Laternen (Schwierigkeit 36, Ring 5) etwa 75–80 % für „mittel“.
- Ein halbwüchsiger Drache (Entwicklung 0,3) schafft die Ranken allein nach einigen Versuchen (`abenteuer.test.ts`).
- Das Minispiel meldet `{ gefallen }`; ein Start lehnt diese Ausführung ab.
