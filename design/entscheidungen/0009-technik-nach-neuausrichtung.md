# 0009 – Technik nach der Neuausrichtung: Stack bleibt, Räume als Bühne im DOM

- Status: angenommen (Einspruch des Auftraggebers jederzeit möglich)
- Datum: 2026-11-07
- Bestätigt: [ADR 0004](0004-technik-web-typescript.md), [ADR 0006](0006-ui-svelte.md)

## Kontext

Mit [ADR 0007](0007-wenige-drachen-tiefe-bindung.md) und [ADR 0008](0008-begehbares-gestuet-raumansichten.md) wird das Spiel zu einem Management-Spiel mit gemalten, begehbaren Räumen. Der Auftraggeber hat angeboten, den Tech-Stack bei dieser Gelegenheit neu zu bewerten und gegebenenfalls zu wechseln.

Was die Raumansichten technisch brauchen:

| Anforderung | Art |
|---|---|
| Gemalter Hintergrund je Raum, Ausbaustufe und Jahreszeit | statische Bilder |
| Requisiten, Figuren und Drachen, die sich nach dem Spielstand ein- und ausblenden | Ebenen mit Ankerplätzen, reaktiv |
| Hotspots mit Hervorhebung, Statuszeile, Mauszeiger | Hit-Test, Ereignisse |
| Fenster mit viel Text, Tabellen, Stammbäumen, Prognosen | datenreiche Oberfläche |
| Kleine Animationen (Feuer, Kerzen, atmende Drachen), wenige Partikel (Schnee, Funken) | leicht |
| Minispiele (Schau, Rennen, Zielschießen, Kampf) | Echtzeit bzw. rundenbasiert, in eigener Szene |

Bestand nach Phase 3:
- Simulationskern mit etwa 5 600 Zeilen und 117 Tests
- Darstellung mit etwa 3 000 Zeilen, ein WebGL2-Renderer für bemalte Teile
- App mit etwa 7 800 Zeilen

## Bewertete Optionen

| Option | Räume und Ebenen | Datenreiche Fenster | Animation und Effekte | Wiederverwendung | Arbeit mit KI |
|---|---|---|---|---|---|
| **A – Bleiben:** TypeScript, Svelte 5, Bühne aus DOM-Ebenen, Drachen per WebGL als Bitmaps | sehr gut: Zustand → `{#each}` → Requisite | sehr gut | ausreichend (CSS, Sprite-Sheets, Canvas-Overlay) | vollständig | sehr gut |
| B – Svelte + PixiJS für die Bühne | sehr gut | sehr gut (bleibt DOM) | gut (Filter, Partikel) | vollständig; Renderer läuft in eigenem Kontext oder wird portiert | gut |
| C – Phaser für alles | gut | schwach (Text, Formulare, Tabellen mühsam) | gut | Kern ja, App neu | gut |
| D – Godot 4 | sehr gut (Szeneneditor) | mittel | sehr gut | Kern und Renderer müssten portiert werden (GDScript/C#), Tests neu | mittel (editorzentriert) |
| E – Adventure-Engines (Ren'Py, AGS) | gut für Hotspots | schwach für Simulation | mittel | keine | schwach |

## Entscheidung

**Option A: Der Stack bleibt.**

- TypeScript, npm-Workspace, Vite, Vitest und Svelte 5 bleiben ([ADR 0004](0004-technik-web-typescript.md), [ADR 0006](0006-ui-svelte.md)).
- Die Räume werden als **Bühne aus DOM-Ebenen** gebaut:
  - eine logische Fläche von 1600 × 900, die als Ganzes skaliert wird
  - Hintergrundbild, Requisiten als Bilder an Ankerplätzen, Hotspots als Polygone bzw. Alphamasken, Fenster als Svelte-Komponenten
- **Räume sind Daten:** Je Raum beschreibt eine Datei die Hintergründe (je Ausbaustufe und Jahreszeit), Ankerplätze (Position, Maßstab, Ebene) und Hotspots. Svelte blendet daraus reaktiv ein, was der Spielstand enthält.
- **Drachen** zeichnet weiterhin `@drachen/darstellung` (WebGL2), und zwar als Bitmaps, die je Drache, Pose und Größe zwischengespeichert werden. Leichte Bewegungen wie Atmen und Wiegen kommen per CSS. Volle Animation folgt später über einen gemeinsamen Canvas je Raum.
- **Effekte:**
  - Sprite-Sheets mit CSS `steps()` für Feuer, Kerzen und Blubbern
  - Farbstimmung (Jahreszeit, Abend) per CSS-Filter bzw. Überlagerung
  - Partikel in einem kleinen Canvas-Overlay
- **Minispiele** bleiben eigene Szenen (Canvas bzw. DOM) wie im Vertical Slice.

### Wann neu bewerten

- **PixiJS** nur für die Bühne einführen (Option B), wenn ein Raum viele gleichzeitig animierte Drachen oder Partikel braucht und das DOM dabei ruckelt. Der Wechsel bliebe begrenzt, weil die Räume als Daten beschrieben sind.
- **Desktop-Version** wie bisher über Tauri; die feste Bühne eignet sich gut für den Vollbildmodus.

## Begründung

- Die Raumansichten sind überwiegend gemalte, statische Bilder mit Ebenen und Hotspots. Das ist genau die Stärke einer reaktiven DOM-Oberfläche: „Im Labor stehen genau die gekauften Geräte“ ist eine Schleife über den Spielstand.
- Die datenreichen Teile (Genetik, Stammbaum, Prognose, Markt) bleiben wichtig. Dort ist HTML/CSS jeder Spiel-Engine überlegen.
- Ein Engine-Wechsel kostet Kern und Darstellung (über 8 000 Zeilen plus Tests). Für Godot brächte er vor allem Werkzeuge für Animation und Partikel, die dieses Spiel nur sparsam braucht.
- Der rein codebasierte Arbeitsablauf (headless testbar, Screenshots per Chromium) bleibt erhalten.

## Konsequenzen

- Der App-Umbau ist groß, aber ein Umbau, kein Neubau: Spielzustand, Speicher, Minispiele und viele Panels werden als Fenster weiterverwendet.
- Neue App-Bausteine:
  - Bühne (Skalierung, Ebenen, Hotspots, Statuszeile, Mauszeiger)
  - Raumbeschreibungen
  - Fenster-Rahmen im 90er-Stil
  - Bitmap-Zwischenspeicher für Drachen
- Neu in `@drachen/darstellung`: Posen und Eier-Darstellung.
- Für die Bilderzeugung entsteht ein eigenes Werkzeug neben `werkzeuge/teile/`, etwa `werkzeuge/raeume/` mit Prompts als Daten, Varianten und Kontaktbogen.
