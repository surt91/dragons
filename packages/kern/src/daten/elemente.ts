import type { ElementId } from '../genetik/typen.ts';

export interface ElementDef {
  readonly id: ElementId;
  readonly name: string;
  /** Nur Hybrid-Elemente: die beiden Grundelemente, aus denen es kodominant entsteht. */
  readonly aus?: readonly [ElementId, ElementId];
}

/**
 * Elemente. Grundelemente laut genetik.md; Hybrid-Elemente entstehen kodominant aus zwei
 * verschiedenen Allelen (z. B. Wind/Wasser → Blitz) und spalten in der F2 1 : 2 : 1 auf.
 * Erst eine Mutation fixiert sie als eigenes Allel (Entstehung `hybrid`).
 *
 * „Polarlicht“ (Licht/Wind) ist ein Vorschlag des Kerns: Damit ist schon mit den fünf
 * modellierten Arten (Funkendrache × Himmelsdrache) ein zweites Hybrid-Element erreichbar.
 */
export const ELEMENTE: readonly ElementDef[] = [
  { id: 'feuer', name: 'Feuer' },
  { id: 'eis', name: 'Eis' },
  { id: 'gift', name: 'Gift' },
  { id: 'wasser', name: 'Wasser' },
  { id: 'wind', name: 'Wind' },
  { id: 'erde', name: 'Erde' },
  { id: 'licht', name: 'Licht' },
  { id: 'blitz', name: 'Blitz', aus: ['wind', 'wasser'] },
  { id: 'magma', name: 'Magma', aus: ['feuer', 'erde'] },
  { id: 'dampf', name: 'Dampf', aus: ['feuer', 'eis'] },
  { id: 'polarlicht', name: 'Polarlicht', aus: ['licht', 'wind'] },
];

/** Element-Gegensätze erschweren Kreuzungen (nur mit Ritual, instabil). */
export const ELEMENT_GEGENSAETZE: readonly (readonly [ElementId, ElementId])[] = [
  ['feuer', 'eis'],
  ['erde', 'wind'],
];
