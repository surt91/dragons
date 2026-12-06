# Beobachtungen

Alles, was beobachtet oder verbessert werden muss, mit Status: Befunde aus Spieltests des Auftraggebers, Balancing- und Langzeit-Proben, Berichten der Unteragenten, Wartbarkeitsprüfungen und eigenen Durchsichten. Balancing-Zahlen stehen in [balancing.md](../balancing.md), offene Designentscheidungen in [offene-fragen.md](../offene-fragen.md). **Lies nur die Datei deines Themas.**

| Datei | Was hineingehört |
|---|---|
| [spielgefuehl-und-balancing.md](spielgefuehl-und-balancing.md) | Zucht, Wirtschaft, Ruf, Ablauf des Jahres, Ergebnisse von Langzeit-Proben |
| [wettbewerbe.md](wettbewerbe.md) | Disziplinen, Klassen, Standards, Wertung und Minispiele |
| [drachenleben-und-abenteuer.md](drachenleben-und-abenteuer.md) | Bindung, Techniken, Halter, Lebenslauf, Ausflüge, Abenteuer, Trophäen |
| [oberflaeche-und-texte.md](oberflaeche-und-texte.md) | Spieltexte, Fenster, Schrift, Zeiger, Meldungen, Briefe |
| [raeume-und-bilder.md](raeume-und-bilder.md) | Raumbilder im Spiel: Maßstab, Requisiten, Jahreszeiten, Platzhalter (App-Regel 10) |
| [bild-pipeline.md](bild-pipeline.md) | Werkzeuge, die die Bilder erzeugen und liefern; Rohbilder, Bildmodell |
| [drachen-darstellung.md](drachen-darstellung.md) | Renderer, Papierfigur, Kiefergelenk, Teile und Eier, Laden der Teile |
| [technik-und-pflege.md](technik-und-pflege.md) | Code-Struktur, Spielstand, Prüfungen, CI, Dokumente, Repo |
| [technik-hinweise.md](technik-hinweise.md) | Technische Beobachtungen mit Auslöser („wenn X kommt“) und Messwerte; nur gezielt durchsuchen |
| [archiv/](archiv/) | Geschlossene Punkte je Monat. Niemand muss es lesen. |

**Spalten:** Punkt (was auffällt, mit Datei oder Konstante) · Quelle (Spieltest, Probe, Bericht, ADR, mit Datum) · Status · Idee (nächster Schritt oder Stellschraube).

**Status:**
- **offen:** muss gemacht werden
- **beobachten:** im Spieltest prüfen, ob es stört. Gilt bis zum nächsten Spieltest des Auftraggebers: Ist der Punkt dort nicht wieder aufgefallen, wandert er ins Archiv („im Spieltest JJJJ-MM-TT nicht aufgefallen“). Reine technische Notizen ohne Spielbezug gehören nach `technik-hinweise.md` (mit Auslöser in der Spalte „Idee“), offene technische Aufgaben nach `technik-und-pflege.md`.
- **geplant:** entschieden, hat einen Platz in Roadmap oder `stand.md`
- **in Arbeit:** jemand ist dran
- **zur Abnahme:** umgesetzt, wartet auf den Auftraggeber
- **gewollt:** bewusst so; steht hier, damit niemand es „repariert“

Erledigt gibt es nur im Archiv.

**Pflege:**
- Jeder Spieltest-Befund und jeder offene Punkt aus einem Bericht kommt als Zeile ans **Ende** der passenden Tabelle. Zeilen nicht umsortieren oder umbrechen: Die Themendateien und das Archiv haben einen union-Merge (`.gitattributes`), parallele Zweige hängen beide Seiten an.
- Wer einen Punkt schließt, verschiebt die Zeile ans Ende von `archiv/JJJJ-MM.md` (Monat des Schließens) mit Thema, Datum und Commit oder Vermerk („überholt durch …“).
- Richtwert: höchstens etwa 40 offene Zeilen oder 12 kB je Themendatei. Wird eine größer, erst Erledigtes archivieren, dann teilen und diese Liste anpassen.
- Wenige Zwischenüberschriften nach Unterthema sind erlaubt, keine Abschnitte nach Quelle.
