import { describe, expect, it } from 'vitest';
import { REFERENZ_AUSSEHEN, type ArtId, reineArt } from '@drachen/kern';
import { bauen } from '../../darstellung/src/geometrie/index.ts';
import { zeichenplan } from '../../darstellung/src/webgl/plan.ts';
import {
  DAEMPFUNG, DRACHEN_ZIEL, MENSCH_IN_DRACHENRAEUMEN, REFERENZ_HOEHE, REFERENZ_LAENGE, drachenMassstab, referenzDarstellung,
  referenzHoehe, referenzLaenge,
} from '../src/raeume/drachenmassstab.ts';

const ARTEN = Object.keys(REFERENZ_LAENGE) as ArtId[];

/** Augenhöhe (Bühnenpixel über dem Boden) des stehenden Referenztiers im Nahraum. */
const augenhoehe = (art: ArtId): number => (zeichenplan(REFERENZ_AUSSEHEN[art], { pose: 'stehend' }).auge?.[1] ?? 0) * drachenMassstab('nah', reineArt(art));

describe('Darstellungsmaßstab der Drachen (zentral, drachenmassstab.ts)', () => {
  it('Referenzlängen und -höhen stimmen mit der Geometrie der Referenztiere überein', () => {
    for (const art of ARTEN) {
      const b = bauen(REFERENZ_AUSSEHEN[art]).bbox;
      expect(Math.abs(b.maxX - b.minX - REFERENZ_LAENGE[art]), art).toBeLessThan(4);
      expect(Math.abs(b.maxY - b.minY - REFERENZ_HOEHE[art]), art).toBeLessThan(4);
    }
  });

  it('ein erwachsener Funkendrache ist im Nahraum ≈ 560 px lang, in der Boxansicht deutlich länger', () => {
    expect(referenzDarstellung('nah', reineArt('funkendrache'))).toBeCloseTo(DRACHEN_ZIEL.nah.funke, 6);
    expect(referenzDarstellung('nah', reineArt('funkendrache'))).toBeCloseTo(560, 0);
    expect(referenzDarstellung('box', reineArt('funkendrache'))).toBeGreaterThan(1.35 * 560);
  });

  it('größere Arten werden schwach gedämpft vergrößert und bleiben unter der Obergrenze', () => {
    const funke = referenzDarstellung('nah', reineArt('funkendrache'));
    for (const art of ARTEN) {
      const verhaeltnis = REFERENZ_LAENGE[art] / REFERENZ_LAENGE.funkendrache;
      const laenge = referenzDarstellung('nah', reineArt(art));
      expect(laenge, art).toBeLessThanOrEqual(DRACHEN_ZIEL.nah.max);
      expect(drachenMassstab('nah', reineArt(art)) * REFERENZ_HOEHE[art], art).toBeLessThanOrEqual(DRACHEN_ZIEL.nah.hoehe + 1e-6);
      // größer als der Funkendrache, aber etwas weniger als im vollen Verhältnis
      if (art !== 'funkendrache') {
        expect(laenge, art).toBeGreaterThan(funke);
        expect(laenge, art).toBeLessThan(funke * verhaeltnis);
        expect(laenge, art).toBeCloseTo(Math.min(funke * verhaeltnis ** DAEMPFUNG, DRACHEN_ZIEL.nah.hoehe / REFERENZ_HOEHE[art] * REFERENZ_LAENGE[art]), 6);
      }
    }
    // Der Glutdrache ist sichtbar größer als der Funkendrache (mindestens ein Viertel länger)
    expect(referenzDarstellung('nah', reineArt('glutdrache'))).toBeGreaterThan(1.25 * funke);
    // Reihenfolge der Arten bleibt erhalten
    const sortiert = [...ARTEN].sort((a, b) => REFERENZ_LAENGE[a] - REFERENZ_LAENGE[b]);
    const laengen = sortiert.map((a) => referenzDarstellung('nah', reineArt(a)));
    expect([...laengen].sort((a, b) => a - b)).toEqual(laengen);
  });

  it('Weltbild: Drachen sind größer als Menschen (Funkendrache etwa auf Kopfhöhe, Glutdrache deutlich darüber)', () => {
    const augeMensch = MENSCH_IN_DRACHENRAEUMEN * 0.93;
    expect(MENSCH_IN_DRACHENRAEUMEN).toBeGreaterThanOrEqual(220);
    expect(MENSCH_IN_DRACHENRAEUMEN).toBeLessThanOrEqual(250);
    // Funkendrache: Kopf ≈ 2 m (Mensch 1,8 m) – das Auge liegt zwischen Augen- und Scheitelhöhe eines Menschen (± 15 %)
    expect(augenhoehe('funkendrache')).toBeGreaterThan(0.9 * augeMensch);
    expect(augenhoehe('funkendrache')).toBeLessThan(1.15 * MENSCH_IN_DRACHENRAEUMEN);
    // Glutdrache ≈ 3,5 m Kopfhöhe: deutlich über dem Kopf eines Menschen
    expect(augenhoehe('glutdrache')).toBeGreaterThan(1.3 * MENSCH_IN_DRACHENRAEUMEN);
  });

  it('der aufrechte Wyvern passt unter die Decke der Boxansicht (Höhenobergrenze)', () => {
    for (const art of ARTEN) {
      expect(drachenMassstab('box', reineArt(art)) * REFERENZ_HOEHE[art], art).toBeLessThanOrEqual(DRACHEN_ZIEL.box.hoehe + 1e-6);
    }
    expect(referenzHoehe({ wyvern: 0.5, funkendrache: 0.5 })).toBeCloseTo((REFERENZ_HOEHE.wyvern + REFERENZ_HOEHE.funkendrache) / 2);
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
