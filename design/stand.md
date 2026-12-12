# Stand der Arbeit

Zuerst lesen, wenn eine Sitzung neu einsteigt. Kurz halten nach den Regeln für Arbeitsdokumente in [AGENTS.md](../AGENTS.md#aufbau).

Stand: 2026-12-12. Kern-1.0, Phase 6, die Notizen 10, Block J, die Taskliste Abnahme 1.0 (Blöcke F–K), die Leibhaut und die Einheitlichen Drachen (E1–E7, F1–F8) sind auf `main`. Seit E1 (ADR 0038) laden Spielstände von vor dem 2026-12-04 nicht mehr; bis 1.0 können Formänderungen Stände erneut ungültig machen.

## Gerade in Arbeit

- Keine.

## Hier weitermachen

1. **Dritte Korrekturrunde** (2026-12-11): alle Punkte umgesetzt; offen noch Abschlussprüfung und Push.
2. **Grauschwinge-Überarbeitung (entschieden 2026-12-12, vor 1.0):** Sockel-Hover-Bug und Gewölbe-/Bannstück-Überarbeitung umgesetzt; offen noch die **6 restlichen 3:2-Szenenbilder** (`handschuh-bode`, `handschuh-schwarm`, `namensband-kreide`, `odila-name`, `steinei-meiler`, `steinei-asche` in `AUSFLUG_SZENEN_ERSATZBILD`, nach Kontingent-Reset) sowie Abschlussprüfung und Push ([Räume und Bilder](beobachtungen/raeume-und-bilder.md)).
3. **Hof-Übersicht – Ränder vor 1.0 (Auftraggeber 2026-12-12):** Unsaubere Ränder aller Hof-Gebäude/-Objekte (z. B. Stall 1) makellos nachbessern – per Nano Banana oder Bildserver; moderate Änderungen ok, Güte darf nur steigen ([Roadmap](roadmap.md), [Räume und Bilder](beobachtungen/raeume-und-bilder.md)).
4. **Abnahme vor 1.0:** Punkte „zur Abnahme“ in den [Beobachtungen](beobachtungen/README.md) (Proben-Strecken Q1–Q9, Grauschwinge im Kampf, P7, Kampf-Breite, Kontaktbögen) und [Abnahme im Devserver](abnahme-1-0-devserver.md); Titelvorschläge in [Titelideen](titelideen.md).
5. **Abschluss:** Befunde umsetzen, Spieltitel & Veröffentlichung klären, mit 1.0 `version-7.json` einfrieren ([Technik und Pflege](beobachtungen/technik-und-pflege.md)), danach **Firefox-Prüflauf** (`./werkzeuge/abschluss.sh --firefox`).

## Liegt beim Auftraggeber

- **Abnahme vor 1.0:** [Abnahme im Devserver](abnahme-1-0-devserver.md) (Teile 1–3 abgenommen am 2026-12-11, offen dort nur der Raumumbau im Atelier, seit 2026-12-11 mit freierem Verfahren); lokale Bildliste `packages/app/screenshots/zur-abnahme-2026-12-11.md` (K und H abgenommen am 2026-12-11; offen nur Teil G ohne Bild); neuer Porträt-Kontaktbogen (`packages/app/screenshots/portraets/kontaktbogen.png` und `orte.png`) mit den drei neuen Porträts (`verband`, `zuechter-kaltfurt`, `anatomin`) und der neuen Laborfigur `labor/anatomin`.
- **Spieltest:** Punkte 7–12 des Spieltests vom 2026-11-13; Gründungspunkte Normal (25) im Spieltest; Texte der 24 behobenen Abenteuer-Lücken (C5/C7) prüfen ([Spielgefühl und Balancing](beobachtungen/spielgefuehl-und-balancing.md)).
- Freiwillig: Repo öffentlich stellen und Pages-Quelle „GitHub Actions“; Dependabot.

Offene Balancefragen (Spieltest-Feinabstimmung, Spätspiel-Gold): [Balancing](balancing.md), [Spielgefühl und Balancing](beobachtungen/spielgefuehl-und-balancing.md), [Wettbewerbe](beobachtungen/wettbewerbe.md).

## Arbeitsweise, die nicht in den Regeln steht

- Zusammenführen, Abschlussprüfung, Push und Aufräumen eines Abschnitts: [Skill `abschnitt-abschliessen`](../.agents/skills/abschnitt-abschliessen/SKILL.md). Unteragenten arbeiten nach den Regeln in [AGENTS.md](../AGENTS.md#unteragenten-und-token-sparen), bei paralleler Arbeit in eigenen Worktrees mit eigenem Zweig; sie mergen und pushen nicht.
- Der Rechenserver ist nicht immer an: [Skill `rechenserver`](../.agents/skills/rechenserver/SKILL.md). Auf ihm bleibt unter `/tmp/drachen/` nichts liegen, was nicht mehr gebraucht wird.
- Bilder erzeugt der Agent direkt (Nano Banana oder Qwen-Image 2.1 je nach Aufgabe). **Wird Qwen-Image gebraucht und der Rechenserver ist aus, dem Auftraggeber Bescheid geben, statt still auf Nano Banana auszuweichen.** Bilder nur zum Ansehen entstehen nur auf Anforderung.
- Entscheidungen des Auftraggebers werden mit Datum als seine vermerkt, Vorschläge als „abzunehmen“; im Gespräch wählt er gern aus Optionen im Auswahldialog.
