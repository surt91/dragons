import { describe, expect, it } from 'vitest';
import {
  SCHWERPUNKTE_JE_JAHRESZEIT, beendeWoche, bestaetigeZuwendung, moeglicheZuwendung, neuesSpiel, pruefeSchwerpunkt,
  pruefeZuwendung, schickeInRuhestand, setzeSchwerpunkt, setzeZuwendung, sichtbareInfo, stellePersonalEin, verkaufeDrache,
  vermittleDrache, weisePlanZu, zuwendungsplan, WOCHEN_JE_JAHR, lebensendeAlter,
} from '../../src/index.ts';
import { aendereDrache, eineWoche, fuegeTierHinzu, leeresGestuet, reich, wochen } from './hilfen.ts';

function gestuet(seed = 1) {
  let s = leeresGestuet(seed);
  const a = fuegeTierHinzu(s, { geschlecht: 'weiblich', aenderung: { bindung: 30, eigenheiten: [], rufname: 'Asche' } });
  const b = fuegeTierHinzu(a.stand, { geschlecht: 'maennlich', aenderung: { bindung: 30, eigenheiten: [], rufname: 'Glut' } });
  const klein = fuegeTierHinzu(b.stand, { geschlecht: 'maennlich', alter: 0, aenderung: { bindung: 22 } });
  s = klein.stand;
  return { s, a: a.id, b: b.id, klein: klein.id };
}

describe('Schwerpunkte planen', () => {
  it('fünf Plätze; Prüffunktion nennt den Grund; setzen, freigeben, ganzen Plan ersetzen, bestätigen', () => {
    let { s, a, b, klein } = gestuet();
    expect(SCHWERPUNKTE_JE_JAHRESZEIT).toBe(5);
    expect(zuwendungsplan(s).frei).toBe(5);
    expect(pruefeSchwerpunkt(s, 5, { taetigkeit: 'spielen', ziel: a })).toMatch(/Platz 1 bis 5/);
    expect(pruefeSchwerpunkt(s, 0, { taetigkeit: 'trainieren', ziel: a })).toMatch(/Disziplin/);
    expect(pruefeSchwerpunkt(s, 0, { taetigkeit: 'trainieren', ziel: klein, disziplin: 'rennen' })).toMatch(/zu jung/);
    expect(pruefeSchwerpunkt(s, 0, { taetigkeit: 'spielen', ziel: 'D999' })).toMatch(/gehört nicht/);
    expect(pruefeSchwerpunkt(s, 0, { taetigkeit: 'ausflug' as 'spielen', ziel: a })).toMatch(/kein Schwerpunkt/);
    expect(pruefeSchwerpunkt(s, 0, { taetigkeit: 'spielen', ziel: klein })).toBeNull();
    expect(pruefeSchwerpunkt(s, 0, null)).toBeNull();
    expect(() => setzeSchwerpunkt(s, 0, { taetigkeit: 'trainieren', ziel: a })).toThrow(/Disziplin/);

    s = setzeSchwerpunkt(s, 0, { taetigkeit: 'trainieren', ziel: a, disziplin: 'rennen' });
    s = setzeSchwerpunkt(s, 3, { taetigkeit: 'spielen', ziel: b });
    const plan = zuwendungsplan(s);
    expect(plan.frei).toBe(3);
    expect(plan.plaetze[0]).toMatchObject({ text: 'Asche: Training Rennen', grund: null });
    expect(plan.plaetze[3]!.text).toBe('Glut: Spielen');
    expect(plan.jeDrache).toEqual([
      { drachenId: a, name: 'Asche', schwerpunkte: ['Training Rennen'] }, { drachenId: b, name: 'Glut', schwerpunkte: ['Spielen'] },
    ]);
    expect(sichtbareInfo(s, a).schwerpunkte).toEqual(['Training Rennen']);
    s = setzeSchwerpunkt(s, 0, null);
    expect(zuwendungsplan(s).frei).toBe(4);

    expect(pruefeZuwendung(s, Array(6).fill(null))).toMatch(/Höchstens 5/);
    s = setzeZuwendung(s, [{ taetigkeit: 'pflegen', ziel: a }, { taetigkeit: 'spielen', ziel: klein }]);
    expect(s.zuwendung.schwerpunkte).toEqual([{ taetigkeit: 'pflegen', ziel: a }, { taetigkeit: 'spielen', ziel: klein }, null, null, null]);
    expect(zuwendungsplan(s).bestaetigt).toBe(false);
    expect(zuwendungsplan(bestaetigeZuwendung(s)).bestaetigt).toBe(true);
    // Neue Jahreszeit: nicht mehr bestätigt.
    expect(zuwendungsplan({ ...bestaetigeZuwendung(s), woche: 6 }).bestaetigt).toBe(false);
  });

  it('der Plan wirkt jede Woche, bis der Spieler ihn umstellt', () => {
    const { s, a } = gestuet(3);
    let t = setzeZuwendung(s, [{ taetigkeit: 'spielen', ziel: a }]);
    const b0 = t.drachen[a]!.bindung;
    t = wochen(t, 1);
    const b1 = t.drachen[a]!.bindung;
    t = wochen(t, 1);
    expect(b1).toBeGreaterThan(b0);
    expect(t.drachen[a]!.bindung).toBeGreaterThan(b1);
    expect(t.zuwendung.schwerpunkte[0]).toEqual({ taetigkeit: 'spielen', ziel: a });
  });

  it('das neue Spiel schlägt einen Plan vor: beide Gründer spielen und pflegen, ein Platz bleibt frei', () => {
    const s = neuesSpiel(4);
    expect(s.zuwendung.schwerpunkte).toEqual([
      { taetigkeit: 'spielen', ziel: 'D1' }, { taetigkeit: 'spielen', ziel: 'D2' },
      { taetigkeit: 'pflegen', ziel: 'D1' }, { taetigkeit: 'pflegen', ziel: 'D2' }, null,
    ]);
    const willkommen = s.post[0]!;
    expect(willkommen.art).toBe('mitteilung');
    for (const id of ['D1', 'D2']) expect(willkommen.text).toContain(s.drachen[id]!.rufname);
  });

  it('Boxansicht: Schwerpunkte und besondere Tage mit Grund; am Ei nur Brutpflege', () => {
    const { s, a, klein } = gestuet(2);
    const m = moeglicheZuwendung(s, a);
    expect(m.schwerpunkte.map((x) => x.name)).toEqual(['Training Rennen', 'Training Schau', 'Training Zielschießen', 'Training Kampf', 'Pflegen', 'Spielen']);
    expect(m.schwerpunkte.every((x) => x.grund === null)).toBe(true);
    expect(m.besondereTage.map((x) => [x.art, x.grund === null])).toEqual([['ausflug', true], ['technik', true], ['schauvorbereitung', true], ['brutpflege', false]]);
    const k = moeglicheZuwendung(s, klein);
    expect(k.schwerpunkte.filter((x) => x.grund === null).map((x) => x.name)).toEqual(['Pflegen', 'Spielen']);
    expect(k.besondereTage.find((x) => x.art === 'brutpflege')!.grund).toBeNull();
    expect(k.besondereTage.find((x) => x.art === 'ausflug')!.grund).toMatch(/zu klein/);
    const start = neuesSpiel(3);
    expect(moeglicheZuwendung(start, 'D3')).toEqual({ schwerpunkte: [], besondereTage: [expect.objectContaining({ art: 'brutpflege', grund: null })] });
  });
});

describe('Schwerpunkte wirken wie früher Tagewerke', () => {
  it('selbst trainieren: Fortschritt etwas unter einer Coach-Woche, dafür Bindung', () => {
    const { s, a, b } = gestuet(5);
    const ohneTraining = beendeWoche(s).stand.drachen[a]!;
    const selbst = eineWoche(s, [{ taetigkeit: 'trainieren', ziel: a, disziplin: 'rennen' }]).stand.drachen[a]!;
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
    const gepflegt = eineWoche(s, [{ taetigkeit: 'pflegen', ziel: a }]).stand.drachen[a]!;
    expect(gepflegt.glanz).toBeGreaterThan(ohne.glanz);
    const eitel = aendereDrache(s, a, { eigenheiten: [{ id: 'eitel', aufgedeckt: null }] });
    const eitelGepflegt = eineWoche(eitel, [{ taetigkeit: 'pflegen', ziel: a }]).stand.drachen[a]!;
    expect(eitelGepflegt.glanz - ohne.glanz).toBeGreaterThan(1.5 * (gepflegt.glanz - ohne.glanz));
  });

  it('spielen mit dem Schlüpfling prägt und bindet stark; der Wochenbericht nennt die Zuwendung', () => {
    const { s, klein, a } = gestuet(7);
    const r = eineWoche(s, [{ taetigkeit: 'spielen', ziel: klein }, { taetigkeit: 'spielen', ziel: a }]);
    expect(r.stand.drachen[klein]!.bindung - 22).toBeGreaterThan(2 * (r.stand.drachen[a]!.bindung - 30));
    expect(r.stand.drachen[klein]!.praegung.zuwendung).toBe(s.drachen[klein]!.praegung.zuwendung + 1);
    expect(r.bericht.ereignisse[0]).toMatchObject({ art: 'tagewerk' });
    expect(r.bericht.ereignisse[0]!.text).toMatch(/^Zuwendung: .*gespielt/);
  });

  it('ein Schwerpunkt, der gerade nicht passt, wirkt nicht (Training mit dem Schlüpfling)', () => {
    const { s, klein } = gestuet(8);
    const roh = { ...s, zuwendung: { ...s.zuwendung, schwerpunkte: [{ taetigkeit: 'trainieren' as const, ziel: klein, disziplin: 'rennen' as const }, null, null, null, null] } };
    expect(zuwendungsplan(roh).plaetze[0]!.grund).toMatch(/zu jung/);
    expect(beendeWoche(roh).stand.drachen[klein]!.bindung).toBe(beendeWoche({ ...roh, zuwendung: s.zuwendung }).stand.drachen[klein]!.bindung);
  });
});

describe('Frei werdende Schwerpunkte', () => {
  it('Verkauf, Vermittlung und Abschied geben alle Schwerpunkte frei, der Ruhestand nur das Training; das Spiel weist darauf hin', () => {
    const { s: s0, a, b } = gestuet(9);
    let s = setzeZuwendung(s0, [
      { taetigkeit: 'spielen', ziel: a }, { taetigkeit: 'pflegen', ziel: b }, { taetigkeit: 'trainieren', ziel: b, disziplin: 'schau' },
    ]);
    const verkauft = verkaufeDrache(s, a).stand;
    expect(verkauft.zuwendung.schwerpunkte[0]).toBeNull();
    expect(zuwendungsplan(verkauft).hinweise).toEqual([expect.objectContaining({ platz: 0, name: 'Asche', grund: 'Asche wurde verkauft.' })]);
    // Neu vergeben löscht den Hinweis.
    expect(zuwendungsplan(setzeSchwerpunkt(verkauft, 0, { taetigkeit: 'spielen', ziel: b })).hinweise).toEqual([]);
    const vermittelt = vermittleDrache(s, b).stand;
    expect(vermittelt.zuwendung.schwerpunkte.slice(1, 3)).toEqual([null, null]);
    expect(zuwendungsplan(vermittelt).hinweise.map((h) => h.grund)).toEqual([expect.stringMatching(/lebt jetzt bei/), expect.stringMatching(/lebt jetzt bei/)]);

    // Ruhestand: nur das Training entfällt.
    s = aendereDrache(s, b, { geschluepft: s.woche - 17 * WOCHEN_JE_JAHR });
    const ruhe = schickeInRuhestand(s, b);
    expect(ruhe.zuwendung.schwerpunkte.slice(1, 3)).toEqual([{ taetigkeit: 'pflegen', ziel: b }, null]);
    expect(zuwendungsplan(ruhe).hinweise).toEqual([expect.objectContaining({ platz: 2, grund: expect.stringMatching(/Ruhestand/) })]);

    // Abschied am Lebensende.
    const greis = aendereDrache(s, a, { geschluepft: s.woche - lebensendeAlter(s.drachen[a]!) + 1 });
    const danach = beendeWoche(greis).stand;
    expect(danach.drachen[a]!.status).toBe('verabschiedet');
    expect(danach.zuwendung.schwerpunkte[0]).toBeNull();
    expect(zuwendungsplan(danach).hinweise[0]).toMatchObject({ grund: 'Asche hat Abschied genommen.' });
    expect(zuwendungsplan(bestaetigeZuwendung(danach)).hinweise).toEqual([]);
  });
});
