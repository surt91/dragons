import { ELEMENTE } from '../daten/elemente.ts';
import { VERERBUNGS_PARAMETER, type VererbungsParameter } from '../daten/parameter.ts';
import type { Zufall } from '../zufall.ts';
import { hybridAus } from './element.ts';
import { GEN_KATALOG, type Katalog } from './katalog.ts';
import {
  type Allel, type AllelId, type Genom, type Keimzelle, type LocusDef, type Mutationsereignis,
  type Strang, mutationsHerkunft,
} from './typen.ts';

/**
 * Haldane-Kartierungsfunktion: Rekombinationsrate zwischen zwei Loci im Abstand `abstand`
 * (Drachen-Centimorgan). Wächst mit dem Abstand und nähert sich 50 %.
 */
export function haldane(abstand: number): number {
  return 0.5 * (1 - Math.exp((-2 * Math.abs(abstand)) / 100));
}

/**
 * Rekombiniert ein Chromosomenpaar zu einem Strang. Ohne Interferenz (Haldane) sind die
 * Crossing-over in benachbarten Intervallen unabhängig; deshalb genügt ein Wechselwurf je Intervall.
 */
export function rekombiniere(paar: readonly [Strang, Strang], loci: readonly LocusDef[], zufall: Zufall): Strang {
  let aktuell = zufall.chance(0.5) ? 0 : 1;
  let letztePosition: number | null = null;
  const strang: Record<string, Allel> = {};
  for (const locus of loci) {
    if (letztePosition !== null && zufall.chance(haldane(locus.position - letztePosition))) aktuell = 1 - aktuell;
    const allel = paar[aktuell]![locus.id];
    if (!allel) throw new Error(`Strang ohne Allel am Locus ${locus.id}`);
    strang[locus.id] = allel;
    letztePosition = locus.position;
  }
  return strang;
}

export interface KeimzellOptionen {
  readonly elternteil: 'mutter' | 'vater';
  /** ID des entstehenden Kindes; Herkunft neuer Mutationen. */
  readonly kindId?: string;
  /** Umweltfaktor auf die Mutationsrate (seltenes Futter, besondere Brutorte …), Standard 1. */
  readonly mutationsFaktor?: number;
  readonly parameter?: VererbungsParameter;
  readonly katalog?: Katalog;
}

export interface Keimzellbildung {
  readonly keimzelle: Keimzelle;
  readonly mutationen: readonly Mutationsereignis[];
}

/** Meiose: je Chromosomenpaar ein rekombinierter Strang, dazu seltene Mutationen. */
export function bildeKeimzelle(genom: Genom, zufall: Zufall, optionen: KeimzellOptionen): Keimzellbildung {
  const katalog = optionen.katalog ?? GEN_KATALOG;
  const p = optionen.parameter ?? VERERBUNGS_PARAMETER;
  const herkunft = mutationsHerkunft(optionen.kindId ?? 'unbekannt');
  const mutationen: Mutationsereignis[] = [];

  const autosomen = katalog.autosomenLoci.map((loci, i) => {
    const paar = genom.autosomen[i];
    if (!paar) throw new Error(`Genom ohne Chromosom ${i + 1}`);
    return rekombiniere(paar, loci, zufall);
  });
  const [zMutter, zVater] = genom.gonosomen;
  // ZW gibt Z oder W unverändert weiter; ZZ (auch umgekehrte Weibchen) rekombiniert und gibt immer Z.
  let gonosom: Strang | 'W' = zMutter === 'W'
    ? (zufall.chance(0.5) ? 'W' : zVater)
    : rekombiniere([zMutter, zVater], katalog.zLoci, zufall);

  const veraendere = (strang: Strang, locus: LocusDef, zu: AllelId, hybridFixierung: boolean): Strang => {
    const von = strang[locus.id]!.id;
    mutationen.push({ locus: locus.id, von, zu, elternteil: optionen.elternteil, hybridFixierung });
    return { ...strang, [locus.id]: { id: zu, herkunft } };
  };

  // Hybrid-Element fixieren: mischerbige Träger (z. B. Wind/Wasser) geben selten ein echtes Hybrid-Allel weiter.
  katalog.autosomenLoci.forEach((loci, i) => {
    for (const locus of loci) {
      if (locus.art !== 'element') continue;
      const paar = genom.autosomen[i]!;
      const h = hybridAus(paar[0][locus.id]!.id, paar[1][locus.id]!.id);
      if (h && zufall.chance(p.hybridFixierungsrate)) autosomen[i] = veraendere(autosomen[i]!, locus, h, true);
    }
  });

  // Seltene Mutationen je Locus.
  const rate = p.mutationsrate * (optionen.mutationsFaktor ?? 1);
  if (rate > 0) {
    katalog.autosomenLoci.forEach((loci, i) => {
      for (const locus of loci) {
        if (!zufall.chance(rate)) continue;
        const zu = mutationsziel(locus, autosomen[i]![locus.id]!.id, zufall, p);
        if (zu) autosomen[i] = veraendere(autosomen[i]!, locus, zu, false);
      }
    });
    for (const locus of katalog.zLoci) {
      if (gonosom === 'W' || !zufall.chance(rate)) continue;
      const zu = mutationsziel(locus, gonosom[locus.id]!.id, zufall, p);
      if (zu) gonosom = veraendere(gonosom, locus, zu, false);
    }
  }
  return { keimzelle: { autosomen, gonosom }, mutationen };
}

/**
 * Ziel einer Mutation. Meist eine kleine Verschiebung zum Nachbar-Allel in der Katalog-Reihenfolge;
 * mit kleinem Anteil ein besonderes Allel (Mutations-Allel wie Kristallschuppen oder ein Defekt).
 * Besondere Allele mutieren zu einem gewöhnlichen zurück (Hybrid-Allele zu einem ihrer Grundelemente).
 * Atavismen und Hybrid-Allele entstehen so nie.
 */
function mutationsziel(locus: LocusDef, aktuell: AllelId, zufall: Zufall, p: VererbungsParameter): AllelId | null {
  const def = locus.allele.find((a) => a.id === aktuell);
  // Ein fixiertes Hybrid-Element fällt auf eines seiner Grundelemente zurück.
  const grundelemente = def?.entstehung === 'hybrid' ? ELEMENTE.find((e) => e.id === aktuell)?.aus : undefined;
  if (grundelemente) return zufall.auswahl(grundelemente);
  const familie = def?.familie;
  const gewoehnlich = locus.allele.filter((a) => !a.defekt && !a.entstehung && (familie === undefined || a.familie === familie));
  const besonders = locus.allele.filter((a) => (a.defekt || a.entstehung === 'mutation') && a.id !== aktuell);
  if (besonders.length > 0 && zufall.chance(p.anteilBesondereMutation)) return zufall.auswahl(besonders).id;
  const i = gewoehnlich.findIndex((a) => a.id === aktuell);
  if (i < 0) return gewoehnlich.length > 0 ? zufall.auswahl(gewoehnlich).id : null;
  const nachbarn = [gewoehnlich[i - 1], gewoehnlich[i + 1]].filter((a) => a !== undefined);
  return nachbarn.length > 0 ? zufall.auswahl(nachbarn).id : null;
}
