# Stand der Arbeit

Zuerst lesen, wenn eine Sitzung neu einsteigt. Kurz halten nach den Regeln für Arbeitsdokumente in [AGENTS.md](../AGENTS.md#aufbau).

Stand: 2026-12-08. Kern-1.0, Phase 6, die Notizen 10, Block J und die Taskliste Abnahme 1.0 (Blöcke F–K) sind auf `main`. Seit E1 (ADR 0038) laden Spielstände von vor dem 2026-12-04 nicht mehr; bis 1.0 können Formänderungen Stände erneut ungültig machen.

## Gerade in Arbeit

- *(nichts)* – Leibhaut L1, L2, L4–L6 auf `main` (noch nicht gepusht), wartet auf L3/L7.

## Hier weitermachen

1. **Abnahme vor 1.0:** Punkte „zur Abnahme“ in den [Beobachtungen](beobachtungen/README.md) (u. a. Proben-Strecken nach dem Feinschliff Q1–Q9, Grauschwinge im Kampf, Renn-Proben-Schwelle P7, Kampf-Breite, Kontaktbögen) und die Liste [Abnahme im Devserver](abnahme-1-0-devserver.md); Titelvorschläge in [Titelideen](titelideen.md).
2. **Leibhaut** (vor 1.0): nach den Entscheidungen zu L3/L7 umsetzen bzw. Vergleichsseiten `demo/kopfhals.*`, `demo/posen-c.*` und den Schalter `halsstumpf` entfernen, dann Abschlussprüfung und Push ([Taskliste](taskliste-leibhaut.md)).
3. **Leistungsoptimierung** (vor 1.0, nach der Leibhaut; allgemein Flaschenhälse beseitigen): [Roadmap](roadmap.md), Phase 6.
4. **Abschluss:** Befunde umsetzen, Spieltitel & Veröffentlichung klären, danach der **Firefox-Prüflauf** (`./werkzeuge/abschluss.sh --firefox`).

## Liegt beim Auftraggeber

- **Leibhaut L3 und L7:** Vergleiche und Empfehlungen in [Vorschlag Animationssystem](vorschlaege/animationssystem.md) (L3: geschnittene Köpfe beibehalten; L7: C zweistufig, Boxtür später).
- **Abnahme vor 1.0:** [Abnahme im Devserver](abnahme-1-0-devserver.md), die lokale Bildliste `packages/app/screenshots/abnahme-1-0/README.md` und die Kontaktbögen `packages/app/screenshots/portraets/` und `…/szenenbilder/`.
- **Spieltest:** Wertung der Minispiele (vor allem Zielschießen); Punkte 7–12 des Spieltests vom 2026-11-13; Gründungspunkte Normal (25) im Spieltest; Texte der 24 behobenen Abenteuer-Lücken (C5/C7) prüfen ([Spielgefühl und Balancing](beobachtungen/spielgefuehl-und-balancing.md)).
- Freiwillig: Repo öffentlich stellen und Pages-Quelle „GitHub Actions“; Dependabot.

Offene Balancefragen (Spieltest-Feinabstimmung, Spätspiel-Gold): [Balancing](balancing.md), [Spielgefühl und Balancing](beobachtungen/spielgefuehl-und-balancing.md), [Wettbewerbe](beobachtungen/wettbewerbe.md).

## Arbeitsweise, die nicht in den Regeln steht

- Zusammenführen, Abschlussprüfung, Push und Aufräumen eines Abschnitts: [Skill `abschnitt-abschliessen`](../.agents/skills/abschnitt-abschliessen/SKILL.md). Unteragenten arbeiten nach den Regeln in [AGENTS.md](../AGENTS.md#unteragenten-und-token-sparen), bei paralleler Arbeit in eigenen Worktrees mit eigenem Zweig; sie mergen und pushen nicht.
- Der Rechenserver ist nicht immer an: [Skill `rechenserver`](../.agents/skills/rechenserver/SKILL.md). Auf ihm bleibt unter `/tmp/drachen/` nichts liegen, was nicht mehr gebraucht wird.
- Bilder erzeugt der Agent direkt (Nano Banana oder Qwen-Image 2.1 je nach Aufgabe). **Wird Qwen-Image gebraucht und der Rechenserver ist aus, dem Auftraggeber Bescheid geben, statt still auf Nano Banana auszuweichen.** Bilder nur zum Ansehen entstehen nur auf Anforderung.
- Entscheidungen des Auftraggebers werden mit Datum als seine vermerkt, Vorschläge als „abzunehmen“; im Gespräch wählt er gern aus Optionen im Auswahldialog.
