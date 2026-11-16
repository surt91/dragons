# Stand der Arbeit

Zuerst lesen, wenn eine Sitzung neu einsteigt. Kurz halten: nur, was gerade läuft, was als Nächstes kommt und was beim Auftraggeber liegt. Alles andere steht in [Roadmap](roadmap.md), [Beobachtungen](beobachtungen/README.md) und den ADRs. Nach jedem abgeschlossenen Abschnitt aktualisieren; Erledigtes löschen, nicht sammeln.

Stand: 2026-11-16. `main` ist gepusht: Trainingsplatz und Trophäenzimmer stehen im Spiel (beide mit Platzhalter-Bildern), dazu die Erholung nach verlorenem Grafikkontext; Abschlussprüfung ohne Befund.

## Läuft gerade

- Zweig `kampfliga`: Umbau der Kampfwertung nach dem Auftraggeber (2026-11-17) – fester Punktwert je Sieg, Tabelle je Gestüt und Ligastufe, fester Spielplan (sieben Rivalen je Stufe und Jahr, sieben Spieltage), Siegprämie, Ligapokal am Jahresende; der Ligakampf darf zusätzlich zum einen selbst geführten Start selbst ausgetragen werden. Schritt 2 danach: das Turnier in Woche 11 mit eigenem Pokal.
- Das **Kontor mit Arbeitswand** ist in `main` (ADR 0030, `?demo=kontor#/kontor`): Pinnwand mit Übersicht, Aktenschrank mit Dossiers, Trophäen nur noch im Trophäenzimmer. Abzunehmen: Zettel wirken klein (Vorschlag 1,2-fach mit neuen Plätzen); wann ein Rivale als „begegnet“ gilt; Kurznamen der Gestüte für Schlagzeilen; der Bautisch lässt sich nur rücken, wenn die Arbeitswand schmaler wird.
- Zweig `abenteuer-kern`: ADR 0032 (Abenteuer für 1.0: Horn, Bannstücke, Szenenbilder) und die Mechanik im Kern – zwei bis vier Wahlen, vom Drachen geöffnete Wahlen, Folgeszenen am selben Tag, Abenteuer als Tabelle, Beiname. Neue Geschichten kommen erst mit ihren Bildern nach `main`.
- Zweig `wappen`: Farbgitter, mehr Symbole, eigenes Siegel mit Symbol.
- **Zuschnitt für 1.0** hat der Auftraggeber am 2026-11-17 Punkt für Punkt entschieden; er steht in der [Roadmap](roadmap.md) unter Phase 5 (Markt und Aufträge klein, Schlag und Rasse nach 1.0, Altersklassen nur Idee, Drachenleben, Labor mit Codex, Malerin mit Porträts und verschlossenem Atelier, Ahnengalerie-Gebäude entfällt). Reihenfolge danach: Rivalen-Begegnung und Kampfturnier, Szenenbild im Ausflugsfenster mit Probebild, Horn-Abenteuer, Eigenheiten und Abschied, Lieferaufträge und Deckanfragen, Geräte und Codex, Hort, Atelier.
- In `main` seit 2026-11-17 (`befunde-kontor`): Trainingsplatz auf der Übersicht vom Kontor abgerückt, Abenteuerbuch auf dem Schreibtisch neu gemalt (abzunehmen: kleiner als vorher), Schwer verstellt auch das laufende Spiel.

Die Abschlussprüfung läuft ohne `--lokal`: Das Skript wählt nach dem freien Grafikspeicher des Rechenservers Worker oder den lokalen Lauf, auch wenn gerade Bilder erzeugt werden. Scheitert ein Lauf auf dem Server (etwa „Grafikkarte verloren“), einmal mit `--lokal` wiederholen. (vom Auftraggeber entschieden, 2026-11-17)

Arbeitsweise für Zweige: je Agent ein eigener Worktree (`.claude/worktrees/`) mit eigenem Zweig; sie mergen und pushen nicht selbst. Zusammenführen: Zweig für Zweig nach `main` mergen (die Dateien in `design/beobachtungen/` haben einen union-Merge; danach auf doppelte Zeilen sehen), dann Tests, Typprüfung und `werkzeuge/abschluss.sh`, dann pushen (Regel in der [`CLAUDE.md`](../CLAUDE.md)). Fertige Worktrees und Zweige danach entfernen.

## Als Nächstes, in dieser Reihenfolge

1. **Trainingsplatz und weitere Techniken** stehen im Spiel, mit gemalten Bildern (ADR 0022, Vorführstand `?demo=trainingsplatz`); offen ist die Abnahme (vorläufige Wahlen; Maßstab der Anlagen, Großer Flugparcours, Größe auf der Übersicht).
2. **Leistung:** Zwei Runden sind drin (Messwerkzeug `werkzeuge/leistung/`, ein Befehl: `node werkzeuge/leistung/messen.mjs`; Zuchtbuch 4,8 → 0,5 s, Stall 2,0 → 0,7 s, Langzeit-Probe 7,1 → 2,9 s; Schuppenmuster werden im Leerlauf vorgerechnet). Beim Auftraggeber: Bewegung bei offenem Fenster anhalten; rund 1 MB Texturen aus Stufe 1 in Stufe 2 (ändert ADR 0020). Der Grafikspeicher je Browser gehört fast ganz dem Browser; Einsparungen wären sichtbar ([Technik und Pflege](beobachtungen/technik-und-pflege.md), Abschnitt „Leistung“).
4. **Kampf** als vierte Disziplin: Die Entscheidungsvorlage liegt beim Auftraggeber (Ton, Spielform, Modus, Verletzungen, Werte, Arten, Umfang; Empfehlung: Bänderkampf, rundenweise mit Ansage und Kraftvorrat, Einzelkampf und später Baum der Meisterschaft, Erschöpfung und leichte Blessur). Erst nach seiner Antwort beginnen; dann ADR.
5. **Abenteuer im vollen Umfang** steht im Spiel: Teil 1 Trophäenzimmer (überarbeitet und neu gemalt, ADR 0026: Abschnitte, Ehrenplätze, Ziehen im Raum, Schaustücke in hoher Auflösung), Teil 2 Abenteuerbuch, Schatzsuchen, Proben, „Karte lesen“ (ADR 0024, `?demo=abenteuer`), Teil 3 Werkbank mit Esse und Expeditionen (ADR 0025, `?demo=expedition`; der Drache geht mit – Entscheidung des Auftraggebers vom 2026-11-17 –, Güte des Ausgangs, Kundschafterin, Glücksbringer als auf Expeditionen begrenzte Ausnahme, eine Wildfang-Expedition). Offen: Abnahme der Inhalte und Zahlen; das lange Abenteuer, Beinamen, verborgene Ziele. Idee des Auftraggebers für später: epische Abenteuer (Skelettdrache, sieben Phylakterien) mit einem neuen Abschnitt des Trophäenzimmers als Belohnung.
6. **Rest von Phase 5:** **Rivalen** (ADR 0027, `?demo=rivalen`) mit Porträts und Siegeln, der **Himmelsdrache** als fünfte Art (ADR 0029, `?demo=himmelsdrache`) und der **Kampf** als vierte Disziplin (ADR 0028, `?demo=kampf`; Bänderkampf, abgestimmt mit `packages/kern/werkzeuge/kampf-abstimmung.ts`) stehen im Spiel. Die Bilder des Kampfs sind gemalt (Abnahme unter `packages/app/screenshots/kampf-bilder/`; das Stadtbrett hat jetzt vier etwas kleinere Aushang-Plätze). Offen zum Kampf: der spätere Baum der Meisterschaft; der Himmelsdrache fällt im Spiegelkampf aus dem Zielbereich; der bestmögliche Pilot gewinnt 95–100 %; kein Start erschöpft (anders als vom Auftraggeber angenommen). Danach: Markt und Aufträge (Richtung des Auftraggebers: öffentlich in der Stadt, persönlich per Brief, über Gerüchte; angenommene an der Pinnwand), Schlag und Rasse (braucht vorher den Umbau F7), Der **Spielstart** steht im Spiel (ADR 0031, `?gruenden=1`): Urkunde mit Wappen, Startwahl klassisch / Gründungsmarkt / Gründerwerkstatt, Voreinstellungen Schwer, Normal, Sandbox (wirken bisher nur auf die Gründung). Beim Auftraggeber: ob und wie die Voreinstellungen das laufende Spiel verstellen (Vorlage in ADR 0031, Empfehlung „Schwer A“; eine Zeile je Grad in `SCHWIERIGKEITEN`), die Punktwerte (0 / 25 / frei).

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
