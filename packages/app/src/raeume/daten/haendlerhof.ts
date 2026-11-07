/**
 * Händlerhof: das Gehege der Drachenhändlerin Rieke als Nahraum (Panorama 2483 px, werkzeuge/raeume: Blockout-Skizze
 * `skizze-haendlerhof` mit dem Markt als Stilvorbild). Die angebotenen Drachen stehen hier groß im Bild – auf der
 * Stadt-Übersicht bleibt das Gehege leer.
 *
 * Anker: `platz-1` … `platz-4` (angebotene Drachen; 1 und 3 vorn, 2 und 4 hinten am Zaun mit Tiefe 0,9),
 * `haendlerin` (Figur vor der Scheune). Flächen: `scheune` (Stall der Händlerin), `ausgang` (zurück auf den Markt).
 *
 * Weltmaßstab 0,78 wie im Stall (Menschen ≈ 400 px, Zaun ≈ 1,2 m); die Drachen folgen der Raumklasse `nah`.
 */
import type { Variante } from '../typen.ts';

export const HAENDLERHOF: Variante = {
  id: 'haendlerhof',
  hintergrund: { standard: 'haendlerhof/haendlerhof' },
  breite: 2483,
  weltmassstab: 0.78,
  drachen: 'nah',
  licht: { art: 'tag', x: 0.05, y: 0 },
  anker: {
    'platz-1': { x: 1010, y: 815 },
    'platz-2': { x: 1420, y: 668, tiefe: 0.9 },
    'platz-3': { x: 1860, y: 830 },
    'platz-4': { x: 2190, y: 672, tiefe: 0.9 },
    haendlerin: { x: 520, y: 870, h: 410 },
  },
  masken: [],
  flaechen: {
    scheune: [[100, 150], [860, 150], [860, 610], [100, 610]],
    ausgang: [[0, 872], [2483, 872], [2483, 900], [0, 900]],
  },
};
