# Stand der Arbeit

Zuerst lesen, wenn eine Sitzung neu einsteigt. **Kurz halten (Richtwert: unter 4 KB):** nur, was gerade läuft, was als Nächstes kommt und was beim Auftraggeber liegt. Erledigtes löschen, nicht sammeln – es steht im Git-Log, in der [Roadmap](roadmap.md), den [Beobachtungen](beobachtungen/README.md) und den ADRs. Nach jedem abgeschlossenen Abschnitt aktualisieren.

Stand: 2026-12-06. Kern-1.0, Phase 6 und die Notizen 10 (Blöcke E, A, B, C, D) sind auf `main`, geprüft und gepusht – bis auf die D7-Bilder unten. Seit E1 (ADR 0038) laden Spielstände von vor dem 2026-12-04 nicht mehr; bis 1.0 können Formänderungen Stände erneut ungültig machen.

## Gerade in Arbeit

- *(nichts)*

## Hier weitermachen

1. **D7-Bilder nachholen**, sobald das Nano-Banana-Quota wieder frei ist: `wolkenkamm-gletscherbach`, `wolkenkamm-adler`, `nebelinseln-heide`, `nebelinseln-basalt`, `nebelinseln-lichtung` (bis dahin über `AUSFLUG_SZENEN_ERSATZBILD` abgedeckt). Einzelheiten: [Taskliste Notizen 10, Block D](taskliste-notes-10/d-bilder.md).
2. **[Taskliste Abnahme 1.0](taskliste-abnahme-1-0.md)** (Blöcke F–I aus der optischen Abnahme vom 2026-12-04).
3. **Spieltest, Sichtprüfung & Abnahme vor 1.0:** offen ist die Liste [Abnahme im Devserver](abnahme-1-0-devserver.md); Titelvorschläge in [Titelideen](titelideen.md).
4. **Abschluss:** Befunde umsetzen, Spieltitel & Veröffentlichung klären, danach der **Firefox-Prüflauf** (`./werkzeuge/abschluss.sh --firefox`).

## Liegt beim Auftraggeber

- **Abnahme vor 1.0:** [Abnahme im Devserver](abnahme-1-0-devserver.md) und die lokale Bildliste `packages/app/screenshots/abnahme-1-0/README.md`.
- **Spieltest:** Wertung der Minispiele (vor allem Zielschießen); Punkte 7–12 des Spieltests vom 2026-11-13; Schwer mit Leistungs-Gründern ([Spielgefühl und Balancing](beobachtungen/spielgefuehl-und-balancing.md)).
- Freiwillig: Repo öffentlich stellen und Pages-Quelle „GitHub Actions“; Dependabot.

Offene Balancefragen (Spieltest-Feinabstimmung, Spätspiel-Gold): [Balancing](balancing.md), [Spielgefühl und Balancing](beobachtungen/spielgefuehl-und-balancing.md), [Wettbewerbe](beobachtungen/wettbewerbe.md).

## Arbeitsweise, die nicht in den Regeln steht

- Unteragenten arbeiten nach den Regeln in [AGENTS.md](../AGENTS.md#unteragenten-und-token-sparen), bei paralleler Arbeit in eigenen Worktrees mit eigenem Zweig; sie mergen und pushen nicht. Die Hauptsitzung prüft (Tests, Typprüfung, gezielte Bilder), führt Zweig für Zweig mit `--no-ff` zusammen (die Dateien in `design/beobachtungen/` haben einen union-Merge; danach auf doppelte Zeilen sehen), pusht, entfernt Worktree und Zweig und aktualisiert diese Datei. Bei einem Konflikt: Merge abbrechen und den Agenten `main` in seinen Zweig führen lassen.
- Abschlussprüfung nach [App-Regel 11](../packages/app/AGENTS.md): Unteragenten prüfen nur gezielt; die volle Prüfung läuft einmal an `main` nach dem Zusammenführen, Rotes gezielt wiederholen, keine Warteschleifen. Sie läuft ohne `--lokal`; ist der Bildserver untätig, entlädt das Skript sein Modell und nimmt den Rechenserver. Erwartet sind vier Zeiger-Befunde (drei im Zielschießen, einer in der Ranken-Probe).
- Der Rechenserver ist nicht immer an: [Skill `rechenserver`](../.agents/skills/rechenserver/SKILL.md). Auf ihm bleibt unter `/tmp/drachen/` nichts liegen, was nicht mehr gebraucht wird.
- Bilder erzeugt der Agent direkt (Nano Banana oder Qwen-Image 2.1 je nach Aufgabe). **Wird Qwen-Image gebraucht und der Rechenserver ist aus, dem Auftraggeber Bescheid geben, statt still auf Nano Banana auszuweichen.** Bilder nur zum Ansehen entstehen nur auf Anforderung.
- Entscheidungen des Auftraggebers werden mit Datum als seine vermerkt, Vorschläge als „abzunehmen“; im Gespräch wählt er gern aus Optionen im Auswahldialog.
