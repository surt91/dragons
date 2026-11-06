# Offene Fragen

## Projekt und Plattform

- **Projektziel**: Hobbyprojekt, Veröffentlichung (z. B. itch.io, Steam) oder kommerziell? Beeinflusst Grafikaufwand und Lizenzfragen.
- **Zielplattform**: Browser, Desktop, Mobil? Steuerung per Maus, Touch oder Controller?
- **Grafik-Ressourcen**: Zeichnest du selbst, gibt es einen Grafiker, oder soll die Grafik möglichst vollständig aus Code entstehen?
- **Vorerfahrung**: Mit welchen Sprachen und Engines bist du vertraut?

## Grafik und Technik

- **UI-Framework**: Svelte oder React? Muss vor Phase 3 entschieden sein ([ADR 0004](entscheidungen/0004-technik-web-typescript.md)).

## Spieldesign

- **Zeitmodell**: Rundenbasiert in Spielwochen (Vorschlag) oder Echtzeit mit Pause?
- **Gestütgröße**: Wie viele Drachen gleichzeitig? Beeinflusst UI-Design und Automatisierungsbedarf.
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
- Zeitmodell und Tempo → [ADR 0003](entscheidungen/0003-zeitmodell.md)
