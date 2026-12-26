# Block 1 – Wege und Fenster

Pfade ab `packages/app/src/`.

- [ ] **U1 · Ein einziger Weg zu schließen.** ×, Esc (`App.svelte`, `taste`) und Klick daneben (`fenster/FensterSchicht.svelte`) laufen über dieselbe Schließen-Logik, die das oberste Fenster anmeldet.
  - Betroffen: `GruendenFenster`, `EinstiegFenster`, `TagFenster`; alle übrigen Fenster mit eigenem `onschliessen` durchsehen.
  - Die Gründung schließt nicht durch einen Klick daneben. „Abbrechen“ heißt beim ersten Start „Klassisch beginnen“.
  - *Fertig, wenn* je Fenster mit eigener Logik ein Test Esc und Klick daneben prüft und nach der Gründung immer die Begrüßung folgt.
- [ ] **U8 · Entwürfe nicht stillschweigend verwerfen** (nach U1). Ein Schalter am Fenster meldet ungespeicherte Eingaben. Dann schließt der Klick daneben nicht, Esc und × fragen „Entwurf verwerfen?“. Mindestens Futterplan und Gründung; weitere Formulare suchen.
- [ ] **U11 · Browser-Zurück schließt das oberste Fenster** (nach U1, U8). `lib/navigation.svelte.ts` kennt bisher nur den Raum. Mit Rückfrage aus U8. Im laufenden Minispiel (`wegklickbar` in `lib/fenster.ts`) ohne Wirkung.
  - *Fertig, wenn* ein Test Fensterstapel, Raumwechsel und Neuladen abdeckt und kein Zurück aus dem Spiel führt, solange ein Fenster offen ist.
- [ ] **U3 · Handlungen in den Fuß des Steckbriefs.** Zuwendung, Futterplan, Vergleichen und „Abgeben …“ fest im Fuß von `SteckbriefFenster`. Hinter „Abgeben …“ stehen Ruhestand, Vermitteln und Verkaufen mit ihren bisherigen Rückfragen und Sperrgründen.
  - Den Punkt „Vermitteln“ in den [Beobachtungen](../beobachtungen/oberflaeche-und-texte.md) schließen.
- [ ] **U4 · Menü ordnen** (`MenueFenster`).
  - Einträge wechseln weiterhin den Raum.
  - Oben „Häufig“: Plan der Jahreszeit, Anschlagbrett, Paarungsbuch, Zuchtbuch, Baupläne, Post. Darunter die Orte in der Reihenfolge der Leiste **(abzunehmen)**.
  - Neuer Abschnitt „Drachen“ mit allen eigenen Tieren, Klick öffnet den Steckbrief.
  - Werkbank, Ausflug und Expedition ergänzen. Atelier und Jahreswertung unter Stadt. „Truhe“ wird zu „Finanzen“ und „Trophäentruhe“.
  - Das Fenster wird so hoch, wie der Bildschirm erlaubt.
  - Tastaturhilfe aus `NAVIGATION` (`raeume/index.ts`) erzeugen; Taste 7 fehlt heute.
- [ ] **U2 · Ortsnamen in der Leiste.** Ab etwa 1600 px neben dem Symbol, darunter klein unter dem Symbol; bei keiner Größe ohne Namen. Regeln in `stil/spiel.css` (heute `max-width: 1950px`), Platz gibt die Statuszeile ab.
  - „+1“ wird zum schlichten Knopf „1 Woche“ (im selben Zug, weil er denselben Platz braucht).
  - Eigenes Piktogramm für die Stadt statt der Waage: Tor oder Marktstand **(abzunehmen)**.
  - Taste H zeigt auf der Übersicht zusätzlich die Namen der Gebäude als Schilder.
  - *Fertig, wenn* die Leiste mit sieben Orten bei 1280 px einzeilig bleibt; mit großer Schrift darf sie umbrechen.
- [ ] **U6 · Titelschild öffnet den Ausbau.** Das Schild oben im Raum („Steinstall · 6 von 8 Boxen belegt“) wird anklickbar und öffnet `AusbauFenster` des Gebäudes. Nur bei Räumen mit Ausbau; mit Tab erreichbar und in der Statuszeile benannt. Kein Hinweis auf bezahlbare Ausbauten. Der Ausschnitt des Kontors bleibt.
- [ ] **U7 · Von Drache zu Drache.** Pfeile „voriger / nächster Drache“ im Kopf des Steckbriefs und in der Box, in Boxenreihenfolge; der Stall merkt sich seinen Ausschnitt **(abzunehmen)**.
- [ ] **U9 · Ausflug direkt erreichen.** Im Plan der Jahreszeit ersetzen „Ausflug …“ und „Technik …“ den Knopf „Tage“ und öffnen gleich die jeweilige Wahl. In der Box öffnet der Sattel die Techniken **(abzunehmen)**.
- [ ] **U10 · Entscheidung über das Ei nach oben.** „Selbst ausbrüten“ und „An einen Halter“ stehen je Ei unter dem Bild im Kopf der Spalte, der beim Scrollen stehen bleibt (`EierkisteFenster`) **(abzunehmen)**.
- [ ] **U5 · Ausflugsziele auf der Wandkarte.** Was `AusflugFenster` anbietet, steht auch auf der Karte: blass, mit „noch nicht besucht“. Das leere Abenteuerbuch bekommt „Ausflug planen“ **(abzunehmen)**. Katalogtext `wandkarte` anpassen; er sagt heute, die Karte zeige nur besuchte Ziele.
- [ ] **A8 · Eine Regel für Knopffarben.** Rot nur für die Haupthandlung, höchstens einmal je Fenster. Grün (`knopf moos`) nur zum Bestätigen in Rückfragen. Alles andere samt „Schließen“ schlicht. Regel in `packages/app/AGENTS.md` ergänzen.
- [ ] **A6 · Weniger Leere unten in Fenstern.** `lib/komponenten/schnittkante.ts`: höchstens eine Zeilenhöhe Leere, sonst den Inhalt anschneiden und weich ausblenden **(abzunehmen)**. Auch mit großer Schrift prüfen.
- [ ] **U13 · Kleinigkeiten** **(abzunehmen)**
  - [ ] „Weiter?“ (`WeiterFragenFenster`): Knopf „Noch nicht“.
  - [ ] Anschlagbrett: Solange ein eigener Start offen ist, nur „Antreten“, nicht auch „Starts austragen“.
  - [ ] Codex: Das rechte Bücherregal im Labor öffnet ihn; der Knopf an der Labortafel bleibt.
  - [ ] Anschlagbrett und Steckbrief: je Begriff ein Info-Zeichen, Alltagswörter ohne.
  - [ ] Steckbrief und Zuchtnotizbuch: Name des gewählten Abschnitts neben dem Symbol im Register.
  - [ ] Leere Kinderstube: schmales Fenster mit Weg zum Paarungsbuch.
  - Die leere Sonnenwiese steht in [Block 3](3-bilder.md).
