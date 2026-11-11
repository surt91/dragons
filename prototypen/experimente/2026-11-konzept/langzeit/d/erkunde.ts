import { erzeugeGruender, erzeugeZufall, phaenotypVon, standardtreue, genotyp } from '../../../../../packages/kern/src/index.ts';
const z = erzeugeZufall(99);
const n = 3000;
const zaehl: Record<string, Record<string, number>> = {};
const add = (k: string, v: string) => { (zaehl[k] ??= {})[v] = ((zaehl[k] ??= {})[v] ?? 0) + 1; };
const kont: Record<string, number[]> = { h: [], fluegel: [], rumpf: [], schnauze: [], kontrast: [], st: [] };
for (let i = 0; i < n; i++) {
  const ind = erzeugeGruender('funkendrache', z, { id: `X${i}` });
  const ph = phaenotypVon({ genom: ind.genom, musterSeed: ind.musterSeed });
  const a = ph.aussehen;
  add('bauplan', a.bauplan); add('horn', a.hornTyp); add('ruecken', a.rueckenTyp); add('schwanz', a.schwanzSpitze); add('muster', a.muster.typ);
  for (const l of ['HORN', 'DORS', 'TAIL', 'PAT', 'HUE', 'WSPAN', 'SNOUT', 'PCONT', 'WSHAPE']) add('G:' + l, genotyp(ind.genom, l).sort().join('/'));
  kont.h.push(Math.round(a.farbe.h)); kont.fluegel.push(a.fluegel); kont.rumpf.push(a.rumpfLaenge); kont.schnauze.push(a.schnauze); kont.kontrast.push(a.muster.kontrast);
  kont.st.push(standardtreue(a, 'funkendrache'));
}
for (const [k, v] of Object.entries(zaehl)) console.log(k, Object.entries(v).sort((a, b) => b[1] - a[1]).map(([x, c]) => `${x}:${(c / n * 100).toFixed(1)}%`).join(' '));
const q = (xs: number[], p: number) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor((s.length - 1) * p)]; };
for (const [k, xs] of Object.entries(kont)) console.log(k, [0.05, 0.25, 0.5, 0.75, 0.95].map((p) => q(xs, p)).join(' / '));
const hs: Record<string, number> = {}; for (const h of kont.h) hs[h] = (hs[h] ?? 0) + 1; console.log('h', Object.entries(hs).sort((a,b)=>b[1]-a[1]).slice(0,12).map(([h,c])=>h+':'+c).join(' '));
