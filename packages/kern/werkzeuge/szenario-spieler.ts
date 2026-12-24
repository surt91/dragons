/**
 * Der simulierte Spieler (`spieler.ts`) im Szenario (ADR 0056): ganz nach den Regeln mit Futter, Geld und Platz. Bei
 * Zuchtzielen züchtet er gezielt, aber nur mit dem, was ein Mensch sieht oder erschließt.
 */
import { type AussehensWunsch, SZENARIEN, type SzenarioDef, type SzenarioId, type SzenarioZiel, type Spielstand } from '../src/index.ts';
import { type Spielerprofil, spiele } from './spieler.ts';

/** Das verdeckte Allel, an dem ein Wunsch hängt; `null`: Dafür gibt es noch keine Strategie. */
function genZum(w: AussehensWunsch): { locus: string; allel: string } | null {
  switch (w.art) {
    case 'farbe': return w.wert === 'hell' ? { locus: 'ALB', allel: 'a' } : null;
    case 'muster': return w.wert === 'glatt' ? null : { locus: 'PAT', allel: w.wert };
    case 'horn': return { locus: 'HORN', allel: w.wert };
    case 'ruecken': return { locus: 'DORS', allel: w.wert };
    case 'schwanz': return { locus: 'TAIL', allel: w.wert };
    case 'schillern': return null;
    default: return w satisfies never;
  }
}

function strategie(ziel: SzenarioZiel): Partial<Spielerprofil> {
  switch (ziel.art) {
    case 'zucht': return {
      haltung: 'zucht', zielart: ziel.drachenArt,
      zuchtziel: {
        art: ziel.drachenArt,
        merkmale: ziel.wuensche.map((wunsch) => {
          const gen = genZum(wunsch);
          if (!gen) throw new Error(`Keine Strategie für ${wunsch.art}: genZum ergänzen.`);
          return { wunsch, ...gen };
        }),
      },
    };
    case 'bindung': case 'wettbewerb': return { haltung: 'bindung' };
    default: return ziel satisfies never;
  }
}

/** Spielt ein Szenario bis zum Ausgang. */
export function spieleSzenario(id: SzenarioId, seed: number, p = 0.55): Spielstand {
  const s: SzenarioDef = SZENARIEN[id];
  const profil: Spielerprofil = { haltung: 'zucht', p, ...strategie(s.ziel), gruendung: () => ({ gruender: { weg: 'szenario', szenario: id } }) };
  return spiele(seed, profil, { jahre: s.jahre, schritt: (x) => x.weiter.stand.szenario?.ausgang !== undefined });
}
