/**
 * Texte der Gründung (ADR 0031): Namen der Gen-Gruppen der Werkstatt, Erklärungen je Startweg, Punkte als Text. Was
 * etwas kostet und ob es erlaubt ist, rechnet der Kern (`gruendung.ts`).
 */
import type { Gengruppe, Gruendungsweg, Schwierigkeit } from '@drachen/kern';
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
  markt: 'Wähle zwei oder drei Drachen aus einem Angebot.',
  werkstatt: 'Stelle dein Gründerpaar selbst zusammen.',
} as const satisfies Record<Gruendungsweg, string>;

/** Voreinstellung in einem Satz (Zustand). */
export function gradSatz(grad: Schwierigkeit, punkte: number | null): string {
  switch (grad) {
    case 'schwer': return `${punkteText(punkte ?? 0)}, nur verbreitete Arten.`;
    case 'ausgewogen': return `${punkteText(punkte ?? 0)}, nur verbreitete Arten.`;
    case 'sandbox': return 'Ohne Grenze, alle Arten und Anlagen.';
    default: return grad satisfies never;
  }
}

/** „1 Punkt“, „12 Punkte“. */
export function punkteText(n: number): string {
  return `${n} ${Math.abs(n) === 1 ? 'Punkt' : 'Punkte'}`;
}

/** Kosten eines Allels als kurzes Zeichen: „+12“, „−3“, „0“. */
export function kostenZeichen(k: number): string {
  return k > 0 ? `+${k}` : k < 0 ? `−${-k}` : '0';
}
