/**
 * Kapitälchen in IM Fell English SC nur für Texte ohne „ß“: Der SC-Schnitt setzt „ß“ als „SS“
 * (design/grafik/papiertheater-umsetzung.md 5.3). Titel mit „ß“ stehen in der normalen IM Fell English.
 */
export function kapitaelchenErlaubt(text: string): boolean {
  return !text.includes('ß') && !text.includes('ẞ');
}

/** CSS-Klasse für Titel: `kap` (Kapitälchen) oder keine. */
export function kapKlasse(text: string): string {
  return kapitaelchenErlaubt(text) ? 'kap' : '';
}
