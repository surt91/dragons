# Stand der Arbeit

Zuerst lesen, wenn eine Sitzung neu einsteigt. Kurz halten nach den Regeln für Arbeitsdokumente in [AGENTS.md](../AGENTS.md#aufbau).

Stand: 2026-12-24. Kern-1.0, Phase 6, die Notizen 10, Block J, die Taskliste Abnahme 1.0 (Blöcke F–K), die Leibhaut und die Einheitlichen Drachen (E1–E7, F1–F8) sind auf `main`. Seit E1 (ADR 0038) laden Spielstände von vor dem 2026-12-04 nicht mehr; bis 1.0 können Formänderungen Stände erneut ungültig machen.

## Gerade in Arbeit

- **Dies ist der Probe-Branch `post-1.0/integration`**, nicht `main`: acht Post-1.0-Features zusammengeführt (ADR 0049–0056), je Feature ein eigener Branch `post-1.0/…`. Lokal, nicht gepusht; nach `main` erst nach 1.0 und nach der Abnahme. Kleine Korrekturen kommen auf den Feature-Branch und werden hierher gemergt.
- Vor 1.0 bleibt der Spielstand bei Version 7. Kommt das hier erst nach dem Einfrieren von `version-7.json` dazu, sind alle neuen Felder optional und brauchen keine Migration.

## Hier weitermachen

1. **Abnahme vor 1.0:** Punkte „zur Abnahme“ in den [Beobachtungen](beobachtungen/README.md) (P7) und [Abnahme im Devserver](abnahme-1-0-devserver.md).
2. **Offene Bilder:** [Liste mit Prompts](grafik/bilder-offen.md) abarbeiten, sobald Nano Banana wieder Kontingent hat (oder der Auftraggeber erzeugt sie von Hand).
3. **Abschluss:** Alle Funktionen vor 1.0 sind umgesetzt, Chromium- und Firefox-Lauf grün (2026-12-24). Offen: Befunde der Abnahme umsetzen, mit 1.0 `version-7.json` einfrieren ([Technik und Pflege](beobachtungen/technik-und-pflege.md)).

## Liegt beim Auftraggeber

- **Abnahme vor 1.0:** [Abnahme im Devserver](abnahme-1-0-devserver.md) (Teile 1–3 abgenommen am 2026-12-11, offen dort nur der Raumumbau im Atelier, seit 2026-12-11 mit freierem Verfahren); lokale Bildliste `packages/app/screenshots/zur-abnahme-2026-12-11.md` (K und H abgenommen am 2026-12-11; offen nur Teil G ohne Bild). Bildliste `zur-abnahme-2026-12-14.md` und Bildbogen Q1–Q9 `zur-abnahme-2026-12-15-proben.md` vollständig abgenommen (Brandung Q9 am 2026-12-16).
- **Post-1.0 zur Abnahme (2026-12-25):** Zahlen und Texte in ADR 0049–0056 (beim Hoffest auch: soll es mehr Ruf bringen?); Fragen zum Fotomodus auf `post-1.0/fotomodus` (`design/vorschlaege/fotomodus.md`).
- **Neu zur Abnahme (2026-12-24):** Schwellen, Name und Brieftext der Ehrengäste ([ADR 0047](entscheidungen/0047-ehrengast-der-koeniglichen-liga.md)), Einzelheiten der eigenen Zuchtziele ([ADR 0048](entscheidungen/0048-eigene-zuchtziele.md)).
- **Spieltest:** Punkte 7–12 des Spieltests vom 2026-11-13; Gründungspunkte Normal (25) im Spieltest; Texte der 24 behobenen Abenteuer-Lücken (C5/C7) prüfen ([Spielgefühl und Balancing](beobachtungen/spielgefuehl-und-balancing.md)).
- Titel „Drachengestüt“, Veröffentlichung vorerst nicht (entschieden 2026-12-24, [Roadmap](roadmap.md)).

Offene Balancefragen (Spieltest-Feinabstimmung, Spätspiel-Gold): [Balancing](balancing.md), [Spielgefühl und Balancing](beobachtungen/spielgefuehl-und-balancing.md), [Wettbewerbe](beobachtungen/wettbewerbe.md).

## Arbeitsweise, die nicht in den Regeln steht

- Zusammenführen, Abschlussprüfung, Push und Aufräumen eines Abschnitts: [Skill `abschnitt-abschliessen`](../.agents/skills/abschnitt-abschliessen/SKILL.md). Unteragenten arbeiten nach den Regeln in [AGENTS.md](../AGENTS.md#unteragenten-und-token-sparen), bei paralleler Arbeit in eigenen Worktrees mit eigenem Zweig; sie mergen und pushen nicht.
- Der Rechenserver ist nicht immer an: [Skill `rechenserver`](../.agents/skills/rechenserver/SKILL.md). Auf ihm bleibt unter `/tmp/drachen/` nichts liegen, was nicht mehr gebraucht wird.
- Bilder erzeugt der Agent direkt (Nano Banana oder Qwen-Image 2.1 je nach Aufgabe). **Wird Qwen-Image gebraucht und der Rechenserver ist aus, dem Auftraggeber Bescheid geben, statt still auf Nano Banana auszuweichen.** Bilder nur zum Ansehen entstehen nur auf Anforderung.
- Entscheidungen des Auftraggebers werden mit Datum als seine vermerkt, Vorschläge als „abzunehmen“; im Gespräch wählt er gern aus Optionen im Auswahldialog.
