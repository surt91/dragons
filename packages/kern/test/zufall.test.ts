import { describe, expect, it } from 'vitest';
import { erzeugeZufall } from '../src/index.ts';

describe('Zufall', () => {
  it('ist deterministisch bei gleichem Seed', () => {
    const a = erzeugeZufall(42), b = erzeugeZufall(42);
    for (let i = 0; i < 100; i++) expect(a.zahl()).toBe(b.zahl());
  });

  it('liefert gleichverteilte Zahlen in [0, 1)', () => {
    const z = erzeugeZufall(7);
    let summe = 0;
    for (let i = 0; i < 100_000; i++) {
      const x = z.zahl();
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
      summe += x;
    }
    expect(summe / 100_000).toBeCloseTo(0.5, 2);
  });

  it('erzeugt unabhängige Abzweigungen', () => {
    const z = erzeugeZufall(1);
    const a = z.abzweigen(), b = z.abzweigen();
    expect(a.zahl()).not.toBe(b.zahl());
  });
});
