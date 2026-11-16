# Stand der Arbeit

Zuerst lesen, wenn eine Sitzung neu einsteigt. Kurz halten: nur, was gerade läuft, was als Nächstes kommt und was beim Auftraggeber liegt. Alles andere steht in [Roadmap](roadmap.md), [Beobachtungen](beobachtungen/README.md) und den ADRs. Nach jedem abgeschlossenen Abschnitt aktualisieren; Erledigtes löschen, nicht sammeln.

Stand: 2026-11-16. `main` ist gepusht: Trainingsplatz und Trophäenzimmer stehen im Spiel (beide mit Platzhalter-Bildern), dazu die Erholung nach verlorenem Grafikkontext; Abschlussprüfung ohne Befund.

## Läuft gerade

- Zweig `trainingsplatz-bilder`: Panorama, Anlagen und Übersichtsbild über den Bildserver; bis dahin Platzhalter.
- Zweig `abenteuer-teil3`: Werkbank mit Esse im Labor und Expeditionen, Kern und App, mit Platzhaltern.

Arbeitsweise für Zweige: je Agent ein eigener Worktree (`.claude/worktrees/`) mit eigenem Zweig; sie mergen und pushen nicht selbst. Zusammenführen: Zweig für Zweig nach `main` mergen (die Dateien in `design/beobachtungen/` haben einen union-Merge; danach auf doppelte Zeilen sehen), dann Tests, Typprüfung und `werkzeuge/abschluss.sh`, dann pushen (Regel in der [`CLAUDE.md`](../CLAUDE.md)). Fertige Worktrees und Zweige danach entfernen.

## Als Nächstes, in dieser Reihenfolge

1. **Trainingsplatz und weitere Techniken** stehen im Spiel (ADR 0022, Vorführstand `?demo=trainingsplatz`); offen sind die Bilder und die Abnahme der vorläufigen Wahlen.
2. **Leistung:** Erste Runde ist drin (Messwerkzeug `werkzeuge/leistung/`, ein Befehl: `node werkzeuge/leistung/messen.mjs`; Zuchtbuch 4,8 → 1,4 s, Stall 2,0 → 0,7 s, Langzeit-Probe 7,1 → 2,9 s). Als Nächstes, für Spieler unsichtbar: Schuppenmuster im Leerlauf vorab rechnen; in der CI die beschleunigte 2D-Leinwand abschalten. Beim Auftraggeber: Bewegung bei offenem Fenster anhalten; rund 1 MB Texturen aus Stufe 1 in Stufe 2 (ändert ADR 0020). Offen: Grafikspeicher je Browser unverändert; „Eine Woche“ mit Software-Rendering bis zur Ruhe etwas langsamer, Ursache ungeklärt ([Technik und Pflege](beobachtungen/technik-und-pflege.md), Abschnitt „Leistung“).
4. **Kampf** als vierte Disziplin: Die Entscheidungsvorlage liegt beim Auftraggeber (Ton, Spielform, Modus, Verletzungen, Werte, Arten, Umfang; Empfehlung: Bänderkampf, rundenweise mit Ansage und Kraftvorrat, Einzelkampf und später Baum der Meisterschaft, Erschöpfung und leichte Blessur). Erst nach seiner Antwort beginnen; dann ADR.
5. **Abenteuer im vollen Umfang:** Teil 1 (Trophäenzimmer, `?demo=trophaeenzimmer`) und Teil 2 (Abenteuerbuch, Schatzsuchen, Proben, „Karte lesen“, Karte im Kontor; ADR 0024, `?demo=abenteuer`) stehen im Spiel. Offen: ihre Bilder (Liste in [Räume und Bilder](beobachtungen/raeume-und-bilder.md); nach den Trainingsplatz-Bildern in einem Durchgang), die Abnahme der Inhalte (Namen, Texte, Preise) und Teil 3: Werkbank mit Esse und Expeditionen ([Abenteuer](systeme/abenteuer.md)). Nicht gebaut: das lange Abenteuer, Beinamen, verborgene Ziele.
6. Rivalen, Markt und Aufträge, Schlag und Rasse, Spielstart mit Schwierigkeitsgraden ([Roadmap](roadmap.md), Phase 5).

## Liegt beim Auftraggeber

- **Spieltest der neuen Wertung**, vor allem Zielschießen (Abstimmung), dazu Rennen, Schau, Kiefergelenk (Gähnen), Ladebildschirm. Danach Stellwerte nachziehen (`daten/minispiele.ts`, ADR 0021).
- **CI:** Der Job `browser` fährt jetzt nur den Rauchtest (`@rauch`, Ziel rund fünf Minuten; vorher der gekürzte Durchspieltest, rund 21 Minuten). Nach dem nächsten Push auf `main` Dauer und Ergebnis ansehen. Von hier aus nicht einsehbar (kein `gh`).
- **Abnahme:** neue Bilder (`packages/app/screenshots/platzhalter-abnahme/`: Richter, Pokale, Aushang, Schreiberin, Schießmeister); Größe des Drachen im Zielschießen nach dem Entzerren (`screenshots/zielschiessen-drache/`); vorläufige Wahlen zum Trainingsplatz (ADR 0022) und zum Trophäenzimmer (ADR 0023; offen u. a. Drachenhorn, Farbschlag, Tausch am Ehrenplatz).
- **Entscheidungen:** Vorlage zum Kampf (sieben Punkte, im Gespräch vom 2026-11-16); Wahlen zum Trophäenzimmer in der App (Blick im Kontor-Schrank, Lage der Möbel, Tausch am Ehrenplatz).
- Freiwillig: Repo öffentlich stellen und Pages-Quelle „GitHub Actions“; Dependabot.

## Arbeitsweise, die nicht in den Regeln steht

- Größere Arbeit geht an Unteragenten, parallel in eigenen Worktrees mit eigenem Zweig; die Hauptsitzung prüft (Tests, Typprüfung, gezielte Bilder), führt zusammen, pusht und berichtet.
- Der Rechenserver ist nicht immer an: [Skill `rechenserver`](../.claude/skills/rechenserver/SKILL.md). Auf ihm bleibt unter `/tmp/drachen/` nichts liegen, was nicht mehr gebraucht wird (das Verzeichnis liegt im Arbeitsspeicher).
- Bilder nur zum Ansehen entstehen nur auf Anforderung des Auftraggebers.
