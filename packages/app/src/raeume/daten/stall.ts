/**
 * Stall: drei Ausbaustufen (Holzstall 3, Fachwerkstall 5, Steinstall 8 Boxen).
 *
 * Holzstall aus dem Spike (3 Boxen); Fachwerkstall (5) und Steinstall (8) als Panoramen aus werkzeuge/raeume, alle im
 * Weltmaßstab 0,78.
 *
 * Anker je Box i: `box-i` (Drache, waagrecht mittig in der Box), `fressen-i` (beim Fressen: Lage des Auges über dem Trog),
 * `trog-i`, `schild-i` (Namensschild); dazu `not-i` (Notunterbringung im Gang), `tafel` (Wochenprogramm) und
 * `person-i` (Stallbursche, Coaches). Flächen: `ausgang`.
 */
import type { Variante } from '../typen.ts';

export const STALL_1: Variante = {
  id: 'stall-1',
  hintergrund: { standard: 'stall/stall-1' },
  breite: 1600,
  weltmassstab: 0.78,
  licht: { art: 'warm', x: 0.15, y: 0 },
  anker: {
    'box-1': { x: 325, y: 668 },
    'fressen-1': { x: 422, y: 790 },
    'trog-1': { x: 455, y: 798, b: 150 },
    'schild-1': { x: 325, y: 168 },
    'box-2': { x: 792, y: 668 },
    'fressen-2': { x: 889, y: 790 },
    'trog-2': { x: 922, y: 798, b: 150 },
    'schild-2': { x: 792, y: 168 },
    'box-3': { x: 1280, y: 668 },
    'fressen-3': { x: 1377, y: 790 },
    'trog-3': { x: 1410, y: 798, b: 150 },
    'schild-3': { x: 1280, y: 168 },
    'not-1': { x: 230, y: 880, b: 260, h: 70 },
    'not-2': { x: 700, y: 885, b: 260, h: 70 },
    'not-3': { x: 1170, y: 885, b: 260, h: 70 },
    tafel: { x: 565, y: 372, b: 130, h: 104 },
    'person-1': { x: 70, y: 895, h: 380 },
    'person-2': { x: 1530, y: 895, h: 380 },
  },
  masken: [
    [[42, 100], [102, 100], [102, 452], [124, 452], [124, 708], [42, 708], [42, 452], [42, 452]],
    [[538, 104], [592, 104], [592, 448], [632, 448], [632, 708], [514, 708], [514, 448], [538, 448]],
    [[1003, 104], [1052, 104], [1052, 446], [1072, 446], [1072, 708], [978, 708], [978, 446], [1003, 446]],
    [[1514, 100], [1562, 100], [1562, 454], [1562, 454], [1562, 708], [1490, 708], [1490, 454], [1514, 454]],
  ],
  flaechen: {
    ausgang: [[0, 872], [1600, 872], [1600, 900], [0, 900]],
  },
};

/**
 * Fachwerkstall, 5 Boxen (werkzeuge/raeume: Rückbau des Prachtstall-Panoramas, auf 0,78 vergrößert – Boxöffnung
 * wie im Holzstall). Masken: Hauptpfosten samt halb offener Boxentüren.
 */
export const STALL_2: Variante = {
  id: 'stall-2',
  hintergrund: { standard: 'stall/stall-2' },
  breite: 2748,
  weltmassstab: 0.78,
  licht: { art: 'warm', x: 0.1, y: 0 },
  anker: {
    'box-1': { x: 382, y: 725 },
    'fressen-1': { x: 475, y: 843 },
    'trog-1': { x: 508, y: 851, b: 160 },
    'schild-1': { x: 382, y: 138 },
    'box-2': { x: 883, y: 725 },
    'fressen-2': { x: 977, y: 843 },
    'trog-2': { x: 1010, y: 851, b: 160 },
    'schild-2': { x: 883, y: 138 },
    'box-3': { x: 1370, y: 725 },
    'fressen-3': { x: 1464, y: 843 },
    'trog-3': { x: 1497, y: 851, b: 160 },
    'schild-3': { x: 1370, y: 138 },
    'box-4': { x: 1857, y: 725 },
    'fressen-4': { x: 1951, y: 843 },
    'trog-4': { x: 1984, y: 851, b: 160 },
    'schild-4': { x: 1857, y: 138 },
    'box-5': { x: 2356, y: 725 },
    'fressen-5': { x: 2449, y: 843 },
    'trog-5': { x: 2482, y: 851, b: 160 },
    'schild-5': { x: 2356, y: 138 },
    'not-1': { x: 738, y: 885, b: 260, h: 70 },
    'not-2': { x: 1244, y: 885, b: 260, h: 70 },
    'not-3': { x: 1739, y: 885, b: 260, h: 70 },
    tafel: { x: 2691, y: 424, b: 100, h: 80 },
    'person-1': { x: 63, y: 896, h: 380 },
    'person-2': { x: 2698, y: 896, h: 380 },
  },
  masken: [
    [[100, 3], [174, 3], [174, 466], [287, 466], [287, 795], [100, 795], [100, 466], [100, 466]],
    [[601, 3], [669, 3], [669, 466], [761, 466], [761, 795], [546, 795], [546, 466], [601, 466]],
    [[1091, 3], [1159, 3], [1159, 466], [1225, 466], [1225, 795], [1038, 795], [1038, 466], [1091, 466]],
    [[1576, 3], [1644, 3], [1644, 466], [1693, 466], [1693, 795], [1520, 795], [1520, 466], [1576, 466]],
    [[2066, 3], [2134, 3], [2134, 466], [2192, 466], [2192, 795], [1967, 795], [1967, 466], [2066, 466]],
    [[2572, 3], [2635, 3], [2635, 466], [2635, 466], [2635, 795], [2447, 795], [2447, 466], [2572, 466]],
  ],
  flaechen: {
    ausgang: [[0, 872], [2748, 872], [2748, 900], [0, 900]],
  },
};

/**
 * Steinstall, 8 Boxen unter Rundbögen (werkzeuge/raeume: aus einer Blockout-Skizze, auf 0,78 vergrößert). Die
 * Boxen sind schmaler als ein Glutdrache; Kopf und Schwanz verschwinden hinter Pfeilern und Türflügeln (Masken).
 */
export const STALL_3: Variante = {
  id: 'stall-3',
  hintergrund: { standard: 'stall/stall-3' },
  breite: 3809,
  weltmassstab: 0.78,
  licht: { art: 'warm', x: 0.1, y: 0 },
  anker: {
    'box-1': { x: 247, y: 672 },
    'fressen-1': { x: 326, y: 804 },
    'trog-1': { x: 359, y: 812, b: 155 },
    'schild-1': { x: 247, y: 45 },
    'box-2': { x: 722, y: 672 },
    'fressen-2': { x: 801, y: 804 },
    'trog-2': { x: 834, y: 812, b: 155 },
    'schild-2': { x: 722, y: 45 },
    'box-3': { x: 1199, y: 672 },
    'fressen-3': { x: 1278, y: 804 },
    'trog-3': { x: 1311, y: 812, b: 155 },
    'schild-3': { x: 1199, y: 45 },
    'box-4': { x: 1674, y: 672 },
    'fressen-4': { x: 1754, y: 804 },
    'trog-4': { x: 1787, y: 812, b: 155 },
    'schild-4': { x: 1674, y: 45 },
    'box-5': { x: 2150, y: 672 },
    'fressen-5': { x: 2229, y: 804 },
    'trog-5': { x: 2262, y: 812, b: 155 },
    'schild-5': { x: 2150, y: 45 },
    'box-6': { x: 2627, y: 672 },
    'fressen-6': { x: 2706, y: 804 },
    'trog-6': { x: 2739, y: 812, b: 155 },
    'schild-6': { x: 2627, y: 45 },
    'box-7': { x: 3102, y: 672 },
    'fressen-7': { x: 3181, y: 804 },
    'trog-7': { x: 3214, y: 812, b: 155 },
    'schild-7': { x: 3102, y: 45 },
    'box-8': { x: 3578, y: 672 },
    'fressen-8': { x: 3657, y: 804 },
    'trog-8': { x: 3690, y: 812, b: 155 },
    'schild-8': { x: 3578, y: 45 },
    'not-1': { x: 708, y: 884, b: 260, h: 70 },
    'not-2': { x: 1664, y: 884, b: 260, h: 70 },
    'not-3': { x: 2620, y: 884, b: 260, h: 70 },
    tafel: { x: 960, y: 611, b: 100, h: 80 },
    'person-1': { x: 71, y: 894, h: 380 },
    'person-2': { x: 3741, y: 894, h: 380 },
  },
  masken: [
    [[0, 216], [97, 216], [97, 479], [164, 479], [164, 731], [0, 731], [0, 479], [0, 479]],
    [[399, 216], [572, 216], [572, 479], [640, 479], [640, 731], [345, 731], [345, 479], [399, 479]],
    [[876, 216], [1049, 216], [1049, 479], [1116, 479], [1116, 731], [821, 731], [821, 479], [876, 479]],
    [[1351, 216], [1525, 216], [1525, 479], [1592, 479], [1592, 731], [1297, 731], [1297, 479], [1351, 479]],
    [[1828, 216], [2001, 216], [2001, 479], [2069, 479], [2069, 731], [1774, 731], [1774, 479], [1828, 479]],
    [[2303, 216], [2477, 216], [2477, 479], [2544, 479], [2544, 731], [2249, 731], [2249, 479], [2303, 479]],
    [[2779, 216], [2952, 216], [2952, 479], [3020, 479], [3020, 731], [2725, 731], [2725, 479], [2779, 479]],
    [[3256, 216], [3429, 216], [3429, 479], [3496, 479], [3496, 731], [3201, 731], [3201, 479], [3256, 479]],
    [[3731, 216], [3809, 216], [3809, 479], [3809, 479], [3809, 731], [3677, 731], [3677, 479], [3731, 479]],
  ],
  flaechen: {
    ausgang: [[0, 872], [3809, 872], [3809, 900], [0, 900]],
  },
};

export const STALL_VARIANTEN: readonly Variante[] = [STALL_1, STALL_2, STALL_3];
