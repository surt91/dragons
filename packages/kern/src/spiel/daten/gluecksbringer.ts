/**
 * Glücksbringer (ADR 0025, entschlackt nach ADR 0037): Gegenstände, die als Andenken im Hort des Drachen oder am
 * Gestüt aufbewahrt werden. Keine eigene Bonus- oder Wirkungsformel.
 */

export interface GluecksbringerDef {
  readonly name: string;
  /** Beschreibung (Zustand, ein Satz). */
  readonly beschreibung: string;
  /** Wem er gehört: dem Drachen, der ihn fand (`hort`), oder dem Gestüt. */
  readonly besitz: 'hort' | 'gestuet';
}

export const GLUECKSBRINGER = {
  kleeblatt: {
    name: 'Vierblättriges Kleeblatt', beschreibung: 'Zwischen den Pilzen im Wald gefunden, gepresst und in ein Stück Leder genäht.',
    besitz: 'hort',
  },
  kristallsplitter: {
    name: 'Kristallsplitter', beschreibung: 'Ein Splitter aus den Kristallhöhlen, der im Dunkeln sacht schimmert.',
    besitz: 'hort',
  },
  sturmglas: {
    name: 'Sturmglas', beschreibung: 'Ein Glas von den Nordklippen, in dem sich vor jedem Wetterwechsel Kristalle bilden.',
    besitz: 'gestuet',
  },
  hufeisen: {
    name: 'Hufeisen aus dem Burgbrunnen', beschreibung: 'Ein tellergroßes schmiedeeisernes Hufeisen, mit der Magnetangel aus dem alten Brunnen geholt.',
    besitz: 'gestuet',
  },
} as const satisfies Readonly<Record<string, GluecksbringerDef>>;
export type GlueckId = keyof typeof GLUECKSBRINGER;
export const GLUECK_IDS = Object.keys(GLUECKSBRINGER) as readonly GlueckId[];
