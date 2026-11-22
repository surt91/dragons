# Stand der Arbeit

Zuerst lesen, wenn eine Sitzung neu einsteigt. Kurz halten: nur, was gerade läuft, was als Nächstes kommt und was beim Auftraggeber liegt. Alles andere steht in [Roadmap](roadmap.md), [Beobachtungen](beobachtungen/README.md) und den ADRs. Nach jedem abgeschlossenen Abschnitt aktualisieren; Erledigtes löschen, nicht sammeln.

Stand: 2026-11-22, Migration auf `AGENTS.md`/`.agents/skills/` (`b5be2c9`), Architektur-Review (`58f8d90`) und Welle 0 + 1 der Pflege-Behebung (H2, H3, H4-Bug, M1-Zeit/Brief, M3-App, M5, N1, N3, Abenteuer-Vorarbeiten, Erbgang) auf `main` committet (1.642 Vitest-Tests grün; noch nicht gepusht, Abschlussprüfung folgt nach Welle 2).

## Gerade in Arbeit (Welle 2 – Architektur- & Pflege-Behebung)

Drei parallele Subagenten auf getrennten Dateibereichen (jeder Block wird nach Abschluss sofort geprüft und einzeln auf `main` committet; Einträge danach löschen):
- **2A (Labor H1):** `packages/kern/src/spiel/{daten/wirtschaft.ts,wissen.ts}`, `packages/app/src/{fenster/GeraetFenster.svelte,fenster/EiFenster.svelte,fenster/hilfen.ts,raeume/stadt.ts,raeume/labor.ts}` + Tests.
- **2B (CSS M4, Trophäenzimmer Z. 26–28, Abenteuerbuch Z. 41, Firefox Z. 72–73):** `packages/kern/src/spiel/{daten/trophaeenzimmer.ts,trophaeenzimmer.ts,abenteuerbuch.ts,index.ts}`, `packages/app/src/{stil/spiel.css,buehne/*,raeume/trophaeenzimmer.ts,raeume/trophaeen.ts,lib/trophaeenzimmer.ts,lib/komponenten/ErinnerungBild.svelte,fenster/ErinnerungFenster.svelte,fenster/AbenteuerbuchFenster.svelte,fenster/*Notizbuch*,lib/schnittkante.ts}`, `packages/app/pruefung/oberflaeche/messen.ts` + Tests.
- **2C (Modularisierung M2, Kern-Typzyklen M3, Tests N2, Speicherwarnung H4):** `packages/kern/src/spiel/{wettbewerb.ts,wettbewerb-ruf.ts,id-typen.ts,typen.ts,daten/rivalen.ts,daten/wettbewerb.ts}`, `packages/darstellung/src/{geometrie/bauen.ts,webgl/plan.ts}`, `packages/app/src/lib/{drachenbilder.ts,muster-pool.ts,bild-cache.ts,raum-bitmaps.ts,speicher.ts}`, `packages/app/test/{architektur,oberflaeche,speicher}.test.ts`.
- **Danach:** Gesamt-`npm run typecheck && npm test`, Beobachtungen archivieren, einmalige Abschlussprüfung (`werkzeuge/abschluss.sh`) und Push.

## Hier weitermachen

1. *(Erledigt 2026-11-22, `8e6b4ac`: Abenteuer-Vorarbeiten – simulierter Spieler spielt Folgeszenen zu Ende, Bindung über `LaufenderAusflug.folge`, Datentests über `ABENTEUER_IDS`. Die erste Welle Katalog 7, 3, 1, 2 braucht keinen Umbau mehr.)*
2. Aus [Spieltest 2](reviews/2026-11-17-spieltest-2-befunde.md) nicht vergeben: Nr. 32 Angestellte werden besser (Erfahrung und Fortbildung, steht in der Roadmap). Offen gebliebene Teile der übrigen Nummern stehen in den Beobachtungen (Quelle „Spieltest 2, Nr. …“), u. a. Moment-Bild der Erinnerungen (wartet auf die Szenenbilder), Statuszeile im Kontor bei 1280×720, Anrede in Briefen, alte Titel mit Jahreszahl, „Titel für ein Jahr!“ im Ergebnisfenster, Preisverleihung nach Personal-Siegen ohne „Starts austragen“.

**Danach, in dieser Reihenfolge** (Zuschnitt für 1.0 vom Auftraggeber am 2026-11-17 entschieden, Einzelheiten in der [Roadmap](roadmap.md), Phase 5): Rivalen-Begegnung (Auslöser Zweikampf, gemeinsames Podest, Deckdienst; je mit Vorstellungs-Szene) und Kampfturnier in Woche 11 mit neu entworfenem Pokal · Szenenbild im Ausflugsfenster mit Probebild (Drache als Figur vor der Kulisse) und erste Bildlieferung · Horn-Abenteuer · Eigenheiten auf etwa 24, Abschiedsszene, Tierärztin · Lieferaufträge und Deckanfragen per Brief · Elementar-Resonator, Gemütspendel, Farbkundler, Anatomin, Codex · Hort als sichtbare Andenken · Bannstücke, Nische, Odila, mittellange Abenteuer, Kampfprobe · Atelier der Malerin (verschlossen ohne Bildserver, Porträts, Wappen ändern) · Trainingsplatz in Frühling und Herbst, Unterstand der Sonnenwiese (Vorschlag, nicht entschieden).

## Was im Spiel steht

Alles in `main`, je mit ADR und Vorführstand: Trainingsplatz und Meistertechniken (ADR 0022, `?demo=trainingsplatz`), Trophäenzimmer in Abschnitten (ADR 0026, `?demo=trophaeenzimmer`), Abenteuerbuch, Schatzsuchen und Proben (ADR 0024, `?demo=abenteuer`), Werkbank und Expeditionen (ADR 0025, `?demo=expedition`), Rivalen mit Porträts und Siegeln (ADR 0027, `?demo=rivalen`), Kampf als vierte Disziplin (ADR 0028, `?demo=kampf`), Himmelsdrache (ADR 0029, `?demo=himmelsdrache`), Kontor mit Arbeitswand (ADR 0030, `?demo=kontor#/kontor`), Spielstart mit Gründerwerkstatt (ADR 0031, `?gruenden=1`; Schwer verstellt auch das laufende Spiel).

## Liegt beim Auftraggeber

- **Abnahme aus Spieltest 2** (im Spiel ansehen): Gründerwerkstatt (`?gruenden=1`; Gründerwahl über Knöpfe, Großansicht per Klick) · neue Keule, vier Flügel im Liegen · Startgebäude und Laborkammer für 400 Gold (Wirkung auf die Langzeit-Probe im Nachtrag zu ADR 0031) · neue Bilderrahmen, Tür, Truhe, Vitrine · alle neuen Texte (Einladungen, Rivalenbriefe mit Dämpfung, Willkommensbrief, Abenteuerbuch, Kampfworte) · Meisterpokale (Silber im Dorf, Gold mit Krone königlich), Schalter „Umräumen“, ob der Meistertitel ein Jahr oder bis zur nächsten Meisterschaft gilt · Schau-Pause 3 s, ob man den Gegner im Übungskampf selbst führt, geänderte Szenentexte.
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

- Größere Arbeit geht an Unteragenten, parallel in eigenen Worktrees (z. B. isolierte Subagenten-Workspaces oder `.claude/worktrees/`) mit eigenem Zweig; sie mergen und pushen nicht. Die Hauptsitzung prüft (Tests, Typprüfung, gezielte Bilder), führt Zweig für Zweig mit `--no-ff` zusammen (die Dateien in `design/beobachtungen/` haben einen union-Merge; danach auf doppelte Zeilen sehen), pusht, entfernt Worktree und Zweig und aktualisiert diese Datei. Bei einem Konflikt: Merge abbrechen und den Agenten `main` in seinen Zweig führen lassen.
- Abschlussprüfung nach [App-Regel 11](../packages/app/AGENTS.md): Unteragenten prüfen nur gezielt; die volle Prüfung läuft einmal an `main` nach dem Zusammenführen einer Runde von Zweigen, Rotes gezielt wiederholen, keine Warteschleifen – in jeden Agentenauftrag schreiben. Sie läuft ohne `--lokal`; ist der Bildserver untätig, entlädt das Skript sein Modell und nimmt den Rechenserver. Erwartet sind vier Zeiger-Befunde (drei im Zielschießen, einer in der Ranken-Probe).
- Der Rechenserver ist nicht immer an: [Skill `rechenserver`](../.agents/skills/rechenserver/SKILL.md). Auf ihm bleibt unter `/tmp/drachen/` nichts liegen, was nicht mehr gebraucht wird.
- Bilder nur zum Ansehen entstehen nur auf Anforderung des Auftraggebers. Entscheidungen des Auftraggebers werden mit Datum als seine vermerkt, Vorschläge als „abzunehmen“; im Gespräch wählt er gern aus Optionen im Auswahldialog.
