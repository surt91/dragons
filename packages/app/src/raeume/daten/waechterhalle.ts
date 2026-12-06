/**
 * Halle des Wächters (ADR 0032, Spieltest 10): eigener Raum hinter dem Tor im Trophäenzimmer (1600 × 900).
 *
 * Ein altes Bruchsteingewölbe unter dem Herrenhaus, das nach hinten in eine geschlossene, hohe Sandsteinkaverne im Hang
 * übergeht – erhellt durch eine schmale, überwachsene Felsspalte oben rechts und zwei Wandlaternen; seitlich deuten
 * ein abgestützter Höhlenstollen mit Vorhängeschloss (links) und eine schwere alte Eichentür (rechts) weitere Kammern
 * für künftige Abenteuer an.
 *
 * Vor dem Finale (`halle-leer`): leeres Mittelpodest und sieben geschnitzte Steinsockel im Vordergrund für die
 * Bannstücke. Nach dem Finale (`halle-skelett`): auf dem Mittelpodest steht Grauschwinges gewaltiges, freistehendes
 * Drachenskelett; alle sieben gelösten Bannstücke ruhen auf ihren Sockeln.
 *
 * Alle 13 Bannstück-Zustände (1–6 gebunden/gelöst, 7 gelöst) sind in situ auf die Steinsockel gemalt (`waechterhalle/sockel-<nr>-<zustand>`),
 * mit Kontaktschatten auf der Deckplatte und ohne schwebende Freisteller.
 */
import type { Polygon, Variante } from '../typen.ts';

export type SockelZustand = 'gebunden' | 'geloest';
export type SockelSchluessel =
  | '1-gebunden' | '1-geloest'
  | '2-gebunden' | '2-geloest'
  | '3-gebunden' | '3-geloest'
  | '4-gebunden' | '4-geloest'
  | '5-gebunden' | '5-geloest'
  | '6-gebunden' | '6-geloest'
  | '7-geloest';

export interface SockelBildLage {
  readonly x: number;
  readonly y: number;
  readonly h: number;
}

/** Exakte Bühnenlage (Fußpunkt-Mitte unten und Höhe) der in situ gemalten Bannstücke (vgl. `.herkunft.json`). */
export const SOCKEL_BILD_LAGE = {
  '1-gebunden': { x: 123.7, y: 709.5, h: 184.6 },
  '1-geloest': { x: 106.0, y: 708.8, h: 157.0 },
  '2-gebunden': { x: 329.0, y: 709.5, h: 186.0 },
  '2-geloest': { x: 339.2, y: 709.5, h: 177.5 },
  '3-gebunden': { x: 546.0, y: 707.7, h: 167.0 },
  '3-geloest': { x: 575.6, y: 709.5, h: 184.6 },
  '4-gebunden': { x: 801.7, y: 708.8, h: 142.5 },
  '4-geloest': { x: 797.0, y: 709.5, h: 158.5 },
  '5-gebunden': { x: 1018.7, y: 705.0, h: 65.0 },
  '5-geloest': { x: 1020.8, y: 704.2, h: 65.0 },
  '6-gebunden': { x: 1237.7, y: 709.5, h: 146.0 },
  '6-geloest': { x: 1240.4, y: 709.5, h: 127.5 },
  '7-geloest': { x: 1460.7, y: 709.5, h: 103.0 },
} as const satisfies Readonly<Record<SockelSchluessel, SockelBildLage>>;

const rechteck = (x0: number, y0: number, x1: number, y1: number): Polygon => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

/** Klickflächen der sieben Steinsockel im Vordergrund (Sockel samt Deckplatte) und des Rückwegs. */
const SOCKEL_FLAECHEN: Readonly<Record<string, Polygon>> = {
  'sockel-1': rechteck(44, 675, 204, 835),
  'sockel-2': rechteck(268, 675, 412, 835),
  'sockel-3': rechteck(496, 675, 626, 835),
  'sockel-4': rechteck(734, 675, 854, 835),
  'sockel-5': rechteck(956, 675, 1086, 835),
  'sockel-6': rechteck(1166, 675, 1310, 835),
  'sockel-7': rechteck(1386, 675, 1542, 835),
  ausgang: rechteck(0, 868, 1600, 900),
};

const SOCKEL_ANKER = {
  'sockel-1': { x: 124, y: 711 },
  'sockel-2': { x: 338, y: 711 },
  'sockel-3': { x: 560, y: 711 },
  'sockel-4': { x: 794, y: 711 },
  'sockel-5': { x: 1018, y: 711 },
  'sockel-6': { x: 1236, y: 711 },
  'sockel-7': { x: 1460, y: 711 },
} as const;

/** Vor dem Finale: leeres Mittelpodest, die sieben Steinsockel warten auf die Bannstücke. */
export const WAECHTERHALLE_LEER: Variante = {
  id: 'waechterhalle-leer',
  hintergrund: { standard: 'waechterhalle/halle-leer' },
  breite: 1600,
  weltmassstab: 1,
  licht: { art: 'warm', x: 0.5, y: 0.1 },
  anker: SOCKEL_ANKER,
  masken: [],
  flaechen: SOCKEL_FLAECHEN,
};

/** Nach dem Finale: Grauschwinges freistehendes Skelett auf dem Mittelpodest, alle sieben Bannstücke gelöst. */
export const WAECHTERHALLE_SKELETT: Variante = {
  id: 'waechterhalle-skelett',
  hintergrund: { standard: 'waechterhalle/halle-skelett' },
  breite: 1600,
  weltmassstab: 1,
  licht: { art: 'warm', x: 0.5, y: 0.1 },
  anker: SOCKEL_ANKER,
  masken: [],
  flaechen: {
    ...SOCKEL_FLAECHEN,
    skelett: [[440, 180], [1360, 100], [1220, 625], [460, 625]],
  },
};

export const WAECHTERHALLE_VARIANTEN: readonly Variante[] = [WAECHTERHALLE_LEER, WAECHTERHALLE_SKELETT];
