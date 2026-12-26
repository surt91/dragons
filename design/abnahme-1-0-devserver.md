# Abnahme vor 1.0 – im Spiel prüfen (Devserver)

Stand: 2026-12-26. Alles, was vor 1.0 noch beim Auftraggeber liegt, in der Reihenfolge, in der es am schnellsten geht: erst die neuen Entscheidungen, dann Mechanik und Stimmen, dann das Spielen.

**Starten:** `npm run -w packages/app dev`. Jeder Link öffnet den passenden Vorführstand auf <http://localhost:5180>.
**Tasten:** `W` weiter bis zum nächsten Halt (`Umschalt+W` +1 Woche) · `P` Post · `Z` Zuchtbuch · `E` Abenteuerbuch · `B` Handbuch · `J` Plan der Jahreszeit · `H` Hotspots · `M` Menü.
**Eigener Stand:** Vor einem vorbereiteten Spielstand (Teile A, E und F) den eigenen über das Menü sichern; er wird ersetzt.
**Antworten:** Kennung und Urteil genügen, etwa „A1 gut, A2: 40 statt 60 Starts“. Abhaken = abgenommen, sonst eine Zeile darunter. Befunde wandern danach in die Datei des Themas unter [`beobachtungen/`](beobachtungen/README.md).

Schon abgenommen am 2026-12-11: Einstieg und Gründung, Räume, Minispiele und Kampf (Einzelheiten im Git-Log dieser Datei); am 2026-12-26: Block B, alle Abenteuertexte (Ausklang nach misslungener Probe, behobene Lücken, Abenteuer und Gerüchte, Werkbank und Expeditionen, Grauschwinge-Finale).

---

## A. Neu seit dem 24. Dezember

- [ ] **A1 Ehrengast: Name und Brieftext** → [Spielstände](http://localhost:5180/#/hof?fenster=spielstaende), „Jahr 8, Frühling“ laden und mit `W` weiter bis in den Herbst. Kupferhorn fehlen nur vier Starts, das Personal führt ihn; danach liegt der Brief des Hofmarschallamts in der Post. Gefallen Name und Ton?
- [ ] **A2 Ehrengast: Schwellen** ([ADR 0047](entscheidungen/0047-ehrengast-der-koeniglichen-liga.md)) → im selben Stand: Steckbrief von Kupferhorn, „Laufbahn“. Sind Seelenband, Hortstücke und Starts die richtige Hürde?
- [ ] **A3 Eigene Zuchtziele** ([ADR 0048](entscheidungen/0048-eigene-zuchtziele.md)) → [Reiter im Regal](http://localhost:5180/?demo=zucht#/kontor?fenster=notizbuch:ziele): zwei Ziele wählen, dann Steckbrief, Paarungsbuch und Gelege öffnen. Reicht ein Ziel je Merkmal? Ist die Anzeige dort hilfreich oder zu viel?
- [ ] **A4 Vergleich zweier Drachen** → [Vergleich](http://localhost:5180/?demo=zucht#/kontor?fenster=vergleich:D1:D3), im Spiel über „Vergleichen“ im Steckbrief und in der Kinderstube. Fehlt ein Wert, ist einer überflüssig?
- [ ] **A5 Spur eines Merkmals** → [Zuchtbuch](http://localhost:5180/?demo=zucht#/kontor?fenster=zuchtbuch:D3:PAT), im Spiel über einen Gennamen im Steckbrief. Ist klar, warum eine Spur mit „davor unbekannt“ endet?

## C. Mechanik, Personal und Wertung

- [ ] **C1 Plan der Jahreszeit** → [Plan](http://localhost:5180/?demo=ausgebaut#/hof?fenster=jahreszeit): nur noch Pflegen und Spielen, besondere Tage nur noch Ausflug und Kampftechnik. Fehlt etwas? Sieht man Erschöpfung früh genug?
- [ ] **C2 Anlagen und Meistertechniken** → [Trainingsplatz](http://localhost:5180/?demo=trainingsplatz#/trainingsplatz): Lohnen sich Stufe 2 der Anlagen und die Meistertechniken?
- [ ] **C3 Angestellte und Wissenschaftler** → [Labor](http://localhost:5180/?demo=ausgebaut#/labor), Person anklicken: Sind Erfahrung und Fortbildung verständlich? Spürt man die Dauerboni?
- [ ] **C4 Aufträge und Deckanfragen** → [Post](http://localhost:5180/?demo=auftraege#/hof?fenster=post) · [Pinnwand](http://localhost:5180/?demo=auftraege#/kontor?fenster=pinnwand): Sind die Wünsche züchtbar und der Lohn fair?
- [ ] **C5 Ruf und Preisverleihung** → [Kampfliga, Saisonende](http://localhost:5180/?demo=kampf&saison=ende#/hof): Ist die Ruf-Grenze je Liga verständlich? Passt die Preisverleihung?
- [ ] **C6 Schwierigkeit der Proben** → [Ranken](http://localhost:5180/?demo=proben&ausflug=D1:ruinen#/hof?fenster=ausflug:D1) · [Laternen](http://localhost:5180/?demo=proben&ausflug=D1:kueste:laterne-licht#/hof?fenster=ausflug:D1) · [Firn](http://localhost:5180/?demo=proben&ausflug=D2:wolkenkamm:steinei-firn#/hof?fenster=ausflug:D2) (alle drei Ziele müssen fallen) · [Windscharte](http://localhost:5180/?demo=horn&ausflug=D3:wolkenkamm:horn-windscharte#/hof?fenster=ausflug:D3) (Flug): zu leicht, richtig oder zu streng?

## D. Stimmen, Hilfen, Klang

- [ ] **D1 Figuren** → [Stadt](http://localhost:5180/?demo=ausgebaut#/stadt) · [Labor](http://localhost:5180/?demo=ausgebaut#/labor): Klingen die Figuren lebendig und unterscheidbar?
- [ ] **D2 Briefe** → [Rivalen und Post](http://localhost:5180/?demo=rivalen#/hof?fenster=post): Anrede, Abwechslung der Rivalenbriefe, Einladungen, Ton des Verbands.
- [ ] **D3 Handbuch und Info-Zeichen** → [Handbuch](http://localhost:5180/?demo=ausgebaut#/hof?fenster=handbuch): verständlich? Zu viele Info-Zeichen oder genau richtig?
- [ ] **D4 Klang und Bewegung** → [Menü](http://localhost:5180/?demo=ausgebaut#/hof?fenster=menue): Raumklang, Klickgeräusche, Stummschalten; dazu Fenster, Meldungen und brütende Eier in Bewegung.

## E. Technik am eigenen Rechner

- [ ] **E1 Sichern und Einlesen** → [Spielstände](http://localhost:5180/#/hof?fenster=spielstaende): als Datei speichern und wieder laden. Kommen Wappen, Porträts und umdekorierte Räume mit?
- [ ] **E2 4K-Monitor** → [Hof](http://localhost:5180/?demo=ausgebaut#/hof): Sind Schrift und Fenster groß genug, Drachenbilder in Fenstern scharf genug?
- [ ] **E3 Räume umdekorieren** → [Atelier](http://localhost:5180/?demo=ausgebaut#/hof?fenster=atelier), nur mit laufendem Bildserver: Kommt das gewählte Thema mit dem Verfahren vom 2026-12-11 deutlich genug an?
- [ ] **E4 Ausflug nach dem Neuladen:** mitten in einem Ausflug die Seite im [eigenen Spiel](http://localhost:5180/#/hof) neu laden. Findet man über „Ausflug fortsetzen“ (Besondere Tage) zurück?

## F. Spieltest

- [ ] **F1 Neues Spiel auf „Normal“** → [Gründung](http://localhost:5180/?gruenden=1): Fühlen sich 25 Gründungspunkte und das erste Jahr mit der Laborkammer für 400 Gold wie ein guter eigener Anfang an? Wie lange dauert ein Spieljahr?
- [ ] **F2 „Jahr 8, Frühling“** → [Spielstände](http://localhost:5180/#/hof?fenster=spielstaende): Regionalliga, Fortbildung, frühere Titel im Steckbrief. Bleibt genug zu tun?
- [ ] **F3 „Vor dem Abschied (Jahr 31)“** → [Spielstände](http://localhost:5180/#/hof?fenster=spielstaende): Kupferflug nimmt nach vier Wochen Abschied. Stimmt der Ton von Abschied und Gedenktafel?
- [ ] **F4 Punkte 7–12 des ersten Spieltests** ([Befunde](reviews/2026-11-13-spieltest-befunde.md)): betrafen Maßstab, Posen und eingeklebte Gegenstände im alten Bildstil. Die Räume im neuen Stil sind seit dem 2026-12-11 abgenommen. Vorschlag: damit erledigt.

---

**Danach (Entwicklung):** Befunde umsetzen, Abschlussprüfung mit Firefox (`./werkzeuge/abschluss.sh --firefox`), Spielstandformat für 1.0 einfrieren ([Technik und Pflege](beobachtungen/technik-und-pflege.md)).
