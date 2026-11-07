# Entscheidungen (ADRs)

Verbindliche Designentscheidungen im Format *Architecture Decision Record*: kurz, mit Kontext, Entscheidung und Konsequenzen. Eine Entscheidung wird nicht gelöscht, sondern bei Bedarf durch eine neue ersetzt („ersetzt durch ADR NNNN“).

| Nr. | Titel | Status | Datum |
|---|---|---|---|
| [0001](0001-genetik-sichtbar-durch-geraete-und-wissenschaftler.md) | Genetik wird durch Geräte und Wissenschaftler sichtbar (ergänzt: ein Gerät pro Detail bleibt, automatische Untersuchung) | angenommen | 2026-11-06 |
| [0002](0002-minispiele-leistungskorridor-und-coaches.md) | Minispiele im Leistungskorridor, Coaches als Alternative (ergänzt: Stallbursche, Nennungslimit, Assistenzmodus) | angenommen | 2026-11-06 |
| [0003](0003-zeitmodell.md) | Zeitmodell: 24-Wochen-Jahr, ganzjährige Verpaarung (ergänzt: Zuchtreife, Legepause, Lebensdauer) | angenommen | 2026-11-06 |
| [0004](0004-technik-web-typescript.md) | Technik: Web mit TypeScript (npm-Workspace, Vite, Vitest) | angenommen | 2026-11-06 |
| [0005](0005-grafik-bemalte-teile.md) | Grafik: bemalte Teile mit prozeduraler Verformung | angenommen | 2026-11-06 |
| [0006](0006-ui-svelte.md) | UI-Framework: Svelte 5 | angenommen | 2026-11-07 |
| [0007](0007-wenige-drachen-tiefe-bindung.md) | Wenige Drachen, tiefe Bindung (ergänzt 0003) | angenommen | 2026-11-07 |
| [0008](0008-begehbares-gestuet-raumansichten.md) | Präsentation: begehbares Gestüt in Raumansichten (90er-Stil) | angenommen | 2026-11-07 |
| [0009](0009-technik-nach-neuausrichtung.md) | Technik nach der Neuausrichtung: Stack bleibt, Räume als Bühne im DOM | angenommen | 2026-11-07 |
| [0010](0010-kuenstler-bilder-zur-laufzeit.md) | Optionaler Künstler: Bilder zur Laufzeit über einen eigenen ComfyUI-Server | angenommen | 2026-11-07 |

## Vorlage

~~~markdown
# NNNN – Titel

- Status: vorgeschlagen | angenommen | ersetzt durch NNNN
- Datum: JJJJ-MM-TT

## Kontext
Welches Problem, welche Rahmenbedingungen?

## Entscheidung
Was wurde entschieden?

## Konsequenzen
Was folgt daraus – positiv wie negativ?
~~~
