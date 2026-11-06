/**
 * Stellschrauben der Genetik. Startwerte für den Prototyp – Balancing ohne Codeänderung.
 */

export interface VererbungsParameter {
  /** Mutationswahrscheinlichkeit je Locus und Keimzelle. */
  readonly mutationsrate: number;
  /** Anteil der Mutationen, die ein besonderes Allel (Mutations-Allel, Defekt) erzeugen statt einer kleinen Verschiebung. */
  readonly anteilBesondereMutation: number;
  /** Wahrscheinlichkeit je Keimzelle eines mischerbigen Hybrid-Element-Trägers, dass das Hybrid-Allel fixiert wird. */
  readonly hybridFixierungsrate: number;
  /** Ab dieser Bruttemperatur (°C) können genetische ZZ-Männchen zu Weibchen umgekehrt werden. */
  readonly umkehrAb: number;
  /** Ab dieser Bruttemperatur (°C) werden alle genetischen ZZ zu Weibchen. Dazwischen linear. */
  readonly umkehrVoll: number;
  /** Bruttemperatur, wenn nichts angegeben ist. */
  readonly standardBruttemperatur: number;
}

export const VERERBUNGS_PARAMETER: VererbungsParameter = {
  mutationsrate: 5e-5,
  anteilBesondereMutation: 0.15,
  hybridFixierungsrate: 0.01,
  umkehrAb: 32,
  umkehrVoll: 36,
  standardBruttemperatur: 30,
};

export interface ExpressionsParameter {
  /** Größenfaktor je Allelwert-Punkt am Masse-Hauptgen, bezogen auf die neutrale Summe. */
  readonly groesseJeMassePunkt: number;
  /** Summe der Allelwerte am Masse-Hauptgen, die Größe 1,0 ergibt (h2/h2). */
  readonly neutraleMasseSumme: number;
  /** Schlupfchance eines Eis ohne Belastungen. */
  readonly schlupfBasis: number;
  /** Heterosis: Mischerbigkeit (Anteil der Loci), ab der der Bonus beginnt … */
  readonly heterosisAb: number;
  /** … und bei der er voll wirkt. */
  readonly heterosisVoll: number;
  /** Heterosis-Bonus bei voller Wirkung – bewusst nur Konstitution, Fruchtbarkeit, Schlupfchance. */
  readonly heterosisBonus: { readonly konstitution: number; readonly fruchtbarkeit: number; readonly schlupfchance: number };
  /** Wildtiere: Wahrscheinlichkeit, dass ein reinerbiger Last-Locus durch natürliche Auslese mischerbig wird. */
  readonly wildAuslese: number;
  /** Eier je Gelege im Mittel: Basis + je Stufe am Gelegegrößen-Gen (Summe beider Allele). */
  readonly eierBasis: number;
  readonly eierJeStufe: number;
}

export const EXPRESSIONS_PARAMETER: ExpressionsParameter = {
  groesseJeMassePunkt: 0.035,
  neutraleMasseSumme: 4,
  schlupfBasis: 0.92,
  heterosisAb: 0.5,
  heterosisVoll: 0.68,
  heterosisBonus: { konstitution: 10, fruchtbarkeit: 10, schlupfchance: 0.06 },
  wildAuslese: 0.9,
  eierBasis: 1,
  eierJeStufe: 0.6,
};
