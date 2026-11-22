import { describe, expect, it } from 'vitest';
import {
  type Genom, SCHWIERIGKEITEN, SCHWIERIGKEIT_REIHENFOLGE, auspraegungImTier, erzeugeGruender, erzeugeZufall, fuenfStufen, genotyp, neuesSpiel,
} from '@drachen/kern';
import { gradSpielSatz } from '../src/lib/gruendung.ts';
import { genZusatz } from '../src/lib/katalog.ts';
import {
  ART_GENITIV, alterText, anzahl, datumText, deckungText, groessenFaktor, wertMitte, wertText, zertifikatText,
} from '../src/lib/texte.ts';
import { anzahl as hilfenAnzahl } from '../src/raeume/hilfen.ts';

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
    expect(anzahl(0, 'Ei', 'Eier')).toBe('0 Eier');
    expect(anzahl(1, 'Ei', 'Eier')).toBe('1 Ei');
    expect(anzahl(2, 'Ei', 'Eier')).toBe('2 Eier');
    expect(anzahl(1000, 'Tag', 'Tage')).toBe('1.000 Tage');
    expect(hilfenAnzahl).toBe(anzahl);
  });

  it('Zertifikate lesbar, Jungtiere kleiner', () => {
    expect(zertifikatText({ typ: 'reinerbig', locus: 'ALB', allel: 'A' })).toMatch(/^reinerbig .+: .+/);
    const s = neuesSpiel(4);
    const d = Object.values(s.drachen)[0]!;
    expect(groessenFaktor(d, s.woche)).toBeCloseTo(d.endgroesse, 6);
    expect(groessenFaktor({ ...d, geschluepft: s.woche }, s.woche)).toBeCloseTo(0.35 * d.endgroesse, 6);
  });
});

describe('Gene: verdeckte Anlagen und Zwischenformen (Lindwurm, ADR 0017)', () => {
  /** Bekannter Genotyp, wie der Kern ihn liefert (Ausprägung samt Art: offen, verdeckt, Zwischenform). */
  const bekannt = (genom: Genom, locus: string, allele = genotyp(genom, locus)) => ({ allele, ...auspraegungImTier(genom, locus, allele) });

  it('beim Lindwurm heißen Flügelform und Spannweite „verdeckt: …“, die Flügelanlage ohne Zusatz; Stummelflügel bei W/w', () => {
    const lw = erzeugeGruender('lindwurm', erzeugeZufall(3), { id: 'lw' });
    const form = genZusatz('WSHAPE', bekannt(lw.genom, 'WSHAPE'));
    expect(form?.text).toMatch(/^verdeckt: .*flügel/);
    expect(form?.info).toBe('verdeckteAnlage');
    expect(genZusatz('WING', bekannt(lw.genom, 'WING'))).toBeNull();
    const funke = erzeugeGruender('funkendrache', erzeugeZufall(3), { id: 'f' });
    expect(genZusatz('WING', bekannt(funke.genom, 'WING', ['W', 'w']))).toEqual({ text: 'Stummelflügel', info: 'stummelfluegel' });
    expect(genZusatz('WSHAPE', bekannt(funke.genom, 'WSHAPE'))).toBeNull();
    expect(genZusatz('WING', bekannt(funke.genom, 'WING'))).toBeNull();
  });

  it('Genitiv der Arten', () => {
    expect(ART_GENITIV.lindwurm).toBe('Lindwurms');
    expect(ART_GENITIV.funkendrache).toBe('Funkendrachen');
  });
});

describe('Voreinstellung der Gründung (ADR 0031)', () => {
  it('sagt aus den Daten, was der Grad im laufenden Spiel verstellt', () => {
    for (const g of SCHWIERIGKEIT_REIHENFOLGE) {
      const satz = gradSpielSatz(g);
      expect(satz.split(/\s+/).length, satz).toBeLessThanOrEqual(12);
      const verstellt = Object.values(SCHWIERIGKEITEN[g]).some((f) => f !== 1);
      expect(satz.includes('%'), `${g}: ${satz}`).toBe(verstellt);
    }
    expect(gradSpielSatz('schwer')).toBe('Im Spiel: Startgold −25 %, Preise +10 %, Gegner +5 %.');
  });
});
