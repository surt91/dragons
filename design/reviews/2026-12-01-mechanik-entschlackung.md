# Mechanik-Durchsicht vor 1.0: Komplexität ohne Mehrwert (2026-12-01)

Systematische Durchsicht aller Spielsysteme in `packages/kern/src/spiel/` und `packages/app/src/` mit der Leitfrage: **Welche Mechaniken erzeugen – ähnlich wie die zur Entfernung beschlossenen Kampf-Ringregeln – unnötige Komplexität oder UI-Ballast ohne echten spielerischen Mehrwert?**

Die offenen Einzelpunkte sind zusätzlich in den jeweiligen Themendateien unter `design/beobachtungen/` erfasst.

---

## 0. Gefundene Logik-Bugs (unabhängig vom Entschlacken beheben)

1. **Deckgebühr-Gütebonus immer 0** (`packages/kern/src/spiel/auftraege.ts`, `berechneDeckgebuehr`): `qualitaet(d, woche)` liefert bereits `0..1` (`markt.ts`), wird aber nochmals durch `100` geteilt (`qualitaet(d, woche) / 100`). Der Güte-Anteil (`gebuehrGueteMax: 70`) ergibt damit immer `0`; jeder titellose Rüde erhält starr `60` Gold.
2. **Unmögliche Lieferaufträge** (`packages/kern/src/spiel/auftraege.ts`, `erzeugeNeuenAuftrag`): Art und Merkmalswünsche (`HORN`, `DORS`, `TAIL`, `schillern`) werden unabhängig voneinander gelost, ohne `artFrequenzen` (`daten/arten.ts`) zu prüfen. Es entstehen genetisch unmögliche Aufträge (z. B. Glutdrache mit Geweih/Mähne oder Funkendrache mit Rückenplatten/Keulenschwanz). Zudem liegt der Goldlohn oft unter dem regulären Händlerpreis.
3. **Eigenheit „Lampenfieber“ wirkt immer** (`packages/kern/src/spiel/wettbewerb-wertung.ts`, `korridorEinfluesse`): Greift bei `startsInSaison < EIGENHEIT_WIRKUNG.lampenfieberStarts` (`2`). Jede Jahreszeit hat aber nur 2 Festtage (`FESTTAGE`) und höchstens 1 Start je Drache und Festtag – der dritte Start in derselben Jahreszeit ist unerreichbar.

---

## 1. Stufe 1 – Starke Streich-/Vereinfachungskandidaten (vor 1.0 klar empfohlen)

- **Kampf-Ringregeln** (`RINGREGELN` in `daten/minispiele.ts`): *Bereits am 2026-12-01 zur Entfernung vor 1.0 entschieden* (siehe `design/roadmap.md`).
- **Übungstechniken (15 Stück)** (`TECHNIKEN` in `daten/zuwendung.ts`, `besondere-tage.ts`, `TechnikFenster.svelte`): Kosten 3 besondere Tage (= 1 ganze Jahreszeit) für `+2 %` Basiswert (im Rennen effektiv ~1,2 % Tempo ≈ 0,35 s) und wirken meist nur an 1 von 3 Festtagen (`hallenauftritt` nur 2×/Jahr). Nebenfund: `fluegelfaecher` prüft keine Flügel (auch flügellose Lindwürmer können ihn lernen). Dazu `maxAktiv = 4` inkl. Vergessen-UI.
- **Schauvorbereitung** (`SCHAUVORBEREITUNG` in `daten/zuwendung.ts`, `besondere-tage.ts`): Kostet 1–2 besondere Tage, verfällt nach genau einem Festtag, bringt max. `+2 %` bis `+4 %` im `±12 %`-Schau-Korridor und sperrt sich selbst nach Nennung (`genanntBei`). Redundant zu Schwerpunkt „Pflegen“ und „Schautraining“.
- **Bruttemperatur-Slider (11 Stufen)** (`daten/aufzucht.ts`, `TemperaturFenster.svelte`): 26–36 °C; `< 28` und `> 34` geben nur −20 % Schlupfmalus (reine Falle); `28–31 °C` sind strikt schlechter als `32 °C` (längere Brutzeit ohne Vorteil). Effektiv gibt es nur zwei sinnvolle Einstellungen: normal (32 °C, 1 Woche) vs. warm (34 °C, mehr Weibchen).
- **Glücksbringer-Wirkungsmechanik** (`gluecksbringer.ts`, `daten/gluecksbringer.ts`): Eigenes Modul, zwei Besitztypen (`hort`/`gestuet`) und eigenes Cap-System für 4 Items, die nur auf die 4 einmaligen Expeditionen wirken – zwei davon droppen erst als Glanz-Belohnung der ersten beiden Expeditionen. Als reine Hort-Andenken ohne eigene Formel ausreichend.
- **Brutpflege als besonderer Tag** (`BRUTPFLEGE_TAG` in `daten/zuwendung.ts`, `besondere-tage.ts`): Konkurriert mit Abenteuern/Ausflügen um die 3 besonderen Tage/Jahreszeit, liefert aber nur `+0,03` Entwicklung (< ½ Woche Wachstum) und oft wirkungslose Schlupfchance nahe dem 99-%-Cap.

---

## 2. Stufe 2 – Spürbarer Ballast / Redundanz (sinnvoll zu straffen, mittlerer Umbau)

- **Schau-Klassen: Artklasse vs. Offene Klasse** (`daten/wettbewerb.ts`, `festtage.ts`, `standard.ts`): Im Minispiel 0 Unterschied; für Reinrassige identische Standardtreue. Einziger Effekt: `+2 %` NPC-Niveau in der offenen Klasse und Mischlinge werden an 4 von 8 Festtagen ausgesperrt. Dafür entstehen 15 Veranstaltungen/Festtag, 16 Gastgestüte (`GAST_GESTUETE`), Plakat-Zusammenfassung und Jahreswertungs-Deduplizierung.
- **Stimmung (13–15 Regeln) & versteckte/tote Zustandswerte** (`daten/drachenleben.ts`, `woche.ts`, `aufzucht.ts`, `wettbewerb-wertung.ts`): ~15 Stimmungsregeln münden in lediglich `0,97..1,02` Tagesform (unterhalb von `±3 %` NPC-Zufall). Gleichzeitig zieht Erschöpfung still bis `−5,9 %` Basiswert ab, bevor der Steckbrief überhaupt „erschöpft“ (ab `0,6`) anzeigt. `pigmentierung` bringt 0 in Schau/Standard; `praesentation` (bis `+8 %`) ist im Steckbrief unsichtbar; `beschaeftigung` gibt beim Spielen pauschal `× 1,5` unabhängig vom Typ.
- **Wissenschaftler vs. Laborgeräte (Parallel-System)** (`daten/wirtschaft.ts`, `wissen.ts`): 5 Fachleute kosten 288–840 G/Jahr + Handgeld + Fortbildung, liefern aber nur Spannen und nichts am Ei – während einmalig 300–450 G teure Geräte sofort exakt und am Ei messen (einzige Ausnahme mit Dauerwert: Tierärztin Hella für Blessur-Verkürzung). Einzelgeräte wie `Elementar-Resonator` und `Gemütspendel` liefern zudem kaum Zuchtentscheidungen.
- **Doppeltes Training & Anlagen-Stufe 2** (`zuwendung.ts`, `daten/wirtschaft.ts`, `JahreszeitFenster.svelte`): Training über Pläne *und* über 4 Jahreszeit-Schwerpunkte („Selbst trainieren“ umgeht Coach, Anlagen und Pause, bläht das Jahreszeit-Fenster auf 7 Spalten). Trainingsanlagen Stufe 2 kosten 1.500 G ohne zusätzlichen Trainingsfaktor (`1,1 → 1,1`); `grosserAuftritt` (Schau-Meistertechnik) gibt als einzige Meistertechnik keine Handhabungs-Mechanik, sondern nur `+2,5 %` Korridor.
- **Blessur / Schonung & Halt-Überflutung** (`blessur.ts`, `zeit.ts`, `entscheidungen.ts`): 2 Wochen Schonung verpassen im 3-Wochen-Festtagsraster oft keinen Festtag, erlauben aber Ausflüge inkl. Kampf-/Rennproben. „Weiter“ bremst bei jedem einzelnen Phasenwechsel/Brief aus.
- **Weitere Auffälligkeiten:** Farbschlag-Anerkennung wird am Liga-Rufdeckel abgefangen (ab Ruf 25/60 oft 0 Ruf, kein Schau-/Marktbonus); Ruf-Regeln sind 3-fach verschachtelt (`ligaRuf`, `zuchtRufDeckel`, 1× je Festtag), während Aufträge den Deckel umgehen; 12er-Jahreswertung zeigt oft 8–10 leere Tabellen.

---

## 3. Stufe 3 – Viel Unterbau für dünnen Effekt (vor 1.0 eher behalten oder nur leicht glätten)

- **Futter-Mikro-Editor (5 Sorten × 5 Nährstoffe × 0,5-Schritte × Saisonpreise)** (`aufzucht.ts`, `daten/aufzucht.ts`, `PlanEditor.svelte`): In der Praxis nutzt man fast nur die 6 Standardpläne; Saisonpreise bewegen ~1–2 G/Woche; `uebergewicht`/`verdauung`/`endgroesse`-Verlust treten fast nur bei selbst verstellten Plänen auf. Vor 1.0 nur leicht oder gar nicht anfassen (großer Eingriff in UI/Saves).
- **Expeditionen + Kundschafterin Merle + Werkbank-Esse** (`expedition.ts`, `daten/expeditionen.ts`, `werkbank.ts`, `daten/werkbank.ts`):
  - 7-Faktoren-Formel, 3 Gütestufen (`knapp`/`gelungen`/`glaenzend`) und dauerhafte Personalrolle (`Kundschafterin Merle`, 14 G/Woche = 336 G/Jahr) für **genau 4 einmalige Expeditionen** (`nordklippen`, `kristallhoehlen`, `himmelsgletscher`, `wildweiden`) – danach läuft das System leer, Merle zieht aber weiter Wochengehalt, wenn man sie nicht entlässt.
  - Werkbank (1.700 G inkl. Labor 2) für 10 Einmal-Rezepte, davon **6 fast baugleiche Bannstück-Klicks** (1 Fundstück rein → sofort fertig) und eine Esse-Mechanik (`odemKraftAb`), die keine echte Wahl erzeugt (UI wählt stärksten Drachen vor; zu schwacher Odem bedeutet bloß 1 Woche warten ohne Kosten).
- **Trophäenzimmer-2D-Tetris & Brief-Schubladenschrank** (`trophaeenzimmer.ts`, `daten/trophaeenzimmer.ts`): Sehr viel Pack-/Kollisionslogik für Deko; `ERINNERUNGSWUERDIGER_BRIEF` erlaubt aktuell **ausschließlich `halterbrief`** (alle 15 anderen Briefarten sind `false`).
- **Rivalen-Genetik-Simulation** (`rivalen.ts`) & **Krämer-Ausrüstung** (`ausruestung.ts`, 4 Einmalkäufe für 130 G total): Laufen still im Hintergrund ohne UX-Reibung.

---

## 4. Was nach Prüfung gut funktioniert (behalten)

- **Streckenprofile (`sprint`, `langstrecke`, `bergpass`) & Zielbahnen (`scheiben`, `weite`, `kruege`)** – ändern das Minispiel spürbar und belohnen verschiedene Arten.
- **Genetik, Rassestandards, Schierlampe, Erbfolge-Abakus, Deckkatalog & Halter-Prinzip.**
- **Die 4 Minispiele, K.-o.-Kampf (ADR 0036), Kampfliga & Turnierbaum** sowie **Meistertechniken mit echter Handhabung** (`sogflug`, `langerAtem`, `langeGlut`, `ruhigesAuge`).
- **Bindungsstufen mit Freischaltungen** (Reiten, Hofbegleiter), **Ausflüge mit Wahlöffnern**, **Schatzsuchen („Karte lesen“)** und **Abenteuer-Proben**.
