/**
 * Abstimmung des Bänderkampfs (ADR 0028): Siege der Bezugspiloten unter gleich starken Drachen (Spiegelkämpfe je Art und
 * Ringregel), über Kreuz zwischen den Arten und gegen deutlich stärkere Gegner, dazu Gänge und „beide halten stand“.
 *
 *   node packages/kern/werkzeuge/kampf-abstimmung.ts [--seeds 60] [--fuehrung 0.6] [--kreuz] [--liga]
 *
 * `--liga` (Kampfliga, ADR 0033): je Pilot Sieg / Unentschieden / Niederlage nach Bändern am Ende (`ligaausgangAus`) statt
 * der Siege nach der feinen Wertung; dazu der Anteil der Kämpfe mit gleich vielen Bändern über alle Piloten.
 *
 * Piloten: `zufall`, `sauber` (Lehrbuch auf das grobe Zeichen), `aufmerksam` (`kampf.aufmerksamerZug`: nur, was die App
 * zeigt), `ideal` (bestmöglich). Der Gegner führt mit `--fuehrung` (typisch für die Dorf- und Regionalliga).
 */
declare const process: { readonly argv: readonly string[] };
declare const console: { log(...werte: unknown[]): void };

import { NPC_ARTWERTE, RINGREGEL_REIHENFOLGE, SPIEL_ARTEN, type Kampfattribute, type SpielArt, kampf, ligaausgangAus, probeKampfaufgabe } from '../src/index.ts';

const zahl = (name: string, vorgabe: number): number => {
  const i = process.argv.indexOf(name);
  return i >= 0 ? Number(process.argv[i + 1]) : vorgabe;
};
const SEEDS = zahl('--seeds', 60);
const FUEHRUNG = zahl('--fuehrung', 0.6);
const KREUZ = process.argv.includes('--kreuz');
const LIGA = process.argv.includes('--liga');
const KO = process.argv.includes('--ko');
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

interface Messung { siege: number; n: number; gaenge: number; stand: number; finten: number; ligaSiege: number; unentschieden: number }
const leer = (): Messung => ({ siege: 0, n: 0, gaenge: 0, stand: 0, finten: 0, ligaSiege: 0, unentschieden: 0 });

function messe(eigen: SpielArt, gegner: SpielArt, faktor = 1): Record<Pilotname, Messung> {
  const m = Object.fromEntries(PILOTEN.map((p) => [p, leer()])) as Record<Pilotname, Messung>;
  const regeln = KO ? [null] as const : RINGREGEL_REIHENFOLGE;
  const anzahl = KO ? SEEDS * RINGREGEL_REIHENFOLGE.length : SEEDS;
  for (const ringregel of regeln) {
    for (let seed = 1; seed <= anzahl; seed++) {
      const a = probeKampfaufgabe({
        seed, ringregel, eigen: schwaecher(NPC_ARTWERTE[eigen], faktor), gegnerart: gegner, fuehrung: FUEHRUNG,
        ...(KO ? { art: 'ko' as const } : {}),
      });
      for (const p of PILOTEN) {
        const z = kampf.simuliereKampf(a, pilot(p, seed * 7 + 1));
        const x = m[p];
        x.n++;
        if (z.ergebnis!.sieger === 'eigen') x.siege++;
        const ausgang = ligaausgangAus({ eigen: z.eigen.baender, gegner: z.gegner.baender });
        if (ausgang === 'sieg') x.ligaSiege++;
        if (ausgang === 'unentschieden') x.unentschieden++;
        x.gaenge += z.gaenge.length;
        x.stand += z.gaenge.filter((g) => g.ausgang === 'standgehalten' || g.ausgang === 'abgewartet').length;
        x.finten += z.gaenge.filter((g) => g.finte).length;
      }
    }
  }
  return m;
}

const pz = (m: Messung): string => `${Math.round((100 * m.siege) / m.n)}`.padStart(3);
/** Sieg / Unentschieden / Niederlage in Prozent (nach Bändern). */
const suv = (m: Messung): string => {
  const s = Math.round((100 * m.ligaSiege) / m.n);
  const u = Math.round((100 * m.unentschieden) / m.n);
  return `${s}/${u}/${100 - s - u}`.padStart(8);
};
const zeile = (titel: string, m: Record<Pilotname, Messung>): string => (LIGA
  ? `| ${titel.padEnd(28)} | ${PILOTEN.map((p) => suv(m[p])).join(' | ')} | ${(m.aufmerksam.gaenge / m.aufmerksam.n).toFixed(1)} | ${(m.aufmerksam.stand / m.aufmerksam.n).toFixed(1)} |`
  : `| ${titel.padEnd(28)} | ${PILOTEN.map((p) => pz(m[p])).join(' | ')} | ${(m.aufmerksam.gaenge / m.aufmerksam.n).toFixed(1)} | ${(m.aufmerksam.stand / m.aufmerksam.n).toFixed(1)} |`);

console.log(LIGA
  ? `Seeds ${SEEDS} je Ringregel, Gegner führt mit ${FUEHRUNG}. Sieg / Unentschieden / Niederlage in % nach Bändern (Zufall | sauber | aufmerksam | bestmöglich), Gänge und Gänge ohne Band (aufmerksam)\n`
  : `Seeds ${SEEDS} je Ringregel, Gegner führt mit ${FUEHRUNG}. Siege in % (Zufall | sauber | aufmerksam | bestmöglich), Gänge und Gänge ohne Band (aufmerksam)\n`);
console.log('| Paarung | Zufall | sauber | aufmerksam | ideal | Gänge | ohne Band |');
console.log('|---|---|---|---|---|---|---|');
const alleKaempfe = leer();
const gesamt = Object.fromEntries(PILOTEN.map((p) => [p, leer()])) as Record<Pilotname, Messung>;
for (const art of SPIEL_ARTEN) {
  const m = messe(art, art);
  for (const p of PILOTEN) for (const k of Object.keys(gesamt[p]) as (keyof Messung)[]) gesamt[p][k] += m[p][k];
  for (const p of PILOTEN) for (const k of Object.keys(alleKaempfe) as (keyof Messung)[]) alleKaempfe[k] += m[p][k];
  console.log(zeile(`${art} gegen ${art}`, m));
}
console.log(zeile('alle Spiegelkämpfe', gesamt));
console.log(zeile('Glutdrache gegen 1,35-fachen', messe('glutdrache', 'glutdrache', 1.35)));
console.log(zeile('Wyvern gegen 1,35-fachen', messe('wyvern', 'wyvern', 1.35)));
if (KREUZ) {
  for (const a of SPIEL_ARTEN) {
    for (const b of SPIEL_ARTEN) {
      if (a === b) continue;
      const m = messe(a, b);
      for (const p of PILOTEN) for (const k of Object.keys(alleKaempfe) as (keyof Messung)[]) alleKaempfe[k] += m[p][k];
      console.log(zeile(`${a} gegen ${b}`, m));
    }
  }
}
if (LIGA) console.log(`\nGleich viele Bänder (Unentschieden) über alle Piloten und Paarungen${KREUZ ? ' (mit über Kreuz)' : ' (Spiegelkämpfe)'}: ${(100 * alleKaempfe.unentschieden / alleKaempfe.n).toFixed(1)} % von ${alleKaempfe.n} Kämpfen`);
