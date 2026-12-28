/**
 * Szenenbild des Hoffests (ADR 0049): die gemalte Kulisse und die Plätze für Drachen vom eigenen Hof davor. Das Bild
 * zeigt selbst keine Drachen (`werkzeuge/raeume/hoffest.py`); wer dort steht, wohnt wirklich auf dem Gestüt.
 */
import { type Drache, type Spielstand, abwesenheitsGrund, eigeneDrachen, lebensphase } from '@drachen/kern';
import { MENSCH_IN_DRACHENRAEUMEN, drachenMassstab, referenzLaenge } from './drachenmassstab.ts';
import type { BildId } from './typen.ts';

export const HOFFEST_BILD: BildId = 'feste/hoffest';

/** Platz auf der Festwiese, in Bildpixeln der Kulisse (gemessen). */
export interface HoffestPlatz {
  /** Freier Streifen von links nach rechts; der Drache steht in seiner Mitte und ist als Referenztier höchstens so lang. */
  readonly von: number;
  readonly bis: number;
  /** Bodenlinie. */
  readonly y: number;
  /** Höhe eines Menschen auf dieser Bodenlinie; sie gibt die Größe des Drachen vor. */
  readonly mensch: number;
  /** Blick nach links statt nach rechts. */
  readonly spiegeln: boolean;
}

/** Von hinten nach vorn: Der vordere Drache verdeckt den hinteren. */
export const HOFFEST_PLAETZE: readonly HoffestPlatz[] = [
  { von: 850, bis: 1230, y: 728, mensch: 155, spiegeln: false }, // vor dem Stalltor
  { von: 655, bis: 1215, y: 930, mensch: 210, spiegeln: true }, // vor dem Vorführring, Blick zu den Kindern am Tisch
];

/** Bildpixel je Welteinheit: Die Drachen stehen zu den Gästen wie im Stall zum Stallburschen, soweit der Platz reicht. */
export const hoffestMassstab = (d: Pick<Drache, 'artanteile'>, p: HoffestPlatz): number =>
  Math.min(drachenMassstab('nah', d.artanteile, p.mensch / MENSCH_IN_DRACHENRAEUMEN), (p.bis - p.von) / referenzLaenge(d.artanteile));

/**
 * Drachen auf der Festwiese: die mit der engsten Bindung, die gerade daheim und keine Schlüpflinge mehr sind. Der
 * vertrauteste steht vorn (letzter Platz).
 */
export function hoffestDrachen(s: Spielstand): { readonly id: string; readonly platz: HoffestPlatz }[] {
  const daheim = eigeneDrachen(s)
    .filter((d) => lebensphase(d, s.woche) !== 'schluepfling' && abwesenheitsGrund(s, d.id) === null)
    .sort((a, b) => b.bindung - a.bindung || a.id.localeCompare(b.id));
  return [...HOFFEST_PLAETZE].reverse().flatMap((platz, i) => {
    const d = daheim[i];
    return d ? [{ id: d.id, platz }] : [];
  }).reverse();
}
