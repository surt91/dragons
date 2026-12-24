# Stand der Arbeit

Zuerst lesen, wenn eine Sitzung neu einsteigt. Kurz halten nach den Regeln für Arbeitsdokumente in [AGENTS.md](../AGENTS.md#aufbau).

Stand: 2026-12-24. Kern-1.0, Phase 6, die Notizen 10, Block J, die Taskliste Abnahme 1.0 (Blöcke F–K), die Leibhaut und die Einheitlichen Drachen (E1–E7, F1–F8) sind auf `main`. Seit E1 (ADR 0038) laden Spielstände von vor dem 2026-12-04 nicht mehr; bis 1.0 können Formänderungen Stände erneut ungültig machen.

## Gerade in Arbeit

- Keine.

## Hier weitermachen

1. **Abnahme vor 1.0:** Punkte „zur Abnahme“ in den [Beobachtungen](beobachtungen/README.md) (P7) und [Abnahme im Devserver](abnahme-1-0-devserver.md); Titelvorschläge in [Titelideen](titelideen.md).
2. **Offene Bilder:** [Liste mit Prompts](grafik/bilder-offen.md) abarbeiten, sobald Nano Banana wieder Kontingent hat (oder der Auftraggeber erzeugt sie von Hand); Vitrine und doppelte Auflösungen auf dem Rechenserver ([Räume und Bilder](beobachtungen/raeume-und-bilder.md)).
3. **Neue Funktionen vor 1.0:** Bindungsweg zur Königlichen Liga, eigene Zuchtziele, Barrierefreiheit ([Roadmap, Phase 6](roadmap.md#phase-6--feinschliff-und-veröffentlichung)).
4. **Abschluss:** Befunde umsetzen, Spieltitel & Veröffentlichung klären, mit 1.0 `version-7.json` einfrieren ([Technik und Pflege](beobachtungen/technik-und-pflege.md)), danach **Firefox-Prüflauf** (`./werkzeuge/abschluss.sh --firefox`).

## Liegt beim Auftraggeber

- **Abnahme vor 1.0:** [Abnahme im Devserver](abnahme-1-0-devserver.md) (Teile 1–3 abgenommen am 2026-12-11, offen dort nur der Raumumbau im Atelier, seit 2026-12-11 mit freierem Verfahren); lokale Bildliste `packages/app/screenshots/zur-abnahme-2026-12-11.md` (K und H abgenommen am 2026-12-11; offen nur Teil G ohne Bild). Bildliste `zur-abnahme-2026-12-14.md` und Bildbogen Q1–Q9 `zur-abnahme-2026-12-15-proben.md` vollständig abgenommen (Brandung Q9 am 2026-12-16).
- **Spieltest:** Punkte 7–12 des Spieltests vom 2026-11-13; Gründungspunkte Normal (25) im Spieltest; Texte der 24 behobenen Abenteuer-Lücken (C5/C7) prüfen ([Spielgefühl und Balancing](beobachtungen/spielgefuehl-und-balancing.md)).
- Freiwillig: Repo öffentlich stellen und Pages-Quelle „GitHub Actions“; Dependabot.

Offene Balancefragen (Spieltest-Feinabstimmung, Spätspiel-Gold): [Balancing](balancing.md), [Spielgefühl und Balancing](beobachtungen/spielgefuehl-und-balancing.md), [Wettbewerbe](beobachtungen/wettbewerbe.md).

## Arbeitsweise, die nicht in den Regeln steht

- Zusammenführen, Abschlussprüfung, Push und Aufräumen eines Abschnitts: [Skill `abschnitt-abschliessen`](../.agents/skills/abschnitt-abschliessen/SKILL.md). Unteragenten arbeiten nach den Regeln in [AGENTS.md](../AGENTS.md#unteragenten-und-token-sparen), bei paralleler Arbeit in eigenen Worktrees mit eigenem Zweig; sie mergen und pushen nicht.
- Der Rechenserver ist nicht immer an: [Skill `rechenserver`](../.agents/skills/rechenserver/SKILL.md). Auf ihm bleibt unter `/tmp/drachen/` nichts liegen, was nicht mehr gebraucht wird.
- Bilder erzeugt der Agent direkt (Nano Banana oder Qwen-Image 2.1 je nach Aufgabe). **Wird Qwen-Image gebraucht und der Rechenserver ist aus, dem Auftraggeber Bescheid geben, statt still auf Nano Banana auszuweichen.** Bilder nur zum Ansehen entstehen nur auf Anforderung.
- Entscheidungen des Auftraggebers werden mit Datum als seine vermerkt, Vorschläge als „abzunehmen“; im Gespräch wählt er gern aus Optionen im Auswahldialog.
