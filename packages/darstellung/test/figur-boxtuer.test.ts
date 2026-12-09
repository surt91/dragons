import { type ArtId, REFERENZ_AUSSEHEN } from '@drachen/kern';
import { describe, expect, it } from 'vitest';
import { BOXTUER_VARIANTEN, auf, gliederfigur, loese } from '../src/index.ts';
import { boxtuerStellung } from '../src/figur/boxtuer.ts';

const ARTEN = Object.keys(REFERENZ_AUSSEHEN) as ArtId[];

describe('Boxtür aus der Figur', () => {
  for (const art of ARTEN) {
    for (const skelett of [false, true]) {
      it(`${art}${skelett ? ' (Skelett)' : ''}: Stellungen deterministisch, Hals über der Schulter, Kopf je Haltung gedreht`, () => {
        const g = gliederfigur(REFERENZ_AUSSEHEN[art], { skelett });
        const kopfWinkel: Record<string, number> = {};
        for (const v of BOXTUER_VARIANTEN) {
          const p = boxtuerStellung(g, v);
          expect(JSON.stringify(boxtuerStellung(gliederfigur(REFERENZ_AUSSEHEN[art], { skelett }), v))).toBe(JSON.stringify(p));
          const l = loese(g, p);
          for (const m of l.lage) expect(m.every(Number.isFinite)).toBe(true);
          // das Halsende liegt höher als die Schulter (der Hals steigt über die Tür)
          const K = g.geo.koerper, s = g.geo.index.schulter, ende = K.mitte.length - 1;
          const schulter = auf(l.lage[g.stelleTeil[s]!]!, K.mitte[s]!), hals = auf(l.lage[g.stelleTeil[ende]!]!, K.mitte[ende]!);
          expect(hals[1]).toBeGreaterThan(schulter[1]);
          const M = l.lage[g.kopf]!;
          kopfWinkel[v] = Math.atan2(M[1], M[0]);
        }
        // fressend hängt der Kopf nach unten, wach blickt er geradeaus
        expect(kopfWinkel.fressen!).toBeLessThan(kopfWinkel.doesen!);
        expect(kopfWinkel.doesen!).toBeLessThan(kopfWinkel.wach!);
        expect(augenJeHaltung(g)).toBe(true);
      });
    }
  }
});

/** Dösend sind die Augen zu, wach offen. */
function augenJeHaltung(g: ReturnType<typeof gliederfigur>): boolean {
  return boxtuerStellung(g, 'doesen').augenZu === 1 && boxtuerStellung(g, 'wach').augenZu === 0;
}
