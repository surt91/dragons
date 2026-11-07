/** Formatierung für die Anzeige (deutsche Schreibweise). */

const zahl2 = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const ganz = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 });
const sekunden1 = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** `p` mit zwei Nachkommastellen, z. B. „0,73“. */
export const formatP = (p: number): string => zahl2.format(p);
export const formatGanz = (x: number): string => ganz.format(x);
export const formatSekunden = (s: number): string => `${sekunden1.format(s)} s`;
export const formatProzent = (x: number): string => `${ganz.format(x * 100)} %`;
export const formatTaler = (x: number): string => `${ganz.format(x)} Taler`;

/**
 * Fünf grobe Stufen für Attribute (Anzeige ohne Messgeräte, siehe attribute.md).
 * Grenzen sind vorläufig.
 */
export function stufe(wert: number): { stufe: 1 | 2 | 3 | 4 | 5; name: string } {
  if (wert < 25) return { stufe: 1, name: 'sehr schwach' };
  if (wert < 42) return { stufe: 2, name: 'schwach' };
  if (wert < 58) return { stufe: 3, name: 'mittel' };
  if (wert < 75) return { stufe: 4, name: 'stark' };
  return { stufe: 5, name: 'sehr stark' };
}
