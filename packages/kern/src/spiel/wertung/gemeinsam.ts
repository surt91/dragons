/** Rechnungen, die mehrere Disziplinen in der Wertung teilen: Einflüsse auf den Start, p des Personals, Gewichte. */
import type { Zufall } from '../../zufall.ts';
import type { SpielArt } from '../daten/arten.ts';
import { STELLGROESSEN, type Stellwerte } from '../daten/schwierigkeit.ts';
import { type RivaleDef, RIVALE_SCHWERPUNKT } from '../daten/wettbewerb.ts';
import { COACH } from '../daten/wirtschaft.ts';
import type { Veranstaltung } from '../festtage.ts';
import type { EigenheitId } from '../typen.ts';

export function runde(x: number): number {
  return Math.round(x * 10) / 10;
}

/**
 * Ein Einfluss auf den Start (für die Anzeige vor dem Start): Bindung und Eigenheiten verschieben die
 * Korridor-Obergrenze (`o`). Meister- und Kampftechniken ändern die Handhabung im Minispiel (`handhabung`); die der
 * Schau verschiebt dazu die Obergrenze.
 */
export interface KorridorEinfluss {
  readonly quelle: 'bindung' | 'eigenheit' | 'technik';
  /** Bei unbekannten Eigenheiten „unbekannte Eigenheit“. */
  readonly text: string;
  /** Verschiebung von o (0,02 = +2 Prozentpunkte). */
  readonly o: number;
  /** Beteiligte Eigenheit (auch wenn sie noch unbekannt ist – nicht anzeigen). */
  readonly eigenheit?: EigenheitId;
  /** Technik: was sie im Minispiel ändert, in Worten (z. B. „Ein Schnellstoß kostet weniger Kraft.“). */
  readonly handhabung?: string;
}

/**
 * Summe der Verschiebungen aus Bindung und Eigenheiten (0,02 = +2 %): In der Schau verschieben sie die
 * Korridor-Obergrenze, in Rennen und Zielschießen Grundtempo bzw. Werte des Drachen (ADR 0021).
 */
export function verschiebung(einfluesse: readonly KorridorEinfluss[]): number {
  return einfluesse.reduce((s, e) => s + e.o, 0);
}

/** p aus der Verteilung eines Coaches mit Skill 0–10 (der Stallbursche hat Skill 0). */
export function coachP(skill: number, zufall: Zufall): number {
  const mittel = erwartungP(skill);
  const streuung = Math.max(COACH.streuungMin, COACH.streuungBasis - COACH.streuungJeSkill * skill);
  return Math.min(1, Math.max(0, mittel + streuung * zufall.gauss()));
}

/** Erwartungswert des p eines Coaches: 0,40 + 0,05 · Skill (Stallbursche 0,40, Skill 10 ergibt 0,90). */
export function erwartungP(skill: number): number {
  return Math.min(1, COACH.pBasis + COACH.pJeSkill * skill);
}

/** Gewichtete Auswahl (Gewichte ≥ 0, mindestens eines > 0). */
export function gewichtet<T extends string>(zufall: Zufall, gewichte: Readonly<Partial<Record<T, number>>>): T {
  const eintraege = (Object.entries(gewichte) as [T, number][]).filter(([, g]) => g > 0);
  let r = zufall.zahl() * eintraege.reduce((summe, [, g]) => summe + g, 0);
  for (const [x, g] of eintraege) {
    r -= g;
    if (r < 0) return x;
  }
  return eintraege[eintraege.length - 1]![0];
}

/** Art eines Gegners: Das Gestüt schickt oft seine Lieblingsart, sonst eine aus der Verteilung der Liga. */
export function schwerpunktOder(rivale: RivaleDef, gewichte: Readonly<Partial<Record<SpielArt, number>>>, zufall: Zufall): SpielArt {
  return zufall.chance(RIVALE_SCHWERPUNKT) ? rivale.schwerpunkt : gewichtet(zufall, gewichte);
}

/** Disziplinen, in denen nur die Gestüte des Felds antreten. */
export const OHNE_GAESTE = { gestuete: [], anzahl: 0 } as const;

/** Woran ein Gegnerfeld hängt: Spiel (Seed), Veranstaltung und Grad. */
export const feldSchluessel = (seed: number, v: Veranstaltung, w: Stellwerte): string => `${seed}|${v.id}|${STELLGROESSEN.map((x) => w[x]).join(',')}`;

/** Was ein Minispiel gemeldet hat, als Objekt; alles andere als ein leeres. */
export function alsObjekt(ausfuehrung: unknown): object {
  return typeof ausfuehrung === 'object' && ausfuehrung !== null ? ausfuehrung : {};
}
