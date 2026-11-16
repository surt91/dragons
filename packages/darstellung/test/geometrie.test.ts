import { type Aussehen, type ArtId, REFERENZ_AUSSEHEN } from '@drachen/kern';
import { describe, expect, it } from 'vitest';
import { allePunkte, bauen, statur } from '../src/geometrie/index.ts';
import { ersteUnendliche } from './hilfen.ts';

const ARTEN = Object.keys(REFERENZ_AUSSEHEN) as ArtId[];
const mit = (art: ArtId, aenderung: Partial<Aussehen>): Aussehen => ({ ...structuredClone(REFERENZ_AUSSEHEN[art]), ...aenderung });

describe('bauen – Referenzarten', () => {
  it.each(ARTEN)('%s: alle Koordinaten sind endlich', (art) => {
    const g = bauen(REFERENZ_AUSSEHEN[art]);
    expect(ersteUnendliche(g)).toBeNull();
    expect(allePunkte(g).length).toBeGreaterThan(100);
  });

  it.each(ARTEN)('%s: plausible Bounding Box', (art) => {
    const a = REFERENZ_AUSSEHEN[art];
    const { bbox, schwebt } = bauen(a);
    const breite = bbox.maxX - bbox.minX, hoehe = bbox.maxY - bbox.minY;
    // länger als Rumpf + Hals, aber nicht absurd groß
    expect(breite).toBeGreaterThan(a.rumpfLaenge + a.halsLaenge * 0.5);
    expect(breite).toBeLessThan((a.rumpfLaenge + a.halsLaenge + a.schwanzLaenge + a.kopfLaenge) * 1.5);
    expect(hoehe).toBeGreaterThan(a.rumpfDicke);
    expect(hoehe).toBeLessThan(breite * 1.5);
    // Kopf vorne rechts, Schwanz hinten links
    expect(bbox.maxX).toBeGreaterThan(0);
    expect(bbox.minX).toBeLessThan(0);
    if (!schwebt) {
      // Boden bei y = 0: nur die Krallenspitzen dürfen minimal eintauchen
      expect(bbox.minY).toBeGreaterThan(-2);
      expect(bbox.minY).toBeLessThanOrEqual(0);
    }
  });

  it('der Funkendrache ist kleiner als der Glutdrache', () => {
    const glut = bauen(REFERENZ_AUSSEHEN.glutdrache), funke = bauen(REFERENZ_AUSSEHEN.funkendrache);
    expect(statur(REFERENZ_AUSSEHEN.glutdrache)).toBeCloseTo(1, 6);
    expect(funke.statur).toBeLessThan(0.8);
    expect(funke.bbox.maxX - funke.bbox.minX).toBeLessThan(glut.bbox.maxX - glut.bbox.minX);
  });

  it('Bauplan bestimmt Beine und Flügel', () => {
    expect(bauen(REFERENZ_AUSSEHEN.glutdrache).beine.nah).toHaveLength(2);
    expect(bauen(REFERENZ_AUSSEHEN.wyvern).beine.nah).toHaveLength(1);
    expect(bauen(REFERENZ_AUSSEHEN.lindwurm).beine.nah).toHaveLength(1);
    expect(bauen(REFERENZ_AUSSEHEN.lindwurm).fluegel).toBeNull();
    expect(bauen(REFERENZ_AUSSEHEN.himmelsdrache).schwebt).toBe(true);
    const f = bauen(REFERENZ_AUSSEHEN.funkendrache).fluegel;
    expect(f?.nah.F).toHaveLength(4);
    // je Fingerzwischenraum ein Feld plus das Innenfeld zum Körper
    expect(f?.nah.felder).toHaveLength(4);
    expect(f?.nah.felder.at(-1)?.innen).toBe(true);
  });

  it('Urschwinge: ein zweites, kleineres Paar hinter dem ersten', () => {
    expect(bauen(REFERENZ_AUSSEHEN.glutdrache).hinterfluegel).toBeNull();
    const g = bauen(mit('glutdrache', { fluegelPaare: 2 }));
    const vorn = g.fluegel!.nah, hinten = g.hinterfluegel!.nah;
    expect(hinten.spannweite).toBeLessThan(vorn.spannweite);
    expect(hinten.R[0]).toBeLessThan(vorn.R[0]);
    expect(bauen(mit('glutdrache', { fluegelPaare: 2, fluegel: 0 })).hinterfluegel).toBeNull();
  });
});

describe('bauen – Determinismus', () => {
  it.each(ARTEN)('%s: gleiches Aussehen → gleiche Geometrie', (art) => {
    expect(bauen(structuredClone(REFERENZ_AUSSEHEN[art]))).toEqual(bauen(structuredClone(REFERENZ_AUSSEHEN[art])));
  });

  it('verändert das Aussehen nicht', () => {
    const a = structuredClone(REFERENZ_AUSSEHEN.glutdrache);
    bauen(a);
    expect(a).toEqual(REFERENZ_AUSSEHEN.glutdrache);
  });
});

describe('bauen – Grenzfälle', () => {
  it('fluegel: 0 → keine Flügel', () => {
    const g = bauen(mit('glutdrache', { fluegel: 0 }));
    expect(g.fluegel).toBeNull();
    expect(ersteUnendliche(g)).toBeNull();
  });

  it('hornLaenge: 0 → Hörner entarten, bleiben aber endlich', () => {
    for (const hornTyp of ['gebogen', 'gerade', 'geweih', 'stummel'] as const) {
      const g = bauen(mit('glutdrache', { hornLaenge: 0, hornTyp }));
      expect(ersteUnendliche(g)).toBeNull();
      expect(g.hoerner.nah.zinken).toHaveLength(0);
    }
  });

  it("schwanzSpitze: 'keine' → keine Spitze", () => {
    const g = bauen(mit('glutdrache', { schwanzSpitze: 'keine' }));
    expect(g.spitze).toBeNull();
    expect(ersteUnendliche(g)).toBeNull();
  });

  it('alle Spitzen, Rückentypen und Baupläne', () => {
    for (const schwanzSpitze of ['spaten', 'stachel', 'keule', 'quaste', 'keine'] as const) {
      for (const rueckenTyp of ['stacheln', 'platten', 'maehne', 'keine'] as const) {
        for (const bauplan of ['vierbeiner', 'wyvern', 'wurm', 'himmel'] as const) {
          const g = bauen(mit('glutdrache', { schwanzSpitze, rueckenTyp, bauplan }));
          expect(ersteUnendliche(g)).toBeNull();
        }
      }
    }
  });

  it('extreme Werte (alles 0) laufen durch', () => {
    const null0 = mit('glutdrache', {
      rumpfLaenge: 0, rumpfDicke: 0, halsLaenge: 0, halsDicke: 0, kopfLaenge: 0, kopfHoehe: 0, schwanzLaenge: 0,
      schwanzDicke: 0, beinHoehe: 0, hornBreite: 0, rueckenGroesse: 0, spitzenGroesse: 0, barthaare: 0, kamm: 0, wangenStacheln: 0,
    });
    expect(ersteUnendliche(bauen(null0))).toBeNull();
  });
});
