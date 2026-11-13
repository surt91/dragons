import { REFERENZ_AUSSEHEN, type ArtId, type Aussehen } from '@drachen/kern';
import { describe, expect, it } from 'vitest';
import { BOXTUER_VARIANTEN, tuerHoehe, zeichenplan } from '../src/index.ts';

/** Jungtier wie im Kern (`aussehenVon`): alle Längen mit dem Wachstumsfaktor. */
function jung(a: Aussehen, reife: number): Aussehen {
  const s = 0.35 + 0.65 * reife, l = (x: number): number => x * s;
  return {
    ...structuredClone(a),
    rumpfLaenge: l(a.rumpfLaenge), rumpfDicke: l(a.rumpfDicke), beinHoehe: l(a.beinHoehe), halsLaenge: l(a.halsLaenge), halsDicke: l(a.halsDicke),
    kopfLaenge: l(a.kopfLaenge), kopfHoehe: l(a.kopfHoehe), schwanzLaenge: l(a.schwanzLaenge), schwanzDicke: l(a.schwanzDicke),
    hornLaenge: l(a.hornLaenge * reife), hornBreite: l(a.hornBreite), rueckenGroesse: l(a.rueckenGroesse), spitzenGroesse: l(a.spitzenGroesse),
  };
}

describe('Boxtür: Jungtiere hinter der Tür der Erwachsenen', () => {
  const ARTEN = Object.keys(REFERENZ_AUSSEHEN) as ArtId[];
  it.each(ARTEN)('%s: in jeder Variante schauen Auge und Stirn über die Tür, nichts taucht ab', (art) => {
    const er = REFERENZ_AUSSEHEN[art];
    for (const reife of [0, 0.1, 0.3, 0.6]) {
      const a = jung(er, reife);
      for (const variante of BOXTUER_VARIANTEN) {
        const p = zeichenplan(a, { pose: 'boxtuer', variante, tuerHoehe: tuerHoehe(er) });
        const wo = `${art} Reife ${reife} ${variante}`;
        expect(p.tuer, wo).not.toBeNull();
        expect(p.auge![1], wo).toBeGreaterThan(a.kopfHoehe * 0.3 - 0.5);
        // vom Kopf ist mehr als die Hälfte seiner Höhe über der Tür zu sehen; dösend liegt das Kinn auf der Tür
        expect(p.bbox.maxY, wo).toBeGreaterThan(a.kopfHoehe * 0.5);
        if (variante === 'doesen') expect(p.kopfTief!, wo).toBeGreaterThan(-1);
        if (variante === 'fressen') expect(p.auge![1], wo).toBeGreaterThan(a.kopfHoehe * 0.45 - 0.5);
      }
    }
  });

  it('Erwachsene ohne Vorgabe bleiben, wie sie waren (die Tür sinkt nur für Jungtiere)', () => {
    for (const art of ARTEN) {
      const a = REFERENZ_AUSSEHEN[art];
      const ohne = zeichenplan(a, { pose: 'boxtuer', variante: 'doesen' });
      const mitNull = zeichenplan(a, { pose: 'boxtuer', variante: 'doesen', tuerSenkung: 0 });
      expect(mitNull.bbox).toEqual(ohne.bbox);
    }
  });
});
