import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { SCHAU_TEILE, schauBeitraege, schauTeilpunkte, schauwert } from '../../src/index.ts';

const werteArb = fc.record({
  standardtreue: fc.integer({ min: 0, max: 100 }),
  glanz: fc.integer({ min: 0, max: 100 }),
  symmetrie: fc.integer({ min: 0, max: 100 }),
  seltenheit: fc.integer({ min: 0, max: 100 }),
  gelassenheit: fc.integer({ min: 0, max: 100 }),
  praesentation: fc.integer({ min: 0, max: 100 }),
});

describe('Schau: Erscheinung in Teilpunkten', () => {
  it('Beiträge summieren sich genau zum Schauwert', () => {
    fc.assert(fc.property(werteArb, (w) => {
      const b = schauBeitraege(w, w.praesentation / 100);
      const summe = SCHAU_TEILE.reduce((x, t) => x + b[t], 0);
      expect(summe).toBeCloseTo(schauwert(w, w.praesentation / 100), 9);
    }));
  });

  it('Teilpunkte summieren sich auf Zehntel genau zur Erscheinung, keiner negativ, Reihenfolge fest', () => {
    fc.assert(fc.property(werteArb, fc.integer({ min: 0, max: 2000 }), (w, z) => {
      const erscheinung = z / 10;
      const teile = schauTeilpunkte(w, erscheinung);
      expect(teile.length).toBeGreaterThan(0);
      expect(Math.round(teile.reduce((x, t) => x + t.punkte, 0) * 10)).toBe(z);
      for (const t of teile) expect(t.punkte).toBeGreaterThanOrEqual(0);
      const index = teile.map((t) => SCHAU_TEILE.indexOf(t.teil));
      expect(index).toEqual([...index].sort((a, b) => a - b));
    }));
  });

  it('die Standardtreue trägt bei einem typischen Drachen am meisten; ohne Präsentation kein Präsentationsteil', () => {
    const teile = schauTeilpunkte({ standardtreue: 80, glanz: 70, symmetrie: 90, seltenheit: 10, gelassenheit: 50, praesentation: 0 }, 60);
    expect(teile.map((t) => t.teil)).not.toContain('praesentation');
    const groesster = teile.reduce((a, b) => (b.punkte > a.punkte ? b : a));
    expect(groesster.teil).toBe('standardtreue');
  });
});
