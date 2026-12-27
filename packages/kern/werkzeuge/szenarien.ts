/**
 * Lösbarkeit der Szenarien (ADR 0056): spielt jedes Szenario mit dem simulierten Spieler (`szenario-spieler.ts`) über den
 * eigenen und viele weitere Weltsamen und nennt die Quote und die Woche des Erfolgs.
 *
 * Aufruf: node packages/kern/werkzeuge/szenarien.ts [--seeds 40] [--nur <id>] [--p 0.55]
 */
import { SZENARIEN, SZENARIO_IDS, type SzenarioDef, type Spielstand } from '../src/index.ts';
import { spieleSzenario } from './szenario-spieler.ts';

declare const process: { readonly argv: readonly string[] };
declare const console: { log(text: string): void };

const wert = (name: string): string | undefined => {
  const i = process.argv.indexOf(`--${name}`);
  return i < 0 ? undefined : process.argv[i + 1];
};
const seeds = Number(wert('seeds') ?? 40);
const p = Number(wert('p') ?? 0.55);
for (const id of SZENARIO_IDS.filter((x) => wert('nur') === undefined || x === wert('nur'))) {
  const s: SzenarioDef = SZENARIEN[id];
  const text = (x: Spielstand): string => `${x.szenario?.ausgang?.art ?? 'offen'} (Woche ${x.woche}, ${Math.round(x.gestuet.geld)} Gold)`;
  const eigen = spieleSzenario(id, s.weltsamen, p);
  const wochen: number[] = [];
  for (let i = 1; i <= seeds; i++) {
    const a = spieleSzenario(id, i, p).szenario?.ausgang;
    if (a?.art === 'geschafft') wochen.push(a.woche);
  }
  wochen.sort((a, b) => a - b);
  console.log(`${id}: ${wochen.length} von ${seeds} (${Math.round((100 * wochen.length) / seeds)} %), Median Woche ${wochen[Math.floor(wochen.length / 2)] ?? '–'} von ${s.jahre * 24}; eigener Weltsamen: ${text(eigen)}`);
}
