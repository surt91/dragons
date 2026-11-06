import type { AllelId, AttributId, LocusId, Wirkung } from '../genetik/typen.ts';

export type ErbkrankheitId = 'glutlosigkeit' | 'schuppenfaeule' | 'fluegelkruemmung' | 'bruechigesHorn' | 'kuemmerwuchs';

export interface ErbkrankheitDef {
  readonly id: ErbkrankheitId;
  readonly name: string;
  readonly locus: LocusId;
  readonly allel: AllelId;
  /** rezessiv: nur reinerbig; intermediär: mischerbig halbe Wirkung. */
  readonly erbgang: 'rezessiv' | 'intermediaer';
  readonly beschreibung: string;
  /** Zuschläge auf Attribute bei voller Ausprägung. */
  readonly wirkung: Wirkung;
  /** Faktoren auf Attribute (0 = funktionslos). */
  readonly faktoren?: Readonly<Partial<Record<AttributId, number>>>;
  /** Faktor auf die Körpergröße im Aussehen. */
  readonly groessenFaktor?: number;
  /** Polygene Modulation: Schwere wächst mit der Spannweite. */
  readonly modulation?: 'spannweite';
}

/**
 * Benannte Erbkrankheiten (genetik.md). Statt eigener Loci sind Glutlosigkeit, Schuppenfäule und
 * Kümmerwuchs funktionslose Allele an den zuständigen Genen (GLAND, SCHUP, MASS).
 */
export const ERBKRANKHEITEN: readonly ErbkrankheitDef[] = [
  {
    id: 'glutlosigkeit', name: 'Glutlosigkeit', locus: 'GLAND', allel: 'g', erbgang: 'rezessiv',
    beschreibung: 'Elementdrüse funktionslos, kein Odem.',
    wirkung: {}, faktoren: { odemKraft: 0, odemReichweite: 0 },
  },
  {
    id: 'schuppenfaeule', name: 'Schuppenfäule-Anfälligkeit', locus: 'SCHUP', allel: 'faeule', erbgang: 'rezessiv',
    beschreibung: 'Panzerung und Glanz ↓, häufiger krank.',
    wirkung: { panzerung: -15, glanz: -35, konstitution: -10 },
  },
  {
    id: 'fluegelkruemmung', name: 'Flügelkrümmung', locus: 'WKRUEM', allel: 'k', erbgang: 'rezessiv',
    beschreibung: 'Flugleistung ↓; je größer die Spannweite, desto schwerer. Bei Flügellosen verdeckt.',
    wirkung: { geschwindigkeit: -12, wendigkeit: -10, symmetrie: -12 }, modulation: 'spannweite',
  },
  {
    id: 'bruechigesHorn', name: 'Brüchiges Horn', locus: 'HBRUCH', allel: 'b', erbgang: 'intermediaer',
    beschreibung: 'Hörner splittern, Abzug auf Schauen.',
    wirkung: { symmetrie: -10 },
  },
  {
    id: 'kuemmerwuchs', name: 'Kümmerwuchs', locus: 'MASS', allel: 'kuemmer', erbgang: 'rezessiv',
    beschreibung: 'Endgröße stark reduziert.',
    wirkung: { masse: -25, staerke: -8, konstitution: -5 }, groessenFaktor: 0.75,
  },
];
