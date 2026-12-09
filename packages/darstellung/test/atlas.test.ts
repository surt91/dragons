import { describe, expect, it } from 'vitest';
import { atlasPacken } from '../src/webgl/atlas.ts';

/** Deterministische Pseudozufallsgrößen. */
function groessen(n: number, seed: number, max: number): { breite: number; hoehe: number }[] {
  let x = seed;
  const z = (): number => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
  return Array.from({ length: n }, () => ({ breite: 1 + Math.floor(z() * max), hoehe: 1 + Math.floor(z() * max) }));
}

describe('atlasPacken', () => {
  for (const [n, seed, max, grenze] of [[30, 1, 300, 4096], [40, 2, 1500, 2048], [1, 3, 4096, 4096], [0, 4, 10, 64]] as const) {
    it(`${n} Bilder bis ${max} px auf Seiten bis ${grenze} px: in der Seite, gerade, ohne Überlappung`, () => {
      const g = groessen(n, seed, max);
      const { plaetze, seiten } = atlasPacken(g, grenze);
      expect(plaetze).toHaveLength(n);
      for (const s of seiten) expect(Math.max(s.breite, s.hoehe)).toBeLessThanOrEqual(grenze);
      plaetze.forEach((p, i) => {
        const s = seiten[p.seite]!;
        expect(p.x % 2 + p.y % 2).toBe(0);
        expect(p.x + g[i]!.breite).toBeLessThanOrEqual(s.breite);
        expect(p.y + g[i]!.hoehe).toBeLessThanOrEqual(s.hoehe);
        plaetze.forEach((q, j) => {
          if (j <= i || q.seite !== p.seite) return;
          const getrennt = p.x + g[i]!.breite <= q.x || q.x + g[j]!.breite <= p.x || p.y + g[i]!.hoehe <= q.y || q.y + g[j]!.hoehe <= p.y;
          expect(getrennt).toBe(true);
        });
      });
    });
  }
});
