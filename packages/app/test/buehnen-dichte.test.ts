import { describe, expect, it } from 'vitest';
import { buehnenDichte } from '../src/buehne/dichte.ts';

describe('buehnenDichte', () => {
  it('zeichnet auf Handys im Querformat weniger Pixel als Bühnenpixel', () => {
    // Pixel 7 Pro und iPhone 12 Pro Max: Bühne auf gut ein Drittel verkleinert
    expect(buehnenDichte(0.357, 2.6)).toBe(0.75);
    expect(buehnenDichte(0.4, 3)).toBe(0.75);
  });

  it('bleibt auf einfachen Bildschirmen auch in kleinen Fenstern bei 1', () => {
    expect(buehnenDichte(0.4, 1)).toBe(1);
    expect(buehnenDichte(1, 1)).toBe(1);
  });

  it('gibt dichten großen Bildschirmen mehr, höchstens das 2,5-Fache', () => {
    expect(buehnenDichte(1, 2)).toBe(2);
    expect(buehnenDichte(3, 2)).toBe(2.5);
  });

  it('kommt ohne Angabe des Geräts aus', () => {
    expect(buehnenDichte(1, Number.NaN)).toBe(1);
  });
});
