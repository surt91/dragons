# Offene Fragen

## Projekt und Plattform

- **Vorerfahrung**: Mit welchen Sprachen und Frameworks bist du vertraut? Das hilft bei der Wahl des UI-Frameworks.

## Grafik und Technik

- **UI-Framework**: Svelte oder React? Muss vor Phase 3 entschieden sein ([ADR 0004](entscheidungen/0004-technik-web-typescript.md)).

## Spieldesign

- **Gestütgröße**: Wie viele Drachen gleichzeitig? Annahme bis zur Entscheidung: Start mit 6 Stallplätzen, die Oberfläche ist auf etwa 30 Drachen ausgelegt.
- **Gen-Anzahl**: Richtwert jetzt 40–60 Loci (polygene Merkmale mit je 3 Loci, dazu 10–15 Last-Loci) – genug Tiefe, noch überschaubar?
- **Kampfsystem**: rundenbasierte Kommandos oder Echtzeit mit Pausenfunktion? Der Kampf ist jetzt für die Zeit nach 1.0 vorgesehen.
- **Wissenschaftler-Genauigkeit**: Sollen Anfänger-Wissenschaftler wirklich Spannen statt exakter Werte liefern, oder ist das zu verwirrend?
- **Mehrspieler**: Handel, Deckdienste, asynchrone Wettbewerbe zwischen Spielern – später interessant oder bewusst ausgeschlossen?
- **Titel** des Spiels.

## Bildgenerierung

- Das OpenAI-Guthaben ist aufgebraucht und wird vorerst nicht aufgeladen (Stand 2026-11-06). Neue Teile werden stattdessen lokal mit ComfyUI und Qwen-Image 2.1 erzeugt ([ADR 0005](entscheidungen/0005-grafik-bemalte-teile.md)).

## Kürzlich entschieden

- Minispiel-Ermüdung, Assistenzmodus → [ADR 0002, Ergänzung](entscheidungen/0002-minispiele-leistungskorridor-und-coaches.md)
- Ein Gerät pro Detail statt Laborstufen → [ADR 0001, Ergänzung](entscheidungen/0001-genetik-sichtbar-durch-geraete-und-wissenschaftler.md)
- Zeitmodell (rundenbasiert in Spielwochen) und Tempo → [ADR 0003](entscheidungen/0003-zeitmodell.md)
- Zielplattform zunächst Browser → [ADR 0004](entscheidungen/0004-technik-web-typescript.md)
- Projektziel nicht-kommerziell; die Grafik entsteht per KI aus gemalten Teilen → [ADR 0005](entscheidungen/0005-grafik-bemalte-teile.md)
