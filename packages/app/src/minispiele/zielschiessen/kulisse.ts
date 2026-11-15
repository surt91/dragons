/**
 * Kulisse und Benennung des Zielschießens je Zielbahn (ADR 0018) – rein, ohne DOM. Die Mechanik ist dieselbe
 * (`logik.ts`, Zeit und Wertung je Bahn in `BAHN_REGEL`); hier steht, was der Spieler sieht und liest. Eine neue
 * Zielbahn meldet hier einen Typfehler.
 */
import type { Zielbahn } from '@drachen/kern';

export interface ZielKulisse {
  /** Titel des Minispiels. */
  readonly titel: string;
  /** Ein Ziel und die Mehrzahl. */
  readonly ziel: string;
  readonly ziele: string;
  /** Wie das Ziel gezeichnet wird: Scheibe auf dem Bock, Scheibe am hohen Mast oder Tonkrug auf dem Pfosten. */
  readonly form: 'scheibe' | 'mast' | 'krug';
  /** Was der Spieler vor dem Start über die Bahn liest (ein Satz, ohne Zahlen). */
  readonly hinweis: string;
  /** Beschreibung des Bildes für Bildschirmleser. */
  readonly bild: string;
  /** Farben des Prospekts: Himmel oben und unten, Wiese der Bahn. */
  readonly himmel: readonly [string, string];
  readonly wiese: readonly [string, string];
}

export const ZIEL_KULISSE: Readonly<Record<Zielbahn, ZielKulisse>> = {
  scheiben: {
    titel: 'Scheibenschießen', ziel: 'Scheibe', ziele: 'Scheiben', form: 'scheibe',
    hinweis: 'Kleine Scheiben, nah am Stand: Es zählt, wie nah du der Mitte kommst.',
    bild: 'Schießstand in der Tiefe: kleine Ringscheiben auf Holzböcken, ein Windwimpel, vorn links dein Drache an der Brüstung.',
    himmel: ['#c9dbe0', '#efe3c8'], wiese: ['#a9b878', '#7f9658'],
  },
  weite: {
    titel: 'Weitschießen', ziel: 'Weitziel', ziele: 'Weitziele', form: 'mast',
    hinweis: 'Ferne Ziele an hohen Masten: Halte gegen den Wind vor und ziele höher, wo der Odem nicht hinreicht.',
    bild: 'Lange Schießbahn: ferne Scheiben an hohen Masten, die Linie der Reichweite im Gras, ein Windwimpel, vorn links dein Drache.',
    himmel: ['#bcd3dc', '#f2e2c0'], wiese: ['#b3b97a', '#8a9a5a'],
  },
  kruege: {
    titel: 'Krugschießen', ziel: 'Krug', ziele: 'Krüge', form: 'krug',
    hinweis: 'Große Tonkrüge: Nur voll geladen und mitten in den Bauch zerspringen sie. Die Zeit je Krug ist knapp.',
    bild: 'Schießstand mit Tonkrügen auf Pfosten, ein Windwimpel, vorn links dein Drache an der Brüstung.',
    himmel: ['#d6d3c4', '#f1dcb8'], wiese: ['#b4ad74', '#8d8a52'],
  },
};
