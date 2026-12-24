import { describe, expect, it } from 'vitest';
import { type BekannterGenotyp, fuenfStufen, neuesSpiel, zuchtbuch } from '@drachen/kern';
import { fensterAusText } from '../src/lib/fenster.ts';
import { genVergleich, hoeher, vergleichbare, vergleichsVorschlag } from '../src/lib/vergleich.ts';

const exakt = (wert: number) => ({ art: 'exakt', wert }) as const;
const spanne = (von: number, bis: number) => ({ art: 'spanne', von, bis }) as const;

describe('Vergleich zweier Drachen', () => {
  it('nennt nur den sicher höheren Wert', () => {
    expect(hoeher(exakt(60), exakt(57))).toBe('links');
    expect(hoeher(exakt(57), exakt(57))).toBeNull();
    expect(hoeher(spanne(40, 50), spanne(51, 60))).toBe('rechts');
    expect(hoeher(spanne(40, 52), spanne(51, 60))).toBeNull();
    expect(hoeher(fuenfStufen(90), fuenfStufen(10))).toBe('links');
  });

  it('vergleicht Stufen mit Zahlen nur in Stufen', () => {
    expect(hoeher(fuenfStufen(70), exakt(70))).toBeNull();
    expect(hoeher(fuenfStufen(10), exakt(95))).toBe('rechts');
    expect(hoeher(spanne(5, 95), fuenfStufen(50))).toBeNull();
  });

  it('Gene: gleich nur, wenn beide bekannt sind; die Reihenfolge der Allele zählt nicht', () => {
    const g = (...allele: string[]): BekannterGenotyp => ({ allele, quelle: 'geraet', sicherheit: 1, grund: '', auspraegung: null, auspraegungArt: null });
    const zeilen = genVergleich({ A: g('x', 'y'), B: g('x', 'x') }, { A: g('y', 'x'), C: g('z') });
    expect(zeilen.map((z) => [z.locus, z.gleich])).toEqual([['A', true], ['B', false], ['C', false]]);
    expect(zeilen[1]!.rechts).toBeNull();
  });

  it('Auswahl und Vorschlag: lebende Tiere, nie dasselbe', () => {
    const linie = zuchtbuch(neuesSpiel(4));
    const tiere = vergleichbare(linie).flatMap((x) => x.tiere);
    expect(tiere.length).toBe(linie.filter((e) => e.lebt).length);
    expect(vergleichsVorschlag(tiere, tiere[0]!.id)).not.toBe(tiere[0]!.id);
    expect(vergleichsVorschlag([tiere[0]!], tiere[0]!.id)).toBeUndefined();
  });

  it('öffnet sich aus der Adresse', () => {
    const s = neuesSpiel(4);
    expect(fensterAusText('vergleich:D1:D3', s)).toEqual({ art: 'vergleich', drachenId: 'D1', mit: 'D3' });
    expect(fensterAusText('vergleich', s)).toBeNull();
  });
});
