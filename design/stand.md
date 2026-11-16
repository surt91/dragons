# Stand der Arbeit

Zuerst lesen, wenn eine Sitzung neu einsteigt. Kurz halten: nur, was gerade läuft, was als Nächstes kommt und was beim Auftraggeber liegt. Alles andere steht in [Roadmap](roadmap.md), [Beobachtungen](beobachtungen/README.md) und den ADRs. Nach jedem abgeschlossenen Abschnitt aktualisieren; Erledigtes löschen, nicht sammeln.

Stand: 2026-11-17, Arbeit unterbrochen (Kontingent des Auftraggebers). `main` ist gepusht und geprüft. Drei Zweige sind fertig gebaut, aber noch nicht zusammengeführt; es läuft kein Agent mehr.

## Hier weitermachen

Drei Zweige liegen in eigenen Worktrees unter `.claude/worktrees/` (zwei davon noch gesperrt: vor dem Entfernen `git worktree unlock`). Reihenfolge des Zusammenführens: `kampfliga`, `wappen`, `abenteuer-kern`; danach **eine** Abschlussprüfung an `main`, dann pushen, Worktrees und Zweige entfernen.

1. **`kampfliga`** (`ab48074`): Liga mit 2/1/0 Punkten, Tabelle je Gestüt und Stufe, fester Spielplan, Siegprämie, Ligapokal; die Lupe auf den Gegnerdrachen im Kampf ist entfernt (Wunsch des Auftraggebers). Tests und Typprüfung grün, Langzeit-Probe ohne Kampf byte-gleich. Offen: Ergebnis der Abschlussprüfung an `ab48074` in `/tmp/kl/abschluss3.log` lesen (lief beim Abbruch noch; fehlt die Datei, neu fahren). Der Zweig hat ein **ADR 0032** angelegt – dieselbe Nummer wie das Abenteuer-ADR: eines beim Zusammenführen auf 0033 umbenennen und alle Verweise nachziehen. Bilder: `packages/app/screenshots/kampfliga/`.
2. **`wappen`** (`704bb14`): Farbgitter mit 20 Farben, 24 Figuren, gemaltes Siegel je Figur in den Wappenfarben. Tests, Typprüfung, Rauchtest grün. Abschlussprüfung an `704bb14`: 361 grün, **eine rot: `70f-werkstatt-sandbox`**. Laut Agent ist sie auch auf `main` rot und nicht von ihm – das ist ungeprüft: zuerst gezielt auf `main` laufen lassen (`npx playwright test oberflaeche -g 70f-werkstatt-sandbox` im Paket `app`), Ursache beheben. Bilder: `packages/app/screenshots/wappen/`. Abzunehmen: Palette, Figuren, Namen.
3. **`abenteuer-kern`** (`35f2063`): ADR 0032 (Abenteuer für 1.0) und die Mechanik im Kern – zwei bis vier Wahlen, vom Drachen geöffnete Wahl mit Vermerk, Folgeszene am selben Tag, Abenteuer als Tabelle (leer), Beinamen. Tests und Typprüfung grün, Langzeit-Probe byte-gleich. Offen im Zweig: Bildschirmfoto des Ausflugsfensters ansehen, Agent `wartbarkeit`, und zwei Entscheidungen des Auftraggebers einbauen und im ADR nachtragen (stehen in der Roadmap): Der Hinweis auf einen anderen Weg ist eine Anmerkung des Buchautors als Vermutung („Ich nehme an, dass ein starker Drache auch …“); bei einem geöffneten Weg darf stehen, weshalb er möglich war. Beispielsätze dem Auftraggeber zur Abnahme vorlegen.

Nebenbei gefunden, noch nicht behoben: Statuszeile der Leiste im Kontor bei 1280×720 abgeschnitten; `hof/briefkasten-fahne` links angeschnitten.

**Danach, in dieser Reihenfolge** (Zuschnitt für 1.0 vom Auftraggeber am 2026-11-17 entschieden, Einzelheiten in der [Roadmap](roadmap.md), Phase 5): Rivalen-Begegnung (Auslöser Zweikampf, gemeinsames Podest, Deckdienst; je mit Vorstellungs-Szene) und Kampfturnier in Woche 11 mit neu entworfenem Pokal · Szenenbild im Ausflugsfenster mit Probebild (Drache als Figur vor der Kulisse) und erste Bildlieferung · Horn-Abenteuer · Eigenheiten auf etwa 24, Abschiedsszene, Tierärztin · Lieferaufträge und Deckanfragen per Brief · Elementar-Resonator, Gemütspendel, Farbkundler, Anatomin, Codex · Hort als sichtbare Andenken · Bannstücke, Nische, Odila, mittellange Abenteuer, Kampfprobe · Atelier der Malerin (verschlossen ohne Bildserver, Porträts, Wappen ändern) · Trainingsplatz in Frühling und Herbst, Unterstand der Sonnenwiese (Vorschlag, nicht entschieden).

## Was im Spiel steht

Alles in `main`, je mit ADR und Vorführstand: Trainingsplatz und Meistertechniken (ADR 0022, `?demo=trainingsplatz`), Trophäenzimmer in Abschnitten (ADR 0026, `?demo=trophaeenzimmer`), Abenteuerbuch, Schatzsuchen und Proben (ADR 0024, `?demo=abenteuer`), Werkbank und Expeditionen (ADR 0025, `?demo=expedition`), Rivalen mit Porträts und Siegeln (ADR 0027, `?demo=rivalen`), Kampf als vierte Disziplin (ADR 0028, `?demo=kampf`), Himmelsdrache (ADR 0029, `?demo=himmelsdrache`), Kontor mit Arbeitswand (ADR 0030, `?demo=kontor#/kontor`), Spielstart mit Gründerwerkstatt (ADR 0031, `?gruenden=1`; Schwer verstellt auch das laufende Spiel).

## Liegt beim Auftraggeber

- **Abnahme, Bilder unter `packages/app/screenshots/`:** `befunde-kontor/` (neues Abenteuerbuch auf dem Schreibtisch, kleiner als vorher), `kampf-bilder/`, `platzhalter-abnahme/` (Richter, Pokale, Aushang, Schreiberin, Schießmeister), `zielschiessen-drache/`; nach dem Zusammenführen `kampfliga/` und `wappen/` (Palette, Figuren, Namen).
- **Abnahme vorläufiger Wahlen:** Trainingsplatz (ADR 0022), Trophäenzimmer (ADR 0023 und 0026), Inhalte und Zahlen der Abenteuer (ADR 0024, 0025), Namen und Texte des Abenteuer-Konzepts (ADR 0032: Grauschwinge, Odila, Stationen, Beinamen), Zettelgröße der Pinnwand.
- **Spieltest:** Wertung der Minispiele, vor allem Zielschießen; die Punkte 7–12 des Spieltests vom 2026-11-13 (umgebaut, nicht abgenommen); Schwer mit Leistungs-Gründern aus der Werkstatt (Frage in [Spielgefühl und Balancing](beobachtungen/spielgefuehl-und-balancing.md)).
- **Offene Entscheidungen:** Leistung – Bewegung bei offenem Fenster anhalten, rund 1 MB Texturen aus Stufe 1 in Stufe 2 (ändert ADR 0020); Trainingsplatz in Frühling und Herbst und Unterstand der Sonnenwiese (Vorschlag).
- **Regelvorschläge der Wartbarkeitsprüfung** (nur er ändert die `CLAUDE.md`-Regeln), noch nicht eingetragen: Schonung in Kern-Regel 12, Merklisten in App-Regel 5, Gründungsregeln in Kern-Regel 11, gespeicherte Zahlen als Form.
- Freiwillig: Repo öffentlich stellen und Pages-Quelle „GitHub Actions“; Dependabot. Am Ende der Phase steht der Firefox-Lauf an.

## Bekannte Balancefragen

Arten liegen im Preisgeld weit auseinander; der Gründungsmarkt ist stärker als der klassische Start; im Kampf fällt der Himmelsdrache im Spiegelkampf aus dem Zielbereich, und der bestmögliche Pilot gewinnt 95–100 %. Einzelheiten in [Spielgefühl und Balancing](beobachtungen/spielgefuehl-und-balancing.md) und [Wettbewerbe](beobachtungen/wettbewerbe.md).

## Arbeitsweise, die nicht in den Regeln steht

- Größere Arbeit geht an Unteragenten, parallel in eigenen Worktrees (`.claude/worktrees/`) mit eigenem Zweig; sie mergen und pushen nicht. Die Hauptsitzung prüft (Tests, Typprüfung, gezielte Bilder), führt Zweig für Zweig mit `--no-ff` zusammen (die Dateien in `design/beobachtungen/` haben einen union-Merge; danach auf doppelte Zeilen sehen), pusht, entfernt Worktree und Zweig und aktualisiert diese Datei. Bei einem Konflikt: Merge abbrechen und den Agenten `main` in seinen Zweig führen lassen.
- Abschlussprüfung nach [App-Regel 11](../packages/app/CLAUDE.md): einmal je Abschnitt, Rotes gezielt wiederholen, keine Warteschleifen – in jeden Agentenauftrag schreiben. Sie läuft ohne `--lokal`: Das Skript wählt nach dem freien Grafikspeicher des Rechenservers Worker oder den lokalen Lauf, auch wenn gerade Bilder erzeugt werden; scheitert ein Lauf auf dem Server, einmal mit `--lokal` wiederholen (vom Auftraggeber entschieden, 2026-11-17). Erwartet sind vier Zeiger-Befunde (drei im Zielschießen, einer in der Ranken-Probe).
- Der Rechenserver ist nicht immer an: [Skill `rechenserver`](../.claude/skills/rechenserver/SKILL.md). Auf ihm bleibt unter `/tmp/drachen/` nichts liegen, was nicht mehr gebraucht wird.
- Bilder nur zum Ansehen entstehen nur auf Anforderung des Auftraggebers. Entscheidungen des Auftraggebers werden mit Datum als seine vermerkt, Vorschläge als „abzunehmen“; im Gespräch wählt er gern aus Optionen im Auswahldialog.
