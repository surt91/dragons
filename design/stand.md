# Stand der Arbeit

Zuerst lesen, wenn eine Sitzung neu einsteigt. Kurz halten: nur, was gerade läuft, was als Nächstes kommt und was beim Auftraggeber liegt. Alles andere steht in [Roadmap](roadmap.md), [Beobachtungen](beobachtungen/README.md) und den ADRs. Nach jedem abgeschlossenen Abschnitt aktualisieren; Erledigtes löschen, nicht sammeln.

Stand: 2026-11-15, spätabends. `main` ist gepusht; die Abschlussprüfung ist ohne Befund (nur die drei erwarteten).

## Läuft gerade

Zweig `playwright` (eigener Worktree): Umstieg der Browser-Prüfungen, siehe Punkt 1 unten. Sonst nichts.

Arbeitsweise für Zweige: je Agent ein eigener Worktree (`.claude/worktrees/`) mit eigenem Zweig; sie mergen und pushen nicht selbst. Zusammenführen: Zweig für Zweig nach `main` mergen (die Dateien in `design/beobachtungen/` haben einen union-Merge), dann Tests, Typprüfung und `werkzeuge/abschluss.sh`, dann pushen (Regel in der [`CLAUDE.md`](../CLAUDE.md)). Fertige Worktrees und Zweige danach entfernen.

## Als Nächstes, in dieser Reihenfolge

1. **Umstieg der Browser-Prüfungen auf Playwright:** umgesetzt im Zweig `playwright` (Tests in `packages/app/pruefung/`, `abschluss.sh` fährt sie, CI-Job `browser` nur auf `main`); zusammenführen, danach den CI-Job beobachten. Offen aus dem Firefox-Lauf: zwei Befunde in [Technik und Pflege](beobachtungen/technik-und-pflege.md#prüfungen-und-ci).
2. **Kleines zum Zielschießen:** gemalter Pokal und Aushang (Bildserver), dritter Aushang in der Stadt.
3. **Trainingsplatz und weitere Techniken** ([ADR 0022](entscheidungen/0022-trainingsplatz-und-meistertechniken.md)): Kern im Zweig `trainingsplatz-kern` fertig (Anlagen, Übungslauf, Lehrauftrag, vier Meistertechniken, Mentor); es fehlen App und Bilder (Arbeitsliste in [Technik und Pflege](beobachtungen/technik-und-pflege.md)). Nicht ohne den App-Teil pushen: Die Anlagen erscheinen sonst am Bautisch ohne Raum.
4. **Kampf** als vierte Disziplin, direkt gewertet. Vorher die Hülle der Minispiele als gemeinsamer Baustein. Modus (Einzelkampf, Turnierbaum) und Verletzungen werden dann mit dem Auftraggeber entschieden ([Wettbewerbe](systeme/wettbewerbe.md)).
5. **Abenteuer im vollen Umfang**, in drei Teilen: Trophäenzimmer; Abenteuerbuch, Schatzsuchen und Karte; Werkbank und Expeditionen ([Abenteuer](systeme/abenteuer.md)). Das Trophäenzimmer hängt nicht am Kampf und kann vorgezogen werden.
6. Rivalen, Markt und Aufträge, Schlag und Rasse, Spielstart mit Schwierigkeitsgraden ([Roadmap](roadmap.md), Phase 5).

## Liegt beim Auftraggeber

- **Spieltest der neuen Wertung**, vor allem Zielschießen (Abstimmung), dazu Rennen, Schau, Kiefergelenk (Gähnen), Ladebildschirm. Danach Stellwerte nachziehen (`daten/minispiele.ts`, ADR 0021).
- **CI:** Der Job `browser` (Playwright, ersetzt `durchspielen`) läuft nach dem Zusammenführen bei jedem Push auf `main`; Ergebnis und Dauer auf GitHub ansehen (von hier aus nicht einsehbar, kein `gh`).
- Freiwillig: Repo öffentlich stellen und Pages-Quelle „GitHub Actions“; Dependabot.

## Arbeitsweise, die nicht in den Regeln steht

- Größere Arbeit geht an Unteragenten, parallel in eigenen Worktrees mit eigenem Zweig; die Hauptsitzung prüft (Tests, Typprüfung, gezielte Bilder), führt zusammen, pusht und berichtet.
- Der Rechenserver ist nicht immer an: [Skill `rechenserver`](../.claude/skills/rechenserver/SKILL.md). Auf ihm bleibt unter `/tmp/drachen/` nichts liegen, was nicht mehr gebraucht wird (das Verzeichnis liegt im Arbeitsspeicher).
- Bilder nur zum Ansehen entstehen nur auf Anforderung des Auftraggebers.
