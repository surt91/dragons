/**
 * Stall: drei Ausbaustufen (Holzstall 3, Fachwerkstall 5, Steinstall 8 Boxen) als Panoramen.
 *
 * Die Drachen sind die Hauptdarsteller (raumansichten.md, „Darstellung der Drachen im Raum“): Jede Box ist so breit,
 * dass der größte Drache darin Platz hat (Öffnung ≈ 630–700 px bei einem Funkendrachen von ≈ 500 px, Raumklasse
 * `nah` in drachenmassstab.ts); mehr Boxen ergeben ein längeres Panorama. Gemalt in werkzeuge/raeume aus
 * Blockout-Skizzen (werkzeuge/raeume/layout.py, skizzen.py) mit dem bisherigen Stil je Stufe: Holz, Fachwerk, Stein
 * mit Bannern. Menschen und Architektur bleiben im Weltmaßstab 0,78.
 *
 * Anker je Box i: `box-i` (Drache, waagrecht mittig in der Box; `b` = nutzbare Breite der Öffnung, in der der Drache
 * bleibt), `trog-i` (vorn rechts auf der Kante der Box), `fressen-i` (Auge des fressenden Drachen über dem Trog, hinter
 * ihm), `schild-i` (Namensschild am Balken über der Box, unterhalb des Raumtitels); dazu `not-i` (Notunterbringung im
 * Gang vor den Pfosten; das Warnschild hängt am ersten Pfosten), `tafel` (gemalte Schiefertafel an der Stirnwand) und
 * `person-i` (Stallbursche, Coaches).
 * Masken: Pfosten bzw. Pfeiler samt aufgeklappter Halbtüren vor den Drachen. Flächen: `ausgang`.
 */
import type { Anker, Polygon, Variante } from '../typen.ts';

interface StallMasse {
  readonly id: string;
  readonly breite: number;
  /** Nutzbare Öffnung je Box [x0, x1]. */
  readonly boxen: readonly (readonly [number, number])[];
  /** Fußlinie der Drachen in der Box, Vorderkante (Trog) und Höhe der Namensschilder. */
  readonly boden: number;
  readonly vorn: number;
  readonly schild: number;
  readonly masken: readonly Polygon[];
  readonly not: readonly number[];
  readonly tafel: Anker;
  readonly personen: readonly [number, number];
}

/** Pfosten bzw. Pfeiler (oben schmal) mit Halbtüren (unten breiter) als Prioritätsmaske. */
export function pfosten(mitte: number, halb: number, oben: number, tuer: number, tuerHalb: number, unten: number): Polygon {
  return [
    [mitte - halb, oben], [mitte + halb, oben], [mitte + halb, tuer], [mitte + tuerHalb, tuer], [mitte + tuerHalb, unten],
    [mitte - tuerHalb, unten], [mitte - tuerHalb, tuer], [mitte - halb, tuer],
  ];
}

function stall(m: StallMasse): Variante {
  const anker: Record<string, Anker> = {};
  m.boxen.forEach(([x0, x1], i) => {
    const n = i + 1;
    const mitte = Math.round((x0 + x1) / 2);
    anker[`box-${n}`] = { x: mitte, y: m.boden, b: x1 - x0 };
    anker[`trog-${n}`] = { x: x1 - 135, y: m.vorn, b: 200 };
    anker[`fressen-${n}`] = { x: x1 - 135, y: m.vorn - 34 };
    anker[`schild-${n}`] = { x: mitte, y: m.schild };
  });
  m.not.forEach((x, i) => (anker[`not-${i + 1}`] = { x, y: 884, b: 300, h: 80 }));
  anker['tafel'] = m.tafel;
  anker['person-1'] = { x: m.personen[0], y: 893, h: 390 };
  anker['person-2'] = { x: m.personen[1], y: 893, h: 390 };
  return {
    id: m.id,
    hintergrund: { standard: `stall/${m.id}` },
    breite: m.breite,
    weltmassstab: 0.78,
    drachen: 'nah',
    licht: { art: 'warm', x: 0.1, y: 0 },
    anker,
    masken: m.masken,
    flaechen: { ausgang: [[0, 872], [m.breite, 872], [m.breite, 900], [0, 900]] },
  };
}

/** Holzstall, 3 Boxen: rohe Bretter, Pfosten mit schmalen Halbtüren, Putz an den Stirnwänden, Heu rechts. */
export const STALL_1: Variante = stall({
  id: 'stall-1', breite: 2933,
  boxen: [[352, 1012], [1150, 1751], [1928, 2600]],
  boden: 690, vorn: 748, schild: 92,
  masken: [
    [[252, 120], [318, 120], [318, 478], [355, 478], [355, 738], [252, 738]],
    [[1048, 120], [1110, 120], [1110, 465], [1150, 465], [1150, 740], [1012, 740], [1012, 470], [1048, 470]],
    [[1820, 120], [1895, 120], [1895, 465], [1928, 465], [1928, 738], [1751, 738], [1751, 465], [1820, 465]],
    [[2618, 120], [2698, 120], [2698, 740], [2600, 740], [2600, 478], [2618, 478]],
  ],
  not: [1080, 1858, 560],
  tafel: { x: 128, y: 452, h: 236 },
  personen: [118, 2840],
});

/** Fachwerkstall, 5 Boxen: Eichenpfosten, weiße Gefache, Laternen, Halbtüren an den Pfosten. */
const PFOSTEN_2 = [290, 1072, 1858, 2649, 3440, 4221] as const;
export const STALL_2: Variante = stall({
  id: 'stall-2', breite: 4516,
  boxen: PFOSTEN_2.slice(0, -1).map((p, i) => [p + 62, PFOSTEN_2[i + 1]! - 62] as const),
  boden: 682, vorn: 738, schild: 128,
  masken: PFOSTEN_2.map((p) => pfosten(p, 42, 0, 386, 80, 738)),
  not: [1072, 2649, 1858],
  tafel: { x: 152, y: 448, h: 236 },
  personen: [110, 4410],
});

/**
 * Steinstall, 8 Boxen unter flachen Bögen mit Bannern an den Pfeilern, offen ohne Türen (die Türen der ersten Fassung
 * ragten weit in die Boxen). Zusammengesetzt aus zweimal derselben gemalten Hälfte mit vier Boxen, Naht in der Mitte des
 * fünften Pfeilers (werkzeuge/raeume/aufbereiten.py, NAEHTE).
 */
const OEFFNUNGEN_3: readonly (readonly [number, number])[] = [
  [362, 1028], [1159, 1808], [1916, 2576], [2707, 3369],
  [3526, 4192], [4323, 4972], [5080, 5740], [5871, 6533],
];
export const STALL_3: Variante = stall({
  id: 'stall-3', breite: 6888,
  boxen: OEFFNUNGEN_3.map(([a, b]) => [a + 8, b - 8] as const),
  boden: 685, vorn: 736, schild: 100,
  masken: [[230, 362], ...OEFFNUNGEN_3.slice(0, -1).map(([, b], i) => [b, OEFFNUNGEN_3[i + 1]![0]] as const), [6533, 6660]]
    .map(([a, b]) => [[a - 4, 250], [b + 4, 250], [b + 4, 735], [a - 4, 735]] as Polygon),
  not: [1093, 2641, 4257],
  tafel: { x: 122, y: 452, h: 236 },
  personen: [110, 6790],
});

export const STALL_VARIANTEN: readonly Variante[] = [STALL_1, STALL_2, STALL_3];
