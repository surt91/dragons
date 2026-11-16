# Stand der Arbeit

Zuerst lesen, wenn eine Sitzung neu einsteigt. Kurz halten: nur, was gerade läuft, was als Nächstes kommt und was beim Auftraggeber liegt. Alles andere steht in [Roadmap](roadmap.md), [Beobachtungen](beobachtungen/README.md) und den ADRs. Nach jedem abgeschlossenen Abschnitt aktualisieren; Erledigtes löschen, nicht sammeln.

Stand: 2026-11-17, nach Spieltest 2. Die Zweige `kampfliga` (ADR 0033, vorher als 0032 angelegt), `wappen` und `abenteuer-kern` (ADR 0032) sind in `main`; Abschlussprüfung an `main` läuft bzw. ist gelaufen, danach Push.

## Hier weitermachen

Die Befunde aus [Spieltest 2](reviews/2026-11-17-spieltest-2-befunde.md) sind auf sechs Agenten in eigenen Worktrees verteilt (unter `.claude/worktrees/`, Zweige `worktree-agent-…`). Je Zweig: prüfen (Tests, Typprüfung, Bilder ansehen, Bericht der Abschlussprüfung), mit `--no-ff` zusammenführen, nach der letzten Zusammenführung eine Abschlussprüfung an `main`, pushen, Worktrees entfernen.

1. ~~Gründerwerkstatt~~: in `main` (Nr. 1 Text, 2–5); Abnahme im Spiel unter `?gruenden=1`. Neu: Weibchen oder Männchen wählt man über Knöpfe über der Tabelle, der Klick aufs Bild öffnet die Großansicht.
2. ~~Darstellung~~: in `main` (Nr. 1 vier Flügel, 6 neue Keule, 7 Kauen an der Boxtür); abzunehmen: Keule und Urschwinge im Liegen.
3. Raumbilder und Startgebäude: Nr. 8–13 (Jost, nur Kontor/Stall/Bruthaus/Sonnenwiese zu Beginn, ohne Briefkasten und Wiesenschild, Trophäenzimmer, Trainingsplatz, Kontor-Kalender, Dossier-Siegel).
4. Texte: Nr. 14–23 (Briefe als Briefe, Abenteuerbuch mit der Stimme des Autors, „anmelden“, Anschlagbrett, Kampfworte, Rivalenbriefe, Titel ohne Jahr, Zustände, Einladungen) und der Rest aus `abenteuer-kern` (Anmerkung des Buchautors, Beispielsätze zur Abnahme).
5. ~~Ehrungen~~: in `main` (Nr. 20 Teil, 24–27); abzunehmen: neue Meisterpokale (Silber im Dorf, Gold mit Krone in der Königlichen Liga), Schalter „Umräumen“, ob der Meistertitel ein Jahr oder bis zur nächsten Meisterschaft gilt.
6. Abenteuer und Minispiele: Nr. 28–31 (Schau mit Pause und Countdown, Trainingsring mit zwei eigenen Drachen, Gerücht in der Szene erzählt, „Gerücht nachgehen“).

Offen aus Spieltest 2, noch nicht vergeben: Nr. 32 Angestellte werden besser (steht in der Roadmap).

Noch offen aus `abenteuer-kern` (beim Zusammenführen übergangen): Bildschirmfoto des Ausflugsfensters ansehen und Agent `wartbarkeit` über die Abenteuer-Mechanik – nach dem Zusammenführen des Text-Zweigs (4), der die Anmerkung des Buchautors einbaut.

Konzept für neun weitere mehrstufige Abenteuer: [Abenteuer-Katalog](systeme/abenteuer-katalog.md), alles abzunehmen; zwölf Fragen an den Auftraggeber am Ende des Dokuments (Auswahl für 1.0, Erzählstimme des Buchs, Jahreszeit als Voraussetzung, Öffner aus Art und Eigenheit, wildes Ei u. a.).

**Danach, in dieser Reihenfolge** (Zuschnitt für 1.0 vom Auftraggeber am 2026-11-17 entschieden, Einzelheiten in der [Roadmap](roadmap.md), Phase 5): Rivalen-Begegnung (Auslöser Zweikampf, gemeinsames Podest, Deckdienst; je mit Vorstellungs-Szene) und Kampfturnier in Woche 11 mit neu entworfenem Pokal · Szenenbild im Ausflugsfenster mit Probebild (Drache als Figur vor der Kulisse) und erste Bildlieferung · Horn-Abenteuer · Eigenheiten auf etwa 24, Abschiedsszene, Tierärztin · Lieferaufträge und Deckanfragen per Brief · Elementar-Resonator, Gemütspendel, Farbkundler, Anatomin, Codex · Hort als sichtbare Andenken · Bannstücke, Nische, Odila, mittellange Abenteuer, Kampfprobe · Atelier der Malerin (verschlossen ohne Bildserver, Porträts, Wappen ändern) · Trainingsplatz in Frühling und Herbst, Unterstand der Sonnenwiese (Vorschlag, nicht entschieden).

## Was im Spiel steht

Alles in `main`, je mit ADR und Vorführstand: Trainingsplatz und Meistertechniken (ADR 0022, `?demo=trainingsplatz`), Trophäenzimmer in Abschnitten (ADR 0026, `?demo=trophaeenzimmer`), Abenteuerbuch, Schatzsuchen und Proben (ADR 0024, `?demo=abenteuer`), Werkbank und Expeditionen (ADR 0025, `?demo=expedition`), Rivalen mit Porträts und Siegeln (ADR 0027, `?demo=rivalen`), Kampf als vierte Disziplin (ADR 0028, `?demo=kampf`), Himmelsdrache (ADR 0029, `?demo=himmelsdrache`), Kontor mit Arbeitswand (ADR 0030, `?demo=kontor#/kontor`), Spielstart mit Gründerwerkstatt (ADR 0031, `?gruenden=1`; Schwer verstellt auch das laufende Spiel).

## Liegt beim Auftraggeber

- **Abnahme, Bilder unter `packages/app/screenshots/`:** `befunde-kontor/` (neues Abenteuerbuch auf dem Schreibtisch, kleiner als vorher), `kampf-bilder/`, `platzhalter-abnahme/` (Richter, Pokale, Aushang, Schreiberin, Schießmeister), `zielschiessen-drache/`; nach dem Zusammenführen `kampfliga/` und `wappen/` (Palette, Figuren, Namen).
- **Abnahme vorläufiger Wahlen:** Trainingsplatz (ADR 0022), Trophäenzimmer (ADR 0023 und 0026), Inhalte und Zahlen der Abenteuer (ADR 0024, 0025), Namen und Texte des Abenteuer-Konzepts (ADR 0032: Grauschwinge, Odila, Stationen, Beinamen), Zettelgröße der Pinnwand.
- **Spieltest:** Wertung der Minispiele, vor allem Zielschießen; die Punkte 7–12 des Spieltests vom 2026-11-13 (umgebaut, nicht abgenommen); Schwer mit Leistungs-Gründern aus der Werkstatt (Frage in [Spielgefühl und Balancing](beobachtungen/spielgefuehl-und-balancing.md)).
- **Offene Entscheidungen:** Leistung – Bewegung bei offenem Fenster anhalten, rund 1 MB Texturen aus Stufe 1 in Stufe 2 (ändert ADR 0020); Trainingsplatz in Frühling und Herbst und Unterstand der Sonnenwiese (Vorschlag).
- **Regelvorschläge der Wartbarkeitsprüfung** (nur er ändert die `CLAUDE.md`-Regeln), noch nicht eingetragen: App-Regel 6 um „Erklärungen aus Kerndaten setzt der Katalog zusammen (`Erklaerung`), nicht das Fenster.“ ergänzen; Schonung in Kern-Regel 12, Merklisten in App-Regel 5, Gründungsregeln in Kern-Regel 11, gespeicherte Zahlen als Form.
- Freiwillig: Repo öffentlich stellen und Pages-Quelle „GitHub Actions“; Dependabot. Am Ende der Phase steht der Firefox-Lauf an.

## Bekannte Balancefragen

Arten liegen im Preisgeld weit auseinander; der Gründungsmarkt ist stärker als der klassische Start; im Kampf fällt der Himmelsdrache im Spiegelkampf aus dem Zielbereich, und der bestmögliche Pilot gewinnt 95–100 %. Einzelheiten in [Spielgefühl und Balancing](beobachtungen/spielgefuehl-und-balancing.md) und [Wettbewerbe](beobachtungen/wettbewerbe.md).

## Arbeitsweise, die nicht in den Regeln steht

- Größere Arbeit geht an Unteragenten, parallel in eigenen Worktrees (`.claude/worktrees/`) mit eigenem Zweig; sie mergen und pushen nicht. Die Hauptsitzung prüft (Tests, Typprüfung, gezielte Bilder), führt Zweig für Zweig mit `--no-ff` zusammen (die Dateien in `design/beobachtungen/` haben einen union-Merge; danach auf doppelte Zeilen sehen), pusht, entfernt Worktree und Zweig und aktualisiert diese Datei. Bei einem Konflikt: Merge abbrechen und den Agenten `main` in seinen Zweig führen lassen.
- Abschlussprüfung nach [App-Regel 11](../packages/app/CLAUDE.md): einmal je Abschnitt, Rotes gezielt wiederholen, keine Warteschleifen – in jeden Agentenauftrag schreiben. Sie läuft ohne `--lokal`: Das Skript wählt nach dem freien Grafikspeicher des Rechenservers Worker oder den lokalen Lauf, auch wenn gerade Bilder erzeugt werden; scheitert ein Lauf auf dem Server, einmal mit `--lokal` wiederholen (vom Auftraggeber entschieden, 2026-11-17). Erwartet sind vier Zeiger-Befunde (drei im Zielschießen, einer in der Ranken-Probe).
- Der Rechenserver ist nicht immer an: [Skill `rechenserver`](../.claude/skills/rechenserver/SKILL.md). Auf ihm bleibt unter `/tmp/drachen/` nichts liegen, was nicht mehr gebraucht wird.
- Bilder nur zum Ansehen entstehen nur auf Anforderung des Auftraggebers. Entscheidungen des Auftraggebers werden mit Datum als seine vermerkt, Vorschläge als „abzunehmen“; im Gespräch wählt er gern aus Optionen im Auswahldialog.
