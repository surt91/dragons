import type { Aussehen, Bauplan } from '../aussehen.ts';
import type { ErbkrankheitId } from '../daten/erbkrankheiten.ts';
import { EXPRESSIONS_PARAMETER } from '../daten/parameter.ts';
import { type Erkrankung, ausgepraegteIds, locusAusdruck, werteLociAus } from './ausdruck.ts';
import { aussehenAusAusdruck } from './aussehen-ableitung.ts';
import type { ElementAuspraegung } from './element.ts';
import { genetischesGeschlecht, genomFingerabdruck } from './genom.ts';
import { GEN_KATALOG, type Katalog } from './katalog.ts';
import { type Potenzial, berechneAnlagen } from './potenzial.ts';
import type { AllelDef, AllelId, GenetischesGeschlecht, Genom, HerkunftId, LocusId } from './typen.ts';

export interface Wesen {
  readonly mut: number;
  readonly aggression: number;
  readonly gelassenheit: number;
  readonly ehrgeiz: number;
  readonly intelligenz: number;
}

export interface Zuchtwerte {
  readonly fruchtbarkeit: number;
  readonly gelegegroesse: number;
  readonly lebensdauer: number;
  readonly brutpflege: number;
  /** Spanne der Eier je Gelege (aus dem Gelegegrößen-Gen). */
  readonly eierProGelege: { readonly min: number; readonly max: number };
  /** Schlupfchance des eigenen Eis (0–1), soweit sie vom eigenen Genom abhängt. */
  readonly schlupfchance: number;
}

/** Ein besonderes Allel: Mutation, Atavismus, fixiertes Hybrid-Element oder neu mutiert. */
export interface Besonderheit {
  readonly locus: LocusId;
  readonly allel: AllelId;
  readonly entstehung: NonNullable<AllelDef['entstehung']> | 'neueMutation';
  readonly herkunft: HerkunftId;
  /** Im Phänotyp sichtbar (nicht nur getragen). */
  readonly ausgepraegt: boolean;
}

export interface Phaenotyp {
  readonly genetischesGeschlecht: GenetischesGeschlecht;
  readonly bauplan: Bauplan;
  /** Potenzial bzw. Anlage aller Attribute (0–100). */
  readonly potenzial: Potenzial;
  readonly wesen: Wesen;
  readonly zucht: Zuchtwerte;
  readonly aussehen: Aussehen;
  readonly element: ElementAuspraegung;
  readonly erkrankungen: readonly Erkrankung[];
  /** Verdeckte Anlageträger für Erbkrankheiten. */
  readonly traeger: readonly ErbkrankheitId[];
  /** Reinerbig belastete Last-Loci (verdeckt; wirken auf Symmetrie, Konstitution, Fruchtbarkeit, Schlupf). */
  readonly lastLoci: readonly LocusId[];
  /** Ausgeprägte Allele der Mendel-Loci; leer, wenn epistatisch verdeckt. */
  readonly merkmale: Readonly<Record<LocusId, readonly AllelId[]>>;
  readonly besonderheiten: readonly Besonderheit[];
  readonly mischerbigkeit: number;
  readonly heterosis: number;
}

export interface PhaenotypOptionen {
  /** Startwert für das Turing-Muster (Individuum.musterSeed); Standard: Fingerabdruck des Genoms. */
  readonly musterSeed?: number;
  readonly katalog?: Katalog;
}

/** Genotyp → Phänotyp: Potenzial, Wesen, Zuchtwerte, Aussehen, Element, Erbkrankheiten, Besonderheiten. */
export function ausdruecken(genom: Genom, optionen: PhaenotypOptionen = {}): Phaenotyp {
  const katalog = optionen.katalog ?? GEN_KATALOG;
  const ausdruck = werteLociAus(genom, katalog);
  const anlagen = berechneAnlagen(ausdruck);
  const p = anlagen.potenzial;
  const aussehen = aussehenAusAusdruck(ausdruck, {
    bauplan: anlagen.bauplan,
    gesundheit: anlagen.gesundheit,
    musterSeed: optionen.musterSeed ?? genomFingerabdruck(genom, katalog),
  });

  const eierMittel = EXPRESSIONS_PARAMETER.eierBasis + EXPRESSIONS_PARAMETER.eierJeStufe * locusAusdruck(ausdruck, 'CLUTCH').summe;
  const eierMin = Math.max(1, Math.round(eierMittel - 0.75));
  const eierMax = Math.max(eierMin, Math.round(eierMittel + 0.5));

  const merkmale: Record<LocusId, AllelId[]> = {};
  const besonderheiten: Besonderheit[] = [];
  for (const a of Object.values(ausdruck)) {
    if (a.locus.art === 'mendel' || a.locus.art === 'element') merkmale[a.locus.id] = a.maskiert ? [] : ausgepraegteIds(a);
    for (const allel of a.allele) {
      const def = katalog.allele[a.locus.id]![allel.id]!;
      const neu = allel.herkunft.startsWith('mutation:');
      if (!def.entstehung && !neu) continue;
      besonderheiten.push({
        locus: a.locus.id,
        allel: allel.id,
        entstehung: def.entstehung ?? 'neueMutation',
        herkunft: allel.herkunft,
        ausgepraegt: !a.maskiert && a.ausgepraegt.some((d) => d.id === allel.id),
      });
    }
  }

  return {
    genetischesGeschlecht: genetischesGeschlecht(genom),
    bauplan: anlagen.bauplan,
    potenzial: p,
    wesen: { mut: p.mut, aggression: p.aggression, gelassenheit: p.gelassenheit, ehrgeiz: p.ehrgeiz, intelligenz: p.intelligenz },
    zucht: {
      fruchtbarkeit: p.fruchtbarkeit,
      gelegegroesse: p.gelegegroesse,
      lebensdauer: p.lebensdauer,
      brutpflege: p.brutpflege,
      eierProGelege: { min: eierMin, max: eierMax },
      schlupfchance: anlagen.schlupfchance,
    },
    aussehen,
    element: anlagen.element,
    erkrankungen: anlagen.gesundheit.erkrankungen,
    traeger: anlagen.gesundheit.traeger,
    lastLoci: anlagen.lastLoci,
    merkmale,
    besonderheiten,
    mischerbigkeit: anlagen.mischerbigkeit,
    heterosis: anlagen.heterosis,
  };
}
