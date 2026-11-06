import { ARTEN, type Frequenzen } from '../daten/arten.ts';
import { EXPRESSIONS_PARAMETER } from '../daten/parameter.ts';
import type { ArtId } from '../daten/referenz-aussehen.ts';
import type { Zufall } from '../zufall.ts';
import { erzeugeGenom, genotyp, setzeGenotyp } from './genom.ts';
import { GEN_KATALOG, type Katalog } from './katalog.ts';
import type { AllelId, Genom, Geschlecht, Individuum, LocusDef, LocusId } from './typen.ts';

/** Allelfrequenzen einer Art an einem Locus (Art-Angabe, sonst Standard des Locus). */
export function artFrequenzen(art: ArtId, locus: LocusDef): Frequenzen {
  const f = ARTEN[art].frequenzen[locus.id] ?? locus.standard;
  if (!f) throw new Error(`Keine Allelfrequenzen für ${art} am Locus ${locus.id}`);
  return f;
}

function ziehe(f: Frequenzen, zufall: Zufall): AllelId {
  const eintraege = Object.entries(f);
  let r = zufall.zahl();
  for (const [id, p] of eintraege) {
    r -= p;
    if (r < 0) return id;
  }
  return eintraege[eintraege.length - 1]![0];
}

function haeufigstes(f: Frequenzen): AllelId {
  let best: [AllelId, number] = ['', -1];
  for (const [id, p] of Object.entries(f)) if (p > best[1]) best = [id, p];
  return best[0];
}

export interface GruenderOptionen {
  /** ID des Tieres; sie wird als Herkunft aller seiner Allele eingetragen. */
  readonly id: string;
  /** Standard: zufällig. */
  readonly geschlecht?: Geschlecht;
  readonly katalog?: Katalog;
}

/**
 * Erzeugt ein Gründer- bzw. Wildtier einer Art mit natürlicher Variation: Allele werden aus den
 * Frequenzen der Art gezogen, gekoppelte Haplotypen gemeinsam. Last-Loci tragen Wildtiere meist
 * mischerbig, weil die natürliche Auslese reinerbige Träger selten werden lässt.
 */
export function erzeugeGruender(art: ArtId, zufall: Zufall, optionen: GruenderOptionen): Individuum {
  const katalog = optionen.katalog ?? GEN_KATALOG;
  const geschlecht = optionen.geschlecht ?? (zufall.chance(0.5) ? 'weiblich' : 'maennlich');
  const herkunft = optionen.id;

  // Gekoppelte Blöcke je Strang vorab ziehen.
  const bloecke = ARTEN[art].haplotypen ?? [];
  const blockAllele: Record<'mutter' | 'vater', Record<LocusId, AllelId>> = { mutter: {}, vater: {} };
  for (const seite of ['mutter', 'vater'] as const) {
    for (const block of bloecke) {
      const gewichte = Object.fromEntries(block.haplotypen.map((h, i) => [String(i), h.anteil]));
      Object.assign(blockAllele[seite], block.haplotypen[Number(ziehe(gewichte, zufall))]!.allele);
    }
  }

  let genom: Genom = erzeugeGenom(geschlecht === 'weiblich' ? 'ZW' : 'ZZ', (locus, seite) => ({
    id: blockAllele[seite][locus.id] ?? ziehe(artFrequenzen(art, locus), zufall),
    herkunft,
  }), katalog);

  // Natürliche Auslese gegen reinerbige (bzw. hemizygote) Last-Träger.
  for (const locus of katalog.loci) {
    if (!locus.last) continue;
    const g = genotyp(genom, locus.id, katalog);
    if (!g.every((a) => a === locus.last!.allel) || !zufall.chance(EXPRESSIONS_PARAMETER.wildAuslese)) continue;
    const wildtyp = locus.allele.find((a) => a.id !== locus.last!.allel)!.id;
    const neu = g.length === 1 ? [wildtyp] : zufall.chance(0.5) ? [wildtyp, g[1]!] : [g[0]!, wildtyp];
    genom = setzeGenotyp(genom, locus.id, neu, herkunft, katalog);
  }
  return { genom, geschlecht, umgekehrt: false, musterSeed: Math.floor(zufall.zahl() * 2 ** 31) };
}

/**
 * Ein „typischer Vertreter“ einer Art: an jedem Locus reinerbig für das häufigste Allel
 * (bei gekoppelten Blöcken der häufigste Haplotyp). Deterministisch, ohne Zufall.
 */
export function erzeugeReferenztier(
  art: ArtId,
  optionen: { readonly id?: string; readonly geschlecht?: Geschlecht; readonly katalog?: Katalog } = {},
): Individuum {
  const katalog = optionen.katalog ?? GEN_KATALOG;
  const geschlecht = optionen.geschlecht ?? 'maennlich';
  const herkunft = optionen.id ?? `referenz:${art}`;
  const blockAllele: Record<LocusId, AllelId> = {};
  for (const block of ARTEN[art].haplotypen ?? []) {
    const besterHaplotyp = [...block.haplotypen].sort((a, b) => b.anteil - a.anteil)[0]!;
    Object.assign(blockAllele, besterHaplotyp.allele);
  }
  const genom = erzeugeGenom(geschlecht === 'weiblich' ? 'ZW' : 'ZZ', (locus) => ({
    id: blockAllele[locus.id] ?? haeufigstes(artFrequenzen(art, locus)),
    herkunft,
  }), katalog);
  return { genom, geschlecht, umgekehrt: false, musterSeed: 0 };
}

/**
 * Wie gut passt ein Genom zu den Arten? Je Locus mit artspezifischen Frequenzen zählt die
 * relative Häufigkeit der getragenen Allele in der Art (1 = häufigstes Allel). Last-Loci zählen nicht.
 * Ergebnis absteigend sortiert; Grundlage für „Rassereinheit“ und die grobe Artangabe.
 */
export function artZuordnung(genom: Genom, katalog: Katalog = GEN_KATALOG): { art: ArtId; uebereinstimmung: number }[] {
  const ergebnis = (Object.keys(ARTEN) as ArtId[]).map((art) => {
    let summe = 0;
    let anzahl = 0;
    for (const [locusId, f] of Object.entries(ARTEN[art].frequenzen)) {
      if (!katalog.nachId[locusId] || katalog.nachId[locusId].last) continue;
      const maximum = Math.max(...Object.values(f));
      for (const a of genotyp(genom, locusId, katalog)) {
        summe += (f[a] ?? 0) / maximum;
        anzahl++;
      }
    }
    return { art, uebereinstimmung: anzahl > 0 ? summe / anzahl : 0 };
  });
  return ergebnis.sort((a, b) => b.uebereinstimmung - a.uebereinstimmung);
}
