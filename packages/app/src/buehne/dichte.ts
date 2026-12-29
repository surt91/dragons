/** Mehr Gerätepixel je CSS-Pixel bekommen Drachen auf der Bühne nicht, wie Bilder in Fenstern: Handys haben 2,6 bis 3,5. */
const GERAET_HOECHSTENS = 2;

/**
 * Bildpixel je Bühnenpixel für die Drachen im Raum. Grob gestuft, damit kleine Größenänderungen des Fensters keine
 * neuen Bilder verlangen. Unter 1 nur auf dichten Bildschirmen (Handys, ADR 0066): Laden und Bewegen kosten dort je
 * Pixel am meisten, und bei 2 Pixeln je CSS-Pixel sieht man den Unterschied nicht.
 */
export function buehnenDichte(skala: number, geraet: number): number {
  const ziel = skala * Math.min(GERAET_HOECHSTENS, Math.max(1, geraet || 1));
  if (geraet >= GERAET_HOECHSTENS && ziel < 0.875) return 0.75;
  return Math.min(2.5, Math.max(1, Math.round(ziel * 2) / 2));
}
