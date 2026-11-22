export type { Aussehen, Hsl, Bauplan, HornTyp, RueckenTyp, SchwanzSpitze, MusterTyp, KopfTyp, Muster, Pose, EiMuster, EiAussehen } from './aussehen.ts';
export { erzeugeZufall, type Zufall } from './zufall.ts';
export { REFERENZ_AUSSEHEN, type ArtId } from './daten/referenz-aussehen.ts';

// ---- Daten (Balancing ohne Codeänderung)
export { LOCI, ANZAHL_AUTOSOMEN, HORN_TYP_JE_ALLEL, KOPF_TYP_JE_ALLEL } from './daten/loci.ts';
export { ARTEN, type ArtDef, type Frequenzen, type HaplotypBlock } from './daten/arten.ts';
export { ELEMENTE, ELEMENT_GEGENSAETZE, type ElementDef } from './daten/elemente.ts';
export { ATTRIBUTE, BAUPLAN_EINFLUSS, type AttributDef, type AttributGruppe } from './daten/attribute.ts';
export { ERBKRANKHEITEN, type ErbkrankheitDef, type ErbkrankheitId } from './daten/erbkrankheiten.ts';
export {
  VERERBUNGS_PARAMETER, EXPRESSIONS_PARAMETER, type VererbungsParameter, type ExpressionsParameter,
} from './daten/parameter.ts';
export {
  GRUNDARTEN, HYBRIDE, HYBRID_MINDESTANTEIL, type HybridDef, VERWANDTSCHAFTSBAUM, KREUZUNGSSTUFEN, ELEMENT_GEGENSATZ_WIRKUNG, RITUAL, type GrundartId, type Kreuzungsstufe,
} from './daten/verwandtschaft.ts';

// ---- Datenmodell
export {
  mutationsHerkunft, leseHerkunft,
  type LocusId, type AllelId, type HerkunftId, type ChromosomId, type LocusArt, type Gengruppe,
  type AttributId, type WirkungsZiel, type Wirkung, type ElementId, type AllelDef, type Epistasie, type LocusDef,
  type Allel, type Strang, type StrangPaar, type Genom, type Keimzelle, type GenetischesGeschlecht, type Geschlecht,
  type Mutationsereignis, type Individuum, type Nachkomme,
} from './genetik/typen.ts';
export { GEN_KATALOG, erzeugeKatalog, pruefeFrequenzen, locusDef, allelDef, type Katalog } from './genetik/katalog.ts';
export {
  genetischesGeschlecht, allele, genotyp, setzeGenotyp, erzeugeGenom, pruefeGenom, genomFingerabdruck,
} from './genetik/genom.ts';

// ---- Vererbung
export { haldane, rekombiniere, bildeKeimzelle, type KeimzellOptionen, type Keimzellbildung } from './genetik/meiose.ts';
export {
  verpaare, bestimmeGeschlecht, umkehrWahrscheinlichkeit, erzeugeNachkomme,
  type VerpaarungsOptionen, type NachkommenOptionen, type Zeugung,
} from './genetik/vererbung.ts';
export { dominanzRang, erbweise, type Erbweise } from './genetik/erbgang.ts';
export { erzeugeGruender, erzeugeReferenztier, artZuordnung, artFrequenzen, type GruenderOptionen } from './genetik/gruender.ts';

// ---- Expression (Genotyp → Phänotyp)
export {
  werteLociAus, bestimmeBauplan, bestimmeErkrankungen, fluegelAnlage, groessenFaktor, mischerbigkeit, kreismittel,
  type LocusAusdruck, type Ausdruck, type Erkrankung, type Gesundheitsbefund,
} from './genetik/ausdruck.ts';
export { elementAuspraegung, hybridAus, istElementGegensatz, type ElementAuspraegung } from './genetik/element.ts';
export { berechnePotenzial, berechneAnlagen, strangSummen, type Potenzial, type Anlagen } from './genetik/potenzial.ts';
export { berechneAussehen, aussehenAusAusdruck, type AussehensOptionen } from './genetik/aussehen-ableitung.ts';
export {
  ausdruecken, type Phaenotyp, type PhaenotypOptionen, type Wesen, type Zuchtwerte, type Besonderheit,
} from './genetik/phaenotyp.ts';

// ---- Abstammung und Kreuzbarkeit
export {
  leererStammbaum, trageEin, erzeugeVerwandtschaftsrechner, inzuchtkoeffizient, erwarteteInzucht,
  type Eltern, type Stammbaum, type Verwandtschaftsrechner,
} from './abstammung.ts';
export {
  kreuzbarkeit, verwandtschaftsDistanz, artanteileNachwuchs, reineArt, type Artanteile, type Kreuzbarkeit,
} from './kreuzbarkeit.ts';

// ---- Spielzustand und Spielregeln (Vertical Slice)
export * from './spiel/index.ts';
