import { describe, expect, it } from 'vitest';
import { halsAmUnterrand } from '../src/lib/drachenbilder.ts';
import type { Alphamaske } from '../src/raeume/geometrie.ts';

/** Maske aus Zeilen: '#' deckt, '.' ist frei. */
function maske(zeilen: string[]): Alphamaske {
  const h = zeilen.length, w = zeilen[0]!.length;
  const a = new Uint8Array(w * h);
  zeilen.forEach((z, y) => [...z].forEach((c, x) => (a[y * w + x] = c === '#' ? 255 : 0)));
  return { w, h, a };
}

describe('Drachenbilder', () => {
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
