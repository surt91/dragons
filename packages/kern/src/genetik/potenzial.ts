import type { Bauplan } from '../aussehen.ts';
import { ARTEN } from '../daten/arten.ts';
import { ATTRIBUTE, BAUPLAN_EINFLUSS } from '../daten/attribute.ts';
import { ERBKRANKHEITEN } from '../daten/erbkrankheiten.ts';
import { EXPRESSIONS_PARAMETER, type ExpressionsParameter } from '../daten/parameter.ts';
import {
  type Ausdruck, type Gesundheitsbefund, ausgepraegteIds, bestimmeBauplan, bestimmeErkrankungen,
  locusAusdruck, mischerbigkeit, werteLociAus,
} from './ausdruck.ts';
import { type ElementAuspraegung, elementAuspraegung } from './element.ts';
import { dominanzRang } from './erbgang.ts';
import { GEN_KATALOG, type Katalog } from './katalog.ts';
import type { AllelId, AttributId, Gengruppe, Genom, LocusId, Wirkung, WirkungsZiel } from './typen.ts';

export type Potenzial = Readonly<Record<AttributId, number>>;

/** Genetische Anlagen eines Tieres – alles, was nicht Aussehen ist. */
export interface Anlagen {
  /** Potenzial (genetische Obergrenze) bzw. Anlage aller Attribute, 0–100, ganzzahlig. */
  readonly potenzial: Potenzial;
  /** Wahrscheinlichkeit (0–1), dass das eigene Ei schlüpft, soweit sie vom eigenen Genom abhängt. */
  readonly schlupfchance: number;
  readonly bauplan: Bauplan;
  readonly element: ElementAuspraegung;
  readonly gesundheit: Gesundheitsbefund;
  /** Reinerbig belastete Last-Loci. */
  readonly lastLoci: readonly LocusId[];
  /** Anteil mischerbiger Loci (0–1). */
  readonly mischerbigkeit: number;
  /** Stärke des Heterosis-Effekts (0–1). */
  readonly heterosis: number;
}

/** Potenzial aller Attribute (0–100). Klar getrennt von der späteren Ausprägung durch Aufzucht. */
export function berechnePotenzial(genom: Genom, katalog: Katalog = GEN_KATALOG): Potenzial {
  return berechneAnlagen(werteLociAus(genom, katalog)).potenzial;
}

export function berechneAnlagen(ausdruck: Ausdruck, p: ExpressionsParameter = EXPRESSIONS_PARAMETER): Anlagen {
  const roh = Object.fromEntries(ATTRIBUTE.map((a) => [a.id, a.basis])) as Record<AttributId, number>;
  let schlupf = p.schlupfBasis;
  const wirke = (w: Wirkung, faktor = 1) => {
    for (const [ziel, wert] of Object.entries(w) as [WirkungsZiel, number][]) {
      if (ziel === 'schlupfchance') schlupf += wert * faktor;
      else roh[ziel] += wert * faktor;
    }
  };

  // Polygene (additive) Loci und Allelwirkungen diskreter/kontinuierlicher Loci.
  for (const a of Object.values(ausdruck)) {
    if (a.maskiert) continue;
    if (a.locus.art === 'additiv') {
      for (const [attribut, je] of Object.entries(a.locus.wirkung ?? {}) as [AttributId, number][]) roh[attribut] += a.summe * je;
      continue;
    }
    const mitWirkung = a.ausgepraegt.filter((d) => d.wirkung);
    if (mitWirkung.length === 0) continue;
    const s = a.locus.skaliertMit;
    const faktor = s ? (locusAusdruck(ausdruck, s.locus).werte[s.wert] ?? 1) : 1;
    for (const d of mitWirkung) wirke(d.wirkung!, faktor / a.ausgepraegt.length);
  }

  const bauplan = bestimmeBauplan(ausdruck);
  wirke(BAUPLAN_EINFLUSS[bauplan]);

  // Elementdrüse: verstärkt bzw. schwächt den Odem.
  const druese = locusAusdruck(ausdruck, 'GLAND').werte.druese ?? 1;
  roh.odemKraft *= druese;
  roh.odemReichweite *= 0.5 + 0.5 * druese;

  // Heterosis – bewusst nur auf Konstitution, Fruchtbarkeit und Schlupfchance.
  const mischerbig = mischerbigkeit(ausdruck);
  const heterosis = Math.min(1, Math.max(0, (mischerbig - p.heterosisAb) / (p.heterosisVoll - p.heterosisAb)));
  roh.konstitution += p.heterosisBonus.konstitution * heterosis;
  roh.fruchtbarkeit += p.heterosisBonus.fruchtbarkeit * heterosis;
  schlupf += p.heterosisBonus.schlupfchance * heterosis;

  // Last-Loci: rezessive Kleinwirkungen, nur reinerbig bzw. hemizygot.
  const lastLoci: LocusId[] = [];
  for (const a of Object.values(ausdruck)) {
    const last = a.locus.last;
    if (!last || !a.allele.every((x) => x.id === last.allel)) continue;
    lastLoci.push(a.locus.id);
    wirke(last.wirkung);
  }

  // Erbkrankheiten.
  const gesundheit = bestimmeErkrankungen(ausdruck);
  for (const e of gesundheit.erkrankungen) {
    const def = ERBKRANKHEITEN.find((k) => k.id === e.id)!;
    wirke(def.wirkung, e.schwere);
    for (const [attribut, f] of Object.entries(def.faktoren ?? {}) as [AttributId, number][]) {
      roh[attribut] *= 1 - (1 - f) * e.schwere;
    }
  }

  const element = elementAuspraegung(locusAusdruck(ausdruck, 'ELEM').allele.map((x) => x.id));
  roh.seltenheit += seltenheitsPunkte(ausdruck, element);

  const potenzial = Object.fromEntries(
    Object.entries(roh).map(([id, wert]) => [id, Math.round(Math.min(100, Math.max(0, wert)))]),
  ) as Record<AttributId, number>;
  return {
    potenzial,
    schlupfchance: Math.min(0.99, Math.max(0.02, schlupf)),
    bauplan,
    element,
    gesundheit,
    lastLoci,
    mischerbigkeit: mischerbig,
    heterosis,
  };
}

/**
 * Polygene Merkmale als Summe je Strang (mütterlich/väterlich), wie sie das Kraftlabor anzeigt:
 * Beitrag aller additiven Loci zu einem Attribut, getrennt nach Herkunftsstrang.
 */
export function strangSummen(genom: Genom, attribut: AttributId, katalog: Katalog = GEN_KATALOG): { mutter: number; vater: number } {
  const ausdruck = werteLociAus(genom, katalog);
  let mutter = 0;
  let vater = 0;
  for (const a of Object.values(ausdruck)) {
    const je = a.locus.art === 'additiv' ? a.locus.wirkung?.[attribut] : undefined;
    if (!je) continue;
    const wert = (id: AllelId) => (katalog.allele[a.locus.id]![id]!.wert ?? 0) * je;
    if (a.allele.length === 1) {
      vater += 2 * wert(a.allele[0]!.id);
    } else {
      mutter += wert(a.allele[0]!.id);
      vater += wert(a.allele[1]!.id);
    }
  }
  return { mutter, vater };
}

// ---------------------------------------------------------------- Seltenheit

const SICHTBARE_GRUPPEN: ReadonlySet<Gengruppe> = new Set(['bauplan', 'kopf', 'farbe', 'muster']);

/** Höchste Allelfrequenz über alle Wildpopulationen (Arten und Standard). */
const WILDE_HAEUFIGKEIT: Readonly<Record<LocusId, Readonly<Record<AllelId, number>>>> = (() => {
  const h: Record<LocusId, Record<AllelId, number>> = {};
  const merke = (locus: LocusId, allel: AllelId, f: number) => {
    const l = (h[locus] ??= {});
    l[allel] = Math.max(l[allel] ?? 0, f);
  };
  for (const locus of GEN_KATALOG.loci) for (const [a, f] of Object.entries(locus.standard ?? {})) merke(locus.id, a, f);
  for (const art of Object.values(ARTEN)) {
    for (const [locus, f] of Object.entries(art.frequenzen)) for (const [a, x] of Object.entries(f)) merke(locus, a, x);
    for (const block of art.haplotypen ?? []) {
      for (const locus of block.loci) {
        const summen: Record<AllelId, number> = {};
        for (const hap of block.haplotypen) {
          const a = hap.allele[locus];
          if (a) summen[a] = (summen[a] ?? 0) + hap.anteil;
        }
        for (const [a, f] of Object.entries(summen)) merke(locus, a, f);
      }
    }
  }
  return h;
})();

/** Seltenheit aus der Häufigkeit der sichtbar ausgeprägten Allele, Mutationen, Atavismen und Hybrid-Elementen. */
function seltenheitsPunkte(ausdruck: Ausdruck, element: ElementAuspraegung): number {
  let punkte = element.fixiert ? 25 : element.hybrid ? 10 : 0;
  for (const a of Object.values(ausdruck)) {
    if (a.maskiert) continue;
    const hoechsteDominanz = Math.max(...a.locus.allele.map((d) => dominanzRang(a.locus, d)));
    for (const id of ausgepraegteIds(a)) {
      const def = a.ausgepraegt.find((d) => d.id === id)!;
      if (def.entstehung === 'mutation') { punkte += 40; continue; }
      if (!SICHTBARE_GRUPPEN.has(a.locus.gruppe) || def.defekt || def.entstehung === 'hybrid') continue;
      if (def.entstehung === 'atavismus') { punkte += 30; continue; }
      const f = WILDE_HAEUFIGKEIT[a.locus.id]?.[id] ?? 0;
      const rezessiv = a.locus.art === 'mendel' && dominanzRang(a.locus, def) < hoechsteDominanz;
      const haeufigkeit = rezessiv ? f * f : f;
      punkte += haeufigkeit < 0.001 ? 20 : haeufigkeit < 0.01 ? 10 : haeufigkeit < 0.05 ? 4 : 0;
    }
  }
  return punkte;
}
