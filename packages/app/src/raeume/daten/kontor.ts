/**
 * Kontor (Wohnhaus): Stube → Arbeitszimmer → Bibliothek. Noch Platzhalter-Skizzen (werkzeuge/platzhalter.py).
 *
 * Anker: `post` (Poststapel auf dem Schreibtisch), `kalender` (Kalenderblatt), `ausblick` (Fensterausschnitt mit der
 * Jahreszeit), `pokal-1` … `pokal-12` (drei Fächer im Pokalschrank, je vier Plätze).
 * Flächen: `schreibtisch`, `kalender`, `pokalschrank`, `truhe`, `regal`, `wandkarte`, `ausgang`.
 */
import { istPlatzhalter } from '../bilder.ts';
import type { Anker, Variante } from '../typen.ts';

const POKALE: Record<string, Anker> = {};
for (const [fach, y] of [300, 450, 600].entries()) {
  for (const [platz, x] of [1272, 1338, 1404, 1470].entries()) POKALE[`pokal-${fach * 4 + platz + 1}`] = { x, y, b: 52, h: 72 };
}

const GEMEINSAM = {
  breite: 1600,
  weltmassstab: 0.78,
  licht: { art: 'warm', x: 0.43, y: 0.2 },
  masken: [],
  anker: {
    post: { x: 640, y: 646, b: 140, h: 120 },
    kalender: { x: 460, y: 344, b: 108, h: 164 },
    ausblick: { x: 685, y: 423, b: 236, h: 306 },
    ...POKALE,
  },
  flaechen: {
    regal: [[30, 70], [360, 70], [360, 630], [30, 630]],
    kalender: [[400, 170], [520, 170], [520, 350], [400, 350]],
    wandkarte: [[860, 130], [1150, 130], [1150, 360], [860, 360]],
    pokalschrank: [[1220, 110], [1540, 110], [1540, 670], [1220, 670]],
    schreibtisch: [[500, 640], [1060, 640], [1080, 666], [1060, 826], [500, 826], [480, 666]],
    truhe: [[1164, 690], [1446, 690], [1440, 850], [1170, 850]],
    ausgang: [[0, 872], [1600, 872], [1600, 900], [0, 900]],
  },
} as const satisfies Partial<Variante>;

export const KONTOR_1: Variante = { ...GEMEINSAM, id: 'kontor-1', hintergrund: { standard: 'kontor/kontor-1' }, platzhalter: istPlatzhalter('kontor/kontor-1') ? 'Stube: Platzhalter-Skizze' : undefined };
export const KONTOR_2: Variante = { ...GEMEINSAM, id: 'kontor-2', hintergrund: { standard: 'kontor/kontor-2' }, platzhalter: istPlatzhalter('kontor/kontor-2') ? 'Arbeitszimmer: Platzhalter-Skizze' : undefined };
export const KONTOR_3: Variante = { ...GEMEINSAM, id: 'kontor-3', hintergrund: { standard: 'kontor/kontor-3' }, platzhalter: istPlatzhalter('kontor/kontor-3') ? 'Bibliothek: Platzhalter-Skizze' : undefined };

export const KONTOR_VARIANTEN: readonly Variante[] = [KONTOR_1, KONTOR_2, KONTOR_3];
