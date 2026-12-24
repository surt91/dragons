/** Anzeige der eigenen Zuchtziele (ADR 0048): Zeichen, Worte und Kurzform. */
import type { WunschzielStand, WunschzielStufe } from '@drachen/kern';

export const WUNSCHZIEL_ZEICHEN = {
  erfuellt: { zeichen: '✓', text: 'erfüllt' },
  offen: { zeichen: '✗', text: 'fehlt' },
  unbekannt: { zeichen: '?', text: 'noch unbekannt' },
} as const satisfies Readonly<Record<WunschzielStufe, { readonly zeichen: string; readonly text: string }>>;

export function wunschzielKurz(stand: readonly WunschzielStand[]): string {
  const erfuellt = stand.filter((x) => x.stufe === 'erfuellt').length;
  return `${erfuellt} von ${stand.length} ${stand.length === 1 ? 'eigenen Ziel' : 'eigenen Zielen'}`;
}
