import { describe, expect, it } from 'vitest';
import { artanteileNachwuchs, kreuzbarkeit, reineArt, verwandtschaftsDistanz } from '../src/index.ts';

describe('Verwandtschaftsbaum', () => {
  it('Distanzen wie in arten-und-hybride.md', () => {
    expect(verwandtschaftsDistanz('glutdrache', 'glutdrache')).toBe(0);
    expect(verwandtschaftsDistanz('glutdrache', 'funkendrache')).toBe(2);
    expect(verwandtschaftsDistanz('himmelsdrache', 'gezeitendrache')).toBe(2);
    expect(verwandtschaftsDistanz('glutdrache', 'wyvern')).toBe(3);
    expect(verwandtschaftsDistanz('funkendrache', 'wyvern')).toBe(3);
    expect(verwandtschaftsDistanz('lindwurm', 'gezeitendrache')).toBe(3);
    expect(verwandtschaftsDistanz('wyvern', 'lindwurm')).toBe(4);
    expect(verwandtschaftsDistanz('glutdrache', 'lindwurm')).toBe(5);
    expect(verwandtschaftsDistanz('funkendrache', 'himmelsdrache')).toBe(6);
    expect(() => verwandtschaftsDistanz('glutdrache', 'einhorn')).toThrow();
  });
});

describe('Kreuzbarkeit', () => {
  it('Stufen nach Distanz', () => {
    const gleich = kreuzbarkeit('glutdrache', 'glutdrache');
    expect(gleich).toMatchObject({ stufe: 'gleich', fruchtbarkeit: 1, schlupfrate: 1, nachwuchsFruchtbarkeit: 1, ritualNoetig: false });

    const nah = kreuzbarkeit('glutdrache', 'funkendrache');
    expect(nah.stufe).toBe('nah');
    expect(nah.nachwuchsFruchtbarkeit).toBe(1);
    expect(nah.ritualNoetig).toBe(false);

    const mittel = kreuzbarkeit('glutdrache', 'wyvern');
    expect(mittel.stufe).toBe('mittel');
    expect(mittel.schlupfrate).toBeLessThan(nah.schlupfrate);
    expect(mittel.nachwuchsFruchtbarkeit).toBeGreaterThan(0.5);

    const fern = kreuzbarkeit('wyvern', 'lindwurm');
    expect(fern.stufe).toBe('fern');
    expect(fern.nachwuchsFruchtbarkeit).toBeLessThanOrEqual(0.1);
    expect(fern.ritualNoetig).toBe(false);

    expect(kreuzbarkeit('glutdrache', 'lindwurm').ritualNoetig).toBe(true);
    expect(kreuzbarkeit('funkendrache', 'himmelsdrache').ritualNoetig).toBe(true);
  });

  it('Element-Gegensatz erschwert trotz Distanz 2 (Glutdrache × Frostdrache)', () => {
    const k = kreuzbarkeit('glutdrache', 'frostdrache');
    expect(k.distanz).toBe(2);
    expect(k).toMatchObject({ elementGegensatz: true, ritualNoetig: true, instabil: true, stufe: 'ritual' });
    expect(k.schlupfrate).toBeLessThan(kreuzbarkeit('glutdrache', 'funkendrache').schlupfrate);
  });

  it('Hybride über Artanteile: Rückkreuzung ist leichter als die Ausgangskreuzung', () => {
    const glutwyvern = artanteileNachwuchs(reineArt('glutdrache'), reineArt('wyvern'));
    expect(glutwyvern).toEqual({ glutdrache: 0.5, wyvern: 0.5 });
    const rueck = kreuzbarkeit(glutwyvern, 'glutdrache');
    expect(rueck.distanz).toBe(1.5);
    expect(rueck.ritualNoetig).toBe(false);
    expect(rueck.schlupfrate).toBeGreaterThan(kreuzbarkeit('glutdrache', 'wyvern').schlupfrate);
    // F2: Glutwyvern × Glutwyvern
    expect(kreuzbarkeit(glutwyvern, glutwyvern).distanz).toBe(1.5);
  });
});
