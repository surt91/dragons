/**
 * Stadt mit Markt als Panorama (2607 px, scrollt; werkzeuge/raeume): Drachenhändler mit Gehege, Feinmechaniker mit
 * Schaufenster, Gesindebörse (überdachte Bank mit Bewerbern), Anschlagbrett, Verbandshaus.
 *
 * Anker: `haendler`, `schaufenster-i` (Geräte hinter Glas), `bewerber-i`, `plakat-i` (drei gemalte Aushänge am
 * Anschlagbrett für die nächsten Veranstaltungen; das Brett ist im Hintergrund leer gemalt).
 * Flächen: `drachenhaendler` (Scheune), `gehege` (beide führen in den Händlerhof mit den angebotenen Drachen),
 * `feinmechaniker`, `gesindeboerse`, `anschlagbrett`, `weg` (zurück zum Gestüt). Das Gehege bleibt auf der Übersicht leer:
 * Winzige Drachen zeigt die Stadt nicht (raumansichten.md, „Darstellung der Drachen im Raum“).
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
    'plakat-1': { x: 1614, y: 604, h: 104 },
    'plakat-2': { x: 1685, y: 598, h: 104 },
    'plakat-3': { x: 1756, y: 606, h: 104 },
  },
  masken: [],
  flaechen: {
    drachenhaendler: [[160, 150], [735, 150], [735, 590], [690, 590], [160, 610]],
    gehege: [[0, 625], [160, 610], [690, 590], [690, 640], [505, 845], [0, 850]],
    feinmechaniker: [[735, 170], [1125, 170], [1125, 640], [735, 640]],
    gesindeboerse: [[1125, 80], [1545, 80], [1545, 662], [1125, 662]],
    anschlagbrett: [[1548, 448], [1822, 448], [1822, 705], [1548, 705]],
    verbandshaus: [[1810, 100], [2400, 100], [2400, 668], [1810, 668]],
    weg: [[600, 900], [700, 820], [1900, 820], [2000, 900]],
  },
};
