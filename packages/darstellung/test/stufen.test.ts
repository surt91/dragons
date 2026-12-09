import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { REFERENZ_AUSSEHEN } from '@drachen/kern';
import { gliederfigur } from '../src/index.ts';
import { RASTER_GRENZE, aufloesungsStufe, begrenzteStufe, figurAufloesung, mipIndex } from '../src/figur/stufen.ts';

const ziel = fc.double({ min: 0.06, max: 200, noNaN: true });

describe('Auflösungsstufen der Papierfigur', () => {
  it('Stufe ist deterministisch, liegt in [ziel, √2 · ziel] und wächst monoton', () => {
    fc.assert(fc.property(ziel, ziel, (a, b) => {
      const sa = aufloesungsStufe(a), sb = aufloesungsStufe(b);
      expect(aufloesungsStufe(a)).toBe(sa);
      expect(sa).toBeGreaterThanOrEqual(a * (1 - 1e-9));
      expect(sa).toBeLessThanOrEqual(a * Math.SQRT2 * (1 + 1e-9));
      if (a <= b) expect(sa).toBeLessThanOrEqual(sb);
    }));
  });

  it('nahe Größen teilen eine Stufe; eine Stufe ist ihr eigener Fixpunkt', () => {
    expect(aufloesungsStufe(1.9)).toBe(aufloesungsStufe(1.6));
    fc.assert(fc.property(ziel, (a) => { const s = aufloesungsStufe(a); expect(aufloesungsStufe(s)).toBe(s); }));
  });

  it('feste Bilder bekommen Teile in 2- bis 2√2-facher, bewegte in √2- bis 2-facher Zielauflösung', () => {
    fc.assert(fc.property(fc.double({ min: 0.1, max: 3, noNaN: true }), fc.double({ min: 1, max: 2, noNaN: true }), (m, d) => {
      const z = m * d, bild = figurAufloesung(m, d, 'bild'), bewegt = figurAufloesung(m, d, 'bewegt');
      expect(bild / z).toBeGreaterThanOrEqual(2 - 1e-9);
      expect(bild / z).toBeLessThanOrEqual(2 * Math.SQRT2 + 1e-9);
      expect(bewegt / z).toBeGreaterThanOrEqual(Math.SQRT2 - 1e-9);
      expect(bewegt / z).toBeLessThanOrEqual(2 + 1e-9);
    }));
  });

  it('Speicher je Stufe ist beschränkt: das Raster der Figur passt in die Leinwandgrenze', () => {
    const r = gliederfigur(REFERENZ_AUSSEHEN.glutdrache).rahmen;
    const seite = Math.max(r.maxX - r.minX, r.maxY - r.minY);
    fc.assert(fc.property(fc.double({ min: 0.05, max: 1000, noNaN: true }), fc.double({ min: 0.05, max: 1000, noNaN: true }), (a, b) => {
      const sa = begrenzteStufe(aufloesungsStufe(a), r), sb = begrenzteStufe(aufloesungsStufe(b), r);
      expect(Math.ceil(sa * seite)).toBeLessThanOrEqual(RASTER_GRENZE);
      if (a <= b) expect(sa).toBeLessThanOrEqual(sb);
    }));
  });

  it('Mip-Stufe: die kleinste Halbierung mit Auflösung ≥ √2 · Ziel, monoton im Ziel', () => {
    fc.assert(fc.property(ziel, ziel, ziel, (aufl, a, b) => {
      const n = mipIndex(aufl, a);
      expect(mipIndex(aufl, a)).toBe(n);
      if (n > 0) expect(aufl / 2 ** n).toBeGreaterThanOrEqual(Math.SQRT2 * a * (1 - 1e-9));
      if (n < 6) expect(aufl / 2 ** (n + 1)).toBeLessThan(Math.SQRT2 * a);
      if (a <= b) expect(mipIndex(aufl, a)).toBeGreaterThanOrEqual(mipIndex(aufl, b));
    }));
  });
});
