# 0002 – Minispiele im Leistungskorridor, Coaches als Alternative

- Status: angenommen
- Datum: 2026-11-06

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
