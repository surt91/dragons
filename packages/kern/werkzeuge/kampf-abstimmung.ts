/**
 * Abstimmung des Bänderkampfs (ADR 0028): Siege der Bezugspiloten unter gleich starken Drachen (Spiegelkämpfe je Art und
 * Ringregel), über Kreuz zwischen den Arten und gegen deutlich stärkere Gegner, dazu Gänge und „beide halten stand“.
 *
 *   node packages/kern/werkzeuge/kampf-abstimmung.ts [--seeds 60] [--fuehrung 0.6] [--kreuz]
 *
 * Piloten: `zufall`, `sauber` (Lehrbuch auf das grobe Zeichen), `aufmerksam` (`kampf.aufmerksamerZug`: nur, was die App
 * zeigt), `ideal` (bestmöglich). Der Gegner führt mit `--fuehrung` (typisch für die Dorf- und Regionalliga).
 */
declare const process: { readonly argv: readonly string[] };
declare const console: { log(...werte: unknown[]): void };

import { NPC_ARTWERTE, RINGREGEL_REIHENFOLGE, SPIEL_ARTEN, type Kampfattribute, type SpielArt, kampf, probeKampfaufgabe } from '../src/index.ts';

const zahl = (name: string, vorgabe: number): number => {
  const i = process.argv.indexOf(name);
  return i >= 0 ? Number(process.argv[i + 1]) : vorgabe;
};
const SEEDS = zahl('--seeds', 60);
const FUEHRUNG = zahl('--fuehrung', 0.6);
const KREUZ = process.argv.includes('--kreuz');
const PILOTEN = ['zufall', 'sauber', 'aufmerksam', 'ideal'] as const;
type Pilotname = (typeof PILOTEN)[number];

function pilot(name: Pilotname, seed: number): kampf.Pilot {
  switch (name) {
    case 'aufmerksam': return kampf.aufmerksamerZug;
    case 'zufall': case 'sauber': case 'ideal': return kampf.erzeugePilot(name, seed);
    default: return name satisfies never;
  }
}

/** Körperwerte geteilt durch `f` (Wesen bleibt): ein um den Faktor `f` schwächerer Drache. */
function schwaecher(a: Kampfattribute, f: number): Kampfattribute {
  const k = (x: number) => x / f;
  return { ...a, staerke: k(a.staerke), masse: k(a.masse), panzerung: k(a.panzerung), wendigkeit: k(a.wendigkeit), geschwindigkeit: k(a.geschwindigkeit), odemKraft: k(a.odemKraft), odemReichweite: k(a.odemReichweite), ausdauer: k(a.ausdauer), konstitution: k(a.konstitution) };
}

interface Messung { siege: number; n: number; gaenge: number; stand: number; finten: number }
const leer = (): Messung => ({ siege: 0, n: 0, gaenge: 0, stand: 0, finten: 0 });

function messe(eigen: SpielArt, gegner: SpielArt, faktor = 1): Record<Pilotname, Messung> {
  const m = Object.fromEntries(PILOTEN.map((p) => [p, leer()])) as Record<Pilotname, Messung>;
  for (const ringregel of RINGREGEL_REIHENFOLGE) {
    for (let seed = 1; seed <= SEEDS; seed++) {
      const a = probeKampfaufgabe({ seed, ringregel, eigen: schwaecher(NPC_ARTWERTE[eigen], faktor), gegnerart: gegner, fuehrung: FUEHRUNG });
      for (const p of PILOTEN) {
        const z = kampf.simuliereKampf(a, pilot(p, seed * 7 + 1));
        const x = m[p];
        x.n++;
        if (z.ergebnis!.sieger === 'eigen') x.siege++;
        x.gaenge += z.gaenge.length;
        x.stand += z.gaenge.filter((g) => g.ausgang === 'standgehalten' || g.ausgang === 'abgewartet').length;
        x.finten += z.gaenge.filter((g) => g.finte).length;
      }
    }
  }
  return m;
}

const pz = (m: Messung): string => `${Math.round((100 * m.siege) / m.n)}`.padStart(3);
const zeile = (titel: string, m: Record<Pilotname, Messung>): string =>
  `| ${titel.padEnd(28)} | ${PILOTEN.map((p) => pz(m[p])).join(' | ')} | ${(m.aufmerksam.gaenge / m.aufmerksam.n).toFixed(1)} | ${(m.aufmerksam.stand / m.aufmerksam.n).toFixed(1)} |`;

console.log(`Seeds ${SEEDS} je Ringregel, Gegner führt mit ${FUEHRUNG}. Siege in % (Zufall | sauber | aufmerksam | bestmöglich), Gänge und Gänge ohne Band (aufmerksam)\n`);
console.log('| Paarung | Zufall | sauber | aufmerksam | ideal | Gänge | ohne Band |');
console.log('|---|---|---|---|---|---|---|');
const gesamt = Object.fromEntries(PILOTEN.map((p) => [p, leer()])) as Record<Pilotname, Messung>;
for (const art of SPIEL_ARTEN) {
  const m = messe(art, art);
  for (const p of PILOTEN) for (const k of Object.keys(gesamt[p]) as (keyof Messung)[]) gesamt[p][k] += m[p][k];
  console.log(zeile(`${art} gegen ${art}`, m));
}
console.log(zeile('alle Spiegelkämpfe', gesamt));
console.log(zeile('Glutdrache gegen 1,35-fachen', messe('glutdrache', 'glutdrache', 1.35)));
console.log(zeile('Wyvern gegen 1,35-fachen', messe('wyvern', 'wyvern', 1.35)));
if (KREUZ) for (const a of SPIEL_ARTEN) for (const b of SPIEL_ARTEN) if (a !== b) console.log(zeile(`${a} gegen ${b}`, messe(a, b)));
