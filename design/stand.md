# Stand der Arbeit

Zuerst lesen, wenn eine Sitzung neu einsteigt. Kurz halten nach den Regeln für Arbeitsdokumente in [AGENTS.md](../AGENTS.md#aufbau).

Stand: 2027-01-01. Kern-1.0, Phase 6, die Notizen 10, Block J, die Taskliste Abnahme 1.0 (Blöcke F–K), die Leibhaut und die Einheitlichen Drachen (E1–E7, F1–F8) sind fertig. Gearbeitet wird auf `develop` (ADR 0057). Das Spielstandformat ist seit 2027-01-01 eingefroren (Kern-Regel 5).

## Gerade in Arbeit

Nichts.

## Hier weitermachen

1. **Release 1.0.0:** Schritte in [ADR 0057](entscheidungen/0057-zweige-und-releases-ab-1-0.md#umstellung-mit-10).

## Liegt beim Auftraggeber

- **GitHub:** Repo öffentlich schalten, Pages auf „GitHub Actions“, Standardzweig `develop`, `main` schützen, für die Veröffentlichung über GitHub Pages ([ADR 0057](entscheidungen/0057-zweige-und-releases-ab-1-0.md#umstellung-mit-10)).
- **Nach der Veröffentlichung am iPhone von Hand:** Wegwischen, Flugmodus vom Startbildschirm, Zielschießen mit echten Daumen ([Smartphone](beobachtungen/oberflaeche-und-texte.md#smartphone)). Ein Tablet gibt es zum Testen nicht ([Tablet](beobachtungen/oberflaeche-und-texte.md#tablet)).

Offene Balancefragen (Spieltest-Feinabstimmung, Spätspiel-Gold): [Balancing](balancing.md), [Spielgefühl und Balancing](beobachtungen/spielgefuehl-und-balancing.md), [Wettbewerbe](beobachtungen/wettbewerbe.md).

## Arbeitsweise, die nicht in den Regeln steht

- Zusammenführen, Abschlussprüfung, Push und Aufräumen eines Abschnitts: [Skill `abschnitt-abschliessen`](../.agents/skills/abschnitt-abschliessen/SKILL.md). Unteragenten arbeiten nach den Regeln in [AGENTS.md](../AGENTS.md#unteragenten-und-token-sparen), bei paralleler Arbeit in eigenen Worktrees mit eigenem Zweig; sie mergen und pushen nicht.
- Der Rechenserver ist nicht immer an: [Skill `rechenserver`](../.agents/skills/rechenserver/SKILL.md). Auf ihm bleibt unter `/tmp/drachen/` nichts liegen, was nicht mehr gebraucht wird.
- Bilder erzeugt der Agent direkt (Nano Banana oder Qwen-Image 2.1 je nach Aufgabe). **Wird Qwen-Image gebraucht und der Rechenserver ist aus, dem Auftraggeber Bescheid geben, statt still auf Nano Banana auszuweichen.** Bilder nur zum Ansehen entstehen nur auf Anforderung.
- Entscheidungen des Auftraggebers werden mit Datum als seine vermerkt, Vorschläge als „abzunehmen“; im Gespräch wählt er gern aus Optionen im Auswahldialog.
