# Stand der Arbeit

Zuerst lesen, wenn eine Sitzung neu einsteigt. Kurz halten: nur, was gerade läuft, was als Nächstes kommt und was beim Auftraggeber liegt. Alles andere steht in [Roadmap](roadmap.md), [Beobachtungen](beobachtungen/README.md) und den ADRs. Nach jedem abgeschlossenen Abschnitt aktualisieren; Erledigtes löschen, nicht sammeln.

Stand: 2026-11-16. `main` ist gepusht: Trainingsplatz und Trophäenzimmer stehen im Spiel (beide mit Platzhalter-Bildern), dazu die Erholung nach verlorenem Grafikkontext; Abschlussprüfung ohne Befund.

## Läuft gerade

- Zweig `abenteuer-teil3` (fertig und geprüft, **wartet auf den Auftraggeber**): Werkbank mit Esse im Labor (Panorama) und Expeditionen, ADR 0025. Gebaut ist „der Drache geht auf Expedition“, der Entwurf sagt „ein Leiter geht, der Drache bleibt“ – das stammt aus dem Auftrag der Hauptsitzung, nicht vom Auftraggeber. Erst nach seiner Entscheidung zusammenführen (vorher `main` hineinführen und Abschlussprüfung; neue Ausgaben dort über `preisNachGrad` aus `stellwerte.ts` führen).
- Zweig `zimmer-und-abenteuer-bilder`: gemalte Bilder für Trophäenzimmer (drei Stufen), Tür im Kontor, Schätze, Championpokal, Meisterurkunde, Wandkarte, Abenteuerbuch; Abnahme unter `packages/app/screenshots/zimmer-abnahme/`.

Solange ein Bilder-Agent erzeugt, die Abschlussprüfung mit `--lokal` fahren: Zweimal verloren Tests auf dem Server dabei die Grafikkarte.

Arbeitsweise für Zweige: je Agent ein eigener Worktree (`.claude/worktrees/`) mit eigenem Zweig; sie mergen und pushen nicht selbst. Zusammenführen: Zweig für Zweig nach `main` mergen (die Dateien in `design/beobachtungen/` haben einen union-Merge; danach auf doppelte Zeilen sehen), dann Tests, Typprüfung und `werkzeuge/abschluss.sh`, dann pushen (Regel in der [`CLAUDE.md`](../CLAUDE.md)). Fertige Worktrees und Zweige danach entfernen.

## Als Nächstes, in dieser Reihenfolge

1. **Trainingsplatz und weitere Techniken** stehen im Spiel, mit gemalten Bildern (ADR 0022, Vorführstand `?demo=trainingsplatz`); offen ist die Abnahme (vorläufige Wahlen; Maßstab der Anlagen, Großer Flugparcours, Größe auf der Übersicht).
2. **Leistung:** Zwei Runden sind drin (Messwerkzeug `werkzeuge/leistung/`, ein Befehl: `node werkzeuge/leistung/messen.mjs`; Zuchtbuch 4,8 → 0,5 s, Stall 2,0 → 0,7 s, Langzeit-Probe 7,1 → 2,9 s; Schuppenmuster werden im Leerlauf vorgerechnet). Beim Auftraggeber: Bewegung bei offenem Fenster anhalten; rund 1 MB Texturen aus Stufe 1 in Stufe 2 (ändert ADR 0020). Der Grafikspeicher je Browser gehört fast ganz dem Browser; Einsparungen wären sichtbar ([Technik und Pflege](beobachtungen/technik-und-pflege.md), Abschnitt „Leistung“).
4. **Kampf** als vierte Disziplin: Die Entscheidungsvorlage liegt beim Auftraggeber (Ton, Spielform, Modus, Verletzungen, Werte, Arten, Umfang; Empfehlung: Bänderkampf, rundenweise mit Ansage und Kraftvorrat, Einzelkampf und später Baum der Meisterschaft, Erschöpfung und leichte Blessur). Erst nach seiner Antwort beginnen; dann ADR.
5. **Abenteuer im vollen Umfang:** Teil 1 (Trophäenzimmer, `?demo=trophaeenzimmer`) und Teil 2 (Abenteuerbuch, Schatzsuchen, Proben, „Karte lesen“, Karte im Kontor; ADR 0024, `?demo=abenteuer`) stehen im Spiel. Offen: ihre Bilder (Liste in [Räume und Bilder](beobachtungen/raeume-und-bilder.md); nach den Trainingsplatz-Bildern in einem Durchgang), die Abnahme der Inhalte (Namen, Texte, Preise) und Teil 3: Werkbank mit Esse und Expeditionen ([Abenteuer](systeme/abenteuer.md)). Nicht gebaut: das lange Abenteuer, Beinamen, verborgene Ziele.
6. **Rest von Phase 5:** Die Entscheidungsvorlage liegt beim Auftraggeber (Gespräch vom 2026-11-16/17). Empfohlene Reihenfolge: Rivalen (fünf der acht Gestüte bekommen ein Gesicht und je einen wiederkehrenden Drachen), Kampf, Markt und Aufträge (Lieferaufträge), Schlag und Rasse klein (Zuchtschau; braucht vorher den Umbau F7 an Kalender und Titeln), Spielstart mit drei Schwierigkeitsgraden (die Stellwerte laufen seit F13 über `stellwerte.ts`; Grade selbst sind nicht gebaut). Nichts davon beginnen, bevor er entschieden hat.

## Liegt beim Auftraggeber

- **Spieltest der neuen Wertung**, vor allem Zielschießen (Abstimmung), dazu Rennen, Schau, Kiefergelenk (Gähnen), Ladebildschirm. Danach Stellwerte nachziehen (`daten/minispiele.ts`, ADR 0021).
- **CI:** Der Job `browser` fährt jetzt nur den Rauchtest (`@rauch`, Ziel rund fünf Minuten; vorher der gekürzte Durchspieltest, rund 21 Minuten). Nach dem nächsten Push auf `main` Dauer und Ergebnis ansehen. Von hier aus nicht einsehbar (kein `gh`).
- **Abnahme:** neue Bilder (`packages/app/screenshots/platzhalter-abnahme/`: Richter, Pokale, Aushang, Schreiberin, Schießmeister); Größe des Drachen im Zielschießen nach dem Entzerren (`screenshots/zielschiessen-drache/`); vorläufige Wahlen zum Trainingsplatz (ADR 0022) und zum Trophäenzimmer (ADR 0023; offen u. a. Drachenhorn, Farbschlag, Tausch am Ehrenplatz).
- **Entscheidungen:** Vorlage zum Kampf (sieben Punkte, im Gespräch vom 2026-11-16); Wahlen zum Trophäenzimmer in der App (Blick im Kontor-Schrank, Lage der Möbel, Tausch am Ehrenplatz).
- **Regelvorschläge der Wartbarkeitsprüfung** (nur er ändert die `CLAUDE.md`-Regeln): Minispiele in App-Regel 5; Abwesenheit bei Expeditionen und Lesen über `stellwerte.ts` in den Kern-Regeln.
- Freiwillig: Repo öffentlich stellen und Pages-Quelle „GitHub Actions“; Dependabot.

## Arbeitsweise, die nicht in den Regeln steht

- Größere Arbeit geht an Unteragenten, parallel in eigenen Worktrees mit eigenem Zweig; die Hauptsitzung prüft (Tests, Typprüfung, gezielte Bilder), führt zusammen, pusht und berichtet.
- Der Rechenserver ist nicht immer an: [Skill `rechenserver`](../.claude/skills/rechenserver/SKILL.md). Auf ihm bleibt unter `/tmp/drachen/` nichts liegen, was nicht mehr gebraucht wird (das Verzeichnis liegt im Arbeitsspeicher).
- Bilder nur zum Ansehen entstehen nur auf Anforderung des Auftraggebers.
