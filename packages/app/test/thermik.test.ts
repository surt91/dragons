import { describe, expect, it } from 'vitest';
import { LAVIERUNG, STEIGEN, breiteBei, linieBei, linienDer, mitteBei } from '../src/minispiele/rennen/thermik.ts';

/** Größen wie im Rennen: 1 bis 1,5 s Reiseflug breit, langsame bis schnelle Drachen. */
const GROESSEN = [[180, 171], [290, 171], [430, 171], [600, 171]] as const;
const SAATEN = Array.from({ length: 25 }, (_, i) => i * 7919 + 3);
const ZEITEN = [-2.5, 0, 1.3, 20];

describe('Luftlinien der Thermik', () => {
  it('gleiche Zone, gleiches Bild', () => {
    expect(linienDer(300, 171, 5)).toEqual(linienDer(300, 171, 5));
    expect(linienDer(300, 171, 5)).not.toEqual(linienDer(300, 171, 6));
  });

  it('bleiben samt Lavierung in der Zone, die äußeren stehen jederzeit an ihren Seiten', () => {
    for (const [b, h] of GROESSEN) {
      for (const saat of SAATEN) {
        const linien = linienDer(b, h, saat);
        for (const zeit of ZEITEN) {
          for (const l of linien) {
            for (const p of linieBei(l, h, zeit)) {
              const w = p.w * LAVIERUNG;
              expect(p.x - w).toBeGreaterThanOrEqual(0);
              expect(p.x + w).toBeLessThanOrEqual(b);
              expect(p.y).toBeGreaterThanOrEqual(0);
              expect(p.y).toBeLessThanOrEqual(h);
            }
          }
          for (const [l, seite] of [[linien[0]!, 0], [linien.at(-1)!, b]] as const) {
            expect(Math.abs(l.x - seite)).toBeLessThan(14);
            expect(breiteBei(l, h, h / 2, zeit)).toBeGreaterThan(0.7);
          }
        }
      }
    }
  });

  it('Schwaden und Windungen wandern nach oben', () => {
    const h = 171;
    const l = linienDer(300, h, 5)[0]!;
    for (const zeit of ZEITEN) {
      // In der Mitte der Zone, wo die Enden nicht auslaufen: Eine Sekunde später steht dieselbe Schwade weiter oben
      expect(breiteBei(l, h, 110 - STEIGEN, zeit + 1)).toBeCloseTo(breiteBei(l, h, 110, zeit), 6);
      // und die Linie liegt anders als zuvor: Sie schlängelt sich, statt auf einer festen Bahn zu laufen
      const versetzt = [40, 60, 80, 100, 120].map((y) => Math.abs(mitteBei(l, h, y, zeit + 1) - mitteBei(l, h, y, zeit)));
      expect(Math.max(...versetzt)).toBeGreaterThan(1);
    }
  });
});
