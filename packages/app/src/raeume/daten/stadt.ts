/**
 * Stadt mit Markt als Panorama (2607 px, scrollt; werkzeuge/raeume): Drachenhändler mit Gehege, Feinmechaniker mit
 * Schaufenster, Gesindebörse (überdachte Bank mit Bewerbern), Anschlagbrett, Verbandshaus.
 *
 * Anker: `gehege-i` (Drachen im Angebot; 1–2 hinten, 3–4 vorn), `haendler`, `schaufenster-i` (Geräte hinter Glas),
 * `bewerber-i`, `plakat-i` (Aushänge am Anschlagbrett).
 * Flächen: `drachenhaendler`, `feinmechaniker`, `gesindeboerse`, `anschlagbrett`, `weg` (zurück zum Gestüt).
 * Masken: die vorderen Latten und Pfosten des Geheges liegen vor den Drachen.
 *
 * Weltmaßstab 0,33 statt 0,42 der Platzhalter-Skizze: Gemessen an der Bank der Gesindebörse (1,8 m = 170 px) und am
 * Anschlagbrett zeigt das Panorama den ganzen Platz aus größerer Entfernung; Menschen stehen ≈ 165 px hoch.
 */
import type { Variante } from '../typen.ts';

export const STADT: Variante = {
  id: 'stadt',
  hintergrund: { standard: 'stadt/stadt' },
  breite: 2607,
  weltmassstab: 0.33,
  licht: { art: 'tag', x: 0.05, y: 0 },
  anker: {
    'gehege-1': { x: 150, y: 676, tiefe: 0.97 },
    'gehege-2': { x: 420, y: 668, tiefe: 0.97 },
    'gehege-3': { x: 115, y: 756, tiefe: 1.06 },
    'gehege-4': { x: 372, y: 760, tiefe: 1.06 },
    haendler: { x: 760, y: 712, h: 180 },
    'schaufenster-1': { x: 850, y: 598, h: 52 },
    'schaufenster-2': { x: 935, y: 598, h: 52 },
    'schaufenster-3': { x: 1010, y: 598, h: 52 },
    'schaufenster-4': { x: 900, y: 548, h: 40 },
    'bewerber-1': { x: 1185, y: 655, h: 166 },
    'bewerber-2': { x: 1265, y: 650, h: 165 },
    'bewerber-3': { x: 1345, y: 652, h: 165 },
    'bewerber-4': { x: 1430, y: 658, h: 167 },
    'bewerber-5': { x: 1500, y: 700, h: 175 },
    'plakat-1': { x: 1612, y: 562, b: 64, h: 82 },
    'plakat-2': { x: 1685, y: 562, b: 64, h: 82 },
    'plakat-3': { x: 1758, y: 562, b: 64, h: 82 },
    'plakat-4': { x: 1650, y: 650, b: 64, h: 76 },
  },
  masken: [
    [[0, 710], [505, 703], [505, 742], [0, 750]],
    [[0, 770], [505, 766], [505, 806], [0, 812]],
    [[18, 700], [52, 700], [52, 840], [18, 840]],
    [[280, 700], [312, 700], [312, 838], [280, 838]],
    [[476, 690], [510, 690], [510, 835], [476, 835]],
    [[505, 690], [688, 588], [690, 625], [505, 735]],
    [[505, 760], [688, 650], [690, 680], [505, 790]],
  ],
  flaechen: {
    drachenhaendler: [[160, 150], [735, 150], [735, 600], [690, 600], [505, 700], [0, 705], [0, 625], [160, 610]],
    feinmechaniker: [[735, 170], [1125, 170], [1125, 640], [735, 640]],
    gesindeboerse: [[1125, 80], [1545, 80], [1545, 662], [1125, 662]],
    anschlagbrett: [[1548, 448], [1822, 448], [1822, 705], [1548, 705]],
    verbandshaus: [[1810, 100], [2400, 100], [2400, 668], [1810, 668]],
    weg: [[600, 900], [700, 820], [1900, 820], [2000, 900]],
  },
};
