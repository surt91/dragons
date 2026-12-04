import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  type Drache, type FutterId, type Plan, type TrainingsWahl, AUFZUCHT, LEISTUNGSATTRIBUTE, START_PLAENE, aussehenVon, auspraegung, entfernePlan,
  legePlanAn, lebensphase, phaenotypVon, planVon, setzeStandardplan, setzeGenotyp, versorgung, weisePlanZu,
} from '../../src/index.ts';
import { entwickleDrache } from '../../src/spiel/aufzucht.ts';
import { OHNE_GRAD, fuegeTierHinzu, leeresGestuet } from './hilfen.ts';

const plan = (id: string): Plan => START_PLAENE.find((p) => p.id === id)!;
const HUNGER: Plan = { id: 'hunger', name: 'Hunger', futter: { hammel: 0.5 } };
const MAST: Plan = { id: 'mast', name: 'Mast', futter: { hammel: 8, fisch: 6 } };

/** Simuliert n Wochen für einen einzelnen Drachen mit festem Plan. */
function entwickle(d: Drache, p: Plan, startWoche: number, n: number): { drache: Drache; ereignisse: string[] } {
  let x = d;
  const ereignisse: string[] = [];
  const ph = phaenotypVon(d);
  for (let w = startWoche; w < startWoche + n; w++) {
    const r = entwickleDrache(x, p, lebensphase(x, w, ph), w, ph, OHNE_GRAD);
    x = r.drache;
    ereignisse.push(...r.ereignisse.map((e) => e.art));
  }
  return { drache: x, ereignisse };
}

/** Testtier ohne Training (die Vorgabe trainiert sonst die Disziplin mit dem größten Potenzial). */
function tier(alter: number, seed = 1, genotypen = {}): Drache {
  const r = fuegeTierHinzu(leeresGestuet(seed), { geschlecht: 'weiblich', alter, genotypen });
  return { ...r.stand.drachen[r.id]!, training: 'keins' };
}

/** Dasselbe Tier mit einer Trainingswahl (ADR 0039: das Training steht am Drachen, nicht im Futterplan). */
const trainiert = (d: Drache, wahl: TrainingsWahl): Drache => ({ ...d, training: wahl });

describe('Fütterung', () => {
  it('Versorgung: Deckung je Nährstoff und Kosten aus Portionen, Preis, Jahreszeit und Aufnahme', () => {
    const v = versorgung(plan('plan-ausgewogen'), 'adult', 'fruehling', OHNE_GRAD, false);
    expect(v.deckung.protein).toBeCloseTo(7.5 / 6.5, 6);
    expect(v.deckung.fett).toBeCloseTo(4.5 / 3.5, 6);
    expect(v.gesamt).toBe(1);
    expect(v.kosten).toBe(7);
    expect(versorgung(plan('plan-ausgewogen'), 'adult', 'winter', OHNE_GRAD, false).kosten).toBeGreaterThan(v.kosten);
    // Jungtiere fressen weniger von denselben Portionen.
    expect(versorgung(plan('plan-aufzucht'), 'schluepfling', 'fruehling', OHNE_GRAD, false).kosten).toBeLessThan(versorgung(plan('plan-aufzucht'), 'adult', 'fruehling', OHNE_GRAD, false).kosten);
    // Standardpläne decken den Bedarf ohne Mast.
    for (const phase of ['schluepfling', 'jungdrache', 'halbstarker'] as const) {
      const a = versorgung(plan('plan-aufzucht'), phase, 'sommer', OHNE_GRAD, false);
      expect(a.gesamt).toBe(1);
      expect((a.deckung.protein + a.deckung.fett) / 2).toBeLessThan(1.5);
    }
  });

  it('Kostpläne decken im Training den Bedarf, ohne dick zu machen oder Bauchweh zu bringen', () => {
    const grenzen = (p: Plan, trainiert: boolean) => {
      const v = versorgung(p, 'adult', 'sommer', OHNE_GRAD, trainiert);
      expect((v.deckung.protein + v.deckung.fett) / 2).toBeLessThanOrEqual(AUFZUCHT.ueberschussAb);
      expect(v.deckung.element).toBeLessThanOrEqual(AUFZUCHT.elementGrenze);
      return v;
    };
    for (const p of START_PLAENE) for (const t of [true, false]) grenzen(p, t);
    for (const id of ['plan-kraft', 'plan-feuer']) {
      const v = grenzen(plan(id), true);
      expect(v.gesamt).toBe(1);
      expect(v.deckung.protein).toBeGreaterThanOrEqual(1);
    }
    // Das Feuerfutter deckt den Elementarstoff, den der Odem zum Auswachsen braucht.
    expect(versorgung(plan('plan-feuer'), 'adult', 'sommer', OHNE_GRAD, true).deckung.element).toBeGreaterThanOrEqual(1);
  });
});

describe('Wachstum', () => {
  it('ein gut versorgter Schlüpfling erreicht als Adulter etwa 70 % seines Potenzials', () => {
    const d = tier(0);
    const { drache } = entwickle(d, plan('plan-aufzucht'), 0, 14);
    for (const a of ['staerke', 'geschwindigkeit', 'wendigkeit', 'ausdauer', 'konstitution'] as const) {
      expect(drache.entwicklung[a]).toBeGreaterThan(0.66);
      expect(drache.entwicklung[a]).toBeLessThanOrEqual(0.7 + 1e-9);
    }
    expect(drache.endgroesse).toBe(1);
  });

  it('Elementarstoff fördert den Odem', () => {
    const d = tier(0, 2);
    const mitKohle: Plan = { ...plan('plan-aufzucht'), futter: { ...plan('plan-aufzucht').futter, kohle: 1 } };
    const ohne = entwickle(d, plan('plan-aufzucht'), 0, 14).drache;
    const mit = entwickle(d, mitKohle, 0, 14).drache;
    expect(mit.entwicklung.odemKraft).toBeGreaterThan(ohne.entwicklung.odemKraft);
  });

  it('Mangel im kritischen Wachstumsfenster verringert die Endgröße dauerhaft, bei Adulten nicht', () => {
    const jung = entwickle(tier(1, 3), HUNGER, 0, 5);
    expect(jung.drache.endgroesse).toBeLessThan(0.9);
    expect(jung.ereignisse).toContain('mangel');
    const erholt = entwickle(jung.drache, plan('plan-aufzucht'), 5, 20).drache;
    expect(erholt.endgroesse).toBe(jung.drache.endgroesse);
    expect(aussehenVon(erholt, 30).rumpfLaenge).toBeLessThan(aussehenVon({ ...erholt, endgroesse: 1 }, 30).rumpfLaenge);
    const adult = entwickle(tier(40, 3), HUNGER, 0, 5).drache;
    expect(adult.endgroesse).toBe(1);
  });

  it('Überschuss macht dick, Pigmente heben den Glanz', () => {
    const d = tier(40, 4);
    const dick = entwickle(d, MAST, 0, 6);
    expect(dick.drache.uebergewicht).toBeGreaterThan(0.3);
    expect(dick.ereignisse).toContain('warnung');
    const ohnePigmente: Plan = { id: 'o', name: 'o', futter: { hammel: 2, kohle: 1 } };
    const mitPigmenten: Plan = { id: 'bunt', name: 'bunt', futter: { hammel: 2, kohle: 1, beeren: 2 } };
    const ohne = entwickle(d, ohnePigmente, 0, 10).drache.glanz;
    const mit = entwickle(d, mitPigmenten, 0, 10).drache.glanz;
    expect(mit).toBeGreaterThan(ohne);
  });
});

describe('Training', () => {
  it('Training hebt die Ausprägung über die Reife hinaus, nie über das Potenzial', () => {
    const d = tier(40, 5);
    const ohne = entwickle(d, plan('plan-ausgewogen'), 0, 10).drache;
    const mit = entwickle(trainiert(d, 'rennen'), plan('plan-kraft'), 0, 10);
    expect(mit.drache.entwicklung.geschwindigkeit).toBeGreaterThan(ohne.entwicklung.geschwindigkeit + 0.05);
    expect(mit.drache.entwicklung.staerke).toBeCloseTo(ohne.entwicklung.staerke, 6);
    const p = phaenotypVon(d).potenzial;
    const a = auspraegung(mit.drache, 10);
    for (const k of LEISTUNGSATTRIBUTE) expect(a[k]).toBeLessThanOrEqual(p[k]);
  });

  it('Das Personal legt Ruhewochen ein: Plantraining allein erschöpft und überanstrengt nie', () => {
    const d = tier(40, 5);
    const lang = entwickle(trainiert(d, 'rennen'), plan('plan-kraft'), 0, 30);
    expect(lang.drache.erschoepfung).toBeLessThan(0.6);
    expect(lang.ereignisse).not.toContain('warnung');
    // Überanstrengt (etwa durch eigenes Training): Warnung, die Woche ruht, die Erschöpfung sinkt.
    const muede = { ...trainiert(d, 'rennen'), erschoepfung: 0.9 };
    const woche = entwickle(muede, plan('plan-kraft'), 0, 1);
    expect(woche.ereignisse).toContain('warnung');
    expect(woche.drache.erschoepfung).toBeLessThan(0.9);
    expect(woche.drache.entwicklung.geschwindigkeit).toBeLessThanOrEqual(muede.entwicklung.geschwindigkeit);
  });

  it('Schautraining verbessert die Präsentation; Intelligenz bestimmt die Lernrate', () => {
    const d = tier(40, 6);
    expect(entwickle(trainiert(d, 'schau'), plan('plan-ausgewogen'), 0, 6).drache.praesentation).toBeGreaterThan(0.1);
    const klug = { ...d, genom: setzeGenotyp(setzeGenotyp(d.genom, 'INT', ['h5', 'h5']), 'HIRN', ['gross', 'gross']) };
    const dumm = { ...d, genom: setzeGenotyp(setzeGenotyp(d.genom, 'INT', ['h0', 'h0']), 'HIRN', ['klein', 'klein']) };
    const g = (x: Drache) => entwickle(trainiert(x, 'rennen'), plan('plan-kraft'), 0, 5).drache.entwicklung.geschwindigkeit;
    expect(g(klug)).toBeGreaterThan(g(dumm));
  });

  it('Eigenschaft: Entwicklung bleibt in [0, 1] für beliebige Pläne', () => {
    const futter: FutterId[] = ['hammel', 'fisch', 'kohle', 'erz', 'beeren'];
    fc.assert(fc.property(
      fc.array(fc.integer({ min: 0, max: 10 }), { minLength: 5, maxLength: 5 }),
      fc.constantFrom('keins' as const, 'rennen' as const, 'schau' as const),
      fc.integer({ min: 0, max: 60 }),
      (portionen, training, alter) => {
        const p: Plan = { id: 'x', name: 'x', futter: Object.fromEntries(futter.map((f, i) => [f, portionen[i]])) };
        const { drache } = entwickle(trainiert(tier(alter, 7), training), p, 0, 8);
        for (const k of LEISTUNGSATTRIBUTE) {
          expect(drache.entwicklung[k]).toBeGreaterThanOrEqual(0);
          expect(drache.entwicklung[k]).toBeLessThanOrEqual(1);
        }
        for (const x of [drache.glanz, drache.erschoepfung, drache.uebergewicht, drache.praesentation]) {
          expect(x).toBeGreaterThanOrEqual(0);
          expect(x).toBeLessThanOrEqual(1);
        }
        expect(drache.endgroesse).toBeGreaterThanOrEqual(0.75);
      },
    ), { numRuns: 40 });
  });
});

describe('Pläne', () => {
  it('pro Drache oder Gruppe, sonst Standardplan der Lebensphase', () => {
    let s = leeresGestuet();
    const a = fuegeTierHinzu(s, { geschlecht: 'weiblich' });
    const b = fuegeTierHinzu(a.stand, { geschlecht: 'maennlich' });
    const c = fuegeTierHinzu(b.stand, { geschlecht: 'maennlich', alter: 3 });
    s = c.stand;
    expect(planVon(s, s.drachen[a.id]!, 'adult').id).toBe('plan-ausgewogen');
    expect(planVon(s, s.drachen[c.id]!, 'jungdrache').id).toBe('plan-aufzucht');
    const neu = legePlanAn(s, { name: 'Gruppe Rennen', futter: { hammel: 3, kohle: 1 } });
    s = weisePlanZu(neu.stand, neu.planId, [a.id, b.id]);
    expect(planVon(s, s.drachen[a.id]!, 'adult').name).toBe('Gruppe Rennen');
    s = setzeStandardplan(s, 'jungdrache', neu.planId);
    expect(planVon(s, s.drachen[c.id]!, 'jungdrache').id).toBe(neu.planId);
    expect(() => entfernePlan(s, neu.planId)).toThrow(/Standardplan/);
    s = setzeStandardplan(s, 'jungdrache', 'plan-aufzucht');
    s = entfernePlan(s, neu.planId);
    expect(s.drachen[a.id]!.planId).toBeNull();
    expect(() => legePlanAn(s, { name: 'x', futter: { kuchen: 1 } as never })).toThrow();
    expect(() => legePlanAn(s, { name: 'x', futter: { hammel: 99 } })).toThrow();
  });
});
