# Drachenleben und Abenteuer

Bindung, Techniken, Halter, Lebenslauf und Abschied, Ausflüge und die Vorbereitung der Abenteuer, Trophäen. Konzept: [Drachenleben](../systeme/drachenleben.md), [Abenteuer](../systeme/abenteuer.md), [Trophäenzimmer](../systeme/trophaeenzimmer.md). Regeln und Status: [README](README.md).

## Bindung, Halter und Lebenslauf

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| Tiere bei Haltern entwickeln ihre Attribute nicht weiter; es gibt kein Zurückholen, und verabschiedete Halter-Tiere kommen nicht in die Ahnengalerie | Kern-Bericht Block 2 | beobachten | – |
| „Höchstens vier aktive Techniken“ zählt begonnene mit; Reiten verlangt „Verbunden“, ein erwachsenes Tier und Flugfähigkeit | Kern-Bericht Block 3 | beobachten | – |
| Drachen, die beim Laden eines alten Spielstands schon „Verbunden“ sind, bekommen keinen nachträglichen Bindungsmoment | Kern-Bericht Block 3 | beobachten | – |
| Gründer sind nach etwa neun Wochen „Verbunden“, weil ihre Startbindung (30–42) im Code steht | Zahlen-Abstimmung | beobachten | umgesetzt (510a425, ba9f817); Startbindung 20–22 in den Daten; „Verbunden“ nach 13–14 Wochen, das Seelenband nach etwa 65 Wochen und nur in 8 von 12 Läufen |
| Lange Drachenleben: Abschiede werden selten (in 30 Jahren höchstens die Gründer); Veteranen bleiben bis zum 16. Jahr im Wettbewerb | Auftraggeber 2026-11-13, Langzeit-Probe | beobachten | im Spieltest prüfen, ob der Abschied als Moment noch vorkommt und ob Nachzucht gegen alte Champions lohnt |

## Trophäen

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| Trophäen: Plakette mit der Anzahl auf der Bühne sehr klein; der Schrank für nicht ausgestellte Stücke fehlt | Spieltest 2026-11-13 | offen | bis 1.0; Formen je Disziplin und Liga sind gezeichnet (`9a175d5`, `3d730ea`); prüfen, ob man ohne Hinweis versteht, dass ein Klick ein Stück ins Regal stellt; Trophäenzimmer für Phase 5 im Ideen-Pool ([Spieltest-Befunde](../reviews/2026-11-13-spieltest-befunde.md#trophäen-und-hort)) |

## Abenteuer und Lebensbuch

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| Gerüchte und Gegenstände sind vorbereitet (`stand.ausfluege.geruechte`, `.gegenstaende`), aber ohne Katalog: `GeruechtId` und `GegenstandId` sind noch `string` | [Abenteuer](../systeme/abenteuer.md#was-der-kern-schon-kann) | offen | mit der Probe-Schatzsuche zu Aufzählungen machen; ein Test prüft dann die IDs in Voraussetzungen |
| Wahlen mit unerfüllten Voraussetzungen (`AusflugSzene.wahl[].moeglich`) zeigt die App noch nicht eigens an; heute hat keine Szene Voraussetzungen | Abenteuer, Kern | offen | mit der Probe-Schatzsuche entscheiden: ausgegraut mit Hinweis oder verborgen |
| Szenen, die vor Version 6 erlebt wurden, haben keine bekannte Wahl (`ErlebteSzene.gewaehlt` leer) | Migration `vonVersion5` | beobachten | – |
| `ErlebteSzene.ersterDrache` ist eine Drachen-ID; das Buch braucht später den Namen | Abenteuer, Kern | beobachten | bei der Archivform für Tiere außerhalb des Gestüts (Code-Review F14) Name und ID erhalten |
| Lebensbuch: „Bestzeit“ und „Höchstnote“ je Disziplin wären ein schöner Nebeneffekt; heute nennt nur der erste Start das Ergebnis | Auftrag 2026-11-15 | offen | aus den Ergebnissen ableiten (nicht speichern), im Steckbrief zeigen |
