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

      it(`${art}${skelett ? ' (Skelett)' : ''}: fressend bleibt das Auge über dem Rücken (Türkante nicht auf Augenhöhe)`, () => {
        const g = gliederfigur(REFERENZ_AUSSEHEN[art], { skelett });
        const l = loese(g, boxtuerStellung(g, 'fressen'));
        const K = g.geo.koerper;
        let ruecken = -Infinity;
        for (let i = 0; i <= g.geo.index.schulter; i++) {
          const s = K.s[i]!, m = K.mitte[i]!, n = K.norm[i]!, r = s[2] * s[3];
          ruecken = Math.max(ruecken, auf(l.lage[g.stelleTeil[i]!]!, [m[0] + n[0] * r, m[1] + n[1] * r])[1]);
        }
        const auge = auf(l.lage[g.kopf]!, g.plan.auge ?? g.schnauze)[1];
        expect(auge).toBeGreaterThan(ruecken);
      });

      // nur lebende Drachen: Das Skelett (Grauschwinge) hat einen leichteren Kopf und eine eigene Haltung
      if (!skelett) it(`${art}: fressend setzt der Hals flach an (Sehne höchstens 40° steil, Befund 2026-12-10)`, () => {
        const g = gliederfigur(REFERENZ_AUSSEHEN[art], { skelett });
        const l = loese(g, boxtuerStellung(g, 'fressen'));
        const K = g.geo.koerper, s = g.geo.index.schulter, ende = K.mitte.length - 1;
        const a = auf(l.lage[g.stelleTeil[s]!]!, K.mitte[s]!), b = auf(l.lage[g.stelleTeil[ende]!]!, K.mitte[ende]!);
        expect(Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI).toBeLessThanOrEqual(40);
      });
    }
  }
});

/** Dösend sind die Augen zu, wach offen. */
function augenJeHaltung(g: ReturnType<typeof gliederfigur>): boolean {
  return boxtuerStellung(g, 'doesen').augenZu === 1 && boxtuerStellung(g, 'wach').augenZu === 0;
}
