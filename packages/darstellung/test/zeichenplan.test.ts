import { type Aussehen, type ArtId, REFERENZ_AUSSEHEN } from '@drachen/kern';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { TEILE, TEIL_NAMEN } from '../src/teile/index.ts';
import { BOXTUER_VARIANTEN, POSEN } from '../src/geometrie/haltung.ts';
import { bauen } from '../src/geometrie/bauen.ts';
import { KOPF_SCHNITT, SKELETT_KOPF_SCHNITT } from '../src/teile/kopf-schnitt.ts';
import { type Zeichenplan, zeichenplan } from '../src/webgl/plan.ts';
import { ersteUnendliche } from './hilfen.ts';

const ARTEN = Object.keys(REFERENZ_AUSSEHEN) as ArtId[];

/** Netze konsistent: gleiche Eckenzahl in allen Attributen, Indizes im Bereich, alles endlich. */
function pruefePlan(plan: Zeichenplan): void {
  expect(plan.befehle.length).toBeGreaterThan(5);
  for (const b of plan.befehle) {
    const n = b.netz, ecken = n.pos.length / 2;
    expect(n.uv.length, b.name).toBe(ecken * 2);
    expect(n.mu.length, b.name).toBe(ecken * 2);
    expect(n.q.length, b.name).toBe(ecken);
    expect(n.s.length, b.name).toBe(ecken);
    expect(n.al.length, b.name).toBe(ecken);
    expect(n.idx.length % 3, b.name).toBe(0);
    let lo = Infinity, hi = -Infinity;
    for (const i of n.idx) {
      if (i < lo) lo = i;
      if (i > hi) hi = i;
    }
    expect(lo, b.name).toBeGreaterThanOrEqual(0);
    expect(hi, b.name).toBeLessThan(ecken);
    if (b.material.textur) expect(TEIL_NAMEN).toContain(b.material.textur);
  }
  expect(ersteUnendliche(plan.befehle.map((b) => b.netz))).toBeNull();
  expect(ersteUnendliche(plan.befehle.map((b) => b.material))).toBeNull();
  expect(ersteUnendliche(plan.bbox)).toBeNull();
}

describe('Zeichenplan', () => {
  it.each(ARTEN)('%s: konsistente Netze, endliche Werte, plausible Grenzen', (art) => {
    const plan = zeichenplan(REFERENZ_AUSSEHEN[art]);
    pruefePlan(plan);
    const b = plan.bbox;
    expect(b.maxX - b.minX).toBeGreaterThan(100);
    expect(b.maxY - b.minY).toBeGreaterThan(40);
  });

  it.each(POSEN)('Skelett %s: Becken bzw. Schulterblatt je Bein, gültig und vor dem Bein gezeichnet', (pose) => {
    const plan = zeichenplan(REFERENZ_AUSSEHEN.glutdrache, { pose, skelett: true });
    pruefePlan(plan);
    const namen = plan.befehle.map((b) => b.name);
    const beine = [...new Set(namen.filter((n) => /^bein-(nah|fern)\d+-knochen/.test(n)).map((n) => n.split('-knochen')[0]!))];
    expect(beine.length).toBeGreaterThan(0);
    for (const bein of beine) {
      const guertel = bein.replace('bein-', 'guertel-');
      const erster = namen.findIndex((n) => n.startsWith(`${guertel}-`));
      expect(erster, guertel).toBeGreaterThanOrEqual(0);
      expect(erster).toBeLessThan(namen.findIndex((n) => n.startsWith(`${bein}-`)));
    }
    expect(zeichenplan(REFERENZ_AUSSEHEN.glutdrache, { pose }).befehle.some((b) => b.name.startsWith('guertel-'))).toBe(false);
  });

  // Regel des Auftraggebers: Der Schädel der Grauschwinge hat nie eine eigene Wirbelsäule (gemalte Halswirbel).
  describe('Skelett: Schädel immer ohne gemalte Halswirbel', () => {
    const G = REFERENZ_AUSSEHEN.glutdrache;
    const faelle: [string, Parameters<typeof zeichenplan>[1]][] = [
      ...POSEN.flatMap((pose) => [0, 0.5].map((phase): [string, Parameters<typeof zeichenplan>[1]] => [`${pose} ${phase}`, { pose, phase, skelett: true }])),
      ...BOXTUER_VARIANTEN.map((variante): [string, Parameters<typeof zeichenplan>[1]] => [`boxtuer ${variante}`, { pose: 'boxtuer', variante, skelett: true }]),
      // wie die Gliederfigur mit Halsstumpf: Geometrie mit Hals von unten vorgegeben
      ['Geometrie mit Hals von unten', { geometrie: { ...bauen(G, { pose: 'stehend' }), kopf: { ...bauen(G, { pose: 'stehend' }).kopf, ansatz: 'unten' } }, skelett: true }],
    ];

    it('der Schädelschnitt gilt immer, die gemalten Köpfe nur beim Hals von hinten', () => {
      expect(SKELETT_KOPF_SCHNITT.gilt).toBe('immer');
      for (const s of Object.values(KOPF_SCHNITT)) expect(s.gilt).toBe('hals-von-hinten');
    });

    it.each(faelle)('%s: Kopf am Hinterhaupt geschnitten', (_, optionen) => {
      expect(zeichenplan(G, optionen).kopfAnsatz).toBe('hinten');
    });

    it('Gegenprobe: ohne Skelett kommt der Hals stehend von unten an den gemalten Stumpf', () => {
      expect(zeichenplan(G, { pose: 'stehend' }).kopfAnsatz).toBe('unten');
    });
  });

  it('Skelett schlafend: Wirbelkette ohne Umschlag am umgelegten Schwanz (setzt durchgehend am Becken an)', () => {
    const G = REFERENZ_AUSSEHEN.glutdrache;
    expect(bauen(G, { pose: 'schlafend' }).schwanzWende).toBeGreaterThan(0);
    const umgeschlagen = (plan: Zeichenplan): number => {
      const q = plan.befehle.find((b) => b.name === 'koerper')!.netz.q;
      let n = 0;
      // je Querschnitt 7 Ecken (quer: 6) vom Rücken (q = 0) zum Bauch
      for (let i = 0; i + 6 < q.length; i += 7) if (q[i]! > q[i + 6]!) n++;
      return n;
    };
    expect(umgeschlagen(zeichenplan(G, { pose: 'schlafend', skelett: true }))).toBe(0);
    // Gegenprobe: Mit Fleisch ist der umgelegte Schwanz umgeschlagen (die Wende liegt verdeckt hinter dem Rumpf)
    expect(umgeschlagen(zeichenplan(G, { pose: 'schlafend' }))).toBeGreaterThan(0);
  });

  it('ist deterministisch', () => {
    for (const art of ARTEN) expect(zeichenplan(REFERENZ_AUSSEHEN[art])).toEqual(zeichenplan(structuredClone(REFERENZ_AUSSEHEN[art])));
  });

  it('nutzt für jede Art die passenden gemalten Teile', () => {
    const texturen = (art: ArtId | Aussehen): Set<string> => {
      const a = typeof art === 'string' ? REFERENZ_AUSSEHEN[art] : art;
      return new Set(zeichenplan(a).befehle.flatMap((b) => (b.material.textur ? [b.material.textur] : [])));
    };
    const glut = texturen('glutdrache');
    for (const t of ['kopf-kraeftig', 'koerper', 'glied', 'membran', 'horn', 'stachel', 'spaten', 'kralle']) expect(glut).toContain(t);
    expect(texturen('wyvern')).toContain('giftstachel');
    expect(texturen('funkendrache')).toContain('kopf-funke');
    const wurm = texturen('lindwurm');
    for (const t of ['kopf-wurm', 'koerper-gepanzert', 'platte']) expect(wurm).toContain(t);
    expect(wurm).not.toContain('koerper');
    const himmel = texturen('himmelsdrache');
    for (const t of ['kopf-himmel', 'geweih', 'maehne', 'quaste']) expect(himmel).toContain(t);
    expect(texturen({ ...structuredClone(REFERENZ_AUSSEHEN.glutdrache), schwanzSpitze: 'keule' })).toContain('keule');
  });

  it('Barthaare: gemalt beim Himmelskopf, sonst als Strähnen', () => {
    const namen = (a: Aussehen): string[] => zeichenplan(a).befehle.map((b) => b.name);
    expect(namen(REFERENZ_AUSSEHEN.himmelsdrache).some((n) => n.startsWith('barthaar'))).toBe(false);
    const wyvern = { ...structuredClone(REFERENZ_AUSSEHEN.wyvern), barthaare: 1.4 };
    expect(namen(wyvern).filter((n) => n.startsWith('barthaar'))).toHaveLength(2);
  });

  it('jeder Kopftyp hat eine eigene Kopfvorlage', () => {
    const koepfe = (['kraeftig', 'schlank', 'funke', 'wurm', 'himmel'] as const).map(
      (kopfTyp) => zeichenplan({ ...structuredClone(REFERENZ_AUSSEHEN.glutdrache), kopfTyp }).befehle.find((b) => b.name === 'kopf')?.material.textur,
    );
    expect(new Set(koepfe).size).toBe(5);
  });

  it('Funkendrache: Schillern im Material, vier Flughautfelder je Flügel', () => {
    const plan = zeichenplan(REFERENZ_AUSSEHEN.funkendrache);
    const koerper = plan.befehle.find((b) => b.name === 'koerper');
    expect(koerper?.material.schillern).toBeCloseTo(0.32);
    expect(plan.befehle.filter((b) => b.name.startsWith('fluegel-nah-haut'))).toHaveLength(4);
  });

  it('Grenzfälle: fluegel 0, hornLaenge 0, schwanzSpitze keine', () => {
    const basis = structuredClone(REFERENZ_AUSSEHEN.glutdrache);
    const plan = zeichenplan({ ...basis, fluegel: 0, hornLaenge: 0, schwanzSpitze: 'keine' });
    pruefePlan(plan);
    expect(plan.befehle.some((b) => b.name.startsWith('fluegel'))).toBe(false);
    expect(plan.befehle.some((b) => b.name === 'schwanzspitze')).toBe(false);
  });

  it('alle Teile im Manifest haben eine WebP-URL und Maße', () => {
    for (const n of TEIL_NAMEN) {
      expect(TEILE[n].url).toMatch(/\.webp$/);
      expect(TEILE[n].breite).toBeGreaterThan(0);
      expect(TEILE[n].hoehe).toBeGreaterThan(0);
    }
  });
});

describe('Zeichenplan – Zufallsdrachen (fast-check)', () => {
  const zahl = (min: number, max: number) => fc.double({ min, max, noNaN: true });
  const hsl = fc.record({ h: zahl(0, 360), s: zahl(0, 1), l: zahl(0, 1) });
  const aussehen: fc.Arbitrary<Aussehen> = fc.record({
    bauplan: fc.constantFrom('vierbeiner', 'wyvern', 'wurm', 'himmel'),
    rumpfLaenge: zahl(20, 400), rumpfDicke: zahl(5, 70), rumpfNeigung: zahl(-30, 30), rumpfWoelbung: zahl(-20, 20),
    rumpfWelle: zahl(0, 60), rumpfFrequenz: zahl(0, 4),
    beinHoehe: zahl(5, 200), beinDicke: zahl(0.2, 2),
    halsLaenge: zahl(10, 220), halsDicke: zahl(3, 40), halsWinkel: zahl(0, 90), halsS: zahl(0, 60),
    kopfLaenge: zahl(10, 120), kopfHoehe: zahl(5, 70), schnauze: zahl(0.5, 2), kopfWinkel: zahl(-45, 30),
    kopfTyp: fc.constantFrom('kraeftig', 'schlank', 'funke', 'wurm', 'himmel'),
    schwanzLaenge: zahl(20, 500), schwanzDicke: zahl(2, 45), schwanzSenkung: zahl(-20, 80), schwanzFrequenz: zahl(0, 4), schwanzPhase: zahl(-1, 1), schwanzRollung: zahl(0, 1),
    hornTyp: fc.constantFrom('gebogen', 'gerade', 'geweih', 'stummel'),
    hornLaenge: zahl(0, 140), hornBreite: zahl(0, 25), hornKruemmung: zahl(0, 2),
    kamm: fc.integer({ min: 0, max: 8 }), wangenStacheln: fc.integer({ min: 0, max: 5 }), zaehne: fc.boolean(), barthaare: zahl(0, 4),
    rueckenTyp: fc.constantFrom('stacheln', 'platten', 'maehne', 'keine'), rueckenGroesse: zahl(0, 40),
    schwanzSpitze: fc.constantFrom('spaten', 'stachel', 'keule', 'quaste', 'keine'), spitzenGroesse: zahl(0, 70),
    fluegel: zahl(0, 2), fluegelHebung: zahl(-20, 40), fluegelFinger: fc.constantFrom(3 as const, 4 as const), fluegelPaare: fc.constantFrom(1 as const, 2 as const),
    farbe: hsl, bauch: hsl, haut: hsl, horn: hsl, auge: hsl, maehne: fc.option(hsl, { nil: undefined }),
    muster: fc.record({ typ: fc.constantFrom('flecken', 'streifen', 'netz'), kontrast: zahl(0, 1), groesse: zahl(0.2, 3), farbe: hsl, seed: fc.integer({ min: 0, max: 1000 }) }),
    schillern: zahl(0, 1),
  }, { noNullPrototype: true }) as fc.Arbitrary<Aussehen>;

  it('stürzt nie ab und liefert nur endliche Netze', () => {
    fc.assert(fc.property(aussehen, (a) => {
      pruefePlan(zeichenplan(a));
    }), { numRuns: 60, seed: 4711 });
  }, 60_000);

  it('alle Posen und Boxtür-Varianten, Maul offen oder zu: endlich, nichts unter der Türkante', () => {
    const pose = fc.constantFrom(...POSEN, 'boxtuer' as const);
    const variante = fc.constantFrom('wach' as const, 'doesen' as const, 'fressen' as const);
    const kiefer = fc.option(zahl(-0.2, 1), { nil: undefined });
    fc.assert(fc.property(aussehen, pose, variante, zahl(0, 1), kiefer, (a, p, v, phase, k) => {
      const plan = zeichenplan(a, { pose: p, variante: v, phase, kieferWinkel: k });
      pruefePlan(plan);
      if (p === 'boxtuer') expect(plan.bbox.minY).toBe(0);
    }), { numRuns: 50, seed: 815 });
  }, 60_000);
});

describe('Geschlossene Augen', () => {
  it('ändern im Plan nur das Augenmaterial (die Gliederfigur leitet den Kopf mit geschlossenen Augen daraus ab)', () => {
    for (const art of ARTEN) {
      const geo = bauen(REFERENZ_AUSSEHEN[art], { pose: 'stehend' });
      const offen = zeichenplan(REFERENZ_AUSSEHEN[art], geo), zu = zeichenplan(REFERENZ_AUSSEHEN[art], { ...geo, augenZu: true });
      const ohneZu = (p: Zeichenplan): unknown => p.befehle.map((b) => ({ ...b, material: { ...b.material, auge: b.material.auge && { ...b.material.auge, zu: false } } }));
      expect(ohneZu(zu), art).toEqual(ohneZu(offen));
      expect(zu.befehle.some((b) => b.material.auge?.zu), art).toBe(true);
    }
  });
});
