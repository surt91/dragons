# Stand der Arbeit

Zuerst lesen, wenn eine Sitzung neu einsteigt. Kurz halten: nur, was gerade läuft, was als Nächstes kommt und was beim Auftraggeber liegt. Alles andere steht in [Roadmap](roadmap.md), [Beobachtungen](beobachtungen/README.md) und den ADRs. Nach jedem abgeschlossenen Abschnitt aktualisieren; Erledigtes löschen, nicht sammeln.

Stand: 2026-11-15, nachts. `main` ist gepusht: Browser-Prüfungen laufen über Playwright (169 Tests, ohne Befund), Fenster und Rücknavigation sind für neue Räume vorbereitet.

## Läuft gerade

- Zweig `trainingsplatz-kern` (fertig, noch nicht in `main`: ohne den App-Teil stünden die Anlagen ohne Raum und Bild am Bautisch) und darauf `trainingsplatz-app`: Raum, Bautisch, Coaches am Platz, Lehrauftrag, Übungslauf, mit Platzhaltern.
- Zweig `kontextverlust`: Erholung der Darstellung nach verlorenem Grafikkontext.
- Zweig `trophaeenzimmer-kern` (fertig, baut auf `trainingsplatz-kern`, ADR 0023): kommt nach dem Trainingsplatz in `main`; danach der App-Teil (Raum hinter der Tür im Kontor; das Pokalschrank-Fenster zeigt dann gemalte Trophäen; Text des Bindungsmoments an der Wand sichern).

Arbeitsweise für Zweige: je Agent ein eigener Worktree (`.claude/worktrees/`) mit eigenem Zweig; sie mergen und pushen nicht selbst. Zusammenführen: Zweig für Zweig nach `main` mergen (die Dateien in `design/beobachtungen/` haben einen union-Merge; danach auf doppelte Zeilen sehen), dann Tests, Typprüfung und `werkzeuge/abschluss.sh`, dann pushen (Regel in der [`CLAUDE.md`](../CLAUDE.md)). Fertige Worktrees und Zweige danach entfernen.

## Als Nächstes, in dieser Reihenfolge

1. **Trainingsplatz und weitere Techniken** (Zuschnitt „Mittel“, vom Auftraggeber am 2026-11-15 entschieden; ADR entsteht im Zweig `trainingsplatz-kern`): nach dem Kern der App-Teil (Raum als Panorama mit Platzhalter, Bautisch, Übersicht, Übungslauf- und Technikfenster, Coaches am Platz), dann die Bilder. Vorläufige Wahlen des Kerns dem Auftraggeber zur Abnahme vorlegen.
2. **Leistung messen und verbessern** (Auftrag vom 2026-11-16: planen und nach eigenem Ermessen durchführen): erst Profile, dann ändern. Wiederholbare Profilläufe unter `werkzeuge/` (CPU-Profil und Trace im Browser über Playwright/DevTools-Protokoll, mit gedrosseltem Prozessor und mit Software-Rendering; `node --cpu-prof` für Kern-Tests und Langzeit-Probe; Bundle und Ladefolge; Grafikspeicher aus Texturen und Puffern). Ergebnis als Rangliste mit Datei, Anteil und Gewinn; eindeutige Fälle beheben und nachmessen, alles mit Wirkung auf Aussehen oder Spielgefühl vorlegen. Anlass: 3–8 s Wartezeit je Klick mit Software-Rendering, rund 450 MB Grafikspeicher je Browser. Start, wenn die Zweige an Darstellung und Minispielen gemergt sind.
3. **Erholung nach verlorenem Grafikkontext:** Die Darstellung behandelt `webglcontextlost` nicht, Bilder bleiben auf „wird gemalt …“ stehen ([Technik und Pflege](beobachtungen/technik-und-pflege.md)).
4. **Kampf** als vierte Disziplin, direkt gewertet. Die gemeinsame Hülle der Minispiele steht (`Minispielrahmen`, `Spielbuehne`). Modus (Einzelkampf, Turnierbaum) und Verletzungen werden dann mit dem Auftraggeber entschieden ([Wettbewerbe](systeme/wettbewerbe.md)).
5. **Abenteuer im vollen Umfang**, in drei Teilen: Trophäenzimmer; Abenteuerbuch, Schatzsuchen und Karte; Werkbank und Expeditionen ([Abenteuer](systeme/abenteuer.md)). Das Trophäenzimmer hängt nicht am Kampf und kann vorgezogen werden.
6. Rivalen, Markt und Aufträge, Schlag und Rasse, Spielstart mit Schwierigkeitsgraden ([Roadmap](roadmap.md), Phase 5).

## Liegt beim Auftraggeber

- **Spieltest der neuen Wertung**, vor allem Zielschießen (Abstimmung), dazu Rennen, Schau, Kiefergelenk (Gähnen), Ladebildschirm. Danach Stellwerte nachziehen (`daten/minispiele.ts`, ADR 0021).
- **CI:** Der Job `browser` fährt jetzt nur den Rauchtest (`@rauch`, Ziel rund fünf Minuten; vorher der gekürzte Durchspieltest, rund 21 Minuten). Nach dem nächsten Push auf `main` Dauer und Ergebnis ansehen. Von hier aus nicht einsehbar (kein `gh`).
- **Abnahme:** neue Bilder (`packages/app/screenshots/platzhalter-abnahme/`: Richter, Pokale, Aushang, Schreiberin, Schießmeister); Größe des Drachen im Zielschießen nach dem Entzerren (`screenshots/zielschiessen-drache/`); vorläufige Wahlen zum Trainingsplatz (ADR 0022) und zum Trophäenzimmer (ADR 0023; offen u. a. Drachenhorn, Farbschlag, Tausch am Ehrenplatz).
- Freiwillig: Repo öffentlich stellen und Pages-Quelle „GitHub Actions“; Dependabot.

## Arbeitsweise, die nicht in den Regeln steht

- Größere Arbeit geht an Unteragenten, parallel in eigenen Worktrees mit eigenem Zweig; die Hauptsitzung prüft (Tests, Typprüfung, gezielte Bilder), führt zusammen, pusht und berichtet.
- Der Rechenserver ist nicht immer an: [Skill `rechenserver`](../.claude/skills/rechenserver/SKILL.md). Auf ihm bleibt unter `/tmp/drachen/` nichts liegen, was nicht mehr gebraucht wird (das Verzeichnis liegt im Arbeitsspeicher).
- Bilder nur zum Ansehen entstehen nur auf Anforderung des Auftraggebers.
