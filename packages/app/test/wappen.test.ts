/** Wappen (ADR 0031, Nachtrag 2026-11-17): Farben als Stilvariablen, Leuchtdichte abgeglichen, Rand bei schwachem Kontrast. */
import { describe, expect, it } from 'vitest';
import { WAPPEN_FARBEN, WAPPEN_SYMBOLE, WAPPEN_VORGABE, type WappenFarbe } from '@drachen/kern';
import {
  FARBEN_DER_WAHL, FARBEN_SPALTEN, KONTRAST_GRENZE, SYMBOLE_DER_WAHL, SYMBOLE_SPALTEN, WAPPEN_FIGUREN, WAPPEN_LEUCHTDICHTE, figurRand, wappenKontrast,
} from '../src/lib/wappen.ts';

const fs = (globalThis as unknown as { process: { getBuiltinModule(n: string): { readFileSync(p: URL, k: 'utf8'): string } } })
  .process.getBuiltinModule('node:fs');
const GRUNDLAGEN = fs.readFileSync(new URL('../src/stil/grundlagen.css', import.meta.url), 'utf8');

/** Relative Leuchtdichte (WCAG) eines Farbwerts `#rrggbb`. */
function leuchtdichte(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

describe('Farben des Wappens', () => {
  it('jede Farbe hat ihre Stilvariable, und die Leuchtdichte in lib/wappen.ts passt zu ihr', () => {
    for (const f of Object.keys(WAPPEN_FARBEN) as WappenFarbe[]) {
      const wert = GRUNDLAGEN.match(new RegExp(`--wappen-${f}:\\s*(#[0-9a-f]{6});`))?.[1];
      expect(wert, f).toBeDefined();
      expect(WAPPEN_LEUCHTDICHTE[f], f).toBeCloseTo(leuchtdichte(wert!), 2);
    }
  });

  it('die sieben Tinkturen der ersten Fassung und die sechs Figuren bleiben Kennungen', () => {
    for (const f of ['gold', 'silber', 'rot', 'blau', 'gruen', 'schwarz', 'purpur']) expect(Object.hasOwn(WAPPEN_FARBEN, f), f).toBe(true);
    for (const s of ['stern', 'krone', 'ei', 'flamme', 'schwinge', 'mond']) expect(Object.hasOwn(WAPPEN_SYMBOLE, s), s).toBe(true);
    expect(WAPPEN_VORGABE).toEqual({ feld: 'rot', figur: 'gold', symbol: 'ei' });
  });

  it('die Raster sind voll: Farben in zwei Zeilen, Figuren in drei; jede Figur hat eine Form', () => {
    expect(FARBEN_DER_WAHL.length).toBe(2 * FARBEN_SPALTEN);
    expect(SYMBOLE_DER_WAHL.length).toBe(3 * SYMBOLE_SPALTEN);
    for (const s of SYMBOLE_DER_WAHL) expect(WAPPEN_FIGUREN[s].d.length, s).toBeGreaterThan(20);
  });

  it('schwacher Kontrast: die Figur bekommt einen Rand, hell auf Dunkel, sonst dunkel; die Vorgabe braucht keinen', () => {
    expect(figurRand(WAPPEN_VORGABE)).toBeNull();
    expect(figurRand({ feld: 'schwarz', figur: 'nachtblau', symbol: 'ei' })).toBe('hell');
    expect(figurRand({ feld: 'silber', figur: 'strohgelb', symbol: 'ei' })).toBe('dunkel');
    expect(figurRand({ feld: 'blau', figur: 'silber', symbol: 'ei' })).toBeNull();
    // Jedes Paar ist entweder deutlich verschieden oder bekommt einen Rand – nie stumm unlesbar
    for (const a of FARBEN_DER_WAHL) for (const b of FARBEN_DER_WAHL) {
      if (a === b) continue;
      const rand = figurRand({ feld: a, figur: b, symbol: 'ei' });
      expect(rand !== null || wappenKontrast(a, b) >= KONTRAST_GRENZE, `${a}/${b}`).toBe(true);
    }
  });
});
