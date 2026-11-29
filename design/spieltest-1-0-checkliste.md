# Spieltest-Checkliste vor 1.0

Stand: 2026-11-29 · Alle Kern-1.0-Features, Phase-6-Blöcke (Tutorial, Sound, Animationen, Balancing) und Sichtprüfungs-Nacharbeiten sind auf `main`. Diese Liste bündelt alles, was vor dem 1.0-Release noch von Hand gespielt, angesehen oder entschieden werden sollte.

## Starten

```sh
npm run -w packages/app dev
```

Danach `http://localhost:5180` öffnen.

- **Tasten:** `H` hebt alle Hotspots hervor · `M` Menü · `W` Weiter bis zum nächsten Halt (`Umschalt+W` +1 Woche) · `P` Post · `Z` Zuchtbuch · `E` Abenteuerbuch · `B` Handbuch · `J` Plan der Jahreszeit.
- **Vorbereitete Stände:** Menü → „Vorbereitete Spielstände …“ (*Jahr 3*, *Jahr 8*, *Vor dem Abschied*).
- **Direkte Vorführstände:** URL mit `?gruenden=1` oder `?demo=<name>` (z. B. `http://localhost:5180/?demo=trophaeenzimmer#/trophaeenzimmer`).

---

## 1. Schnelle Sichtprüfung der letzten Umbauten (~15 Min.)

- [ ] **Gründerwerkstatt & Wappen** (`?gruenden=1`):
  - Überarbeitete Wappen-Symbole und symmetrischer Farbwahl-Kasten/Häkchen.
  - Gründer links untereinander, Großansicht per Klick, Chromosom-Tabelle (Spalten 1/2), Lastloci sichtbar, Info-Zeichen je Gen.
  - **Urschwinge** (vier Flügel) im Stehen und Liegen ansehen; neue **Keule** an Glutdrache und Lindwurm prüfen.
- [ ] **Kontor** (`?demo=kontor#/kontor`):
  - Bodenschatten unter dem Bautisch.
  - Kein Extra-Buch mehr im Raum; Klick auf die **Wandkarte** öffnet Karte + Abenteuerbuch-Knopf (mit Neu-Markierung).
  - Arbeitswand (Pinnwand & Aktenschrank), Statuszeile bei **1280 × 720** (nicht abgeschnitten).
- [ ] **Stadt & Händlerhof** (`?demo=himmelsdrache#/stadt` und `#/haendlerhof`):
  - **Händlerhof:** neues Panorama im natürlichen Maßstab (Scheune, Menschentür, Heuballen, Gatter) und perspektivisch vergrößerte Rieke.
  - **Stadt:** Händlerin links, Krämer Kaspar rechts, Schaufenster ohne Platzhalter, 4 Aushänge am Brett.
- [ ] **Trophäenzimmer & Halle des Wächters** (`?demo=trophaeenzimmer#/trophaeenzimmer`):
  - Keine abgeschnittenen Tür-Ornamente oder Kronleuchter, saubere Abschnittsnähte, neu gemalte Truhen in allen Stufen.
  - Pokale auf Ehrenplatz-Podesten zentriert; Liga-Größenstaffelung (Dorf klein/Silber, Regional mittel, Königlich groß mit Krone).
  - **Halle des Wächters** (5. Abschnitt ganz rechts): Schrein mit ruhendem Skelettdrachen-Relief über den 7 Sockeln + alle 7 gelösten Bannstücke (inkl. Windharfe, Handschuh, Namensband, Steinei, Holzkugel).
  - Klick auf ein Stück → Großansicht mit allen Gewinnen; Schalter **„Umräumen“** oben links verständlich?
- [ ] **Labor, Stall & Box** (`?demo=ausgebaut#/labor`, `#/stall`):
  - Gemütspendel, Elementar-Resonator, Farbkundler Lorenz, Anatomin Verena im Labor; Werkbank in der Werkecke.
  - **Stall (Spieltest 1, Punkte 7–12):** Maßstab der Strohballen, fressender Drache mit bewegtem Kiefer, schlafende Drachen mit deckenden Lidern, Verband bei Schonung (`?demo=kampf#/stall`), Requisiten in Box/Bruthaus/Kontor passend zur Perspektive.
  - **Hort** in der Box sichtbar (drei Größen) + Übersicht im Lebensbuch.
- [ ] **Jahreszeiten & Atelier (inkl. Umdekorieren):**
  - Trainingsplatz in Frühling/Herbst (`?demo=trainingsplatz#/trainingsplatz`), Unterstand auf der Großen Sonnenwiese Sommer/Winter.
  - **Atelier der Malerin** (`?demo=ausgebaut#/hof` → Atelier): Schild „Auf Reisen“ / ComfyUI-Server einrichten, **Reiter „Räume umdekorieren“** (alle 7 Haupträume, 3 Entwürfe gegen Gold, Stil-Chips, Original & Musterbuch, kostenlos nach Gebäude-Ausbau) und Drachen-Porträt / Wappen ändern.

---

## 2. Minispiele & anschauliche Wertung (~25 Min.)

- [ ] **Zielschießen** (`?demo=zielschiessen`) *(wichtigster offener Spieltest-Punkt!)*:
  - Überarbeitete Steuerung: Kreuz am Einschlag, Atemtakt, ein Ziel zur Zeit, verborgener Mauszeiger (schwimmt die Maus oder fehlt ein Punkt?).
  - Drachenfigur links angeschnitten statt gestaucht – wirkt die Größe bei allen Arten stimmig?
  - Schwierigkeit, Vorhalten und direkte Punktewertung ([ADR 0021](entscheidungen/0021-anschauliche-wertung.md)) fair?
- [ ] **Ringvorführung** (`?demo=ausgebaut`):
  - 3-Sekunden-Pause mit Richterschild & Countdown zwischen den Takten (zu kurz, genau richtig, zu lang?).
  - Neue gemalte 16:9-Kulisse; Richter je Veranstaltung konsistent.
- [ ] **Flug- & Bodenrennen** (`?demo=lindwurm`, `?demo=himmelsdrache`):
  - **Bodenrennen** auf dem Felspfad: neue gemalte Kulisse, Lesbarkeit von „hangauf/hangab“, Schrittmacher unterscheidbar?
  - Direkte Rennzeit-Wertung und Laufzeit-Spanne (schneller vs. langsamer Drache).
- [ ] **Bänderkampf, Liga & Turnier** (`?demo=kampf`, `?demo=turnier`):
  - Grobe & feine Zeichen **ohne Zoom** gut genug lesbar (auch beim kleinen Funkendrachen und Lindwurm)?
  - Offene Gegner-Kraftleiste + Lage-Schilder („viel stärker als …“) hilfreich oder zu leicht?
  - Tempo & Spannung der Ligakämpfe (werden bis zu ~15 Minispiele im Jahr zu viel?) und 8er-K.-o.-Turnier in Woche 11.
  - Übungskampf am Kampfring: eigener Gegner & Wahl zwischen KI-Coach / zweitem Spieler.
- [ ] **Karte lesen & kurze Proben** (`?demo=proben`):
  - Rätseldauer (< 1 Min.?), Klarheit der Richtungs-Hinweise („südlich der alten Eiche“).
  - Neue gemalte Kulissen für „Durch die Schlucht“ und „Ranken wegbrennen“.
- [ ] **Spielflächengröße:** Füllen die Minispiele das Fenster gut genug, oder soll die Bühne noch rahmenloser werden?

---

## 3. Neues Spiel: Einstieg, Tempo & Gefühl (~45–60 Min.)

- [ ] **Lehrjahr-Tutorial:** Neues Spiel mit aktiviertem Tutorial starten – sind die Aufgaben klar, passen die Ziel-Hervorhebungen auf der Bühne, lässt es sich sauber abschalten?
- [ ] **Start ohne Labor:** Laborkammer für 400 Gold erst bauen – fühlt sich das erste Jahr gut an oder fehlt am Anfang etwas?
- [ ] **Schwierigkeitsgrade (`?gruenden=1`):**
  - Fühlt sich **Normal** (25 Punkte) wie ein guter eigener Anfang an?
  - Ist **Schwer** (0 Punkte + verschärfte Preise/Gegner) mit Werkstatt-Gründern noch gut spielbar oder zu hart?
- [ ] **Klang & Animationen:**
  - WebAudio-Raumklang je Raum und Klickgeräusche angenehm? Lautstärke/Stummschalten im Menü ok?
  - Papiertheater-Animationen (Fenster, Meldungen, Tutorial-Karte, brütende Eier) stimmig?
- [ ] **Rhythmus, Texte & Ruf:**
  - Tempo je Spieljahr (Minuten/Jahr) und Häufigkeit der Halte bei „Weiter“.
  - **Ruf-Regeln verständlich?** (Deckel je Liga 25/60/100, nur bester Platz je Festtag zählt.)
  - **Briefe & Texte:** Anrede mit Züchtername/Gestüt, Briefe klingen wie Briefe, Rivalen-Post nach Dämpfung abwechslungsreich genug, Info-Zeichen-Dichte (zu viele/zu wenige?).
  - **Preisverleihung:** Erscheint nach „Starts austragen“, aus Urkundenbriefen und im Halt-Fenster bei Personal-Siegen.
- [ ] **Personal & Aufträge (`?demo=auftraege`):**
  - Erfahrung & Fortbildung der Angestellten (spürbar, Kosten/Abwesenheit ok?).
  - Lieferaufträge & Deckanfragen per Brief (Pinnwand-Integration, Lohn, Frist).

---

## 4. Abenteuer & Langzeit-Spielgefühl (~30–40 Min.)

- [ ] **Abenteuer & Gerüchte** (`?demo=horn`, `?demo=grauschwinge`, `?demo=abenteuer`, `?demo=expedition`):
  - Knopf **„Gerücht nachgehen“** beim Ausflug planen; normale Ausflüge bringen wieder Alltagsszenen.
  - **Horn-Abenteuer** & L4/L5-Abenteuer: geöffnete Wahlen, Buchautor-Anmerkungen im Abenteuerbuch, Beinamen, 3:2-Szenenbilder mit eigenem Drachen davor.
  - **Skelettdrachen-Finale (`?demo=grauschwinge`):** Im Trophäenzimmer zuerst die **Nische** mit 6 gelösten Bannstücken (7. Sockel noch leer) ansehen; dann in der Box „Ausflug → Ruinen → Gerücht nachgehen (Grauschwinges Gruft)“ starten, Abstieg + Begegnung mit **Grauschwinge** (`6/6 Bannstücke gelöst`) und Bänderkampf gegen ihn bestehen → Holzkugel (Nr. 7), Beiname *Wächterfreund*, Odilas Brief und Verwandlung zur **Halle des Wächters** prüfen!
  - **Werkbank & Expeditionen:** Kundschafterin Merle einstellen, Glücksbringer, Güte (knapp/gelungen/glänzend), Bannstücke-Lösung an der Werkbank.
- [ ] **Vorbereiteter Stand „Jahr 8, Frühling“:**
  - Regionalliga, Sonnenwiese, Rückdeckung, Trainingsplatz Stufe 2 & **Meistertechniken** (Lohnen sich Preis & 1 Jahreszeit Lehrauftrag? Ist der Effekt spürbar?).
  - Abgelaufene Meistertitel im Steckbrief als „früher: …“.
- [ ] **Vorbereiteter Stand „Vor dem Abschied“ (Jahr 31):**
  - **Abschiedsszene** (`drachenruh`) und Gedenktafel an der Erinnerungswand – stimmt der Ton?
  - Option **„Ohne Abschied“** in den Einstellungen prüfen.
  - Eindruck zum **Spätspiel-Gold** (fehlt ab Jahr 12 eine Geldsenke, oder stört es nicht?).

---

## 5. Abschluss-Entscheidungen vor 1.0

- [ ] **Endgültigen Spieltitel wählen** (siehe [titelideen.md](titelideen.md)).
- [ ] **Veröffentlichung klären:** Repo öffentlich stellen? GitHub Pages („GitHub Actions“)? Dependabot aktivieren?
- [ ] **Befunde notieren:** Kurz aufschreiben, was gestört hat (Raum/Fenster + Gefühl). Nach dem Beheben läuft der abschließende **Firefox-Prüflauf** (`abschluss.sh --firefox`).
