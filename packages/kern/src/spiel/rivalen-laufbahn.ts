/**
 * Laufbahn der Aushängeschilder (ADR 0027) ohne den Drachen selbst: welche Generation in einem Jahr antritt, in welchem
 * Abschnitt ihrer Laufbahn und in welcher Liga. Schnell und ohne Genom – die Kampfliga (`kampfliga-plan.ts`) setzt danach
 * das Gestüt mit Kampf-Aushängeschild in dessen Liga; `rivalen.ts` erzeugt daraus den Drachen.
 */
import { AUSHAENGESCHILD, LAUFBAHN, type Laufbahnphase, type ZuechterDef } from './daten/rivalen.ts';
import { LIGA_REIHENFOLGE, type RivaleId } from './daten/wettbewerb.ts';
import { festerZufall } from './grundlagen.ts';
import type { Liga } from './typen.ts';

/** Laufbahn beginnt je Gestüt versetzt (aus dem Weltsamen), damit nicht alle im selben Jahr abtreten. */
export function laufbahnVersatz(seed: number, id: RivaleId): number {
  return festerZufall(seed, `aushaengeschild:${id}`).ganzzahl(0, AUSHAENGESCHILD.jahre - 1);
}

/** Generation, die in einem Spieljahr antritt (Jahre ≥ 1). */
export function generationImJahr(seed: number, id: RivaleId, jahr: number): number {
  return Math.floor((Math.max(1, jahr) - 1 + laufbahnVersatz(seed, id)) / AUSHAENGESCHILD.jahre);
}

/** Abschnitt der Laufbahn in ihrem n-ten Jahr. */
export function phaseIm(laufbahnJahr: number): Laufbahnphase {
  if (laufbahnJahr === 1) return 'jung';
  if (laufbahnJahr === AUSHAENGESCHILD.jahre) return 'abschied';
  return 'hoehe';
}

/** Liga eines Aushängeschilds in einem Abschnitt der Laufbahn: die Heimatliga, im ersten Jahr eine tiefer. */
export function ligaIn(z: Pick<ZuechterDef, 'heimatliga'>, phase: Laufbahnphase): Liga {
  const i = LIGA_REIHENFOLGE.indexOf(z.heimatliga) - LAUFBAHN[phase].ligenTiefer;
  return LIGA_REIHENFOLGE[Math.max(0, i)]!;
}

/** Erstes Spieljahr einer Generation (kann vor Jahr 1 liegen). */
export function vonJahrDerGeneration(seed: number, id: RivaleId, generation: number): number {
  return generation * AUSHAENGESCHILD.jahre - laufbahnVersatz(seed, id) + 1;
}

/** Liga, in der das Aushängeschild eines Gestüts mit Züchter in einem Spieljahr antritt. */
export function ligaDesAushaengeschilds(seed: number, id: RivaleId, z: Pick<ZuechterDef, 'heimatliga'>, jahr: number): Liga {
  const j = Math.max(1, jahr);
  const laufbahnJahr = j - vonJahrDerGeneration(seed, id, generationImJahr(seed, id, j)) + 1;
  return ligaIn(z, phaseIm(laufbahnJahr));
}
