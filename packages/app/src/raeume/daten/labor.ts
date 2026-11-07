/**
 * Labor: Laborkammer (6 Stellplätze), Werkstatt (10), Turmlabor (14). Bilder aus dem Spike für Stufe 1 und 2; das
 * Turmlabor zeigt vorerst die Werkstatt (Platzhalter).
 *
 * Bearbeitete Innenräume verschieben Tische um bis zu 20 px – deshalb hat jede Stufe eigene Anker.
 * Anker: je Gerät (`messstand`, `pigmentprisma`, `erbfolgeAbakus`, `blutprobenkasten`) der Fußpunkt und die Höhe
 * des Bildes, je Fachgebiet ein Arbeitsplatz (`tieraerztin`, `talentspaeher`), `tafel` (Stellplätze).
 * Flächen: `regal` (Archiv mit Stammbäumen), `ausgang`.
 */
import { gibtBild } from '../bilder.ts';
import type { Variante } from '../typen.ts';

export const LABOR_1: Variante = {
  id: 'labor-1',
  hintergrund: { standard: 'labor/labor-1' },
  breite: 1600,
  weltmassstab: 0.78,
  licht: { art: 'warm', x: 0.2, y: 0 },
  anker: {
    tafel: { x: 232, y: 488, b: 170, h: 132 },
    pigmentprisma: { x: 565, y: 488, h: 160 },
    blutprobenkasten: { x: 1045, y: 488, b: 170, h: 120 },
    erbfolgeAbakus: { x: 1350, y: 488, h: 150 },
    messstand: { x: 215, y: 805, h: 330 },
    tieraerztin: { x: 801, y: 842, h: 515 },
    talentspaeher: { x: 1495, y: 852, h: 495 },
  },
  masken: [],
  flaechen: {
    regal: [[130, 110], [335, 110], [335, 325], [130, 325]],
    ausgang: [[0, 872], [1600, 872], [1600, 900], [0, 900]],
  },
};

export const LABOR_2: Variante = {
  id: 'labor-2',
  hintergrund: { standard: 'labor/labor-2' },
  breite: 1600,
  weltmassstab: 0.78,
  licht: { art: 'warm', x: 0.5, y: 0 },
  anker: {
    tafel: { x: 252, y: 510, b: 170, h: 132 },
    pigmentprisma: { x: 570, y: 510, h: 160 },
    blutprobenkasten: { x: 1045, y: 510, b: 170, h: 120 },
    erbfolgeAbakus: { x: 1330, y: 510, h: 150 },
    messstand: { x: 220, y: 808, h: 330 },
    tieraerztin: { x: 801, y: 845, h: 515 },
    talentspaeher: { x: 1495, y: 855, h: 495 },
  },
  masken: [],
  flaechen: {
    regal: [[110, 95], [330, 95], [330, 470], [110, 470]],
    ausgang: [[0, 872], [1600, 872], [1600, 900], [0, 900]],
  },
};

/** Turmlabor: bis `labor/labor-3` geliefert ist, die Werkstatt (Anker dann im Editor nachziehen). */
export const LABOR_3: Variante = gibtBild('labor/labor-3')
  ? { ...LABOR_2, id: 'labor-3', hintergrund: { standard: 'labor/labor-3' } }
  : { ...LABOR_2, id: 'labor-3', platzhalter: 'Turmlabor: Bild folgt – vorerst die Werkstatt' };

export const LABOR_VARIANTEN: readonly Variante[] = [LABOR_1, LABOR_2, LABOR_3];
