import { describe, expect, it } from 'vitest';
import {
  SPIEL_ARTEN, type Spielstand, anschlagbrett, bestaetigeZuwendung, festtageImJahr, neuesSpiel, pruefeStart, weiter,
} from '@drachen/kern';
import { klassenText, plakatGrund, plakatVeranstaltung, plakate } from '../src/lib/anschlag.ts';
import { briefAbsaetze } from '../src/fenster/hilfen.ts';

/** Mischling im Stall: einer der Gründer mit halben Artanteilen (nur für die Anzeige). */
function mitMischling(s: Spielstand, id: string): Spielstand {
  return { ...s, drachen: { ...s.drachen, [id]: { ...s.drachen[id]!, artanteile: { funkendrache: 0.5, glutdrache: 0.5 } } } };
}

describe('Anschlagbrett: Plakate je Liga', () => {
  it('an Artklassen-Festtagen fasst ein Plakat die Artklassen zusammen (eine je spielbarer Art); der Drache bestimmt seine Klasse', () => {
    const s = weiter(bestaetigeZuwendung(neuesSpiel(21))).stand;
    const brett = anschlagbrett(s);
    expect(brett.heute).toBe(true);
    expect(brett.festtag.klasse).toBe('art');
    const dorf = plakate(brett, 'dorf');
    expect(dorf.map((p) => [p.disziplin, p.artklassen, p.eintraege.length])).toEqual([['schau', true, SPIEL_ARTEN.length], ['rennen', false, 1]]);
    expect(dorf[0]!.eintraege.map((e) => e.veranstaltung.klasse)).toEqual([...SPIEL_ARTEN]);
    expect(plakate(brett)).toHaveLength(6);
    expect(klassenText(dorf[0]!)).toMatch(/^Artklassen: /);
    const gruender = Object.values(s.drachen).filter((d) => d.herkunft === 'start');
    for (const d of gruender) {
      const v = plakatVeranstaltung(s, brett, dorf[0]!, d.id)!;
      expect(v.klasse).toBe('funkendrache');
      expect(plakatGrund(s, brett, dorf[0]!, d.id)).toBeNull();
      expect(pruefeStart(s, v.id, d.id)).toBeNull();
    }
    // Ein Mischling hat an diesem Festtag keine Schau; der Grund sagt es.
    const m = mitMischling(s, gruender[0]!.id);
    const bm = anschlagbrett(m);
    expect(plakatVeranstaltung(m, bm, plakate(bm, 'dorf')[0]!, gruender[0]!.id)).toBeNull();
    expect(plakatGrund(m, bm, plakate(bm, 'dorf')[0]!, gruender[0]!.id)).toMatch(/Mischling/);
    expect(plakatGrund(m, bm, plakate(bm, 'dorf')[1]!, gruender[0]!.id)).toBeNull();
  });

  it('an Festtagen der offenen Klasse eine Schau je Liga, auch für Mischlinge', () => {
    const f = festtageImJahr(1).find((x) => x.klasse === 'offen')!;
    const s0 = bestaetigeZuwendung(neuesSpiel(22));
    const s: Spielstand = { ...s0, woche: f.woche };
    const brett = anschlagbrett(s);
    const dorf = plakate(brett, 'dorf');
    expect(dorf.map((p) => [p.disziplin, p.artklassen, p.eintraege.length])).toEqual([['schau', false, 1], ['rennen', false, 1]]);
    expect(klassenText(dorf[0]!)).toMatch(/offene Klasse/);
    const id = Object.keys(s.drachen)[0]!;
    const m = mitMischling(s, id);
    expect(plakatGrund(m, anschlagbrett(m), dorf[0]!, id)).toBeNull();
  });
});

describe('Briefe: Absätze und Zeilen', () => {
  it('der Briefschluss bleibt auf zwei Zeilen', () => {
    const a = briefAbsaetze('Liebe Züchterin,\n\nes ist geschlüpft!\n\nHerzliche Grüße aus Heiligenbronn\nPfarrer Anselm');
    expect(a).toHaveLength(3);
    expect(a[2]).toEqual({ art: 'absatz', text: 'Herzliche Grüße aus Heiligenbronn\nPfarrer Anselm', zeilen: ['Herzliche Grüße aus Heiligenbronn', 'Pfarrer Anselm'] });
  });
});
