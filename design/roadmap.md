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
- [ ] Balancing nach den [Befunden des ersten Durchlaufs](balancing.md) – geht in Phase 4 auf

Das erste Anspielen hat zur Neuausrichtung in Phase 4 geführt: weniger Drachen, mehr Drachenleben, Raumansichten statt Tabellen.

Ein kleiner, aber vollständiger Spielausschnitt:

- 3 Arten (Glutdrache, Wyvern, Funkendrache), untereinander kreuzbar – Schau-Spezialist, Renn-Spezialist und Allrounder
- Brut mit Temperatur, Lebensphasen, Fütterung mit 4–5 Futtersorten
- 2 Wettbewerbe: **Schau** und **Rennen**, je mit Minispiel und Coach
- 3–4 Geräte und 1–2 Wissenschaftler
- einfacher Markt (Kaufen, Verkaufen)
- Speichern und Laden
- Barrierefreiheit von Anfang an: Assistenzmodus für Minispiele, Farbgene immer auch mit Namen oder Symbol
- Start-Gestüt mit Lehrgen als Grundlage für das Tutorial

## Phase 4 – Neuausrichtung: wenige Drachen, begehbares Gestüt *(in Arbeit)*

Nach dem ersten Anspielen des Vertical Slice beschlossen ([ADR 0007](entscheidungen/0007-wenige-drachen-tiefe-bindung.md), [ADR 0008](entscheidungen/0008-begehbares-gestuet-raumansichten.md), [ADR 0009](entscheidungen/0009-technik-nach-neuausrichtung.md)). Ziel ist ein **zweiter Vertical Slice**: derselbe Inhalt wie Phase 3, aber mit wenigen Drachen, persönlicher Zuwendung und in Raumansichten spielbar.

- [x] Konzept aktualisieren: [Vision](00-vision.md), [Drachenleben](systeme/drachenleben.md), [Raumansichten](oberflaeche/raumansichten.md), Systemdokumente
- [x] Spike Raumansichten: Übersicht mit Ausbaustufen und Jahreszeiten, Labor und Stall mit dynamischen Requisiten ([Befunde](oberflaeche/raumansichten.md#befunde-aus-dem-spike-2026-11-07))
- Der Slice nutzt nur den klassischen Start; Spielstart-Optionen und Künstler folgen im Kern-1.0.
- [x] Kern (Spielstand-Version 2, API in `packages/kern/src/spiel/README.md`, [Balancing-Probe](balancing.md#balancing-probe-zum-zweiten-vertical-slice-2026-11-07)):
  - neue Zahlen: 3 Boxen, Start mit Paar und Ei, Gelege 1–3, Legepause, Zuchtreife nach einem Jahr, Lebensdauer
  - Gebäude mit Ausbaustufen, Eier lagern, ausbrüten oder abgeben, Schierlampe, Schalenfarbe aus den Genen
  - Bindung in Stufen, Stimmung, Tagewerke
  - Eigenheiten und Vorlieben (erster Katalog mit 13 wirksamen und 3 charmanten Einträgen)
  - Erfahrung je Disziplin, Lebensbuch, Post statt nur Wochenbericht, Sonnenwiese, Abschied, Ahnengalerie, Pokale
- [x] Darstellung: Posen (liegend, schlafend, fressend, fliegend, laufend), Animation (Flügelschlag im Rennen, bereits im Minispiel), Eier mit Schalenfarbe aus den Genen, Porträt-Ausschnitt, Bild-Export mit Bodenpunkt ([Aufnahmen](../packages/darstellung/demo/screenshots/))
  - noch schwach: angelegte Flügel in kleinen Bildern, schlafender Lindwurm und Himmelsdrache, Hörner beim Fressen, Marmorierung der Eier
- [x] Werkzeug `werkzeuge/raeume/` (aus dem Spike übernehmen: Prompts als Daten, Varianten per Bearbeitung, Nieten-Filter, Kontaktbogen) und Grundausstattung an Bildern:
  - Übersicht (Sommer, Winter), Stall, Bruthaus, Labor, Kontor, Stadt
  - geliefert als Ebenenpaare mit Überlappungsprüfung; noch offen: gemaltes Feuer (Sprite-Blatt), gemaltes Thermometer, Poststapel und Kalender, Boxansichten für Nest und Wiese, zu schmale Boxen im Steinstall
  - Gebäude der Stufen 1–2, Geräte und Wissenschaftler des Slice, Futtertröge
- [x] App (Bühne, Räume als Daten, Editor, Fenster, Wochenbrief; fehlende Raumbilder als Platzhalter, [Aufnahmen](../packages/app/screenshots/)):
  - Bühne (Skalierung, Ebenen, Hotspots, Prioritätsmasken, Panorama, Statuszeile, Mauszeiger), Raumbeschreibungen als Daten, Fenster im 90er-Stil
  - Editor-Modus der Bühne für Anker, Masken und Hotspots
  - die bisherigen Seiten werden Fenster in Räumen ([Umbau](oberflaeche/raumansichten.md#umbau-der-bestehenden-app))
  - Barrierefreiheit: Hotspots hervorheben, Tastatur, Hotspot-Liste

## Phase 5 – Kern-1.0

Der verbindliche Mindestumfang eines vollständigen Spiels. Alles andere kommt erst danach.

- 4 Arten: Glutdrache, Wyvern, Funkendrache, Lindwurm (mit verdeckten Flügelanlagen)
- 4 Disziplinen: Schau, Rennen, Zielschießen und Kampf (rundenbasierte Kommandos); Trainingsplatz mit Anlagen; Techniken; Jugend- und Veteranenklassen
- Drachenleben: vollständiger Katalog der Eigenheiten, Hort, Ausflüge, Gesundheit, Ruhestand, Abschied und Ahnengalerie
- Rivalen mit Gesichtern (4–6 Züchter mit Aushängeschild-Drachen; ihre Linien „driften“ über Tabellenwerte)
- Vermittlung mit Interessenten und Briefen abgegebener Drachen; Expeditionen als Händler für Wildfänge
- Markt in der Stadt, Aufträge (inkl. Gebrauchskreuzungen), Deckdienste mit Limits
- alle Gebäude in drei sichtbaren Ausbaustufen, Jahreszeiten in der Übersicht
- vollständiges Labor (Geräte und Wissenschaftler), Rasse-Anerkennung, Mutationen, Codex
- Spielstart mit Gründungsurkunde, Schwierigkeitsgraden, Startdrachen-Wahl und Gründerwerkstatt mit Punktesystem ([Spielstart](systeme/spielstart.md))
- optionaler Künstler mit eigenem ComfyUI-Server, Grundumfang: Porträts, veredelte Ansichten, Umdekorieren ([Künstler](systeme/kuenstler.md))

## Phase 6 – Feinschliff und Veröffentlichung

- Balancing, Sound (Raumklang, Klickgeräusche), Animationen, Tutorial-Feinschliff
- Veröffentlichung (je nach Projektziel)

## Nach 1.0

- weitere Arten (Frost-, Himmels-, Gezeitendrache), Rituale für Fernhybride
- Futterproduktion, Habitate als eigene Ausbaustufe, Auktionen, Atavismen
- Ausrüstung (Geschirr, Schauschmuck) sichtbar am Drachen
- weitere Aufträge an den Künstler (Siegerbild, Familienbild, Rassetafel, Postkarten, Drachenkurier …)
- Szenario-Modus, New Game+ und weitere Ideen aus dem [Ideen-Pool](ideen-pool.md)
