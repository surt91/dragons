/**
 * Wettbewerbe des Vertical Slice: Schau und Rennen (wettbewerbe.md, ADR 0002).
 */
import type { Disziplin, Leistungsattribut, Liga, Streckenprofil } from '../typen.ts';

/**
 * Leistungskorridor [B · (1 − u), B · (1 + o)]; Bindungsstufe und Eigenheiten verschieben o
 * (siehe BINDUNGSSTUFEN und EIGENHEIT_WIRKUNG in daten/drachenleben.ts).
 */
export const KORRIDOR: Readonly<Record<Disziplin, { readonly u: number; readonly o: number }>> = {
  schau: { u: 0.08, o: 0.08 },
  rennen: { u: 0.15, o: 0.15 },
};
/** Kleines Rauschen auf das Ergebnis (Streuung relativ zu B). */
export const ERGEBNIS_RAUSCHEN = 0.005;
export const NENNUNGSLIMIT = 3;
export const TEILNEHMER = 8;
/** Feste p bei aktiviertem Assistenzmodus. */
export const ASSISTENZ_P = 0.5;

/** Rennen: Gewichte je Streckenprofil; Masse bremst über der Schwelle. */
export const STRECKENPROFILE: Readonly<Record<Streckenprofil, { readonly name: string; readonly gewichte: Readonly<Partial<Record<Leistungsattribut, number>>> }>> = {
  sprint: { name: 'Sprint', gewichte: { geschwindigkeit: 0.65, wendigkeit: 0.2, ausdauer: 0.15 } },
  langstrecke: { name: 'Langstrecke', gewichte: { ausdauer: 0.5, geschwindigkeit: 0.35, wendigkeit: 0.15 } },
  bergpass: { name: 'Bergpass', gewichte: { wendigkeit: 0.5, geschwindigkeit: 0.3, ausdauer: 0.2 } },
};
export const RENNEN = {
  masseSchwelle: 40,
  masseMalus: 0.15,
  /** Nicht flugfähige Drachen (Stummelflügel, flügellos) im Flugrennen. */
  flugunfaehigFaktor: 0.75,
  flugMindestFluegel: 0.6,
} as const;

/** Schau: Anteile am Basiswert (Summe 1), Präsentation als Zustand obendrauf. */
export const SCHAU = {
  standardtreue: 0.45,
  glanz: 0.15,
  symmetrie: 0.2,
  seltenheit: 0.05,
  gelassenheit: 0.15,
  praesentationBonus: 0.08,
} as const;

/** Tagesform: Erschöpfung drückt den Basiswert. */
export const TAGESFORM_JE_ERSCHOEPFUNG = 0.1;

/** Stärke der NPC-Felder (Normalverteilung des Basiswerts). */
export const NPC_STAERKE: Readonly<Record<Disziplin, Readonly<Record<Liga, { readonly mittel: number; readonly streuung: number }>>>> = {
  schau: { dorf: { mittel: 58, streuung: 8 }, regional: { mittel: 68, streuung: 6 } },
  rennen: { dorf: { mittel: 36, streuung: 9 }, regional: { mittel: 48, streuung: 7 } },
};
/** NPC-Coaches: Skill gleichverteilt in diesem Bereich. */
export const NPC_SKILL: Readonly<Record<Liga, readonly [number, number]>> = { dorf: [0, 4], regional: [2, 7] };

export const LIGEN: Readonly<Record<Liga, { readonly name: string; readonly rufMindestens: number; readonly startgebuehr: number; readonly preisgeld: readonly number[]; readonly ruf: readonly number[] }>> = {
  dorf: { name: 'Dorf', rufMindestens: 0, startgebuehr: 15, preisgeld: [140, 80, 50], ruf: [3, 2, 1] },
  regional: { name: 'Regional', rufMindestens: 20, startgebuehr: 40, preisgeld: [300, 180, 100], ruf: [6, 3, 2] },
};

/** Sommer: große Turniere mit höherem Preisgeld. */
export const SOMMER_PREISFAKTOR = 1.5;

/**
 * Kalender je Spieljahr (Wochen 1–24): Schauen und Rennen etwa alle drei Wochen,
 * im Sommer Regionalturniere, im Winter zusätzliche Hallenschauen.
 */
export const KALENDER = {
  schauWochen: [2, 5, 8, 11, 14, 17, 19, 20, 22, 23],
  rennWochen: [3, 6, 7, 9, 10, 12, 15, 18, 21, 24],
  regionalWochen: [7, 8, 9, 10, 11, 12],
} as const;

export const RIVALEN_GESTUETE = [
  'Haus Ammerland', 'Gestüt Nebelmoor', 'Zwinger Kaltfurt', 'Hof Rabenstein',
  'Gestüt Silberquell', 'Zucht Dornenhag', 'Hof Wolkenweid', 'Gestüt Glutgrund',
] as const;

/** Gewichte der Merkmale im Rassestandard (aus REFERENZ_AUSSEHEN abgeleitet) und Toleranzen. */
export const STANDARD_MERKMALE = {
  diskret: { bauplan: 2, hornTyp: 1, rueckenTyp: 1, schwanzSpitze: 1, musterTyp: 1 },
  farbton: { gewicht: 2, toleranz: 25 },
  fluegel: { gewicht: 1, toleranz: 0.3 },
  rumpfLaenge: { gewicht: 1, toleranz: 0.2 },
  schnauze: { gewicht: 0.5, toleranz: 0.2 },
  kontrast: { gewicht: 0.5, toleranz: 0.25 },
} as const;
