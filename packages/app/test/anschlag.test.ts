import { describe, expect, it } from 'vitest';
import {
  DISZIPLINEN, RENNKLASSE_REIHENFOLGE, type Spielstand, anschlagbrett, erzeugeGruender, erzeugeZufall, festtageImJahr,
  erfahrungsStufe, neuesSpiel, pruefeStart, rennGewichte, waehleVorhaben, weiter,
} from '@drachen/kern';
import { klassenName, klassenText, plakatGrund, plakatVeranstaltung, plakate, startText } from '../src/lib/anschlag.ts';
import { briefAbsaetze, rolleText, wirkungText } from '../src/fenster/hilfen.ts';
import { disziplinListe, erfahrungText, festtagText, imDisziplin, trainingText } from '../src/lib/disziplinen.ts';

/** Ein Gründer wird zum Lindwurm (Erbgut eines Wild-Lindwurms): Er fliegt nicht und läuft im Bodenrennen. */
function alsLindwurm(s: Spielstand, id: string): Spielstand {
  const lw = erzeugeGruender('lindwurm', erzeugeZufall(7), { id, geschlecht: s.drachen[id]!.geschlecht });
  return { ...s, drachen: { ...s.drachen, [id]: { ...s.drachen[id]!, genom: lw.genom, musterSeed: lw.musterSeed, artanteile: { lindwurm: 1 } } } };
}

/** Mischling im Stall: einer der Gründer mit halben Artanteilen (nur für die Anzeige). */
function mitMischling(s: Spielstand, id: string): Spielstand {
  return { ...s, drachen: { ...s.drachen, [id]: { ...s.drachen[id]!, artanteile: { funkendrache: 0.5, glutdrache: 0.5 } } } };
}

describe('Anschlagbrett: Plakate je Liga', () => {
  it('an jedem Festtag eine einheitliche Schau je Liga für alle Arten und Mischlinge (ADR 0037)', () => {
    const s = weiter(waehleVorhaben(neuesSpiel(21), 'wanderzeit')).stand;
    const brett = anschlagbrett(s);
    expect(brett.heute).toBe(true);
    const dorf = plakate(brett, 'dorf');
    expect(dorf.map((p) => [p.disziplin, p.klassen, p.eintraege.length])).toEqual([['schau', false, 1], ['rennen', true, RENNKLASSE_REIHENFOLGE.length], ['zielschiessen', false, 1], ['kampf', false, 1]]);
    expect(plakate(brett)).toHaveLength(12);
    expect(klassenText(dorf[0]!)).toBe('');
    expect(startText(dorf[0]!.eintraege[0]!.veranstaltung)).toBe('Startet in der Schau.');
    const gruender = Object.values(s.drachen).filter((d) => d.herkunft === 'start');
    for (const d of gruender) {
      const v = plakatVeranstaltung(s, brett, dorf[0]!, d.id)!;
      expect(v.id).toBe(`${brett.festtag.id}-dorf-schau`);
      expect(plakatGrund(s, brett, dorf[0]!, d.id)).toBeNull();
      expect(pruefeStart(s, v.id, d.id)).toBeNull();
    }
    // Auch Mischlinge starten an jedem Festtag in der Schau.
    const m = mitMischling(s, gruender[0]!.id);
    const bm = anschlagbrett(m);
    expect(plakatGrund(m, bm, plakate(bm, 'dorf')[0]!, gruender[0]!.id)).toBeNull();
    expect(plakatGrund(m, bm, plakate(bm, 'dorf')[1]!, gruender[0]!.id)).toBeNull();
    const f2 = festtageImJahr(1)[1]!;
    const s2: Spielstand = { ...waehleVorhaben(neuesSpiel(22), 'wanderzeit'), woche: f2.woche };
    const b2 = anschlagbrett(s2);
    expect(plakate(b2, 'dorf')[0]!.eintraege).toHaveLength(1);
  });
});

describe('Anschlagbrett: Flug- und Bodenrennen auf einem Plakat (ADR 0017)', () => {
  it('ein Lindwurm wird im Bodenrennen genannt, ein Funkendrache im Flugrennen; das Plakat nennt beide Rennklassen', () => {
    const s0 = weiter(waehleVorhaben(neuesSpiel(21), 'wanderzeit')).stand;
    const [funke, lindwurm] = Object.values(s0.drachen).filter((d) => d.herkunft === 'start').map((d) => d.id);
    const s = alsLindwurm(s0, lindwurm!);
    const brett = anschlagbrett(s);
    const rennen = plakate(brett, 'dorf').find((p) => p.disziplin === 'rennen')!;
    expect(rennen.eintraege.map((e) => e.veranstaltung.rennklasse)).toEqual([...RENNKLASSE_REIHENFOLGE]);
    expect(klassenText(rennen)).toBe('Flugrennen und Bodenrennen');
    const vf = plakatVeranstaltung(s, brett, rennen, funke)!;
    const vl = plakatVeranstaltung(s, brett, rennen, lindwurm)!;
    expect([vf.rennklasse, vl.rennklasse]).toEqual(['flug', 'boden']);
    expect(startText(vl)).toBe('Startet im Bodenrennen.');
    expect(klassenName(vf)).toBe('Flugrennen');
    expect(plakatGrund(s, brett, rennen, lindwurm)).toBeNull();
    expect(pruefeStart(s, vf.id, lindwurm!)).toMatch(/Bodenrennen/);
    // Am Boden zählen andere Werte als in der Luft
    expect(rennGewichte(vl)).not.toEqual(rennGewichte(vf));
  });
});

describe('Briefe: Absätze und Zeilen', () => {
  it('der Briefschluss bleibt auf zwei Zeilen', () => {
    const a = briefAbsaetze('Liebe Züchterin,\n\nes ist geschlüpft!\n\nHerzliche Grüße aus Heiligenbronn\nPfarrer Anselm');
    expect(a).toHaveLength(3);
    expect(a[2]).toEqual({ art: 'absatz', text: 'Herzliche Grüße aus Heiligenbronn\nPfarrer Anselm', zeilen: ['Herzliche Grüße aus Heiligenbronn', 'Pfarrer Anselm'] });
  });
});

describe('Disziplinen: Texte je Disziplin (ADR 0018)', () => {
  it('Zielschießen auf dem Plakat: keine Klassen, Start im Zielschießen; Festtag und Erfahrung nennen alle Disziplinen', () => {
    const s = weiter(waehleVorhaben(neuesSpiel(21), 'wanderzeit')).stand;
    const brett = anschlagbrett(s);
    const ziel = plakate(brett, 'dorf').find((p) => p.disziplin === 'zielschiessen')!;
    expect(ziel.eintraege[0]!.veranstaltung.zielbahn).toBe(brett.festtag.zielbahn);
    expect(klassenText(ziel)).toBe('');
    expect(startText(ziel.eintraege[0]!.veranstaltung)).toBe('Startet im Zielschießen.');
    expect(festtagText(brett.festtag)).toMatch(/^Schau, Rennen \S+, Schießen auf \S+, Kampf(liga|turnier)$/);
    // Stufen statt Zahlen (B6): stärkste zuerst, Neulinge fallen weg
    const st = (e: number) => erfahrungsStufe(e).name.toLowerCase();
    expect(erfahrungText({ schau: 0, rennen: 12, zielschiessen: 30, kampf: 80 })).toBe(`Kampf ${st(80)}, Zielschießen ${st(30)}, Rennen ${st(12)}`);
    expect(erfahrungText({ schau: 0, rennen: 0, zielschiessen: 0, kampf: 0 })).toBe(`überall ${erfahrungsStufe(0).name}`);
    expect(imDisziplin('schau')).toBe('in der Schau');
    expect(imDisziplin('zielschiessen')).toBe('im Zielschießen');
    expect(disziplinListe(DISZIPLINEN)).toBe('Schau, Rennen, Zielschießen und Kampf');
    expect(trainingText('zielschiessen')).toMatch(/Präzision/);
    expect(rolleText({ rolle: 'coach', disziplin: 'zielschiessen', stufe: 3 })).toBe('Coach im Zielschießen');
    expect(wirkungText({ rolle: 'coach', disziplin: 'alle', stufe: 1 })).toMatch(/Schau, Rennen, Zielschießen und Kampf/);
  });
});

describe('Anschlagbrett: Kampfturnier zur Kampfmeisterschaft', () => {
  it('das Kampf-Plakat der Kampfmeisterschaft kündigt das Kampfturnier und den Erstrundengegner an', () => {
    const f11 = festtageImJahr(1).find((f) => f.veranstaltungen.some((v) => v.modus === 'turnier'))!;
    const s0 = waehleVorhaben(neuesSpiel(23), 'wanderzeit');
    const s: Spielstand = { ...s0, woche: f11.woche };
    const brett = anschlagbrett(s);
    const kampf = plakate(brett, 'dorf').find((p) => p.disziplin === 'kampf')!;
    expect(kampf.eintraege).toHaveLength(1);
    expect(kampf.eintraege[0]!.veranstaltung.modus).toBe('turnier');
    expect(kampf.eintraege[0]!.kampf?.modus).toBe('turnier');
    expect(festtagText(f11)).toContain('Kampfturnier (K. o.)');
    if (kampf.eintraege[0]!.kampf?.modus === 'turnier') {
      expect(kampf.eintraege[0]!.kampf.teilnehmer).toHaveLength(8);
      expect(kampf.eintraege[0]!.kampf.erstgegner.gestuet).toBeTruthy();
    }
  });
});
