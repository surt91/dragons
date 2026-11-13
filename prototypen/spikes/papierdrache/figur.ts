/**
 * Schnittkanten zum Vergleich. Die Gliederfigur selbst liegt seit der Übernahme in packages/darstellung
 * (src/figur/); gewählt ist die Fassung ohne Kante (ADR 0015), die Kanten hier dienen nur dem Vergleich.
 */

/** Teilbild mit einer Kante in `farbe` (Breite in Bildpixeln) ringsum; liefert Bild und Versatz. */
export function mitKante(bild: HTMLCanvasElement, breite: number, farbe: string): { bild: HTMLCanvasElement; versatz: number } {
  const r = Math.ceil(breite);
  const c = document.createElement('canvas');
  c.width = bild.width + 2 * r;
  c.height = bild.height + 2 * r;
  const ctx = c.getContext('2d')!;
  const schritte = Math.max(8, Math.round(breite * 5));
  for (let i = 0; i < schritte; i++) {
    const w = (i / schritte) * Math.PI * 2;
    ctx.drawImage(bild, r + Math.cos(w) * breite, r + Math.sin(w) * breite);
  }
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = farbe;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(bild, r, r);
  return { bild: c, versatz: r };
}
