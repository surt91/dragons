# 0004 – Technik: Web mit TypeScript

- Status: angenommen
- Datum: 2026-11-06
- Grundlage: Empfehlung in [technik-optionen.md](../technik/technik-optionen.md). Der Auftraggeber hat die Umsetzung der Roadmap auf dieser Basis beauftragt.

## Kontext

Das Spiel besteht überwiegend aus Simulation und datenreicher Oberfläche (Stammbäume, Genom-Ansichten, Markt). Die Spielgrafik entsteht prozedural im Browser (WebGL), der Renderer aus dem Spike „Bemalte Teile“ läuft bereits dort. Minispiele sind durch den Leistungskorridor bewusst klein gehalten.

## Entscheidung

- **TypeScript** (strict, nur entfernbare Typ-Syntax, sodass Node die Dateien direkt ausführen kann), **Vite** als Build-Werkzeug, **Vitest** (mit fast-check) für Tests.
- **npm-Workspace** mit getrennten Paketen:
  - `packages/kern`: Simulationskern ohne DOM, deterministisch über einen seedbaren Zufallsgenerator
  - `packages/darstellung`: Geometrie und WebGL-Renderer
  - eine App folgt mit dem Vertical Slice
- Gemeinsamer Vertrag zwischen Kern und Darstellung ist der Typ `Aussehen` (`packages/kern/src/aussehen.ts`).
- Zielplattform zunächst der Browser; eine Desktop-Version (z. B. über Tauri) ist später möglich.
- **Noch offen:** das UI-Framework (Svelte oder React), zu entscheiden vor Phase 3.

## Konsequenzen

- Positiv: sehr schnelle Iteration, starke UI-Werkzeuge, Kern und Darstellung unabhängig testbar.
- Positiv: Gut geeignet für die Arbeit mit KI-Unterstützung, weil alles Code ist und kein Editor gebraucht wird.
- Negativ: Für Minispiele gibt es keine Engine-Werkzeuge (Szenen, Partikel, Animations-Editor); das muss selbst gebaut oder aus Bibliotheken ergänzt werden.
