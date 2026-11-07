# Roadmap

Status: Entwurf

## Phase 0 – Konzept *(abgeschlossen)*

- [x] Ideensammlung und Kernkonzepte
- [x] Grundsatzentscheidungen zu Gen-Sichtbarkeit ([ADR 0001](entscheidungen/0001-genetik-sichtbar-durch-geraete-und-wissenschaftler.md)) und Minispielen ([ADR 0002](entscheidungen/0002-minispiele-leistungskorridor-und-coaches.md))
- [x] Grafikproben aller Stile erstellen ([Galerie](../prototypen/grafikproben/index.html))
- [x] Spikes „Übermalen“ und „Bemalte Teile“ durchführen ([Spikes](../prototypen/spikes/index.html))
- [x] Grafikstil entscheiden → [ADR 0005](entscheidungen/0005-grafik-bemalte-teile.md)
- [x] Technik entscheiden → [ADR 0004](entscheidungen/0004-technik-web-typescript.md)
- [x] Zielplattform: zunächst Browser, nicht-kommerzielles Projekt ([ADR 0004](entscheidungen/0004-technik-web-typescript.md), [ADR 0005](entscheidungen/0005-grafik-bemalte-teile.md))

## Phase 1 – Grafik-Spike *(abgeschlossen)*

Umgesetzt als [Grafikproben](../prototypen/grafikproben/index.html) und [Spikes](../prototypen/spikes/index.html).

- Drachen-Baukasten: parametrischer Drache mit Schiebereglern, zwei Stilvarianten, Zufallsverpaarung.
- Ziel: Stil- und Technikentscheidung absichern.

## Phase 2 – Genetik-Kern (ohne Grafik) *(abgeschlossen)*

Paket `packages/kern` (60 Loci, 67 Tests, Debug-Werkzeug `node packages/kern/werkzeuge/zuechten.ts`), siehe [Umsetzungsstand](systeme/genetik.md#umsetzungsstand-packageskern-2026-11-07). Parallel dazu wird die Darstellung aus den Spikes nach TypeScript übertragen (`packages/darstellung`).

- Genom-Datenmodell, Vererbung mit Rekombination, Mendel- und polygene Gene, Epistasie, Inzuchtkoeffizient.
- Umfangreiche Tests, inklusive statistischer Prüfung der Vererbungsverhältnisse.
- Kleines Debug-Werkzeug zum Verpaaren und Inspizieren.

## Phase 3 – Vertical Slice *(abgeschlossen, Balancing offen)*

App mit Svelte 5 ([ADR 0006](entscheidungen/0006-ui-svelte.md)) in `packages/app`.

Stand 2026-11-07:
- [x] Spielzustand und Regeln im Kern (`packages/kern/src/spiel`)
- [x] Darstellung mit einheitlicher Teilebibliothek für alle fünf Arten
- [x] App-Gerüst, Design-System, Minispiele Ringvorführung und Flugrennen
- [x] App an den Spielzustand anbinden (Seiten, Wochenablauf, Wettbewerbsablauf, Speichern); spielbar mit `npm run -w packages/app dev`
- [ ] Balancing nach den [Befunden des ersten Durchlaufs](balancing.md)

Ein kleiner, aber vollständiger Spielausschnitt:

- 3 Arten (Glutdrache, Wyvern, Funkendrache), untereinander kreuzbar – Schau-Spezialist, Renn-Spezialist und Allrounder
- Brut mit Temperatur, Lebensphasen, Fütterung mit 4–5 Futtersorten
- 2 Wettbewerbe: **Schau** und **Rennen**, je mit Minispiel und Coach
- 3–4 Geräte und 1–2 Wissenschaftler
- einfacher Markt (Kaufen, Verkaufen)
- Speichern und Laden
- Barrierefreiheit von Anfang an: Assistenzmodus für Minispiele, Farbgene immer auch mit Namen oder Symbol
- Start-Gestüt mit Lehrgen als Grundlage für das Tutorial

## Phase 4 – Kern-1.0

Der verbindliche Mindestumfang eines vollständigen Spiels. Alles andere kommt erst danach.

- 4 Arten: Glutdrache, Wyvern, Funkendrache, Lindwurm (mit verdeckten Flügelanlagen)
- 4 Disziplinen: Schau, Rennen, Zielschießen und Kampf (rundenbasierte Kommandos)
- Rivalen als einfache Tabellen-Simulation (die Linien „driften“, statt wirklich gezüchtet zu werden)
- Expeditionen als Händler für Wildfänge mit zufälligem Genom
- Markt mit Sättigung, Aufträge (inkl. Gebrauchskreuzungen), Deckdienste mit Limits, Stallplätze als Kapazitätsgrenze
- vollständiges Labor (Geräte und Wissenschaftler), Rasse-Anerkennung, Mutationen, Codex

## Phase 5 – Feinschliff und Veröffentlichung

- Balancing, Sound, Tutorial-Feinschliff
- Veröffentlichung (je nach Projektziel)

## Nach 1.0

- weitere Arten (Frost-, Himmels-, Gezeitendrache), Rituale für Fernhybride
- Futterproduktion, Habitate als eigene Ausbaustufe, Auktionen, Atavismen
- Szenario-Modus, New Game+ und weitere Ideen aus dem [Ideen-Pool](ideen-pool.md)
