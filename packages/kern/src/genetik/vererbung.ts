import { VERERBUNGS_PARAMETER, type VererbungsParameter } from '../daten/parameter.ts';
import type { Zufall } from '../zufall.ts';
import { genetischesGeschlecht } from './genom.ts';
import type { Katalog } from './katalog.ts';
import { bildeKeimzelle } from './meiose.ts';
import type { Genom, Geschlecht, Individuum, Mutationsereignis, Nachkomme, StrangPaar } from './typen.ts';

export interface VerpaarungsOptionen {
  /** ID des Kindes; wird als Herkunft neuer Mutationen eingetragen. */
  readonly kindId?: string;
  /** Umweltfaktor auf die Mutationsrate, Standard 1. */
  readonly mutationsFaktor?: number;
  /** Einzelne Parameter überschreiben (z. B. in Tests). */
  readonly parameter?: Partial<VererbungsParameter>;
  readonly katalog?: Katalog;
}

export interface Zeugung {
  readonly genom: Genom;
  readonly mutationen: readonly Mutationsereignis[];
}

/**
 * Vererbung: Jeder Elternteil gibt je Chromosomenpaar einen rekombinierten Strang weiter.
 * Die Mutter darf genetisch ZW oder (temperatur-umgekehrt) ZZ sein, der Vater muss ZZ sein.
 */
export function verpaare(mutter: Genom, vater: Genom, zufall: Zufall, optionen: VerpaarungsOptionen = {}): Zeugung {
  if (genetischesGeschlecht(vater) !== 'ZZ') throw new Error('Der Vater muss genetisch ZZ sein.');
  const parameter = { ...VERERBUNGS_PARAMETER, ...optionen.parameter };
  const gemeinsam = { kindId: optionen.kindId, mutationsFaktor: optionen.mutationsFaktor, parameter, katalog: optionen.katalog };
  const ei = bildeKeimzelle(mutter, zufall, { ...gemeinsam, elternteil: 'mutter' });
  const samen = bildeKeimzelle(vater, zufall, { ...gemeinsam, elternteil: 'vater' });
  const zVater = samen.keimzelle.gonosom;
  if (zVater === 'W') throw new Error('Samenzelle mit W – unmöglich bei ZZ-Vater.');
  const genom: Genom = {
    autosomen: ei.keimzelle.autosomen.map((s, i): StrangPaar => [s, samen.keimzelle.autosomen[i]!]),
    gonosomen: [ei.keimzelle.gonosom, zVater],
  };
  return { genom, mutationen: [...ei.mutationen, ...samen.mutationen] };
}

/** Wahrscheinlichkeit, dass ein genetisches ZZ bei dieser Bruttemperatur zum Weibchen umgekehrt wird. */
export function umkehrWahrscheinlichkeit(bruttemperatur: number, parameter: VererbungsParameter = VERERBUNGS_PARAMETER): number {
  const { umkehrAb, umkehrVoll } = parameter;
  if (bruttemperatur <= umkehrAb) return 0;
  if (bruttemperatur >= umkehrVoll) return 1;
  return (bruttemperatur - umkehrAb) / (umkehrVoll - umkehrAb);
}

/**
 * Phänotypisches Geschlecht nach der Brut: ZW wird immer Weibchen; ZZ wird Männchen, außer
 * eine hohe Bruttemperatur kehrt es zum fruchtbaren Weibchen um.
 */
export function bestimmeGeschlecht(
  genom: Genom,
  bruttemperatur: number,
  zufall: Zufall,
  parameter: VererbungsParameter = VERERBUNGS_PARAMETER,
): { geschlecht: Geschlecht; umgekehrt: boolean } {
  if (genetischesGeschlecht(genom) === 'ZW') return { geschlecht: 'weiblich', umgekehrt: false };
  const umgekehrt = zufall.chance(umkehrWahrscheinlichkeit(bruttemperatur, parameter));
  return { geschlecht: umgekehrt ? 'weiblich' : 'maennlich', umgekehrt };
}

export interface NachkommenOptionen extends VerpaarungsOptionen {
  /** Bruttemperatur in °C; Standard siehe VERERBUNGS_PARAMETER. */
  readonly bruttemperatur?: number;
}

/** Zeugung plus Brut: Genom, Geschlecht (inkl. Temperatur-Umkehr) und Musterseed des Kindes. */
export function erzeugeNachkomme(
  mutter: Individuum,
  vater: Individuum,
  zufall: Zufall,
  optionen: NachkommenOptionen = {},
): Nachkomme {
  if (mutter.geschlecht !== 'weiblich') throw new Error('Die Mutter muss ein Weibchen sein.');
  if (vater.geschlecht !== 'maennlich') throw new Error('Der Vater muss ein Männchen sein.');
  const parameter = { ...VERERBUNGS_PARAMETER, ...optionen.parameter };
  const { genom, mutationen } = verpaare(mutter.genom, vater.genom, zufall, optionen);
  const { geschlecht, umgekehrt } = bestimmeGeschlecht(genom, optionen.bruttemperatur ?? parameter.standardBruttemperatur, zufall, parameter);
  const musterSeed = Math.floor(zufall.zahl() * 2 ** 31);
  return { genom, geschlecht, umgekehrt, musterSeed, mutationen };
}
