# Design-Dokumentation

Einstiegspunkt für alle Konzept- und Designdokumente.

## Übersicht

| Bereich | Dokument | Inhalt | Status |
|---|---|---|---|
| Vision | [00-vision.md](00-vision.md) | Pitch, Design-Säulen, Core Loop (Jahreszeit und Halte, Zucht mit Ziel), Tonalität | Entwurf (ADR 0011–0014, 0021) |
| Systeme | [genetik.md](systeme/genetik.md) | Vererbung, Gen-Typen, Inzucht, Mutationen (Ereignis je Ei), Gen-Katalog | Entwurf |
| | [arten-und-hybride.md](systeme/arten-und-hybride.md) | Grundarten, Verwandtschaft, Hybridisierung, Anerkennung in Stufen (Farbschlag, Schlag, Rasse) | Entwurf (ADR 0011) |
| | [attribute.md](systeme/attribute.md) | Eigenschaften, Potenzial vs. Ausprägung, Bezug zu Wettbewerben | Entwurf |
| | [aufzucht.md](systeme/aufzucht.md) | Brut, Auswahl am Ei, Kinderstube, Lebensphasen, Futter, Training, Pflege | Entwurf (ADR 0012) |
| | [drachenleben.md](systeme/drachenleben.md) | Persönlichkeit, Bindung, Zuwendung je Jahreszeit, Laufbahn, Hort, Ausflüge, Halter und Zuchtbuch, Abschied | Entwurf (ADR 0007, 0012, 0013) |
| | [abenteuer.md](systeme/abenteuer.md) | Abenteuer, Schatzsuchen und Abenteuerbuch: eine Form aus Ausflügen, Gerüchte, Gegenstände als Schlüssel, Proben, „Karte lesen“, Expeditionen, Karte im Kontor, Werkbank | Entwurf |
| | [abenteuer-wege.md](systeme/abenteuer-wege.md) | Diagramm aller Abenteuer, Gerüchte, Expeditionen und Rezepte: was wohin führt (erzeugt, `npm run abenteuer:wege`) | aktuell (Test) |
| | [abenteuer-katalog.md](systeme/abenteuer-katalog.md) | Neun weitere Abenteuer mit mehreren Szenen: Ablauf je Station, Beispieltexte, Bildmotive, was sie an Daten und kleinen Erweiterungen brauchen, offene Fragen | gebaut, Texte abgenommen 2026-12-26 |
| Figuren | [figuren/](figuren/README.md) | Verbindliche Figurensteckbriefe als JSON mit Schema (`schema.json`): Charakter, Aussehen, Sprachstil, Stimmprofil, Bild- und Codeverweise aller 55 Figuren | entschieden (2026-12-27) |
| | [grauschwinge-questlinie.md](systeme/grauschwinge-questlinie.md) | Überarbeitung der Grauschwinge-Questlinie: eigene Gewölbe-Questreihe, glaubwürdige Materialbeschaffung über Odila und Weltfiguren statt Zufallsfunden/Ritzungen, Szenenbilder und Proben | entschieden (2026-12-12), Umsetzung offen |
| | [trophaeenzimmer.md](systeme/trophaeenzimmer.md) | Trophäenzimmer als eigener Raum hinter dem Kontor: Pokalschrank, Vitrine, Truhe und Schubladenschrank mit Ehrenplatz, Wandstücke, Erinnerungswand mit Gedenktafeln | Entwurf |
| | [spielstart.md](systeme/spielstart.md) | Gründungsurkunde, Schwierigkeitsgrade, Gründerpaar mit Lehrgen, Startdrachen, Gründerwerkstatt mit Punktesystem | Entwurf |
| | [kuenstler.md](systeme/kuenstler.md) | Optionaler Künstler: Porträts, veredelte Ansichten, Umdekorieren per eigenem ComfyUI-Server | Entwurf (ADR 0010) |
| | [wettbewerbe.md](systeme/wettbewerbe.md) | Disziplinen, Leistungskorridor, Idealstandard, Liga-Leiter, Festtage, selbst geführter Start, Coaches | Entwurf (ADR 0002, 0011, 0013, 0014) |
| | [forschung-und-wissen.md](systeme/forschung-und-wissen.md) | Was der Spieler sieht – Geräte (auch am Ei) und Wissenschaftler | Entwurf (ADR 0001, 0012) |
| | [wirtschaft-und-progression.md](systeme/wirtschaft-und-progression.md) | Markt, Deckdienste, Personal, Gestüt-Ausbau, Ruf und Ligen, Kalender, Endgame | Entwurf |
| Grafik | [stil-optionen.md](grafik/stil-optionen.md) | Grafikstile im Vergleich, Empfehlung | entschieden (ADR 0005) |
| | [gemalt-und-individuell.md](grafik/gemalt-und-individuell.md) | Gemalter Look mit individuellen Drachen und Hybriden | Idee |
| | [stil-kandidaten.md](grafik/stil-kandidaten.md) | Überarbeitung der Optik: acht Stil-Kandidaten mit Probebildern und Prompt-Bausteinen; gewählt ist das Papiertheater in kolorierter Federzeichnung ([ADR 0015](entscheidungen/0015-optik-papiertheater-in-kolorierter-federzeichnung.md)) | entschieden, Umsetzung offen |
| | [papiertheater-umsetzung.md](grafik/papiertheater-umsetzung.md) | Umsetzung des gewählten Stils: Festlegungen auf einer Seite, Arbeitspakete, Abnahmekriterien, Verfahren, Fallen | bereit zur Umsetzung (ADR 0015) |
| | [nano-banana-prompts-1-0.md](grafik/nano-banana-prompts-1-0.md) | Vollständige, direkt kopierbare Nano-Banana-Prompts für alle offenen, zu korrigierenden und optionalen Bilder bis v1.0 | Entwurf (Stand 2026-11-29) |
| | [animationssystem.md](vorschlaege/animationssystem.md) | Animationssystem der Drachen: Varianten, Leib als verformte Haut, Vergleiche zu Halsstumpf (L3) und Posenbildern (L7) | B umgesetzt (ADR 0015, Punkt 7); L3, L7 zur Entscheidung |
| | [einheitliche-drachen.md](vorschlaege/einheitliche-drachen.md) | Einheitliche Drachen: Ursachen (Kopfansatz, Schärfe, Verkleinerung), Ansätze, Taskliste-Entwurf; Bogen `demo/einheit.html` (mit E6 entfernt) | zur Entscheidung |
| Oberfläche | [texte-und-hilfen.md](oberflaeche/texte-und-hilfen.md) | Textregeln, Erklärungen bei Bedarf über das Info-Zeichen, feste Begriffe, geplantes Tutorial | Entwurf (ADR 0016) |
| Oberfläche | [klang-und-musik.md](oberflaeche/klang-und-musik.md) | Soundeffekte der Minispiele, Musik: Prompts, Herkunft und wo was spielt | Soundeffekte abgenommen, Musik eingebaut, abzunehmen |
| | [sprachausgabe.md](vorschlaege/sprachausgabe.md) | Sprachausgabe: Sprüche beim Anklicken, Erzähler, vorgelesene Briefe; feste Aufnahmen, Ergebnis der Modell-Evaluation; Idee: Namen über den eigenen Server | eingebaut (ADR 0059); der Server-Weg ist zurückgestellt |
| | [echtzeit-kampf.md](vorschlaege/echtzeit-kampf.md) | Echtzeit-Kampf mit Lebensleiste: Steuerung, Regeln, Reflexe, Startwerte mit Proberechnung, Umsetzung in Schritten | umgesetzt (2026-12-27); gültig ist ADR 0061 |
| | [fotomodus.md](vorschlaege/fotomodus.md) | Fotomodus: Ergebnis des Posier-Spikes, Entscheidungen zu Pose, Album und Orten | gebaut (ADR 0063) |
| | [raumansichten.md](oberflaeche/raumansichten.md) | Begehbares Gestüt: Übersicht, Raumkatalog, neue Fenster, Platzhalterbilder, 90er-Rahmen, Asset-Bedarf | Entwurf (ADR 0008) |
| Technik | [technik-optionen.md](technik/technik-optionen.md) | Engines/Frameworks im Vergleich, Architekturgrundsätze | entschieden (ADR 0004, bestätigt durch ADR 0009) |
| Planung | [roadmap.md](roadmap.md) | Was bis 1.0 noch offen ist und was danach kommt | Entwurf |
| | [roadmap-archiv.md](roadmap-archiv.md) | Abgeschlossene Phasen und erledigte Punkte der Roadmap (Beleg) | |
| | [spieltest-langzeit-slice.md](spieltest-langzeit-slice.md) | Anleitung und Fragen für den Spieltest des Langzeit-Slice | erste Runde gespielt, Rest offen |
| | [offene-fragen.md](offene-fragen.md) | Ungeklärte Punkte und kürzlich Entschiedenes mit Verweis | laufend |
| | [ideen-pool.md](ideen-pool.md) | Lose Ideen ohne festen Platz | laufend |
| | [beobachtungen/](beobachtungen/README.md) | Alles, was beobachtet oder verbessert werden muss: eine Datei je Thema mit Status, Erledigtes im Archiv | laufend |
| | [balancing.md](balancing.md) | Befunde aus Spieldurchläufen | laufend |
| | [titelideen.md](titelideen.md) | Titelvorschläge mit Kollisionsprüfung | entschieden: „Drachengestüt“ |
| Entscheidungen | [entscheidungen/](entscheidungen/README.md) | Verbindliche Designentscheidungen (ADRs) | laufend |
| Reviews | [UI/UX-Review 2026-12-26](reviews/2026-12-26-ui-ux-review.md) | Erreichbarkeit, Menüs und Wege (U1–U13), Minispiele (M1–M4) und Ästhetik (A1–A8) mit Vorschlägen und Entscheidungen | umgesetzt und abgenommen |
| | [Game-Design-Review 2026-12-26](reviews/2026-12-26-game-design-review.md) | Entscheidungen, Anreize, Spannungsbogen und Spätspiel: neun Probleme mit Gegenmaßnahmen und Empfehlung | G4 und G8 umgesetzt und abgenommen, übrige entschieden |
| | [Abenteuer und Bilder 2026-12-24](reviews/2026-12-24-abenteuer-und-bilder.md) | Abenteuerlogik und Bildqualität, Befunde nach Schwere | offen |
| | [Spiel-Review 2026-12-23](reviews/2026-12-23-spiel-review.md) | Fehler, Balance, Lücken und Vorschläge vor 1.0 | Befunde F1–F11 behoben, Vorschläge im Ideen-Pool |
| | [Konzept-Review 2026-11-06](reviews/2026-11-06-konzept-review.md) | Externes Review mit Bewertung und Einarbeitung | eingearbeitet |
| | [Code-Review 2026-11-14](reviews/2026-11-14-code-review.md) | Wartbarkeit von Kern, App, Darstellung, Werkzeugen und Repo; Umbauplan nach Anlass | sechs Sofortpunkte umgesetzt, Rest in der Roadmap |
| | [Architektur-Review 2026-11-22](reviews/2026-11-22-architektur-review.md) | Erweiterbarkeit und Wartbarkeit für Phase 5 / 1.0 (Typ-Vollständigkeit, Vorladen, Pipeline, Persistenz, Modularität) | Befunde aufgenommen, Behebung in Arbeit |
| | [Spieltest-Befunde 2026-11-13](reviews/2026-11-13-spieltest-befunde.md) | Befunde des Auftraggebers aus dem ersten Spieltest: Behobenes, Abnahmekriterien für den neuen Stil, Konzepte für Bauen, Trophäen, Kinderstube und Briefkasten | Konzepte zur Entscheidung |
| | [Konzept-Überarbeitung 2026-11-11](reviews/2026-11-11-konzept-ueberarbeitung.md) | Befunde aus Langzeit-Simulationen, Vorschläge ADR 0011–0014 | entschieden (ADR 0011–0014), eingearbeitet |

## Wo steht was?

Nachschlagen nach Frage statt nach Dokument. Hier stehen nur Orte, keine Zahlen. Wer etwas an einer neuen Stelle ablegt, ergänzt eine Zeile.

| Frage | Ort |
|---|---|
| Wo steht die Arbeit, was kommt als Nächstes? | [stand.md](stand.md), [roadmap.md](roadmap.md) |
| Was ist offen oder zu beobachten? | [beobachtungen/](beobachtungen/README.md), Tasklisten `taskliste-*` |
| Was ist entschieden? | [entscheidungen/](entscheidungen/README.md) |
| Formate neuer Bilder (Szenenbilder, Kulissen) und welcher Bildweg | Wurzel-`AGENTS.md`, Abschnitt *Arbeitsweise* |
| Raumgeometrie, Anker und Bildmaße der Räume | `werkzeuge/raeume/layout.py` (Malen) und `packages/app/src/raeume/daten/` (Spiel) |
| Maßstab der Drachen in den Räumen | `packages/app/src/raeume/drachenmassstab.ts` |
| Welche Bilder das Spiel ausliefert (auch Platzhalter) | `packages/app/src/raeume/bilder/manifest.json` |
| Malvorgaben einzelner Räume | [grafik/bildlisten-trophaeenzimmer-kontor.md](grafik/bildlisten-trophaeenzimmer-kontor.md) |
| Prompts für Nano Banana | [grafik/nano-banana-prompts-1-0.md](grafik/nano-banana-prompts-1-0.md) |
| Stil-Festlegungen (Papiertheater) | [grafik/papiertheater-umsetzung.md](grafik/papiertheater-umsetzung.md) |
| Sprachaufnahmen | Skill `sprachaufnahmen` (`.agents/skills/`), [werkzeuge/stimmen/README.md](../werkzeuge/stimmen/README.md) |
| Bilder erzeugen und prüfen, Rechenserver | Skills `bilder-erzeugen`, `bilder-pruefen` und `rechenserver` (`.agents/skills/`), [werkzeuge/README.md](../werkzeuge/README.md) |
| Bilder, die noch erzeugt werden müssen (Todo-Liste, über `agy` oder von Hand) | [grafik/bilder-offen.md](grafik/bilder-offen.md) |
| Hochauflösende Originale und Rohbilder (nicht in Git) | `input/`, `werkzeuge/raeume/roh/` |
| Zahlen und Kataloge der Spielregeln | `packages/kern/src/spiel/daten/` |
| Konzept Überarbeitung Grauschwinge & Gewölbe | [systeme/grauschwinge-questlinie.md](systeme/grauschwinge-questlinie.md) |
| Regeln für Spieltexte | [oberflaeche/texte-und-hilfen.md](oberflaeche/texte-und-hilfen.md) |
| Figurensteckbriefe (Charakter, Aussehen, Stil, Stimmprofil) | [figuren/](figuren/README.md) (`design/figuren/<id>.json`, Schema `schema.json`) |
| Balancing-Befunde | [balancing.md](balancing.md) |

## Konventionen

- **Status**: *Idee* (lose Sammlung) → *Entwurf* (ausgearbeitet, noch verhandelbar) → *zur Entscheidung* (Optionen liegen vor) → *entschieden* (verbindlich, mit ADR).
- Verbindliche Entscheidungen werden als ADR in [`entscheidungen/`](entscheidungen/README.md) festgehalten und aus den Systemdokumenten verlinkt.
- Alle Zahlen sind Startwerte für das Balancing, keine endgültigen Werte. Stellwerte, die der Code schon hat, stehen nur dort; die Dokumente nennen die Konstante (Regel 1 der Wurzel-`AGENTS.md`).
- Dateinamen ohne Umlaute, Inhalte in korrektem Deutsch.
