import {
  type AllelId, type ArtId, type Genom, type Geschlecht, type Individuum, type LocusId,
  erzeugeReferenztier, setzeGenotyp,
} from '../src/index.ts';

/** Referenztier einer Art mit gewünschtem Geschlecht und gesetzten Genotypen. */
export function tier(
  geschlecht: Geschlecht,
  genotypen: Readonly<Record<LocusId, readonly AllelId[]>> = {},
  art: ArtId = 'glutdrache',
  id = `${art}-${geschlecht}`,
): Individuum {
  const basis = erzeugeReferenztier(art, { geschlecht, id });
  return { ...basis, genom: mitGenotypen(basis.genom, genotypen, id) };
}

export function mitGenotypen(genom: Genom, genotypen: Readonly<Record<LocusId, readonly AllelId[]>>, herkunft = 'test'): Genom {
  let g = genom;
  for (const [locus, allele] of Object.entries(genotypen)) g = setzeGenotyp(g, locus, allele, herkunft);
  return g;
}

/** Zählt Häufigkeiten von Schlüsseln. */
export function haeufigkeiten<T>(liste: readonly T[], schluessel: (x: T) => string): Record<string, number> {
  const h: Record<string, number> = {};
  for (const x of liste) {
    const k = schluessel(x);
    h[k] = (h[k] ?? 0) + 1;
  }
  return h;
}

/** Anteil der Elemente mit Eigenschaft. */
export function anteil<T>(liste: readonly T[], bedingung: (x: T) => boolean): number {
  return liste.filter(bedingung).length / liste.length;
}

/** Geordneter Genotyp als Text, z. B. „W/w“ (unabhängig von der Strang-Reihenfolge). */
export function genotypText(allele: readonly string[]): string {
  return [...allele].sort().join('/');
}

/** Ohne Mutationen und Hybrid-Fixierung – für exakte Mendel-Verhältnisse. */
export const OHNE_MUTATION = { parameter: { mutationsrate: 0, hybridFixierungsrate: 0 } } as const;
