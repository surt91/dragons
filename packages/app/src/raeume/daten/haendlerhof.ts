/**
 * Händlerhof: das Gehege der Drachenhändlerin Rieke als Nahraum (Panorama 2607 px, werkzeuge/raeume: Blockout-Skizze
 * `skizze-haendlerhof-drachenmass`). Die angebotenen Drachen stehen hier groß im Bild – auf der Stadt-Übersicht bleibt
 * das Gehege leer.
 *
 * Weltbild „Drachen sind größer als Menschen“ (2026-11-08): Die Drachenscheune hat ein Tor in Drachenmaß (≈ 4 m), der
 * Zaun ist ≈ 1,5 m hoch, Rieke ≈ 245 px (`MENSCH_IN_DRACHENRAEUMEN`). Ein Funkendrache überragt sie knapp, ein
 * Glutdrache überragt sie deutlich; die Drachen folgen der Raumklasse `nah`.
 *
 * Anker: `platz-1` … `platz-4` (angebotene Drachen; 1 und 3 vorn, 2 und 4 hinten am Zaun mit Tiefe 0,9),
 * `haendlerin` (Figur vor der Scheune). Flächen: `scheune` (Drachenscheune der Händlerin), `ausgang` (zurück auf den
 * Markt).
 */
import { MENSCH_IN_DRACHENRAEUMEN } from '../drachenmassstab.ts';
import type { Variante } from '../typen.ts';

export const HAENDLERHOF: Variante = {
  id: 'haendlerhof',
  hintergrund: { standard: 'haendlerhof/haendlerhof' },
  breite: 2607,
  // Menschen und Architektur: Mensch 1,8 m = 180 E (Weltbild 1 E ≈ 1 cm) ≈ 244 px
  weltmassstab: 1.36,
  drachen: 'nah',
  licht: { art: 'tag', x: 0.05, y: 0 },
  anker: {
    'platz-1': { x: 1290, y: 818 },
    'platz-2': { x: 1720, y: 682, tiefe: 0.9 },
    'platz-3': { x: 2120, y: 836 },
    'platz-4': { x: 2250, y: 690, tiefe: 0.9 },
    haendlerin: { x: 800, y: 868, h: MENSCH_IN_DRACHENRAEUMEN },
  },
  masken: [],
  flaechen: {
    scheune: [[50, 0], [1050, 0], [1050, 620], [50, 620]],
    ausgang: [[0, 872], [2607, 872], [2607, 900], [0, 900]],
  },
};
