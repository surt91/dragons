# 0040 – Erfahrungsstufen und Laufbahn im Lebensbuch

- Status: angenommen (Entscheidung des Auftraggebers am 2026-12-04); Namen und Schwellen der Stufen sowie der Höchstwert sind abzunehmen
- Datum: 2026-12-04
- Ändert: `systeme/drachenleben.md` (Laufbahn und Erfahrung)
- Grundlage: [Taskliste Notizen 10](../taskliste-notes-10/b-texte.md), Task B6

## Kontext

Erfahrung (0–100 je Disziplin) hob den Basiswert um höchstens 8 %. Gemessen waren nach zwei bis drei Jahren in der
besten Disziplin etwa +5 %. Zu sehen war sie nur als Zahlenzeile im Steckbrief („Schau 12, Rennen 30 …“) und als
„Erfahrung +x“ im Ergebnisfenster. Der Spieler konnte nicht erkennen, ob ein Wert viel ist und was er bringt.

## Entscheidung

1. **Stufen mit Namen** je Disziplin als Tabelle im Kern (`ERFAHRUNGS_STUFEN`): Neuling, Geübt, Erfahren, Routiniert,
   Souverän (Auftraggeber 2026-12-04, vorher „Gestanden“). Die Wirkung bleibt stetig (`erfahrungsFaktor`); die Stufe benennt sie (`erfahrungsStufe`: Name, Wirkung in
   Prozent, Schwelle der nächsten Stufe).
2. **Eine Stelle für Erfahrung:** Starts, Training, Technik-Tage und Ausflüge geben Erfahrung über `mitErfahrung`. Erreicht
   ein Drache dabei eine neue Stufe, steht im Lebensbuch „Gilt jetzt als routiniert im Rennen.“ (Art `laufbahn`).
3. **Eigene Seite „Laufbahn“ im Steckbrief** (Auftraggeber 2026-12-04), zwischen Steckbrief und Lebensbuch: links das
   Training des Drachen mit Auswahl (wie im Fenster „Training“, ADR 0039) und den Attributen, die es hebt, gegen das
   Potenzial, darunter Techniken und Lehrauftrag; rechts die Erfahrung je Disziplin (`laufbahn`: Stufe, Wirkung, Starts,
   Siege; die rohe Zahl nur im Hinweis der Zeile), frühere Titel und die Wettbewerbe.
4. **Steckbrief und Lebensbuch:** Der Steckbrief zeigt, wer der Drache ist (Werte, Wesen, Bindung, Eigenheiten); die
   Zeilen zu Erfahrung und Techniken stehen jetzt auf der Laufbahn. Das Lebensbuch ist reine Chronik.
5. **Höchstwert 15 %** (Auftraggeber 2026-12-04, ohne eigene Probe): `ERFAHRUNG.bonus` steigt von 0,08 auf 0,15. Er gilt für
   eigene Drachen wie für Gegner (derselbe `erfahrungsFaktor`).

## Konsequenzen

- Erfahrung wird als Fortschritt sichtbar, ohne dass sich ihre Wirkung sprunghaft ändert. Ein erfahrener Drache gewinnt
  gegen einen gleich begabten Neuling deutlicher; weil die Gegner denselben Faktor tragen, verschiebt sich die Leiter
  der Ligen nur wenig. Die nächste Balancing-Runde misst es mit.
- Das Lebensbuch bekommt bis zu vier Einträge je Disziplin und Drache dazu.
- Das Ergebnisfenster meldet einen Aufstieg durch einen Start („Jetzt routiniert im Rennen“, `StartErgebnis.neueStufe`); Aufstiege aus Training, Technik-Tagen und Ausflügen stehen nur im Lebensbuch.
