# 0072 – Champion nach drei Meisterschaften

- Status: angenommen (Entscheidung des Auftraggebers am 2027-01-01)
- Datum: 2027-01-01
- Ändert: [ADR 0033](0033-kampfliga.md) (Ligapokal zählt für den Championtitel), [ADR 0023](0023-trophaeenzimmer-im-kern.md) (Championpokal je Disziplin)
- Betrifft: [Trophäenzimmer](../systeme/trophaeenzimmer.md), [Wettbewerbe](../systeme/wettbewerbe.md)

## Kontext

Champion einer Disziplin wurde ein Drache nach drei beliebigen Siegen, auch in der Dorfliga. Das geschah oft im ersten
Jahr, überraschte im Spieltest und war leichter als ein Meistertitel. Gemessen in 12 Läufen zu 15 Jahren (je 6 mit
p 0,55 und 0,85, alles selbst geführt):

| Kriterium, immer derselbe Drache | Läufe mit Champion | erster Champion |
|---|---|---|
| drei Siege in einer Disziplin (bisher) | 12 | Jahr 1 |
| **drei Meisterschaften, gleich welche** | 12 | Jahr 3–8 |
| drei verschiedene Meisterschaften | 6 | Jahr 5–11 |
| je Wettkampfart ein Sieg | 5 | Jahr 5–12 |
| Siege in allen drei Ligen | 5 | Jahr 7–14 |

## Entscheidung

1. **Drei gewonnene Meisterschaften machen einen Drachen zum Champion,** gleich in welcher Disziplin und Liga, auch
   dreimal dieselbe (`CHAMPION_MEISTERSCHAFTEN`). Im Kampf zählt das Turnier, nicht der Ligapokal.
2. **Ein Titel je Drache,** ohne Disziplin: „Champion“. Er bleibt für immer.
3. **Die Preisverleihung sagt, wofür es ihn gibt:** eigener Erzählersatz, eigenes Festbild mit dem Drachen
   (`feste/champion-ehrung`) und die drei Meisterschaften mit Datum. Der Steckbrief zeigt ab der ersten Meisterschaft
   den Fortschritt (`championWeg`).

## Konsequenzen

- Spezialisten und Vielseitige haben beide eine Chance; der Titel braucht mehrere Jahre mit demselben Drachen.
- Vorhandene Stände: Alte Titel je Disziplin entfallen beim Laden, sofern der Drache die neue Regel nicht erfüllt
  (`mitHeutigenChampions` in `speichern.ts`, entfällt mit 1.0). Sein Lebensbuch bleibt, wie es war.
- Nicht gewählt: drei verschiedene Meisterschaften als zusätzlicher, seltener Titel.
