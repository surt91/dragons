# Stand der Arbeit

Zuerst lesen, wenn eine Sitzung neu einsteigt. Kurz halten: nur, was gerade läuft, was als Nächstes kommt und was beim Auftraggeber liegt. Alles andere steht in [Roadmap](roadmap.md), [Beobachtungen](beobachtungen/README.md) und den ADRs. Nach jedem abgeschlossenen Abschnitt aktualisieren; Erledigtes löschen, nicht sammeln.

Stand: 2026-11-24, **Teilblock 1 – Rivalen-Begegnung mit Vorstellungs-Szene** (Auslöser Zweikampf, Podest ≤ 3 und Deckdienst, `RivalenVorstellungFenster`, strengere `rivaleBegegnet`-Regel und Briefe erst nach Begegnung) auf `main`.

## Gerade in Arbeit

- **Teilblock 2 – Kampfturnier in Woche 11 + Turnierpokal + `Wettbewerbsmodus`-Umbau:** drei Turnierpokale über Nano Banana, `Wettbewerbsmodus`-Tabelle (`feld | liga | turnier`), `istGesetztImKampf`, 8er-K.-o.-Baum in Woche 11 mit Verlängerungsgang und App-Oberfläche (`packages/kern/src/spiel/…`, `packages/app/src/…`, Tests, ADR 0034).

## Hier weitermachen

1. **Szenenbilder der bestehenden Ausflüge und Schatzsuchen** (ADR 0032 L1 + L2 mit Nano Banana: 16 übrige Alltagsszenen + 9 Schatzsuchen-Szenen, ggf. 6 Ausflugsziele – nach Kontingent-Klärung mit dem Auftraggeber). Spätere Nacharbeit einzelner Bestandsbilder (Einzelstücke, Porträt-Ausreißer, optional Minispiel-Kulissen) ist für Phase 6 in der [Roadmap](roadmap.md#phase-6--feinschliff-und-veröffentlichung) vorgemerkt.
2. **Rivalen-Begegnung** (Auslöser Zweikampf, gemeinsames Podest, Deckdienst; je mit Vorstellungs-Szene) und **Kampfturnier in Woche 11** mit neu entworfenem Pokal (nächster großer Code-Block der 1.0-Reihenfolge, [Roadmap](roadmap.md) Phase 5).
3. **Danach, in dieser Reihenfolge** (Zuschnitt für 1.0 vom Auftraggeber am 2026-11-17 entschieden): Horn-Abenteuer · Eigenheiten auf etwa 24, Abschiedsszene, Tierärztin · Lieferaufträge und Deckanfragen per Brief · Elementar-Resonator, Gemütspendel, Farbkundler, Anatomin, Codex · Hort als sichtbare Andenken · Bannstücke, Nische, Odila, mittellange Abenteuer, Kampfprobe · Atelier der Malerin (verschlossen ohne Bildserver, Porträts, Wappen ändern) · Trainingsplatz in Frühling und Herbst, Unterstand der Sonnenwiese (Vorschlag, nicht entschieden).

## Was im Spiel steht

Alles in `main`, je mit ADR und Vorführstand: Trainingsplatz und Meistertechniken (ADR 0022, `?demo=trainingsplatz`), Trophäenzimmer in Abschnitten (ADR 0026, `?demo=trophaeenzimmer`), Abenteuerbuch, Schatzsuchen und Proben (ADR 0024, `?demo=abenteuer`), Werkbank und Expeditionen (ADR 0025, `?demo=expedition`), Rivalen mit Porträts und Siegeln (ADR 0027, `?demo=rivalen`), Kampf als vierte Disziplin (ADR 0028, `?demo=kampf`), Himmelsdrache (ADR 0029, `?demo=himmelsdrache`), Kontor mit Arbeitswand (ADR 0030, `?demo=kontor#/kontor`), Spielstart mit Gründerwerkstatt (ADR 0031, `?gruenden=1`; Schwer verstellt auch das laufende Spiel).

## Liegt beim Auftraggeber

- **Abnahme aus Spieltest 2** (im Spiel ansehen): Gründerwerkstatt (`?gruenden=1`; Gründerwahl über Knöpfe, Großansicht per Klick) · neue Keule, vier Flügel im Liegen · Startgebäude und Laborkammer für 400 Gold (Wirkung auf die Langzeit-Probe im Nachtrag zu ADR 0031) · neue Bilderrahmen, Tür, Truhe, Vitrine · alle neuen Texte (Einladungen, Rivalenbriefe mit Dämpfung, Willkommensbrief, Abenteuerbuch, Kampfworte, Briefanreden mit Züchtername/Gestüt) · Meisterpokale (Silber im Dorf, Gold mit Krone königlich), Schalter „Umräumen“, ob der Meistertitel ein Jahr oder bis zur nächsten Meisterschaft gilt, alte Titel beim Laden umgeschrieben und abgelaufene im Steckbrief als „früher: …“ · Preisverleihung auch im Halt-Fenster und in Siegerurkunden · Kontor-Statuszeile bei 1280×720 · Angestellte werden besser (Nr. 32: Erfahrung, Fortbildung gegen Gold mit Abwesenheit, Obergrenzen je Person) · Schau-Pause 3 s, ob man den Gegner im Übungskampf selbst führt, geänderte Szenentexte.
- **Fragen zum Abenteuer-Katalog:** zwölf am Ende von [abenteuer-katalog.md](systeme/abenteuer-katalog.md) (Auswahl für 1.0, Erzählstimme des Buchs, Jahreszeit als Voraussetzung, Öffner aus Art und Eigenheit, wildes Ei, Vorrang nur noch über „Gerücht nachgehen“ u. a.).
- **Abnahme, Bilder unter `packages/app/screenshots/`:** `befunde-kontor/` (neues Abenteuerbuch auf dem Schreibtisch, kleiner als vorher), `kampf-bilder/`, `platzhalter-abnahme/` (Richter, Pokale, Aushang, Schreiberin, Schießmeister), `zielschiessen-drache/`; nach dem Zusammenführen `kampfliga/` und `wappen/` (Palette, Figuren, Namen).
- **Abnahme vorläufiger Wahlen:** Trainingsplatz (ADR 0022), Trophäenzimmer (ADR 0023 und 0026), Inhalte und Zahlen der Abenteuer (ADR 0024, 0025), Namen und Texte des Abenteuer-Konzepts (ADR 0032: Grauschwinge, Odila, Stationen, Beinamen), Zettelgröße der Pinnwand.
- **Spieltest:** Wertung der Minispiele, vor allem Zielschießen; die Punkte 7–12 des Spieltests vom 2026-11-13 (umgebaut, nicht abgenommen); Schwer mit Leistungs-Gründern aus der Werkstatt (Frage in [Spielgefühl und Balancing](beobachtungen/spielgefuehl-und-balancing.md)).
- **Offene Entscheidungen:** Leistung – Bewegung bei offenem Fenster anhalten, rund 1 MB Texturen aus Stufe 1 in Stufe 2 (ändert ADR 0020); Trainingsplatz in Frühling und Herbst und Unterstand der Sonnenwiese (Vorschlag).
- **Regelvorschläge der Wartbarkeitsprüfung** (nur er ändert die `AGENTS.md`-Regeln), noch nicht eingetragen: Kern-Regel „Ein neuer Zustand, der `weiter` sperrt (laufender Ausflug, Folgeszene …), wird auch im simulierten Spieler zu Ende gespielt; neue Eintragsarten behandelt er per `switch` mit `never`“; App-Regel 6 um „Erklärungen aus Kerndaten setzt der Katalog zusammen (`Erklaerung`), nicht das Fenster.“ ergänzen; Schonung in Kern-Regel 12, Merklisten in App-Regel 5, Gründungsregeln in Kern-Regel 11, gespeicherte Zahlen als Form.
- Freiwillig: Repo öffentlich stellen und Pages-Quelle „GitHub Actions“; Dependabot. Am Ende der Phase steht der Firefox-Lauf an.

## Bekannte Balancefragen

Arten liegen im Preisgeld weit auseinander; der Gründungsmarkt ist stärker als der klassische Start; im Kampf fällt der Himmelsdrache im Spiegelkampf aus dem Zielbereich, und der bestmögliche Pilot gewinnt 95–100 %. Einzelheiten in [Spielgefühl und Balancing](beobachtungen/spielgefuehl-und-balancing.md) und [Wettbewerbe](beobachtungen/wettbewerbe.md).

## Arbeitsweise, die nicht in den Regeln steht

- Größere Arbeit geht an Unteragenten (höchstens ein bis zwei parallel oder sequenziell, um Quota und Konflikte zu schonen), bei paralleler Arbeit in eigenen Worktrees (z. B. isolierte Subagenten-Workspaces oder `.claude/worktrees/`) mit eigenem Zweig; sie mergen und pushen nicht. Die Hauptsitzung prüft (Tests, Typprüfung, gezielte Bilder), führt Zweig für Zweig mit `--no-ff` zusammen (die Dateien in `design/beobachtungen/` haben einen union-Merge; danach auf doppelte Zeilen sehen), pusht, entfernt Worktree und Zweig und aktualisiert diese Datei. Bei einem Konflikt: Merge abbrechen und den Agenten `main` in seinen Zweig führen lassen.
- Abschlussprüfung nach [App-Regel 11](../packages/app/AGENTS.md): Unteragenten prüfen nur gezielt; die volle Prüfung läuft einmal an `main` nach dem Zusammenführen einer Runde von Zweigen, Rotes gezielt wiederholen, keine Warteschleifen – in jeden Agentenauftrag schreiben. Sie läuft ohne `--lokal`; ist der Bildserver untätig, entlädt das Skript sein Modell und nimmt den Rechenserver. Erwartet sind vier Zeiger-Befunde (drei im Zielschießen, einer in der Ranken-Probe).
- Der Rechenserver ist nicht immer an: [Skill `rechenserver`](../.agents/skills/rechenserver/SKILL.md). Auf ihm bleibt unter `/tmp/drachen/` nichts liegen, was nicht mehr gebraucht wird.
- Bilder nur zum Ansehen entstehen nur auf Anforderung des Auftraggebers. Entscheidungen des Auftraggebers werden mit Datum als seine vermerkt, Vorschläge als „abzunehmen“; im Gespräch wählt er gern aus Optionen im Auswahldialog.
