/**
 * Labor: Laborkammer (6 Stellplätze), Werkstatt (10), Turmlabor (14). Bilder: Stufe 1 und 2 aus dem Spike, das
 * Turmlabor aus werkzeuge/raeume (Bearbeitung der Werkstatt mit Galerie und Wendeltreppe).
 *
 * Bearbeitete Innenräume verschieben Tische um bis zu 20 px – deshalb hat jede Stufe eigene Anker.
 * Anker: je Gerät (`messstand`, `pigmentprisma`, `erbfolgeAbakus`, `blutprobenkasten`; noch ohne Bild als Platzhalter
 * `musterlinse` auf dem linken, `knochenleuchte` und `skelettspiegel` auf dem rechten Tisch) der Fußpunkt und die Höhe
 * des Bildes, je Fachgebiet ein Arbeitsplatz (`tieraerztin`, `talentspaeher`).
 * `<name>-insitu`: Lage eines in situ gemalten Ausschnitts (Verfahren A, werkzeuge/raeume/insitu.py) – Bild
 * `labor/insitu/<variante>-<name>` als Ebenenpaar; ohne Ausschnitt gilt das Sprite am normalen Anker.
 * Flächen: `regal` (Archiv mit Stammbäumen), `geraete` (Wandbord bzw. Anatomietafel: Geräteübersicht), `ausgang`.
 *
 * Größen nach der gemalten Tischkante (0,9 m): Menschen ≈ 1,7 m stehen vorn 380–400 px hoch (die Spike-Werte von
 * 515 px machten sie im Verhältnis zum Tisch über 2 m groß). Werte aus werkzeuge/raeume/raeume.py.
 */
import { gibtBild } from '../bilder.ts';
import type { Variante } from '../typen.ts';

const AUSGANG = { ausgang: [[0, 872], [1600, 872], [1600, 900], [0, 900]] } as const;

export const LABOR_1: Variante = {
  id: 'labor-1',
  hintergrund: { standard: 'labor/labor-1' },
  breite: 1600,
  weltmassstab: 0.78,
  licht: { art: 'warm', x: 0.2, y: 0 },
  anker: {
    blutprobenkasten: { x: 232, y: 482, h: 89 },
    pigmentprisma: { x: 565, y: 482, h: 134 },
    erbfolgeAbakus: { x: 1350, y: 482, h: 125 },
    musterlinse: { x: 424, y: 486, b: 106, h: 88 },
    knochenleuchte: { x: 995, y: 488, b: 112, h: 92 },
    skelettspiegel: { x: 1165, y: 488, b: 112, h: 92 },
    messstand: { x: 215, y: 805, h: 326 },
    tieraerztin: { x: 801, y: 842, h: 381 },
    talentspaeher: { x: 1432, y: 852, h: 397 },
    'pigmentprisma-insitu': { x: 577, y: 465, h: 110 },
    'erbfolgeAbakus-insitu': { x: 1337, y: 470, h: 108 },
    'messstand-insitu': { x: 223, y: 765, h: 251 },
  },
  masken: [],
  flaechen: {
    regal: [[125, 120], [330, 120], [330, 320], [125, 320]],
    geraete: [[1270, 170], [1470, 170], [1470, 320], [1270, 320]],
    ...AUSGANG,
  },
};

export const LABOR_2: Variante = {
  id: 'labor-2',
  hintergrund: { standard: 'labor/labor-2' },
  breite: 1600,
  weltmassstab: 0.78,
  licht: { art: 'warm', x: 0.5, y: 0 },
  anker: {
    blutprobenkasten: { x: 252, y: 495, h: 84 },
    pigmentprisma: { x: 570, y: 495, h: 126 },
    erbfolgeAbakus: { x: 1330, y: 495, h: 118 },
    musterlinse: { x: 425, y: 492, b: 100, h: 82 },
    knochenleuchte: { x: 1052, y: 492, b: 100, h: 86 },
    skelettspiegel: { x: 1175, y: 492, b: 100, h: 86 },
    messstand: { x: 220, y: 808, h: 314 },
    tieraerztin: { x: 801, y: 845, h: 369 },
    talentspaeher: { x: 1432, y: 855, h: 384 },
    'pigmentprisma-insitu': { x: 579, y: 479, h: 100 },
    'erbfolgeAbakus-insitu': { x: 1330, y: 487, h: 108 },
    'messstand-insitu': { x: 219, y: 770, h: 261 },
    'tieraerztin-insitu': { x: 785, y: 816, h: 378 },
  },
  masken: [],
  flaechen: {
    regal: [[110, 95], [330, 95], [330, 470], [110, 470]],
    geraete: [[612, 152], [980, 152], [980, 420], [612, 420]],
    ...AUSGANG,
  },
};

/**
 * Turmlabor: größerer Raum, von weiter weg gesehen – Tischkante (0,9 m) nur 168 px statt 220 px wie in Stufe 1,
 * daher Weltmaßstab 0,6. Die Galerie (weitere Stellplätze) erreicht man über die Wendeltreppe links.
 * Figuren vorn 340/350 px (Maßstabs-Durchsicht 2026-11-13: mit 243/254 px reichte der Kopf nur bis zur Tischhöhe;
 * mit Tisch 0,95 m und Mensch 1,75 m ergibt sich ein Horizont bei y ≈ 110).
 */
export const LABOR_3: Variante = gibtBild('labor/labor-3')
  ? {
    id: 'labor-3',
    hintergrund: { standard: 'labor/labor-3' },
    breite: 1600,
    weltmassstab: 0.6,
    licht: { art: 'warm', x: 0.5, y: 0.1 },
    anker: {
      blutprobenkasten: { x: 300, y: 640, h: 61 },
      pigmentprisma: { x: 590, y: 640, h: 92 },
      erbfolgeAbakus: { x: 1320, y: 638, h: 85 },
      musterlinse: { x: 450, y: 636, b: 78, h: 62 },
      knochenleuchte: { x: 1018, y: 636, b: 80, h: 66 },
      skelettspiegel: { x: 1150, y: 636, b: 80, h: 66 },
      messstand: { x: 250, y: 862, h: 215 },
      tieraerztin: { x: 800, y: 870, h: 340 },
      talentspaeher: { x: 1450, y: 878, h: 350 },
      'pigmentprisma-insitu': { x: 600, y: 628, h: 73 },
    },
    masken: [],
    flaechen: {
      regal: [[235, 330], [385, 330], [385, 600], [235, 600]],
      geraete: [[650, 352], [960, 352], [960, 568], [650, 568]],
      ...AUSGANG,
    },
  }
  : { ...LABOR_2, id: 'labor-3', platzhalter: 'Turmlabor: Bild folgt – vorerst die Werkstatt' };

export const LABOR_VARIANTEN: readonly Variante[] = [LABOR_1, LABOR_2, LABOR_3];
