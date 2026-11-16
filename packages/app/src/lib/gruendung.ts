/**
 * Texte der Gründung (ADR 0031): Namen der Gen-Gruppen der Werkstatt, Erklärungen je Startweg, Punkte als Text. Was
 * etwas kostet und ob es erlaubt ist, rechnet der Kern (`gruendung.ts`).
 */
import { GRUENDUNGSMARKT, GRUENDUNG_JE_GRAD, type Gengruppe, type Gruendungsweg, type Schwierigkeit } from '@drachen/kern';
import type { InfoSchluessel } from './katalog.ts';

/** Reiter der Werkstatt je Gen-Gruppe. */
export const GENGRUPPE_NAME = {
  farbe: 'Farbe', muster: 'Muster', bauplan: 'Körperbau', kopf: 'Kopf', element: 'Element',
  leistung: 'Leistung', wesen: 'Wesen', zucht: 'Zucht', gesundheit: 'Gesundheit',
} as const satisfies Record<Gengruppe, string>;

/** Erklärung je Startweg. */
export const GRUENDUNGSWEG_INFO = {
  klassisch: 'klassischerStart', markt: 'gruendungsmarkt', werkstatt: 'gruenderwerkstatt',
} as const satisfies Record<Gruendungsweg, InfoSchluessel>;

/** Was der Startweg in einem Satz bietet (Zustand, keine Erklärung). */
export const GRUENDUNGSWEG_SATZ = {
  klassisch: 'Zwei Funkendrachen und ihr erstes Ei.',
  markt: `Wähle ${GRUENDUNGSMARKT.auswahl[0]} oder ${GRUENDUNGSMARKT.auswahl[1]} Drachen aus einem Angebot.`,
  werkstatt: 'Stelle dein Gründerpaar selbst zusammen.',
} as const satisfies Record<Gruendungsweg, string>;

/** Voreinstellung in einem Satz (Zustand), aus ihrer Zeile in `GRUENDUNG_JE_GRAD`. */
export function gradSatz(grad: Schwierigkeit): string {
  const g: { readonly punkte: number | null; readonly seltenes: boolean } = GRUENDUNG_JE_GRAD[grad];
  return `${g.punkte === null ? 'Ohne Grenze' : punkteText(g.punkte)}, ${g.seltenes ? 'alle Arten und Anlagen' : 'nur verbreitete Arten'}.`;
}

/** „1 Punkt“, „12 Punkte“. */
export function punkteText(n: number): string {
  return `${n} ${Math.abs(n) === 1 ? 'Punkt' : 'Punkte'}`;
}

/** Kosten eines Allels als kurzes Zeichen: „+12“, „−3“, „0“. */
export function kostenZeichen(k: number): string {
  return k > 0 ? `+${k}` : k < 0 ? `−${-k}` : '0';
}
