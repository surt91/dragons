/**
 * Tests für das WebAudio-Klangsystem (Roadmap Phase 6: Raumklang & Klickgeräusche).
 */
import { describe, expect, it } from 'vitest';
import { RAUM_IDS } from '../src/lib/fenster.ts';
import { KLANG_ARTEN, RAUMKLANG, klang } from '../src/lib/klang.ts';

describe('Raumklang und Klickgeräusche', () => {
  it('definiert für jeden Raum ein gültiges, dezentes Raumklang-Profil', () => {
    expect(Object.keys(RAUMKLANG).sort()).toEqual([...RAUM_IDS].sort());
    for (const id of RAUM_IDS) {
      const p = RAUMKLANG[id];
      expect(p.frequenz).toBeGreaterThanOrEqual(120);
      expect(p.frequenz).toBeLessThanOrEqual(800);
      expect(p.pegel).toBeGreaterThan(0);
      expect(p.pegel).toBeLessThanOrEqual(0.04);
      expect(p.winterFaktor).toBeGreaterThan(0.5);
      expect(p.winterFaktor).toBeLessThanOrEqual(1);
    }
  });

  it('bleibt ohne AudioContext vollständig absturzfrei', () => {
    expect(() => klang.freischalten()).not.toThrow();
    for (const art of KLANG_ARTEN) {
      expect(() => klang.spiele(art, true)).not.toThrow();
      expect(() => klang.spiele(art, false)).not.toThrow();
    }
    for (const id of RAUM_IDS) {
      expect(() => klang.setzeRaum(id, false, true)).not.toThrow();
      expect(() => klang.setzeRaum(id, true, true)).not.toThrow();
    }
    expect(() => klang.stoppeRaumklang()).not.toThrow();
  });
});
