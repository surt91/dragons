import { describe, expect, it } from 'vitest';
import { fuenfStufen, neuesSpiel } from '@drachen/kern';
import { alterText, datumText, deckungText, groessenFaktor, wertMitte, wertText, zertifikatText } from '../src/lib/texte.ts';

describe('Anzeigetexte', () => {
  it('Werte: fünf Stufen, Spanne, exakt', () => {
    expect(wertText(fuenfStufen(70))).toBe('stark');
    expect(wertText({ art: 'spanne', von: 40, bis: 50 })).toBe('40–50');
    expect(wertText({ art: 'exakt', wert: 57 })).toBe('57');
    expect(wertMitte({ art: 'spanne', von: 40, bis: 50 })).toBe(45);
  });

  it('Datum, Alter und Versorgung', () => {
    expect(datumText(0)).toBe('Jahr 1, Woche 1 · Frühling');
    expect(datumText(30)).toBe('Jahr 2, Woche 7 · Sommer');
    expect(alterText(1)).toBe('1 Woche');
    expect(alterText(30)).toBe('1 Jahr, 6 Wo.');
    expect(deckungText(0.5)).toBe('Mangel');
    expect(deckungText(1.1)).toBe('gut');
    expect(deckungText(2)).toBe('Überschuss');
  });

  it('Zertifikate lesbar, Jungtiere kleiner', () => {
    expect(zertifikatText({ typ: 'reinerbig', locus: 'ALB', allel: 'A' })).toMatch(/^reinerbig .+: .+/);
    const s = neuesSpiel(4);
    const d = Object.values(s.drachen)[0]!;
    expect(groessenFaktor(d, s.woche)).toBeCloseTo(d.endgroesse, 6);
    expect(groessenFaktor({ ...d, geschluepft: s.woche }, s.woche)).toBeCloseTo(0.35 * d.endgroesse, 6);
  });
});
