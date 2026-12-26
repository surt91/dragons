/** Das gemalte Richterpult, eines für Schau und Kampf (`werkzeuge/raeume/einzelbilder.py`): Vorderseite mit rotem Behang. */
import type { BildId } from '../raeume/typen.ts';
import { kulissenBild } from './kulissenbild.ts';

const PULT_BILD: BildId = 'minispiele/richterpult';

/** Zeichnet das Pult mittig auf `x`, Oberkante der Platte bei `oben`; die Höhe folgt dem Bild (gut ein Drittel der Breite). */
export function zeichnePult(ctx: CanvasRenderingContext2D, x: number, oben: number, breite: number): void {
  const bild = kulissenBild(PULT_BILD);
  if (bild) ctx.drawImage(bild, x - breite / 2, oben, breite, (breite * bild.naturalHeight) / bild.naturalWidth);
}
