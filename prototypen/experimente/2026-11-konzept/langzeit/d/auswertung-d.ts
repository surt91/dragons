/**
 * Auswertung der Variante D (Idealstandard + Liga-Leiter).
 *   node d/auswertung-d.ts daten-D.json daten-DC.json daten-DCZ.json [daten-basis.json daten-C.json]
 */
import { readFileSync } from 'node:fs';

declare const process: { readonly argv: readonly string[] };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const W = 24;
const q = (xs: number[], p: number) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) * p)]! : NaN; };
const k = (x: number, n = 1) => (Number.isFinite(x) ? (Math.round(x * 10 ** n) / 10 ** n).toString().replace('.', ',') : '–');
const mm = (xs: number[], n = 0) => (xs.length ? `${k(q(xs, 0.5), n)} [${k(Math.min(...xs), n)}–${k(Math.max(...xs), n)}]` : '–');
const pz = (a: number, b: number) => (b > 0 ? `${Math.round((100 * a) / b)} %` : '–');
const tab = (kopf: string[], z: (string | number)[][]) => [`| ${kopf.join(' | ')} |`, `|${kopf.map(() => '---').join('|')}|`, ...z.map((r) => `| ${r.join(' | ')} |`)].join('\n');

const ds = process.argv.slice(2).map((f) => JSON.parse(readFileSync(f, 'utf8')) as Any);
const aus: string[] = [];

aus.push('**Schau-Potenzial je Generation und Kohorte** (Median [5 %–95 %], alle eigenen Drachen aller Seeds)\n');
const grp = (xs: Any[]) => (xs.length ? `${k(q(xs.map((x) => x.potSchau), 0.5))} [${k(q(xs.map((x) => x.potSchau), 0.05))}–${k(q(xs.map((x) => x.potSchau), 0.95))}] (n ${xs.length})` : '–');
aus.push(tab(['Variante', 'Gründer', 'Zukauf', 'F1', 'F2', 'F3+', 'geschl. J1–5', 'J6–10', 'J11–15', 'bester Nachkomme − besserer Gründer (je Seed)'], ds.map((d) => {
  const dr = d.laeufe.flatMap((l: Any) => l.drachen);
  const z = dr.filter((x: Any) => x.herkunft === 'zucht');
  const diff = d.laeufe.map((l: Any) => {
    const g = Math.max(...l.drachen.filter((x: Any) => x.herkunft === 'start').map((x: Any) => x.potSchau));
    const n = l.drachen.filter((x: Any) => x.herkunft === 'zucht').map((x: Any) => x.potSchau);
    return n.length ? Math.max(...n) - g : NaN;
  }).filter(Number.isFinite);
  return [d.variante, grp(dr.filter((x: Any) => x.herkunft === 'start')), grp(dr.filter((x: Any) => x.herkunft === 'markt')),
    grp(z.filter((x: Any) => x.generation === 1)), grp(z.filter((x: Any) => x.generation === 2)), grp(z.filter((x: Any) => x.generation >= 3)),
    grp(z.filter((x: Any) => x.geschluepft < 5 * W)), grp(z.filter((x: Any) => x.geschluepft >= 5 * W && x.geschluepft < 10 * W)), grp(z.filter((x: Any) => x.geschluepft >= 10 * W)),
    mm(diff, 1)];
})));

const jahre = [1, 2, 3, 5, 8, 10, 12, 15];
for (const d of ds) {
  const L = d.laeufe as Any[];
  aus.push(`\n**${d.variante}: Verlauf je Jahr** (Median [Min–Max] bzw. gepoolte Quoten)\n`);
  const liga = (j: number, lg: string) => {
    const s = L.reduce((a, l) => a + (l.jahre[j].ligen?.[lg]?.starts ?? 0), 0);
    const w = L.reduce((a, l) => a + (l.jahre[j].ligen?.[lg]?.siege ?? 0), 0);
    const p = L.reduce((a, l) => a + (l.jahre[j].ligen?.[lg]?.podium ?? 0), 0);
    return s ? `${k(s / L.length)} · ${pz(w, s)} / ${pz(p, s)}` : '–';
  };
  const hoechste = (j: number) => {
    const rang = L.map((l) => { const g = l.jahre[j].ligen ?? {}; return (g.koeniglich?.podium ?? 0) > 0 ? 3 : (g.regional?.podium ?? 0) > 0 ? 2 : (g.dorf?.podium ?? 0) > 0 ? 1 : 0; });
    return `D ${rang.filter((r) => r === 1).length} · R ${rang.filter((r) => r === 2).length} · K ${rang.filter((r) => r === 3).length}`;
  };
  aus.push(tab(['Jahr', 'Standardtreue Stall Median / Max', 'Ideal-Allel-Anteil max.', 'bester Schau-B (Adulte)', 'Dorf: Starts · Sieg/Podest', 'Regional', 'Königlich', 'höchste Liga mit Podest (Seeds)', 'Schlüpfe', 'Stall', 'Geld'],
    jahre.map((j) => [j, `${k(q(L.map((l) => l.jahre[j - 1].stMedian), 0.5), 0)} / ${k(q(L.map((l) => l.jahre[j - 1].stMax), 0.5), 0)}`,
      k(q(L.map((l) => l.jahre[j - 1].idealMax), 0.5), 2), mm(L.map((l) => l.jahre[j - 1].besterSchau), 1),
      liga(j - 1, 'dorf'), liga(j - 1, 'regional'), liga(j - 1, 'koeniglich'), hoechste(j - 1),
      mm(L.map((l) => l.jahre[j - 1].geschluepft)), mm(L.map((l) => l.jahre[j - 1].stall)), mm(L.map((l) => l.jahre[j - 1].geld))])));
}

aus.push('\n**Meilensteine und Engpässe** (Woche: Median [früheste–späteste], n = Seeds)\n');
const ev = (L: Any[], key: string) => { const xs = L.map((l) => l.ereignisse[key]).filter((x: Any) => x !== null && x !== undefined); return xs.length ? `J${Math.floor(q(xs, 0.5) / W) + 1} (W ${q(xs, 0.5)}) [${Math.min(...xs)}–${Math.max(...xs)}], ${xs.length}/${L.length}` : `nie (0/${L.length})`; };
aus.push(tab(['Variante', 'erstes Regional-Podest', 'erster Regionalsieg', 'erstes Königlich-Podest', 'erster Königlich-Sieg', 'Schlüpfe 15 J.', 'zugekauft', 'verkauft', 'Gönner-Wochen', 'Ideal-Allel-Anteil max. J15', 'Standardtreue max. J15'],
  ds.map((d) => {
    const L = d.laeufe as Any[];
    const sum = (f: (j: Any) => number) => mm(L.map((l) => l.jahre.reduce((a: number, j: Any) => a + f(j), 0)));
    return [d.variante, ev(L, 'ersterRegionalPodium'), ev(L, 'ersterRegionalSieg'), ev(L, 'ersterKoenigPodium'), ev(L, 'ersterKoenigSieg'),
      sum((j) => j.geschluepft), sum((j) => j.zugekauft), sum((j) => j.verkauft), sum((j) => j.goenner),
      mm(L.map((l) => l.jahre[l.jahre.length - 1].idealMax), 2), mm(L.map((l) => l.jahre[l.jahre.length - 1].stMax))];
  })));
console.log(aus.join('\n'));
