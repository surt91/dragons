/**
 * Was Krämer Kaspar ankauft (ADR 0055): je Jahreszeit und Nahziel eine einfache Ware, die ein Ausflug nebenbei bringt.
 * Alle Zahlen und Texte sind vorläufig und vom Auftraggeber abzunehmen.
 */
import type { Jahreszeit } from '../id-typen.ts';
import type { AusflugszielId } from './ausfluege.ts';

/** Ziele, die jeder Drache ab dem Jungtier zu Fuß erreicht; nur dort sucht Kaspar etwas. */
export const KRAEMER_ZIELE = ['wald', 'kueste', 'bergsee', 'ruinen'] as const satisfies readonly AusflugszielId[];
export type KraemerZiel = (typeof KRAEMER_ZIELE)[number];

export const KRAEMER_ANKAUF = {
  /** Gold je Portion, auf jedem Schwierigkeitsgrad gleich (wie das Gold aus Ausflugsszenen). */
  preis: 15,
  /** Portionen je Jahreszeit; weniger als `BESONDERE_TAGE.jeJahreszeit`, damit ein Tag frei bleibt. */
  jeJahreszeit: 2,
  /** So viele Jahreszeiten nach dem Fund nimmt Kaspar eine Ware noch. */
  nachfrist: 1,
} as const;

/** Reihenfolge der Jahreszeiten im Wechsel der Ziele: Innerhalb eines Jahres kommt jedes Ziel einmal dran. */
export const KRAEMER_WECHSEL = { fruehling: 0, sommer: 1, herbst: 2, winter: 3 } as const satisfies Readonly<Record<Jahreszeit, number>>;

export interface KraemerWare {
  readonly name: string;
  /** Eine Portion im Akkusativ: „einen Korb Morcheln“. */
  readonly portion: string;
  /** Wofür Kaspar sie braucht, in seinen Worten (ohne Anführungszeichen). */
  readonly wunsch: string;
}

export const KRAEMER_WAREN = {
  fruehling: {
    wald: { name: 'Morcheln', portion: 'einen Korb Morcheln', wunsch: 'Morcheln, solange der Waldboden noch feucht ist. Getrocknet halten sie bis zum Winter.' },
    kueste: { name: 'Strandkiesel', portion: 'einen Beutel Strandkiesel', wunsch: 'Flache Kiesel von der Küste. Die Kinder legen damit Muster vor meine Tür.' },
    bergsee: { name: 'Brunnenkresse', portion: 'ein Bund Brunnenkresse', wunsch: 'Brunnenkresse vom Bergsee. Nach dem Winter will jeder etwas Grünes.' },
    ruinen: { name: 'Veilchen', portion: 'ein Körbchen Veilchen', wunsch: 'Veilchen von den alten Mauern. Daraus koche ich Sirup.' },
  },
  sommer: {
    wald: { name: 'Heidelbeeren', portion: 'einen Eimer Heidelbeeren', wunsch: 'Heidelbeeren aus dem Wald. Drei Gläser sind schon versprochen.' },
    kueste: { name: 'Strandflieder', portion: 'einen Strauß Strandflieder', wunsch: 'Strandflieder zum Trocknen. Der hält seine Farbe das ganze Jahr.' },
    bergsee: { name: 'Bergminze', portion: 'ein Bund Bergminze', wunsch: 'Bergminze vom Seeufer. Bei der Hitze trinken alle kalten Tee.' },
    ruinen: { name: 'Wilder Thymian', portion: 'ein Bund wilden Thymian', wunsch: 'Wilder Thymian aus dem Burghof. Der duftet durch das ganze Regal.' },
  },
  herbst: {
    wald: { name: 'Haselnüsse', portion: 'einen Sack Haselnüsse', wunsch: 'Haselnüsse, ehe die Eichhörnchen alle haben.' },
    kueste: { name: 'Treibholz', portion: 'einen Arm voll Treibholz', wunsch: 'Treibholz von der Küste. Der Tischler macht Kleiderhaken daraus.' },
    bergsee: { name: 'Schilfrohr', portion: 'ein Bündel Schilfrohr', wunsch: 'Schilfrohr vom Bergsee. Vor dem Winter flicken alle ihre Körbe.' },
    ruinen: { name: 'Hagebutten', portion: 'einen Korb Hagebutten', wunsch: 'Hagebutten von der Burghecke. Das Mus hält gesund, sagt meine Mutter.' },
  },
  winter: {
    wald: { name: 'Kiefernzapfen', portion: 'einen Sack Kiefernzapfen', wunsch: 'Trockene Kiefernzapfen. Nichts bringt den Ofen schneller in Gang.' },
    kueste: { name: 'Bernsteinkrümel', portion: 'ein Döschen Bernsteinkrümel', wunsch: 'Bernsteinkrümel, wie sie nach den Winterstürmen liegen. Zum Räuchern, nicht zum Prahlen.' },
    bergsee: { name: 'Eiszapfen', portion: 'eine Kiste Eiszapfen', wunsch: 'Eis vom Bergsee, gut in Stroh gepackt. Mein Keller soll bis zum Sommer kühl bleiben.' },
    ruinen: { name: 'Mistelzweige', portion: 'ein Bündel Mistelzweige', wunsch: 'Mistelzweige aus den Bäumen am Burghof. Kein Türrahmen im Dorf soll leer bleiben.' },
  },
} as const satisfies Readonly<Record<Jahreszeit, Readonly<Record<KraemerZiel, KraemerWare>>>>;

export const KRAEMER_TEXTE = {
  nichtsDabei: 'Du hast gerade nichts für Kaspar dabei.',
  mitgebracht: 'Für Krämer Kaspar mitgebracht: {portion}',
} as const;
