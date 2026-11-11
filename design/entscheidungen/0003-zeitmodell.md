# 0003 – Zeitmodell: 24-Wochen-Jahr, ganzjährige Verpaarung

- Status: angenommen (Feinschliff im Prototyp vorbehalten), ergänzt durch [ADR 0007](0007-wenige-drachen-tiefe-bindung.md)
- Datum: 2026-11-06

## Kontext

Das [Konzept-Review](../reviews/2026-11-06-konzept-review.md) hat gezeigt, dass das bisherige Zeitmodell nicht aufgeht. Bis zum Erwachsenenalter vergingen 26–28 Wochen, verpaart wurde nur im Frühling, Wettbewerbe gab es nur im Sommer. Eine Generation hätte damit etwa zwei Spieljahre gedauert. Die Kernmotivation, das Ergebnis einer Verpaarung zu sehen (vor allem die F2-Aufspaltung), käme viel zu spät.

## Entscheidung

- Zeit vergeht rundenbasiert in **Spielwochen**; ein **Jahr hat 24 Wochen** (vier Jahreszeiten à 6 Wochen).
- **Lebensphasen halbiert**: Ei 1–2, Schlüpfling 2, Jungdrache 4, Halbstarker 6 Wochen. Zuchtreife ist nach etwa 14 Wochen erreicht.
- **Verpaaren und Starten ganzjährig.** Die Jahreszeiten setzen nur Schwerpunkte: Fruchtbarkeitsbonus im Frühling, große Turniere im Sommer, Märkte im Herbst, Hallenschauen im Winter.
- Zielwert: **45–90 Minuten echte Spielzeit pro Generation**. Versetzte Gelege sorgen für Ereignisse in fast jeder Woche.

Details: [Aufzucht](../systeme/aufzucht.md#lebensphasen), [Kalender](../systeme/wirtschaft-und-progression.md#zeit-und-kalender)

## Konsequenzen

- Positiv: kurze Rückmeldeschleifen; Rasse-Anerkennung (mindestens 3 Generationen) wird in einer vernünftigen Spielzeit erreichbar.
- Die Zahlen sind Startwerte und werden im Prototyp nachjustiert, besonders das Verhältnis zwischen Rundendauer und Anzahl der Drachen.
- Futter- und Trainingspläne sowie ein Wochenbericht sind nötig, damit die Runden trotz vieler Drachen kurz bleiben.

## Ergänzung (2026-11-07): weniger Drachen, längeres Leben

Mit [ADR 0007](0007-wenige-drachen-tiefe-bindung.md) ändern sich Teile dieser Entscheidung:

| Bisher | Neu |
|---|---|
| Zuchtreife nach etwa 14 Wochen | erwachsen nach etwa 14 Wochen, **zuchtreif nach einem Jahr** (24 Wochen) |
| Verpaaren ganzjährig, beliebig oft | weiterhin ganzjährig, aber **Legepause von 12 Wochen** nach jedem Gelege |
| „Alt“ ab 4–8 Jahren | „Alt“ ab **10–16 Jahren**, Lebensende etwa 14–22 Jahre |
| Zielwert 45–90 Minuten pro Generation | eine Generation dauert etwa ein Spieljahr (geschätzt 45–75 Minuten); das Lehrgen trägt den frühen Puzzle-Einstieg |
| Versetzte Gelege sorgen für Ereignisse in fast jeder Woche | Ereignisse kommen aus dem Drachenleben (Briefe, Ausflüge, Wettbewerbe, Eigenheiten) |

Unverändert gelten das 24-Wochen-Jahr, die Jahreszeiten als Schwerpunkte und die Jugendphasen.

## Ergänzung 2026-11-11 (nach der Konzept-Überarbeitung)

Ergänzt durch [ADR 0013](0013-zeit-im-fluss-saisonkalender-und-halte.md):

- **Die Woche ist nicht mehr die Zugeinheit.** Der Spieler drückt „Weiter“, und die Zeit läuft bis zum nächsten Halt; der Einzelschritt um eine Woche bleibt. Ein gebündelter Brief ersetzt den Wochenbericht.
- **Saisonkalender:** acht Festtage je Jahr statt vieler einzelner Veranstaltungen, mit der Meisterschaft jeder Liga im Sommer (Startwerte).
- **Zuwendung je Jahreszeit** statt Tagewerken je Woche, dazu wenige besondere Tage.
- **Unverändert:** das 24-Wochen-Jahr, die Lebensphasen, alle Wochenwerte und die ganzjährige Verpaarung. Die Lebensdauer in Spieljahren bleibt vorerst; wie viele echte Stunden ein Spieljahr dauert, wird nach dem Umbau gemessen.
