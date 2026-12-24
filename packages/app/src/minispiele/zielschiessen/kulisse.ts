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
 * bzw. vor der Stammhöhlung der alten Eiche („Der Name im Moos“, P3; Vorhang je Ort `RANKEN_VORHANG`), als kalte Laterne an der Kette (Laternen-Probe, K10) oder als Eisstück auf dem Firn (Firn-Probe, ADR 0045).
 */
export type ZielGestalt = 'bahn' | 'ranke' | 'eichenranke' | 'laterne' | 'eis';

/** Gestalten, deren Ziele Dornenranken sind (`zielschiessen/ranken.ts`): je Ort ein eigener Vorhang. */
export type RankenGestalt = Extract<ZielGestalt, 'ranke' | 'eichenranke'>;

/** Was der Spieler über die Ziele liest. */
type Benennung = Pick<ZielKulisse, 'ziel' | 'ziele' | 'hinweis' | 'bild'>;

/** Benennung je Gestalt; `null`: die der Zielbahn (`ZIEL_KULISSE`). */
const ZIEL_GESTALT = {
  bahn: { benennung: null },
  ranke: {
    benennung: {
      ziel: 'Ranke', ziele: 'Ranken',
      hinweis: 'Die Ranken versperren den Torbogen: Brenn sie in beliebiger Reihenfolge weg. Je näher der hell umrandeten Knospe, desto stärker der Treffer.',
      bild: 'Burgkeller mit Torbögen, den vorderen versperren Dornenranken, die wie ein Vorhang vom Gewölbe bis fast auf den Boden hängen, an jeder eine rote Knospe auf anderer Höhe; vorn links dein Drache.',
    },
  },
  eichenranke: {
    benennung: {
      ziel: 'Ranke', ziele: 'Ranken',
      hinweis: 'Die Ranken versperren die Höhlung der alten Eiche: Brenn sie in beliebiger Reihenfolge weg. Je näher der hell umrandeten Knospe, desto stärker der Treffer.',
      bild: 'Bereifte alte Eiche im Winterwald, vor ihrer großen Stammhöhlung hängen Dornenranken wie ein Vorhang bis fast auf den Boden, an jeder eine rote Knospe auf anderer Höhe; vorn links dein Drache.',
    },
  },
  laterne: {
    benennung: {
      ziel: 'Laterne', ziele: 'Laternen',
      hinweis: 'Die Laternen hängen kalt an ihren Ketten: Entzünde sie in beliebiger Reihenfolge mit einem Funken. Je näher dem Docht, desto stärker der Treffer.',
      bild: 'Steinerne Kammer, von der Decke hängen an Ketten drei bereifte Laternen auf verschiedenen Höhen, jede mit einem Docht in der Mitte; vorn links dein Drache.',
    },
  },
  eis: {
    benennung: {
      ziel: 'Eisstück', ziele: 'Eisstücke',
      hinweis: 'Die Eisstücke ragen fest aus dem Firn: Brich sie in beliebiger Reihenfolge mit Odem. Je näher dem blauen Kern, desto stärker der Treffer.',
      bild: 'Verschneiter Krater hoch über den Wolken, auf dem Firn liegen drei kantige Eisstücke mit blauem Kern; vorn links dein Drache.',
    },
  },
} as const satisfies Readonly<Record<ZielGestalt, { readonly benennung: Benennung | null }>>;

/**
 * Wie die Ziele einer Probe „alle Ziele“ fallen (ADR 0045), je Gestalt: Name, Artikel der Eins, was der Spieler tun
 * soll, was ein starker Treffer bewirkt und wie gefallene Ziele heißen.
 */
export interface ZieleFallen {
  readonly ziel: string;
  readonly ziele: string;
  /** Artikel der Eins („eine Ranke“). */
  readonly ein: string;
  /** Auftrag mit der Zahl der Ziele als Wort („Brenn alle drei Ranken weg.“). */
  readonly auftrag: (zahl: string) => string;
  /** Was ein Treffer ab dem Mindest-Ring tut („setzt eine Ranke in Brand“). */
  readonly treffer: string;
  /** Gefallene Ziele („verbrannt“). */
  readonly gefallen: string;
  /** Was ein offenes Ziel noch tut, in Einzahl und Mehrzahl („steht noch“, „stehen noch“). */
  readonly offen: readonly [string, string];
}

/** Dornenranken fallen überall gleich, ob am Torbogen oder an der Eiche. */
const RANKEN_FALLEN: ZieleFallen = {
  ziel: 'Ranke', ziele: 'Ranken', ein: 'eine', auftrag: (zahl) => `Brenn alle ${zahl} Ranken weg.`, treffer: 'setzt eine Ranke in Brand', gefallen: 'verbrannt',
  offen: ['steht noch', 'stehen noch'],
};

export const ZIELE_FALLEN = {
  bahn: {
    ziel: 'Ziel', ziele: 'Ziele', ein: 'ein', auftrag: (zahl) => `Triff alle ${zahl} Ziele.`, treffer: 'wirft ein Ziel um', gefallen: 'getroffen',
    offen: ['steht noch', 'stehen noch'],
  },
  ranke: RANKEN_FALLEN,
  eichenranke: RANKEN_FALLEN,
  laterne: {
    ziel: 'Laterne', ziele: 'Laternen', ein: 'eine', auftrag: (zahl) => `Entzünde alle ${zahl} Laternen.`, treffer: 'entzündet eine Laterne', gefallen: 'entzündet',
    offen: ['ist noch kalt', 'sind noch kalt'],
  },
  eis: {
    ziel: 'Eisstück', ziele: 'Eisstücke', ein: 'ein', auftrag: (zahl) => `Brich alle ${zahl} Eisstücke.`, treffer: 'bricht ein Eisstück', gefallen: 'gebrochen',
    offen: ['steht noch', 'stehen noch'],
  },
} as const satisfies Readonly<Record<ZielGestalt, ZieleFallen>>;

/** Benennung der Ziele: aus der Gestalt, sonst aus der Zielbahn. */
export function zielBenennung(bahn: Zielbahn, gestalt: ZielGestalt): Benennung {
  return ZIEL_GESTALT[gestalt].benennung ?? ZIEL_KULISSE[bahn];
}
