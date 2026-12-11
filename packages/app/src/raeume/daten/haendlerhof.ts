/**
 * Händlerhof: die Koppel der Drachenhändlerin Rieke als Nahraum (Panorama 2607 px, werkzeuge/raeume: Blockout-Skizze
 * `skizze-haendlerhof-koppel-v2`, Maße in `layout.HAENDLERHOF_KOPPEL_V2`). Die angebotenen Drachen stehen hier groß im
 * Bild – auf der Stadt-Übersicht bleibt das Gehege leer.
 *
 * Natürlicher Maßstab (2026-11-29): Rieke steht weit vorn im Hof (`y = 868`, `h = 335`, perspektivisch größer als die
 * ≈ 230 px hohe Menschentür an der weiter hinten liegenden Scheunenwand bei `y ≈ 658` und als `MENSCH_IN_DRACHENRAEUMEN`
 * an der Wandlinie), neben bodennah realistischem Zaun, Heuballen, Forke, Eimer und Tränke. Die Scheune zeigt ihr
 * Giebeldach im Bild und hat ein breites, hohes Drachentor (≈ 455 × 435 px); das offene Koppelgatter führt über einen
 * geschwungenen Sandweg Richtung Markt.
 *
 * Anker: `platz-1` … `platz-4` (angebotene Drachen; 1 und 3 vorn, 2 hinten vor Tränke und Gatter, 4 hinten vor der
 * Scheune hinter Rieke, beide mit Tiefe 0,9; 2 und 4 schauen nach links), `haendlerin` (Figur vorn vor der Scheune). Die
 * Plätze liegen so weit auseinander, dass auch vier große Drachen (Himmelsdrache, Lindwurm, aufrechter Wyvern,
 * Glutdrache) einzeln zu sehen und anzuklicken sind. Flächen: `scheune` (Drachenscheune der Händlerin), `ausgang`
 * (zurück auf den Markt).
 */
import { gibtBild } from '../bilder.ts';
import type { Variante } from '../typen.ts';

export const HAENDLERHOF: Variante = {
  id: 'haendlerhof',
  hintergrund: {
    standard: 'haendlerhof/haendlerhof',
    ...(gibtBild('haendlerhof/haendlerhof-herbst') ? { herbst: 'haendlerhof/haendlerhof-herbst' } : {}),
    ...(gibtBild('haendlerhof/haendlerhof-winter') ? { winter: 'haendlerhof/haendlerhof-winter' } : {}),
  },
  breite: 2607,
  // Menschen und Architektur: Mensch 1,8 m = 180 E (Weltbild 1 E ≈ 1 cm) ≈ 244 px an der Wandlinie
  weltmassstab: 1.36,
  drachen: 'nah',
  licht: { art: 'tag', x: 0.05, y: 0 },
  anker: {
    'platz-1': { x: 1340, y: 842 },
    'platz-2': { x: 1760, y: 700, tiefe: 0.9 },
    'platz-3': { x: 2150, y: 846 },
    // 120 px nach links: Die Schwanzspitze stieß an den Heuballen auf gleicher Höhe (2026-12-11)
    'platz-4': { x: 440, y: 700, tiefe: 0.9 },
    // Vordergrund-Perspektive (y = 868 vs. Scheunenwand y = 658 mit ≈ 230 px Tür): 335 px ≈ 1,46× Türhöhe
    haendlerin: { x: 800, y: 868, h: 335 },
  },
  masken: [],
  // gemalte Stücke vor dem Zaun (am Bild gemessen, test/raum-belegt.test.ts)
  belegt: {
    heuballen: [[940, 530], [1162, 530], [1162, 679], [940, 679]],
    forke: [[1096, 480], [1167, 480], [1167, 689], [1096, 689]],
    eimer: [[1167, 614], [1234, 614], [1234, 679], [1167, 679]],
    trog: [[1230, 578], [1475, 578], [1475, 679], [1230, 679]],
  },
  flaechen: {
    scheune: [[35, 215], [528, 22], [1020, 220], [978, 665], [85, 665]],
    ausgang: [[0, 872], [2607, 872], [2607, 900], [0, 900]],
  },
};
