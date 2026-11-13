import { describe, expect, it } from 'vitest';
import { EINFAERBUNG, halsAmUnterrand, tiefsterPunkt } from '../src/lib/drachenbilder.ts';
import type { Alphamaske } from '../src/raeume/geometrie.ts';

/** Maske aus Zeilen: '#' deckt, '.' ist frei. */
function maske(zeilen: string[]): Alphamaske {
  const h = zeilen.length, w = zeilen[0]!.length;
  const a = new Uint8Array(w * h);
  zeilen.forEach((z, y) => [...z].forEach((c, x) => (a[y * w + x] = c === '#' ? 255 : 0)));
  return { w, h, a };
}

describe('Drachenbilder', () => {
  it('Drachen, Porträts, Eier und Boxtür sind auf Papier eingefärbt', () => {
    expect(EINFAERBUNG).toBe('papier');
  });

  it('tiefster Punkt: Mitte der deckenden Punkte in der untersten Zeile, in Bildpixeln', () => {
    // Kopf hängt rechts tiefer als der Hals (Fressen an der Boxtür): die Schnauze ist die tiefste Stelle
    const m = maske([
      '##......',
      '##..###.',
      '##..###.',
      '.....##.',
      '........',
    ]);
    // Zeile 3 (unten deckend), Spalten 5 und 6 → Mitte 6,0 von 8 → bei Bildbreite 80: 60; Unterkante der Zeile: 4/5 · 50
    expect(tiefsterPunkt(m, 80, 50)).toEqual([60, 40]);
    expect(tiefsterPunkt(maske(['....', '....']), 40, 20)).toBeNull();
    // halb durchsichtige Ränder zählen nicht
    const rand = maske(['##', '..']);
    rand.a[2] = 60;
    expect(tiefsterPunkt(rand, 20, 20)).toEqual([10, 10]);
  });

  it('Platzhalter der Boxtür: der Hals am Unterrand neben dem Auge', () => {
    const m = maske([
      '..##....',
      '..##.##.',
      '..##.##.',
    ]);
    expect(halsAmUnterrand(m, 80, 30)).toEqual({ x: 30, breite: 20 });
    expect(halsAmUnterrand(m, 80, 60)).toEqual({ x: 60, breite: 20 });
  });
});
