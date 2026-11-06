import { ELEMENT_GEGENSAETZE, ELEMENTE, type ElementDef } from '../daten/elemente.ts';
import type { ElementId } from './typen.ts';

export interface ElementAuspraegung {
  /** Ausgeprägtes Element; `null` bei einem Doppel-Element ohne passendes Hybrid. */
  readonly element: ElementId | null;
  /** Beteiligte Elemente: eines bei reinerbigen und fixierten Tieren, sonst zwei. */
  readonly elemente: readonly ElementId[];
  /** Das ausgeprägte Element ist ein Hybrid-Element (Blitz, Magma …). */
  readonly hybrid: boolean;
  /** Hybrid-Element beruht auf einem echten, reinerbig züchtbaren Allel. */
  readonly fixiert: boolean;
  readonly reinerbig: boolean;
}

const NACH_ID = new Map<string, ElementDef>(ELEMENTE.map((e) => [e.id, e]));
const REIHENFOLGE: readonly string[] = ELEMENTE.map((e) => e.id);
const paarSchluessel = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);
const HYBRID_AUS = new Map<string, ElementId>(
  ELEMENTE.filter((e) => e.aus).map((e) => [paarSchluessel(e.aus![0], e.aus![1]), e.id]),
);

/** Hybrid-Element, das zwei verschiedene Grundelemente kodominant bilden (z. B. Wind + Wasser → Blitz). */
export function hybridAus(a: string, b: string): ElementId | null {
  return a === b ? null : (HYBRID_AUS.get(paarSchluessel(a, b)) ?? null);
}

export function istElementGegensatz(a: ElementId, b: ElementId): boolean {
  const grund = (e: ElementId): readonly ElementId[] => NACH_ID.get(e)?.aus ?? [e];
  return ELEMENT_GEGENSAETZE.some(([x, y]) =>
    grund(a).some((ga) => grund(b).some((gb) => (ga === x && gb === y) || (ga === y && gb === x))));
}

/** Kodominante Ausprägung des Elements aus den beiden Allelen. */
export function elementAuspraegung(allele: readonly string[]): ElementAuspraegung {
  const ids = allele as readonly ElementId[];
  const a = ids[0]!;
  const b = ids[1] ?? a;
  if (a === b) {
    const hybrid = Boolean(NACH_ID.get(a)?.aus);
    return { element: a, elemente: [a], hybrid, fixiert: hybrid, reinerbig: true };
  }
  // Fixiertes Hybrid-Allel zusammen mit einem seiner Grundelemente prägt das Hybrid aus.
  for (const [x, y] of [[a, b], [b, a]] as const) {
    if (NACH_ID.get(x)?.aus?.includes(y)) return { element: x, elemente: [x], hybrid: true, fixiert: true, reinerbig: false };
  }
  // Kodominant: Reihenfolge der Stränge spielt keine Rolle, daher kanonisch sortiert.
  const elemente = [a, b].sort((x, y) => REIHENFOLGE.indexOf(x) - REIHENFOLGE.indexOf(y));
  const h = hybridAus(a, b);
  if (h) return { element: h, elemente, hybrid: true, fixiert: false, reinerbig: false };
  return { element: null, elemente, hybrid: false, fixiert: false, reinerbig: false };
}
