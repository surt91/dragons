import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Bogen, aufBoegen, type Bogenplatz } from '../src/figur/bogen.ts';

const leinwand = (b: number, h: number) => ({ width: b, height: h }) as HTMLCanvasElement;

beforeEach(() => {
  vi.stubGlobal('document', {
    createElement: () => {
      const c = { width: 0, height: 0, getContext: () => ({ canvas: c, drawImage: () => {} }) };
      return c;
    },
  });
});
afterEach(() => vi.unstubAllGlobals());

/** Alle Plätze liegen auf ihrem Bogen und keiner überdeckt einen anderen. */
function pruefe(plaetze: readonly Bogenplatz[]): void {
  plaetze.forEach((p, i) => {
    expect(p.sx + p.b).toBeLessThanOrEqual(p.bild.width);
    expect(p.sy + p.h).toBeLessThanOrEqual(p.bild.height);
    for (const q of plaetze.slice(0, i)) {
      const getrennt = p.bild !== q.bild || p.sx >= q.sx + q.b || q.sx >= p.sx + p.b || p.sy >= q.sy + q.h || q.sy >= p.sy + p.h;
      expect(getrennt).toBe(true);
    }
  });
}

describe('Sammelbögen', () => {
  it('legen viele Bilder überdeckungsfrei auf wenige Leinwände', () => {
    const bilder = Array.from({ length: 80 }, (_, i) => leinwand(8 + ((i * 37) % 120), 6 + ((i * 53) % 90)));
    const plaetze = [...aufBoegen(bilder.map((c) => [c, c] as const)).values()];
    expect(plaetze).toHaveLength(bilder.length);
    pruefe(plaetze);
    expect(new Set(plaetze.map((p) => p.bild)).size).toBeLessThanOrEqual(3);
  });

  it('geben einem übergroßen Bild eine eigene Seite und überspringen leere', () => {
    const gross = leinwand(3000, 40), leer = leinwand(0, 12), klein = leinwand(20, 20);
    const plaetze = aufBoegen([[gross, gross], [leer, leer], [klein, klein]]);
    expect(plaetze.has(leer)).toBe(false);
    pruefe([...plaetze.values()]);
  });

  it('füllen nach und nach, ohne belegte Plätze zu treffen', () => {
    const bogen = new Bogen(10_000);
    pruefe(Array.from({ length: 60 }, (_, i) => bogen.platz(10 + (i % 7) * 9, 5 + (i % 5) * 11).platz));
  });
});
