# Kern – Regeln

Der Kern ist deterministisch: gleicher Stand und gleiche Eingaben ergeben denselben neuen Stand.

1. **Aktionen sind reine Funktionen** `aktion(stand, …) → neuer Stand`. Kein DOM, kein `Date`, kein `Math.random`.
2. **Prüfen und Tun gehören zusammen.** Jede Aktion hat ein `pruefeX(…) → Grund | null`; die Aktion ruft es auf und wirft `Spielfehler`. Keine zweite Kopie der Prüfung.
3. **Fallunterscheidungen über eine Aufzählung** stehen als `Record<Aufzählung, …>` in `src/spiel/daten/` oder als `switch` mit `never`-Prüfung. Nie `x === 'a' ? … : …`, das neue Werte still in den anderen Zweig schickt. Tabellen über Aufzählungen sind vollständig, nicht `Partial`. Sie werden mit `satisfies` geprüft, nicht mit `as` zurechtgebogen.
4. **Zahlen und Kataloge liegen in `src/spiel/daten/`.** Abhängigkeiten zeigen nur nach unten: Daten → Grundlagen → Fachmodule → Wochenlauf. Keine Zyklen.
5. **Spielstand:** Jede Änderung an der gespeicherten Form erhöht die Version. Ausnahme: Neue Aufzählungswerte und optionale Felder, deren Fehlen eine festgelegte Bedeutung hat, brauchen keinen Versionssprung. Eine Migration arbeitet auf rohem JSON mit eigenen, eingefrorenen Konstanten und ruft keinen heutigen Code auf. Zu jeder Version liegt ein eingefrorener Stand als Testdatei. Felder, die mit einer Aufzählung wachsen, werden beim Laden aufgefüllt. Auch gespeicherte IDs gehören zur Form: Ihr Aufbau ändert sich nur mit einer Migration. Auch gespeicherte Zahlenbereiche und -bedeutungen gehören zur Form: Ändert sich ihre Skala oder Bedeutung, braucht es eine Migration.
6. **Was sich ableiten lässt, wird nicht gespeichert.** Jede neue Liste im Stand bekommt eine Regel zum Kappen oder Archivieren.
7. **Zufall:** Ein neues System im Wochenlauf bekommt einen eigenen, benannten Zufallsstrom und teilt keinen bestehenden.
8. **Keine Logik auf Texten oder zerlegten IDs.** Die Bedeutung steht in einem Feld, der Text wird daraus abgeleitet.
9. **Tests prüfen Regeln:** Invarianten und Spannen über mehrere Seeds, nicht das genaue Ergebnis eines Seeds.
10. **Nach außen gilt nur der Index.** App und Werkzeuge importieren nichts aus tieferen Dateien. Die README beschreibt Abläufe und Invarianten; Änderungsgeschichte gehört in git und die ADRs.
11. **Was ein Schwierigkeitsgrad oder die Gründung verstellt, wird über `stellwerte.ts` bzw. die Datentabellen gelesen:** Preise, Startgold, Gründungspunkte und Gegnerwerte nie hart im Code. Eine neue Ausgabe läuft über `preisNachGrad`.
12. **Abwesenheit und Schonung über eine Abfrage:** Jede Stelle, an der ein Drache handelt, startet oder gewählt werden kann, fragt `abwesenheitsGrund` (`unterwegs.ts`) bzw. `schonungsGrund`/`einsatzGrund`, nie einen eigenen Vergleich.
13. **Simulierter Spieler:** Ein neuer Zustand, der `weiter` sperrt (laufender Ausflug, Folgeszene …), wird auch im simulierten Spieler zu Ende gespielt; neue Eintragsarten behandelt er per `switch` mit `never`.
14. **Figuren und Figurentexte:** Jede neue Figur (Personal, Rivale, Halter, Auftraggeber, Deck-Anfrager, Besuchsgast, Brief-Absender, Abenteuer-Sprecher) bekommt zuerst einen Steckbrief in `design/figuren/<id>.json` (`packages/app/test/figuren.test.ts` prüft die Vollständigkeit). Neue oder geänderte Briefe, Vorstellungen und Dialoge orientieren sich am jeweiligen Steckbrief (`sprache`) und an `design/oberflaeche/texte-und-hilfen.md`.
