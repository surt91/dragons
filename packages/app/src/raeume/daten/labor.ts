/**
 * Labor: Laborkammer (6 Stellplätze), Werkstatt (10), Turmlabor (14). Bilder: Stufe 1 und 2 aus dem Spike, das
 * Turmlabor aus werkzeuge/raeume (Bearbeitung der Werkstatt mit Galerie und Wendeltreppe).
 *
 * Bearbeitete Innenräume verschieben Tische um bis zu 20 px – deshalb hat jede Stufe eigene Anker.
 * Anker: je Gerät (`messstand`, `pigmentprisma`, `erbfolgeAbakus`, `blutprobenkasten`, `musterlinse` auf dem linken,
 * `knochenleuchte` und `skelettspiegel` auf dem rechten Tisch) der Fußpunkt und die Höhe des Bildes, je Fachgebiet ein
 * Arbeitsplatz (`tieraerztin`, `talentspaeher`). Die Geräte sind in situ in der Laborkammer gezeichnet
 * (werkzeuge/raeume/insitu.py, `labor-*`); ihre Anker in Stufe 1 sind die Ausschnitte, in Stufe 2 und 3 im selben
 * Verhältnis übertragen.
 * `<name>-insitu`: Lage eines in situ gemalten Ausschnitts (Verfahren A, werkzeuge/raeume/insitu.py) – Bild
 * `labor/insitu/<variante>-<name>` als Ebenenpaar; ohne Ausschnitt gilt das Sprite am normalen Anker.
 * Flächen: `regal` (Archiv mit Stammbäumen), `geraete` (unteres Wandbord bzw. Anatomietafel: Geräteübersicht), `codex` (oberes Wandbord bzw. Bücherregal rechts), `ausgang`.
 *
 * Größen nach der gemalten Tischkante (0,9 m): Menschen ≈ 1,7 m stehen vorn 380–400 px hoch (die Spike-Werte von
 * 515 px machten sie im Verhältnis zum Tisch über 2 m groß). Werte aus werkzeuge/raeume/raeume.py.
 *
 * Panorama (Teil 3 der Abenteuer, 2026-11-16): Rechts schließt die Werkecke an (Welt-x 1600 … 2300) mit der Werkbank
 * und der Esse. Der gemalte Raum bleibt links mit seiner linken Seitenreserve stehen (Kachel bis Bild-x 1944); die
 * Werkecke ist je Stufe gemalt als Fortsetzung des Laborbilds (`labor/werkecke-<stufe>`, werkzeuge/raeume/abschnitte.py).
 * Die rechte Seitenreserve des alten Bildes entfällt. Beim Betreten steht der Ausschnitt auf dem alten Raum.
 * Anker `werkbank`: Fuß und Breite der Werkbank mit Esse (Bild `labor/werkbank`); Fläche `werkbank`: der Platz dafür.
 */
import { gibtBild, istPlatzhalter } from '../bilder.ts';
import type { Anker, Polygon, Variante } from '../typen.ts';

/** Breite des Panoramas: der alte Raum (1600) und die Werkecke (700). */
export const LABOR_BREITE = 2300;
/** Linke Seitenreserve des gemalten Laborbilds (Bild 2288 breit, Raum 344 … 1944). */
const RESERVE = 344;

const AUSGANG = { ausgang: [[0, 872], [LABOR_BREITE, 872], [LABOR_BREITE, 900], [0, 900]] } as const;

/** Lage der Werkbank mit Esse und Schornstein je Laborstufe (Fuß unten Mitte); nennt `werkzeuge/raeume/werkecke.py liefern`, geprüft in expedition.test.ts. */
const WERKBANK: Readonly<Record<1 | 2 | 3, Anker>> = {
  1: { x: 1977, y: 722, b: 646, h: 695 },
  2: { x: 1977, y: 722, b: 646, h: 695 },
  3: { x: 1965, y: 832, b: 590, h: 832 },
};

/** Platz der Werkbank, solange sie nicht gebaut ist: ihr Bereich ohne den Schornstein. */
function werkbankFlaeche(a: Anker): Polygon {
  const b = a.b ?? 560, h = b * 0.63;
  return [[a.x - b / 2, a.y - h], [a.x + b / 2, a.y - h], [a.x + b / 2, a.y], [a.x - b / 2, a.y]];
}

/** Scheiben der beiden Fenster je Stufe (werkzeuge/raeume/nachbessern.py `FENSTER`), im Raum statt im Bild gemessen. */
const AUSBLICK: Readonly<Record<1 | 2 | 3, Readonly<Record<'ausblick-links' | 'ausblick-rechts', Anker>>>> = {
  1: { 'ausblick-links': { x: 463.5, y: 368, b: 171, h: 300 }, 'ausblick-rechts': { x: 1137, y: 368, b: 170, h: 300 } },
  2: { 'ausblick-links': { x: 464, y: 368, b: 160, h: 298 }, 'ausblick-rechts': { x: 1132, y: 368, b: 160, h: 298 } },
  3: { 'ausblick-links': { x: 505, y: 548, b: 132, h: 200 }, 'ausblick-rechts': { x: 1100, y: 548, b: 136, h: 200 } },
};

/** Macht aus einer Laborstufe das Panorama mit Werkecke. */
function mitWerkecke(stufe: 1 | 2 | 3, v: Variante, bild: string): Variante {
  return {
    ...v,
    hintergrund: { standard: [{ bild, ausschnitt: [0, 0, RESERVE + 1600, 900] }, { bild: `labor/werkecke-${stufe}` }] },
    breite: LABOR_BREITE,
    seitenreserve: { links: RESERVE, rechts: 0 },
    blickStart: 800,
    anker: { ...v.anker, ...AUSBLICK[stufe], werkbank: WERKBANK[stufe] },
    flaechen: { ...v.flaechen, werkbank: werkbankFlaeche(WERKBANK[stufe]), ...AUSGANG },
    platzhalter: v.platzhalter ?? (istPlatzhalter(`labor/werkecke-${stufe}`) ? 'Labor: Werkecke als Platzhalter-Skizze' : undefined),
  };
}

const LABOR_1: Variante = {
  id: 'labor-1',
  hintergrund: { standard: 'labor/labor-1' },
  breite: 1600,
  seitenreserve: 344,
  weltmassstab: 0.78,
  licht: { art: 'warm', x: 0.2, y: 0 },
  anker: {
    blutprobenkasten: { x: 232, y: 474, h: 71 },
    pigmentprisma: { x: 606, y: 474, h: 118 },
    erbfolgeAbakus: { x: 1354, y: 472, h: 110 },
    musterlinse: { x: 448, y: 510, h: 109 },
    knochenleuchte: { x: 1014, y: 477, h: 75 },
    skelettspiegel: { x: 1230, y: 514, h: 120 },
    elementarResonator: { x: 706, y: 482, b: 96, h: 92 },
    gemuetspendel: { x: 916, y: 502, b: 96, h: 92 },
    messstand: { x: 260, y: 783, h: 282 },
    tieraerztin: { x: 801, y: 842, h: 468 },
    talentspaeher: { x: 1432, y: 852, h: 486 },
    farbkundler: { x: 540, y: 846, h: 476 },
    anatomin: { x: 1120, y: 848, h: 472 },
  },
  masken: [],
  belegt: {},
  flaechen: {
    regal: [[125, 120], [330, 120], [330, 320], [125, 320]],
    codex: [[1274, 120], [1468, 120], [1468, 212], [1274, 212]],
    geraete: [[1270, 214], [1458, 214], [1458, 322], [1270, 322]],
    ...AUSGANG,
  },
};

const LABOR_2: Variante = {
  id: 'labor-2',
  hintergrund: { standard: 'labor/labor-2' },
  breite: 1600,
  seitenreserve: 344,
  weltmassstab: 0.78,
  licht: { art: 'warm', x: 0.5, y: 0 },
  anker: {
    blutprobenkasten: { x: 252, y: 487, h: 67 },
    pigmentprisma: { x: 330, y: 487, h: 98 },
    erbfolgeAbakus: { x: 1334, y: 485, h: 103 },
    musterlinse: { x: 448, y: 516, h: 102 },
    knochenleuchte: { x: 1053, y: 481, h: 70 },
    skelettspiegel: { x: 1205, y: 518, h: 112 },
    elementarResonator: { x: 640, y: 522, b: 96, h: 86 },
    gemuetspendel: { x: 925, y: 522, b: 96, h: 86 },
    messstand: { x: 265, y: 786, h: 272 },
    tieraerztin: { x: 801, y: 845, h: 458 },
    talentspaeher: { x: 1432, y: 855, h: 476 },
    farbkundler: { x: 540, y: 848, h: 466 },
    anatomin: { x: 1120, y: 850, h: 462 },
    'tieraerztin-insitu': { x: 785, y: 816, h: 458 },
  },
  masken: [],
  belegt: {},
  flaechen: {
    regal: [[110, 95], [330, 95], [330, 470], [110, 470]],
    codex: [[1254, 88], [1486, 88], [1470, 466], [1260, 466]],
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
const LABOR_3: Variante = gibtBild('labor/labor-3')
  ? {
    id: 'labor-3',
    hintergrund: { standard: 'labor/labor-3' },
    breite: 1600,
    seitenreserve: 344,
    weltmassstab: 0.6,
    licht: { art: 'warm', x: 0.5, y: 0.1 },
    anker: {
      blutprobenkasten: { x: 300, y: 634, h: 49 },
      pigmentprisma: { x: 600, y: 634, h: 81 },
      erbfolgeAbakus: { x: 1323, y: 630, h: 74 },
      musterlinse: { x: 457, y: 654, h: 77 },
      knochenleuchte: { x: 1036, y: 628, h: 54 },
      skelettspiegel: { x: 1200, y: 656, h: 86 },
      elementarResonator: { x: 696, y: 653, b: 84, h: 72 },
      gemuetspendel: { x: 938, y: 653, b: 84, h: 72 },
      messstand: { x: 285, y: 845, h: 186 },
      tieraerztin: { x: 800, y: 870, h: 400 },
      talentspaeher: { x: 1450, y: 878, h: 412 },
      farbkundler: { x: 540, y: 872, h: 404 },
      anatomin: { x: 1120, y: 874, h: 402 },
    },
    masken: [],
    belegt: {},
    flaechen: {
      regal: [[235, 330], [385, 330], [385, 600], [235, 600]],
      codex: [[1246, 330], [1420, 330], [1414, 606], [1250, 606]],
      geraete: [[650, 352], [960, 352], [960, 568], [650, 568]],
      ...AUSGANG,
    },
  }
  : { ...LABOR_2, id: 'labor-3', platzhalter: 'Turmlabor: Bild folgt – vorerst die Werkstatt' };

export const LABOR_VARIANTEN: readonly Variante[] = [
  mitWerkecke(1, LABOR_1, 'labor/labor-1'),
  mitWerkecke(2, LABOR_2, 'labor/labor-2'),
  mitWerkecke(3, LABOR_3, gibtBild('labor/labor-3') ? 'labor/labor-3' : 'labor/labor-2'),
];
