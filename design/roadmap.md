# Roadmap

Status: Entwurf

Abgeschlossene Phasen (0–5, Langzeit-Slice) und die erledigten Punkte von Phase 6 stehen im [Roadmap-Archiv](roadmap-archiv.md). Hier bleibt nur, was noch offen ist.

## Offen aus früheren Phasen

- [ ] **Spieltest durch den Auftraggeber** (erste Runde am 2026-11-13, [Befunde](reviews/2026-11-13-spieltest-befunde.md); offen bleiben die Zeit je Spieljahr und die Fragen zu Texten und Ruf; [Anleitung und Fragen](spieltest-langzeit-slice.md); vorbereitete Spielstände für Jahr 3, Jahr 8 und kurz vor einem Abschied liegen bereit): die ersten zwei Stunden, dazu ein vorbereiteter Spielstand im achten Jahr, damit Ruhestand und Abschied spielbar werden. Dabei messen, wie viele echte Stunden ein Drachenleben dauert (entschieden am 2026-11-13: [lange Drachenleben](balancing.md#lange-drachenleben-2026-11-13)).

## Phase 6 – Feinschliff und Veröffentlichung

Erledigt: siehe [Roadmap-Archiv, Phase 6](roadmap-archiv.md#phase-6--feinschliff-und-veröffentlichung-erledigte-punkte).

- **Eigener Grafikstil für 1.0:** Der jetzige Stil wirkt generisch und vermittelt den „KI-generiert“-Eindruck. Vor 1.0 einen unverwechselbaren Stil finden, Kandidaten:
  - „voll in den 90ern“ (passend zu den Fenstern im 90er-Stil)
  - Pergament-Skizzen wie aus alten Büchern, kunstvoll gezeichnet – Renaissance-Stil (Bestiarien, Studienblätter) oder mittelalterlich (Buchmalerei)
  - Prüfen, ob mehrere Stile gleichzeitig wählbar ausgeliefert werden können (Teilebibliothek und Raumbilder je Stil)
  - Stand 2026-11-11: Probebilder und Konzepte zu acht Kandidaten liegen vor ([Stil-Kandidaten](grafik/stil-kandidaten.md), [Galerie](../prototypen/stilproben/index.html)); der Auftraggeber hat das **Papiertheater in kolorierter Federzeichnung** gewählt, ohne Schnittkante und mit leichtem Schatten ([ADR 0015](entscheidungen/0015-optik-papiertheater-in-kolorierter-federzeichnung.md)); ein Spike zeigt den Drachen als bewegte Gliederfigur ([Papierdrache](../prototypen/spikes/papierdrache/README.md)). Die Papier-Einfärbung des Renderers liegt als Option vor (Lasur über der Federzeichnung). Stand 2026-11-13: Die Gliederfigur liegt als Modul in der Darstellung (`packages/darstellung/src/figur/`), die App nutzt sie noch nicht. Fliegen ist als zweite Figur aus der Flugpose gelöst. Nächste Schritte stehen als Arbeitspakete mit Abnahmekriterien in der [Umsetzung](grafik/papiertheater-umsetzung.md)
  - Stand 2026-11-14: Die Umsetzung steht kurz vor dem Abschluss ([Umsetzung](grafik/papiertheater-umsetzung.md)): Teile im Papierstil, alle Drachen als Papierfiguren, alle Räume, Gebäude, Requisiten, Figuren und Porträts im Stil, die Oberfläche „Zuchtbuch“ mit Bühne ohne Beschnitt. Offen sind zwei Auflagen (Daumenregister mit Symbolen, gepflegter Graskranz), die Abschlussfotos (lokal mit `aufnehmen.sh`, nicht im Repository) und die Rückfrage zur alten Fassung (`gemalt`); als eigenes Paket danach folgt das Kiefergelenk der Drachenköpfe
  - Die Stilentscheidung fällt, bevor weitere Raumbilder entstehen, also schon vor den Bildern für Phase 5. Sonst wird jedes Bild zweimal bezahlt ([Konzept-Überarbeitung](reviews/2026-11-11-konzept-ueberarbeitung.md#hinterfragte-grundsatzentscheidungen)).
- **Zu korrigieren vor 1.0** (Befunde des Auftraggebers am Kontaktbogen, 2026-12-10; Bilder in `packages/app/screenshots/beobachtungen-2026-12-10/`, lokal):
  - [x] **Dankschreiben des Königs aus dem Spiel nehmen:** Solange es keine Königlichen Aufträge gibt, darf es nicht auftreten (nicht mit dem ersten Lieferauftrag). Es kommt mit den Königlichen Aufträgen nach 1.0; Bild entfällt bis dahin.
  - [x] **Kinderstube:** Der Drache überlappt die Bauklötze (`03-kinderstube-einzelbilder.jpg`). Drachen auf freie Fläche stellen.
  - [x] **Überlappungen allgemein ausschließen:** Drachen und Figuren dürfen Requisiten, Bäume und Gebäude im Raumbild nicht überdecken. Als Prüfung für alle Räume (Ankerflächen gegen belegte Bildbereiche), damit es nicht nur fallweise behoben wird.
  - [x] **Himmelsdrache:** Die Quaste schließt nicht sauber an den Schwanz an (`05-06-nahaufnahmen-glut-himmel-funken.jpg`).
  - [x] **Kontor:** Der Kalender rechts vom Fenster sitzt nicht mittig auf seiner Holzunterlage.
  - [x] **Kontor, Wandkarte:** Statt der alten gemalten Karte die echte Wandkarte zeigen, mindestens eine mit deren Geographie; möglichst per Inpainting in `kontor/kontor-1…3`, damit sie zum Raumbild passt (Qwen-Image über den Rechenserver).
  - [x] **Ruheständler im Hof:** Drachen und Unterstand der Sonnenwiese überlappen die Bäume. Auf eine freie Fläche umziehen (`raeume/hof.ts`, Anker `sonnenwiese-unterstand`).
- **Zu korrigieren vor 1.0, zweite Runde** (Auftraggeber zur Abnahmeliste, 2026-12-10; Liegeposen, Nest/Ei, Glutdrache, Funkendrache, Karte lesen, Proben-Strecken und Grauschwinge im Kampf sind abgenommen):
  - [x] **Fressen in der Box:** Futter vor dem Hals, aber hinter dem Maul. Lindwurm und Himmelsdrache: Hals beim Fressen weiter links ansetzen, flacher ([Drachen-Darstellung](beobachtungen/drachen-darstellung.md)).
  - [x] **Händlerhof:** Schatten vom Betrachter weg (nach hinten), teilweise vom Drachen verdeckt; die Händlerin bekommt einen Schatten.
  - [x] **Kampf:** Maßstab der Drachen prüfen und sie größer zeigen; Kampfrichter ohne Beine und höher, wie bei der Schau.
  - [x] **Porträts und Figuren:** auf zu große Ähnlichkeit geprüft (Vergleichsbogen lokal `packages/app/screenshots/portraet-aehnlichkeit/gruppen.jpg`). Drei Porträts neu erzeugt (folgende Punkte), plus Raumfigur `labor/anatomin` für Anatomin Verena im selben Zug mit ihrem neuen Porträt als Referenz. **Regel (Auftraggeber 2026-12-11):** Wird irgendein Porträt neu erzeugt, dessen Person eine Raumfigur hat (etwa Rudi), wird die Figur mit dem neuen Porträt als Referenz ebenfalls neu erzeugt (Skill `bilder-erzeugen`); Figuren mit Porträt: Bruno, Ilka, Wendel, Händlerin Rieke, Ammerland, Krämer, Konrad, Stallbursche, Marga, Rudi, Hella, Verena (`labor/anatomin`). Die Raumfiguren untereinander sind unterscheidbar (Bogen `…/portraet-aehnlichkeit/figuren.jpg`, 2026-12-11; Richter und Richterin sind gewollt ein Paar). Von den Porträts sind die übrigen (Stallbursche/Rudi, Bruno/Konrad/Krämer, Marga/Silberquell) unterscheidbar genug. Der Anschnitt oben ist behoben: Person- und Gesindebörse-Fenster vom 2026-12-10 zeigen die Porträts ganz.
  - [x] **Porträt neu: Frau Siegelmann, Schreiberin des Verbands** (`portraets/verband`, Nano Banana, **ohne Referenzbild**, 2026-12-11).
  - [x] **Porträt neu: Ricarda Kaltfurt, Rivalin** (`portraets/zuechter-kaltfurt`, Nano Banana, ohne Referenzbild, 2026-12-11).
  - [x] **Porträt neu: Anatomin Verena** (`portraets/anatomin`, Nano Banana, ohne Referenzbild, plus Raumfigur `labor/anatomin` mit neuem Porträt als Referenz, 2026-12-11).
  - Kopflagen in `packages/app/src/raeume/portraets.ts` angepasst, Kontaktbogen (`packages/app/screenshots/portraets/kontaktbogen.png` und `orte.png`) neu aufgenommen und geprüft.
  - [x] **Szenenbilder:** `brunnen-schreihals` und `brunnen-magnet` mit nahem Drachen.
- **Zu korrigieren vor 1.0, dritte Runde** (Auftraggeber, 2026-12-11):
  - [x] **Gesperrte Knöpfe rutschen hoch:** Der Sperrgrund stand unter dem Knopf und verschob ihn (etwa „Gestüt gründen“ neben „Zurück“). Jetzt erscheint er als Zettel beim Darüberfahren.
  - [x] **Lücken in den Flügelknochen:** Die geringelte Horn-Textur zerfiel an den dünnen Fingern in Stücke; die Finger sind jetzt durchgehende Knochen mit Tuschekontur.
  - [x] **Schaumeisterschaft, Schilder:** Die Schilder der Erscheinung stecken beim Dreiergremium hinter dem breiten Pult.
  - [x] **Schaumeisterschaft, Finalring:** Die beiden Gegner stehen nur am Rand im Hintergrund, statt im Ring mitzulaufen.
  - [x] **Schaumeisterschaft, Reihenfolge:** Nach der Vorrunde kam erst der Countdown, dann die Übersicht und sofort der Takt. Richtig ist: Übersicht, Countdown, los.
  - [x] **Lieferauftrag unter „Jetzt steht an“:** Er trägt schon „erledigt“, bevor man ihn angeklickt hat, und der Knopf heißt „Schlupfbrief lesen“ statt passend zum Auftrag.
  - [x] **Rennen, Startaufstellung:** Alle Drachen starteten direkt übereinander. Jetzt starten die Gegner im Feldrennen gestaffelt über und unter dem eigenen Drachen und finden bis vor das erste Tor zur Linie (Bild und Wertung gleich).
  - [x] **Zielschießen-Meisterschaft, große Scheibe am Ende:** Sie steht jetzt mittig zwischen beiden Drachen, schon vor dem Schuss des Gegners, und klappt zwischen den Finalschüssen nicht mehr weg (Probe auf der Entwicklerseite: `spiel=ziel-meister`).
  - [x] **Raumumbau der Künstlerin zu nah am Vorbild:** Die drei Entwürfe von „Räume umdekorieren“ unterschieden sich kaum vom Standardbild. Jetzt malt das Grundmodell mit stärkerer Prompt-Führung (cfg 2) und einem Prompt, der auch Möbel, Wände und Licht umgestaltet, die Raumaufteilung aber festhält; die Strukturprüfung misst die grobe Helligkeitsverteilung. Abzunehmen im Atelier; Befunde in [Bild-Pipeline](beobachtungen/bild-pipeline.md).
  - [x] **Ideallindwurm, Nackenplatten:** Die Stacheln des kleinen Kopfkamms schwebten über dem Nacken, weil ihre Linie im weggeschnittenen Halsstumpf des Wurmkopfs lag. Sie sitzen jetzt am Hinterkopf.
  - [x] **Bauzeichentisch (Werkstatt) neu einmalen:** Die Fußleiste setzt nicht an die des Raums an, und von oben sieht man die Wandbretter in den Tisch hineinlaufen. Bautisch und Trophäenzimmer-Tür sind jetzt fest ins Raumbild des Kontors gemalt (`werkzeuge/raeume/einmalen.py`, Auftraggeber 2026-12-11), damit der Raumumbau der Künstlerin sie mitmalt; nur der aufgerollte Plan bleibt ein Bildteil.
  - [x] **Bauzeichentisch an die Wand:** Freigestellter, deckender Zeichentisch über Nano Banana (`input/kontor-bautisch-2026-12-11.png`) mit abgeleitetem Bodenschatten bündig an der Fußleiste in alle drei Kontorbilder eingemalt (`werkzeuge/raeume/einmalen.py`); Wandtäfelung und Fußleiste bleiben unangetastet, Planrolle (`kontor/bautisch-rolle`) und Klickfläche `bautisch` sind angepasst.
- **Zu korrigieren vor 1.0, weitere Befunde** (Auftraggeber, 2026-12-12):
  - [ ] **Übersicht des Hofes – saubere Ränder aller Gebäude und Objekte:** Am Beispiel des Stufe-1-Stalls sind die Ränder am Gras- und Schattenübergang unsauber/ausgefranst. Alle Hof-Gebäude und -Objekte (`packages/app/src/raeume/bilder/hof/`: Stall, Bruthaus, Kontor, Labor je Stufen 1–3 × 4 Jahreszeiten, Trainingsplatz, Sonnenwiese-Unterstand) prüfen und auf makellose Ränder bringen. *Freigabe Auftraggeber 2026-12-12:* Verbesserung wahlweise mit Nano Banana oder dem lokalen Bildserver; muss nicht pixelgenau sein, moderate Änderungen sind in Ordnung, solange die Güte sich nur verbessert und nicht verschlechtert ([Räume und Bilder](beobachtungen/raeume-und-bilder.md)).
  - [ ] **Questreihen-Review & Abenteuer-Überarbeitung (R1–R7):** Hof-Gespräche (`ziel: 'gestuet'`, 0 besondere Tage) und Direktstart von Spuren & Ausflügen aus Abenteuerbuch und Wandkarte mit Drachen-Dropdown; Grauschwinge-Dramaturgie mit Odila als Schlüssel statt Quest-Liste, vorab auffindbaren Bannstücken 1–5 (Lösung erst ab Odila) und Namens-Enthüllung erst nach dem Polieren; Fix des Gerüchte-/„Mehr zu entdecken“-Bugs; Anatomie (Lindwurm/Himmelsdrache) & Mindest-Lebensphasen; `geroellEi`-Rettung, aufbewahrbare Abenteuerbriefe, wählbare Beinamen im Steckbrief sowie 3 bereinigte Alt-Fundbilder + 6 offene 3:2-Szenenbilder ([Taskliste Quest-Review](taskliste-quest-review.md)).
- Veröffentlichung (je nach Projektziel)
  - Stand 2026-11-15: Vorladen in zwei Stufen mit Ladebildschirm für die statische Auslieferung ([ADR 0020](entscheidungen/0020-vorladen-in-zwei-stufen.md)); Nachtrag: Teile nach Bedarf und als verlustfreies WebP, Stufe 1 lädt nur die Teile des Stands (Start auf langsamer Leitung etwa halb so lang)

## Nach 1.0

- Königliche Aufträge, mit ihnen das Wandstück „Dankschreiben des Königs“ (Auftraggeber 2026-12-10)
- weitere Arten (Frost-, Gezeitendrache), Rituale für Fernhybride; der Himmelsdrache ist vorgezogen und spielbar ([ADR 0029](entscheidungen/0029-himmelsdrache-als-fuenfte-art.md))
- Futterproduktion, Habitate als eigene Ausbaustufe, Auktionen, Atavismen
- Ausrüstung (Geschirr, Schauschmuck) sichtbar am Drachen; Ausflugsgegenstände (Laterne, Seil, Sattel …) wirken nur als Schlüssel für Szenen und Wahlen, nie als Leistungsbonus ([Abenteuer](systeme/abenteuer.md))
- Abenteuer, Schatzsuchen, Rezepte der Werkbank und Wandstücke in der Breite; freies Anordnen der Erinnerungswand ([Abenteuer](systeme/abenteuer.md), [Trophäenzimmer](systeme/trophaeenzimmer.md))
- Idee des Auftraggebers (2026-11-17): epische Abenteuer, etwa ein langer Weg gegen einen Skelettdrachen mit sieben Phylakterien und einem Weisen, der es erklärt; als Belohnung ein neuer Abschnitt des Trophäenzimmers ([Abenteuer](systeme/abenteuer.md#ideen-für-später), [Trophäenzimmer](systeme/trophaeenzimmer.md#ideen-für-später); der Raum ist dafür schon aus Abschnitten gebaut, [ADR 0026](entscheidungen/0026-trophaeenzimmer-abschnitte-ehrenplaetze.md))
- weitere Aufträge an den Künstler (Siegerbild, Familienbild, Rassetafel, Postkarten, Drachenkurier …)
- Idee des Auftraggebers (2026-11-17): Die Malerin bietet einen Dienst an, das Symbol des Wappens zu ändern ([Spielstart](systeme/spielstart.md#ideen-für-später))
- Geldsenken des Spätspiels (Habitate, weitere Künstleraufträge); *Auftraggeber 2026-12-10: keine Senke vor 1.0*
- Schnee- und Regenpartikel, Postbote als Figur (*Auftraggeber 2026-12-10: nach 1.0*)
- Szenario-Modus, New Game+ und weitere Ideen aus dem [Ideen-Pool](ideen-pool.md)
