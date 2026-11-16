# Stand der Arbeit

Zuerst lesen, wenn eine Sitzung neu einsteigt. Kurz halten: nur, was gerade läuft, was als Nächstes kommt und was beim Auftraggeber liegt. Alles andere steht in [Roadmap](roadmap.md), [Beobachtungen](beobachtungen/README.md) und den ADRs. Nach jedem abgeschlossenen Abschnitt aktualisieren; Erledigtes löschen, nicht sammeln.

Stand: 2026-11-16. `main` ist gepusht: Trainingsplatz und Trophäenzimmer stehen im Spiel (beide mit Platzhalter-Bildern), dazu die Erholung nach verlorenem Grafikkontext; Abschlussprüfung ohne Befund.

## Läuft gerade

- Zweige `kampf-kern` (fertig), `kampf-darstellung` (fertig) und `kampf-app` (läuft, führt beide zusammen): der Kampf als vierte Disziplin (ADR 0028). Kommt erst nach `main`, wenn das Minispiel spielbar ist; danach die Bilder (Kampfring, Aushang, Pokal, Arenameister, Verband).
- Der **Himmelsdrache** ist als fünfte spielbare Art in `main` (ADR 0029, `?demo=himmelsdrache`). Für den Kampf sind beim Zusammenführen nachzutragen: `NPC_ARTWERTE.himmelsdrache` um Konstitution, Mut, Aggression (gemessen 35 / 40 / 25) und `kampfArten.himmelsdrache` je Liga (Vorschlag 0).
- Zweig `kontor-arbeitswand`: Trophäen aus dem Kontor entfernen (auch die kleine zweite Bildfassung), Pinnwand mit Übersichtsfenster, Aktenschrank mit den Dossiers der Rivalen; mit Skizzen, danach das Kontor in drei Stufen neu malen.

Solange ein Bilder-Agent erzeugt, die Abschlussprüfung mit `--lokal` fahren: Zweimal verloren Tests auf dem Server dabei die Grafikkarte.

Arbeitsweise für Zweige: je Agent ein eigener Worktree (`.claude/worktrees/`) mit eigenem Zweig; sie mergen und pushen nicht selbst. Zusammenführen: Zweig für Zweig nach `main` mergen (die Dateien in `design/beobachtungen/` haben einen union-Merge; danach auf doppelte Zeilen sehen), dann Tests, Typprüfung und `werkzeuge/abschluss.sh`, dann pushen (Regel in der [`CLAUDE.md`](../CLAUDE.md)). Fertige Worktrees und Zweige danach entfernen.

## Als Nächstes, in dieser Reihenfolge

1. **Trainingsplatz und weitere Techniken** stehen im Spiel, mit gemalten Bildern (ADR 0022, Vorführstand `?demo=trainingsplatz`); offen ist die Abnahme (vorläufige Wahlen; Maßstab der Anlagen, Großer Flugparcours, Größe auf der Übersicht).
2. **Leistung:** Zwei Runden sind drin (Messwerkzeug `werkzeuge/leistung/`, ein Befehl: `node werkzeuge/leistung/messen.mjs`; Zuchtbuch 4,8 → 0,5 s, Stall 2,0 → 0,7 s, Langzeit-Probe 7,1 → 2,9 s; Schuppenmuster werden im Leerlauf vorgerechnet). Beim Auftraggeber: Bewegung bei offenem Fenster anhalten; rund 1 MB Texturen aus Stufe 1 in Stufe 2 (ändert ADR 0020). Der Grafikspeicher je Browser gehört fast ganz dem Browser; Einsparungen wären sichtbar ([Technik und Pflege](beobachtungen/technik-und-pflege.md), Abschnitt „Leistung“).
4. **Kampf** als vierte Disziplin: Die Entscheidungsvorlage liegt beim Auftraggeber (Ton, Spielform, Modus, Verletzungen, Werte, Arten, Umfang; Empfehlung: Bänderkampf, rundenweise mit Ansage und Kraftvorrat, Einzelkampf und später Baum der Meisterschaft, Erschöpfung und leichte Blessur). Erst nach seiner Antwort beginnen; dann ADR.
5. **Abenteuer im vollen Umfang** steht im Spiel: Teil 1 Trophäenzimmer (überarbeitet und neu gemalt, ADR 0026: Abschnitte, Ehrenplätze, Ziehen im Raum, Schaustücke in hoher Auflösung), Teil 2 Abenteuerbuch, Schatzsuchen, Proben, „Karte lesen“ (ADR 0024, `?demo=abenteuer`), Teil 3 Werkbank mit Esse und Expeditionen (ADR 0025, `?demo=expedition`; der Drache geht mit – Entscheidung des Auftraggebers vom 2026-11-17 –, Güte des Ausgangs, Kundschafterin, Glücksbringer als auf Expeditionen begrenzte Ausnahme, eine Wildfang-Expedition). Offen: Abnahme der Inhalte und Zahlen; das lange Abenteuer, Beinamen, verborgene Ziele. Idee des Auftraggebers für später: epische Abenteuer (Skelettdrache, sieben Phylakterien) mit einem neuen Abschnitt des Trophäenzimmers als Belohnung.
6. **Rest von Phase 5:** **Rivalen** stehen im Spiel (ADR 0027, `?demo=rivalen`): fünf Züchter mit Aushängeschild-Drachen, Bilanz, Briefe; Namen und Charaktere sind Vorschläge und liegen beim Auftraggeber, die fünf Porträts erst danach malen. Der **Kampf** läuft im Kern (vom Auftraggeber am 2026-11-17 angenommen: Bänderkampf, rundenweise mit Ansage und Kraftvorrat, Einzelkampf, später Baum der Meisterschaft, Erschöpfung und seltene leichte Blessur, Kampfring, Arenameister, drei Ringregeln). Entschieden am 2026-11-17: Der **Himmelsdrache** wurde als fünfte spielbare Art vorgezogen und ist umgesetzt, Ricarda Kaltfurt züchtet ihn (abzunehmen: Rufschwelle 40, Idealstandard mit dem neuen Merkmal „Schillern“, Opal 15 % im Wildbestand, acht Gastgestüte); die **Gründerwerkstatt** bleibt in 1.0, Ideal-Allele sind erlaubt, wenn die Punkte reichen, mit drei Voreinstellungen der Startpunkte (Schwer, Normal, Sandbox – dort ist alles erlaubt); das **Kontor** bekommt statt der Trophäen eine Pinnwand (wenige Zettel im Raum, Klick öffnet die Übersicht: Aufträge, Hinweise, wer unterwegs ist, nächster Festtag, Zeitungsausschnitte zu Rivalen) und einen Aktenschrank mit den Dossiers der Rivalen; Aufträge hängen öffentlich in der Stadt aus, kommen persönlich per Brief oder über Gerüchte; im Rivalenbrief steht das Siegel des Rivalen. Noch offen bei ihm: Lohn der Aufträge und Deckgebühren, Schlag und Rasse (braucht vorher den Umbau F7), Zahl und Stellgrößen der Schwierigkeitsgrade (Stellwerte laufen über `stellwerte.ts`).

## Liegt beim Auftraggeber

- **Spieltest der neuen Wertung**, vor allem Zielschießen (Abstimmung), dazu Rennen, Schau, Kiefergelenk (Gähnen), Ladebildschirm. Danach Stellwerte nachziehen (`daten/minispiele.ts`, ADR 0021).
- **CI:** Der Rauchtest läuft auf GitHub grün in rund 2:30 min (Auskunft des Auftraggebers, 2026-11-17).
- **Abnahme:** neue Bilder (`packages/app/screenshots/platzhalter-abnahme/`: Richter, Pokale, Aushang, Schreiberin, Schießmeister); Größe des Drachen im Zielschießen nach dem Entzerren (`screenshots/zielschiessen-drache/`); vorläufige Wahlen zum Trainingsplatz (ADR 0022) und zum Trophäenzimmer (ADR 0023; offen u. a. Drachenhorn, Farbschlag, Tausch am Ehrenplatz).
- **Entscheidungen:** Vorlage zum Kampf (sieben Punkte, im Gespräch vom 2026-11-16); Wahlen zum Trophäenzimmer in der App (Blick im Kontor-Schrank, Lage der Möbel, Tausch am Ehrenplatz).
- **Regelvorschläge der Wartbarkeitsprüfung** (nur er ändert die `CLAUDE.md`-Regeln): Minispiele in App-Regel 5; Abwesenheit bei Expeditionen und Lesen über `stellwerte.ts` in den Kern-Regeln.
- Freiwillig: Repo öffentlich stellen und Pages-Quelle „GitHub Actions“; Dependabot.

## Arbeitsweise, die nicht in den Regeln steht

- Größere Arbeit geht an Unteragenten, parallel in eigenen Worktrees mit eigenem Zweig; die Hauptsitzung prüft (Tests, Typprüfung, gezielte Bilder), führt zusammen, pusht und berichtet.
- Der Rechenserver ist nicht immer an: [Skill `rechenserver`](../.claude/skills/rechenserver/SKILL.md). Auf ihm bleibt unter `/tmp/drachen/` nichts liegen, was nicht mehr gebraucht wird (das Verzeichnis liegt im Arbeitsspeicher).
- Bilder nur zum Ansehen entstehen nur auf Anforderung des Auftraggebers.
