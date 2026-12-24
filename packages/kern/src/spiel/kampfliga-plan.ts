/**
 * Spielplan der Kampfliga (ADR 0033): wer in einem Jahr in einer Liga steht und wer an welchem Spieltag gegen wen
 * kämpft. Alles aus dem Weltsamen, dem Jahr und der Liga (eigener Strom `kampfliga:<jahr>:<liga>`, Kern-Regel 7) – nichts
 * davon steht im Spielstand.
 *
 * - **Mitglieder:** sieben der acht Rivalen-Gestüte; ein Gestüt, dessen Aushängeschild im Kampf antritt (Glutgrund), steht
 *   in der Liga seines Aushängeschilds sicher darin. Den achten Platz hat das eigene Gestüt (`'eigen'`); kämpft es an
 *   einem Spieltag nicht, tritt sein Gegner gegen einen Gastkämpfer an, der nicht in der Tabelle steht.
 * - **Runden:** einfache Runde nach dem Kreisverfahren: Das eigene Gestüt steht fest, die übrigen rücken je Runde einen
 *   Platz weiter. So trifft jedes Gestüt jedes andere genau einmal. Runde n ist der n-te Spieltag des Jahres
 *   (`FesttagDef.kampf`).
 * - In einer Paarung antwortet der erste und der zweite sagt an; das eigene Gestüt antwortet immer.
 */
import { ZUECHTER } from './daten/rivalen.ts';
import { DISZIPLIN, FESTTAGE, KAMPFLIGA, RIVALEN_IDS, type RivaleId } from './daten/wettbewerb.ts';
import { begrenzteMap, festerZufall } from './grundlagen.ts';
import { ligaDesAushaengeschilds } from './rivalen-laufbahn.ts';
import type { Disziplin, Liga } from './typen.ts';

/** Ein Platz in der Liga: ein Rivalen-Gestüt oder das eigene. */
export type Ligateam = RivaleId | 'eigen';

/** Eine Paarung eines Spieltags: `antwortet` und `sagtAn` (der Gegner sagt an; das eigene Gestüt antwortet immer). */
export interface Ligapaarung {
  readonly antwortet: Ligateam;
  readonly sagtAn: RivaleId;
}

/** Wertet diese Disziplin als Liga (`DisziplinDef.modus`)? Heute nur der Kampf. */
export function wertetAlsLiga(d: Disziplin): boolean {
  const modus = DISZIPLIN[d].modus;
  switch (modus) {
    case 'feld': return false;
    case 'liga': return true;
    default: return modus satisfies never;
  }
}

/** Wochen (im Jahr) der Spieltage in ihrer Reihenfolge. */
export const SPIELTAG_WOCHEN: readonly number[] = FESTTAGE.flatMap((f) => {
  switch (f.kampf) {
    case 'spieltag': return [f.wocheImJahr];
    case 'turnier':
    case 'frei': return [];
    default: return f.kampf satisfies never;
  }
});

/** Nummer des Spieltags (0, 1, …) eines Festtags im Jahr, `null` ohne Spieltag. */
export function spieltagIndex(wocheImJahr: number): number | null {
  const i = SPIELTAG_WOCHEN.indexOf(wocheImJahr);
  return i < 0 ? null : i;
}

/** Schickt dieser Rivale in diesem Jahr sein Aushängeschild im Kampf in diese Liga? */
export function istGesetztImKampf(seed: number, id: RivaleId, jahr: number, liga: Liga): boolean {
  const z = ZUECHTER[id];
  return z !== null && z.disziplin === 'kampf' && ligaDesAushaengeschilds(seed, id, z, jahr) === liga;
}

/** Gesetzt ist, wer ein Aushängeschild im Kampf hat und es in diesem Jahr in diese Liga schickt. */
function gesetzt(seed: number, jahr: number, liga: Liga): RivaleId[] {
  return RIVALEN_IDS.filter((id) => istGesetztImKampf(seed, id, jahr, liga));
}

/**
 * Kämpfende Gestüte mit den Geladenen eines Hoffests (ADR 0049): Wer geladen ist und fehlt, nimmt den Platz des letzten
 * Ungeladenen ein. Ohne Geladene unverändert.
 */
export function mitGeladenen(gestuete: readonly RivaleId[], geladen: readonly RivaleId[]): readonly RivaleId[] {
  const x = [...gestuete];
  for (const id of geladen) if (!x.includes(id)) x[x.findLastIndex((g) => !geladen.includes(g))] = id;
  return x;
}

const MITGLIEDER = begrenzteMap<string, readonly RivaleId[]>(200);

/**
 * Die Rivalen einer Liga in einem Jahr (`KAMPFLIGA.gestuete` − 1), in der Reihenfolge ihrer Plätze im Kreisverfahren.
 * Wer gesetzt ist, ist dabei; wer fehlt, entscheidet der Strom der Liga.
 */
export function ligaMitglieder(seed: number, jahr: number, liga: Liga): readonly RivaleId[] {
  return MITGLIEDER.hole(`${seed}|${jahr}|${liga}`, () => {
    const z = festerZufall(seed, `kampfliga:${jahr}:${liga}`);
    const fest = gesetzt(seed, jahr, liga);
    const offen = RIVALEN_IDS.filter((id) => !fest.includes(id));
    const draussen = offen.length + fest.length - (KAMPFLIGA.gestuete - 1);
    const raus = new Set<RivaleId>();
    while (raus.size < draussen) raus.add(offen[z.ganzzahl(0, offen.length - 1)]!);
    const x = RIVALEN_IDS.filter((id) => !raus.has(id));
    for (let i = x.length - 1; i > 0; i--) {
      const j = Math.floor(z.zahl() * (i + 1));
      [x[i], x[j]] = [x[j]!, x[i]!];
    }
    return x;
  });
}

/** Die Paarungen eines Spieltags (Runde `runde`, 0 = erster Spieltag); die erste ist die des eigenen Gestüts. */
export function ligaPaarungen(seed: number, jahr: number, liga: Liga, runde: number): readonly Ligapaarung[] {
  const teams: Ligateam[] = ['eigen', ...ligaMitglieder(seed, jahr, liga)];
  const n = teams.length;
  // Kreisverfahren: Platz 0 bleibt, die übrigen rücken je Runde um einen weiter.
  const kreis = teams.slice(1);
  const r = ((runde % (n - 1)) + (n - 1)) % (n - 1);
  const gedreht = [...kreis.slice(n - 1 - r), ...kreis.slice(0, n - 1 - r)];
  const reihe = [teams[0]!, ...gedreht];
  const paare: Ligapaarung[] = [];
  for (let i = 0; i < n / 2; i++) {
    const a = reihe[i]!;
    const b = reihe[n - 1 - i]!;
    // Wer ansagt, wechselt mit der Runde; das eigene Gestüt antwortet immer.
    if (a === 'eigen') paare.push({ antwortet: a, sagtAn: b as RivaleId });
    else if ((r + i) % 2 === 0) paare.push({ antwortet: a, sagtAn: b as RivaleId });
    else paare.push({ antwortet: b, sagtAn: a });
  }
  return paare;
}
