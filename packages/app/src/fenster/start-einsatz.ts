/** Was das Minispiel aus der Aufgabe eines Starts bekommt, ob der Züchter selbst führt oder dem Personal zuschaut (`coach`). */
import { type Aussehen, REFERENZ_AUSSEHEN, type SpielArt, type Startvorbereitung, aushaengeschilderImFeld, gestuetsName, rennart } from '@drachen/kern';
import type { Coach } from '../minispiele/coach.ts';
import { kampfGegner } from '../minispiele/kampf/gegner.ts';
import type { Einsatz } from '../minispiele/laden.ts';
import type { MinispielErgebnis } from '../minispiele/typen.ts';

function seedFuer(spielSeed: number, id: string): number {
  let h = spielSeed >>> 0;
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0;
  return h;
}

export function startEinsatz(v: Startvorbereitung, spielSeed: number, onergebnis: (e: MinispielErgebnis) => void, coach?: Coach): Einsatz {
  const a = v.aufgabe;
  const gemeinsam = { onergebnis, ...(coach ? { coach } : {}) };
  /** Gegner einer Meisterschaft, wie man sie sieht: Aushängeschilder mit Namen und Aussehen. */
  const mitGesicht = <G extends { readonly name: string; readonly gestuet: string; readonly art: SpielArt }>(feld: readonly G[]): (G & { readonly aussehen: Aussehen })[] => {
    const schilder = aushaengeschilderImFeld(spielSeed, v.veranstaltung);
    return feld.map((g) => ({
      ...g,
      name: v.feld.find((f) => gestuetsName(f) === g.gestuet)?.name ?? g.name,
      aussehen: schilder.find((s) => s.gestuet === g.gestuet)?.imJahr.aussehen ?? REFERENZ_AUSSEHEN[g.art],
    }));
  };
  switch (a.disziplin) {
    case 'schau': return {
      spiel: a.disziplin, seed: a.seed, richterKennung: a.richterKennung, schauformat: a.schauformat,
      ...(a.gegnerFeld ? { schauGegner: mitGesicht(a.gegnerFeld) } : {}),
      wertung: v.schau ? { ...v.schau, werte: v.werte } : undefined, ...gemeinsam,
    };
    case 'rennen': return {
      spiel: a.disziplin, seed: seedFuer(spielSeed, v.start.id), rennklasse: rennart(v.veranstaltung).rennklasse, strecke: a.strecke,
      fahrwerte: a.fahrwerte, ...(a.gegnerFeld ? { gegnerFeld: mitGesicht(a.gegnerFeld) } : {}), ...gemeinsam,
    };
    case 'zielschiessen': return {
      spiel: a.disziplin, seed: a.seed, aufgabe: a.aufgabe, schiessformat: a.schiessformat,
      ...(a.gegnerFeld ? { schiessGegner: mitGesicht(a.gegnerFeld) } : {}), ...gemeinsam,
    };
    case 'kampf': return {
      spiel: a.disziplin, seed: a.aufgabe.seed, aufgabe: a.aufgabe, gegner: kampfGegner(a.gegner, v.kampfgegner),
      richterKennung: seedFuer(spielSeed, `${v.start.festtag}|${v.start.veranstaltungId}${v.start.turnier ? `|${v.start.turnier.runde}` : ''}`), ...gemeinsam,
    };
    default: return a satisfies never;
  }
}

/** Werte des Drachen für das Minispiel. */
export const startWerte = (v: Startvorbereitung): Readonly<Record<string, number>> => v.werte;
