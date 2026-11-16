# App – Regeln

1. **Regeln rechnet der Kern.** Sperrgründe, Sichtbarkeit und Preise kommen aus Kern-Abfragen (`pruefe…`, `sichtbareInfo`). Komponenten rechnen nichts nach.
2. **Der Spielstand ändert sich nur über eine Kern-Aktion**, die der Store ausführt. Nie direkt.
3. **Fehler bleiben sichtbar.** Ein `Spielfehler` wird dem Spieler gemeldet; jeder andere Fehler landet zusätzlich in der Konsole.
4. **Räume sind Daten plus eine reine Funktion** vom Stand zur Szene. Was nur einen Raum betrifft, steht in seiner Definition, nicht in `App.svelte` oder der Bühne.
5. **Jede Fenster- und Raumart und jedes Minispiel ist an einer Stelle registriert**, die der Compiler auf Vollständigkeit prüft (Minispiele: `minispiele/laden.ts`).
6. **Erklärungen stehen nur im Katalog**, Zahlen und Plurale laufen über die Text-Hilfen. Keine Erklärtexte im Fenster. Ausnahme: Ein Minispiel sagt selbst, was die Hände tun (Tasten, Halten, Loslassen) und was gerade geschehen ist. Warum etwas zählt und wie es gewertet wird, steht im Katalog.
7. **Farben, Abstände und Schriften kommen aus den Stilvariablen.** Neue Farbwerte nur als Variable. Wiederkehrendes Markup wird ein Baustein.
8. **Prüfwerkzeuge greifen über `data-…`-Haken oder Rollen zu**, nicht über Stilklassen.
9. **Was nur der Entwicklung dient** (Editor, Vorführstände, Entwicklerseite), wird nachgeladen und bleibt aus dem Store heraus.
10. **Platzhalter sind als solche erkennbar** und stehen in `design/beobachtungen/raeume-und-bilder.md`. Sie werden gelöscht, sobald das Bild da ist.
11. **Browser-Prüfungen sind Abschlussprüfungen.** Während der Arbeit nur gezielte Läufe (einzelne Tests: `npx playwright test <datei> -g <name>` im Paket, `AUFNAHMEN=1` für Fotos). Die Abschlussprüfung (Build, Durchspieltest, Oberflächenprüfung mit Kontrast; Playwright-Tests in `pruefung/`, Chromium) dauert Minuten und läuft einmal am Ende, im Hintergrund und nach Möglichkeit auf dem Rechenserver: `werkzeuge/abschluss.sh` (am letzten Commit, auf dem Rechenserver, sonst lokal). Firefox nur als Kontrolle am Ende einer Roadmap-Phase (`--firefox`); WebKit nie. Gewartet wird auf `data-…`-Haken und Zustände, nie auf feste Zeiten oder gegen die Uhr. Bilder nur zum Ansehen (alle Räume, Demo, Vergleichsbögen) entstehen nur auf Anforderung des Auftraggebers; was eine Prüfung braucht, darf entstehen. (vom Auftraggeber entschieden, 2026-11-15; Schalter `--mit-aufnahmen` bzw. `--nur raeume,demo`)
12. **Fallunterscheidungen über eine Aufzählung enden mit einer `never`-Prüfung**, wie im Kern. Auch „ist es dieser Wert, sonst …“ über eine Aufzählung ist eine Fallunterscheidung. Tabellen je Aufzählungswert sind mit `satisfies Record<…>` vollständig.
13. **Keine allgemeinen Klassennamen in Komponenten** (`.leiste`, `.beschriftung` …). Globale Klassen sind Bausteine und heißen so, dass sie keine Komponente versehentlich trifft.
