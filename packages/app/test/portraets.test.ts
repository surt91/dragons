import { describe, expect, it } from 'vitest';
import { BILDER, bild } from '../src/raeume/bilder.ts';
import { PORTRAET_KOPF, PORTRAET_RAHMEN, portraetAusschnitt } from '../src/raeume/portraets.ts';

const portraets = Object.keys(BILDER).filter((k) => k.startsWith('portraets/') && !k.endsWith('-schatten'));

describe('Ausschnitt der Porträts (H2)', () => {
  it('jedes Porträt hat eine gemessene Kopflage – kein vergessenes oder verwaistes', () => {
    expect(Object.keys(PORTRAET_KOPF).sort()).toEqual(portraets.map((k) => k.slice('portraets/'.length)).sort());
    expect(() => portraetAusschnitt('portraets/gibt-es-nicht', { breite: 1, hoehe: 1 })).toThrow();
  });

  it.each(portraets)('%s: Kopf samt Hut ganz im Rahmen, Büste bis zur Unterkante, alle Köpfe gleich groß', (id) => {
    const lage = portraetAusschnitt(id, bild(id));
    const k = PORTRAET_KOPF[id.slice('portraets/'.length)]!;
    const scheitel = lage.oben + k.oben * lage.hoehe;
    const kinn = lage.oben + k.kinn * lage.hoehe;
    expect(scheitel).toBeGreaterThanOrEqual(0.05);
    expect(kinn).toBeLessThanOrEqual(0.7);
    expect(lage.oben + lage.hoehe).toBeGreaterThanOrEqual(1 - 1e-9);
    expect(kinn - scheitel).toBeGreaterThanOrEqual(PORTRAET_RAHMEN.kopf - 1e-9);
    expect(kinn - scheitel).toBeLessThanOrEqual(PORTRAET_RAHMEN.kopf + 0.06);
    if (k.begleiterRechts === undefined) {
      // Kopfmitte waagerecht mittig
      expect(lage.links + k.x * lage.breite).toBeCloseTo(0.5, 6);
    } else {
      // Begleiter rechts ganz im Rahmen, Kopf bleibt nah der Mitte und links im Rahmen
      expect(lage.links + k.begleiterRechts * lage.breite).toBeLessThanOrEqual(1 - PORTRAET_RAHMEN.rand + 1e-9);
      expect(Math.abs(lage.links + k.x * lage.breite - 0.5)).toBeLessThanOrEqual(0.1);
    }
  });
});
