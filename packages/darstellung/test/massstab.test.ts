import { describe, expect, it } from 'vitest';
import { Massstabsvorrat, massstabStufe } from '../src/figur/massstab.ts';

describe('Vorrat je Maßstab', () => {
  it('rundet auf Stufen, höchstens 2,5 % daneben, und bleibt auf einer Stufe stehen', () => {
    for (let sk = 0.05; sk < 8; sk *= 1.013) {
      const s = massstabStufe(sk);
      expect(Math.abs(s / sk - 1)).toBeLessThan(0.026);
      expect(massstabStufe(s)).toBe(s);
    }
  });

  /** Maßstab aus einer gedrehten Abbildung, wie beim Zeichnen gerechnet: Determinante mit Rundung. */
  const gedreht = (sk: number, w: number): number => {
    const a = sk * Math.cos(w), b = sk * Math.sin(w);
    return Math.sqrt(Math.abs(a * a + b * b));
  };

  it('legt bei drehender Figur nichts neu an, auch genau auf einer Stufengrenze', () => {
    for (const sk of [0.393, 0.46, 1, 1.05 ** 3.5, 1.05 ** -12.5]) {
      const v = new Massstabsvorrat<object, number>(), figur = {};
      let angelegt = 0;
      for (let i = 0; i < 500; i++) v.hole(figur, gedreht(sk, Math.sin(i) * 0.6), () => ++angelegt);
      expect(angelegt).toBeLessThanOrEqual(2);
    }
  });

  it('hält mehrere Maßstäbe derselben Figur nebeneinander (Tiefenbahnen des Feldrennens)', () => {
    const v = new Massstabsvorrat<object, number>(), figur = {};
    let angelegt = 0;
    for (let i = 0; i < 100; i++) for (const tiefe of [0.88, 1, 1.12]) v.hole(figur, 0.4 * tiefe, () => ++angelegt);
    expect(angelegt).toBe(3);
  });

  it('legt neu an, wenn der Wert zu anderen Einstellungen gehört, und trennt die Schlüssel', () => {
    const v = new Massstabsvorrat<object, string>(), figur = {};
    expect(v.hole(figur, 1, () => 'hell', (w) => w === 'hell')).toBe('hell');
    expect(v.hole(figur, 1, () => 'dunkel', (w) => w === 'dunkel')).toBe('dunkel');
    expect(v.hole(figur, 1, () => 'neu', (w) => w === 'hell')).toBe('hell');
    expect(v.hole({}, 1, () => 'andere')).toBe('andere');
  });
});
