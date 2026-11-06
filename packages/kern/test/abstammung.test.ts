import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  GEN_KATALOG, type Genom, type Stammbaum, allele, erwarteteInzucht, erzeugeGenom, erzeugeVerwandtschaftsrechner,
  erzeugeZufall, genetischesGeschlecht, inzuchtkoeffizient, leererStammbaum, trageEin, verpaare,
} from '../src/index.ts';
import { OHNE_MUTATION, tier } from './hilfen.ts';

/** Baut einen Stammbaum aus [id, mutter, vater]-Einträgen. */
function baum(eintraege: readonly (readonly [string, string | null, string | null])[]): Stammbaum {
  return eintraege.reduce((s, [id, mutter, vater]) => trageEin(s, id, { mutter, vater }), leererStammbaum());
}

describe('Inzuchtkoeffizient nach Wright', () => {
  it('nicht verwandte Eltern → 0', () => {
    const s = baum([['A', null, null], ['B', null, null], ['C', 'A', 'B']]);
    expect(inzuchtkoeffizient(s, 'A')).toBe(0);
    expect(inzuchtkoeffizient(s, 'C')).toBe(0);
  });

  it('Vollgeschwister → 0,25', () => {
    const s = baum([['A', null, null], ['B', null, null], ['S1', 'A', 'B'], ['S2', 'A', 'B'], ['X', 'S1', 'S2']]);
    expect(inzuchtkoeffizient(s, 'X')).toBe(0.25);
    expect(erwarteteInzucht(s, 'S1', 'S2')).toBe(0.25);
    expect(erzeugeVerwandtschaftsrechner(s).verwandtschaftsgrad('S1', 'S2')).toBe(0.5);
  });

  it('Halbgeschwister → 0,125', () => {
    const s = baum([['A', null, null], ['B', null, null], ['C', null, null], ['H1', 'A', 'B'], ['H2', 'A', 'C'], ['X', 'H1', 'H2']]);
    expect(inzuchtkoeffizient(s, 'X')).toBe(0.125);
  });

  it('Elternteil × Kind → 0,25, Cousins → 0,0625', () => {
    const s = baum([
      ['A', null, null], ['B', null, null], ['C', null, null], ['D', null, null],
      ['K', 'A', 'B'], ['X', 'A', 'K'],
      ['S1', 'A', 'B'], ['S2', 'A', 'B'], ['C1', 'S1', 'C'], ['C2', 'D', 'S2'], ['Y', 'C1', 'C2'],
    ]);
    expect(inzuchtkoeffizient(s, 'X')).toBe(0.25);
    expect(inzuchtkoeffizient(s, 'Y')).toBe(0.0625);
  });

  it('fortgesetzte Geschwisterpaarung: 0, 0,25, 0,375, 0,5, 0,59375, 0,671875', () => {
    let s = baum([['M0', null, null], ['V0', null, null]]);
    const erwartet = [0, 0.25, 0.375, 0.5, 0.59375, 0.671875];
    for (let g = 1; g <= erwartet.length; g++) {
      s = trageEin(s, `M${g}`, { mutter: `M${g - 1}`, vater: `V${g - 1}` });
      s = trageEin(s, `V${g}`, { mutter: `M${g - 1}`, vater: `V${g - 1}` });
      expect(inzuchtkoeffizient(s, `M${g}`)).toBeCloseTo(erwartet[g - 1]!, 12);
    }
  });

  it('Selbstverwandtschaft berücksichtigt die eigene Inzucht', () => {
    const s = baum([['A', null, null], ['B', null, null], ['S1', 'A', 'B'], ['S2', 'A', 'B'], ['X', 'S1', 'S2']]);
    const r = erzeugeVerwandtschaftsrechner(s);
    expect(r.verwandtschaft('A', 'A')).toBe(0.5);
    expect(r.verwandtschaft('X', 'X')).toBe(0.625);
    expect(r.verwandtschaftsgrad('A', 'S1')).toBe(0.5);
  });

  it('prüft Einträge', () => {
    const s = baum([['A', null, null]]);
    expect(() => trageEin(s, 'A')).toThrow(/bereits/);
    expect(() => trageEin(s, 'B', { mutter: 'Z', vater: null })).toThrow(/nicht eingetragen/);
    expect(() => trageEin(s, 'B', { mutter: 'A', vater: 'A' })).toThrow(/identisch/);
    expect(() => inzuchtkoeffizient(s, 'unbekannt')).toThrow(/nicht im Stammbaum/);
  });

  it('Eigenschaft: F liegt in [0, 1), Verwandtschaft ist symmetrisch, F(Kind) = f(Eltern)', () => {
    const stammbaumArb = fc.array(fc.tuple(fc.nat(), fc.nat(), fc.boolean()), { minLength: 1, maxLength: 40 }).map((zeilen) => {
      let s = leererStammbaum();
      zeilen.forEach(([a, b, gruender], i) => {
        const id = `T${i}`;
        if (gruender || i < 2) s = trageEin(s, id);
        else {
          const m = `T${a % i}`;
          let v = `T${b % i}`;
          if (v === m) v = `T${(b + 1) % i}`;
          s = v === m ? trageEin(s, id) : trageEin(s, id, { mutter: m, vater: v });
        }
      });
      return s;
    });
    fc.assert(fc.property(stammbaumArb, (s) => {
      const r = erzeugeVerwandtschaftsrechner(s);
      const ids = Object.keys(s);
      for (const id of ids) {
        const f = r.inzucht(id);
        expect(f).toBeGreaterThanOrEqual(0);
        expect(f).toBeLessThan(1);
        const e = s[id]!;
        if (e.mutter && e.vater) expect(f).toBe(r.verwandtschaft(e.mutter, e.vater));
      }
      for (const a of ids.slice(0, 8)) for (const b of ids.slice(0, 8)) expect(r.verwandtschaft(a, b)).toBe(r.verwandtschaft(b, a));
    }), { numRuns: 60 });
  });
});

describe('Inzucht im Genom', () => {
  it('Anteil herkunftsgleicher Allelpaare entspricht dem Inzuchtkoeffizienten', () => {
    // Jeder Gründer-Strang bekommt eine eigene Herkunft, damit Herkunftsgleichheit (IBD) messbar ist.
    const markiert = (id: string, geschlecht: 'ZZ' | 'ZW'): Genom => {
      const basis = tier(geschlecht === 'ZZ' ? 'maennlich' : 'weiblich').genom;
      return erzeugeGenom(geschlecht, (l, seite) => ({ id: allele(basis, l.id)[0]!.id, herkunft: `${id}-${seite}` }));
    };
    const z = erzeugeZufall(201);
    const kindMit = (m: Genom, v: Genom, zz: boolean): Genom => {
      for (;;) {
        const g = verpaare(m, v, z, OHNE_MUTATION).genom;
        if (!zz || genetischesGeschlecht(g) === 'ZZ') return g;
      }
    };
    const autosomal = GEN_KATALOG.loci.filter((l) => l.chromosom !== 'Z');
    const ibd = (g: Genom) => autosomal.filter((l) => {
      const [a, b] = allele(g, l.id);
      return a!.herkunft === b!.herkunft;
    }).length / autosomal.length;

    let summeVoll = 0;
    let summeZweiteGeneration = 0;
    const n = 300;
    for (let i = 0; i < n; i++) {
      const a = markiert('A', 'ZW');
      const b = markiert('B', 'ZZ');
      const s1 = kindMit(a, b, false);
      const s2 = kindMit(a, b, true);
      const x1 = kindMit(s1, s2, false);
      const x2 = kindMit(s1, s2, true);
      summeVoll += ibd(x1);
      summeZweiteGeneration += ibd(kindMit(x1, x2, false));
    }
    expect(Math.abs(summeVoll / n - 0.25)).toBeLessThan(0.04);
    expect(Math.abs(summeZweiteGeneration / n - 0.375)).toBeLessThan(0.04);
  });
});
