import { describe, expect, it } from 'vitest';
import {
  KINDERSTUBE, type Spielstand, baueAus, behalteJungtier, beendeWoche, belegteBoxen, freieBoxen, kinderstubeInfo,
  kinderstubenPlaetze, offeneEntscheidungen, pruefeBehalten, sichtbareInfo, unterbringung, verkaufeDrache, vermittleDrache,
} from '../../src/index.ts';
import { aendereDrache, fuegeTierHinzu, leeresGestuet, reich, wochen } from './hilfen.ts';

/** Gestüt mit zwei erwachsenen Tieren und `n` frisch geschlüpften Jungtieren (alter 1 Woche, also noch im Nest). */
function mitSchluepflingen(n: number, seed = 1): { s: Spielstand; jung: string[] } {
  let s = reich(leeresGestuet(seed));
  for (const geschlecht of ['weiblich', 'maennlich'] as const) s = fuegeTierHinzu(s, { art: 'funkendrache', geschlecht, aenderung: { herkunft: 'start' } }).stand;
  const jung: string[] = [];
  for (let i = 0; i < n; i++) {
    const t = fuegeTierHinzu(s, { art: 'funkendrache', geschlecht: 'weiblich', alter: 1 });
    s = t.stand;
    jung.push(t.id);
  }
  return { s, jung };
}

describe('Kinderstube (ADR 0012)', () => {
  it('ein Platz, mit dem Brutgewölbe zwei', () => {
    let s = reich(leeresGestuet(1));
    expect(kinderstubenPlaetze(s)).toBe(1);
    s = baueAus(s, 'bruthaus');
    expect(kinderstubenPlaetze(s)).toBe(1);
    s = baueAus(s, 'bruthaus');
    expect(kinderstubenPlaetze(s)).toBe(2);
    expect(KINDERSTUBE.plaetzeJeBruthausStufe).toEqual([1, 1, 2]);
  });

  it('ein Jungtier zieht beim Verlassen des Nests in die Kinderstube und belegt keine Box; das zweite braucht eine Box', () => {
    const { s: s0, jung } = mitSchluepflingen(2);
    expect(belegteBoxen(s0)).toBe(2);
    const { stand: s, bericht } = beendeWoche(s0);
    const [erstes, zweites] = jung as [string, string];
    expect(s.drachen[erstes]!.kinderstube).toBe(true);
    expect(s.drachen[zweites]!.kinderstube).toBeUndefined();
    expect(unterbringung(s).kinderstube).toEqual([erstes]);
    expect(unterbringung(s).boxen).toContain(zweites);
    expect(belegteBoxen(s)).toBe(3);
    expect(sichtbareInfo(s, erstes).ort).toBe('kinderstube');
    expect(s.drachen[erstes]!.lebensbuch.at(-1)!.text).toMatch(/Kinderstube/);
    expect(bericht.ereignisse.some((e) => e.art === 'kinderstube' && e.drachenId === erstes)).toBe(true);
    expect(kinderstubeInfo(s)).toMatchObject({ plaetze: 1, frei: 0, tiere: [{ drachenId: erstes, entscheidungFaellig: false, wochenBisErwachsen: 10 }] });
  });

  it('erwachsen nach zwölf Wochen: Entscheidung verlangt; behalten braucht eine Box; ohne Entscheidung zieht es nach der Bedenkzeit in den Stall', () => {
    const { s: s0, jung } = mitSchluepflingen(1, 2);
    const id = jung[0]!;
    let s = wochen(s0, 1);
    expect(s.drachen[id]!.kinderstube).toBe(true);
    s = wochen(s, 9);
    expect(offeneEntscheidungen(s).some((e) => e.art === 'kinderstube')).toBe(false);
    const r = beendeWoche(s);
    s = r.stand;
    expect(s.woche - s.drachen[id]!.geschluepft).toBe(12);
    expect(r.bericht.ereignisse.some((e) => e.art === 'kinderstube' && /Entscheidung/.test(e.text))).toBe(true);
    const entscheidung = offeneEntscheidungen(s).find((e) => e.art === 'kinderstube')!;
    expect(entscheidung).toMatchObject({ bezug: id, frist: s.woche + KINDERSTUBE.bedenkzeitWochen - 1 });
    expect(kinderstubeInfo(s).tiere[0]).toMatchObject({ entscheidungFaellig: true, boxFrei: true });
    // Behalten: Box.
    const behalten = behalteJungtier(s, id);
    expect(behalten.drachen[id]!.kinderstube).toBeUndefined();
    expect(unterbringung(behalten).boxen).toContain(id);
    expect(pruefeBehalten(behalten, id)).toMatch(/nicht in der Kinderstube/);
    // Ohne Box: Notunterbringung (Boxen nach Ankunft vergeben – einer muss in die Notunterbringung).
    const voll = fuegeTierHinzu(s, { geschlecht: 'weiblich' }).stand;
    expect(freieBoxen(voll)).toBe(0);
    expect(unterbringung(voll).notunterbringung).toHaveLength(0);
    expect(unterbringung(behalteJungtier(voll, id)).notunterbringung).toHaveLength(1);
    // Keine Entscheidung: nach der Bedenkzeit von selbst in den Stall.
    const spaeter = wochen(s, KINDERSTUBE.bedenkzeitWochen);
    expect(spaeter.drachen[id]!.kinderstube).toBeUndefined();
    expect(unterbringung(spaeter).boxen).toContain(id);
  });

  it('vermitteln oder verkaufen macht den Platz frei', () => {
    const { s: s0, jung } = mitSchluepflingen(1, 3);
    const id = jung[0]!;
    const s = wochen(s0, 11);
    expect(kinderstubeInfo(s).frei).toBe(0);
    const vorher = kinderstubeInfo(s).tiere.find((t) => t.drachenId === id)!.halter;
    const v = vermittleDrache(s, id);
    expect(v.halter).toBe(vorher);
    expect(kinderstubeInfo(v.stand).frei).toBe(1);
    expect(v.stand.drachen[id]!.kinderstube).toBeUndefined();
    const k = verkaufeDrache(s, id);
    expect(kinderstubeInfo(k.stand).frei).toBe(1);
    expect(unterbringung(k.stand).kinderstube).toEqual([null]);
  });

  it('Jungtiere aus dem Stall belegen die Kinderstube nicht nachträglich', () => {
    const { s: s0 } = mitSchluepflingen(0, 4);
    const t = fuegeTierHinzu(s0, { geschlecht: 'weiblich', alter: 4 });
    const s = wochen(aendereDrache(t.stand, t.id, {}), 2);
    expect(s.drachen[t.id]!.kinderstube).toBeUndefined();
    expect(kinderstubeInfo(s).frei).toBe(1);
  });
});
