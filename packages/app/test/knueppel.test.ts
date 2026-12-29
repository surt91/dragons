import { describe, expect, it } from 'vitest';
import { KNUEPPEL, ausschlag, auslenken, richtungAus, schub } from '../src/minispiele/knueppel.ts';

const MITTE = { x: 100, y: 200 };

describe('Steuerknüppel', () => {
  it('zählt den Weg vom Aufsetzpunkt, nicht den Ort des Fingers', () => {
    expect(ausschlag(auslenken(MITTE, MITTE, 'senkrecht').weg)).toBe(0);
    expect(ausschlag(auslenken(MITTE, { x: 100, y: 200 - KNUEPPEL.weg }, 'senkrecht').weg)).toBe(-1);
    const halb = ausschlag(auslenken(MITTE, { x: 100, y: 220 }, 'senkrecht').weg);
    expect(halb).toBeGreaterThan(0.2);
    expect(halb).toBeLessThan(0.8);
  });

  it('ein wackelnder Daumen steuert nicht, und seitwärts zählt beim senkrechten Knüppel nichts', () => {
    expect(ausschlag({ x: 0, y: KNUEPPEL.ruhe })).toBe(0);
    expect(auslenken(MITTE, { x: 300, y: 200 }, 'senkrecht')).toEqual({ mitte: MITTE, weg: { x: 0, y: 0 } });
  });

  it('die Mitte kommt mit, damit Umkehren sofort wirkt', () => {
    const { mitte, weg } = auslenken(MITTE, { x: 100, y: 50 }, 'senkrecht');
    expect(weg.y).toBe(-KNUEPPEL.weg);
    expect(mitte.y).toBe(50 + KNUEPPEL.weg);
    expect(ausschlag(auslenken(mitte, { x: 100, y: 50 + 2 * KNUEPPEL.weg }, 'senkrecht').weg)).toBe(1);
  });

  it('frei schiebt in jede Richtung: in der Mitte nichts, dann sacht, außen voll', () => {
    const laenge = (x: number, y: number) => Math.hypot(schub({ x, y }).x, schub({ x, y }).y);
    expect(laenge(KNUEPPEL.ruhe, 0)).toBe(0);
    expect(laenge(KNUEPPEL.weg / 2, 0)).toBeLessThan(0.35);
    expect(laenge(KNUEPPEL.weg / 2, 0)).toBeGreaterThan(0.1);
    for (const [x, y] of [[300, 0], [-300, 300], [40, -900]] as const) {
      const { weg } = auslenken({ x: 0, y: 0 }, { x, y }, 'frei');
      const s = schub(weg);
      expect(Math.hypot(s.x, s.y)).toBeCloseTo(1);
      expect(Math.atan2(s.y, s.x)).toBeCloseTo(Math.atan2(y, x));
    }
  });

  it('das Kreuz wählt vier Richtungen, hält sie auf der Diagonalen und gibt sie in der Mitte frei', () => {
    expect(richtungAus({ x: 10, y: 0 }, null)).toBeNull();
    expect(richtungAus({ x: 30, y: 5 }, null)).toBe('rechts');
    expect(richtungAus({ x: -30, y: 5 }, null)).toBe('links');
    expect(richtungAus({ x: 5, y: -30 }, null)).toBe('hoch');
    expect(richtungAus({ x: 5, y: 30 }, null)).toBe('runter');
    expect(richtungAus({ x: 24, y: 27 }, 'rechts')).toBe('rechts');
    expect(richtungAus({ x: 10, y: 30 }, 'rechts')).toBe('runter');
    expect(richtungAus({ x: 15, y: 0 }, 'rechts')).toBe('rechts');
    expect(richtungAus({ x: 8, y: 0 }, 'rechts')).toBeNull();
  });
});
