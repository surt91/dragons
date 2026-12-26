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

/** Fassung einer Jahreszeit; `offen`: Das eigene Bild fehlt noch (design/grafik/bilder-offen.md), solange steht `bild` da. */
export interface Fassung {
  readonly bild: BildId;
  readonly offen: boolean;
}

const gemalt = (bild: BildId): Fassung => ({ bild, offen: false });
const offen = (bild: BildId): Fassung => ({ bild, offen: true });

export const FESTKULISSEN = {
  schau: {
    fruehling: gemalt('minispiele/kulisse-schau'),
    sommer: offen('minispiele/kulisse-schau'),
    herbst: offen('minispiele/kulisse-schau'),
    winter: offen('minispiele/kulisse-schau'),
  },
  kampf: {
    fruehling: gemalt('minispiele/kulisse-kampf'),
    sommer: gemalt('minispiele/kulisse-kampf'),
    herbst: offen('minispiele/kulisse-kampf'),
    winter: offen('minispiele/kulisse-kampf'),
  },
  'zielschiessen-scheiben': {
    fruehling: gemalt('minispiele/kulisse-zielschiessen-scheiben'),
    sommer: gemalt('minispiele/kulisse-zielschiessen-scheiben'),
    herbst: offen('minispiele/kulisse-zielschiessen-scheiben'),
    winter: offen('minispiele/kulisse-zielschiessen-scheiben'),
  },
  'zielschiessen-weite': {
    fruehling: gemalt('minispiele/kulisse-zielschiessen-weite'),
    sommer: gemalt('minispiele/kulisse-zielschiessen-weite'),
    herbst: offen('minispiele/kulisse-zielschiessen-weite'),
    winter: offen('minispiele/kulisse-zielschiessen-weite'),
  },
  'zielschiessen-kruege': {
    fruehling: gemalt('minispiele/kulisse-zielschiessen-kruege'),
    sommer: gemalt('minispiele/kulisse-zielschiessen-kruege'),
    herbst: offen('minispiele/kulisse-zielschiessen-kruege'),
    winter: offen('minispiele/kulisse-zielschiessen-kruege'),
  },
} as const satisfies Readonly<Record<Festkulisse, Readonly<Record<Jahreszeit, Fassung>>>>;

/** Bild der Kulisse in dieser Jahreszeit. */
export function festkulisse(kulisse: Festkulisse, jahreszeit: Jahreszeit): BildId {
  return FESTKULISSEN[kulisse][jahreszeit].bild;
}
