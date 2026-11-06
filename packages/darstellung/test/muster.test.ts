import { describe, expect, it } from 'vitest';
import { leereMusterCache, musterBytes, musterMaske, turing } from '../src/muster/index.ts';

const KURZ = { breite: 48, hoehe: 36, iterationen: 400 } as const;

describe('Turing-Muster', () => {
  it('ist deterministisch (ohne Cache zweimal gerechnet → bitgleich)', () => {
    const a = turing('flecken', 11, { ...KURZ, cache: false });
    const b = turing('flecken', 11, { ...KURZ, cache: false });
    expect(a.daten).not.toBe(b.daten);
    expect(Array.from(a.daten)).toEqual(Array.from(b.daten));
  });

  it('liefert Float32Array mit endlichen Werten im erwarteten Bereich', () => {
    for (const typ of ['flecken', 'streifen', 'netz'] as const) {
      const m = turing(typ, 3, { ...KURZ, cache: false });
      expect(m.daten).toBeInstanceOf(Float32Array);
      expect(m.daten).toHaveLength(KURZ.breite * KURZ.hoehe);
      for (const v of m.daten) {
        expect(Number.isFinite(v)).toBe(true);
        expect(v).toBeGreaterThanOrEqual(-1e-3);
        expect(v).toBeLessThan(1);
      }
    }
  });

  it('verschiedene Seeds und Typen ergeben verschiedene Muster', () => {
    const a = turing('flecken', 1, { ...KURZ, cache: false });
    const b = turing('flecken', 2, { ...KURZ, cache: false });
    const c = turing('streifen', 1, { ...KURZ, cache: false });
    expect(Array.from(a.daten)).not.toEqual(Array.from(b.daten));
    expect(Array.from(a.daten)).not.toEqual(Array.from(c.daten));
  });

  it('cacht Ergebnisse', () => {
    leereMusterCache();
    const a = turing('netz', 5, KURZ);
    expect(turing('netz', 5, KURZ)).toBe(a);
    leereMusterCache();
    const b = turing('netz', 5, KURZ);
    expect(b).not.toBe(a);
    expect(Array.from(b.daten)).toEqual(Array.from(a.daten));
  });

  it('volle Auflösung bildet Flecken aus (Standardparameter)', () => {
    const m = turing('flecken', 11);
    const maske = musterMaske(m);
    const anteil = maske.reduce((x, v) => x + (v > 128 ? 1 : 0), 0) / maske.length;
    // Flecken bedecken einen Teil, aber nicht alles
    expect(anteil).toBeGreaterThan(0.03);
    expect(anteil).toBeLessThan(0.7);
    expect(musterBytes(m)).toHaveLength(128 * 96);
  });

  it('übersteht ungewöhnliche Seeds', () => {
    for (const seed of [0, -5, 1.5, 2 ** 40, Number.NaN]) {
      const m = turing('flecken', seed, { ...KURZ, iterationen: 50, cache: false });
      expect(m.daten.every(Number.isFinite)).toBe(true);
    }
  });
});
