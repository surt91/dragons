import { describe, expect, it } from 'vitest';
import {
  ARTEN, type ArtId, type AttributId, GEN_KATALOG, LOCI, artFrequenzen, erzeugeKatalog, pruefeFrequenzen,
} from '../src/index.ts';

const LEISTUNG: AttributId[] = [
  'staerke', 'masse', 'panzerung', 'ausdauer', 'geschwindigkeit', 'wendigkeit', 'odemKraft', 'odemReichweite', 'praezision',
];

describe('Gen-Katalog', () => {
  it('umfasst 40–60 Loci, davon 10–15 verdeckte Last-Loci, auf Autosomen und Z', () => {
    expect(LOCI.length).toBeGreaterThanOrEqual(40);
    expect(LOCI.length).toBeLessThanOrEqual(60);
    const last = LOCI.filter((l) => l.last);
    expect(last.length).toBeGreaterThanOrEqual(10);
    expect(last.length).toBeLessThanOrEqual(15);
    expect(last.every((l) => l.verdeckt)).toBe(true);
    expect(GEN_KATALOG.zLoci.map((l) => l.id)).toContain('IRI');
    expect(GEN_KATALOG.autosomenLoci.every((c) => c.length > 0)).toBe(true);
  });

  it('jedes Leistungsattribut hat genau ein Hauptgen und zwei Modifikatoren', () => {
    for (const attribut of LEISTUNG) {
      const loci = LOCI.filter((l) => l.art === 'additiv' && (l.wirkung?.[attribut] ?? 0) !== 0);
      const haupt = loci.filter((l) => l.name.includes('Hauptgen'));
      expect(haupt, attribut).toHaveLength(1);
      expect(loci.length - haupt.length, attribut).toBe(2);
    }
  });

  it('enthält Kopplung (Feuerdrüse neben Jähzorn) und Pleiotropie (breiter Brustkorb)', () => {
    const druese = GEN_KATALOG.nachId.GLAND!;
    const jaehzorn = GEN_KATALOG.nachId.AGGR!;
    expect(druese.chromosom).toBe(jaehzorn.chromosom);
    expect(Math.abs(druese.position - jaehzorn.position)).toBeLessThanOrEqual(5);
    const brust = GEN_KATALOG.nachId.THORAX!.wirkung!;
    expect(brust.odemKraft).toBeGreaterThan(0);
    expect(brust.wendigkeit).toBeLessThan(0);
  });

  it('Epistasie: w/w verdeckt die Flügelform-Gene', () => {
    for (const id of ['WSHAPE', 'WSPAN', 'WKRUEM']) expect(GEN_KATALOG.nachId[id]!.epistasie).toEqual({ locus: 'WING', allel: 'w' });
  });

  it('jede Art hat für jeden Locus gültige Allelfrequenzen', () => {
    for (const art of Object.keys(ARTEN) as ArtId[]) {
      const blockLoci = new Set((ARTEN[art].haplotypen ?? []).flatMap((b) => b.loci));
      for (const locus of LOCI) {
        if (blockLoci.has(locus.id)) continue;
        const fehler: string[] = [];
        pruefeFrequenzen(artFrequenzen(art, locus), new Set(locus.allele.map((a) => a.id)), `${art}/${locus.id}`, fehler);
        expect(fehler).toEqual([]);
      }
      for (const block of ARTEN[art].haplotypen ?? []) {
        expect(block.haplotypen.reduce((s, h) => s + h.anteil, 0)).toBeCloseTo(1, 9);
        for (const h of block.haplotypen) for (const [l, a] of Object.entries(h.allele)) expect(GEN_KATALOG.allele[l]![a]).toBeDefined();
      }
    }
  });

  it('weist fehlerhafte Daten zurück', () => {
    const doppelt = [LOCI[0]!, LOCI[0]!];
    expect(() => erzeugeKatalog(doppelt, 10)).toThrow(/doppelte Locus-ID/);
    expect(() => erzeugeKatalog([{ ...LOCI[0]!, position: 140 }], 10)).toThrow(/Position/);
    expect(() => erzeugeKatalog([{ ...LOCI[0]!, chromosom: 11 }], 10)).toThrow(/Chromosom/);
    expect(() => erzeugeKatalog([{ ...LOCI[0]!, standard: { vier: 0.5 } }], 10)).toThrow(/Frequenzen/);
  });
});
