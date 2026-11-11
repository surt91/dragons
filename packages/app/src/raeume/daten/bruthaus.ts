/**
 * Bruthaus: Brutschuppen (2 Nester), Bruthaus (4), Brutgewölbe (6). Gemalt in werkzeuge/raeume mit den Platzhalter-
 * Skizzen (werkzeuge/platzhalter.py) als Blockout – Aufbau und Anker der Skizzen gelten deshalb weiter.
 * Nester: Sprite `requisiten/nest-hinten`/`-vorn` (Mulde von oben, angezeigt ≈ 170 × 156 px), so gesetzt, dass
 * sie Feuerbecken, Eierkiste und Pult nicht verdecken.
 *
 * Anker: `nest-i` (Mitte der Nest-Unterkante; das Ei liegt in der Mulde), `lager-i` (ungebrütete Eier auf der
 * Eierkiste), `feuer` (Flammen im Feuerbecken), `thermometer`, `schierlampe` (auf dem Wandbord), `kinderstube`
 * (Schild an der rechten Wand, bis die Kinderstube gemalt ist), `kinderstube-1`, `kinderstube-2` (Jungtiere rechts,
 * mit Tiefe kleiner; so viele Plätze wie im Kern: der zweite nur im Brutgewölbe).
 * Flächen: `paarungsbuch` (Pult), `eierkiste`, `feuerbecken`, `ausgang`.
 * Maske je Stufe: das Pult (Jungtiere der Kinderstube, die so groß geworden sind, dass sie ans Pult reichen, stehen
 * dahinter; das Paarungsbuch bleibt zu sehen).
 *
 * Kinderstube (geprüft mit `?demo=jungtiere`, `?demo=kinderstube`, `?demo=erwachsen`): Der erste Platz liegt an der
 * Rückwand rechts zwischen Thermometer und Pult, der zweite (Brutgewölbe) davor zwischen den Nestern und dem Pult.
 */
import { istPlatzhalter } from '../bilder.ts';
import type { Variante } from '../typen.ts';

const GEMEINSAM = {
  breite: 1600,
  // näher als der Stall: Eier sollen gut zu sehen sein; Schlüpflinge folgen der Raumklasse `brut`
  weltmassstab: 1.5,
  drachen: 'brut',
  licht: { art: 'warm', x: 0.5, y: 0.55 },
  masken: [],
  flaechen: {
    paarungsbuch: [[1280, 590], [1520, 590], [1520, 862], [1280, 862]],
    eierkiste: [[104, 722], [446, 722], [440, 870], [130, 870]],
    feuerbecken: [[650, 640], [950, 640], [920, 548], [680, 548]],
    ausgang: [[0, 880], [1600, 880], [1600, 900], [0, 900]],
  },
} as const satisfies Partial<Variante>;

const AUSSTATTUNG = {
  'lager-1': { x: 172, y: 738 },
  'lager-2': { x: 240, y: 738 },
  'lager-3': { x: 308, y: 738 },
  'lager-4': { x: 376, y: 738 },
  feuer: { x: 800, y: 560, b: 210, h: 240 },
  thermometer: { x: 1018, y: 532, b: 60, h: 296 },
  schierlampe: { x: 290, y: 434, h: 175 },
  kinderstube: { x: 1330, y: 330, b: 260, h: 150 },
} as const;

export const BRUTHAUS_1: Variante = {
  ...GEMEINSAM,
  id: 'bruthaus-1',
  hintergrund: { standard: 'bruthaus/bruthaus-1' },
  platzhalter: istPlatzhalter('bruthaus/bruthaus-1') ? 'Brutschuppen: Platzhalter-Skizze' : undefined,
  anker: {
    ...AUSSTATTUNG,
    feuer: { ...AUSSTATTUNG.feuer, y: 565 },
    schierlampe: { ...AUSSTATTUNG.schierlampe, y: 432 },
    'nest-1': { x: 640, y: 790, b: 170, h: 156 },
    'nest-2': { x: 960, y: 790, b: 170, h: 156 },
    'kinderstube-1': { x: 1185, y: 612, tiefe: 0.4 },
  },
  masken: [[[1285, 635], [1330, 600], [1405, 580], [1478, 600], [1530, 638], [1515, 655], [1515, 870], [1300, 870], [1300, 655]]],
};

export const BRUTHAUS_2: Variante = {
  ...GEMEINSAM,
  id: 'bruthaus-2',
  hintergrund: { standard: 'bruthaus/bruthaus-2' },
  platzhalter: istPlatzhalter('bruthaus/bruthaus-2') ? 'Bruthaus: Platzhalter-Skizze' : undefined,
  anker: {
    ...AUSSTATTUNG,
    feuer: { ...AUSSTATTUNG.feuer, y: 572 },
    schierlampe: { ...AUSSTATTUNG.schierlampe, y: 452 },
    'nest-1': { x: 560, y: 742, b: 170, h: 156 },
    'nest-2': { x: 1040, y: 742, b: 170, h: 156 },
    'nest-3': { x: 720, y: 870, b: 170, h: 156 },
    'nest-4': { x: 900, y: 870, b: 170, h: 156 },
    'kinderstube-1': { x: 1195, y: 612, tiefe: 0.4 },
  },
  masken: [[[1293, 612], [1340, 588], [1440, 580], [1470, 605], [1535, 665], [1505, 690], [1502, 855], [1345, 868], [1310, 825], [1308, 690]]],
};

export const BRUTHAUS_3: Variante = {
  ...GEMEINSAM,
  id: 'bruthaus-3',
  hintergrund: { standard: 'bruthaus/bruthaus-3' },
  platzhalter: istPlatzhalter('bruthaus/bruthaus-3') ? 'Brutgewölbe: Platzhalter-Skizze' : undefined,
  anker: {
    ...AUSSTATTUNG,
    feuer: { ...AUSSTATTUNG.feuer, y: 535 },
    schierlampe: { ...AUSSTATTUNG.schierlampe, y: 422 },
    'nest-1': { x: 560, y: 745, b: 170, h: 156 },
    'nest-2': { x: 800, y: 745, b: 170, h: 156 },
    'nest-3': { x: 1040, y: 745, b: 170, h: 156 },
    'nest-4': { x: 620, y: 872, b: 170, h: 156 },
    'nest-5': { x: 860, y: 872, b: 170, h: 156 },
    'nest-6': { x: 1100, y: 872, b: 170, h: 156 },
    'kinderstube-1': { x: 1195, y: 590, tiefe: 0.4 },
    'kinderstube-2': { x: 1218, y: 712, tiefe: 0.42 },
  },
  masken: [[[1310, 598], [1340, 570], [1440, 563], [1460, 598], [1512, 600], [1535, 655], [1505, 670], [1502, 830], [1352, 850], [1322, 808], [1316, 670]]],
};

export const BRUTHAUS_VARIANTEN: readonly Variante[] = [BRUTHAUS_1, BRUTHAUS_2, BRUTHAUS_3];
