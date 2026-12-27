/**
 * Gemalte Kulisse der Schau, des Kampfs und der drei Schießbahnen am Festtag, je Jahreszeit – rein, ohne DOM. Alle
 * Fassungen einer Kulisse sind deckungsgleich: Ring, Zaun, Tribünen und Horizont stehen an derselben Stelle, denn danach
 * setzt der Code Drachen, Ziele und Richter. Rennen haben gemalte Ebenen (`rennen/ebenen.ts`), Proben ihre eigene
 * Kulisse (`proben.ts`).
 *
 * Eine neue Disziplin mit stehender Kulisse oder eine neue Zielbahn meldet hier einen Typfehler.
 */
import type { Disziplin, Jahreszeit, Zielbahn } from '@drachen/kern';
import type { BildId } from '../raeume/typen.ts';

export type Festkulisse = Exclude<Disziplin, 'rennen' | 'zielschiessen'> | `zielschiessen-${Zielbahn}`;

export const FESTKULISSEN = {
  schau: {
    fruehling: 'minispiele/kulisse-schau',
    sommer: 'minispiele/kulisse-schau-sommer',
    herbst: 'minispiele/kulisse-schau-herbst',
    winter: 'minispiele/kulisse-schau-winter',
  },
  kampf: {
    fruehling: 'minispiele/kulisse-kampf',
    sommer: 'minispiele/kulisse-kampf',
    herbst: 'minispiele/kulisse-kampf-herbst',
    winter: 'minispiele/kulisse-kampf-winter',
  },
  'zielschiessen-scheiben': {
    fruehling: 'minispiele/kulisse-zielschiessen-scheiben',
    sommer: 'minispiele/kulisse-zielschiessen-scheiben',
    herbst: 'minispiele/kulisse-zielschiessen-scheiben-herbst',
    winter: 'minispiele/kulisse-zielschiessen-scheiben-winter',
  },
  'zielschiessen-weite': {
    fruehling: 'minispiele/kulisse-zielschiessen-weite',
    sommer: 'minispiele/kulisse-zielschiessen-weite',
    herbst: 'minispiele/kulisse-zielschiessen-weite-herbst',
    winter: 'minispiele/kulisse-zielschiessen-weite-winter',
  },
  'zielschiessen-kruege': {
    fruehling: 'minispiele/kulisse-zielschiessen-kruege',
    sommer: 'minispiele/kulisse-zielschiessen-kruege',
    herbst: 'minispiele/kulisse-zielschiessen-kruege-herbst',
    winter: 'minispiele/kulisse-zielschiessen-kruege-winter',
  },
} as const satisfies Readonly<Record<Festkulisse, Readonly<Record<Jahreszeit, BildId>>>>;

/** Bild der Kulisse in dieser Jahreszeit. */
export function festkulisse(kulisse: Festkulisse, jahreszeit: Jahreszeit): BildId {
  return FESTKULISSEN[kulisse][jahreszeit];
}
