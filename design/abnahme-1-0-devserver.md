# Abnahme vor 1.0 – im Spiel prüfen (Devserver)

Stand: 2026-12-27. Offen ist Block G, die vorgezogenen Features.

**Starten:** `npm run -w packages/app dev`. Jeder Link öffnet den passenden Vorführstand auf <http://localhost:5180>.
**Tasten:** `W` weiter bis zum nächsten Halt (`Umschalt+W` +1 Woche) · `P` Post · `Z` Zuchtbuch · `E` Abenteuerbuch · `B` Handbuch · `J` Plan der Jahreszeit · `H` Hotspots · `M` Menü.
**Antworten:** Kennung und Urteil genügen, etwa „G3 gut“. Abhaken = abgenommen, sonst eine Zeile darunter. Befunde wandern danach in die Datei des Themas unter [`beobachtungen/`](beobachtungen/README.md).

Schon abgenommen am 2026-12-11: Einstieg und Gründung, Räume, Minispiele und Kampf (Einzelheiten im Git-Log dieser Datei); am 2026-12-26: Block B, alle Abenteuertexte (Ausklang nach misslungener Probe, behobene Lücken, Abenteuer und Gerüchte, Werkbank und Expeditionen, Grauschwinge-Finale), und Block C, Mechanik, Personal und Wertung (Plan der Jahreszeit, Anlagen und Meistertechniken, Angestellte ohne eigene Höchststufe, Aufträge und Deckanfragen, Ruf und Preisverleihung, Schwierigkeit der Proben), Block D (Figuren, Briefe, Handbuch, Klang), Block E (Sichern und Einlesen, 4K-Monitor, Ausflug nach dem Neuladen) und Block F, der Spieltest; dazu Block A (Schwellen für den Ehrengast, Brief und Siegel des Hofmarschallamts, eigene Zuchtziele, Vergleich, Merkmalsspur, mehrere Gestüte); am 2026-12-27: E3, das Umdekorieren der Räume (mit Bildern in voller Auflösung, Lupe und Brief der Malerin).

---

## G. Vorgezogene Features (2026-12-27)

Je Punkt: Verständlich? Texte gut? Zahlen (Kosten, Fristen, Belohnung) stimmig? Hintergrund im jeweiligen ADR.

- [x] **G1 Hoffest** ([ADR 0049](entscheidungen/0049-eigener-festtag.md)) → [Einladung](http://localhost:5180/?demo=rivalen#/kontor?fenster=hoffest), [Woche des Fests](http://localhost:5180/?demo=hoffest#/stadt?fenster=anschlagbrett)
- [x] **G2 Gestütschronik** ([ADR 0052](entscheidungen/0052-gestuetschronik.md)) → [Doppelseite](http://localhost:5180/?demo=zucht#/kontor?fenster=chronik): Auswahl der Momente, Bild des Jahres, Ort im Menü statt eines Buchs im Kontor
- [x] **G3 Wildfang-Reisen** ([ADR 0051](entscheidungen/0051-wiederholbare-wildfang-reisen.md)) → [Wandkarte](http://localhost:5180/?demo=wildfang#/kontor?fenster=karte): Lohnt sich eine Reise im Spätspiel?
- [x] **G4 Zuchttausch** ([ADR 0053](entscheidungen/0053-zuchttausch-mit-rivalen.md)) → [Aktenschrank](http://localhost:5180/?demo=zuchttausch#/kontor?fenster=aktenschrank), dort Ammerland oder Wolkenweid
- [x] **G5 Besuch** ([ADR 0054](entscheidungen/0054-besuch-auf-dem-gestuet.md)) → [Ein Züchter kommt](http://localhost:5180/?demo=besuch#/hof?fenster=besuch), [die Dorfkinder kommen](http://localhost:5180/?demo=besuchDorf#/hof?fenster=besuch), [ihre Schlussszene](http://localhost:5180/?demo=besuchMoment#/hof?fenster=besuch); überarbeitet am 2026-12-28 (Fenster sagt, wer kommt und warum; Szene passt zum Brief)
- [x] **G6 Verkauf beim Krämer** ([ADR 0055](entscheidungen/0055-verkauf-beim-kraemer.md)) → [Krämer Kaspar](http://localhost:5180/?demo=kraemer#/stadt?fenster=kraemer)
- [x] **G7 Szenarien** ([ADR 0056](entscheidungen/0056-szenario-modus.md)) → [Auswahl](http://localhost:5180/?demo=start#/hof?fenster=gruenden:szenario), [laufend](http://localhost:5180/?demo=szenario#/hof?fenster=szenario), [geschafft](http://localhost:5180/?demo=szenarioGeschafft#/hof?fenster=szenario), [verfehlt](http://localhost:5180/?demo=szenarioVerfehlt#/hof?fenster=szenario)
- [ ] **G8 Spieltest Spätspiel:** ein paar Jahre im eigenen Gestüt spielen. Halten Hoffest und Reisen das Gold in Bewegung, ohne dass es dauernd fehlt? (In 8 von 30 simulierten Läufen lag der Ruf mit Hoffest niedriger als ohne, [Balancing](beobachtungen/spielgefuehl-und-balancing.md).)
- [x] **G9 Sprachausgabe** ([ADR 0059](entscheidungen/0059-sprachausgabe-stimmen.md)), Ton an: [Jost](http://localhost:5180/?demo=rivalen#/hof?fenster=person:stallbursche), [Rieke](http://localhost:5180/?demo=rivalen#/stadt?fenster=haendler), [Besuch der Dorfkinder](http://localhost:5180/?demo=besuchMoment#/hof?fenster=besuch), [Post](http://localhost:5180/?demo=rivalen#/kontor?fenster=post), dazu einen Ausflug. Nach dem Laden einmal klicken, vorher erlaubt der Browser keinen Ton. Gefallen die neuen Sätze der Figuren? Stört etwas beim Vorlesen? Der Lautsprecher im Fensterkopf schaltet dauerhaft stumm.
- [x] **G10 Vorhaben der Jahreszeit** ([ADR 0062](entscheidungen/0062-vorhaben-der-jahreszeit.md)) → [Wahl im Frühling](http://localhost:5180/?demo=start#/stall?fenster=jahreszeit), [Winter mit Rückblick](http://localhost:5180/?demo=abenteuer#/stall?fenster=jahreszeit), [Bürste und Ball](http://localhost:5180/?demo=start#/box/D1): Fällt die Wahl schwer genug? Vermisst du Pflegen und Spielen? Ist „Zeit für die Jungen“ (statt „Kinderstube“) gut?
- [x] **G11 Fotomodus und Album** ([ADR 0063](entscheidungen/0063-fotomodus-und-album.md)) → [Funkel fotografieren](http://localhost:5180/?demo=ausgebaut#/box/D3?fenster=foto:D3), Knopf „Foto“ im Steckbrief, „Fotoalbum“ im Menü: Macht das Ziehen am Drachen Spaß? Fehlt eine Pose oder ein Ort? Soll der Fotomodus frei von Spielregeln bleiben? Gefällt der Jubel mit tieferen Flügeln?
- [ ] **G12 Dem Coach zuschauen** ([ADR 0067](entscheidungen/0067-dem-coach-zuschauen.md)) → [Ligakampf](http://localhost:5180/?demo=kampf#/stadt?fenster=anschlagbrett), [Turnier](http://localhost:5180/?demo=turnier#/stadt?fenster=anschlagbrett): je „Personal führt“, dann „Beim Kampf zuschauen“. Ist klar, dass Bruno führt? Stimmt das Tempo?
- [ ] **G13 Jeden Start selbst führen** ([ADR 0068](entscheidungen/0068-jeden-start-selbst-fuehren.md)) → [Festtag](http://localhost:5180/?demo=kampf#/stadt?fenster=anschlagbrett): mehrere Drachen anmelden und selbst führen. Passt es, dass ab dem zweiten Start das Personal vorgeschlagen ist?

---

**Danach (Entwicklung):** Befunde umsetzen, [offene Bilder](grafik/bilder-offen.md) abarbeiten, Abschlussprüfung mit Firefox (`./werkzeuge/abschluss.sh --firefox`), Spielstandformat für 1.0 einfrieren ([Technik und Pflege](beobachtungen/technik-und-pflege.md)).
