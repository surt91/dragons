# 0006 – UI-Framework: Svelte 5

- Status: angenommen
- Datum: 2026-11-07

## Kontext

Für den Vertical Slice (Phase 3) braucht die App ein UI-Framework ([ADR 0004](0004-technik-web-typescript.md)). Die Oberfläche ist datenreich und stark reaktiv: Stammbäume, Genom- und Prognose-Ansichten, Tabellen, Markt, Wochenbericht. Zur Wahl standen Svelte und React. Der Auftraggeber hat die Wahl der Empfehlung überlassen.

## Entscheidung

**Svelte 5** (Runes) mit Vite, als eigenes Paket `packages/app`. Die Spiellogik bleibt vollständig in `@drachen/kern`, die Grafik in `@drachen/darstellung`; die App verbindet beide und hält den Spielzustand.

## Konsequenzen

- Positiv: wenig Boilerplate, feinkörnige Reaktivität ohne zusätzliche State-Bibliothek, kleine Bundles.
- Positiv: Das WebGL-Rendering lässt sich über Svelte-Aktionen leicht an Canvas-Elemente binden.
- Negativ: kleineres Ökosystem als React; fertige Komponenten (z. B. für Stammbaum-Diagramme) werden eher selbst gebaut.
