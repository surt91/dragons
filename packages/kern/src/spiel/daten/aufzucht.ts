/**
 * Aufzucht-Daten: Futter, Bedarf, Training, Lebensphasen, Brut (design/systeme/aufzucht.md).
 * Startwerte fürs Balancing.
 */
import type { Disziplin, FutterId, Jahreszeit, Lebensphase, Leistungsattribut, Naehrstoff } from '../typen.ts';

export interface FutterDef {
  readonly id: FutterId;
  readonly name: string;
  /** Nährstoffe je Portion. */
  readonly naehrstoffe: Readonly<Record<Naehrstoff, number>>;
  /** Preis je Portion. */
  readonly preis: number;
  /** Saisonaler Preisfaktor. */
  readonly saison: Readonly<Record<Jahreszeit, number>>;
}

const GLEICH = { fruehling: 1, sommer: 1, herbst: 1, winter: 1 } as const;

export const FUTTER: Readonly<Record<FutterId, FutterDef>> = {
  hammel: {
    id: 'hammel', name: 'Hammel und Wild', preis: 1.5,
    naehrstoffe: { protein: 3, fett: 1, mineralien: 0, pigmente: 0, element: 0 },
    saison: { fruehling: 1, sommer: 0.85, herbst: 0.9, winter: 1.25 },
  },
  fisch: {
    id: 'fisch', name: 'Fisch', preis: 2,
    naehrstoffe: { protein: 1.5, fett: 2.5, mineralien: 0.5, pigmente: 0.5, element: 0 },
    saison: GLEICH,
  },
  kohle: {
    id: 'kohle', name: 'Kohle und Schwefel', preis: 1.5,
    naehrstoffe: { protein: 0, fett: 0, mineralien: 1, pigmente: 0, element: 3 },
    saison: { fruehling: 1, sommer: 1, herbst: 1, winter: 1.2 },
  },
  erz: {
    id: 'erz', name: 'Erze und Kristalle', preis: 2,
    naehrstoffe: { protein: 0, fett: 0, mineralien: 3, pigmente: 0.5, element: 0.5 },
    saison: GLEICH,
  },
  beeren: {
    id: 'beeren', name: 'Beeren und Blüten', preis: 1,
    naehrstoffe: { protein: 0, fett: 0.5, mineralien: 0, pigmente: 3, element: 0 },
    saison: { fruehling: 1.1, sommer: 0.8, herbst: 0.9, winter: 1.6 },
  },
};

/**
 * Bedarf je Woche und Lebensphase. Pläne geben Portionen für ein ausgewachsenes Tier an;
 * Jungtiere fressen davon nur den Anteil AUFNAHME (Kosten ebenso). Größere Arten fressen mehr,
 * brauchen aber auch mehr – die Deckung hängt deshalb nicht von der Masse ab.
 */
export const BEDARF: Readonly<Record<Lebensphase, Readonly<Record<Naehrstoff, number>>>> = {
  schluepfling: { protein: 3, fett: 2, mineralien: 1, pigmente: 0.5, element: 0.5 },
  jungdrache: { protein: 5, fett: 3.5, mineralien: 2, pigmente: 1, element: 1 },
  halbstarker: { protein: 6.5, fett: 4, mineralien: 2.5, pigmente: 1, element: 1 },
  adult: { protein: 6.5, fett: 3.5, mineralien: 2, pigmente: 1, element: 1 },
  alt: { protein: 5.5, fett: 3, mineralien: 2, pigmente: 1, element: 1 },
};

/** Anteil der Planportionen, den ein Tier je Lebensphase frisst. */
export const AUFNAHME: Readonly<Record<Lebensphase, number>> = {
  schluepfling: 0.5, jungdrache: 0.8, halbstarker: 1, adult: 1, alt: 0.9,
};

/** Welcher Nährstoff das Wachstum eines Attributs begrenzt (sonst die allgemeine Versorgung). */
export const NAEHRSTOFF_JE_ATTRIBUT: Readonly<Partial<Record<Leistungsattribut, Naehrstoff>>> = {
  staerke: 'protein',
  masse: 'protein',
  panzerung: 'mineralien',
  ausdauer: 'fett',
  odemKraft: 'element',
  odemReichweite: 'element',
};

/** Trainingswirkung: Gewicht je Attribut; bei der Schau zusätzlich Präsentationsschliff. */
export const TRAINING: Readonly<Record<Disziplin, { readonly name: string; readonly attribute: Readonly<Partial<Record<Leistungsattribut, number>>>; readonly praesentation: number }>> = {
  rennen: { name: 'Flugparcours', attribute: { geschwindigkeit: 1, wendigkeit: 0.8, ausdauer: 0.8 }, praesentation: 0 },
  schau: { name: 'Präsentationsring', attribute: { konstitution: 0.3 }, praesentation: 1 },
  // Odem-Kraft und -Reichweite wachsen nur mit Elementarstoff (`NAEHRSTOFF_JE_ATTRIBUT`); die Gelassenheit ist Anlage.
  zielschiessen: { name: 'Schießstand', attribute: { praezision: 1, odemKraft: 0.8, odemReichweite: 0.8 }, praesentation: 0 },
  // Kampfring (vorläufig, abzunehmen): Stärke und Ausdauer voll, Wendigkeit etwas.
  kampf: { name: 'Kampfring', attribute: { staerke: 1, ausdauer: 1, wendigkeit: 0.5 }, praesentation: 0 },
};

export const LEBENSPHASEN: readonly { readonly phase: Lebensphase; readonly name: string; readonly abWoche: number }[] = [
  { phase: 'schluepfling', name: 'Schlüpfling', abWoche: 0 },
  { phase: 'jungdrache', name: 'Jungdrache', abWoche: 2 },
  { phase: 'halbstarker', name: 'Halbstarker', abWoche: 6 },
  { phase: 'adult', name: 'Erwachsen', abWoche: 12 },
  // „Alt“ hängt von der Lebensdauer ab (20–32 Jahre), siehe LEBEN und altAbWochen
];

export const AUFZUCHT = {
  /** Training erhöht den Bedarf an Protein und Fett. */
  trainingsBedarf: 1.2,
  /** Entwicklung beim Schlupf und Reife durch bloßes Wachstum (Rest nur durch Training). */
  entwicklungBeimSchlupf: 0.15,
  reifeOhneTraining: 0.7,
  /** Wochen bis zur vollen Reife (Ende Halbstarker); erwachsen ab Woche 12, zuchtreif erst ab 24 (LEBEN). */
  reifeWochen: 12,
  /** Höchster Entwicklungsschritt je Woche durch Wachstum. */
  wachstumJeWoche: 0.08,
  /** Trainingsfortschritt: k · Lernrate · Gewicht · (1 − Entwicklung). */
  trainingK: 0.06,
  /** Abbau über der Reife ohne Training je Woche. */
  trainingsAbbau: 0.004,
  erschoepfungJeTraining: 0.12,
  erholungJeWoche: 0.2,
  /** Ab dieser Erschöpfung zeigt der Steckbrief „etwas müde“ (ab hier kostet sie spürbar Tagesform, ADR 0037). */
  erschoepfungSichtbar: 0.25,
  /** Ab dieser Erschöpfung zeigt der Steckbrief „erschöpft“. */
  erschoepfungHoch: 0.55,
  /** Das Personal lässt das Plantraining ruhen, wenn die Woche den Drachen auf diese Erschöpfung brächte. */
  planPauseAb: 0.6,
  /** Ab dieser Erschöpfung gilt Übertraining. */
  uebertraining: 0.8,
  /** Kritisches Fenster: unter dieser Versorgung sinkt die Endgröße. */
  mangelSchwelle: 0.8,
  endgroesseVerlust: 0.05,
  endgroesseMin: 0.75,
  /** Überschuss ab mittlerer Deckung von Protein und Fett. */
  ueberschussAb: 1.5,
  /** Zu viel Elementarstoff → Verdauungsprobleme. */
  elementGrenze: 2.5,
} as const;

export const BRUT_MODI = ['normal', 'warm'] as const;
export type BrutModus = (typeof BRUT_MODI)[number];

export interface BrutModusDef {
  readonly temperatur: number;
  readonly name: string;
  readonly kurz: string;
  readonly beschreibung: string;
}

export const BRUT = {
  /** Skala des Thermometers (alte Spielstände konnten 26–36 °C speichern). */
  temperaturMin: 26,
  temperaturMax: 36,
  /** Standard-Bruttemperatur (Normal-Modus, ADR 0037: 32 °C, 1 Woche). */
  standardTemperatur: 32,
  /** Grenze zum Zuordnen alter gespeicherter Gradzahlen (< 33 °C → Normal, ≥ 33 °C → Warm). */
  warmAb: 33,
  /** Die beiden Brutmodi des Bruthauses (ADR 0037). */
  modi: {
    normal: { temperatur: 32, name: 'Normal', kurz: 'Normal (32 °C)', beschreibung: 'Geschlecht wie vererbt' },
    warm: { temperatur: 34, name: 'Warm', kurz: 'Warm (34 °C)', beschreibung: 'Etwa die Hälfte der männlichen Embryonen wird zu Weibchen' },
  } as const satisfies Readonly<Record<BrutModus, BrutModusDef>>,
  /** Brutdauer in Wochen: unter 29 °C drei, unter 32 °C zwei, sonst eine (Normal 32 °C und Warm 34 °C: 1 Woche). */
  brutdauer: [{ unter: 29, wochen: 3 }, { unter: 32, wochen: 2 }] as readonly { readonly unter: number; readonly wochen: number }[],
  brutdauerHeiss: 1,
  /** Außerhalb dieses Bereichs sinkt die Schlupfchance (nur für alte Eier im Nest relevant). */
  optimalMin: 28,
  optimalMax: 34,
  temperaturMalus: 0.8,
  /** Legepause eines Weibchens nach einem Gelege (Wochen, ADR 0007): höchstens zwei Gelege im Jahr. */
  legepause: 12,
  fruehlingsBonus: 1.15,
  /** Ungebrütete Eier verfallen nach so vielen Wochen. */
  lagerWochen: 2,
  /** Gelegegröße je Art (ADR 0007); das Gen `CLUTCH` verschiebt um höchstens ±1, Ergebnis 1–3 Eier. */
  gelege: {
    funkendrache: { min: 2, max: 2 },
    wyvern: { min: 2, max: 2 },
    glutdrache: { min: 1, max: 2 },
    lindwurm: { min: 1, max: 1 },
    himmelsdrache: { min: 1, max: 1 },
  } as Readonly<Record<string, { readonly min: number; readonly max: number }>>,
  gelegeMin: 1,
  gelegeMax: 3,
  /**
   * Verschiebung durch `CLUTCH`: Summe beider Allele (0–6) gegen den Arttypischen Mittelwert.
   * Ab `clutchSchwelle` darüber +1, ebenso weit darunter −1.
   */
  clutchSchwelle: 1,
  /** Brutpflege-Instinkt der Mutter: Vitalität · (basis + anteil · Brutpflege/100). */
  brutpflegeBasis: 0.9,
  brutpflegeAnteil: 0.1,
  vitalitaetMax: 0.99,
} as const;
