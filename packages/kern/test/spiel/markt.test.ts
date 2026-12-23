import { describe, expect, it } from 'vitest';
import {
  MARKT, RUF, type Spielstand, angebotsInfo, marktwert, ausbauPreis, baueAus, belegteBoxen, eiPreis, erzeugeZufall, genotyp, kapazitaet,
  kaufeDrache, lebensphase, moeglicheZertifikate, neuesSpiel, phaenotypVon, qualitaet, rufFaktor, setzeGenotyp, sichtbareInfo,
  eigeneDrachen, pruefeKauf, pruefeVerkauf, pruefeVermittlung, verkaufeDrache, verkaufspreis, verkaufsRuf, vermittleDrache,
} from '../../src/index.ts';
import { erzeugeWildDrache } from '../../src/spiel/erzeugung.ts';
import { frischesAngebot } from '../../src/spiel/markt.ts';
import { aendereDrache, fuegeTierHinzu, leeresGestuet, reich, wochen } from './hilfen.ts';

describe('Händlerangebot', () => {
  it('Wildfänge ohne, Züchtertiere mit wahren Zertifikaten', () => {
    for (const seed of [1, 2, 3, 4]) {
      for (const a of neuesSpiel(seed).markt.angebot) {
        expect(a.preis).toBeGreaterThan(0);
        if (a.quelle === 'wildfang') expect(a.drache.zertifikate).toEqual([]);
        else expect(a.drache.zertifikate.length).toBeGreaterThan(0);
        const ph = phaenotypVon(a.drache);
        for (const z of a.drache.zertifikate) {
          if (z.typ === 'frei') {
            expect(ph.traeger).not.toContain(z.krankheit);
            expect(ph.erkrankungen.map((e) => e.id)).not.toContain(z.krankheit);
          } else expect(genotyp(a.drache.genom, z.locus)).toEqual([z.allel, z.allel]);
        }
        expect(moeglicheZertifikate(a.drache)).toEqual(expect.arrayContaining([...a.drache.zertifikate]));
      }
    }
  });

  it('vor dem Kauf sieht man nur Aussehen, grobe Art, Alter und Zertifikate', () => {
    const s = neuesSpiel(1);
    const info = angebotsInfo(s, s.markt.angebot[0]!.id);
    expect(info.aussehen.bauplan).toBeDefined();
    expect(info).not.toHaveProperty('genom');
    expect(info).not.toHaveProperty('drache');
    expect(Object.keys(info).sort()).toEqual(['alterWochen', 'art', 'aussehen', 'geschlecht', 'id', 'lebensphase', 'mischung', 'name', 'preis', 'quelle', 'zertifikate']);
  });

  it('wird alle drei Wochen aufgefrischt', () => {
    const s = neuesSpiel(2);
    const ids = s.markt.angebot.map((a) => a.id);
    expect(wochen(s, 2).markt.angebot.map((a) => a.id)).toEqual(ids);
    expect(wochen(s, 3).markt.angebot.map((a) => a.id)).not.toEqual(ids);
  });
});

describe('Kaufen und Verkaufen', () => {
  it('Kauf kostet Geld, braucht eine freie Box und trägt das Tier ein', () => {
    let s = reich(neuesSpiel(3));
    const a = s.markt.angebot[0]!;
    const nach = kaufeDrache(s, a.id);
    expect(nach.gestuet.geld).toBe(s.gestuet.geld - a.preis);
    expect(nach.drachen[a.drache.id]).toMatchObject({ status: 'stall', herkunft: 'markt' });
    expect(nach.drachen[a.drache.id]!.lebensbuch.at(-1)).toMatchObject({ art: 'ankunft', woche: s.woche });
    expect(nach.stammbaum[a.drache.id]).toEqual({ mutter: null, vater: null });
    expect(nach.markt.angebot.some((x) => x.id === a.id)).toBe(false);
    expect(() => kaufeDrache(nach, a.id)).toThrow(/gibt es nicht/);
    expect(() => kaufeDrache({ ...s, gestuet: { ...s.gestuet, geld: 0 } }, a.id)).toThrow(/fehlen/);
    // Holzstall voll: Paar + 1 Kauf = 3 Boxen
    s = nach;
    expect(belegteBoxen(s)).toBe(3);
    expect(() => kaufeDrache(s, s.markt.angebot[0]!.id)).toThrow(/Keine freie Box/);
    const preis = ausbauPreis(s, 'stall')!;
    const ausgebaut = baueAus(s, 'stall');
    expect(kapazitaet(ausgebaut, 'stall')).toBe(5);
    expect(ausgebaut.gestuet.geld).toBe(s.gestuet.geld - preis);
    expect(() => kaufeDrache(ausgebaut, ausgebaut.markt.angebot[0]!.id)).not.toThrow();
  });

  it('Marktsättigung drückt den Preis gleicher Arten und erholt sich mit der Zeit', () => {
    let s: Spielstand = leeresGestuet(4);
    const ids: string[] = [];
    for (let i = 0; i < 4; i++) {
      const r = fuegeTierHinzu(s, { art: 'glutdrache', geschlecht: 'weiblich', entwicklung: 0.7 });
      s = r.stand;
      ids.push(r.id);
    }
    const preis1 = verkaufspreis(s, ids[1]!);
    const v = verkaufeDrache(s, ids[0]!);
    s = v.stand;
    expect(s.gestuet.geld).toBe(leeresGestuet(4).gestuet.geld + v.erloes);
    expect(s.drachen[ids[0]!]!.status).toBe('verkauft');
    expect(s.drachen[ids[0]!]!.lebensbuch.at(-1)).toMatchObject({ art: 'abgabe' });
    expect(verkaufspreis(s, ids[1]!)).toBeLessThan(preis1);
    s = verkaufeDrache(s, ids[1]!).stand;
    const gesaettigt = verkaufspreis(s, ids[2]!);
    expect(verkaufspreis(wochen(s, 6), ids[2]!)).toBeGreaterThan(gesaettigt * 0.98);
    expect(s.markt.saettigung.glutdrache).toBeCloseTo(0.2, 6);
    expect(wochen(s, 5).markt.saettigung.glutdrache).toBeCloseTo(0.1, 6);
    // Verkaufte Tiere bleiben im Zuchtbuch.
    expect(sichtbareInfo(s, ids[0]!).status).toBe('verkauft');
    expect(() => verkaufeDrache(s, ids[0]!)).toThrow(/nicht mehr/);
  });

  it('mittelmäßige Tiere kosten Ruf, gute bringen Ruf', () => {
    let s = leeresGestuet(5);
    // kaum entwickelt und weit weg von jedem Rassestandard (Wurm-Bauplan, Fliederfarbe)
    const schwach = fuegeTierHinzu(s, {
      art: 'funkendrache', geschlecht: 'weiblich', entwicklung: 0.1,
      genotypen: { LIMB: ['vorn', 'vorn'], HUE: ['flieder', 'flieder'], BODY: ['lind', 'lind'] },
    });
    s = fuegeTierHinzu(schwach.stand, { art: 'glutdrache', geschlecht: 'maennlich' }).stand;
    expect(qualitaet(s.drachen[schwach.id]!, s.woche)).toBeLessThan(0.4);
    expect(verkaufsRuf(s, schwach.id)).toBe(-1);
    expect(verkaufeDrache(s, schwach.id).rufAenderung).toBe(-1);
    const gut = fuegeTierHinzu(s, { art: 'wyvern', geschlecht: 'weiblich', entwicklung: 1 });
    s = gut.stand;
    let genom = s.drachen[gut.id]!.genom;
    for (const l of ['SPD', 'AGI', 'END']) genom = setzeGenotyp(genom, l, ['h5', 'h5']);
    s = aendereDrache(s, gut.id, { genom });
    expect(verkaufeDrache(s, gut.id).rufAenderung).toBe(1);
  });
});

describe('Schutz beim Abgeben und Kaufen (Spiel-Review 2026-12-23)', () => {
  it('der letzte Drache im Stall bleibt; Ruheständler zählen nicht', () => {
    const s = neuesSpiel(3);
    const [a, b] = eigeneDrachen(s).map((d) => d.id) as [string, string];
    expect(pruefeVerkauf(s, a)).toBeNull();
    const t = verkaufeDrache(s, a).stand;
    expect(pruefeVerkauf(t, b)).toMatch(/letzten Drachen/);
    expect(pruefeVermittlung(t, b)).toBe(pruefeVerkauf(t, b));
    expect(() => verkaufeDrache(t, b)).toThrow(/letzten Drachen/);
    expect(() => vermittleDrache(t, b)).toThrow(/letzten Drachen/);
    const mitRuhestand = aendereDrache(s, a, { status: 'ruhestand' });
    expect(pruefeVerkauf(mitRuhestand, b)).toMatch(/letzten Drachen/);
    expect(pruefeVerkauf(mitRuhestand, a)).toBeNull();
  });

  it('während seines Ausflugs lässt sich ein Drache nicht abgeben', () => {
    const s = neuesSpiel(3);
    const id = eigeneDrachen(s)[0]!.id;
    const t: Spielstand = { ...s, zuwendung: { ...s.zuwendung, ausflug: { drachenId: id, ziel: 'ruinen', szene: 'ruinen-truhe', woche: s.woche } } };
    expect(pruefeVerkauf(t, id)).toMatch(/auf einem Ausflug/);
    expect(pruefeVermittlung(t, id)).toMatch(/auf einem Ausflug/);
  });

  it('sofortiger Weiterverkauf bringt nie Gewinn, auch bei hohem Ruf und bestem Kontor', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const n = neuesSpiel(seed);
      const s: Spielstand = { ...reich(n), gestuet: { ...reich(n).gestuet, ruf: 100 }, gebaeude: { ...n.gebaeude, kontor: 3 } };
      for (const a of s.markt.angebot) {
        const t = kaufeDrache(s, a.id);
        expect(verkaufspreis(t, a.drache.id)).toBeLessThanOrEqual(a.preis);
      }
    }
  });

  it('steht der Stall leer und reicht das Geld nicht, gibt die Händlerin das günstigste Tier für den Rest', () => {
    const n = neuesSpiel(4);
    const leer: Spielstand = {
      ...n, eier: {}, gestuet: { ...n.gestuet, geld: 7.5 },
      drachen: Object.fromEntries(Object.entries(n.drachen).map(([id, d]) => [id, { ...d, status: 'verabschiedet' as const }])),
    };
    const kaufbar = leer.markt.angebot.filter((a) => pruefeKauf(leer, a.id) === null);
    expect(kaufbar).toHaveLength(1);
    expect(kaufbar[0]!.preis).toBe(Math.min(...leer.markt.angebot.map((a) => a.preis)));
    expect(angebotsInfo(leer, kaufbar[0]!.id).preis).toBe(7);
    const t = kaufeDrache(leer, kaufbar[0]!.id);
    expect(t.gestuet.geld).toBeCloseTo(0.5, 6);
    // Mit Drachen im Stall gilt der normale Preis
    expect(pruefeKauf({ ...n, gestuet: { ...n.gestuet, geld: 7 } }, kaufbar[0]!.id)).toMatch(/fehlen/);
  });
});

describe('Ruf über 20 (Handel)', () => {
  const mitRuf = (s: Spielstand, ruf: number): Spielstand => ({ ...s, gestuet: { ...s.gestuet, ruf } });

  it('Verkaufserlöse für Drachen und Eier steigen mit dem Ruf – bis +20 % bei Ruf 100', () => {
    expect(rufFaktor(0)).toBe(1);
    expect(rufFaktor(RUF.verkaufAb)).toBe(1);
    expect(rufFaktor(60)).toBeCloseTo(1.1, 9);
    expect(rufFaktor(100)).toBeCloseTo(1.2, 9);
    const s = neuesSpiel(3);
    const ei = Object.keys(s.eier)[0]!;
    expect(verkaufspreis(mitRuf(s, 15), 'D1')).toBe(verkaufspreis(mitRuf(s, 20), 'D1'));
    expect(verkaufspreis(mitRuf(s, 100), 'D1') / verkaufspreis(mitRuf(s, 20), 'D1')).toBeCloseTo(1.2, 2);
    expect(eiPreis(mitRuf(s, 100), ei)).toBeGreaterThan(eiPreis(mitRuf(s, 20), ei));
    expect(verkaufeDrache(mitRuf(s, 100), 'D1').erloes).toBe(verkaufspreis(mitRuf(s, 100), 'D1'));
  });

  it('ab Ruf 50 bietet eine namhafte Zucht zusätzlich ein gut ausgebildetes Tier mit zwei Zertifikaten an', () => {
    for (const seed of [1, 2, 3]) {
      const s = neuesSpiel(seed);
      const normal = frischesAngebot(mitRuf(s, RUF.namhafteZuchtAb - 1), erzeugeZufall(seed)).markt.angebot;
      const namhaft = frischesAngebot(mitRuf(s, RUF.namhafteZuchtAb), erzeugeZufall(seed)).markt.angebot;
      expect(namhaft).toHaveLength(normal.length + 1);
      const tier = namhaft.at(-1)!;
      expect(tier.quelle).toBe('zuechter');
      expect(tier.drache.zertifikate).toHaveLength(RUF.namhaftZertifikate);
      expect(tier.drache.erfahrung.schau).toBeGreaterThanOrEqual(RUF.namhaftErfahrung[0]);
      expect(lebensphase(tier.drache, s.woche)).toBe('adult');
    }
  });
});

describe('Preisniveau (Idealstandard)', () => {
  it('typische Wildtiere kosten etwa so viel wie vor dem Idealstandard: Sockel + Qualität ≈ 1,2', () => {
    const arten = ['glutdrache', 'wyvern', 'funkendrache'] as const;
    let faktor = 0;
    const n = 300;
    for (let i = 0; i < n; i++) {
      const d = erzeugeWildDrache(arten[i % 3]!, erzeugeZufall(500 + i), {
        id: `D${i}`, name: 'Probe', woche: 100, alter: 14 + (i % 60), herkunft: 'markt', bindung: 30, trainiert: 0.15,
      });
      faktor += MARKT.qualitaetSockel + qualitaet(d, 100);
      expect(marktwert(d, 100)).toBeGreaterThan(0);
    }
    // Vor dem Idealstandard lag (0,5 + Qualität) für dieselben Tiere im Mittel bei etwa 1,2.
    expect(faktor / n).toBeGreaterThan(1.12);
    expect(faktor / n).toBeLessThan(1.28);
  });
});
