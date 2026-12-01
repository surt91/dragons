# Stand der Arbeit

Zuerst lesen, wenn eine Sitzung neu einsteigt. Kurz halten: nur, was gerade läuft, was als Nächstes kommt und was beim Auftraggeber liegt. Alles andere steht in [Roadmap](roadmap.md), [Beobachtungen](beobachtungen/README.md) und den ADRs. Nach jedem abgeschlossenen Abschnitt aktualisieren; Erledigtes löschen, nicht sammeln.

Stand: 2026-12-01, **alle Kern-1.0-Blöcke, Phase-6-Blöcke, vor-1.0-Aufräumarbeiten, die beiden zusätzlichen 1.0-Wünsche (Umdekorieren im Atelier & vollständige Skelettdrachen-Quest), Punkt 2 der Spieltest-10-Nacharbeiten (Qwen-Image-2.1-Bilder & Raumkorrekturen), der animierte Skelettdrache „Grauschwinge“ sowie der K.-o.-Kampfmodus mit Lebenspunkten (ADR 0036) sind auf `main` umgesetzt:** Trainingsplatz-Winterpanorama, reparierte Kronleuchter in `ehrenhalle-2`, Kontor-Bautisch & Labor-Werkbank/-Esse in situ mit schraffierten Schatten, 4 nahtlos kachelbare Flugrennen-Parallax-Ebenen, die **Halle des Wächters** (`waechterhalle`) mit freistehendem Museums-Drachenskelett (`halle-skelett`) und allen 7 in situ auf Steinsockel gemalten Bannstücken (`sockel-1..7-*`), Grauschwinges 4-teiliger Skelett-Teilesatz (`packages/darstellung/assets/teile-skelett/`), sowie der neutrale **K.-o.-Kampfmodus** mit attributabhängigen LP, variablem Schaden, skaliertem Streifschaden, `niedergesunken`-Endhaltung und Übungskampf-Umschalter (Kampfturnier Woche 11, Grauschwinge & Steinkreis; Kampfliga bleibt Bänderkampf).

## Gerade in Arbeit

*(nichts)*

## Hier weitermachen

1. **Verbleibende Vor-1.0-Blöcke aus der [Roadmap](roadmap.md#phase-6--feinschliff-und-veröffentlichung):** Ringregeln im Kampf entfernen (entschieden 2026-12-01: Techniken moderat in jedem Kampf, Arena-Requisiten dekorativ behalten), Spielstand-Export/-Import abrunden, Text- & Figurenstimmen-Audit, Rest-Platzhalter-Vollprüfung.
2. **Spieltest & Abnahme vor 1.0:** Abhakbare Checkliste steht in [Spieltest-Checkliste vor 1.0](spieltest-1-0-checkliste.md); neue Titelvorschläge in [Titelideen](titelideen.md). Danach Nacharbeiten aus dem Spieltest umsetzen und abschließenden **Firefox-Prüflauf** (`abschluss.sh --firefox`) fahren.

## Was im Spiel steht

Alles in `main`, je mit ADR und Vorführstand: Trainingsplatz und Meistertechniken (ADR 0022, `?demo=trainingsplatz`), Trophäenzimmer in Abschnitten (ADR 0026, `?demo=trophaeenzimmer`), Abenteuerbuch, Schatzsuchen und Proben (ADR 0024, `?demo=abenteuer`), Horn-Abenteuer mit geöffneter Wahl, Beinamen und Wilddrachenhorn (`?demo=horn`) sowie alle 37 bebilderten Ausflugsszenen (L1, L2 und L3 vollständig, ADR 0032, 3:2-Bedarfsbilder, auch für Erinnerungen), Werkbank und Expeditionen (ADR 0025, `?demo=expedition`), Rivalen mit Porträts, Siegeln, Begegnungs-Auslösern und Vorstellungs-Szene (ADR 0027, `?demo=rivalen`), Kampf als vierte Disziplin (ADR 0028, `?demo=kampf`), Kampfliga (ADR 0033, `?demo=kampf`), Kampfturnier in Woche 11 mit 8er-K.-o.-Baum, Verlängerungsgang und drei Turnierpokalen (ADR 0034, `?demo=turnier`), Himmelsdrache (ADR 0029, `?demo=himmelsdrache`), Kontor mit Arbeitswand (ADR 0030, `?demo=kontor#/kontor`), Spielstart mit Gründerwerkstatt (ADR 0031, `?gruenden=1`; Schwer verstellt auch das laufende Spiel).

## Liegt beim Auftraggeber

- **Abnahme aus Spieltest 2** (im Spiel ansehen): Gründerwerkstatt (`?gruenden=1`; Gründerwahl über Knöpfe, Großansicht per Klick) · neue Keule, vier Flügel im Liegen · Startgebäude und Laborkammer für 400 Gold (Wirkung auf die Langzeit-Probe im Nachtrag zu ADR 0031) · neue Bilderrahmen, Tür, Truhe, Vitrine · alle neuen Texte (Einladungen, Rivalenbriefe mit Dämpfung, Willkommensbrief, Abenteuerbuch, Kampfworte, Briefanreden mit Züchtername/Gestüt) · Meisterpokale (Silber im Dorf, Gold mit Krone königlich), Schalter „Umräumen“, alte Titel beim Laden umgeschrieben und abgelaufene im Steckbrief als „früher: …“ · Preisverleihung auch im Halt-Fenster und in Siegerurkunden · Kontor-Statuszeile bei 1280×720 · Angestellte werden besser (Nr. 32: Erfahrung, Fortbildung gegen Gold mit Abwesenheit, Obergrenzen je Person) · Schau-Pause 3 s, geänderte Szenentexte.
- **Abnahme, Bilder unter `packages/app/screenshots/`:** `befunde-kontor/` (neues Abenteuerbuch auf dem Schreibtisch, kleiner als vorher), `kampf-bilder/`, `platzhalter-abnahme/` (Richter, Pokale, Aushang, Schreiberin, Schießmeister), `zielschiessen-drache/`, `fenster/59zd*`–`59zg*` (Horn-Abenteuer und Abenteuerbuch); nach dem Zusammenführen `kampfliga/` und `wappen/` (Palette, Figuren, Namen).
- **Abnahme vorläufiger Wahlen:** *(am 2026-11-28 vom Auftraggeber als 1.0-Stand abgenommen: ADRs 0022–0028, 0032–0035, Personal-Entwicklung Nr. 32, Gegner-Kraftleiste im Kampf sichtbar, 3-Anlässe-Begegnung der Rivalen, Bild-Feinschliff Phase 6 inkl. Prio 3; Feinjustierung nach Spieltest bleibt offen)*
- **Spieltest:** Wertung der Minispiele, vor allem Zielschießen; die Punkte 7–12 des Spieltests vom 2026-11-13 (umgebaut, nicht abgenommen); Schwer mit Leistungs-Gründern aus der Werkstatt (Frage in [Spielgefühl und Balancing](beobachtungen/spielgefuehl-und-balancing.md)).
- Freiwillig: Repo öffentlich stellen und Pages-Quelle „GitHub Actions“; Dependabot. Am Ende der Phase steht der Firefox-Lauf an.

## Bekannte Balancefragen

Phase-6-Balancing-Runde vom 2026-11-28 umgesetzt ([Balancing](balancing.md#phase-6-balancing-runde-2026-11-28)): Arten-Spreizung von 1,83× auf 1,29× gesenkt, Gründungsmarkt Schwer unter klassischem Start, Himmelsdrache im Spiegelkampf im Zielband (83 %); offen bleiben nur Spieltest-Feinabstimmung und das Spätspiel-Gold. Einzelheiten in [Spielgefühl und Balancing](beobachtungen/spielgefuehl-und-balancing.md) und [Wettbewerbe](beobachtungen/wettbewerbe.md).

## Arbeitsweise, die nicht in den Regeln steht

- Größere Arbeit geht an Unteragenten (höchstens ein bis zwei parallel oder sequenziell, um Quota und Konflikte zu schonen), bei paralleler Arbeit in eigenen Worktrees (z. B. isolierte Subagenten-Workspaces oder `.claude/worktrees/`) mit eigenem Zweig; sie mergen und pushen nicht. Die Hauptsitzung prüft (Tests, Typprüfung, gezielte Bilder), führt Zweig für Zweig mit `--no-ff` zusammen (die Dateien in `design/beobachtungen/` haben einen union-Merge; danach auf doppelte Zeilen sehen), pusht, entfernt Worktree und Zweig und aktualisiert diese Datei. Bei einem Konflikt: Merge abbrechen und den Agenten `main` in seinen Zweig führen lassen.
- Abschlussprüfung nach [App-Regel 11](../packages/app/AGENTS.md): Unteragenten prüfen nur gezielt; die volle Prüfung läuft einmal an `main` nach dem Zusammenführen einer Runde von Zweigen, Rotes gezielt wiederholen, keine Warteschleifen – in jeden Agentenauftrag schreiben. Sie läuft ohne `--lokal`; ist der Bildserver untätig, entlädt das Skript sein Modell und nimmt den Rechenserver. Erwartet sind vier Zeiger-Befunde (drei im Zielschießen, einer in der Ranken-Probe).
- Der Rechenserver ist nicht immer an: [Skill `rechenserver`](../.agents/skills/rechenserver/SKILL.md). Auf ihm bleibt unter `/tmp/drachen/` nichts liegen, was nicht mehr gebraucht wird.
- Bilder erzeugt der Agent direkt (Nano Banana oder lokales Qwen-Image 2.1 je nach Aufgabe, gern mit Experiment/Direktvergleich; kein halbautomatischer Umweg). **Wird Qwen-Image gebraucht und der Rechenserver ist aus, dem Auftraggeber Bescheid geben, statt still auf Nano Banana auszuweichen.**
- Bilder nur zum Ansehen entstehen nur auf Anforderung des Auftraggebers. Entscheidungen des Auftraggebers werden mit Datum als seine vermerkt, Vorschläge als „abzunehmen“; im Gespräch wählt er gern aus Optionen im Auswahldialog.
