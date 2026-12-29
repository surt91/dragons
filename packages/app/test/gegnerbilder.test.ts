import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { folgeStelle, malReihenfolge, naechstesBild } from '../src/minispiele/rennen/gegnerbilder.ts';

describe('Bilderfolgen der Gegner im Feldrennen', () => {
  const folge = { zyklen: 2, bilderJeZyklus: 16 };

  it('die Stelle bleibt in der Folge und wiederholt sich nach ihren Zyklen, auch bei zurückgestellter Uhr', () => {
    fc.assert(fc.property(fc.integer({ min: -20, max: 200 }), fc.double({ min: 0, max: 0.999, noNaN: true }), (runden, phase) => {
      const stelle = folgeStelle({ runden, phase }, folge);
      expect(stelle).toBeGreaterThanOrEqual(0);
      expect(stelle).toBeLessThan(32);
      expect(folgeStelle({ runden: runden + folge.zyklen, phase }, folge)).toBe(stelle);
    }));
    expect(folgeStelle({ runden: 0, phase: 0 }, folge)).toBe(0);
    expect(folgeStelle({ runden: 1, phase: 0.5 }, folge)).toBe(24);
  });

  it('gemalt wird jedes Bild genau einmal, und die fertigen liegen immer etwa gleich weit auseinander', () => {
    for (const anzahl of [1, 12, 16, 32]) {
      const reihe = malReihenfolge(anzahl);
      expect([...reihe].sort((a, b) => a - b)).toEqual(Array.from({ length: anzahl }, (_, i) => i));
    }
    // nach 2, 4, 8 Bildern ist die größte Lücke im Kreis die Hälfte, ein Viertel, ein Achtel der Folge
    for (const fertig of [2, 4, 8]) {
      const da = malReihenfolge(32).slice(0, fertig).sort((a, b) => a - b);
      expect(Math.max(...da.map((x, i) => ((da[(i + 1) % da.length]! - x + 32) % 32)))).toBe(32 / fertig);
    }
  });

  it('solange ein Bild fehlt, steht das nächstliegende dafür, auch über das Ende hinweg', () => {
    const fertig = [true, false, false, false, true, false, false, false];
    expect([0, 1, 3, 4, 6, 7].map((i) => naechstesBild(fertig, i))).toEqual([0, 0, 4, 4, 4, 0]);
    expect(naechstesBild([false, false], 1)).toBeNull();
  });
});
