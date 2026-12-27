import { describe, expect, it } from 'vitest';
import { LAVIERUNG, STEIGEN, breiteBei, schlierenDer } from '../src/minispiele/rennen/thermik.ts';

/** Größen wie im Rennen: 1 bis 1,5 s Reiseflug breit, langsame bis schnelle Drachen. */
const GROESSEN = [[180, 171], [290, 171], [430, 171], [600, 171]] as const;
const SAATEN = Array.from({ length: 25 }, (_, i) => i * 7919 + 3);
const ZEITEN = [-2.5, 0, 1.3, 20];

describe('Schlieren der Thermik', () => {
  it('gleiche Zone, gleiches Bild', () => {
    expect(schlierenDer(300, 171, 5)).toEqual(schlierenDer(300, 171, 5));
    expect(schlierenDer(300, 171, 5)).not.toEqual(schlierenDer(300, 171, 6));
  });

  it('bleiben samt Lavierung in der Zone und reichen bis an ihre Ränder', () => {
    for (const [b, h] of GROESSEN) {
      for (const saat of SAATEN) {
        for (const zeit of ZEITEN) {
          const xs: number[] = [];
          const ys: number[] = [];
          for (const l of schlierenDer(b, h, saat)) {
            for (const p of l.bahn) {
              const w = breiteBei(l, p.s, zeit) * LAVIERUNG;
              xs.push(p.x - Math.abs(p.nx) * w, p.x + Math.abs(p.nx) * w);
              ys.push(p.y - Math.abs(p.ny) * w, p.y + Math.abs(p.ny) * w);
            }
          }
          expect(Math.min(...xs)).toBeGreaterThanOrEqual(0);
          expect(Math.max(...xs)).toBeLessThanOrEqual(b);
          expect(Math.min(...ys)).toBeGreaterThanOrEqual(0);
          expect(Math.max(...ys)).toBeLessThanOrEqual(h);
          expect(Math.min(...xs)).toBeLessThan(14);
          expect(Math.max(...xs)).toBeGreaterThan(b - 14);
          expect(Math.min(...ys)).toBeLessThan(8);
          expect(Math.max(...ys)).toBeGreaterThan(h - 8);
        }
      }
    }
  });

  it('die Striche wandern auf ihrer Bahn nach oben', () => {
    const l = schlierenDer(300, 171, 5)[0]!;
    // Zwischen den auslaufenden Enden: Was jetzt bei s = 50 ist, steht eine halbe Sekunde später weiter oben auf der Bahn
    for (const zeit of ZEITEN) expect(breiteBei(l, 50 + STEIGEN * 0.5, zeit + 0.5)).toBeCloseTo(breiteBei(l, 50, zeit), 6);
    const hoehe = (s: number): number => l.bahn.find((p) => p.s >= s)!.y;
    expect(hoehe(50 + STEIGEN * 0.5)).toBeLessThan(hoehe(50) - 14);
  });
});
