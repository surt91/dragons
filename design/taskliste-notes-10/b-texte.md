# B · Texte und Erklärungen

Teil der [Taskliste Notizen 10](README.md).

- [x] **B1 · Kinderstube: „bleibt in deiner Linie“ und „Schwerpunkte werden frei“ (Punkt 4).**
  `KinderstubeFenster.svelte` Z. ~154–164. Ausformulieren, was es für den Spieler bedeutet: Linie = zählt weiter zu
  deiner Zucht (Stammbaum, eintragbar ins Zuchtbuch → Farbschläge, Rückdeckung); „Schwerpunkte werden frei“ = die
  Wochen-Zuwendung, die auf dieses Jungtier verteilt war, kann neu verteilt werden (nur zeigen, wenn es tatsächlich
  Schwerpunkte hatte). Info-Verweise `linie`, `zuchtbuch`, `schwerpunkt` anhängen. Texte nach
  `design/oberflaeche/texte-und-hilfen.md`.
- [x] **B2 · Training verständlich machen (Punkt 7).** Erst klären und aufschreiben, wie Training heute wirkt (Wochenlauf
  im Kern: Wer trainiert – Personal, Plan der Jahreszeit, Selbst trainieren? Braucht es den Trainingsplatz/eine Anlage?
  Was ändert ein Coach, was der Lehrauftrag?). Dann in der Oberfläche sichtbar machen: am Trainingsplatz und im Kontor
  eine Zeile je Drache „trainiert gerade: … (durch …)“, fehlende Voraussetzung als Grund („kein Personal für
  Flugtraining“), Katalogeintrag „Training“ mit dem Ablauf. Vorschlag zur Darstellung vorher dem Auftraggeber zeigen
  (Bildschirmfoto), da es eine Oberflächenentscheidung ist.
  *Stand 2026-12-04: Vorschlag umgesetzt (Fenster „Training“ über Pinnwand und Menü, Abschnitt „Trainiert hier nach Plan“ je Anlage, Katalogeintrag `training`, Ablauf in `systeme/aufzucht.md`); Abnahme durch den Auftraggeber offen. Befund: Die Standardpläne trainieren nicht (Beobachtung in `spielgefuehl-und-balancing.md`). Auf Wunsch des Auftraggebers kam die Trainingstafel am Trainingsplatz dazu; die Trennung von Futter und Training folgt in B5.*
- [x] **B3 · Wofür der Championpokal? (Punkt 13).** Beim Anklicken eines Pokals (und im Hotspot-Text) Anlass, Jahr,
  Drache und Veranstaltung nennen („Championpokal · Königliche Schau 3. Jahr · gewonnen von …“). Prüfen, ob der Kern den
  Anlass am Stück speichert (`kern/spiel/trophaeen.ts`); falls nicht, ableiten oder als Feld ergänzen
  (nach E1 ohne Migration). Gilt für alle Trophäen-Arten, nicht nur den Championpokal.
- [x] **B4 · Klauen statt Pfoten in der Schau (Punkt 9, Teil 1).** Pfoten-Symbole in `minispiele/schau/SchauSpiel.svelte`
  / `schau/zeichnen.ts` und Katalogtext durch Krallen ersetzen (gezeichnetes SVG-Symbol, kein Bild nötig).
- [x] **B5 · Futter und Training trennen (Nachtrag Auftraggeber 2026-12-04).** *Entscheidung: vor 1.0 umsetzen; das
  Training soll nicht mehr „Futterplan“ heißen, Futter wird im Stall festgelegt, Training am Trainingsplatz.* Heute
  steckt die Disziplin im Plan (`Plan.training`, `kern/spiel/typen.ts`), und die Standardpläne „Aufzucht“ und
  „Erhaltung“ trainieren nicht – wer am Trog nichts umstellt, trainiert keinen Drachen. Vorschlag (abzunehmen mit dem
  ADR):
  1. **Kern:** Training als eigene Angabe am Drachen (`training: Disziplin | null`), `Plan` nur noch Futter; nach E1
     ohne Migration. Wochenlauf (`entwickleDrache`), `trainingsstand`, Versorgung (Mehrbedarf `trainingsBedarf` aus der
     Angabe am Drachen) und Rivalen/Vorführstände nachziehen. Neue Aktion zum Setzen samt `pruefe…`.
  2. **Freischalten:** *Auftraggeber 2026-12-04: kein Vorgabe-Training, ab Werk „Kein Training“; eine Disziplin ist
     erst mit ihrer Anlage wählbar.* Schlüpflinge trainieren nicht, Jungdrachen halb wie heute.
  3. **Futterpläne** ohne Training umbenennen (etwa „Kraftfutter“, „Glanzfutter“, „Feuerfutter“ statt „Renntraining“
     usw., `START_PLAENE` in `neues-spiel.ts`); Futterplan-Fenster und Plan-Editor ohne Trainingsfeld.
  4. **Oberfläche:** Im Fenster „Training“ (Trainingstafel am Trainingsplatz, Pinnwand, Menü) je Drache die Disziplin
     wählen oder „kein Training“; der Knopf „Plan ändern“ entfällt dort. Abschnitt „Trainiert hier nach Plan“ je Anlage
     heißt dann „Trainiert hier“. Eine Anlage bleibt keine Pflicht.
  5. **Texte und Doku:** Katalog `futterplan` und `training`, `systeme/aufzucht.md`, ADR (Training getrennt vom Futter).
  6. **Prüfen:** Langzeit-Probe auf dem Rechenserver, weil mit der Vorgabe künftig fast jeder Drache trainiert (Ligen,
     Siegquoten, Futterkosten); Durchspieltest und Oberflächenprüfung der betroffenen Fenster.
- [x] **B6 · Erfahrung spürbar machen und im Lebensbuch zeigen (Nachtrag Auftraggeber 2026-12-04).** *Entscheidung:
  vor 1.0 umsetzen.* Heute hebt Erfahrung (0–100 je Disziplin) den Basiswert um höchstens 8 % (`ERFAHRUNG.bonus`,
  `daten/drachenleben.ts`); gemessen sind nach zwei bis drei Jahren etwa +5 %. Zu sehen ist sie nur als Zahlenzeile im
  Steckbrief und als „Erfahrung +x“ im Ergebnisfenster. Vorschlag (abzunehmen):
  1. **Stufen mit Namen** je Disziplin (etwa Neuling, Geübt, Erfahren, Routinier, Veteran) als Tabelle im Kern, jede mit
     ihrer Wirkung („+6 % im Rennen“); Schwellen und Wirkung an einer Stelle.
  2. **Höchstwert anheben** auf etwa 12–15 %, festgelegt erst nach einer Langzeit-Probe auf dem Rechenserver. Starts
     bleiben die Hauptquelle, Training bringt wenig.
  3. **Lebensbuch:** oben ein Laufbahn-Kopf (je Disziplin Stufe mit Balken, Starts, Siege, Titel) und ein Eintrag in
     der Chronik beim Erreichen einer neuen Stufe („Ist jetzt ein Routinier im Rennen.“).
  4. **Steckbrief** zeigt Stufen statt roher Zahlen; Ergebnisfenster meldet einen Stufenaufstieg. Katalog `erfahrung`
     mit Stufen und Wirkung; `systeme/drachenleben.md` (Laufbahn und Erfahrung) nachziehen.
  Reihenfolge: nach B5, weil beide den Wochenlauf und das Lebensbuch berühren.
  *Stand 2026-12-04: Punkte 1, 3 und 4 umgesetzt (ADR 0040: Stufen Neuling bis Souverän, `mitErfahrung` mit Lebensbuch-Eintrag, Laufbahn im Lebensbuch, Stufen im Steckbrief). Das Ergebnisfenster meldet einen Aufstieg durch einen Start. Auf Wunsch des Auftraggebers stehen Training, Techniken, Erfahrung und Wettbewerbe auf einer eigenen Seite „Laufbahn“ im Steckbrief. Höchstwert auf Wunsch des Auftraggebers direkt 15 % (2026-12-04).*
