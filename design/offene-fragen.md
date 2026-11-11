# Offene Fragen

## Spieldesign

- **Titel** des Spiels: Vorschläge in [titelideen.md](titelideen.md).
- **Künstler – Ausbau-Kosten**: Soll das Neumalen einer umdekorierten Ausbaustufe im Ausbaupreis enthalten sein (Vorschlag) oder extra kosten?
- **Kampf**: rundenbasierte Kommandos (laut [Wettbewerbe](systeme/wettbewerbe.md)) oder Echtzeit mit Pausenfunktion? Bis zur Entscheidung gilt: rundenbasiert.
- **Lebensdauer in echten Spielstunden**: Wie viele echte Stunden soll ein Drache den Spieler begleiten? Die Lebensdauer in Spieljahren bleibt vorerst unverändert. Weil mit „Weiter“ ein Spieljahr in echter Zeit kürzer wird ([ADR 0013](entscheidungen/0013-zeit-im-fluss-saisonkalender-und-halte.md)), wird nach dem Umbau gemessen, wie viele echte Stunden ein Drachenleben dauert; danach wird entschieden ([Roadmap](roadmap.md#langzeit-slice-umgesetzt-spieltest-offen)).
- **Lücken aus ADR 0011–0014**, die die Entscheidungen nicht festlegen:
  - Kriterien für den Schlag als zweite Stufe der Anerkennung ([Arten und Hybride](systeme/arten-und-hybride.md#von-der-kreuzung-zur-rasse))
  - wie der Standard einer eigenen Rasse, den der Verband aus den eingereichten Tieren ableitet, zum Idealgedanken aus ADR 0011 passt
  - Stärke der Rennfelder in der Königlichen Liga ([Wettbewerbe](systeme/wettbewerbe.md#npc-felder))
  - Ruf und Preisgeld der Jahreswertung, und wie die acht Rivalen-Gestüte zu den 4–6 Rivalen mit Gesichtern stehen ([Wirtschaft](systeme/wirtschaft-und-progression.md#rivalen))
  - ob die Gründerwerkstatt alle Ideal-Allele erlauben darf ([Spielstart](systeme/spielstart.md#punktesystem))

## Bildgenerierung

- Das OpenAI-Guthaben ist aufgebraucht und wird vorerst nicht aufgeladen (Stand 2026-11-06). Neue Teile werden stattdessen lokal mit ComfyUI und Qwen-Image 2.1 erzeugt ([ADR 0005](entscheidungen/0005-grafik-bemalte-teile.md)).

## Kürzlich entschieden

- Zucht mit Ertrag: Idealstandard statt Durchschnitt der Art, drei Ligen als Leiter, Anerkennung in Stufen, die Schau altert → [ADR 0011](entscheidungen/0011-zucht-mit-ertrag.md) (2026-11-11)
- Jedes Ei erzählt: Schlupfbriefe, Auswahl am Ei, Zuchtbuch mit zwölf Plätzen, Rückdeckung, fremde Deckdienste ab dem ersten Jahr, Kinderstube → [ADR 0012](entscheidungen/0012-jedes-ei-erzaehlt.md) (2026-11-11)
- Zeit im Fluss: „Weiter“ bis zum nächsten Halt, Saisonkalender mit Festtagen, Zuwendung je Jahreszeit statt 5 Tagewerken je Woche → [ADR 0013](entscheidungen/0013-zeit-im-fluss-saisonkalender-und-halte.md) (2026-11-11; ersetzt „5 Tagewerke pro Woche“)
- Ein selbst geführter Start je Festtag, Personal ab dem zweiten Starter, Startaussicht nach ADR 0001 → [ADR 0014](entscheidungen/0014-ein-selbst-gefuehrter-start-je-veranstaltung.md) (2026-11-11)
- Lehrgen zuerst intermediär, Albino als zweite Lektion, Gründer sichtbar verschieden, Nachwuchs-Vorschau als Bild → [Forschung und Wissen](systeme/forschung-und-wissen.md#damit-das-puzzle-von-anfang-an-trägt) (Vorschlag 5 der [Konzept-Überarbeitung](reviews/2026-11-11-konzept-ueberarbeitung.md))
- Mutation als Ereignis je Ei, höhere Hybrid-Fixierung, Fehler im Kern beheben → [Genetik](systeme/genetik.md#mutationen-und-atavismen) (Vorschlag 6)
- Drachenleben zuerst als Text, Bindungsstufen als Momente → [Ausflüge](systeme/drachenleben.md#ausflüge), [Bindung](systeme/drachenleben.md#bindung) (Vorschlag 7)
- Langzeit-Slice vor der Breite von Phase 5, Kampf als letzte Disziplin → [Roadmap](roadmap.md#langzeit-slice-umgesetzt-spieltest-offen)
- Bilder: Feinschliff der Optik ruht bis zum spielbaren Langzeit-Slice; Platzhalterbilder im ersten Durchgang erfüllen „Was man besitzt, sieht man“; der Grafikstil wird vor weiteren Raumbildern entschieden → [Raumansichten](oberflaeche/raumansichten.md#bilder-bis-zur-stilentscheidung)
- Abschied am Lebensende: ja, würdevoll und ohne Tod durch Krankheit → [Drachenleben](systeme/drachenleben.md#alter-abschied-und-vermächtnis)
- Bühne im Format 16:9 → [Raumansichten](oberflaeche/raumansichten.md#bildschirmaufbau)
- Spielstart mit Schwierigkeitsgraden, Startdrachen-Wahl und Gründerwerkstatt für das Kern-1.0 → [Spielstart](systeme/spielstart.md)
- Optionaler Künstler mit eigenem ComfyUI-Server, auch zum Umdekorieren → [ADR 0010](entscheidungen/0010-kuenstler-bilder-zur-laufzeit.md)
- Minispiel-Ermüdung, Assistenzmodus → [ADR 0002, Ergänzung](entscheidungen/0002-minispiele-leistungskorridor-und-coaches.md), angepasst durch [ADR 0014](entscheidungen/0014-ein-selbst-gefuehrter-start-je-veranstaltung.md)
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
