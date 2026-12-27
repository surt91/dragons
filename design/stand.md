# Stand der Arbeit

Zuerst lesen, wenn eine Sitzung neu einsteigt. Kurz halten nach den Regeln für Arbeitsdokumente in [AGENTS.md](../AGENTS.md#aufbau).

Stand: 2026-12-27. Kern-1.0, Phase 6, die Notizen 10, Block J, die Taskliste Abnahme 1.0 (Blöcke F–K), die Leibhaut und die Einheitlichen Drachen (E1–E7, F1–F8) sind auf `main`. Seit E1 (ADR 0038) laden Spielstände von vor dem 2026-12-04 nicht mehr; bis 1.0 können Formänderungen Stände erneut ungültig machen.

## Gerade in Arbeit

- **Labor-Bilder (Auftraggeber 2026-12-26):** Acht Geräte neu, Papierreste an Figuren und Porträts gelöst. Offen: Werkecke (Esse, Rückwand, Pfosten), Resonator, vier Figuren, Porträt Wolkenweid; Prompts oben in der [Bilderliste](grafik/bilder-offen.md), Rohbilder lokal unter `input/*-2026-12-26/`.

- **Sprachausgabe (Auftraggeber 2026-12-27: vor 1.0):** Vorlesen, Stummschaltung und Sprüche sind eingebaut ([ADR 0059](entscheidungen/0059-sprachausgabe-stimmen.md)), Aufnahmelauf für alle Texte läuft; Rohaufnahmen lokal unter `input/stimmen-2026-12-27/spiel1/`. Danach ausliefern (`werkzeuge/stimmen/README.md`), Abschlussprüfung, Push. Offen bleibt der Weg über den Server für Texte mit Namen (braucht eine Freigabe).

- **Vorgezogene Features (Auftraggeber 2026-12-27):** ADR 0049 und 0051–0056 sind eingebaut. Der Auftraggeber nimmt sie ab ([Block G](abnahme-1-0-devserver.md)); Befunde danach umsetzen. Echtzeit-Kampf und Fotomodus bleiben auf ihren Zweigen `post-1.0/…`.

## Hier weitermachen

1. **Abnahme vor 1.0:** Antworten des Auftraggebers zur [Abnahme im Devserver](abnahme-1-0-devserver.md) (offen: E3 und Block G) aufnehmen und umsetzen.
2. **Offene Bilder** (Pflicht vor 1.0, [Roadmap](roadmap.md)): [Liste mit Prompts](grafik/bilder-offen.md) abarbeiten, sobald Nano Banana wieder Kontingent hat (oder der Auftraggeber erzeugt sie von Hand).
3. **Abschluss:** Offen nach den Punkten oben: Chromium- und Firefox-Lauf wiederholen (zuletzt grün 2026-12-24), mit 1.0 `version-7.json` einfrieren ([Technik und Pflege](beobachtungen/technik-und-pflege.md)) und auf `develop` und Releases umstellen ([ADR 0057](entscheidungen/0057-zweige-und-releases-ab-1-0.md)).

## Liegt beim Auftraggeber

- **Abnahme vor 1.0:** alles Offene als Liste mit Links und Fragen in [Abnahme im Devserver](abnahme-1-0-devserver.md) (E3 und die vorgezogenen Features, Block G; der frühere Spieltest ist abgenommen). Die lokalen Bildlisten unter `packages/app/screenshots/` sind abgenommen.
- Titel „Drachengestüt“, Veröffentlichung vorerst nicht (entschieden 2026-12-24, [Roadmap](roadmap.md)).

Offene Balancefragen (Spieltest-Feinabstimmung, Spätspiel-Gold): [Balancing](balancing.md), [Spielgefühl und Balancing](beobachtungen/spielgefuehl-und-balancing.md), [Wettbewerbe](beobachtungen/wettbewerbe.md).

## Arbeitsweise, die nicht in den Regeln steht

- Zusammenführen, Abschlussprüfung, Push und Aufräumen eines Abschnitts: [Skill `abschnitt-abschliessen`](../.agents/skills/abschnitt-abschliessen/SKILL.md). Unteragenten arbeiten nach den Regeln in [AGENTS.md](../AGENTS.md#unteragenten-und-token-sparen), bei paralleler Arbeit in eigenen Worktrees mit eigenem Zweig; sie mergen und pushen nicht.
- Der Rechenserver ist nicht immer an: [Skill `rechenserver`](../.agents/skills/rechenserver/SKILL.md). Auf ihm bleibt unter `/tmp/drachen/` nichts liegen, was nicht mehr gebraucht wird.
- Bilder erzeugt der Agent direkt (Nano Banana oder Qwen-Image 2.1 je nach Aufgabe). **Wird Qwen-Image gebraucht und der Rechenserver ist aus, dem Auftraggeber Bescheid geben, statt still auf Nano Banana auszuweichen.** Bilder nur zum Ansehen entstehen nur auf Anforderung.
- Entscheidungen des Auftraggebers werden mit Datum als seine vermerkt, Vorschläge als „abzunehmen“; im Gespräch wählt er gern aus Optionen im Auswahldialog.
