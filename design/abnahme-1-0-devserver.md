# Abnahme vor 1.0 – im Spiel prüfen (Devserver)

Stand: 2026-12-04. Hier steht, was sich nur im laufenden Spiel beurteilen lässt: Bedienung, Spielgefühl, Klang, Texte im Zusammenhang. Was man am Bild abnehmen kann, steht mit eingebetteten Aufnahmen in `packages/app/screenshots/abnahme-1-0/README.md`. Die Datei liegt nur lokal; neu erzeugen lässt sie sich auf Nachfrage.

Ersetzt die frühere Spieltest-Checkliste vor 1.0 und die Abnahmepunkte aus Spieltest 2.

**Starten:** `npm run -w packages/app dev`, danach öffnen alle Links unten direkt den passenden Vorführstand auf <http://localhost:5180>.
**Tasten:** `H` Hotspots · `M` Menü · `W` weiter bis zum nächsten Halt (`Umschalt+W` +1 Woche) · `P` Post · `Z` Zuchtbuch · `E` Abenteuerbuch · `B` Handbuch · `J` Plan der Jahreszeit.
**Spielstände:** Seit dem Kompatibilitäts-Schnitt ([ADR 0038](entscheidungen/0038-kompatibilitaets-schnitt-vor-1-0.md)) laden Stände von vor dem 2026-12-04 nicht mehr. Bitte neue Spiele, Vorführstände oder die [vorbereiteten Spielstände](http://localhost:5180/#/hof?fenster=spielstaende) nehmen.

Je Punkt: abhaken = abgenommen; sonst eine Zeile darunter, was nicht passt. Befunde wandern danach in die Datei des Themas unter [`beobachtungen/`](beobachtungen/README.md).

---

## 1. Einstieg & Gründung

Abgenommen am 2026-12-11. Befunde aus der Prüfung stehen in der [Roadmap](roadmap.md) unter „Zu korrigieren vor 1.0, dritte Runde“.

- [x] **Urschwinge & Keule** → [Gründerwerkstatt](http://localhost:5180/?gruenden=1): Gründer anklicken, um die Großansicht zu öffnen (auf dem Prüfbild war sie leer). Urschwinge mit vier Flügeln im Stehen und Liegen ansehen, neue Keule an Glutdrache und Lindwurm.
- [x] **Schwierigkeitsgrade** → [Gründung](http://localhost:5180/?gruenden=1): Ist Normal (25 Punkte) ein guter eigener Anfang? Ist Schwer (0 Punkte, schärfere Preise und Gegner) mit Werkstatt-Gründern fair spielbar?
- [x] **Lehrjahr-Tutorial & Start ohne Labor** → [Neues Spiel](http://localhost:5180/?demo=start#/hof) · [Kontor](http://localhost:5180/?demo=start#/kontor): Sind die Aufgaben klar, passen die Hervorhebungen, lässt es sich sauber abschalten? Fühlt sich das erste Jahr gut an, wenn die Laborkammer erst für 400 Gold gebaut werden muss?
- [x] **Willkommensbrief, Briefanreden mit Züchtername und Gestüt** → [Neues Spiel](http://localhost:5180/?demo=start#/hof?fenster=post).

## 2. Räume bedienen

Abgenommen am 2026-12-11 bis auf den Raumumbau im Atelier.

- [x] **Kontor** → [Kontor](http://localhost:5180/?demo=kontor#/kontor): Klick auf die Wandkarte öffnet Karte und Abenteuerbuch-Knopf mit Neu-Markierung. Statuszeile bei 1280 × 720 ansehen.
- [x] **Trophäenzimmer** → [Stufe 2](http://localhost:5180/?demo=trophaeenzimmer#/trophaeenzimmer) · [Stufe 1](http://localhost:5180/?demo=trophaeenzimmer&stufen=kontor:1#/trophaeenzimmer) · [Stufe 3](http://localhost:5180/?demo=trophaeenzimmer&stufen=kontor:3#/trophaeenzimmer) · [Halle des Wächters](http://localhost:5180/?demo=trophaeenzimmer#/waechterhalle): Ist der Schalter „Umräumen“ verständlich? Einräumen, Truhe, Vitrine, Stück-Ansicht.
- [x] **Stadt & Händlerhof** → Stadt [Sommer](http://localhost:5180/?demo=himmelsdrache&woche=7#/stadt) · [Herbst](http://localhost:5180/?demo=himmelsdrache&woche=13#/stadt) · [Winter](http://localhost:5180/?demo=himmelsdrache&woche=19#/stadt) · Händlerhof [Sommer](http://localhost:5180/?demo=himmelsdrache&woche=7#/haendlerhof) · [Herbst](http://localhost:5180/?demo=himmelsdrache&woche=13#/haendlerhof) · [Winter](http://localhost:5180/?demo=himmelsdrache&woche=19#/haendlerhof): Panorama schwenken, Figuren ansprechen.
- [x] **Labor, Stall, Box, Bruthaus** → [Labor](http://localhost:5180/?demo=ausgebaut#/labor) · [Labor mit Werkbank](http://localhost:5180/?demo=expedition#/labor) · [Stall](http://localhost:5180/?demo=ausgebaut#/stall) · [Stall mit geschontem Drachen](http://localhost:5180/?demo=kampf#/stall) · [Box D1](http://localhost:5180/?demo=ausgebaut#/box/D1) · [Bruthaus](http://localhost:5180/?demo=ausgebaut#/bruthaus): Bewegt sich beim fressenden Drachen der Kiefer? Decken bei schlafenden Drachen die Lider?
- [x] **Trainingsplatz & Sonnenwiese** → Trainingsplatz [Frühling](http://localhost:5180/?demo=trainingsplatz&woche=1#/trainingsplatz) · [Sommer](http://localhost:5180/?demo=trainingsplatz&woche=7#/trainingsplatz) · [Herbst](http://localhost:5180/?demo=trainingsplatz&woche=13#/trainingsplatz) · [Winter](http://localhost:5180/?demo=trainingsplatz&woche=19#/trainingsplatz) · Sonnenwiese [Sommer](http://localhost:5180/?demo=ausgebaut&woche=7&ruhestand=D1#/box/D1) · [Herbst](http://localhost:5180/?demo=ausgebaut&woche=13&ruhestand=D1#/box/D1) · [Winter](http://localhost:5180/?demo=ausgebaut&woche=19&ruhestand=D1#/box/D1).
- [ ] **Atelier & Umdekorieren** → [Atelier](http://localhost:5180/?demo=ausgebaut#/hof?fenster=atelier): Schild „Auf Reisen“ und Einrichtung des ComfyUI-Servers. Mit laufendem Bildserver den Reiter „Räume umdekorieren“ prüfen: alle 7 Haupträume, 3 Entwürfe gegen Gold, Stil-Chips, Original und Musterbuch, kostenlos nach Gebäude-Ausbau. Dazu Drachen-Porträts und Wappen ändern.
  Offen: Die Entwürfe von „Räume umdekorieren“ bleiben zu nah am Vorbild (Roadmap, dritte Runde). Alles andere am Atelier ist abgenommen (2026-12-11).

## 3. Minispiele & Kampf

Abgenommen am 2026-12-11.

- [x] **Zielschießen** *(wichtigster offener Spieltest-Punkt)* → [Zielschießen](http://localhost:5180/?demo=zielschiessen#/hof): Kreuz am Einschlag, Atemtakt, ein Ziel zur Zeit, verborgener Mauszeiger (schwimmt die Maus?). Sind Schwierigkeit, Vorhalten und direkte Punktewertung fair?
- [x] **Ringvorführung** → [Schau](http://localhost:5180/?demo=ausgebaut#/hof): Funktioniert die einheitliche Schau je Liga? Ist die Pause von 3 s mit Richterschild und Countdown zu kurz, richtig oder zu lang?
- [x] **Flug- & Bodenrennen** → [Flugrennen](http://localhost:5180/?demo=himmelsdrache#/hof) · [Bodenrennen](http://localhost:5180/?demo=lindwurm#/hof): Läuft die Parallaxe flüssig? Ist „hangauf/hangab“ lesbar, ist der Schrittmacher unterscheidbar? Passen Rennzeit-Wertung und Laufzeit-Spanne?
- [x] **Bänderkampf & K.-o.-Kampf** → [Kampfliga](http://localhost:5180/?demo=kampf#/hof) · [Turnier zur Kampfmeisterschaft](http://localhost:5180/?demo=turnier#/hof) · [Übungskampf](http://localhost:5180/?demo=kampf#/trainingsplatz):
  - Liga: Sind die Zeichen ohne Zoom lesbar, auch beim kleinen Funkendrachen und beim Lindwurm? Helfen Kraftleiste und Lage-Schilder?
  - K.-o.: Lebenspunkte-Leiste, Streifschaden, Endhaltung, Blessuren nach eigenen Rest-LP.
  - Übungskampf: Umschalter der Kampfart und Wahl zwischen KI-Coach und zweitem Spieler.
- [x] **Karte lesen & Proben** → [Proben](http://localhost:5180/?demo=proben#/hof) · [Ranken-Probe](http://localhost:5180/?demo=proben&ausflug=D1:ruinen#/hof?fenster=ausflug:D1): Dauert ein Rätsel unter einer Minute? Sind die Richtungs-Hinweise klar?
- [x] **Spielflächengröße:** Füllen die Minispiele das Fenster genug, oder soll die Bühne rahmenloser werden?

## 4. Mechanik, Personal & Wertung

- [ ] **Mechanik-Entschlackung (ADR 0037):** Plan der Jahreszeit nur noch mit Pflegen und Spielen. Besondere Tage nur noch Ausflug und Kampftechnik. Ist Erschöpfung früh sichtbar? Steht Präsentation im Steckbrief? Gibt es keine Routine-Halte mehr? Bewahrt der Schubladenschrank 5 Briefarten auf? → [Hof](http://localhost:5180/?demo=ausgebaut#/hof?fenster=jahreszeit)
- [ ] **Anlagen, Meistertechniken, Wissenschaftler:** Lohnen Stufe-2-Anlagen und die 5 Meistertechniken? Spürt man die Dauerboni der Wissenschaftler? → [Trainingsplatz](http://localhost:5180/?demo=trainingsplatz#/trainingsplatz) · [Labor](http://localhost:5180/?demo=ausgebaut#/labor)
- [ ] **Angestellte werden besser (Nr. 32):** Erfahrung, Fortbildung gegen Gold mit Abwesenheit, Obergrenzen je Person → [Labor](http://localhost:5180/?demo=ausgebaut#/labor) (Person anklicken).
- [ ] **Startgebäude & Laborkammer für 400 Gold:** Wirkung im ersten Jahr (siehe Nachtrag in [ADR 0031](entscheidungen/0031-spielstart-gruendung-werkstatt-markt.md)).
- [ ] **Aufträge & Deckanfragen** → [Post](http://localhost:5180/?demo=auftraege#/hof?fenster=post) · [Pinnwand](http://localhost:5180/?demo=auftraege#/kontor?fenster=pinnwand): Sind die Merkmalswünsche züchtbar? Ist der Lohn fair? Stimmen Deckgebühr und Ortsangaben?
- [ ] **Ruf & Preisverleihung:** Ist der Ruf-Deckel je Liga (25/60/100) verständlich? Passt die Preisverleihung nach Starts, aus Urkundenbriefen und im Halt-Fenster? → [Kampfliga Saisonende](http://localhost:5180/?demo=kampf&saison=ende#/hof)

## 5. Texte & Stimmen

- [ ] **Figurenstimmen:** Alle 11 Angestellten, Agathe (Gesindebörse), Meister Zahnrad, Frau Siegelmann, Rieke, Kaspar und die Malerin ansprechen. Klingen sie lebendig und unterscheidbar? → [Stadt](http://localhost:5180/?demo=ausgebaut#/stadt) · [Labor](http://localhost:5180/?demo=ausgebaut#/labor)
- [ ] **Briefe:** Schlupf- und Erfolgsbriefe der 9 Halter, Rivalenbriefe (sind sie nach der Dämpfung abwechslungsreich?), Festtags-Einladungen, Verbandston → [Rivalen & Post](http://localhost:5180/?demo=rivalen#/hof?fenster=post)
- [ ] **Handbuch & Info-Zeichen:** Klar und ohne Fachjargon? Zu viele Info-Zeichen oder genau richtig? → [Handbuch](http://localhost:5180/?demo=ausgebaut#/hof?fenster=handbuch)
- [ ] **Kampfworte, Abenteuerbuch-Texte, geänderte Szenentexte der Schau** (beim Spielen der Punkte unter 3 und 6 mit ansehen).

## 6. Klang, Animation & Sicherung

- [ ] **Klang:** Ist der Raumklang je Raum angenehm? Klickgeräusche, Lautstärke, Stummschalten → [Menü](http://localhost:5180/?demo=ausgebaut#/hof?fenster=menue)
- [ ] **Papiertheater-Animationen:** Fenster, Meldungen, Tutorial-Karte, brütende Eier.
- [ ] **Spielstand-Export & -Import als Vollpaket:** Im Menü (Reiter „Spielstand“) exportieren, dann beim Einstieg, in der Gründung oder bei den Spielständen importieren. Dabei Vorschau, „Erst sichern“ und Wiederherstellung samt Wappen, Porträts und Umdekorationen prüfen.

## 7. Abenteuer & Finale

- [ ] **Abenteuer & Gerüchte** → [Horn](http://localhost:5180/?demo=horn#/hof) · [Schatzsuchen](http://localhost:5180/?demo=abenteuer#/hof): Knopf „Gerücht nachgehen“, Alltagsszenen bei normalen Ausflügen, geöffnete Wahlen, Buchautor-Anmerkungen, Beinamen, Dankesbrief von Postmeister Fritz.
- [ ] **Werkbank & Expeditionen** → [Expedition](http://localhost:5180/?demo=expedition#/labor): Kundschafterin Merle gegen Honorar und ihre Briefe, direkte Fertigung, `Granatring` in der Vitrine, gedeckelte Fehlversuchs-Erleichterung.
- [ ] **Grauschwinge-Finale** → [Halle vor dem Finale](http://localhost:5180/?demo=grauschwinge#/waechterhalle) · [Ausflug in die Gruft](http://localhost:5180/?demo=grauschwinge#/box/D1) · [Begegnung direkt](http://localhost:5180/?demo=grauschwinge&ausflug=D1:ruinen:gruft-begegnung#/hof?fenster=ausflug:D1): K.-o.-Kampf gegen den animierten Skelettdrachen. Danach prüfen: Holzkugel, Beiname *Wächterfreund*, Odilas Brief mit Porträt, vollständige Halle.
- [ ] **Stand „Jahr 8, Frühling“** → [Spielstände](http://localhost:5180/#/hof?fenster=spielstaende): Regionalliga, Meistertechniken (lohnen Preis und Lehrauftrag?), abgelaufene Titel im Steckbrief als „früher: …“, Fortbildung der Angestellten.
- [ ] **Stand „Vor dem Abschied“ (Jahr 31)** → [Spielstände](http://localhost:5180/#/hof?fenster=spielstaende): Stimmt der Ton der Abschiedsszene und der Gedenktafel? Option „Ohne Abschied“ im Menü. Fehlt im Spätspiel ab Jahr 12 eine Geldsenke?

## 8. Entscheidungen & Abschluss

- [x] **Spieltitel:** „Drachengestüt“ (Auftraggeber 2026-12-24).
- [x] **Veröffentlichung:** vorerst privat, bis Spieltest und Abnahme durch sind (Auftraggeber 2026-12-24). Bei einer späteren Veröffentlichung klären: Lizenz (fehlt noch), Repo öffentlich, Pages-Quelle „GitHub Actions“, Dependabot.
- [ ] **Danach (Entwicklung):** Befunde umsetzen und den Firefox-Lauf `./werkzeuge/abschluss.sh --firefox` fahren.

*Entfallen durch ADR 0038:* „Alte Titel beim Laden umgeschrieben“. Alte Stände laden nicht mehr, Titel werden als Kennung gespeichert.
