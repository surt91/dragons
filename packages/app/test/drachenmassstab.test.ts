import { describe, expect, it } from 'vitest';
import { REFERENZ_AUSSEHEN, type ArtId, reineArt } from '@drachen/kern';
import { bauen } from '../../darstellung/src/geometrie/index.ts';
import {
  DAEMPFUNG, DRACHEN_ZIEL, REFERENZ_LAENGE, drachenMassstab, referenzDarstellung, referenzLaenge,
} from '../src/raeume/drachenmassstab.ts';

const ARTEN = Object.keys(REFERENZ_LAENGE) as ArtId[];

describe('Darstellungsmaßstab der Drachen (zentral, drachenmassstab.ts)', () => {
  it('Referenzlängen stimmen mit der Geometrie der Referenztiere überein', () => {
    for (const art of ARTEN) {
      const b = bauen(REFERENZ_AUSSEHEN[art]).bbox;
      expect(Math.abs(b.maxX - b.minX - REFERENZ_LAENGE[art]), art).toBeLessThan(4);
    }
  });

  it('ein erwachsener Funkendrache ist im Nahraum ≈ 500 px lang, in der Boxansicht deutlich länger', () => {
    expect(referenzDarstellung('nah', reineArt('funkendrache'))).toBeCloseTo(DRACHEN_ZIEL.nah.funke, 6);
    expect(referenzDarstellung('nah', reineArt('funkendrache'))).toBeCloseTo(500, 0);
    expect(referenzDarstellung('box', reineArt('funkendrache'))).toBeGreaterThan(1.3 * 500);
  });

  it('größere Arten werden gedämpft vergrößert und bleiben unter der halben Bühnenbreite', () => {
    const funke = referenzDarstellung('nah', reineArt('funkendrache'));
    for (const art of ARTEN) {
      const verhaeltnis = REFERENZ_LAENGE[art] / REFERENZ_LAENGE.funkendrache;
      const laenge = referenzDarstellung('nah', reineArt(art));
      expect(laenge, art).toBeLessThanOrEqual(800);
      // größer als der Funkendrache, aber weniger als im vollen Verhältnis
      if (art !== 'funkendrache') {
        expect(laenge, art).toBeGreaterThan(funke);
        expect(laenge, art).toBeLessThan(funke * verhaeltnis);
        expect(laenge, art).toBeCloseTo(funke * verhaeltnis ** DAEMPFUNG, 6);
      }
    }
    // Reihenfolge der Arten bleibt erhalten
    const sortiert = [...ARTEN].sort((a, b) => REFERENZ_LAENGE[a] - REFERENZ_LAENGE[b]);
    const laengen = sortiert.map((a) => referenzDarstellung('nah', reineArt(a)));
    expect([...laengen].sort((a, b) => a - b)).toEqual(laengen);
  });

  it('richtet sich nach der Art (bzw. den Artanteilen), nicht nach dem Individuum', () => {
    const misch = { funkendrache: 0.5, glutdrache: 0.5 };
    expect(referenzLaenge(misch)).toBeCloseTo((REFERENZ_LAENGE.funkendrache + REFERENZ_LAENGE.glutdrache) / 2);
    const m = drachenMassstab('nah', misch);
    expect(m).toBeLessThan(drachenMassstab('nah', reineArt('funkendrache')));
    expect(m).toBeGreaterThan(drachenMassstab('nah', reineArt('glutdrache')));
    // unbekannte Grundart (noch ohne Referenzaussehen) fällt auf das Mittel zurück, Tiefe skaliert linear
    expect(drachenMassstab('nah', { frostdrache: 1 })).toBeGreaterThan(0);
    expect(drachenMassstab('nah', reineArt('wyvern'), 0.9)).toBeCloseTo(0.9 * drachenMassstab('nah', reineArt('wyvern')));
  });
});
