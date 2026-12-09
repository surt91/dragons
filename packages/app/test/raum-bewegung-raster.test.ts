import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { aufGeraetepixel } from '../src/lib/raum-bitmaps.ts';

describe('Bewegungs-Canvas im Raum', () => {
  it('liegt um ganze Gerätepixel neben dem Standbild und schneidet nichts ab', () => {
    const zahl = (min: number, max: number) => fc.double({ min, max, noNaN: true });
    fc.assert(fc.property(zahl(-50, 50), zahl(-50, 50), zahl(-60, 60), zahl(-60, 60), zahl(0.5, 40), (sx, sy, x, y, px) => {
      const e = aufGeraetepixel({ minX: sx, maxY: sy }, x, y, px);
      const dx = (e.minX - sx) * px, dy = (sy - e.maxY) * px;
      expect(Math.abs(dx - Math.round(dx))).toBeLessThan(1e-6);
      expect(Math.abs(dy - Math.round(dy))).toBeLessThan(1e-6);
      expect(e.minX).toBeLessThanOrEqual(x + 1e-6 / px);
      expect(e.maxY).toBeGreaterThanOrEqual(y - 1e-6 / px);
      expect((x - e.minX) * px).toBeLessThan(1 + 1e-6);
      expect((e.maxY - y) * px).toBeLessThan(1 + 1e-6);
    }));
  });
});
