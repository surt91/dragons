# Offene Fragen

## Spieldesign

- **Titel** des Spiels: Vorschläge in [titelideen.md](titelideen.md).
- **Kampf**: rundenbasierte Kommandos (laut [Wettbewerbe](systeme/wettbewerbe.md)) oder Echtzeit mit Pausenfunktion? Bis zur Entscheidung gilt: rundenbasiert.
- **Abschied**: Sollen Drachen am Lebensende Abschied nehmen ([Drachenleben](systeme/drachenleben.md#alter-abschied-und-vermächtnis)), oder soll es zusätzlich eine Option geben, in der sie dauerhaft im Ruhestand bleiben? Vorschlag: Abschied als Standard, die Option später.
- **Tagewerke**: Sind 5 Tagewerke pro Woche das richtige Maß zwischen „angenehme Entscheidung“ und „Kleinkram“? Klärt sich im zweiten Vertical Slice.
- **Bildformat der Bühne**: 16:9 (Vorschlag, passt zu heutigen Bildschirmen) oder 4:3 mit Ornamentrand (näher am Original-Gefühl der 90er)?

## Bildgenerierung

- Das OpenAI-Guthaben ist aufgebraucht und wird vorerst nicht aufgeladen (Stand 2026-11-06). Neue Teile werden stattdessen lokal mit ComfyUI und Qwen-Image 2.1 erzeugt ([ADR 0005](entscheidungen/0005-grafik-bemalte-teile.md)).

## Kürzlich entschieden

- Minispiel-Ermüdung, Assistenzmodus → [ADR 0002, Ergänzung](entscheidungen/0002-minispiele-leistungskorridor-und-coaches.md)
- Ein Gerät pro Detail statt Laborstufen → [ADR 0001, Ergänzung](entscheidungen/0001-genetik-sichtbar-durch-geraete-und-wissenschaftler.md)
- Zeitmodell (rundenbasiert in Spielwochen) und Tempo → [ADR 0003](entscheidungen/0003-zeitmodell.md)
- Zielplattform zunächst Browser → [ADR 0004](entscheidungen/0004-technik-web-typescript.md)
- Projektziel nicht-kommerziell; die Grafik entsteht per KI aus gemalten Teilen → [ADR 0005](entscheidungen/0005-grafik-bemalte-teile.md)
- UI-Framework Svelte 5 → [ADR 0006](entscheidungen/0006-ui-svelte.md)
- Wenige Drachen (3 Boxen zu Beginn, höchstens 8), Gelege 1–3, längeres Leben → [ADR 0007](entscheidungen/0007-wenige-drachen-tiefe-bindung.md) (ersetzt die frühere Gestütgröße mit 6 Plätzen und etwa 30 Drachen)
- Begehbares Gestüt mit Raumansichten im 90er-Stil → [ADR 0008](entscheidungen/0008-begehbares-gestuet-raumansichten.md)
- Tech-Stack nach der Neuausrichtung neu bewertet, bleibt → [ADR 0009](entscheidungen/0009-technik-nach-neuausrichtung.md)
- Gen-Anzahl (60 Loci) wie vorgeschlagen, Feinschliff später
- Wissenschaftler: Genauigkeit hängt von der Erfahrungsstufe ab (Anfänger geben Spannen an) → [Forschung und Wissen](systeme/forschung-und-wissen.md)
- Kein Mehrspieler
- Kampf gehört zum Kern-1.0 → [Roadmap](roadmap.md)
