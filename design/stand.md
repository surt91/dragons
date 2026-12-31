# Stand der Arbeit

Zuerst lesen, wenn eine Sitzung neu einsteigt. Kurz halten nach den Regeln für Arbeitsdokumente in [AGENTS.md](../AGENTS.md#aufbau).

Stand: 2026-12-31. Kern-1.0, Phase 6, die Notizen 10, Block J, die Taskliste Abnahme 1.0 (Blöcke F–K), die Leibhaut und die Einheitlichen Drachen (E1–E7, F1–F8) sind auf `main`. Seit E1 (ADR 0038) laden Spielstände von vor dem 2026-12-04 nicht mehr; bis 1.0 können Formänderungen Stände erneut ungültig machen.

## Gerade in Arbeit

- **Vorgezogene Features (Auftraggeber 2026-12-27):** ADR 0049, 0051–0056, 0059 (Sprachausgabe), 0062 (Vorhaben der Jahreszeit) und 0063 (Fotomodus) sind eingebaut. Der Auftraggeber nimmt sie ab ([Block G](abnahme-1-0-devserver.md)); Befunde danach umsetzen.

## Hier weitermachen

1. **Abnahme vor 1.0:** Antworten des Auftraggebers zur [Abnahme im Devserver](abnahme-1-0-devserver.md) (offen: G8 Spieltest Spätspiel) aufnehmen und umsetzen.
2. **Offene Bilder** (Pflicht vor 1.0, [Roadmap](roadmap.md)): [Liste mit Prompts](grafik/bilder-offen.md), nur noch zwei Bildwünsche ohne Prompt und ohne Platz in der App (Regionen der Wildfang-Reisen, Szenarien). Mit dem Auftraggeber klären, ob sie vor 1.0 kommen.
3. **Abschluss:** Offen nach den Punkten oben: Chromium- und Firefox-Lauf wiederholen (zuletzt grün 2026-12-24), mit 1.0 `version-7.json` einfrieren ([Technik und Pflege](beobachtungen/technik-und-pflege.md)) und auf `develop` und Releases umstellen ([ADR 0057](entscheidungen/0057-zweige-und-releases-ab-1-0.md)).

## Liegt beim Auftraggeber

- **Gerätetest im Querformat:** Räume, Rennen (volles Feld, auch Firefox), Zielschießen und Echtzeit-Kampf auf einem echten Tablet ([Beobachtungen](beobachtungen/oberflaeche-und-texte.md#tablet)), Steuerknüppel beim Zielschießen, Spielen ohne Netz und Speichern beim Wegwischen ([Technik](beobachtungen/technik-und-pflege.md)) auf dem [Smartphone](beobachtungen/oberflaeche-und-texte.md#smartphone) ([0069](entscheidungen/0069-spielen-ohne-netz.md)).
- **Abnahme vor 1.0:** alles Offene als Liste mit Links und Fragen in [Abnahme im Devserver](abnahme-1-0-devserver.md) (die vorgezogenen Features, Block G; der frühere Spieltest ist abgenommen).
- **Schau ansehen** (2026-12-29): Drachen laufen in fester Ebene.
- **Neue Sprüche anhören** (2026-12-28): je Figur der vierte und fünfte Satz in [`sprueche.ts`](../packages/app/src/lib/sprueche.ts); bisher nur gemessen, nicht gehört.
- **Zwei Wege zu Odila** (2026-12-28, [ADR 0065](entscheidungen/0065-erzaehlwissen-und-graph.md)): Texte und Aufnahmen der neuen Szenen abnehmen, dazu die Grenze „frühere Jahreszeit“ ([ADR 0032](entscheidungen/0032-abenteuer-fuer-1-0-horn-bannstuecke-szenenbilder.md), letzter Nachtrag).
- Titel „Drachengestüt“, Veröffentlichung vorerst nicht (entschieden 2026-12-24, [Roadmap](roadmap.md)).

Offene Balancefragen (Spieltest-Feinabstimmung, Spätspiel-Gold): [Balancing](balancing.md), [Spielgefühl und Balancing](beobachtungen/spielgefuehl-und-balancing.md), [Wettbewerbe](beobachtungen/wettbewerbe.md).

## Arbeitsweise, die nicht in den Regeln steht

- Zusammenführen, Abschlussprüfung, Push und Aufräumen eines Abschnitts: [Skill `abschnitt-abschliessen`](../.agents/skills/abschnitt-abschliessen/SKILL.md). Unteragenten arbeiten nach den Regeln in [AGENTS.md](../AGENTS.md#unteragenten-und-token-sparen), bei paralleler Arbeit in eigenen Worktrees mit eigenem Zweig; sie mergen und pushen nicht.
- Der Rechenserver ist nicht immer an: [Skill `rechenserver`](../.agents/skills/rechenserver/SKILL.md). Auf ihm bleibt unter `/tmp/drachen/` nichts liegen, was nicht mehr gebraucht wird.
- Bilder erzeugt der Agent direkt (Nano Banana oder Qwen-Image 2.1 je nach Aufgabe). **Wird Qwen-Image gebraucht und der Rechenserver ist aus, dem Auftraggeber Bescheid geben, statt still auf Nano Banana auszuweichen.** Bilder nur zum Ansehen entstehen nur auf Anforderung.
- Entscheidungen des Auftraggebers werden mit Datum als seine vermerkt, Vorschläge als „abzunehmen“; im Gespräch wählt er gern aus Optionen im Auswahldialog.
