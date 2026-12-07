/**
 * Rassestandard als Ideal (ADR 0011): Je Art beschreibt der Standard ein Ideal aus sieben Zuchtzielen,
 * deren Allele in der Wildpopulation nur mäßig häufig sind (10–30 %), dazu einige Artmerkmale (Körperbau,
 * Hörner, Rumpflänge), die fast jedes Wildtier der Art erfüllt. So erreicht ein typisches Wildtier etwa
 * 50 / 56 / 64 % Standardtreue (5 % / Median / 95 %), eine durchgezüchtete Linie nahe 100 %.
 *
 * Das Ideal-Aussehen entsteht aus dem typischen Vertreter der Art (`erzeugeReferenztier`), der an den
 * Ideal-Loci reinerbig gesetzt wird. Ein Test prüft die Verteilung der Wildtiere je Art.
 */
import type { AllelId, LocusId } from '../../genetik/typen.ts';
import type { SpielArt } from './arten.ts';

/** Merkmale, die der Richter am Aussehen vergleicht. */
export type StandardMerkmal =
  | 'bauplan' | 'hornTyp' | 'rumpfLaenge' | 'farbton' | 'rueckenTyp' | 'schwanzSpitze' | 'musterTyp'
  | 'fluegel' | 'schnauze' | 'kontrast' | 'kamm' | 'musterGroesse' | 'schillern';

export interface StandardMerkmalDef {
  /** Anzeigename auf der Standardtafel. */
  readonly name: string;
  /**
   * Wie verglichen wird: `diskret` gleich/ungleich, `kreis` Abstand auf dem Farbkreis, `linear` Abstand,
   * `relativ` Verhältnis zum Ideal (bei Längen, die mit Alter und Endgröße wachsen).
   */
  readonly messung: 'diskret' | 'kreis' | 'linear' | 'relativ';
  /** Abstand, bei dem der Treffer auf 0 fällt (stetige Merkmale). */
  readonly toleranz?: number;
  /** Locus, der das Merkmal bestimmt (für Allelnamen und Erbgang); fehlt bei zusammengesetzten Merkmalen. */
  readonly locus?: LocusId;
  /** Parameter des Locus, der dem Merkmal entspricht (stetige Merkmale). */
  readonly wert?: string;
}

export const STANDARD_MERKMALE: Readonly<Record<StandardMerkmal, StandardMerkmalDef>> = {
  bauplan: { name: 'Körperbau', messung: 'diskret' },
  hornTyp: { name: 'Hörner', messung: 'diskret', locus: 'HORN' },
  rumpfLaenge: { name: 'Rumpflänge', messung: 'relativ', toleranz: 0.2 },
  farbton: { name: 'Grundton', messung: 'kreis', toleranz: 35, locus: 'HUE', wert: 'farbe.h' },
  rueckenTyp: { name: 'Rückenkamm', messung: 'diskret', locus: 'DORS' },
  schwanzSpitze: { name: 'Schwanzspitze', messung: 'diskret', locus: 'TAIL' },
  musterTyp: { name: 'Musterung', messung: 'diskret', locus: 'PAT' },
  fluegel: { name: 'Spannweite', messung: 'linear', toleranz: 0.4, locus: 'WSPAN', wert: 'spannweite' },
  schnauze: { name: 'Schnauze', messung: 'linear', toleranz: 0.25, locus: 'SNOUT', wert: 'schnauze' },
  kontrast: { name: 'Musterkontrast', messung: 'linear', toleranz: 0.3, locus: 'PCONT', wert: 'kontrast' },
  kamm: { name: 'Kopfkamm', messung: 'linear', toleranz: 4, locus: 'CREST', wert: 'kamm' },
  musterGroesse: { name: 'Mustergröße', messung: 'linear', toleranz: 0.5, locus: 'PSCALE', wert: 'groesse' },
  // Z-gebunden: Männchen zeigen den Mittelwert ihrer beiden Allele, Weibchen ihr einziges (`IRI`).
  schillern: { name: 'Schillern', messung: 'linear', toleranz: 0.2, locus: 'IRI', wert: 'schillern' },
};

/** Reihenfolge auf der Standardtafel: erst die Artmerkmale, dann die Zuchtziele. */
export const STANDARD_REIHENFOLGE: readonly StandardMerkmal[] = [
  'bauplan', 'hornTyp', 'rumpfLaenge', 'farbton', 'musterTyp', 'kontrast', 'musterGroesse', 'rueckenTyp', 'schwanzSpitze',
  'fluegel', 'schnauze', 'kamm', 'schillern',
];

export interface IdealstandardDef {
  /**
   * Ideal-Allele (Locus → Allel): die Zuchtziele. Der Idealdrache ist an diesen Loci reinerbig.
   * Jeder Locus muss zu einem gewichteten Merkmal gehören.
   */
  readonly ideal: Readonly<Record<LocusId, AllelId>>;
  /** Gewicht je Merkmal (nicht genannte Merkmale zählen nicht). */
  readonly gewichte: Readonly<Partial<Record<StandardMerkmal, number>>>;
  /** Abweichende Toleranzen je Merkmal (sonst `STANDARD_MERKMALE`). */
  readonly toleranzen?: Readonly<Partial<Record<StandardMerkmal, number>>>;
}

/** Artmerkmale: erfüllt fast jedes Wildtier der Art; sie halten die Arten beim Vergleich mit dem bestpassenden Standard auseinander. */
const ARTMERKMALE = { bauplan: 2, hornTyp: 1, rumpfLaenge: 1 } as const;

/**
 * Idealstandards der spielbaren Arten (Startwerte, ADR 0011, Lindwurm ADR 0017, Himmelsdrache ADR 0029). Je sieben Zuchtziele, davon meist
 * zwei bis drei rezessiv (Rückenkamm, Schwanzspitze, Musterung – nur reinerbig sichtbar, dafür braucht man das Labor),
 * die übrigen intermediär (bei Mischerbigen halb sichtbar). Allelhäufigkeit im Wildbestand 10–30 %.
 */
export const IDEALSTANDARD: Readonly<Record<SpielArt, IdealstandardDef>> = {
  // Funkendrache: bernsteinfarben, glatter Rücken, Quaste, Streifen, große Flügel, lange Schnauze, mittlerer Kontrast.
  funkendrache: {
    ideal: { HUE: 'bernstein', DORS: 'keine', TAIL: 'quaste', PAT: 'streifen', WSPAN: 'gross', SNOUT: 'lang', PCONT: 'mittel' },
    gewichte: { ...ARTMERKMALE, farbton: 2, rueckenTyp: 1, schwanzSpitze: 1, musterTyp: 1, fluegel: 1, schnauze: 0.5, kontrast: 0.5 },
    toleranzen: { farbton: 33 },
  },
  // Glutdrache: karminrot, Keulenschwanz, Streifen, weite Flügel, feine Schnauze, starker Kontrast, grobes Muster.
  glutdrache: {
    ideal: { HUE: 'karmin', TAIL: 'keule', PAT: 'streifen', WSPAN: 'weit', SNOUT: 'fein', PCONT: 'stark', PSCALE: 'grob' },
    gewichte: { ...ARTMERKMALE, farbton: 2, schwanzSpitze: 1, musterTyp: 1, fluegel: 1, schnauze: 0.5, kontrast: 0.5, musterGroesse: 1 },
    // Kontrast und Schnauze liegen beim Wildtyp nah am Ideal: engere Toleranzen.
    toleranzen: { farbton: 28, fluegel: 0.3, kontrast: 0.1, schnauze: 0.15, musterGroesse: 0.3 },
  },
  // Wyvern: jadegrün, glatter Rücken, Netzmuster, riesige Flügel, lange Schnauze, greller Kontrast, Prachtkamm.
  wyvern: {
    ideal: { HUE: 'jade', DORS: 'keine', PAT: 'netz', WSPAN: 'riesig', SNOUT: 'lang', PCONT: 'grell', CREST: 'praechtig' },
    gewichte: { ...ARTMERKMALE, farbton: 2, rueckenTyp: 1, musterTyp: 1, fluegel: 1, schnauze: 0.5, kontrast: 0.5, kamm: 1 },
    toleranzen: { schnauze: 0.2 },
  },
  // Lindwurm: rostrot, glatter Rücken, Keulenschwanz, längere Schnauze, deutlicher Kontrast, mittleres Muster, kleiner
  // Kopfkamm. Sein Wildtyp (Platten, spitzer Schwanz, Netz) steht in der Dominanzreihe meist ganz unten: Nur der glatte
  // Rücken ist rezessiv, die Keule zeigt sich schon mischerbig.
  lindwurm: {
    ideal: { HUE: 'rost', DORS: 'keine', TAIL: 'keule', SNOUT: 'normal', PCONT: 'deutlich', PSCALE: 'mittel', CREST: 'klein' },
    gewichte: { ...ARTMERKMALE, farbton: 2, rueckenTyp: 1, schwanzSpitze: 0.5, schnauze: 0.5, kontrast: 0.5, musterGroesse: 1, kamm: 1 },
    // Die Keule zeigt sich schon mischerbig: halbes Gewicht, sonst streut die Standardtreue der Wildtiere zu weit.
    toleranzen: { farbton: 25, kontrast: 0.1, musterGroesse: 0.3, schnauze: 0.35 },
  },
  // Himmelsdrache: fliederfarben wie der Abendhimmel, Netzmuster, riesiges Muster, mittlerer Kontrast, feine Schnauze,
  // kleiner Kopfkamm, Opalschimmer. Mähne, Quaste und Geweih bleiben Kennzeichen der Art (Bauplan, Hörner). Nur das
  // Netz ist rezessiv; der Opalschimmer ist Z-gebunden, mischerbige Männchen liegen dazwischen.
  himmelsdrache: {
    ideal: { HUE: 'flieder', PAT: 'netz', PSCALE: 'riesig', PCONT: 'mittel', SNOUT: 'fein', CREST: 'klein', IRI: 'opal' },
    gewichte: { ...ARTMERKMALE, farbton: 2, musterTyp: 1, musterGroesse: 1, kontrast: 0.5, schnauze: 0.5, kamm: 1, schillern: 1 },
    toleranzen: { farbton: 55, schnauze: 0.2 },
  },
};

/**
 * Standard für Arten des Genetik-Katalogs, die noch nicht im Spiel sind (heute keine): der typische Vertreter
 * der Art, verglichen in den bisherigen Merkmalen. Wildtiere erreichen hier fast immer über 85 %.
 */
export const DURCHSCHNITTSSTANDARD: Readonly<Partial<Record<StandardMerkmal, number>>> = {
  ...ARTMERKMALE, rueckenTyp: 1, schwanzSpitze: 1, musterTyp: 1, farbton: 2, fluegel: 1, schnauze: 0.5, kontrast: 0.5,
};

/** Treffer, ab dem ein Merkmal auf der Standardtafel als erfüllt gilt bzw. als „nah dran“. */
export const STANDARD_ERFUELLT = 0.9;
export const STANDARD_NAH = 0.5;
