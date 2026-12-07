/**
 * Kulisse und Benennung des Zielschießens je Zielbahn (ADR 0018) – rein, ohne DOM. Die Mechanik ist dieselbe
 * (`schiessstand` im Kern, Zeit und Wertung je Bahn in `BAHN_REGEL`); hier steht, was der Spieler sieht und liest. Eine neue
 * Zielbahn meldet hier einen Typfehler.
 */
import type { Zielbahn } from '@drachen/kern';

export interface ZielKulisse {
  /** Titel des Minispiels. */
  readonly titel: string;
  /** Ein Ziel und die Mehrzahl. */
  readonly ziel: string;
  readonly ziele: string;
  /** Was der Spieler vor dem Start über die Bahn liest: wie sie sich von den anderen unterscheidet, ohne Zahlen. */
  readonly hinweis: string;
  /** Beschreibung des Bildes für Bildschirmleser. */
  readonly bild: string;
  /** Farben des Prospekts: Himmel oben und unten, Wiese der Bahn. */
  readonly himmel: readonly [string, string];
  readonly wiese: readonly [string, string];
}

export const ZIEL_KULISSE: Readonly<Record<Zielbahn, ZielKulisse>> = {
  scheiben: {
    titel: 'Scheibenschießen', ziel: 'Scheibe', ziele: 'Scheiben',
    hinweis: 'Scheiben sind klein und nah: Je näher der Mitte, desto mehr Punkte.',
    bild: 'Schießstand in der Tiefe: eine kleine Ringscheibe auf einem Holzbock, Windwimpel, vorn links dein Drache an der Brüstung.',
    himmel: ['#c9dbe0', '#efe3c8'], wiese: ['#a9b878', '#7f9658'],
  },
  weite: {
    titel: 'Weitschießen', ziel: 'Weitziel', ziele: 'Weitziele',
    hinweis: 'Weitziele stehen fern: Wind und Entfernung lenken den Odem stark ab.',
    bild: 'Lange Schießbahn: eine ferne Scheibe an einem hohen Mast, Windwimpel, vorn links dein Drache.',
    himmel: ['#bcd3dc', '#f2e2c0'], wiese: ['#b3b97a', '#8a9a5a'],
  },
  kruege: {
    titel: 'Krugschießen', ziel: 'Krug', ziele: 'Krüge',
    hinweis: 'Tonkrüge zerspringen nur voll geladen und mitten in den Bauch getroffen.',
    bild: 'Schießstand mit einem Tonkrug auf einer Bank, Windwimpel, vorn links dein Drache an der Brüstung.',
    himmel: ['#d6d3c4', '#f1dcb8'], wiese: ['#b4ad74', '#8d8a52'],
  },
};

/**
 * Was zum Schießstand gehört und in einer Kulisse fehlen kann: Wimpelkette und Windwimpel, die Wind-Anzeige und die
 * Brüstung, an der der Drache steht. Im Burgkeller der Ranken-Probe weht kein Wind, der Drache steht auf dem Boden.
 */
export interface ZielAusstattung {
  readonly wimpel: boolean;
  readonly wind: boolean;
  readonly bruestung: boolean;
}

/** Der Schießstand eines Festtags: alles da. */
export const STAND_AUSSTATTUNG: ZielAusstattung = { wimpel: true, wind: true, bruestung: true };

/**
 * Wie die Ziele aussehen: wie die Zielbahn sie vorgibt (Scheibe, Mast, Krug), als Dornenranke am Torbogen (Ranken-Probe)
 * oder als kalte Laterne an der Kette (Laternen-Probe, K10).
 */
export type ZielGestalt = 'bahn' | 'ranke' | 'laterne';

/** Was der Spieler über die Ziele liest. */
type Benennung = Pick<ZielKulisse, 'ziel' | 'ziele' | 'hinweis' | 'bild'>;

/** Benennung je Gestalt; `null`: die der Zielbahn (`ZIEL_KULISSE`). */
const ZIEL_GESTALT = {
  bahn: { benennung: null },
  ranke: {
    benennung: {
      ziel: 'Ranke', ziele: 'Ranken',
      hinweis: 'Die Ranken versperren den Torbogen: Brenn sie in beliebiger Reihenfolge weg. Je näher der roten Knospe, desto mehr Punkte.',
      bild: 'Burgkeller mit Torbögen, den vorderen versperren Dornenranken, die wie ein Vorhang vom Gewölbe bis fast auf den Boden hängen, an jeder eine rote Knospe auf anderer Höhe; vorn links dein Drache.',
    },
  },
  laterne: {
    benennung: {
      ziel: 'Laterne', ziele: 'Laternen',
      hinweis: 'Die Laternen hängen kalt an ihren Ketten: Entzünde sie in beliebiger Reihenfolge mit einem Funken. Je näher dem Docht, desto mehr Punkte.',
      bild: 'Steinerne Kammer, von der Decke hängen an Ketten drei bereifte Laternen auf verschiedenen Höhen, jede mit einem Docht in der Mitte; vorn links dein Drache.',
    },
  },
} as const satisfies Readonly<Record<ZielGestalt, { readonly benennung: Benennung | null }>>;

/** Benennung der Ziele: aus der Gestalt, sonst aus der Zielbahn. */
export function zielBenennung(bahn: Zielbahn, gestalt: ZielGestalt): Benennung {
  return ZIEL_GESTALT[gestalt].benennung ?? ZIEL_KULISSE[bahn];
}
