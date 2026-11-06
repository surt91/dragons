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
};

export const LEBENSPHASEN: readonly { readonly phase: Lebensphase; readonly name: string; readonly abWoche: number }[] = [
  { phase: 'schluepfling', name: 'Schlüpfling', abWoche: 0 },
  { phase: 'jungdrache', name: 'Jungdrache', abWoche: 2 },
  { phase: 'halbstarker', name: 'Halbstarker', abWoche: 6 },
  { phase: 'adult', name: 'Adult', abWoche: 12 },
  // „Alt“ hängt von der Lebensdauer ab, siehe AUFZUCHT.altAbWochen
];

export const AUFZUCHT = {
  /** Training erhöht den Bedarf an Protein und Fett. */
  trainingsBedarf: 1.2,
  /** Entwicklung beim Schlupf und Reife durch bloßes Wachstum (Rest nur durch Training). */
  entwicklungBeimSchlupf: 0.15,
  reifeOhneTraining: 0.7,
  /** Wochen bis zur vollen Reife (Ende Halbstarker). */
  reifeWochen: 12,
  /** Höchster Entwicklungsschritt je Woche durch Wachstum. */
  wachstumJeWoche: 0.08,
  /** Trainingsfortschritt: k · Lernrate · Gewicht · (1 − Entwicklung). */
  trainingK: 0.06,
  /** Abbau über der Reife ohne Training je Woche. */
  trainingsAbbau: 0.004,
  erschoepfungJeTraining: 0.12,
  erholungJeWoche: 0.2,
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
  bindungJeWoche: { schluepfling: 3, jungdrache: 3, halbstarker: 2, adult: 1, alt: 1 } as Readonly<Record<Lebensphase, number>>,
  /** Alt ab: Wochen = 24 · (basisJahre + jahreJeLebensdauer · Lebensdauer/100). */
  altBasisJahre: 4,
  altJahreJeLebensdauer: 4,
} as const;

export const BRUT = {
  temperaturMin: 26,
  temperaturMax: 36,
  standardTemperatur: 30,
  /** Brutdauer in Wochen: unter 29 °C drei, unter 32 °C zwei, sonst eine. */
  brutdauer: [{ unter: 29, wochen: 3 }, { unter: 32, wochen: 2 }] as readonly { readonly unter: number; readonly wochen: number }[],
  brutdauerHeiss: 1,
  /** Außerhalb dieses Bereichs sinkt die Schlupfchance. */
  optimalMin: 28,
  optimalMax: 34,
  temperaturMalus: 0.8,
  /** Erholung der Mutter nach einem Gelege (Wochen). */
  erholungNachGelege: 4,
  fruehlingsBonus: 1.15,
} as const;
