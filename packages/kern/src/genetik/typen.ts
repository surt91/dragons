/**
 * Grundtypen des Genetik-Kerns.
 *
 * Alles hier ist reine, JSON-serialisierbare Datenstruktur (keine Klassen, kein versteckter
 * Zustand). Ein Genom lässt sich damit direkt in einem Spielstand ablegen.
 */

export type LocusId = string;
export type AllelId = string;
/**
 * Herkunft eines Allels als kompakter Verweis.
 * - Gründer-/Wildtier-Allel: die ID des Tieres, mit dem das Allel in die Zucht kam.
 * - Mutation: `mutation:<ID des Kindes>`, siehe {@link mutationsHerkunft}.
 * Die ausführliche Beschreibung (Region, Jahr …) steht im Register des Spiels beim jeweiligen Tier.
 */
export type HerkunftId = string;

/** Autosomen sind durchnummeriert (1 … N), dazu das Geschlechtschromosom Z. */
export type ChromosomId = number | 'Z';

/**
 * Vererbungsart eines Locus.
 * - `mendel`: diskrete Allele mit Dominanzrang; gleicher Rang = intermediär bzw. kodominant.
 * - `parameter`: kontinuierliche Parameter, alle Allele intermediär (Mittelwert beider Allele).
 * - `additiv`: polygene Effektgrößen, die Allelwerte beider Stränge werden addiert.
 * - `element`: Elementtyp, kodominant mit Hybrid-Elementen.
 */
export type LocusArt = 'mendel' | 'parameter' | 'additiv' | 'element';

export type Gengruppe =
  | 'bauplan' | 'kopf' | 'element' | 'farbe' | 'muster'
  | 'leistung' | 'wesen' | 'zucht' | 'gesundheit';

/** Alle Attribute mit genetischer Anlage (Skala 0–100), siehe design/systeme/attribute.md. */
export type AttributId =
  // körperlich
  | 'staerke' | 'masse' | 'panzerung' | 'ausdauer' | 'geschwindigkeit' | 'wendigkeit'
  | 'odemKraft' | 'odemReichweite' | 'praezision' | 'konstitution'
  // Wesen
  | 'mut' | 'aggression' | 'gelassenheit' | 'ehrgeiz' | 'intelligenz'
  // Zucht
  | 'fruchtbarkeit' | 'gelegegroesse' | 'lebensdauer' | 'brutpflege'
  // Aussehen (skalare Anteile)
  | 'symmetrie' | 'glanz' | 'seltenheit';

/** Worauf Gene wirken können: Attribute und zusätzlich die Schlupfchance (0–1) des eigenen Eis. */
export type WirkungsZiel = AttributId | 'schlupfchance';
export type Wirkung = Readonly<Partial<Record<WirkungsZiel, number>>>;

export type ElementId =
  | 'feuer' | 'eis' | 'gift' | 'wasser' | 'wind' | 'erde' | 'licht'
  | 'blitz' | 'magma' | 'dampf' | 'polarlicht';

export interface AllelDef {
  readonly id: AllelId;
  readonly name: string;
  /**
   * Dominanzrang (nur `mendel`): Ein Allel mit höherem Rang überdeckt eines mit niedrigerem.
   * Bei gleichem Rang wirken beide (intermediär/kodominant). Standard 0.
   */
  readonly dominanz?: number;
  /** Effektgröße je Allel (nur `additiv`). */
  readonly wert?: number;
  /** Kontinuierliche Parameter (`mendel`/`parameter`), gemittelt über die ausgeprägten Allele. */
  readonly werte?: Readonly<Record<string, number>>;
  /** Wirkung auf Attribute, wenn das Allel ausgeprägt ist (`mendel`/`parameter`, gemittelt). */
  readonly wirkung?: Wirkung;
  /** Funktionsloses Allel (Erbkrankheit); kann durch Mutation entstehen. */
  readonly defekt?: boolean;
  /**
   * Allel-Familie (z. B. alle Glut-Leibformen). Kleine Mutationen verschieben nur zum Nachbarn
   * innerhalb derselben Familie; ohne Familie zum Nachbarn in der Katalog-Reihenfolge.
   */
  readonly familie?: string;
  /**
   * Besondere Entstehung:
   * - `mutation`: kommt in der Wildbahn nicht vor, entsteht nur durch Mutation (z. B. Kristallschuppen),
   * - `atavismus`: Ur-Allel, in Wildpopulationen sehr selten,
   * - `hybrid`: fixiertes Hybrid-Element, entsteht nur aus mischerbigen Trägern.
   */
  readonly entstehung?: 'mutation' | 'atavismus' | 'hybrid';
  readonly beschreibung?: string;
}

/** Epistasie: Der Locus wird nicht ausgeprägt, solange `locus` reinerbig `allel` trägt. */
export interface Epistasie {
  readonly locus: LocusId;
  readonly allel: AllelId;
}

export interface LocusDef {
  readonly id: LocusId;
  readonly name: string;
  readonly gruppe: Gengruppe;
  readonly art: LocusArt;
  readonly chromosom: ChromosomId;
  /** Position auf dem Chromosom in „Drachen-Centimorgan“ (0–100); bestimmt die Kopplung. */
  readonly position: number;
  readonly allele: readonly AllelDef[];
  /** Allelfrequenzen in einer Wildpopulation, sofern eine Art nichts anderes festlegt. */
  readonly standard?: Readonly<Record<AllelId, number>>;
  /** Nur `additiv`: Punkte je Allelwert und Attribut. Mehrere Einträge = Pleiotropie. */
  readonly wirkung?: Readonly<Partial<Record<AttributId, number>>>;
  /** Last-Locus: rezessive Kleinwirkung, wenn das Last-Allel reinerbig (bzw. hemizygot) vorliegt. */
  readonly last?: { readonly allel: AllelId; readonly wirkung: Wirkung };
  /** Parameterschlüssel, die Winkel in Grad sind und auf dem Farbkreis gemittelt werden. */
  readonly winkel?: readonly string[];
  readonly epistasie?: Epistasie;
  /** Intermediärer Mendel-Locus: Name der Zwischenform bei Mischerbigen (z. B. „Stummelflügel“). */
  readonly mischerbigName?: string;
  /** Die Attributwirkung der Allele wird mit einem Parameter eines anderen Locus skaliert (z. B. Flügelform × Flügelanlage). */
  readonly skaliertMit?: { readonly locus: LocusId; readonly wert: string };
  /** Ohne Gerät nicht sichtbar (Last-Loci). */
  readonly verdeckt?: boolean;
  readonly beschreibung?: string;
}

/** Ein Allel im Genom: Verweis auf die Allel-Definition plus Herkunft. */
export interface Allel {
  readonly id: AllelId;
  readonly herkunft: HerkunftId;
}

/** Ein Chromosomenstrang: die Allele aller Loci dieses Chromosoms. */
export type Strang = Readonly<Record<LocusId, Allel>>;

/** Ein Chromosomenpaar: [mütterlicher Strang, väterlicher Strang]. */
export type StrangPaar = readonly [mutter: Strang, vater: Strang];

/**
 * Das Genom: je Chromosomenpaar zwei Stränge.
 * Geschlecht im ZW-System: Männchen ZZ, Weibchen ZW. Das W trägt keine Loci;
 * deshalb steht beim mütterlichen Geschlechtschromosom eines ZW-Tieres nur `'W'`.
 */
export interface Genom {
  /** Autosomen; Index 0 = Chromosom 1. */
  readonly autosomen: readonly StrangPaar[];
  /** Geschlechtschromosomen: von der Mutter Z oder W, vom Vater immer Z. */
  readonly gonosomen: readonly [mutter: Strang | 'W', vater: Strang];
}

/** Eine Keimzelle (Ei- oder Samenzelle): je Chromosom ein rekombinierter Strang. */
export interface Keimzelle {
  readonly autosomen: readonly Strang[];
  readonly gonosom: Strang | 'W';
}

export type GenetischesGeschlecht = 'ZZ' | 'ZW';
export type Geschlecht = 'maennlich' | 'weiblich';

export interface Mutationsereignis {
  readonly locus: LocusId;
  readonly von: AllelId;
  readonly zu: AllelId;
  /** Elternteil, in dessen Keimzelle die Mutation auftrat. */
  readonly elternteil: 'mutter' | 'vater';
  /** Fixierung eines Hybrid-Elements (z. B. Wind/Wasser → Blitz). */
  readonly hybridFixierung: boolean;
}

/** Genetisch relevante Daten eines Tieres (ohne Name, Alter usw. – die verwaltet das Spiel). */
export interface Individuum {
  readonly genom: Genom;
  /** Phänotypisches Geschlecht (nach der Brut). */
  readonly geschlecht: Geschlecht;
  /** Genetisch ZZ, aber durch hohe Bruttemperatur zum Weibchen umgekehrt. */
  readonly umgekehrt: boolean;
  /** Startwert für nicht erbliche Details wie das konkrete Turing-Muster. */
  readonly musterSeed: number;
}

export interface Nachkomme extends Individuum {
  readonly mutationen: readonly Mutationsereignis[];
}

/** Herkunfts-ID für ein Allel, das durch Mutation im Kind `kindId` entstanden ist. */
export function mutationsHerkunft(kindId: string): HerkunftId {
  return `mutation:${kindId}`;
}

/** Zerlegt eine Herkunfts-ID in Typ und Tier. */
export function leseHerkunft(herkunft: HerkunftId): { typ: 'gruender' | 'mutation'; tier: string } {
  return herkunft.startsWith('mutation:')
    ? { typ: 'mutation', tier: herkunft.slice('mutation:'.length) }
    : { typ: 'gruender', tier: herkunft };
}
