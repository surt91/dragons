# 0065 – Smartphones im Querformat

- Status: vorgeschlagen (Zweig `post-1.0/telefon`, vom Auftraggeber abzunehmen)
- Datum: 2026-12-28
- Betrifft: [Roadmap, nach 1.0](../roadmap.md#nach-10); baut auf [ADR 0064](0064-tablets-im-querformat.md) auf

## Kontext

Quer hat ein Smartphone genug Breite, aber nur 330 bis 410 px Höhe. Leiste, Fensterkopf und Fensterfuß liegen übereinander und brauchten davon fast alles: Im Median blieben 50 px zum Lesen.

## Entscheidung

1. **Kleinste geprüfte Fläche: 667 × 331** (sichtbar im Browser), nur Querformat. Das Hochformat ist ein eigener, späterer Schritt; dort bittet ein Hinweis, das Gerät zu drehen.
2. **Was übereinander lag, liegt nebeneinander.** Die Leiste wird zu zwei Spalten: links die Orte, rechts Stand und „Weiter“. Dazwischen hat die Bühne die volle Höhe.
3. **Fenster decken Bühne und Orte ab**, die rechte Spalte bleibt frei. Kopf und Fuß sind je eine Zeile. Fußknöpfe, die nur schließen (`wie-kreuz`), entfallen: Das Kreuz tut dasselbe.
4. **Minispiele:** Die Steuerung steht rechts neben dem Bild unter dem Daumen. Zu zweit hat jeder sein Steuerkreuz auf seiner Seite. „Aufgeben“ liegt nur noch im Kreuz, Pause und Spickzettel zeigen nur ihr Zeichen (der Name bleibt für Vorleser).
5. **Schrift im gezeichneten Bild:** Kleine Schilder wachsen auf dem Telefon mit (`lesbareGroesse`, `minispiele/schrift.ts`).
6. **Eine Abfrage:** `(hover: none) and (pointer: coarse) and (max-height: 500px)`. Gemeinsames steht in `stil/telefon.css`, was nur ein Fenster oder Spiel betrifft, am Ende seiner Stile. Für Maus und Tablet ändert sich nichts.
7. **Vom Startbildschirm** startet das Spiel ohne Adressleiste und quer (`public/app.webmanifest`). iPhones beachten die Lage nicht.

## Folgen

- Tests: `pruefung/oberflaeche-telefon.pw.ts` (Leiste in vier Größen, Fenster jeder Bauart, jedes Minispiel mit Leinwand, Lehrjahr, Manifest).
- Ein neues Fenster braucht einen Blick bei 667 × 331. Ein Fußknopf, der nur schließt, bekommt `wie-kreuz`.
- Angesehen wurden alle Fensterarten bei 667 × 331, nur in Chromium. Was ein echtes Gerät zeigen muss, steht in den [Beobachtungen](../beobachtungen/oberflaeche-und-texte.md#smartphone).
