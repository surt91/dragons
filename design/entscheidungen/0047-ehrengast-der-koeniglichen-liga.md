# 0047 – Ehrengast: der Weg zur Königlichen Liga über Bindung

- Status: angenommen (Auftraggeber am 2026-12-24: „Einladung für einen Drachen mit Seelenband, bestandenen Abenteuern und langer Laufbahn“, vor 1.0); Name und Brieftext am 2026-12-26 abgenommen, die Zahl der Starts hat er der Entwicklung überlassen (50 statt 60); dazu auf seinen Vorschlag drei Siege oder eine Meisterschaft ab der Regionalliga
- Datum: 2026-12-24
- Ergänzt: [ADR 0011](0011-zucht-mit-ertrag.md) (Ligen als Leiter)
- Betrifft: [Wettbewerbe](../systeme/wettbewerbe.md#ligen-als-leiter), [Drachenleben](../systeme/drachenleben.md#bindung)

## Kontext

Wer seine Drachen lange behält und liebt, statt durchzuzüchten, blieb beim Ruf um 60 stehen. In der Langzeit-Probe standen solche Spieler in 20 Jahren nur in 1 bis 3 von 8 Läufen auf einem königlichen Podest, züchtende in allen ([Spiel-Review](../reviews/2026-12-23-spiel-review.md)).

## Entscheidung

1. **Ein Drache kann Ehrengast werden.** Er braucht das Seelenband, einige Stücke im Hort eine lange Laufbahn und ab der Regionalliga drei Siege oder eine gewonnene Meisterschaft (Auftraggeber 2026-12-26; Schwellen: `EHRENGAST` in `daten/wettbewerb.ts`). Die Hortstücke stehen für bestandene Abenteuer: Sie sind schon sichtbar und brauchen keinen eigenen Zähler.
2. **Die Einladung kommt als amtlicher Brief** des Hofmarschallamts und gilt für sein ganzes Leben. Der Steckbrief zeigt vorher unter „Laufbahn“, was noch fehlt.
3. **Er darf in der Königlichen Liga starten, auch wenn dem Gestüt der Ruf fehlt:** Schau, Rennen und Zielschießen. Der Kampf bleibt ausgenommen; dort gehört ein fester Spielplan zur Liga.
4. **Jeder Platz in der oberen Hälfte bringt Ruf**, nicht nur die üblichen Plätze. Der Zugang allein hätte wenig geändert, denn ein geliebter, aber nicht durchgezüchteter Drache gewinnt dort selten.
5. **Seine Werte und die Gegner bleiben, wie sie sind.** Bindung macht einen Drachen willkommen, nicht stärker.

## Messung (8 Seeds, 20 Jahre, sechs Profile)

| Bindungsorientiert, p = 0,3 / 0,55 / 0,85 | vorher | nachher |
|---|---|---|
| Läufe mit königlichem Podest | 1 / 2 / 3 von 8 | 8 / 8 / 7 von 8 |
| erstes königliches Podest (Jahr, Median) | 16 / 10 / 9 | 9 / 9 / 9 |
| Ruf in Jahr 20 | 60 / 60 / 60 | 66 / 69 / 98 |

Züchtende Spieler erfüllen die Bedingungen fast nie; ihre Werte bleiben gleich. Den Zeitpunkt bestimmt die Zahl der Starts: Bei 20 Starts kam die Einladung schon um Jahr 4, noch vor der Regionalliga. Mehr verlangte Hortstücke verschieben sie kaum, sperren aber einen Teil der Läufe aus.

### Nachmessung 2026-12-26 (bindungsorientiert, 20 Jahre, 8 Seeds)

Mittleres Spieljahr, p = 0,3 / 0,55:

| nötige Starts | erster königlicher Start | erstes königliches Podest | Ruf 60 |
|---|---|---|---|
| 40 | 6,5 / 6,5 | 8,7 / 6,7 | 9,1 / 9,9 |
| 50 | 7,7 / 7,7 | 9,2 / 8,4 | 10,4 / 9,6 |
| 60 | 9,1 / 9,0 | 10,2 / 9,5 | 10,5 / 9,5 |
| 80 | 11,5 / 11,0 | 12,7 / 11,7 | 10,9 / 9,5 |

Bei 60 kam die Einladung kaum vor dem Ruf 60, der die Liga ohnehin öffnet; bei 40 lag das erste Podest vor dem Zielbereich (Jahr 8 bis 12). Darum 50.

Zusätzlicher Erfolg des Drachen in der Regionalliga oder höher (Vorschlag des Auftraggebers, bei 50 Starts): Läufe mit Einladung und mittleres Jahr der Einladung, p = 0,3 / 0,55 / 0,85.

| Bedingung | Läufe von 8 | Jahr |
|---|---|---|
| keine | 8 / 8 / 7 | 7,6 / 7,5 / 7,3 |
| ein Sieg | 4 / 7 / 7 | 10,8 / 7,6 / 7,5 |
| Meisterschaft oder Platz 1 am Jahresende | 4 / 7 / 7 | 8,5 / 10,0 / 8,0 |
| **drei Siege oder eine Meisterschaft** (gewählt) | 4 / 6 / 6 | 10,8 / 7,6 / 7,6 |
| nur Meisterschaft | 2 / 5 / 5 | 10,7 / 12,2 / 10,6 |

Die Jahre sind der Median der Läufe mit Einladung. Schwache Spieler scheitern am ersten Sieg, nicht am dritten. Die Ehrung am Jahresende zählt nicht mit: Sie gehört dem Gestüt, nicht einem Drachen. Ebenso wenig zählen einzelne Ligakämpfe; das Kampfturnier zählt als Meisterschaft.

## Verworfen

- *Zugang für das ganze Gestüt:* macht den Ruf als Leiter wertlos.
- *Bonus auf die Wertung:* Bindung wirkt schon in den Minispielen; ein Aufschlag entwertete die Zucht.
- *Zwei Ruf je Platz in der oberen Hälfte:* gemessen; starke Spieler erreichten Ruf 100 dann fast so früh wie züchtende (Jahr 14).
- *Eigene Liga für Ehrengäste:* eine vierte Leiter mit eigenen Gegnern, ohne Mehrwert.

## Folgen

- Neues optionales Feld `Drache.ehrengast` (Woche der Einladung); ältere Stände laden weiter und bekommen die Einladung nachträglich, sobald ein Drache alles erfüllt.
- Neue Briefart `ehreneinladung`.
