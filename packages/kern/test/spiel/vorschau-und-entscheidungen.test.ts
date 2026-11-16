import { describe, expect, it } from 'vitest';
import {
  type Spielstand, Spielfehler, kaufeGeraet, nachwuchsVorschau, neuesSpiel, offeneEntscheidungen, setzeGenotyp,
  stallDrachen, verpaareDrachen,
} from '../../src/index.ts';
import { aendereDrache, fuegeTierHinzu, leeresGestuet, reich, wochen, mitLabor } from './hilfen.ts';

function paar(seed = 1): { s: Spielstand; w: string; m: string } {
  let s = mitLabor(reich(leeresGestuet(seed)));
  const w = fuegeTierHinzu(s, { art: 'funkendrache', geschlecht: 'weiblich', genotypen: { HUE: ['bernstein', 'zitrin'], ALB: ['A', 'a'] } });
  const m = fuegeTierHinzu(w.stand, { art: 'funkendrache', geschlecht: 'maennlich', genotypen: { HUE: ['bernstein', 'zitrin'], ALB: ['A', 'a'] } });
  s = m.stand;
  return { s, w: w.id, m: m.id };
}

describe('Nachwuchs-Vorschau (Erbfolge-Abakus)', () => {
  it('nur mit Abakus; deterministisch, ohne den Zufallszustand zu verbrauchen; unbekannte Bereiche gekennzeichnet', () => {
    const { s, w, m } = paar();
    expect(() => nachwuchsVorschau(s, w, m)).toThrow(Spielfehler);
    const t = kaufeGeraet(s, 'erbfolgeAbakus');
    const v = nachwuchsVorschau(t, w, m);
    expect(v.kinder).toHaveLength(4);
    expect(nachwuchsVorschau(t, w, m)).toEqual(v);
    expect(t.zufall).toEqual(s.zufall);
    // Ohne Pigmentprisma ist der Grundton unbekannt: Farbe mit Fragezeichen, kein HUE in den Ausprägungen.
    expect(v.unbekannt).toContain('farbe');
    expect(v.bekannteLoci).not.toContain('HUE');
    for (const k of v.kinder) expect(k.auspraegungen).not.toHaveProperty('HUE');
    expect(v.grundlage).toBe('funkendrache');
  });

  it('zieht aus den bekannten Genen beider Eltern; Verdecktes sickert nicht durch', () => {
    const { s: s0, w, m } = paar(2);
    const s = kaufeGeraet(kaufeGeraet(s0, 'erbfolgeAbakus'), 'pigmentprisma');
    const v = nachwuchsVorschau(s, w, m, 12);
    expect(v.bekannteLoci).toContain('HUE');
    expect(v.unbekannt).not.toContain('farbe');
    const toene = new Set(v.kinder.map((k) => k.auspraegungen.HUE));
    // Albino-Kinder (beide Eltern tragen a) zeigen den Grundton nicht: „verdeckt: …“.
    for (const t of toene) expect(['Bernstein', 'Zitrin', 'zwischen Bernstein und Zitrin']).toContain(t!.replace(/^verdeckt: /, ''));
    expect(toene.size).toBeGreaterThan(1);
    // Unterscheiden sich die Eltern nur in unbekannten Genen, sind die Bilder gleich.
    const anders = { ...s, drachen: { ...s.drachen, [w]: { ...s.drachen[w]!, genom: setzeGenotyp(s.drachen[w]!.genom, 'PSCALE', ['riesig', 'riesig']) } } };
    expect(nachwuchsVorschau(anders, w, m, 12)).toEqual(v);
  });
});

describe('Offene Entscheidungen (für „Weiter bis zum nächsten Halt“)', () => {
  it('unbenannter Schlüpfling, gelagerte Eier mit Frist, legebereites Weibchen mit Partner', () => {
    let s = neuesSpiel(3);
    expect(offeneEntscheidungen(s).map((e) => e.art)).not.toContain('namenGeben');
    s = wochen(s, 2);
    const kind = stallDrachen(s).find((d) => !d.benannt)!;
    expect(offeneEntscheidungen(s)).toContainEqual(expect.objectContaining({ art: 'namenGeben', bezug: kind.id }));
    // Legepause der Mutter bis Woche 12: erst dann ist sie legebereit.
    const w = stallDrachen(s).find((d) => d.herkunft === 'start' && d.geschlecht === 'weiblich')!.id;
    const mann = stallDrachen(s).find((d) => d.herkunft === 'start' && d.geschlecht === 'maennlich')!.id;
    expect(offeneEntscheidungen(s).some((e) => e.art === 'verpaarung')).toBe(false);
    s = { ...s, woche: 12 };
    expect(offeneEntscheidungen(s)).toContainEqual(expect.objectContaining({ art: 'verpaarung', bezug: w }));
    // Ein Gelege: Eier warten mit Frist; in der letzten Woche dringend und zuerst.
    for (let i = 0; i < 50 && Object.values(s.eier).every((e) => e.zustand !== 'gelagert'); i++) {
      s = aendereDrache(s, w, { letzteVerpaarung: null, letztesGelege: null });
      s = verpaareDrachen(s, w, mann).stand;
    }
    const eier = offeneEntscheidungen(s).filter((e) => e.art === 'eiLagert');
    expect(eier.length).toBeGreaterThan(0);
    expect(eier[0]).toMatchObject({ frist: s.woche + 1, dringend: false });
    const spaeter = offeneEntscheidungen({ ...s, woche: s.woche + 1 });
    expect(spaeter[0]).toMatchObject({ art: 'eiLagert', dringend: true });
    expect(offeneEntscheidungen(s).some((e) => e.art === 'verpaarung' && e.bezug === w)).toBe(false);
  });
});
