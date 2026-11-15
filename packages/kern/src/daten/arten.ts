import type { AllelId, LocusId } from '../genetik/typen.ts';
import type { ArtId } from './referenz-aussehen.ts';

export type Frequenzen = Readonly<Record<AllelId, number>>;

/** Gekoppelte Allele, die in einer Art meist gemeinsam auf einem Strang liegen (Kopplungsungleichgewicht). */
export interface HaplotypBlock {
  readonly loci: readonly LocusId[];
  readonly haplotypen: readonly { readonly allele: Readonly<Record<LocusId, AllelId>>; readonly anteil: number }[];
}

/**
 * Eine Art ist ein Gen-Cluster: typische Allelfrequenzen statt einer fest verdrahteten Klasse.
 * Loci ohne Angabe verwenden die Standardfrequenzen des Locus (daten/loci.ts).
 */
export interface ArtDef {
  readonly id: ArtId;
  readonly name: string;
  readonly latein: string;
  readonly habitat: string;
  readonly frequenzen: Readonly<Record<LocusId, Frequenzen>>;
  readonly haplotypen?: readonly HaplotypBlock[];
}

/** Hauptgen-Verteilung um eine Stufe (0–5): Nachbarstufen häufig, Spitzenallele selten. */
function stufe(k: number): Frequenzen {
  const f: Record<string, number> = {};
  const add = (s: number, p: number) => {
    const id = `h${Math.max(0, Math.min(5, s))}`;
    f[id] = (f[id] ?? 0) + p;
  };
  add(k - 1, 0.2);
  add(k, 0.55);
  add(k + 1, 0.2);
  add(k + 2, 0.05);
  return f;
}

/** Vierstufige Wesens- und Zuchtgene (s0–s3). */
function vier(k: 0 | 1 | 2 | 3): Frequenzen {
  switch (k) {
    case 0: return { s0: 0.6, s1: 0.3, s2: 0.1 };
    case 1: return { s0: 0.2, s1: 0.55, s2: 0.2, s3: 0.05 };
    case 2: return { s0: 0.05, s1: 0.2, s2: 0.55, s3: 0.2 };
    case 3: return { s1: 0.05, s2: 0.35, s3: 0.6 };
  }
}

const MASSE = { h1: 0.2, h2: 0.53, h3: 0.2, h4: 0.05, kuemmer: 0.02 };
const leib = (id: string) => ({ [id]: 0.7, [`${id}-gedrungen`]: 0.15, [`${id}-gestreckt`]: 0.15 });

export const ARTEN: Readonly<Record<ArtId, ArtDef>> = {
  glutdrache: {
    id: 'glutdrache', name: 'Glutdrache', latein: 'Draco ignifer', habitat: 'Vulkanhöhle',
    frequenzen: {
      LIMB: { vier: 1 }, WING: { W: 1 },
      WSHAPE: { segel: 0.9, sichel: 0.09, urschwinge: 0.01 },
      WSPAN: { mittel: 0.7, weit: 0.15, kurz: 0.15 },
      BODY: leib('glut'), DORS: { stacheln: 0.95, platten: 0.05 }, TAIL: { spaten: 0.88, keule: 0.12 },
      HEAD: { glut: 1 }, HORN: { gebogen: 0.9, gerade: 0.07, stummel: 0.03 },
      SNOUT: { normal: 0.7, fein: 0.15, stumpf: 0.15 }, CREST: { kein: 0.88, klein: 0.12 },
      ELEM: { feuer: 0.98, licht: 0.02 },
      HUE: { glutrot: 0.7, karmin: 0.15, orange: 0.15 }, IRI: { matt: 0.98, perl: 0.02 },
      PAT: { flecken: 0.85, streifen: 0.1, netz: 0.05 }, PSCALE: { mittel: 0.7, grob: 0.15, klein: 0.15 },
      PCONT: { deutlich: 0.6, mittel: 0.2, stark: 0.2 },
      STR: stufe(3), MASS: MASSE, ARM: stufe(2), END: stufe(2), SPD: stufe(1), AGI: stufe(1),
      BRK: stufe(3), BRW: stufe(2), PRE: stufe(2), CONST: stufe(2), INT: stufe(2),
      THORAX: { breit: 0.45, normal: 0.5, flach: 0.05 },
      BRAVE: vier(2), CALM: vier(1), AMBI: vier(2),
      FERT: vier(1), CLUTCH: { s0: 0.5, s1: 0.4, s2: 0.1 }, LIFE: vier(2), CARE: vier(2),
    },
    haplotypen: [{
      // Feuerdrüse und Jähzorn liegen 4 cM auseinander und werden meist gemeinsam vererbt.
      loci: ['GLAND', 'AGGR'],
      haplotypen: [
        { allele: { GLAND: 'G+', AGGR: 's3' }, anteil: 0.6 },
        { allele: { GLAND: 'G+', AGGR: 's2' }, anteil: 0.1 },
        { allele: { GLAND: 'G', AGGR: 's1' }, anteil: 0.2 },
        { allele: { GLAND: 'G', AGGR: 's2' }, anteil: 0.07 },
        { allele: { GLAND: 'g', AGGR: 's1' }, anteil: 0.03 },
      ],
    }],
  },
  wyvern: {
    id: 'wyvern', name: 'Wyvern', latein: 'Wyvernus aculeatus', habitat: 'Klippenhorst',
    frequenzen: {
      LIMB: { zwei: 1 }, WING: { W: 1 },
      WSHAPE: { sichel: 1 }, WSPAN: { gross: 0.7, weit: 0.2, riesig: 0.1 },
      BODY: leib('wyvern'), DORS: { stacheln: 0.9, keine: 0.1 }, TAIL: { stachel: 0.95, spaten: 0.05 },
      HEAD: { wyvern: 1 }, HORN: { gerade: 0.85, nadel: 0.1, stummel: 0.05 },
      SNOUT: { spitz: 0.7, lang: 0.3 }, CREST: { hoch: 0.73, klein: 0.15, praechtig: 0.12 },
      ELEM: { gift: 0.98, wind: 0.02 },
      HUE: { tuerkis: 0.7, jade: 0.15, petrol: 0.15 }, IRI: { matt: 0.95, perl: 0.05 },
      PAT: { streifen: 0.85, netz: 0.1, flecken: 0.05 }, PSCALE: { klein: 0.7, fein: 0.15, mittel: 0.15 },
      PCONT: { stark: 0.6, deutlich: 0.2, grell: 0.2 },
      STR: stufe(1), MASS: MASSE, ARM: stufe(1), END: stufe(3), SPD: stufe(3), AGI: stufe(3),
      BRK: stufe(1), BRW: stufe(2), PRE: stufe(2), CONST: stufe(1), INT: stufe(2),
      NERV: { 'm-': 0.1, m0: 0.4, 'm+': 0.4, 'm++': 0.1 },
      SCHUP: { duenn: 0.4, normal: 0.5, dick: 0.05, faeule: 0.05 },
      AGGR: vier(1), BRAVE: vier(1), CALM: vier(1), AMBI: vier(2),
      FERT: vier(2), CLUTCH: vier(1), LIFE: vier(1), CARE: vier(1),
    },
  },
  funkendrache: {
    id: 'funkendrache', name: 'Funkendrache', latein: 'Draco scintillans', habitat: 'Blütenhain',
    frequenzen: {
      LIMB: { vier: 1 }, WING: { W: 1 },
      WSHAPE: { faecher: 0.85, sichel: 0.14, urschwinge: 0.01 },
      WSPAN: { weit: 0.7, mittel: 0.2, gross: 0.1 },
      BODY: leib('funken'), DORS: { stacheln: 0.8, keine: 0.2 }, TAIL: { spaten: 0.9, quaste: 0.1 },
      HEAD: { funken: 1 }, HORN: { nadel: 0.85, gerade: 0.1, geweih: 0.05 },
      SNOUT: { fein: 0.7, normal: 0.15, lang: 0.15 }, CREST: { klein: 0.8, hoch: 0.1, kein: 0.1 },
      ELEM: { licht: 0.98, feuer: 0.02 },
      HUE: { gold: 0.7, bernstein: 0.15, zitrin: 0.15 }, SAT: { normal: 0.7, satt: 0.2, matt: 0.1 },
      ALB: { A: 0.95, a: 0.05 }, IRI: { opal: 0.9, perl: 0.07, matt: 0.03 },
      PAT: { flecken: 0.8, streifen: 0.15, netz: 0.05 }, PSCALE: { fein: 0.7, klein: 0.2, mittel: 0.1 },
      PCONT: { schwach: 0.6, zart: 0.25, mittel: 0.15 },
      STR: stufe(1), MASS: MASSE, ARM: stufe(1), END: stufe(2), SPD: stufe(2), AGI: stufe(3),
      BRK: stufe(1), BRW: stufe(2), PRE: stufe(3), CONST: stufe(2), INT: stufe(3),
      NERV: { 'm-': 0.1, m0: 0.45, 'm+': 0.35, 'm++': 0.1 },
      HIRN: { klein: 0.1, normal: 0.5, gross: 0.4 },
      AGGR: vier(0), BRAVE: vier(1), CALM: vier(2), AMBI: vier(1),
      FERT: vier(2), CLUTCH: { s1: 0.1, s2: 0.5, s3: 0.4 }, LIFE: vier(1), CARE: vier(2),
    },
  },
  lindwurm: {
    id: 'lindwurm', name: 'Lindwurm', latein: 'Vermis lapideus', habitat: 'Felsengrund',
    frequenzen: {
      // Flügellos (w/w), trägt aber verdeckte Flügelform- und Spannweiten-Allele.
      LIMB: { vorn: 1 }, WING: { w: 1 },
      WSHAPE: { segel: 0.5, sichel: 0.48, urschwinge: 0.02 },
      WSPAN: { mittel: 0.5, kurz: 0.4, weit: 0.1 },
      BODY: leib('lind'), DORS: { platten: 0.9, keine: 0.1 }, TAIL: { keine: 0.92, keule: 0.08 },
      HEAD: { lind: 1 }, HORN: { stummel: 0.99, geweih: 0.01 },
      SNOUT: { stumpf: 0.8, normal: 0.2 }, CREST: { kein: 0.88, klein: 0.12 },
      ELEM: { erde: 0.98, gift: 0.02 },
      HUE: { erdbraun: 0.7, lehm: 0.15, rost: 0.15 }, SAT: { normal: 0.6, matt: 0.3, blass: 0.1 },
      MEL: { normal: 0.6, dunkel: 0.25, hell: 0.1, melano: 0.05 }, IRI: { matt: 1 },
      PAT: { netz: 0.92, streifen: 0.05, flecken: 0.03 }, PSCALE: { grob: 0.7, weit: 0.15, mittel: 0.15 },
      PCONT: { mittel: 0.7, deutlich: 0.15, schwach: 0.15 },
      STR: stufe(3), MASS: MASSE, ARM: stufe(3), END: stufe(2), SPD: stufe(2), AGI: stufe(1),
      BRK: stufe(2), BRW: stufe(1), PRE: stufe(1), CONST: stufe(3), INT: stufe(1),
      SCHUP: { duenn: 0.03, normal: 0.4, dick: 0.5, faeule: 0.07 },
      KNOCH: { 'm-': 0.1, m0: 0.4, 'm+': 0.4, 'm++': 0.1 },
      AGGR: vier(1), BRAVE: vier(2), CALM: vier(2), AMBI: vier(1),
      FERT: vier(1), CLUTCH: vier(1), LIFE: vier(3), CARE: vier(1),
    },
  },
  himmelsdrache: {
    id: 'himmelsdrache', name: 'Himmelsdrache', latein: 'Draco caelestis', habitat: 'Wolkenterrasse',
    frequenzen: {
      LIMB: { vier: 1 }, WING: { w: 1 },
      WSHAPE: { faecher: 0.6, sichel: 0.4 }, WSPAN: { weit: 0.5, mittel: 0.3, gross: 0.2 },
      BODY: leib('himmel'), DORS: { maehne: 0.95, keine: 0.05 }, TAIL: { quaste: 0.95, keine: 0.05 },
      HEAD: { himmel: 1 }, HORN: { geweih: 0.9, stummel: 0.1 },
      SNOUT: { lang: 0.7, fein: 0.2, spitz: 0.1 }, CREST: { kein: 0.88, klein: 0.12 },
      ELEM: { wind: 0.98, gift: 0.02 },
      HUE: { himmelblau: 0.7, eisblau: 0.15, flieder: 0.15 }, SAT: { normal: 0.6, matt: 0.3, blass: 0.1 },
      MEL: { normal: 0.6, hell: 0.35, dunkel: 0.05 }, IRI: { perl: 0.9, opal: 0.05, matt: 0.05 },
      PAT: { streifen: 0.85, netz: 0.1, flecken: 0.05 }, PSCALE: { weit: 0.7, grob: 0.15, riesig: 0.15 },
      PCONT: { zart: 0.7, schwach: 0.2, mittel: 0.1 },
      STR: stufe(1), MASS: MASSE, ARM: stufe(1), END: stufe(3), SPD: stufe(2), AGI: stufe(2),
      BRK: stufe(2), BRW: stufe(3), PRE: stufe(2), CONST: stufe(2), INT: stufe(3),
      LUNG: { 'm-': 0.1, m0: 0.4, 'm+': 0.4, 'm++': 0.1 },
      AGGR: vier(0), BRAVE: vier(1), CALM: vier(2), AMBI: vier(1),
      FERT: vier(1), CLUTCH: vier(0), LIFE: vier(3), CARE: vier(2),
    },
  },
};
