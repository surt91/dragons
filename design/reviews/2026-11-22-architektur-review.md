# Architektur-Review 2026-11-22

Stand: Commit `2f819cb`, Fokus auf langfristige Wartbarkeit und Erweiterbarkeit für Phase 5 / 1.0.
Verwandte Dokumente: [Code-Review 2026-11-14](2026-11-14-code-review.md), [Beobachtungen: Technik und Pflege](../beobachtungen/technik-und-pflege.md), [Roadmap](../roadmap.md).

## Gesamturteil

Die Codebasis (~77.000 Zeilen TS/Svelte/CSS, ~17.000 Zeilen Werkzeuge) ist sehr sauber aufgebaut: Paketgrenzen (`kern` ← `darstellung` ← `app`) werden ohne Deep-Imports eingehalten, der Kern ist rein funktional und deterministisch, `packages/darstellung` ist frei von verstreuten Art-Abfragen, und über 1.000 Vitest-Tests sowie Playwright-Prüfungen bilden ein starkes Sicherheitsnetz.

Die zentralen Risiken für Phase 5 / 1.0 liegen an vier Wachstumsstellen:
1. Stille Fehler statt Typfehler beim Labor-Ausbau (Geräte & Fachleute) sowie bei Entscheidungen, Briefen und Eigenheiten.
2. Pauschal-Vorladen aller Manifest-Bilder in Stufe 2 angesichts von 30–50 kommenden Abenteuer-Szenenbildern.
3. Stark gewachsene Bild-Pipeline in `werkzeuge/raeume/` (~11.000 Zeilen) mit verbliebenen `prototypen/`-Bezügen und versionierten Roh-PNGs in `werkzeuge/teile/roh/`.
4. Wieder Richtung 1.000 Zeilen wachsende Schwerpunktmodule (`wettbewerb.ts`, `wettbewerb-wertung.ts`, `drachenbilder.ts`, `bauen.ts`, `plan.ts`), ein Persistenz-Fehler bei neuen Gebäuden (`speichern.ts:377`) sowie ein echter Laufzeit-Importzyklus (`texte.ts` ↔ `katalog.ts`).

## Befunde nach Priorität

### Hoch

- **H1 – Labor-Erweiterung (Geräte & Fachleute):** `GeraetFenster.svelte:120` fällt per `{:else}` still auf die Schierlampe zurück; `EiFenster.svelte:135` listet drei Gen-Geräte hart statt `GERAET_LOCI`; `stadt.ts:18` nutzt `as Record` statt `satisfies`; `labor.ts:50` pflegt `AUF_TISCH` als `Set`; `wissen.ts:114-125` ignoriert Fachleute bei `direktBekannt()` und `SPANNE_JE_STUFE` kennt keine Genotyp-Fachleute; `hilfen.ts:38` setzt harten maskulinen Artikel (`„der ${geraet}“`).
- **H2 – Stufe-2-Vorladen & Szenenbilder:** `vorladen/quellen.ts:103-106` lädt alle Einträge aus `manifest.json` in Stufe 2 vor – skaliert nicht auf 30–50 kommende Abenteuer-Szenenbilder. Ladeklasse (`stufen` vs. `bedarf`) einführen.
- **H3 – Bild-Pipeline & `prototypen/`-Altlasten:** `werkzeuge/raeume/` (~11.000 Zeilen) und `darstellung/src/teile/manifest.ts` / `werkzeuge/teile/teile_generieren.py` greifen noch auf `prototypen/` zu (Werkzeuge-Regel 1); `werkzeuge/teile/roh/` enthält versionierte Roh-PNGs (~22 MB im Git); `app_liefern.py` enthält tote Schlüssel.
- **H4 – Persistenz:** `ergaenzeAufzaehlungen` (`speichern.ts:377`) setzt fehlende Gebäude pauschal auf `0` statt `GEBAEUDE[g].start`; `pruefeGenom` (`speichern.ts:341-347`) prüft nur `stand.drachen`, nicht `eier` und `markt.angebot`; unbegrenztes Langzeit-Wachstum von `stand.drachen` und `wettbewerb.ergebnisse` (~60 kB/Jahr).

### Mittel

- **M1 – Typ-Vollständigkeit (`never`) an Phase-5-Schaltstellen:** `zeit.ts:67-85` ohne `switch` + `satisfies never`; `BriefFenster.svelte:49,79` mit losen String-Arrays und `as`-Cast statt `satisfies Record<BriefArt, …>`; `hatEigenheit` in sechs Kernmodulen verstreut.
- **M2 – Schwerpunktmodule & große Funktionen:** `wettbewerb.ts` (951 Z.), `wettbewerb-wertung.ts` (937 Z.), `drachenbilder.ts` (808 Z., fünf Aufgaben), `bauen()` (~770 Z. in `darstellung/src/geometrie/bauen.ts`) und `planAus()` (~553 Z. in `darstellung/src/webgl/plan.ts`).
- **M3 – Importzyklen:** Echter Laufzeit-Zyklus `packages/app/src/lib/texte.ts:10` ↔ `packages/app/src/lib/katalog.ts:14`; Typ-Zyklen `typen.ts` ↔ `daten/{rivalen,wettbewerb,trophaeenzimmer}.ts` im Kern.
- **M4 – Globale CSS-Klassen:** 47 generische Top-Level-Klassen in `packages/app/src/stil/spiel.css` (`.pfeil`, `.leiste`, `.beschriftung`, `.rahmen`, `.maske`, `.tabelle` …) – unter `.raumbuehne` scopen oder präfixen.
- **M5 – Store & Vorführstände:** `spiel.svelte.ts:18` importiert `demo.ts` (999 Z.) statisch und mutiert Demo-Stände direkt per Spread; `oberflaeche.svelte.ts:34` nutzt `JSON.stringify` zur Fenster-Deduplizierung.

### Niedrig

- **N1 – Unbegrenzte Modul-Caches im Kern:** `deckdienst.ts:41`, `rivalen.ts:119,173`, `kampfliga-plan.ts:62`, `abenteuer-probe.ts:254`.
- **N2 – Test- & Architektur-Absicherung:** Unit-Tests für `oberflaeche.svelte.ts`, leichter Vitest-Check für Paketgrenzen und Laufzeit-Zyklen, grundlegende Tests für `werkzeuge/`.
- **N3 – Kleinere Kopplungen:** `PersonFenster.svelte:20-23` (`GRUSS` hart auf zwei IDs).
