/**
 * Stadt mit Markt: Drachenhändler (Gehege), Feinmechaniker (Schaufenster), Gesindebörse (Bank mit Bewerbern),
 * Anschlagbrett (Plakate der Wettbewerbe). Noch eine Platzhalter-Skizze (werkzeuge/platzhalter.py).
 *
 * Anker: `gehege-i` (Drachen im Angebot), `haendler`, `schaufenster-i` (Geräte), `bewerber-i`, `plakat-i`.
 * Flächen: `drachenhaendler`, `feinmechaniker`, `gesindeboerse`, `anschlagbrett`, `weg` (zurück zum Gestüt).
 * Masken: die vorderen Latten und Pfosten des Geheges liegen vor den Drachen.
 */
import { istPlatzhalter } from '../bilder.ts';
import type { Variante } from '../typen.ts';

export const STADT: Variante = {
  id: 'stadt',
  hintergrund: { standard: 'stadt/stadt' },
  breite: 1600,
  weltmassstab: 0.42,
  licht: { art: 'tag', x: 0.3, y: 0 },
  platzhalter: istPlatzhalter('stadt/stadt') ? 'Stadt und Markt: Platzhalter-Skizze' : undefined,
  anker: {
    'gehege-1': { x: 170, y: 718 },
    'gehege-2': { x: 465, y: 718 },
    'gehege-3': { x: 320, y: 690, tiefe: 0.95 },
    'gehege-4': { x: 560, y: 686, tiefe: 0.95 },
    haendler: { x: 540, y: 610, h: 225 },
    'schaufenster-1': { x: 690, y: 514, h: 92 },
    'schaufenster-2': { x: 755, y: 514, h: 92 },
    'schaufenster-3': { x: 815, y: 514, h: 92 },
    'schaufenster-4': { x: 870, y: 514, h: 92 },
    'bewerber-1': { x: 975, y: 722, h: 205 },
    'bewerber-2': { x: 1040, y: 726, h: 210 },
    'bewerber-3': { x: 1105, y: 722, h: 205 },
    'bewerber-4': { x: 1170, y: 726, h: 210 },
    'bewerber-5': { x: 1230, y: 760, h: 215 },
    'plakat-1': { x: 1340, y: 448, b: 104, h: 96 },
    'plakat-2': { x: 1460, y: 448, b: 104, h: 96 },
    'plakat-3': { x: 1340, y: 552, b: 104, h: 96 },
    'plakat-4': { x: 1460, y: 552, b: 104, h: 96 },
  },
  masken: [
    // vordere Latten und Pfosten des Geheges (die Drachen stehen mit den Füßen knapp dahinter)
    [[40, 715], [600, 715], [600, 725], [40, 725]],
    [[40, 755], [600, 755], [600, 765], [40, 765]],
    [[34, 700], [46, 700], [46, 790], [34, 790]],
    [[314, 712], [326, 712], [326, 788], [314, 788]],
    [[594, 700], [606, 700], [606, 790], [594, 790]],
  ],
  flaechen: {
    drachenhaendler: [[40, 470], [290, 320], [540, 470], [540, 560], [40, 560]],
    feinmechaniker: [[620, 230], [920, 230], [920, 590], [620, 590]],
    gesindeboerse: [[940, 250], [1190, 250], [1190, 590], [940, 590]],
    anschlagbrett: [[1270, 330], [1530, 330], [1530, 712], [1270, 712]],
    weg: [[640, 900], [700, 760], [900, 760], [960, 900]],
  },
};
