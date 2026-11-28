/**
 * Glücksbringer (Idee des Auftraggebers vom 2026-11-17: „vielleicht findet man ein vierblättriges Kleeblatt bei einem
 * Abenteuer“): Gegenstände, die den Ausgang einer **Expedition** beeinflussen – und nur den. Das ist eine bewusste,
 * auf Expeditionen begrenzte Ausnahme von der Regel „Gegenstände sind Schlüssel, nie Leistungsboni“ (ADR 0025): Sie
 * wirken nie auf Wettbewerbe, Training, Zucht oder Preise (Test).
 *
 * Ein Glücksbringer gehört entweder dem Drachen, der ihn gefunden hat (Hort; wirkt, wenn dieser Drache geht), oder dem
 * Gestüt (wirkt bei jeder Expedition). Jeder Drache trägt jeden höchstens einmal, das Gestüt ebenso. Die Wirkungen
 * zusammen sind begrenzt (`GLUECK_GRENZEN`). Inhalte und Zahlen vorläufig, abzunehmen.
 */

/** Was ein Glücksbringer auf einer Expedition tut: Punkte für die Chance, Anteil eines glänzenden Ausgangs, weniger Erschöpfung. */
export type GlueckWirkung =
  | { readonly art: 'chance'; readonly punkte: number }
  | { readonly art: 'guete'; readonly anteil: number }
  | { readonly art: 'schutz'; readonly faktor: number };

export interface GluecksbringerDef {
  readonly name: string;
  /** Beschreibung (Zustand, ein Satz). */
  readonly beschreibung: string;
  /** Wem er gehört: dem Drachen, der ihn fand (`hort`), oder dem Gestüt. */
  readonly besitz: 'hort' | 'gestuet';
  readonly wirkung: GlueckWirkung;
}

export const GLUECKSBRINGER = {
  kleeblatt: {
    name: 'Vierblättriges Kleeblatt', beschreibung: 'Zwischen den Pilzen im Wald gefunden, gepresst und in ein Stück Leder genäht.',
    besitz: 'hort', wirkung: { art: 'chance', punkte: 6 },
  },
  kristallsplitter: {
    name: 'Kristallsplitter', beschreibung: 'Ein Splitter aus den Kristallhöhlen, der im Dunkeln sacht schimmert.',
    besitz: 'hort', wirkung: { art: 'schutz', faktor: 0.5 },
  },
  sturmglas: {
    name: 'Sturmglas', beschreibung: 'Ein Glas von den Nordklippen, in dem sich vor jedem Wetterwechsel Kristalle bilden.',
    besitz: 'gestuet', wirkung: { art: 'guete', anteil: 0.1 },
  },
  hufeisen: {
    name: 'Hufeisen aus dem Burgbrunnen', beschreibung: 'Ein tellergroßes schmiedeeisernes Hufeisen, mit der Magnetangel aus dem alten Brunnen geholt.',
    besitz: 'gestuet', wirkung: { art: 'chance', punkte: 4 },
  },
} as const satisfies Readonly<Record<string, GluecksbringerDef>>;
export type GlueckId = keyof typeof GLUECKSBRINGER;
export const GLUECK_IDS = Object.keys(GLUECKSBRINGER) as readonly GlueckId[];

/**
 * Grenzen für alle Glücksbringer zusammen, je Wirkungsart: höchstens so viele Punkte, so viel Anteil „glänzend“, als
 * Faktor auf die Erschöpfung nicht unter diesen Wert.
 */
export const GLUECK_GRENZEN = { chance: 10, guete: 0.2, schutz: 0.5 } as const satisfies Readonly<Record<GlueckWirkung['art'], number>>;

/** Wirkung in Worten für die Planung (die Chance zeigt die Planung als Punkte). */
export const GLUECK_WIRKUNG_WORT = {
  chance: null, guete: 'öfter glänzend', schutz: 'weniger Erschöpfung',
} as const satisfies Readonly<Record<GlueckWirkung['art'], string | null>>;
