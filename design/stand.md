# Stand der Arbeit

Zuerst lesen, wenn eine Sitzung neu einsteigt. Kurz halten: nur, was gerade läuft, was als Nächstes kommt und was beim Auftraggeber liegt. Alles andere steht in [Roadmap](roadmap.md), [Beobachtungen](beobachtungen/README.md) und den ADRs. Nach jedem abgeschlossenen Abschnitt aktualisieren; Erledigtes löschen, nicht sammeln.

Stand: 2026-11-15, nachts. `main` ist gepusht: Browser-Prüfungen laufen über Playwright (169 Tests, ohne Befund), Fenster und Rücknavigation sind für neue Räume vorbereitet.

## Läuft gerade

- Zweig `minispiel-huelle`: gemeinsame Hülle der Minispiele, danach größere Spielfläche (Wunsch des Auftraggebers; Vorher-Nachher-Bilder unter `packages/app/screenshots/minispiel-groesse/`).
- Zweige `trainingsplatz-kern` (Kern und Design) und `trainingsplatz-app` (App-Teil, enthält den Kern-Zweig).

Arbeitsweise für Zweige: je Agent ein eigener Worktree (`.claude/worktrees/`) mit eigenem Zweig; sie mergen und pushen nicht selbst. Zusammenführen: Zweig für Zweig nach `main` mergen (die Dateien in `design/beobachtungen/` haben einen union-Merge; danach auf doppelte Zeilen sehen), dann Tests, Typprüfung und `werkzeuge/abschluss.sh`, dann pushen (Regel in der [`CLAUDE.md`](../CLAUDE.md)). Fertige Worktrees und Zweige danach entfernen.

## Als Nächstes, in dieser Reihenfolge

1. **Trainingsplatz und weitere Techniken** ([ADR 0022](entscheidungen/0022-trainingsplatz-und-meistertechniken.md)): Kern im Zweig `trainingsplatz-kern`, App-Teil im Zweig `trainingsplatz-app` (darauf aufgebaut, `main` mit Minispiel-Hülle hineingeführt): Raum als Panorama mit Platzhaltern, Übersicht, Bautisch, Lehrauftrag, Übungslauf, Technikfenster, Coaches am Platz; Vorführstand `?demo=trainingsplatz`. Beide zusammen nach `main` führen (nicht den Kern allein: die Anlagen erschienen sonst am Bautisch ohne Raum). Danach die Bilder malen (Liste in [Räume und Bilder](beobachtungen/raeume-und-bilder.md#platzhalter-und-fehlende-bilder)). Vorläufige Wahlen des Kerns und des App-Teils dem Auftraggeber zur Abnahme vorlegen.
2. **Kleines zum Zielschießen:** gemalter Pokal und Aushang (Bildserver), dritter Aushang in der Stadt.
3. **Erholung nach verlorenem Grafikkontext:** Die Darstellung behandelt `webglcontextlost` nicht, Bilder bleiben auf „wird gemalt …“ stehen ([Technik und Pflege](beobachtungen/technik-und-pflege.md)).
4. **Kampf** als vierte Disziplin, direkt gewertet. Vorher die Hülle der Minispiele als gemeinsamer Baustein. Modus (Einzelkampf, Turnierbaum) und Verletzungen werden dann mit dem Auftraggeber entschieden ([Wettbewerbe](systeme/wettbewerbe.md)).
5. **Abenteuer im vollen Umfang**, in drei Teilen: Trophäenzimmer; Abenteuerbuch, Schatzsuchen und Karte; Werkbank und Expeditionen ([Abenteuer](systeme/abenteuer.md)). Das Trophäenzimmer hängt nicht am Kampf und kann vorgezogen werden.
6. Rivalen, Markt und Aufträge, Schlag und Rasse, Spielstart mit Schwierigkeitsgraden ([Roadmap](roadmap.md), Phase 5).

## Liegt beim Auftraggeber

- **Spieltest der neuen Wertung**, vor allem Zielschießen (Abstimmung), dazu Rennen, Schau, Kiefergelenk (Gähnen), Ladebildschirm. Danach Stellwerte nachziehen (`daten/minispiele.ts`, ADR 0021).
- **CI:** Der neue Job `browser` (Playwright, gekürzter Durchspieltest, nur nach Pushes auf `main`) ist auf GitHub noch nie gelaufen; das Ergebnis des ersten Laufs ansehen. Von hier aus nicht einsehbar (kein `gh`).
- **Abnahme der größeren Minispiel-Fläche** und der vorläufigen Wahlen zum Trainingsplatz, sobald die Zweige fertig sind.
- Freiwillig: Repo öffentlich stellen und Pages-Quelle „GitHub Actions“; Dependabot.

## Arbeitsweise, die nicht in den Regeln steht

- Größere Arbeit geht an Unteragenten, parallel in eigenen Worktrees mit eigenem Zweig; die Hauptsitzung prüft (Tests, Typprüfung, gezielte Bilder), führt zusammen, pusht und berichtet.
- Der Rechenserver ist nicht immer an: [Skill `rechenserver`](../.claude/skills/rechenserver/SKILL.md). Auf ihm bleibt unter `/tmp/drachen/` nichts liegen, was nicht mehr gebraucht wird (das Verzeichnis liegt im Arbeitsspeicher).
- Bilder nur zum Ansehen entstehen nur auf Anforderung des Auftraggebers.
