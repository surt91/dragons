# Offene Fragen

## Spieldesign

- **Titel** des Spiels: Vorschläge in [titelideen.md](titelideen.md).
- ~~Künstler – Ausbau-Kosten~~ → vom Auftraggeber am 2026-11-29 entschieden: Neumalen einer umdekorierten Ausbaustufe ist im Ausbaupreis enthalten (kostenlos nach Ausbau, umgesetzt in [ADR 0010](entscheidungen/0010-kuenstler-bilder-zur-laufzeit.md)).
- **Kampf**: rundenbasierte Kommandos (laut [Wettbewerbe](systeme/wettbewerbe.md)) oder Echtzeit mit Pausenfunktion? Bis zur Entscheidung gilt: rundenbasiert. Auch der Modus (Einzelkampf oder Turnierbaum) wird erst mit dem Bau entschieden ([Wettbewerbe](systeme/wettbewerbe.md#kampf-arena)).
- **Lücken aus ADR 0011–0014**, die die Entscheidungen nicht festlegen:
  - Kriterien für den Schlag als zweite Stufe der Anerkennung ([Arten und Hybride](systeme/arten-und-hybride.md#von-der-kreuzung-zur-rasse))
  - wie der Standard einer eigenen Rasse, den der Verband aus den eingereichten Tieren ableitet, zum Idealgedanken aus ADR 0011 passt
  - Stärke der Rennfelder in der Königlichen Liga ([Wettbewerbe](systeme/wettbewerbe.md#npc-felder)); Startwerte stehen inzwischen im Code (`NPC_FELD.koeniglich.rennen`), bestätigt sind sie nicht
  - ~~Ruf und Preisgeld der Jahreswertung~~ → Startwerte im Code (`JAHRESWERTUNG.ehrung` in `packages/kern/src/spiel/daten/wettbewerb.ts`)
  - ~~wie die acht Rivalen-Gestüte zu den 4–6 Rivalen mit Gesichtern stehen~~ → entschieden vom Auftraggeber (2026-11-17): fünf der acht bekommen einen Züchter, die übrigen drei bleiben Feldfüller ([ADR 0027](entscheidungen/0027-rivalen-mit-gesichtern.md)); welche fünf und ihre Namen sind vorläufig

## Bildgenerierung

- Das OpenAI-Guthaben ist aufgebraucht und wird vorerst nicht aufgeladen (Stand 2026-11-06). Neue Teile werden stattdessen lokal mit ComfyUI und Qwen-Image 2.1 erzeugt ([ADR 0005](entscheidungen/0005-grafik-bemalte-teile.md)).

## Kürzlich entschieden

- **Entscheidungen des Auftraggebers vom 2026-11-25:**
  - **Abenteuer-Katalog komplett für 1.0 ([Abenteuer-Katalog](systeme/abenteuer-katalog.md)):** Alle neun Abenteuer kommen nach L4 als eigene Lieferung **L5** (34 Szenenbilder + 2 Proben-Kulissen), in der Ich-Form des Züchters, mit den Erweiterungen E1–E4 (Jahreszeit als Voraussetzung, Art/Eigenheit/Lieblingsbeschäftigung als Wahlöffner inkl. Entdecken unentdeckter Eigenheiten, einmaliges wildes Lindwurm-Ei auch vor Ruf 25, Dankesbrief von Postmeister Fritz), mit einem jungen Seedrachen im Netzdieb, bekannten Haltern als Figuren, allen sieben Beinamen (über selbst geöffnete Wege), dem Hufeisen als Gestüts-Glücksbringer, **neun eigenen kurzen Gerücht-Szenen** mit eigenem Bild statt Zusätzen an bestehenden Alltagsszenen, sowie Abenteuer-Stationen **nur noch über „Gerücht nachgehen“** ([ADR 0032](entscheidungen/0032-abenteuer-fuer-1-0-horn-bannstuecke-szenenbilder.md)).
  - **Spielmodus ohne Abschied in 1.0:** Wählbare Option beim Spielstart und in den Einstellungen – Drachen bleiben im Ruhestand, kein Abschied ([Drachenleben](systeme/drachenleben.md#alter-abschied-und-vermächtnis)).
  - **Trainingsplatz in Frühling/Herbst & Unterstand auf der Sonnenwiese:** Beides kommt fest in 1.0.
  - **Meistertitel-Dauer:** Ein Meistertitel gilt als aktiver Ehrentitel bis zur nächsten Meisterschaft derselben Disziplin und Liga (danach „früher: …“).
  - **Übungskampf-Gegner:** Die Führung des Gegners im Übungskampf ist wählbar zwischen KI-Coach (Standard) und Selbstführen / zweitem Menschen am selben Rechner.
  - **Trophäenzimmer – Horn & Wand-Trophäen:** Das Wilddrachenhorn darf sowohl an der Wand als auch auf Podest oder in der Vitrine ausgestellt werden; passende Trophäen sollen (je nach Art auch ausschließlich) an die Wand gehängt werden können. Die Farbschlag-Urkunde bleibt Zuchterfolg an der Erinnerungswand ([ADR 0026](entscheidungen/0026-trophaeenzimmer-abschnitte-ehrenplaetze.md)).
  - **Expeditionen – Merle & Wildfang:** Kundschafterin Merle begleitet fest gegen das Expeditions-Honorar (kein Personal, [ADR 0037](entscheidungen/0037-mechanik-entschlackung-vor-1-0.md)); bei vollem Stall kommt ein Wildfang weiter in die Notunterbringung ([ADR 0025](entscheidungen/0025-werkbank-und-expeditionen.md)).
  - **Abenteuerbuch-Vermerke bestätigt:** „Anderer Weg“ nur bei ungegangenem geöffneten Weg; Wert-Öffner verrät Schwelle ohne Zahl.
  - **Wartbarkeits-Regeln übernommen:** Alle vier Regelvorschläge der Wartbarkeitsprüfung wurden in `packages/kern/AGENTS.md` und `packages/app/AGENTS.md` eingetragen.
- ~~Schwierigkeit im laufenden Spiel~~ → vom Auftraggeber am 2026-11-17 entschieden („6. Vorschlag ist gut. 7. klingt auch gut.“): Schwer verstellt auch das Spiel (Startgold × 0,75, Preise × 1,1, Gegnerniveau × 1,05), Normal und Sandbox bleiben bei den Grundwerten; Gründungspunkte Schwer 0, Normal 25, Sandbox ohne Grenze → [ADR 0031](entscheidungen/0031-spielstart-gruendung-werkstatt-markt.md); „Schwer“ am 2026-12-06 gestrichen (Nachtrag dort)
- Gründerwerkstatt in 1.0, Ideal-Allele erlaubt, wenn die Punkte reichen, drei Voreinstellungen Schwer, Normal, Sandbox → [ADR 0031](entscheidungen/0031-spielstart-gruendung-werkstatt-markt.md), Nachtrag in [ADR 0011](entscheidungen/0011-zucht-mit-ertrag.md) (2026-11-17; Punktwerte am selben Tag bestätigt)
- Anschauliche Wertung: Rennzeit und Schießpunkte direkt aus dem Minispiel, Richterpunkte in der Schau → [ADR 0021](entscheidungen/0021-anschauliche-wertung.md) (2026-11-15; ersetzt ADR 0002 für Rennen und Zielschießen)
- Vorladen in zwei Stufen mit Ladebildschirm → [ADR 0020](entscheidungen/0020-vorladen-in-zwei-stufen.md) (2026-11-15)
- Kiefergelenk der Drachenköpfe → [ADR 0019](entscheidungen/0019-kiefergelenk.md) (2026-11-15)
- Zielschießen als dritte Disziplin → [ADR 0018](entscheidungen/0018-zielschiessen.md) (2026-11-15)
- Lindwurm als vierte Art, Rennen als Bodenrennen in eigener Klasse → [ADR 0017](entscheidungen/0017-lindwurm-als-vierte-art.md) (2026-11-15)
- Abenteuer, Schatzsuchen und Trophäenzimmer im vollen Umfang für 1.0 → [Abenteuer](systeme/abenteuer.md), [Trophäenzimmer](systeme/trophaeenzimmer.md) (2026-11-15)
- Lebensdauer: lange Drachenleben, Abschied deutlich später (nach dem ersten Spieltest) → [Balancing](balancing.md#lange-drachenleben-2026-11-13) (2026-11-13; die Zahlen stehen im Code)
- Kurze Texte, Erklärungen bei Bedarf → [ADR 0016](entscheidungen/0016-kurze-texte-erklaerungen-bei-bedarf.md) (2026-11-11)
- Optik: Papiertheater in kolorierter Federzeichnung → [ADR 0015](entscheidungen/0015-optik-papiertheater-in-kolorierter-federzeichnung.md) (2026-11-11)

- Zucht mit Ertrag: Idealstandard statt Durchschnitt der Art, drei Ligen als Leiter, Anerkennung in Stufen, die Schau altert → [ADR 0011](entscheidungen/0011-zucht-mit-ertrag.md) (2026-11-11)
- Jedes Ei erzählt: Schlupfbriefe, Auswahl am Ei, Zuchtbuch mit zwölf Plätzen, Rückdeckung, fremde Deckdienste ab dem ersten Jahr, Kinderstube → [ADR 0012](entscheidungen/0012-jedes-ei-erzaehlt.md) (2026-11-11)
- Zeit im Fluss: „Weiter“ bis zum nächsten Halt, Saisonkalender mit Festtagen, Zuwendung je Jahreszeit statt 5 Tagewerken je Woche → [ADR 0013](entscheidungen/0013-zeit-im-fluss-saisonkalender-und-halte.md) (2026-11-11; ersetzt „5 Tagewerke pro Woche“)
- Ein selbst geführter Start je Festtag, Personal ab dem zweiten Starter, Startaussicht nach ADR 0001 → [ADR 0014](entscheidungen/0014-ein-selbst-gefuehrter-start-je-veranstaltung.md) (2026-11-11)
- Lehrgen zuerst intermediär, Albino als zweite Lektion, Gründer sichtbar verschieden, Nachwuchs-Vorschau als Bild → [Forschung und Wissen](systeme/forschung-und-wissen.md#damit-das-puzzle-von-anfang-an-trägt) (Vorschlag 5 der [Konzept-Überarbeitung](reviews/2026-11-11-konzept-ueberarbeitung.md))
- Mutation als Ereignis je Ei, höhere Hybrid-Fixierung, Fehler im Kern beheben → [Genetik](systeme/genetik.md#mutationen-und-atavismen) (Vorschlag 6)
- Drachenleben zuerst als Text, Bindungsstufen als Momente → [Ausflüge](systeme/drachenleben.md#ausflüge), [Bindung](systeme/drachenleben.md#bindung) (Vorschlag 7)
- Langzeit-Slice vor der Breite von Phase 5, Kampf als letzte Disziplin → [Roadmap](roadmap-archiv.md#langzeit-slice-umgesetzt-spieltest-offen)
- Bilder: Feinschliff der Optik ruht bis zum spielbaren Langzeit-Slice; Platzhalterbilder im ersten Durchgang erfüllen „Was man besitzt, sieht man“; der Grafikstil wird vor weiteren Raumbildern entschieden (inzwischen entschieden: [ADR 0015](entscheidungen/0015-optik-papiertheater-in-kolorierter-federzeichnung.md)) → [Raumansichten](oberflaeche/raumansichten.md#bilder-bis-zur-stilentscheidung)
- Abschied am Lebensende: ja, würdevoll und ohne Tod durch Krankheit → [Drachenleben](systeme/drachenleben.md#alter-abschied-und-vermächtnis)
- Bühne im Format 16:9 → [Raumansichten](oberflaeche/raumansichten.md#bildschirmaufbau)
- Spielstart mit Schwierigkeitsgraden, Startdrachen-Wahl und Gründerwerkstatt für das Kern-1.0 → [Spielstart](systeme/spielstart.md)
- Optionaler Künstler mit eigenem ComfyUI-Server, auch zum Umdekorieren → [ADR 0010](entscheidungen/0010-kuenstler-bilder-zur-laufzeit.md)
- Minispiel-Ermüdung, Assistenzmodus → [ADR 0002, Ergänzung](entscheidungen/0002-minispiele-leistungskorridor-und-coaches.md), angepasst durch [ADR 0014](entscheidungen/0014-ein-selbst-gefuehrter-start-je-veranstaltung.md); die Wertung von Rennen und Zielschießen seit [ADR 0021](entscheidungen/0021-anschauliche-wertung.md) direkt
- Ein Gerät pro Detail statt Laborstufen → [ADR 0001, Ergänzung](entscheidungen/0001-genetik-sichtbar-durch-geraete-und-wissenschaftler.md)
- Zeitmodell (24-Wochen-Jahr in Spielwochen) und Tempo → [ADR 0003](entscheidungen/0003-zeitmodell.md); die Zugeinheit ist seit [ADR 0013](entscheidungen/0013-zeit-im-fluss-saisonkalender-und-halte.md) „Weiter“ bis zum nächsten Halt
- Zielplattform zunächst Browser → [ADR 0004](entscheidungen/0004-technik-web-typescript.md)
- Projektziel nicht-kommerziell; die Grafik entsteht per KI aus gemalten Teilen → [ADR 0005](entscheidungen/0005-grafik-bemalte-teile.md)
- UI-Framework Svelte 5 → [ADR 0006](entscheidungen/0006-ui-svelte.md)
- Wenige Drachen (3 Boxen zu Beginn, höchstens 8), Gelege 1–3, längeres Leben → [ADR 0007](entscheidungen/0007-wenige-drachen-tiefe-bindung.md) (ersetzt die frühere Gestütgröße mit 6 Plätzen und etwa 30 Drachen)
- Begehbares Gestüt mit Raumansichten im 90er-Stil → [ADR 0008](entscheidungen/0008-begehbares-gestuet-raumansichten.md)
- Tech-Stack nach der Neuausrichtung neu bewertet, bleibt → [ADR 0009](entscheidungen/0009-technik-nach-neuausrichtung.md)
- Gen-Anzahl (60 Loci) wie vorgeschlagen, Feinschliff später
- Wissenschaftler: Genauigkeit hängt von der Erfahrungsstufe ab (Anfänger geben Spannen an) → [Forschung und Wissen](systeme/forschung-und-wissen.md)
- Kein Mehrspieler
- Kampf gehört zum Kern-1.0, als letzte Disziplin → [Roadmap](roadmap.md)
