# Stand der Arbeit

Zuerst lesen, wenn eine Sitzung neu einsteigt. Kurz halten nach den Regeln für Arbeitsdokumente in [AGENTS.md](../AGENTS.md#aufbau).

Stand: 2026-12-06. Kern-1.0, Phase 6, die Notizen 10 (Blöcke E, A, B, C, D), Block J (Spielstart) und I3 (Bodenrennen ohne Tore) sind auf `main`, geprüft und gepusht – bis auf die D7-Bilder unten. Seit E1 (ADR 0038) laden Spielstände von vor dem 2026-12-04 nicht mehr; bis 1.0 können Formänderungen Stände erneut ungültig machen.

## Gerade in Arbeit

- **K11 Doku-Abgleich** (Hauptsitzung, Unteragenten nacheinander): `design/systeme/`, `design/oberflaeche/`, Paket-READMEs, `AGENTS.md`, Code-Kommentare, `design/beobachtungen/`. Kein Code-Verhalten.

## Hier weitermachen

1. **D7-Bilder nachholen**, sobald das Nano-Banana-Quota wieder frei ist: `wolkenkamm-gletscherbach`, `wolkenkamm-adler`, `nebelinseln-heide`, `nebelinseln-basalt`, `nebelinseln-lichtung` (bis dahin über `AUSFLUG_SZENEN_ERSATZBILD` abgedeckt). Einzelheiten: [Taskliste Notizen 10, Block D](taskliste-notes-10/d-bilder.md).
2. **[Taskliste Abnahme 1.0](taskliste-abnahme-1-0.md)**: offen H2, H3 und Block K (vor 1.0): zuerst K11 Doku-Abgleich, dann K1 Schwer streichen, K2 Halter in Spielworten, K3 Ranken-Probe, K4 Kampf-Layout, K5 Leiste ohne Gruß, K6 Kampf-Bilder, K9 Abschluss-Stationen nach Proben, K10 Abenteuer-Logik mit Bildern, K7 Aufräumen und K8 Leistung am Ende.
3. **Spieltest, Sichtprüfung & Abnahme vor 1.0:** offen ist die Liste [Abnahme im Devserver](abnahme-1-0-devserver.md); Titelvorschläge in [Titelideen](titelideen.md).
4. **Abschluss:** Befunde umsetzen, Spieltitel & Veröffentlichung klären, danach der **Firefox-Prüflauf** (`./werkzeuge/abschluss.sh --firefox`).

## Liegt beim Auftraggeber

- **Abnahme vor 1.0:** [Abnahme im Devserver](abnahme-1-0-devserver.md) und die lokale Bildliste `packages/app/screenshots/abnahme-1-0/README.md`.
- **Spieltest:** Wertung der Minispiele (vor allem Zielschießen); Punkte 7–12 des Spieltests vom 2026-11-13; Gründungspunkte Normal (25) im Spieltest; Texte der 24 behobenen Abenteuer-Lücken (C5/C7) prüfen ([Spielgefühl und Balancing](beobachtungen/spielgefuehl-und-balancing.md)).
- Freiwillig: Repo öffentlich stellen und Pages-Quelle „GitHub Actions“; Dependabot.

Offene Balancefragen (Spieltest-Feinabstimmung, Spätspiel-Gold): [Balancing](balancing.md), [Spielgefühl und Balancing](beobachtungen/spielgefuehl-und-balancing.md), [Wettbewerbe](beobachtungen/wettbewerbe.md).

## Arbeitsweise, die nicht in den Regeln steht

- Zusammenführen, Abschlussprüfung, Push und Aufräumen eines Abschnitts: [Skill `abschnitt-abschliessen`](../.agents/skills/abschnitt-abschliessen/SKILL.md). Unteragenten arbeiten nach den Regeln in [AGENTS.md](../AGENTS.md#unteragenten-und-token-sparen), bei paralleler Arbeit in eigenen Worktrees mit eigenem Zweig; sie mergen und pushen nicht.
- Der Rechenserver ist nicht immer an: [Skill `rechenserver`](../.agents/skills/rechenserver/SKILL.md). Auf ihm bleibt unter `/tmp/drachen/` nichts liegen, was nicht mehr gebraucht wird.
- Bilder erzeugt der Agent direkt (Nano Banana oder Qwen-Image 2.1 je nach Aufgabe). **Wird Qwen-Image gebraucht und der Rechenserver ist aus, dem Auftraggeber Bescheid geben, statt still auf Nano Banana auszuweichen.** Bilder nur zum Ansehen entstehen nur auf Anforderung.
- Entscheidungen des Auftraggebers werden mit Datum als seine vermerkt, Vorschläge als „abzunehmen“; im Gespräch wählt er gern aus Optionen im Auswahldialog.
