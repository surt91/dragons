/**
 * Erbweise eines Gens, abgeleitet aus seiner Definition im Gen-Katalog (für Erklärungen, etwa das Info-Zeichen je Gen
 * in der Gründerwerkstatt). Sie folgt denselben Feldern, nach denen `werteLociAus` ausprägt:
 * - `mendel`: Allele mit höherem Dominanzrang überdecken die mit niedrigerem; gleichrangige mischen sich,
 * - `parameter`: intermediär, die Werte beider Allele werden gemittelt,
 * - `element`: kodominant, beide zeigen sich (passende Paare ergeben ein Hybrid-Element),
 * - `additiv`: polygen, die Stufen beider Allele zählen zusammen.
 */
import type { AllelDef, AllelId, LocusDef, Wirkung } from './typen.ts';

/** Dominanzrang eines Allels an einem Mendel-Locus (Fehlen = 0; höher überdeckt niedriger, gleichrangig mischt sich). */
export function dominanzRang(locus: LocusDef, allel: AllelId | AllelDef): number {
  const def = typeof allel === 'string' ? locus.allele.find((a) => a.id === allel) : allel;
  return def?.dominanz ?? 0;
}

export type Erbweise =
  /** Mendel-Gen mit Rangfolge: Ränge absteigend, je Rang die Allele; mehrere in einem Rang mischen sich. */
  | { readonly art: 'dominanz'; readonly raenge: readonly (readonly AllelId[])[] }
  /** Mischerbige liegen zwischen beiden Allelen (Mendel-Gen ohne Rangfolge oder Parameter-Gen). */
  | { readonly art: 'intermediaer' }
  /** Beide Allele zeigen sich nebeneinander (Element). */
  | { readonly art: 'kodominant' }
  /** Die Stufen beider Allele zählen zusammen; `jeStufe` ist die Wirkung einer Stufe. */
  | { readonly art: 'additiv'; readonly jeStufe: Wirkung };

/**
 * Erbweise eines Gens, betrachtet über `allele` (Vorgabe: alle Allele des Gens). So beschreibt etwa die Werkstatt nur
 * die Allele, die dort wählbar sind.
 */
export function erbweise(locus: LocusDef, allele: readonly AllelId[] = locus.allele.map((a) => a.id)): Erbweise {
  switch (locus.art) {
    case 'additiv': return { art: 'additiv', jeStufe: locus.wirkung ?? {} };
    case 'parameter': return { art: 'intermediaer' };
    case 'element': return { art: 'kodominant' };
    case 'mendel': {
      const rang = (id: AllelId): number => dominanzRang(locus, id);
      const stufen = [...new Set(allele.map(rang))].sort((a, b) => b - a);
      if (stufen.length < 2) return { art: 'intermediaer' };
      return { art: 'dominanz', raenge: stufen.map((s) => allele.filter((id) => rang(id) === s)) };
    }
    default: return locus.art satisfies never;
  }
}
