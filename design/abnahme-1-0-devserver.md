# Abnahme vor 1.0 – im Spiel prüfen (Devserver)

Stand: 2026-12-26. Alles, was vor 1.0 noch beim Auftraggeber liegt, in der Reihenfolge, in der es am schnellsten geht: die neuen Entscheidungen, dann das Umdekorieren.

**Starten:** `npm run -w packages/app dev`. Jeder Link öffnet den passenden Vorführstand auf <http://localhost:5180>.
**Tasten:** `W` weiter bis zum nächsten Halt (`Umschalt+W` +1 Woche) · `P` Post · `Z` Zuchtbuch · `E` Abenteuerbuch · `B` Handbuch · `J` Plan der Jahreszeit · `H` Hotspots · `M` Menü.
**Eigener Stand:** Vor einem vorbereiteten Spielstand (Teil A) den eigenen über das Menü sichern; er wird ersetzt.
**Antworten:** Kennung und Urteil genügen, etwa „A1 gut, A2: 40 statt 60 Starts“. Abhaken = abgenommen, sonst eine Zeile darunter. Befunde wandern danach in die Datei des Themas unter [`beobachtungen/`](beobachtungen/README.md).

Schon abgenommen am 2026-12-11: Einstieg und Gründung, Räume, Minispiele und Kampf (Einzelheiten im Git-Log dieser Datei); am 2026-12-26: Block B, alle Abenteuertexte (Ausklang nach misslungener Probe, behobene Lücken, Abenteuer und Gerüchte, Werkbank und Expeditionen, Grauschwinge-Finale), und Block C, Mechanik, Personal und Wertung (Plan der Jahreszeit, Anlagen und Meistertechniken, Angestellte ohne eigene Höchststufe, Aufträge und Deckanfragen, Ruf und Preisverleihung, Schwierigkeit der Proben), Block D (Figuren, Briefe, Handbuch, Klang), Block E bis auf E3 (Sichern und Einlesen, 4K-Monitor, Ausflug nach dem Neuladen) und Block F, der Spieltest; dazu Block A bis auf A2 (Brief und Siegel des Hofmarschallamts, eigene Zuchtziele, Vergleich, Merkmalsspur, mehrere Gestüte).

---

## A. Neu seit dem 24. Dezember

- [ ] **A2 Ehrengast: Schwellen** ([ADR 0047](entscheidungen/0047-ehrengast-der-koeniglichen-liga.md)) → im selben Stand: Steckbrief von Kupferhorn, „Laufbahn“. Sind Seelenband, Hortstücke und Starts die richtige Hürde?

## E. Technik am eigenen Rechner

- [ ] **E3 Räume umdekorieren** → [Atelier](http://localhost:5180/?demo=ausgebaut#/hof?fenster=atelier), nur mit laufendem Bildserver: Kommt das gewählte Thema mit dem Verfahren vom 2026-12-11 deutlich genug an?

---

**Danach (Entwicklung):** Befunde umsetzen, [offene Bilder](grafik/bilder-offen.md) abarbeiten, Abschlussprüfung mit Firefox (`./werkzeuge/abschluss.sh --firefox`), Spielstandformat für 1.0 einfrieren ([Technik und Pflege](beobachtungen/technik-und-pflege.md)).
