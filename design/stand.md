# Stand der Arbeit

Zuerst lesen, wenn eine Sitzung neu einsteigt. Kurz halten nach den Regeln für Arbeitsdokumente in [AGENTS.md](../AGENTS.md#aufbau).

Stand: 2026-12-26. Kern-1.0, Phase 6, die Notizen 10, Block J, die Taskliste Abnahme 1.0 (Blöcke F–K), die Leibhaut und die Einheitlichen Drachen (E1–E7, F1–F8) sind auf `main`. Seit E1 (ADR 0038) laden Spielstände von vor dem 2026-12-04 nicht mehr; bis 1.0 können Formänderungen Stände erneut ungültig machen.

## Gerade in Arbeit

- **UI/UX vor 1.0** (Auftraggeber 2026-12-26: alle Punkte umsetzen, Hauptsitzung nimmt ab und führt zusammen): [Taskliste](taskliste-ui-ux/README.md), ein Unteragent nach dem anderen. Gerade: **U8** (`packages/app/src/fenster/`, `App.svelte`, `lib/oberflaeche.svelte.ts`). Daneben auf Wunsch des Auftraggebers parallel die Bilder: **A1** (Kulissen, `minispiele/{schau,kampf,zielschiessen}`) und **A8-Karte** (`minispiele/kartelesen`, Bildserver).
- **Labor-Bilder (Auftraggeber 2026-12-26):** Acht Geräte neu, Papierreste an Figuren und Porträts gelöst. Offen: Werkecke (Esse, Rückwand, Pfosten), Resonator, vier Figuren, Porträt Wolkenweid; Prompts oben in der [Bilderliste](grafik/bilder-offen.md), Rohbilder lokal unter `input/*-2026-12-26/`.

## Hier weitermachen

1. **Abnahme vor 1.0:** Antworten des Auftraggebers zur [Abnahme im Devserver](abnahme-1-0-devserver.md) (offen: E3) aufnehmen und umsetzen.
2. **UI/UX vor 1.0** (Auftraggeber 2026-12-26): [Taskliste](taskliste-ui-ux/README.md), beginnen mit U1.
3. **Offene Bilder** (Pflicht vor 1.0, [Roadmap](roadmap.md)): [Liste mit Prompts](grafik/bilder-offen.md) abarbeiten, sobald Nano Banana wieder Kontingent hat (oder der Auftraggeber erzeugt sie von Hand).
4. **Abschluss:** Offen nach den Punkten oben: Chromium- und Firefox-Lauf wiederholen (zuletzt grün 2026-12-24), mit 1.0 `version-7.json` einfrieren ([Technik und Pflege](beobachtungen/technik-und-pflege.md)) und auf `develop` und Releases umstellen ([ADR 0057](entscheidungen/0057-zweige-und-releases-ab-1-0.md)).

## Liegt beim Auftraggeber

- **Abnahme G4 und G8** ([Game-Design-Review](reviews/2026-12-26-game-design-review.md)): Zuchtziele im Paarungsbuch, Zettel „Nächstes Ziel“; Einzelheiten in [Spielgefühl und Balancing](beobachtungen/spielgefuehl-und-balancing.md). Dazu die Einzelheiten der [Vorhaben der Jahreszeit](ideen-pool.md#vorhaben-der-jahreszeit-2026-12-26) (nach 1.0).
- **Abnahme vor 1.0:** alles Offene als Liste mit Links und Fragen in [Abnahme im Devserver](abnahme-1-0-devserver.md) (nur noch E3; der Spieltest ist abgenommen). Die lokalen Bildlisten unter `packages/app/screenshots/` sind abgenommen.
- Titel „Drachengestüt“, Veröffentlichung vorerst nicht (entschieden 2026-12-24, [Roadmap](roadmap.md)).

Offene Balancefragen (Spieltest-Feinabstimmung, Spätspiel-Gold): [Balancing](balancing.md), [Spielgefühl und Balancing](beobachtungen/spielgefuehl-und-balancing.md), [Wettbewerbe](beobachtungen/wettbewerbe.md).

## Arbeitsweise, die nicht in den Regeln steht

- Zusammenführen, Abschlussprüfung, Push und Aufräumen eines Abschnitts: [Skill `abschnitt-abschliessen`](../.agents/skills/abschnitt-abschliessen/SKILL.md). Unteragenten arbeiten nach den Regeln in [AGENTS.md](../AGENTS.md#unteragenten-und-token-sparen), bei paralleler Arbeit in eigenen Worktrees mit eigenem Zweig; sie mergen und pushen nicht.
- Der Rechenserver ist nicht immer an: [Skill `rechenserver`](../.agents/skills/rechenserver/SKILL.md). Auf ihm bleibt unter `/tmp/drachen/` nichts liegen, was nicht mehr gebraucht wird.
- Bilder erzeugt der Agent direkt (Nano Banana oder Qwen-Image 2.1 je nach Aufgabe). **Wird Qwen-Image gebraucht und der Rechenserver ist aus, dem Auftraggeber Bescheid geben, statt still auf Nano Banana auszuweichen.** Bilder nur zum Ansehen entstehen nur auf Anforderung.
- Entscheidungen des Auftraggebers werden mit Datum als seine vermerkt, Vorschläge als „abzunehmen“; im Gespräch wählt er gern aus Optionen im Auswahldialog.
