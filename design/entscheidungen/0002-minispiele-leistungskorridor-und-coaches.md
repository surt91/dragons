# 0002 – Minispiele im Leistungskorridor, Coaches als Alternative

- Status: angenommen; für Rennen und Zielschießen ersetzt durch [ADR 0021](0021-anschauliche-wertung.md) (dort gilt das Ergebnis des Minispiels direkt), für die Schau weiter gültig
- Datum: 2026-11-06
- Geändert durch: [ADR 0021](0021-anschauliche-wertung.md), [ADR 0046](0046-kein-zweiter-versuch.md) – was dort entschieden ist, gilt vor diesem ADR

## Kontext

Wettbewerbe sollen erlebbar sein, aber Zucht und Aufzucht müssen das Ergebnis bestimmen. Ein geschickter Spieler darf mit einem hässlichen Drachen keine Schau gewinnen, und ein wirklich herausragender Drache darf durch ein verpatztes Minispiel nicht auf dem letzten Platz landen. Gleichzeitig sollen Spieler, die nicht jedes Minispiel selbst spielen möchten, eine Alternative haben.

## Entscheidung

- Standardmäßig wird jeder Wettbewerbsstart über ein **Minispiel** ausgetragen.
- Das Ergebnis liegt immer in einem **Leistungskorridor** um einen Basiswert, der sich allein aus dem Drachen berechnet. Das Minispiel bestimmt nur die Position im Korridor (`p ∈ [0, 1]`).
- Das Minispiel misst die Ausführungsqualität **relativ zum eigenen Drachen**.
- Wer einen **Coach** für die Disziplin angestellt hat, kann pro Start wählen: selbst spielen oder automatisch auflösen lassen. Der Skill des Coaches bestimmt die Verteilung von `p`.

Details: [Wettbewerbe](../systeme/wettbewerbe.md)

## Konsequenzen

- Positiv: Die Zucht bleibt der entscheidende Faktor; Minispiele machen trotzdem Spaß und belohnen Können.
- Positiv: Klare technische Schnittstelle – Minispiele liefern nur `p`, lassen sich isoliert entwickeln und durch Coaches ersetzen.
- Coaches werden zu einem wertvollen Komfort- und Fortschrittselement.
- Bei vielen Starts pro Saison drohte Minispiel-Ermüdung; gelöst durch die Ergänzung unten (Stallbursche, Nennungslimit).
- Die Korridorbreiten müssen pro Disziplin sorgfältig ausbalanciert werden.

## Ergänzung 2026-11-06 (nach dem Konzept-Review)

- **Stallbursche ab Spielbeginn**: Ein günstiger Einsteiger-Coach (Skill 0, `p̄ ≈ 0,30`) ist von Anfang an da und kann alle Disziplinen automatisch auflösen. Automatische Auflösung braucht damit weiterhin Personal, wie oben entschieden; niemand muss aber jeden Start selbst spielen.
- **Nennungslimit**: höchstens drei Starts pro Veranstaltung und Gestüt.
- **Assistenzmodus** (Barrierefreiheit): In den Einstellungen lässt sich `p` fest auf 0,5 setzen, ohne Coach-Kosten. Das entspricht einem durchschnittlichen Spieler und ist damit neutral fürs Balancing.
- Präzisierte Garantie, Zielwerte für `p` und die Kampf-Schnittstelle: siehe [Wettbewerbe](../systeme/wettbewerbe.md).

## Ergänzung 2026-11-11 (nach der Konzept-Überarbeitung)

Ergänzt durch [ADR 0014](0014-ein-selbst-gefuehrter-start-je-veranstaltung.md):

- **Statt „jeder Start ein Minispiel“:** Je Veranstaltung (Festtag) führt der Züchter höchstens einen Drachen selbst, mit Minispiel oder Assistenzmodus; nur dieser Start stärkt die Bindung. Alle weiteren Starts führt das Personal.
- **Personal lohnt sich ab dem zweiten Starter:** Stallbursche mit Erwartungswert 0,40 statt 0,30, Coaches mit 0,40 + 0,05 je Skill-Punkt (Startwerte).
- **Unverändert:** Leistungskorridor, Garantie, Zielwerte für `p`, Nennungslimit von drei Starts je Veranstaltung und der Assistenzmodus mit `p = 0,5`.

## Ergänzung 2026-11-15: ersetzt für Rennen und Zielschießen

[ADR 0021](0021-anschauliche-wertung.md): Im Rennen ist die Zeit des Minispiels die Wertung, im Zielschießen sind es die Punkte. Gegner, Personal und Assistenzmodus bekommen ihr Ergebnis aus simulierten Bezugsläufen ihres Drachen; der Coach-Skill bestimmt weiter ihre Führungsgüte p. Die Schau behält den Korridor, jetzt ± 12 %.
