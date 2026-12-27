/**
 * Eigener Festtag auf dem Gestüt (ADR 0049): Stufen, Ausschreibungen und Texte des Hoffests. Alle Zahlen und Texte sind
 * vorläufig und vom Auftraggeber abzunehmen.
 */
import type { Disziplin, Liga, Rennklasse } from '../id-typen.ts';
import { RIVALEN_MIT_GESICHT } from './rivalen.ts';
import { LIGEN, type RivaleId, type Wettbewerbsmodus } from './wettbewerb.ts';

export const FEST_STUFEN = ['klein', 'mittel', 'gross'] as const;
export type FestStufe = (typeof FEST_STUFEN)[number];

export interface FestStufeDef {
  readonly name: string;
  /** Liga, als deren Wettbewerb das Fest ausgeschrieben ist: bestimmt die Gegner. */
  readonly liga: Liga;
  readonly rufMindestens: number;
  /** Preisgeld für Platz 1, 2, 3; das Gestüt stiftet die Summe. */
  readonly preisgeld: readonly [number, number, number];
  /** Bewirtung: Grundpreis (`preisNachGrad`). */
  readonly bewirtung: number;
  /** Unterbringung je Gast: Grundpreis (`preisNachGrad`). */
  readonly jeGast: number;
  readonly gaesteHoechstens: number;
  /** Ruf nach dem Fest, höchstens bis `rufBis`. */
  readonly ruf: number;
  /** Ab diesem Ruf bringt das Fest keinen mehr: der Deckel der Liga, nur beim Kleinen Hoffest höher. */
  readonly rufBis: number;
  /** Punkte im Verhältnis zu jedem Gast (`VERHAELTNIS_STUFEN`). */
  readonly verhaeltnis: number;
}

/**
 * Die Stufen des Fests. Bewirtung und Gäste sind so bemessen, dass auch dann Gold fehlt, wenn jede eigene Anmeldung den
 * ersten Preis holt (Test „bleibt immer eine Ausgabe“).
 */
export const FEST_STUFE = {
  klein: { name: 'Kleines Hoffest', liga: 'dorf', rufMindestens: 15, preisgeld: [200, 120, 80], bewirtung: 500, jeGast: 60, gaesteHoechstens: 2, ruf: 2, rufBis: 40, verhaeltnis: 2 },
  mittel: { name: 'Großes Hoffest', liga: 'regional', rufMindestens: 25, preisgeld: [400, 240, 160], bewirtung: 1000, jeGast: 120, gaesteHoechstens: 3, ruf: 5, rufBis: LIGEN.regional.rufBis, verhaeltnis: 3 },
  gross: { name: 'Prunkfest', liga: 'koeniglich', rufMindestens: 60, preisgeld: [800, 480, 320], bewirtung: 2000, jeGast: 250, gaesteHoechstens: 4, ruf: 7, rufBis: LIGEN.koeniglich.rufBis, verhaeltnis: 4 },
} as const satisfies Readonly<Record<FestStufe, FestStufeDef>>;

export const FEST_ARTEN = ['schau', 'flugrennen', 'bodenrennen', 'zielschiessen', 'kampf'] as const;
export type FestArt = (typeof FEST_ARTEN)[number];

export interface FestArtDef {
  readonly name: string;
  readonly disziplin: Disziplin;
  readonly rennklasse: Rennklasse | null;
  readonly modus: Wettbewerbsmodus;
}

/** Was ausgeschrieben werden kann: je Fest genau ein Wettbewerb. */
export const FEST_ART = {
  schau: { name: 'Schau', disziplin: 'schau', rennklasse: null, modus: 'feld' },
  flugrennen: { name: 'Flugrennen', disziplin: 'rennen', rennklasse: 'flug', modus: 'feld' },
  bodenrennen: { name: 'Bodenrennen', disziplin: 'rennen', rennklasse: 'boden', modus: 'feld' },
  zielschiessen: { name: 'Zielschießen', disziplin: 'zielschiessen', rennklasse: null, modus: 'feld' },
  kampf: { name: 'Kampfturnier', disziplin: 'kampf', rennklasse: null, modus: 'turnier' },
} as const satisfies Readonly<Record<FestArt, FestArtDef>>;

/** Name des Fests in Kalender, Titeln und Briefen. */
export const FEST_NAME = 'Hoffest';

/** Wochen zwischen Einladung und Fest (fällt der Termin auf einen Festtag, eine Woche mehr). */
export const FEST_VORLAUF = 2;

/** Was ausgeschrieben ist: Stufe, Wettbewerb und Gäste in der Reihenfolge von `RIVALEN_MIT_GESICHT`. */
export interface Ausschreibung {
  readonly stufe: FestStufe;
  readonly art: FestArt;
  readonly gaeste: readonly RivaleId[];
}

/** Schlüssel einer Ausschreibung. Er steht in gespeicherten Kennungen: Sein Aufbau ändert sich nur mit einer Migration. */
export function ausschreibungsSchluessel(a: Ausschreibung): string {
  return `${a.stufe}-${a.art}-${a.gaeste.join('.')}`;
}

/** Alle möglichen Ausschreibungen nach Schlüssel. Kennungen werden hier gesucht, nie zerlegt. */
export const AUSSCHREIBUNGEN: ReadonlyMap<string, Ausschreibung> = new Map(
  FEST_STUFEN.flatMap((stufe) => FEST_ARTEN.flatMap((art) => gruppen(RIVALEN_MIT_GESICHT).map((gaeste): [string, Ausschreibung] => {
    const a = { stufe, art, gaeste };
    return [ausschreibungsSchluessel(a), a];
  }))),
);

/** Alle nicht leeren Teilmengen, jeweils in der Reihenfolge der Liste. */
function gruppen<T>(liste: readonly T[]): T[][] {
  return liste.reduce<T[][]>((bisher, x) => [...bisher, ...bisher.map((g) => [...g, x])], [[]]).filter((g) => g.length > 0);
}

export const FEST_GRUENDE = {
  steht: 'Das nächste Hoffest steht schon im Kalender.',
  einmalImJahr: 'Dieses Jahr gab es schon ein Hoffest.',
  ruf: 'Dafür brauchst du Ruf {ruf}.',
  keinGast: 'Lade mindestens einen Gast ein.',
  zuVieleGaeste: 'Mehr als {anzahl} Gäste kannst du hier nicht unterbringen.',
  unbekannterGast: 'Diesen Züchter kennst du noch nicht.',
  geld: 'Nicht genug Geld für das Fest.',
} as const;

/** Folge-Zeile im Dankesbrief, wenn das Fest keinen Ruf mehr bringt. */
export const FEST_OHNE_RUF = 'Kein Ruf mehr aus einem Fest dieser Größe';

/** Brief des Stallburschen in der Woche des Fests. */
export const FEST_BRIEF = {
  betreff: 'Heute ist Hoffest',
  text: 'Die Girlanden hängen, und in der Küche dampfen die Töpfe. Die ersten Gäste sind schon da: {gaeste}.\n\n'
    + 'Auf dem Hof ist alles bereit. Such dir aus, welche von unseren Drachen antreten.',
} as const;
