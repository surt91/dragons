/** Festwiese des Hoffests (raeume/hoffest.ts): eigene Drachen, die wirklich daheim sind, in den Maßen ihres Platzes. */
import { describe, expect, it } from 'vitest';
import { ARTEN, type ArtId, abwesenheitsGrund, istUnterwegs, stallDrachen } from '@drachen/kern';
import { DEMOS } from '../src/lib/demo.ts';
import { bild } from '../src/raeume/bilder.ts';
import { referenzLaenge } from '../src/raeume/drachenmassstab.ts';
import { HOFFEST_BILD, HOFFEST_PLAETZE, hoffestDrachen, hoffestMassstab } from '../src/raeume/hoffest.ts';

describe('Festwiese des Hoffests', () => {
  it('zeigt die zwei vertrautesten Drachen, den vertrautesten vorn', () => {
    const { stand } = DEMOS.hoffest();
    const [hinten, vorn] = hoffestDrachen(stand).map((g) => stand.drachen[g.id]!);
    expect(vorn!.bindung).toBeGreaterThanOrEqual(hinten!.bindung);
    expect(vorn!.bindung).toBe(Math.max(...stallDrachen(stand).filter((d) => abwesenheitsGrund(stand, d.id) === null).map((d) => d.bindung)));
  });

  it('zeigt niemanden, der unterwegs ist, und bleibt ohne Drachen leer', () => {
    const { stand } = DEMOS.expedition();
    const fort = stallDrachen(stand).filter((d) => istUnterwegs(stand, d.id));
    expect(fort.length).toBeGreaterThan(0);
    // Auch der vertrauteste fehlt, solange er unterwegs ist
    const vertraut = { ...stand, drachen: { ...stand.drachen, [fort[0]!.id]: { ...fort[0]!, bindung: 100 } } };
    expect(hoffestDrachen(vertraut).map((g) => g.id)).not.toContain(fort[0]!.id);
    expect(hoffestDrachen({ ...stand, drachen: {} })).toEqual([]);
  });

  it('jede Art passt auf jeden Platz, und die Plätze liegen in der Kulisse', () => {
    const { breite, hoehe } = bild(HOFFEST_BILD);
    for (const p of HOFFEST_PLAETZE) {
      expect(p.von).toBeGreaterThanOrEqual(0);
      expect(p.bis).toBeLessThanOrEqual(breite);
      expect(p.y).toBeLessThanOrEqual(hoehe);
      for (const art of Object.keys(ARTEN) as ArtId[]) {
        const d = { artanteile: { [art]: 1 } };
        expect(hoffestMassstab(d, p) * referenzLaenge(d.artanteile), art).toBeLessThanOrEqual(p.bis - p.von + 1e-6);
      }
    }
  });
});
