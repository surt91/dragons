# Abnahme vor 1.0 – im Spiel prüfen (Devserver)

Stand: 2026-12-26. Offen ist nur noch E3, das Umdekorieren der Räume.

**Starten:** `npm run -w packages/app dev`. Jeder Link öffnet den passenden Vorführstand auf <http://localhost:5180>.
**Tasten:** `W` weiter bis zum nächsten Halt (`Umschalt+W` +1 Woche) · `P` Post · `Z` Zuchtbuch · `E` Abenteuerbuch · `B` Handbuch · `J` Plan der Jahreszeit · `H` Hotspots · `M` Menü.
**Antworten:** Kennung und Urteil genügen, etwa „E3 gut“. Abhaken = abgenommen, sonst eine Zeile darunter. Befunde wandern danach in die Datei des Themas unter [`beobachtungen/`](beobachtungen/README.md).

Schon abgenommen am 2026-12-11: Einstieg und Gründung, Räume, Minispiele und Kampf (Einzelheiten im Git-Log dieser Datei); am 2026-12-26: Block B, alle Abenteuertexte (Ausklang nach misslungener Probe, behobene Lücken, Abenteuer und Gerüchte, Werkbank und Expeditionen, Grauschwinge-Finale), und Block C, Mechanik, Personal und Wertung (Plan der Jahreszeit, Anlagen und Meistertechniken, Angestellte ohne eigene Höchststufe, Aufträge und Deckanfragen, Ruf und Preisverleihung, Schwierigkeit der Proben), Block D (Figuren, Briefe, Handbuch, Klang), Block E bis auf E3 (Sichern und Einlesen, 4K-Monitor, Ausflug nach dem Neuladen) und Block F, der Spieltest; dazu Block A (Schwellen für den Ehrengast, Brief und Siegel des Hofmarschallamts, eigene Zuchtziele, Vergleich, Merkmalsspur, mehrere Gestüte).

---

## E. Technik am eigenen Rechner

- [ ] **E3 Räume umdekorieren** → [Atelier](http://localhost:5180/?demo=ausgebaut#/hof?fenster=atelier), nur mit laufendem Bildserver: Kommt das gewählte Thema mit dem Verfahren vom 2026-12-11 deutlich genug an?

---

**Danach (Entwicklung):** Befunde umsetzen, [offene Bilder](grafik/bilder-offen.md) abarbeiten, Abschlussprüfung mit Firefox (`./werkzeuge/abschluss.sh --firefox`), Spielstandformat für 1.0 einfrieren ([Technik und Pflege](beobachtungen/technik-und-pflege.md)).
