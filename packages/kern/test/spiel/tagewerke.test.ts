import { describe, expect, it } from 'vitest';
import {
  TAGEWERKE_JE_WOCHE, beendeWoche, entferneTagewerk, freieTagewerke, markiereAlleGelesen, markiereGelesen,
  moeglicheTagewerke, neuesSpiel, planeTagewerk, pruefeTagewerk, stellePersonalEin, ungelesenePost,
  veranstaltungenInWoche, weisePlanZu, wieLetzteWoche,
} from '../../src/index.ts';
import { aendereDrache, fuegeTierHinzu, leeresGestuet, reich, wochen } from './hilfen.ts';

function gestuet(seed = 1) {
  let s = leeresGestuet(seed);
  const a = fuegeTierHinzu(s, { geschlecht: 'weiblich', aenderung: { bindung: 30, eigenheiten: [] } });
  const b = fuegeTierHinzu(a.stand, { geschlecht: 'maennlich', aenderung: { bindung: 30, eigenheiten: [] } });
  const klein = fuegeTierHinzu(b.stand, { geschlecht: 'maennlich', alter: 0, aenderung: { bindung: 22 } });
  s = klein.stand;
  return { s, a: a.id, b: b.id, klein: klein.id };
}

describe('Tagewerke planen', () => {
  it('fünf je Woche; Prüffunktion nennt den Grund; entfernen und „wie letzte Woche“', () => {
    let { s, a, b } = gestuet();
    expect(TAGEWERKE_JE_WOCHE).toBe(5);
    expect(freieTagewerke(s)).toBe(5);
    for (let i = 0; i < 5; i++) s = planeTagewerk(s, { taetigkeit: i % 2 ? 'pflegen' : 'spielen', ziel: i < 3 ? a : b });
    expect(freieTagewerke(s)).toBe(0);
    expect(pruefeTagewerk(s, { taetigkeit: 'spielen', ziel: a })).toMatch(/keine Tagewerke mehr/);
    expect(() => planeTagewerk(s, { taetigkeit: 'spielen', ziel: a })).toThrow(/keine Tagewerke/);
    s = entferneTagewerk(s, 0);
    expect(freieTagewerke(s)).toBe(1);
    expect(s.tagewerke.geplant[0]).toEqual({ taetigkeit: 'pflegen', ziel: a });
    expect(() => entferneTagewerk(s, 9)).toThrow();
    const geplant = s.tagewerke.geplant;
    const neu = beendeWoche(s).stand;
    expect(neu.tagewerke).toEqual({ geplant: [], vorwoche: geplant });
    expect(wieLetzteWoche(neu).tagewerke.geplant).toEqual(geplant);
  });

  it('prüft Ziel und Tätigkeit: Disziplin, Alter, Ei im Nest, Phase 5 noch gesperrt', () => {
    const { s, a, klein } = gestuet(2);
    expect(pruefeTagewerk(s, { taetigkeit: 'trainieren', ziel: a })).toMatch(/Disziplin/);
    expect(pruefeTagewerk(s, { taetigkeit: 'trainieren', ziel: a, disziplin: 'rennen' })).toBeNull();
    expect(pruefeTagewerk(s, { taetigkeit: 'trainieren', ziel: klein, disziplin: 'rennen' })).toMatch(/zu jung/);
    expect(pruefeTagewerk(s, { taetigkeit: 'brutpflege', ziel: klein })).toBeNull();
    expect(pruefeTagewerk(s, { taetigkeit: 'brutpflege', ziel: a })).toMatch(/kein Schlüpfling/);
    expect(pruefeTagewerk(s, { taetigkeit: 'spielen', ziel: 'D999' })).toMatch(/gehört nicht/);
    expect(pruefeTagewerk(s, { taetigkeit: 'ausflug', ziel: a })).toMatch(/noch nicht möglich/);
    expect(pruefeTagewerk(s, { taetigkeit: 'technik', ziel: a })).toMatch(/noch nicht möglich/);
    const start = neuesSpiel(3);
    expect(pruefeTagewerk(start, { taetigkeit: 'brutpflege', ziel: 'D3' })).toBeNull();
    const optionen = moeglicheTagewerke(s, a);
    expect(optionen.map((o) => o.tagewerk.taetigkeit)).toEqual(['trainieren', 'trainieren', 'pflegen', 'spielen', 'brutpflege', 'technik', 'ausflug']);
    expect(optionen.filter((o) => o.grund === null)).toHaveLength(4);
    expect(moeglicheTagewerke(start, 'D3').map((o) => [o.tagewerk.taetigkeit, o.grund])).toEqual([['brutpflege', null]]);
  });

  it('„wie letzte Woche“ lässt weg, was nicht mehr geht', () => {
    let s = neuesSpiel(4);
    s = planeTagewerk(planeTagewerk(s, { taetigkeit: 'brutpflege', ziel: 'D3' }), { taetigkeit: 'spielen', ziel: 'D1' });
    s = wochen(s, 2); // Das Ei ist geschlüpft; „D3“ ist jetzt ein Schlüpfling.
    s = { ...s, tagewerke: { geplant: [], vorwoche: [{ taetigkeit: 'brutpflege', ziel: 'E-weg' }, { taetigkeit: 'spielen', ziel: 'D1' }] } };
    expect(wieLetzteWoche(s).tagewerke.geplant).toEqual([{ taetigkeit: 'spielen', ziel: 'D1' }]);
  });
});

describe('Tagewerke wirken', () => {
  it('selbst trainieren: Fortschritt etwas unter einer Coach-Woche, dafür Bindung', () => {
    const { s, a, b } = gestuet(5);
    const ohneTraining = beendeWoche(s).stand.drachen[a]!;
    const selbst = beendeWoche(planeTagewerk(s, { taetigkeit: 'trainieren', ziel: a, disziplin: 'rennen' })).stand.drachen[a]!;
    const mitCoach = beendeWoche(weisePlanZu(reich(stellePersonalEin(reich(s), 'flugjockey-wendel')), 'plan-rennen', [b])).stand.drachen[b]!;
    const fortschritt = (x: typeof selbst, y: typeof selbst) => x.entwicklung.geschwindigkeit - y.entwicklung.geschwindigkeit;
    const selbstFortschritt = fortschritt(selbst, ohneTraining);
    const coachFortschritt = fortschritt(mitCoach, beendeWoche(s).stand.drachen[b]!);
    expect(selbstFortschritt).toBeGreaterThan(0);
    expect(selbstFortschritt).toBeLessThan(coachFortschritt);
    expect(selbst.bindung).toBeGreaterThan(ohneTraining.bindung);
    expect(mitCoach.bindung).toBeLessThanOrEqual(30);
    expect(selbst.erfahrung.rennen).toBeGreaterThan(ohneTraining.erfahrung.rennen);
  });

  it('pflegen hebt Glanz und Stimmung; Eitle profitieren doppelt', () => {
    const { s, a } = gestuet(6);
    const ohne = beendeWoche(s).stand.drachen[a]!;
    const gepflegt = beendeWoche(planeTagewerk(s, { taetigkeit: 'pflegen', ziel: a })).stand.drachen[a]!;
    expect(gepflegt.glanz).toBeGreaterThan(ohne.glanz);
    const eitel = aendereDrache(s, a, { eigenheiten: [{ id: 'eitel', aufgedeckt: null }] });
    const eitelGepflegt = beendeWoche(planeTagewerk(eitel, { taetigkeit: 'pflegen', ziel: a })).stand.drachen[a]!;
    expect(eitelGepflegt.glanz - ohne.glanz).toBeGreaterThan(1.5 * (gepflegt.glanz - ohne.glanz));
  });

  it('Brutpflege am Schlüpfling: frühe Bindung steigt stark', () => {
    const { s, klein, a } = gestuet(7);
    const n = beendeWoche(planeTagewerk(planeTagewerk(s, { taetigkeit: 'brutpflege', ziel: klein }), { taetigkeit: 'pflegen', ziel: a })).stand;
    expect(n.drachen[klein]!.bindung - 22).toBeGreaterThan(2 * (n.drachen[a]!.bindung - 30));
    expect(n.drachen[klein]!.praegung.zuwendung).toBe(s.drachen[klein]!.praegung.zuwendung + 1);
  });

  it('der Wochenbericht nennt die Tagewerke', () => {
    const { s, a } = gestuet(8);
    const { bericht } = beendeWoche(planeTagewerk(s, { taetigkeit: 'spielen', ziel: a }));
    expect(bericht.ereignisse[0]).toMatchObject({ art: 'tagewerk' });
    expect(bericht.ereignisse[0]!.text).toMatch(/gespielt/);
  });
});

describe('Post', () => {
  it('jede Woche ein Brief des Stallburschen mit den Ereignissen; gelesen markieren', () => {
    let s = neuesSpiel(9);
    expect(ungelesenePost(s)).toBe(1);
    s = wochen(s, 3);
    const briefe = s.post.filter((b) => b.art === 'wochenbrief');
    expect(briefe).toHaveLength(3);
    expect(briefe[1]!.text).toMatch(/geschlüpft/);
    expect(briefe[0]).toMatchObject({ absender: 'Stallbursche Jost', woche: 1, gelesen: false });
    const n = ungelesenePost(s);
    s = markiereGelesen(s, briefe[0]!.id);
    expect(ungelesenePost(s)).toBe(n - 1);
    expect(() => markiereGelesen(s, 'B999-1')).toThrow();
    expect(ungelesenePost(markiereAlleGelesen(s))).toBe(0);
    expect(new Set(s.post.map((b) => b.id)).size).toBe(s.post.length);
  });

  it('Einladungen zu Regionalturnieren', () => {
    const sommer = veranstaltungenInWoche(7).find((v) => v.liga === 'regional')!;
    const s = beendeWoche({ ...neuesSpiel(10), woche: 6 }).stand;
    expect(s.post.some((b) => b.art === 'einladung' && b.veranstaltungId === sommer.id)).toBe(true);
  });
});
