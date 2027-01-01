/**
 * Stadt mit Markt als Panorama (2607 px, scrollt; werkzeuge/raeume): Drachenhändler mit Gehege, Feinmechaniker mit
 * Schaufenster, Stellenbörse (überdachte Bank mit Bewerbern), Anschlagbrett, Verbandshaus, Krämerladen ganz rechts.
 *
 * Anker: `haendler`, `schaufenster-i` (Geräte hinter Glas), `bewerber-i`, `plakat-i` (vier gemalte Aushänge am
 * Anschlagbrett für die nächsten Veranstaltungen; das Brett ist im Hintergrund leer gemalt), `kraemer`.
 * Flächen: `drachenhaendler` (Scheune), `gehege` (beide führen in den Händlerhof mit den angebotenen Drachen),
 * `feinmechaniker`, `gesindeboerse`, `anschlagbrett`, `verbandshaus`, `kraemer`, `weg` (zurück zum Gestüt). Das Gehege bleibt auf der Übersicht leer:
 * Winzige Drachen zeigt die Stadt nicht (raumansichten.md, „Darstellung der Drachen im Raum“).
 *
 * Abschnitt Drachenhändler (x 0–745) in Drachenmaß neu aufgebaut (2026-11-13, `layout.STADT_HAENDLER`,
 * `werkzeuge/raeume/stadt_haendler.py`), der Rest umgezeichnet (Fassung c). Gemessen an der Scheune (Fuß y 600,
 * ≈ 89 px/m): Toröffnung 366 × 405 px ≈ 4,1 × 4,6 m, Wand bis zur Traufe ≈ 5,1 m; Gehegezaun vorn ≈ 2 m.
 *
 * Weltmaßstab 0,33 statt 0,42 der Platzhalter-Skizze: Gemessen an der Bank der Stellenbörse (1,8 m = 170 px) und am
 * Anschlagbrett zeigt das Panorama den ganzen Platz aus größerer Entfernung; Menschen stehen ≈ 165 px hoch.
 */
import { gibtBild } from '../bilder.ts';
import type { Jahreszeit } from '@drachen/kern';
import type { Anker, Variante } from '../typen.ts';

/** Vier Aushänge, einer je Disziplin, zwischen den Pfosten des Bretts; `links` ist die Innenkante des linken Pfostens. */
function plakate(links: number): Record<string, Anker> {
  return Object.fromEntries([602, 597, 604, 599].map((y, i) => [`plakat-${i + 1}`, { x: links + 28 + i * 53, y, h: 92 }]));
}

const STADT: Variante = {
  id: 'stadt',
  hintergrund: {
    standard: 'stadt/stadt',
    ...(gibtBild('stadt/stadt-herbst') ? { herbst: 'stadt/stadt-herbst' } : {}),
    ...(gibtBild('stadt/stadt-winter') ? { winter: 'stadt/stadt-winter' } : {}),
  },
  breite: 3163,
  weltmassstab: 0.33,
  licht: { art: 'tag', x: 0.05, y: 0 },
  anker: {
    haendler: { x: 760, y: 712, h: 180 },
    // alle vier auf dem Boden des Schaufensters (x 813–1021): Die Regalbretter dahinter sind für ein Gerät zu niedrig
    'schaufenster-1': { x: 837, y: 598, h: 46 },
    'schaufenster-2': { x: 889, y: 598, h: 46 },
    'schaufenster-3': { x: 942, y: 598, h: 46 },
    'schaufenster-4': { x: 990, y: 598, h: 46 },
    'bewerber-1': { x: 1185, y: 655, h: 166 },
    'bewerber-2': { x: 1265, y: 650, h: 165 },
    'bewerber-3': { x: 1345, y: 652, h: 165 },
    'bewerber-4': { x: 1430, y: 658, h: 167 },
    'bewerber-5': { x: 1500, y: 700, h: 175 },
    ...plakate(1575),
    kraemer: { x: 2520, y: 700, h: 176 },
  },
  masken: [],
  // gemalte Stücke vor den Häusern, an denen Figuren stehen (am Bild gemessen, test/raum-belegt.test.ts)
  belegt: {
    bank: [[1210, 556], [1375, 556], [1375, 621], [1210, 621]],
    blumentopf: [[1025, 590], [1060, 590], [1060, 643], [1025, 643]],
    anschlagbrett: [[1540, 455], [1810, 455], [1810, 712], [1540, 712]],
  },
  flaechen: {
    drachenhaendler: [[10, 0], [720, 0], [720, 600], [10, 600]],
    gehege: [[0, 600], [705, 600], [705, 640], [495, 838], [0, 840]],
    feinmechaniker: [[735, 170], [1125, 170], [1125, 640], [735, 640]],
    gesindeboerse: [[1125, 80], [1545, 80], [1545, 662], [1125, 662]],
    anschlagbrett: [[1548, 448], [1822, 448], [1822, 705], [1548, 705]],
    verbandshaus: [[1810, 100], [2400, 100], [2400, 668], [1810, 668]],
    kraemer: [[2400, 240], [2710, 240], [2710, 668], [2400, 668]],
    atelier: [[2715, 220], [3125, 220], [3125, 675], [2715, 675]],
    weg: [[600, 900], [700, 820], [2500, 820], [2600, 900]],
  },
};

/** Im Herbst- und im Winterbild steht das Anschlagbrett etwas weiter links als im Grundbild; die Aushänge rücken mit. */
export const STADT_VARIANTEN = {
  fruehling: STADT,
  sommer: STADT,
  herbst: gibtBild('stadt/stadt-herbst') ? { ...STADT, id: 'stadt-herbst', anker: { ...STADT.anker, ...plakate(1566) } } : STADT,
  winter: gibtBild('stadt/stadt-winter') ? { ...STADT, id: 'stadt-winter', anker: { ...STADT.anker, ...plakate(1564) } } : STADT,
} as const satisfies Readonly<Record<Jahreszeit, Variante>>;
