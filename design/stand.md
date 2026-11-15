# Stand der Arbeit

Zuerst lesen, wenn eine Sitzung neu einsteigt. Kurz halten: nur, was gerade läuft, was als Nächstes kommt und was beim Auftraggeber liegt. Alles andere steht in [Roadmap](roadmap.md), [Beobachtungen](beobachtungen/README.md) und den ADRs. Nach jedem abgeschlossenen Abschnitt aktualisieren; Erledigtes löschen, nicht sammeln.

Stand: 2026-11-15, abends. `main` ist bis zur anschaulichen Wertung (ADR 0021) gepusht.

## Läuft gerade

Ein Zweig in eigenem Worktree (`.claude/worktrees/`), je von einem Agenten. Sie mergen und pushen nicht selbst.

| Zweig | Inhalt | Danach |
|---|---|---|
| `oberflaeche-befunde` | angeschnittene Zeilen, Zuchtbuch mit großer Schrift, Meldungen über Knöpfen, Liste erwarteter Befunde der Oberflächenprüfung, `data-…`-Haken, Standardvergleich bei Mischlingen | Oberflächenprüfung soll grün sein |

`laden-nach-bedarf` und `strukturpflege` sind zusammengeführt (Tests grün), aber noch nicht gepusht. Zusammenführen: Zweig für Zweig nach `main` mergen (die Dateien in `design/beobachtungen/` haben einen union-Merge), dann Tests, Typprüfung und `werkzeuge/abschluss.sh`, dann pushen (Regel in der [`CLAUDE.md`](../CLAUDE.md)). Fertige Worktrees und Zweige danach entfernen.

## Als Nächstes, in dieser Reihenfolge

1. **Umstieg der Browser-Prüfungen auf Playwright:** Durchspieltest und Oberflächenprüfung als einzelne, parallele Tests. Standard Chromium; Firefox als Kontrolle am Ende einer Roadmap-Phase; WebKit nie. Muss ohne Rechenserver lokal laufen; mit Server die Grafikkarte nutzen (prüfen: entfernter Browser über `run-server`). In der CI nur bei Pushes auf `main`, ersetzt den Job `durchspielen`.
2. **Kleines zum Zielschießen:** gemalter Pokal und Aushang (Bildserver), dritter Aushang in der Stadt.
3. **Trainingsplatz und weitere Techniken.**
4. **Kampf** als vierte Disziplin, direkt gewertet. Vorher die Hülle der Minispiele als gemeinsamer Baustein. Modus (Einzelkampf, Turnierbaum) und Verletzungen werden dann mit dem Auftraggeber entschieden ([Wettbewerbe](systeme/wettbewerbe.md)).
5. **Abenteuer im vollen Umfang**, in drei Teilen: Trophäenzimmer; Abenteuerbuch, Schatzsuchen und Karte; Werkbank und Expeditionen ([Abenteuer](systeme/abenteuer.md)). Das Trophäenzimmer hängt nicht am Kampf und kann vorgezogen werden.
6. Rivalen, Markt und Aufträge, Schlag und Rasse, Spielstart mit Schwierigkeitsgraden ([Roadmap](roadmap.md), Phase 5).

## Liegt beim Auftraggeber

- **Spieltest der neuen Wertung**, vor allem Zielschießen (Abstimmung), dazu Rennen, Schau, Kiefergelenk (Gähnen), Ladebildschirm. Danach Stellwerte nachziehen (`daten/minispiele.ts`, ADR 0021).
- **CI ansehen:** Der Job `durchspielen` lief nach dem Push vom 2026-11-15 zum ersten Mal und war ungetestet. Von hier aus nicht einsehbar (kein `gh`).
- Freiwillig: Repo öffentlich stellen und Pages-Quelle „GitHub Actions“; Dependabot.

## Arbeitsweise, die nicht in den Regeln steht

- Größere Arbeit geht an Unteragenten, parallel in eigenen Worktrees mit eigenem Zweig; die Hauptsitzung prüft (Tests, Typprüfung, gezielte Bilder), führt zusammen, pusht und berichtet.
- Der Rechenserver ist nicht immer an: [Skill `rechenserver`](../.claude/skills/rechenserver/SKILL.md). Auf ihm bleibt unter `/tmp/drachen/` nichts liegen, was nicht mehr gebraucht wird (das Verzeichnis liegt im Arbeitsspeicher).
- Bilder nur zum Ansehen entstehen nur auf Anforderung des Auftraggebers.
