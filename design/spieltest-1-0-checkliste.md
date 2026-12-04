# Spieltest- & Abnahme-Checkliste vor 1.0

Stand: 2026-12-02 · **Alle Entwicklungsblöcke für 1.0 sind auf `main` abgeschlossen** (Kern-1.0, Phase 6, Umdekorieren im Atelier, vollständige Skelettdrachen-Quest mit Gewölbe & animiertem Grauschwinge, K.-o.-Kampfmodus nach ADR 0036, Mechanik-Entschlackung nach ADR 0037, gedeckelte Fehlversuchs-Erleichterung, Spielstand-Export/-Import als Vollpaket, Platzhalter-Vollprüfung samt aller 24 Porträts & Herbst-/Winter-Panoramen, Drachen-Darstellung je Szenenbild, Flugrennen-Parallax-Ebenen sowie Text- & Figurenstimmen-Audit).

Diese Checkliste bündelt alles, was vor dem **1.0-Release** noch von Hand gespielt, angesehen, abgenommen oder entschieden werden sollte.

---

## Starten & Bedienung

```sh
npm run -w packages/app dev
```

Danach [http://localhost:5180](http://localhost:5180) öffnen (alle Links unten zeigen auf den lokalen Dev-Server).

- **Tasten:** `H` hebt alle Hotspots hervor · `M` Menü · `W` Weiter bis zum nächsten Halt (`Umschalt+W` +1 Woche) · `P` Post · `Z` Zuchtbuch · `E` Abenteuerbuch · `B` Handbuch · `J` Plan der Jahreszeit.
- **Vorbereitete Spielstände:** Menü → „Vorbereitete Spielstände …“ (*Jahr 3*, *Jahr 8*, *Vor dem Abschied*) – direkt öffnen: [Spielstände-Auswahl](http://localhost:5180/#/hof?fenster=spielstaende).

---

## 1. Schnelle Sichtprüfung: Räume, Bilder & Jahreszeiten (~15–20 Min.)

- [ ] **Gründerwerkstatt & Wappen** → [Gründerwerkstatt öffnen](http://localhost:5180/?gruenden=1):
  - Überarbeitete Wappen-Symbole und symmetrischer Farbwahl-Kasten/Häkchen.
  - Gründer links untereinander, Großansicht per Klick, Chromosom-Tabelle (Spalten 1/2), Lastloci sichtbar, Info-Zeichen je Gen.
  - **Urschwinge** (vier Flügel) im Stehen und Liegen ansehen; neue **Keule** an Glutdrache und Lindwurm prüfen.
- [ ] **Kontor** → [Kontor öffnen](http://localhost:5180/?demo=kontor#/kontor):
  - Bautisch in situ mit schraffiertem Bodenschatten; kein Extra-Buch mehr im Raum.
  - Klick auf die **Wandkarte** öffnet Karte + Abenteuerbuch-Knopf (mit Neu-Markierung).
  - Arbeitswand (Pinnwand & Aktenschrank), Statuszeile bei **1280 × 720** (nicht abgeschnitten).
- [ ] **Stadt, Händlerhof & neue Jahreszeiten-Panoramen** → [Stadt Sommer](http://localhost:5180/?demo=himmelsdrache#/stadt) · [Stadt Herbst](http://localhost:5180/?demo=himmelsdrache&woche=13#/stadt) · [Stadt Winter](http://localhost:5180/?demo=himmelsdrache&woche=19#/stadt) · [Händlerhof Sommer](http://localhost:5180/?demo=himmelsdrache#/haendlerhof) · [Händlerhof Herbst](http://localhost:5180/?demo=himmelsdrache&woche=13#/haendlerhof) · [Händlerhof Winter](http://localhost:5180/?demo=himmelsdrache&woche=19#/haendlerhof):
  - **Händlerhof:** natürlicher Maßstab (Scheune, Menschentür, Heuballen, Gatter), perspektivisch passende Rieke, stimmige Herbst-/Winter-Panoramen.
  - **Stadt:** Händlerin links, Krämer Kaspar rechts, Schaufenster ohne Platzhalter, 4 Aushänge am Brett, Augenhöhe-Figuren vor der Gesindebörse (inkl. Lorenz & Verena).
- [ ] **Trophäenzimmer & Halle des Wächters** → [Trophäenzimmer Stufe 2](http://localhost:5180/?demo=trophaeenzimmer#/trophaeenzimmer) · [Stufe 1](http://localhost:5180/?demo=trophaeenzimmer&stufen=kontor:1#/trophaeenzimmer) · [Stufe 3](http://localhost:5180/?demo=trophaeenzimmer&stufen=kontor:3#/trophaeenzimmer):
  - Reparierte Kronleuchter in `ehrenhalle-2`, keine abgeschnittenen Tür-Ornamente, saubere Abschnittsnähte, neu gemalte Truhen.
  - Pokale auf Ehrenplatz-Podesten zentriert; Liga-Größenstaffelung (Dorf klein/Silber, Regional mittel, Königlich groß mit Krone); Schalter **„Umräumen“** verständlich?
  - **Halle des Wächters** (ganz rechts): geschlossenes Sandsteingewölbe/Höhle hinter Bruchsteinbögen (`halle-skelett`) mit freistehendem Museums-Drachenskelett, Felsspalte, vergittertem Stollen & Eichentür sowie allen 7 in situ auf Steinsockel gemalten Bannstücken.
- [ ] **Labor, Stall, Box & Bruthaus** → [Labor](http://localhost:5180/?demo=ausgebaut#/labor) · [Labor mit Werkbank](http://localhost:5180/?demo=expedition#/labor) · [Stall](http://localhost:5180/?demo=ausgebaut#/stall) · [Stall mit Schonung](http://localhost:5180/?demo=kampf#/stall) · [Box D1](http://localhost:5180/?demo=ausgebaut#/box/D1) · [Bruthaus](http://localhost:5180/?demo=ausgebaut#/bruthaus):
  - Werkbank & Esse in situ mit schraffiertem Schatten; Gemütspendel, Elementar-Resonator, Raumfiguren von Marga, Lorenz & Verena.
  - **Bruthaus:** gemaltes Thermometer im `TemperaturFenster` (nur noch 2 klare Modi: 32 °C normal / 34 °C warm).
  - **Stall (Spieltest 1, Punkte 7–12):** Strohballen-Maßstab, fressender Drache mit bewegtem Kiefer, schlafende Drachen mit deckenden Lidern, Schonung auf dem Namensschild und an der Pinnwand (kein Verband mehr, Spieltest 10), Hort in der Box (drei Größen).
- [ ] **Trainingsplatz, Sonnenwiese & alle 24 Porträts**:
  - Trainingsplatz in allen Jahreszeiten: [Frühling](http://localhost:5180/?demo=trainingsplatz&woche=1#/trainingsplatz) · [Sommer](http://localhost:5180/?demo=trainingsplatz&woche=7#/trainingsplatz) · [Herbst](http://localhost:5180/?demo=trainingsplatz&woche=13#/trainingsplatz) · [Winter](http://localhost:5180/?demo=trainingsplatz&woche=19#/trainingsplatz).
  - Große Sonnenwiese (Unterstand + neue Herbst-/Winter-Panoramen): [Sommer](http://localhost:5180/?demo=ausgebaut&woche=7&ruhestand=D1#/box/D1) · [Herbst](http://localhost:5180/?demo=ausgebaut&woche=13&ruhestand=D1#/box/D1) · [Winter](http://localhost:5180/?demo=ausgebaut&woche=19&ruhestand=D1#/box/D1).
  - Porträts (Personal, Händler, Rivalen, Odila) im einheitlichen Federaquarell-Stil ansehen.
- [ ] **Atelier der Malerin (inkl. Umdekorieren)** → [Atelier öffnen](http://localhost:5180/?demo=ausgebaut#/hof?fenster=atelier):
  - Schild „Auf Reisen“ / ComfyUI-Server einrichten, **Reiter „Räume umdekorieren“** (alle 7 Haupträume, 3 Entwürfe gegen Gold, Stil-Chips, Original & Musterbuch, kostenlos nach Gebäude-Ausbau), Drachen-Porträts und Wappen ändern.

---

## 2. Minispiele, K.-o.-Kampf & Wertung (~25 Min.)

- [ ] **Zielschießen** → [Zielschießen-Demo öffnen](http://localhost:5180/?demo=zielschiessen#/hof) *(wichtigster offener Spieltest-Punkt!)*:
  - Überarbeitete Steuerung: Kreuz am Einschlag, Atemtakt, ein Ziel zur Zeit, verborgener Mauszeiger (schwimmt die Maus oder fehlt ein Punkt?).
  - Gemalte Kulissen je Zielbahn; Drachenfigur links angeschnitten statt gestaucht – wirkt die Größe bei allen Arten stimmig?
  - Schwierigkeit, Vorhalten und direkte Punktewertung ([ADR 0021](entscheidungen/0021-anschauliche-wertung.md)) fair?
- [ ] **Ringvorführung** → [Ringvorführung-Demo öffnen](http://localhost:5180/?demo=ausgebaut#/hof):
  - Einheitliche Schau je Liga (alle Arten & Mischlinge gemeinsam, ADR 0037).
  - 3-Sekunden-Pause mit Richterschild & Countdown zwischen den Takten (zu kurz, genau richtig, zu lang?).
  - Gemalte 16:9-Kulisse und konsistente Richter je Veranstaltung.
- [ ] **Flug- & Bodenrennen** → [Flugrennen (Himmelsdrache)](http://localhost:5180/?demo=himmelsdrache#/hof) · [Bodenrennen (Lindwurm)](http://localhost:5180/?demo=lindwurm#/hof):
  - **Flugrennen:** 4 neue gemalte, nahtlos kachelbare Federaquarell-Parallax-Ebenen flüssig und stimmig?
  - **Bodenrennen:** gemalte Felspfad-Kulisse, Lesbarkeit von „hangauf/hangab“, Schrittmacher gut unterscheidbar?
  - Direkte Rennzeit-Wertung und Laufzeit-Spanne (schneller vs. langsamer Drache).
- [ ] **Bänderkampf (Liga) & K.-o.-Kampf (Turnier / Übung)** → [Kampfliga](http://localhost:5180/?demo=kampf#/hof) · [K.-o.-Turnier Woche 11](http://localhost:5180/?demo=turnier#/hof) · [Übungskampf am Kampfring](http://localhost:5180/?demo=kampf#/trainingsplatz):
  - **Kampfliga:** ohne Ringregeln (Arena-Requisiten dekorativ, ADR 0037), 3 dauerhafte Kampftechniken, grobe & feine Zeichen ohne Zoom lesbar (auch bei kleinem Funkendrachen & Lindwurm)? Offene Gegner-Kraftleiste + Lage-Schilder hilfreich?
  - **K.-o.-Kampfmodus (ADR 0036):** im Woche-11-Turnier und im Übungskampf-Umschalter prüfen – LP-Leiste, ohne Bänder, variabler Schaden/Streifschaden, `niedergesunken`-Endhaltung, konsequente Blessuren nach eigenen Rest-LP (3 Wochen Schonung / 2 Wochen mit Tierärztin).
  - Übungskampf am Kampfring: Umschalter Bänderkampf / K.-o.-Kampf und Wahl KI-Coach / zweiter Spieler.
- [ ] **Karte lesen & kurze Proben** → [Proben-Demo](http://localhost:5180/?demo=proben#/hof) · [Ranken-Probe direkt](http://localhost:5180/?demo=proben&ausflug=D1:ruinen#/hof?fenster=ausflug:D1):
  - Rätseldauer (< 1 Min.?), Klarheit der Richtungs-Hinweise.
  - Gemalte Kulissen für alle Proben (Kampf ohne Turnierrichter, Zielschießen ohne Festtags-Wimpelkette).
- [ ] **Spielflächengröße:** Füllen die Minispiele das Fenster gut genug, oder soll die Bühne noch rahmenloser werden?

---

## 3. Einstieg, Mechanik-Entschlackung (ADR 0037), Texte & Sicherung (~35–45 Min.)

- [ ] **Lehrjahr-Tutorial & Start ohne Labor** → [Neues Spiel starten](http://localhost:5180/?demo=start#/hof) · [Kontor](http://localhost:5180/?demo=start#/kontor):
  - Neues Spiel mit aktiviertem Tutorial starten: Aufgaben klar, Ziel-Hervorhebungen passend, sauber abschaltbar?
  - Laborkammer für 400 Gold erst bauen – fühlt sich das erste Jahr gut an?
- [ ] **Schwierigkeitsgrade** → [Gründung öffnen](http://localhost:5180/?gruenden=1):
  - **Normal** (25 Punkte): guter eigener Anfang?
  - **Schwer** (0 Punkte + verschärfte Preise/Gegner): mit Werkstatt-Gründern fair spielbar oder zu hart?
- [ ] **Mechanik-Entschlackung (ADR 0037) im Spielgefühl prüfen:**
  - **Plan der Jahreszeit:** nur noch Pflegen & Spielen (keine doppelten „Selbst trainieren“-Spalten); besondere Tage nur noch Ausflug & Kampftechnik (keine Schauvorbereitung/Brutpflege).
  - **Anlagen & Wissenschaftler:** Stufe-2-Trainingsanlagen & 5 Meistertechniken lohnend? Günstigere Wissenschaftler mit echten Dauerboni (Training, Erholung/Schonung, Glanz/Präsentation, Gelege-Vitalität) spürbar?
  - **Zustand & Halte:** Erschöpfung früher sichtbar, `Präsentation` im Steckbrief sichtbar, keine nervigen Routine-Halte mehr (nur im Wochenbericht); Schubladenschrank bewahrt nun 5 Briefarten auf.
  - **Aufträge & Deckanfragen** → [Aufträge-Demo (Post)](http://localhost:5180/?demo=auftraege#/hof?fenster=post) · [Pinnwand](http://localhost:5180/?demo=auftraege#/kontor?fenster=pinnwand): Merkmalswünsche alle züchtbar, Lohn fair über Händlerpreis, Deckgebühr mit Güte-Bonus & saubere Ortsangaben („im Zwinger Tannenhang“, „auf Gestüt …“).
- [ ] **Text- & Figurenstimmen-Audit (Stand 2026-12-02)** → [Rivalen & Post](http://localhost:5180/?demo=rivalen#/hof?fenster=post) · [Stadt](http://localhost:5180/?demo=ausgebaut#/stadt) · [Labor](http://localhost:5180/?demo=ausgebaut#/labor):
  - **Einheitlicher „du“-Ton & eigene Stimmen:** Alle 11 Angestellten im Gespräch (`PersonFenster`), Agathe (Gesindebörse), Meister Zahnrad (Feinmechaniker), Frau Siegelmann (Verbandshaus), Rieke, Kaspar und die Malerin ansprechen – klingen sie lebendig und unterscheidbar?
  - **Briefe & Halter:** Schlupf- & Erfolgsbriefe der 9 Halter (eigene Akzente & Grüße), Rivalen-Briefe (nach Dämpfung abwechslungsreich genug?), Festtags-Einladungen, amtlicher Verbandston (Siezen, korrekter Genitiv „des Funkendrachen“).
  - **Handbuch & Info-Zeichen:** Klarheit, Jargon-Freiheit („Erwachsen“ statt „Adult“, „Lebenspunkte“ statt „LP“, Ruhestand ab 16 Jahren), Dichte der Info-Zeichen (zu viele / genau richtig?).
  - **Ruf-Regeln & Preisverleihung:** Ruf-Deckel je Liga (25/60/100) verständlich? Preisverleihung nach Starts, aus Urkundenbriefen und im Halt-Fenster stimmig?
- [ ] **Klang, Animationen & Spielstand-Export/-Import** → [Menü öffnen](http://localhost:5180/?demo=ausgebaut#/hof?fenster=menue):
  - WebAudio-Raumklang je Raum und Klickgeräusche angenehm? Lautstärke/Stummschalten im Menü ok?
  - Papiertheater-Animationen (Fenster, Meldungen, Tutorial-Karte, brütende Eier) stimmig?
  - **Vollpaket-Sicherung testen:** Im Menü (Reiter „Spielstand“) Spielstand als Datei exportieren → in `EinstiegFenster`, `GruendenFenster` oder `SpielstaendeFenster` wieder importieren → Vorschau, Sicherheitsabfrage („Erst sichern“) und Wiederherstellung inkl. Wappen/Porträts/Umdekorationen prüfen.

---

## 4. Abenteuer, Grauschwinge-Finale & Langzeit-Spielgefühl (~30–40 Min.)

- [ ] **Abenteuer, Gerüchte & Drachen-Darstellung** → [Horn-Abenteuer](http://localhost:5180/?demo=horn#/hof) · [Schatzsuchen](http://localhost:5180/?demo=abenteuer#/hof):
  - Knopf **„Gerücht nachgehen“** beim Ausflug planen; normale Ausflüge bringen wieder Alltagsszenen.
  - Geöffnete Wahlen, Buchautor-Anmerkungen im Abenteuerbuch (ohne Klammern), Beinamen, **Drachen-Darstellung je Szenenbild** (`ganz` / `nah` / `ohne` in Innenräumen stimmig?).
  - Postmeister Fritz' Dankesbrief nach der Drachenpost: schlichtes Alltagspapier, eigener Briefschluss.
- [ ] **Werkbank & Expeditionen (ADR 0037)** → [Werkbank & Expeditionen](http://localhost:5180/?demo=expedition#/labor):
  - Kundschafterin Merle als feste Begleiterin gegen Honorar (kein Wochengehalt); ihre individuellen Rückkehr-/Misserfolgsbriefe lesen.
  - Direkte Werkbank-Fertigung ohne Wartezeit, `Granatring` landet in der Vitrine, Glücksbringer als reine Hort-Andenken, gedeckelte Fehlversuchs-Erleichterung.
- [ ] **Skelettdrachen-Quest & Grauschwinge-Finale** → [Gewölbe vor Finale](http://localhost:5180/?demo=grauschwinge#/trophaeenzimmer) · [Ausflug in die Gruft starten](http://localhost:5180/?demo=grauschwinge#/box/D1) · [Begegnung mit Grauschwinge direkt](http://localhost:5180/?demo=grauschwinge&ausflug=D1:ruinen:gruft-begegnung#/hof?fenster=ausflug:D1):
  - Im Trophäenzimmer rechts zuerst das **Gewölbe** mit 6 gelösten Bannstücken (7. Sockel noch leer) ansehen.
  - Ausflug „Ruinen → Gerücht nachgehen (Grauschwinges Gruft)“ starten: Abstieg + Begegnung mit dem **animierten Skelettdrachen „Grauschwinge“** (`6/6 Bannstücke gelöst`, kein Fehlversuchs-Nachlass) im **K.-o.-Kampf** (LP-Leiste, ohne Bänder) bestehen.
  - Danach prüfen: Holzkugel (Nr. 7), Beiname *Wächterfreund*, **Odilas Brief** (auf Alltagspapier mit ihrem Porträt!) und Verwandlung in die vollständige **Halle des Wächters**!
- [ ] **Vorbereiteter Stand „Jahr 8, Frühling“** → [Vorbereitete Spielstände öffnen](http://localhost:5180/#/hof?fenster=spielstaende):
  - Regionalliga, Sonnenwiese, Rückdeckung, Trainingsplatz Stufe 2 & **Meistertechniken** (lohnen sich Preis & 1 Jahreszeit Lehrauftrag? Effekt spürbar?).
  - Abgelaufene Meistertitel im Steckbrief als „früher: …“; Fortbildung & Erfahrung der Angestellten spürbar?
- [ ] **Vorbereiteter Stand „Vor dem Abschied“ (Jahr 31)** → [Vorbereitete Spielstände öffnen](http://localhost:5180/#/hof?fenster=spielstaende):
  - **Abschiedsszene** (`drachenruh`) und Gedenktafel an der Erinnerungswand – stimmt der Ton?
  - Option **„Ohne Abschied“** im Menü prüfen.
  - Eindruck zum **Spätspiel-Gold** (fehlt ab Jahr 12 eine Geldsenke, oder stört es nicht?).

---

## 5. Offene Abnahmen & Abschluss vor dem 1.0-Release

- [ ] **Offene Bild-Abnahmen unter `packages/app/screenshots/` sichten** (falls noch nicht abgehakt):
  - `befunde-kontor/` (Abenteuerbuch / Trainingsplatz auf Übersicht)
  - `kampf-bilder/`, `kampfliga/`, `platzhalter-abnahme/`, `zielschiessen-drache/`, `fenster/59zd*`–`59zg*`, `wappen/`
- [ ] **Endgültigen Spieltitel wählen** → [titelideen.md](titelideen.md).
- [ ] **Veröffentlichung klären:**
  - Repository öffentlich stellen?
  - GitHub Pages auf Quelle „GitHub Actions“ stellen?
  - Dependabot aktivieren?
- [ ] **Spieltest-Befunde notieren & abarbeiten:**
  - Kurz aufschreiben, was gestört hat (Raum/Fenster + Gefühl + Balancing-Wünsche, z. B. Zielschießen-Wertung oder Schwer-Start).
  - Nacharbeiten umsetzen und prüfen.
- [ ] **Abschließender Firefox-Prüflauf vor 1.0-Tag:**
  ```sh
  ./werkzeuge/abschluss.sh --firefox
  ```
  *(Erst nach den letzten Spieltest-Nacharbeiten ausführen.)*
