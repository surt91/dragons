/**
 * Stall: drei Ausbaustufen (Holzstall 3, Fachwerkstall 5, Steinstall 8 Boxen).
 *
 * Bilder aus dem Spike: Stufe 1 und 2 zeigen je drei Boxen, Stufe 3 ein Panorama mit fünf. Bis der Asset-Agent breitere
 * Bilder liefert, setzen sich Stufe 2 und 3 als Panorama aus Ausschnitten desselben Bildes zusammen (Platzhalter).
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

export const STALL_2: Variante = {
  id: 'stall-2',
  hintergrund: {
    standard: [
      { bild: 'stall/stall-2', ausschnitt: [0, 0, 1490, 900] },
      { bild: 'stall/stall-2', ausschnitt: [540, 0, 1600, 900] },
    ],
  },
  breite: 2550,
  weltmassstab: 0.78,
  licht: { art: 'warm', x: 0.1, y: 0 },
  platzhalter: 'Fachwerkstall: Panorama mit 5 Boxen aus dem 3-Boxen-Bild zusammengesetzt',
  anker: {
    'box-1': { x: 322, y: 672 },
    'fressen-1': { x: 419, y: 794 },
    'trog-1': { x: 452, y: 802, b: 150 },
    'schild-1': { x: 322, y: 168 },
    'box-2': { x: 808, y: 672 },
    'fressen-2': { x: 905, y: 794 },
    'trog-2': { x: 938, y: 802, b: 150 },
    'schild-2': { x: 808, y: 168 },
    'box-3': { x: 1281, y: 672 },
    'fressen-3': { x: 1378, y: 794 },
    'trog-3': { x: 1411, y: 802, b: 150 },
    'schild-3': { x: 1281, y: 168 },
    'box-4': { x: 1758, y: 672 },
    'fressen-4': { x: 1855, y: 794 },
    'trog-4': { x: 1888, y: 802, b: 150 },
    'schild-4': { x: 1758, y: 168 },
    'box-5': { x: 2231, y: 672 },
    'fressen-5': { x: 2328, y: 794 },
    'trog-5': { x: 2361, y: 802, b: 150 },
    'schild-5': { x: 2231, y: 168 },
    'not-1': { x: 230, y: 884, b: 260, h: 70 },
    'not-2': { x: 1000, y: 888, b: 260, h: 70 },
    'not-3': { x: 1700, y: 888, b: 260, h: 70 },
    tafel: { x: 569, y: 372, b: 130, h: 104 },
    'person-1': { x: 70, y: 895, h: 380 },
    'person-2': { x: 2480, y: 895, h: 380 },
  },
  masken: [
    [[52, 32], [118, 32], [118, 455], [132, 455], [132, 722], [52, 722], [52, 455], [52, 455]],
    [[540, 32], [598, 32], [598, 450], [632, 450], [632, 724], [522, 724], [522, 450], [540, 450]],
    [[1000, 32], [1052, 32], [1052, 450], [1072, 450], [1072, 724], [985, 724], [985, 450], [1000, 450]],
    [[1490, 32], [1548, 32], [1548, 450], [1582, 450], [1582, 724], [1490, 724], [1490, 450], [1490, 450]],
    [[1950, 32], [2002, 32], [2002, 450], [2022, 450], [2022, 724], [1935, 724], [1935, 450], [1950, 450]],
    [[2440, 32], [2502, 32], [2502, 455], [2502, 455], [2502, 724], [2440, 724], [2440, 455], [2440, 455]],
  ],
  flaechen: {
    ausgang: [[0, 872], [2550, 872], [2550, 900], [0, 900]],
  },
};

export const STALL_3: Variante = {
  id: 'stall-3',
  hintergrund: {
    standard: [
      { bild: 'stall/stall-3', ausschnitt: [0, 0, 1936, 900] },
      { bild: 'stall/stall-3', ausschnitt: [541, 0, 2607, 900] },
    ],
  },
  breite: 4002,
  // Das Spike-Bild malt kleiner als Stufe 1 und 2 (schmale Boxen); das neue Bild soll 0,78 einhalten.
  weltmassstab: 0.56,
  licht: { art: 'warm', x: 0.1, y: 0 },
  platzhalter: 'Steinstall: Panorama mit 8 Boxen aus dem 5-Boxen-Bild zusammengesetzt',
  anker: {
    'box-1': { x: 372, y: 714 },
    'fressen-1': { x: 454, y: 800 },
    'trog-1': { x: 480, y: 808, b: 120 },
    'schild-1': { x: 372, y: 250 },
    'box-2': { x: 860, y: 714 },
    'fressen-2': { x: 942, y: 800 },
    'trog-2': { x: 968, y: 808, b: 120 },
    'schild-2': { x: 860, y: 250 },
    'box-3': { x: 1303, y: 714 },
    'fressen-3': { x: 1385, y: 800 },
    'trog-3': { x: 1411, y: 808, b: 120 },
    'schild-3': { x: 1303, y: 250 },
    'box-4': { x: 1747, y: 714 },
    'fressen-4': { x: 1829, y: 800 },
    'trog-4': { x: 1855, y: 808, b: 120 },
    'schild-4': { x: 1747, y: 250 },
    'box-5': { x: 2255, y: 714 },
    'fressen-5': { x: 2337, y: 800 },
    'trog-5': { x: 2363, y: 808, b: 120 },
    'schild-5': { x: 2255, y: 250 },
    'box-6': { x: 2698, y: 714 },
    'fressen-6': { x: 2780, y: 800 },
    'trog-6': { x: 2806, y: 808, b: 120 },
    'schild-6': { x: 2698, y: 250 },
    'box-7': { x: 3142, y: 714 },
    'fressen-7': { x: 3224, y: 800 },
    'trog-7': { x: 3250, y: 808, b: 120 },
    'schild-7': { x: 3142, y: 250 },
    'box-8': { x: 3601, y: 714 },
    'fressen-8': { x: 3683, y: 800 },
    'trog-8': { x: 3709, y: 808, b: 120 },
    'schild-8': { x: 3601, y: 250 },
    'not-1': { x: 300, y: 884, b: 260, h: 70 },
    'not-2': { x: 1100, y: 888, b: 260, h: 70 },
    'not-3': { x: 2000, y: 888, b: 260, h: 70 },
    tafel: { x: 597, y: 420, b: 110, h: 88 },
    'person-1': { x: 70, y: 895, h: 300 },
    'person-2': { x: 3930, y: 895, h: 300 },
  },
  masken: [
    [[52, 258], [196, 258], [196, 482], [262, 482], [262, 752], [52, 752], [52, 482], [52, 482]],
    [[541, 258], [652, 258], [652, 482], [718, 482], [718, 752], [506, 752], [506, 482], [541, 482]],
    [[1010, 258], [1121, 258], [1121, 482], [1155, 482], [1155, 752], [976, 752], [976, 482], [1010, 482]],
    [[1466, 258], [1577, 258], [1577, 482], [1604, 482], [1604, 752], [1426, 752], [1426, 482], [1466, 482]],
    [[1936, 258], [2047, 258], [2047, 482], [2113, 482], [2113, 752], [1936, 752], [1936, 482], [1936, 482]],
    [[2405, 258], [2516, 258], [2516, 482], [2550, 482], [2550, 752], [2371, 752], [2371, 482], [2405, 482]],
    [[2861, 258], [2972, 258], [2972, 482], [2999, 482], [2999, 752], [2821, 752], [2821, 482], [2861, 482]],
    [[3331, 258], [3435, 258], [3435, 482], [3469, 482], [3469, 752], [3257, 752], [3257, 482], [3331, 482]],
    [[3787, 258], [3930, 258], [3930, 482], [3827, 482], [3827, 752], [3707, 752], [3707, 482], [3787, 482]],
  ],
  flaechen: {
    ausgang: [[0, 872], [4002, 872], [4002, 900], [0, 900]],
  },
};

export const STALL_VARIANTEN: readonly Variante[] = [STALL_1, STALL_2, STALL_3];
