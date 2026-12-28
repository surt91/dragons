/**
 * Kopieren aus der WebGL-Leinwand in ein 2D-Canvas.
 *
 * Firefox unter Android liefert `drawImage` aus einer WebGL-Leinwand oft noch das vorige Bild, wenn das Ziel auf der
 * Grafik liegt: Teile eines Drachen landeten bei einem anderen (Pixel 7 Pro, Firefox 162, 2026-12-28). `flush`, `finish`
 * und `readPixels` davor halfen nur manchmal; ein Ziel im Arbeitsspeicher bekam auf dem Gerät immer das richtige Bild.
 */

/** Browser, in dem die unmittelbare Kopie veraltet sein kann. */
export const kopieVeraltet = (kennung: string): boolean => /Android.*Firefox\//.test(kennung);

const UEBER_SPEICHER = typeof navigator !== 'undefined' && kopieVeraltet(navigator.userAgent);

/** Zeichnet den Ausschnitt (x, y, breite, hoehe; y nach unten) der WebGL-Leinwand bei (0, 0) in `ziel`. */
export function kopiereLeinwand(ziel: CanvasRenderingContext2D, leinwand: HTMLCanvasElement, x: number, y: number, breite: number, hoehe: number): void {
  if (!UEBER_SPEICHER) {
    ziel.drawImage(leinwand, x, y, breite, hoehe, 0, 0, breite, hoehe);
    return;
  }
  const zwischen = document.createElement('canvas');
  zwischen.width = breite;
  zwischen.height = hoehe;
  // `willReadFrequently` hält die Fläche im Arbeitsspeicher
  const ctx = zwischen.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('2D-Kontext nicht verfügbar');
  ctx.drawImage(leinwand, x, y, breite, hoehe, 0, 0, breite, hoehe);
  ziel.drawImage(zwischen, 0, 0);
}
