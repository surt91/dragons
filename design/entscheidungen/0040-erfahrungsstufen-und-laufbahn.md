# 0040 – Erfahrungsstufen und Laufbahn im Lebensbuch

- Status: angenommen (Entscheidung des Auftraggebers am 2026-12-04); Namen und Schwellen der Stufen sowie der Höchstwert sind abzunehmen
- Datum: 2026-12-04
- Ändert: `systeme/drachenleben.md` (Laufbahn und Erfahrung)
- Grundlage: [Taskliste Notizen 10](../taskliste-notes-10.md), Task B6

## Kontext

Erfahrung (0–100 je Disziplin) hob den Basiswert um höchstens 8 %. Gemessen waren nach zwei bis drei Jahren in der
besten Disziplin etwa +5 %. Zu sehen war sie nur als Zahlenzeile im Steckbrief („Schau 12, Rennen 30 …“) und als
„Erfahrung +x“ im Ergebnisfenster. Der Spieler konnte nicht erkennen, ob ein Wert viel ist und was er bringt.

## Entscheidung

1. **Stufen mit Namen** je Disziplin als Tabelle im Kern (`ERFAHRUNGS_STUFEN`): Neuling, Geübt, Erfahren, Routiniert,
   Gestanden. Die Wirkung bleibt stetig (`erfahrungsFaktor`); die Stufe benennt sie (`erfahrungsStufe`: Name, Wirkung in
   Prozent, Schwelle der nächsten Stufe).
2. **Eine Stelle für Erfahrung:** Starts, Training, Technik-Tage und Ausflüge geben Erfahrung über `mitErfahrung`. Erreicht
   ein Drache dabei eine neue Stufe, steht im Lebensbuch „Gilt jetzt als routiniert im Rennen.“ (Art `laufbahn`).
3. **Lebensbuch:** Oben steht die Laufbahn (`laufbahn`): je Disziplin Stufe, Wirkung, Starts und Siege. Die rohe Zahl
   steht nur im Hinweis der Zeile.
4. **Steckbrief:** Die Erfahrung steht als Stufe („Schau erfahren, Rennen geübt“), Neulinge fallen weg.
5. **Höchstwert:** bleibt vorerst bei 8 %. Angehoben (etwa auf 12–15 %) wird er erst nach einer Langzeit-Probe.

## Konsequenzen

- Erfahrung wird als Fortschritt sichtbar, ohne dass sich ihre Wirkung sprunghaft ändert; die Balance bleibt bis zur
  Probe unverändert.
- Das Lebensbuch bekommt bis zu vier Einträge je Disziplin und Drache dazu.
- Das Ergebnisfenster meldet einen Aufstieg durch einen Start („Jetzt routiniert im Rennen“, `StartErgebnis.neueStufe`); Aufstiege aus Training, Technik-Tagen und Ausflügen stehen nur im Lebensbuch.
