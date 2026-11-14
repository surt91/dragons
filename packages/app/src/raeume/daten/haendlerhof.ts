/**
 * Händlerhof: die Koppel der Drachenhändlerin Rieke als Nahraum (Panorama 2607 px, werkzeuge/raeume: Blockout-Skizze
 * `skizze-haendlerhof-koppel-innen`, Maße in `layout.HAENDLERHOF_KOPPEL`). Die angebotenen Drachen stehen hier groß im
 * Bild – auf der Stadt-Übersicht bleibt das Gehege leer.
 *
 * Weltbild „Drachen sind größer als Menschen“, im Papierstil neu aufgebaut (2026-11-13, Maßstabs-Durchsicht): Alles
 * an der Koppel hat Drachenmaß. Rieke ≈ 244 px (`MENSCH_IN_DRACHENRAEUMEN`, 1,75 m); die Perspektive ist flach wie
 * auf einer Theaterbühne, an der Koppel (Fuß y ≈ 640) gelten ≈ 119 px/m. Gemessen: Scheunentor 535 × 577 px
 * (≈ 4,5 × 4,8 m), Gatteröffnung unter dem Torbalken 474 × 562 px (≈ 4,0 × 4,7 m), Zaun ≈ 2,5 m, Heuhaufen ≈ 2,5 m,
 * Tränke ≈ 1 m hoch und 3 m lang. Der aufrechte Wyvern (521 px vorn) passt unter Torbalken und Scheunentor.
 *
 * Anker: `platz-1` … `platz-4` (angebotene Drachen; 1 und 3 vorn, 2 hinten vor Tränke und Gatter, 4 hinten vor der
 * Scheune hinter Rieke, beide mit Tiefe 0,9; 2 und 4 schauen nach links), `haendlerin` (Figur vor der Scheune). Die
 * Plätze liegen so weit auseinander, dass auch vier große Drachen (Himmelsdrache, Lindwurm, aufrechter Wyvern,
 * Glutdrache) einzeln zu sehen und anzuklicken sind. Flächen: `scheune` (Drachenscheune der Händlerin), `ausgang`
 * (zurück auf den Markt).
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
    'platz-1': { x: 1340, y: 842 },
    'platz-2': { x: 1760, y: 700, tiefe: 0.9 },
    'platz-3': { x: 2150, y: 846 },
    'platz-4': { x: 560, y: 700, tiefe: 0.9 },
    haendlerin: { x: 800, y: 868, h: MENSCH_IN_DRACHENRAEUMEN },
  },
  masken: [],
  flaechen: {
    scheune: [[50, 0], [1005, 0], [1005, 645], [50, 645]],
    ausgang: [[0, 872], [2607, 872], [2607, 900], [0, 900]],
  },
};
