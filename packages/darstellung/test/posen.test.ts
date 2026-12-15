import { type Aussehen, type ArtId, type EiAussehen, REFERENZ_AUSSEHEN } from '@drachen/kern';
import { describe, expect, it } from 'vitest';
import {
  POSEN, allePunkte, bauen, bildDaten, bildInhalt, bildRahmen, eiMuster, eiPlan, fluegelSchlag, fussBahn, netzGrenzen,
  weltZuBild, zeichenplan, type Geometrie, type Zeichenplan,
} from '../src/index.ts';
import { ersteUnendliche } from './hilfen.ts';

const ARTEN = Object.keys(REFERENZ_AUSSEHEN) as ArtId[];

/** Jungtier wie im Kern (`aussehenVon`): alle Längen mit dem Wachstumsfaktor. */
function jungtier(a: Aussehen, reife: number): Aussehen {
  const s = 0.35 + 0.65 * reife;
  const l = (x: number): number => x * s;
  return {
    ...structuredClone(a),
    rumpfLaenge: l(a.rumpfLaenge), rumpfDicke: l(a.rumpfDicke), beinHoehe: l(a.beinHoehe), halsLaenge: l(a.halsLaenge),
    halsDicke: l(a.halsDicke), kopfLaenge: l(a.kopfLaenge), kopfHoehe: l(a.kopfHoehe), schwanzLaenge: l(a.schwanzLaenge),
    schwanzDicke: l(a.schwanzDicke), hornLaenge: l(a.hornLaenge * reife), hornBreite: l(a.hornBreite),
    rueckenGroesse: l(a.rueckenGroesse), spitzenGroesse: l(a.spitzenGroesse),
  };
}

const tiefster = (g: Geometrie): number => Math.min(...allePunkte(g).map((p) => p[1]));

function pruefePlan(plan: Zeichenplan): void {
  for (const b of plan.befehle) {
    const ecken = b.netz.pos.length / 2;
    expect(b.netz.q.length, b.name).toBe(ecken);
    expect(b.netz.idx.length % 3, b.name).toBe(0);
    expect(Math.max(-1, ...b.netz.idx), b.name).toBeLessThan(ecken);
  }
  expect(ersteUnendliche(plan.befehle.map((b) => b.netz))).toBeNull();
  expect(ersteUnendliche({ bbox: plan.bbox, boden: plan.boden, anker: plan.anker, auge: plan.auge })).toBeNull();
}

describe('Posen – alle Baupläne, Referenzarten und Jungtiere', () => {
  const faelle: [string, Aussehen][] = [
    ...ARTEN.map((art): [string, Aussehen] => [art, REFERENZ_AUSSEHEN[art]]),
    ['glutdrache-schluepfling', jungtier(REFERENZ_AUSSEHEN.glutdrache, 0)],
    ['wyvern-jungdrache', jungtier(REFERENZ_AUSSEHEN.wyvern, 0.5)],
    ['lindwurm-schluepfling', jungtier(REFERENZ_AUSSEHEN.lindwurm, 0.1)],
  ];

  it.each(faelle)('%s: jede Pose liefert endliche Geometrie und einen gültigen Zeichenplan', (_, a) => {
    for (const pose of POSEN) {
      const g = bauen(a, { pose });
      expect(ersteUnendliche(g), pose).toBeNull();
      expect(g.pose).toBe(pose);
      pruefePlan(zeichenplan(a, { pose }));
    }
  });

  it.each(faelle)('%s: stehend auf der Bodenlinie, nichts taucht ein', (_, a) => {
    const g = bauen(a);
    if (g.schwebt) return;
    const st = g.statur;
    // Krallenspitzen dürfen minimal eintauchen, sonst liegt alles über dem Boden
    expect(tiefster(g)).toBeGreaterThan(-2 * st);
    // … und irgendetwas berührt ihn (Füße bzw. Leib)
    expect(tiefster(g)).toBeLessThan(3 * st);
    expect(g.boden.amBoden).toBe(true);
    expect(g.boden.von).toBeLessThanOrEqual(g.boden.bis);
  });

});

describe('Posen – Einzelheiten', () => {
  it('stehend bleibt die bisherige Seitenansicht', () => {
    const g = bauen(REFERENZ_AUSSEHEN.glutdrache);
    expect(g.pose).toBe('stehend');
    expect(g.kopfDrehung).toBe(0);
    expect(g.kopf.ansatz).toBe('unten');
    expect(g.fluegel?.nah.art).toBe('zeigen');
    expect(zeichenplan(REFERENZ_AUSSEHEN.glutdrache).befehle.find((b) => b.name === 'kopf')?.material.auge?.zu).toBeFalsy();
    expect(bauen(REFERENZ_AUSSEHEN.glutdrache, { pose: 'stehend' })).toEqual(g);
  });

  it('fliegend: schwebt, Flügel im Schlag, Beine angezogen', () => {
    const a = REFERENZ_AUSSEHEN.glutdrache;
    const g = bauen(a, { pose: 'fliegend' });
    expect(g.schwebt).toBe(true);
    expect(g.boden.amBoden).toBe(false);
    expect(g.fluegel?.nah.art).toBe('schlag');
    // Beine hängen nicht bis zur früheren Standhöhe herab
    const stand = bauen(a);
    expect(Math.min(...g.beine.nah.map((b) => b.zehe[1]))).toBeGreaterThan(Math.min(...stand.beine.nah.map((b) => b.zehe[1])) + a.beinHoehe * 0.3);
  });

  it('Flügelschlag: kräftiger Abschlag, angewinkelter Aufschlag', () => {
    expect(fluegelSchlag(0).hebung).toBeGreaterThan(60);
    const abschlag = [0.1, 0.2, 0.3].map((p) => fluegelSchlag(p));
    expect(abschlag.every((s) => s.streckung === 1)).toBe(true);
    expect(Math.min(...[0.38, 0.42, 0.46].map((p) => fluegelSchlag(p).hebung))).toBeLessThan(-45);
    expect(fluegelSchlag(0.7).streckung).toBeLessThan(0.8);
    // Fußbahn: erste Hälfte am Boden, dann angehoben
    expect(fussBahn(0.2).hub).toBe(0);
    expect(fussBahn(0.75).hub).toBeGreaterThan(0.9);
  });

  it('verändert das Aussehen nicht', () => {
    const a = structuredClone(REFERENZ_AUSSEHEN.wyvern);
    for (const pose of POSEN) zeichenplan(a, { pose });
    expect(a).toEqual(REFERENZ_AUSSEHEN.wyvern);
  });
});

describe('Bild-Export: Layout und Metadaten', () => {
  it('fester Maßstab: Bodenpunkt auf der Unterkante, Größe passt zum Maßstab', () => {
    const plan = zeichenplan(REFERENZ_AUSSEHEN.glutdrache);
    const rahmen = bildRahmen(bildInhalt(plan), { massstab: 0.5, rand: 2, dichte: 2 });
    const d = bildDaten(plan, rahmen);
    expect(d.massstab).toBe(0.5);
    expect(d.weltProPixel).toBeCloseTo(2);
    expect(d.breite).toBeCloseTo((plan.bbox.maxX - plan.bbox.minX) * 0.5 + 4, 0);
    // der Boden (y = 0) ist die Unterkante des Inhalts (bis auf minimal eintauchende Krallen): Bildhöhe minus Rand
    expect(d.boden[1]).toBeLessThanOrEqual(d.hoehe - 2 + 0.01);
    expect(d.boden[1]).toBeGreaterThanOrEqual(d.hoehe - 2 + plan.bbox.minY * 0.5 - 0.6);
    expect(d.boden[0]).toBeGreaterThan(0);
    expect(d.boden[0]).toBeLessThan(d.breite);
    expect(d.auflage[0]).toBeLessThanOrEqual(d.boden[0] + 1e-6);
    expect(d.auflage[1]).toBeGreaterThanOrEqual(d.boden[0] - 1e-6);
    // ganze Gerätepixel
    expect(Number.isInteger(d.breite * 2)).toBe(true);
  });

  it('feste Größe mit aufBoden: Jede Art steht auf der Unterkante, die freie Höhe liegt darüber', () => {
    for (const art of ARTEN) {
      const inhalt = bildInhalt(zeichenplan(REFERENZ_AUSSEHEN[art]));
      const passend = { breite: 480, hoehe: 360 };
      const mitte = bildRahmen(inhalt, { passend, fest: true, rand: 0 });
      const boden = bildRahmen(inhalt, { passend, fest: true, rand: 0, aufBoden: true });
      expect(boden.welt.minY, art).toBeCloseTo(inhalt.minY, 6);
      expect(boden.welt.maxY - boden.welt.minY, art).toBeCloseTo(mitte.welt.maxY - mitte.welt.minY, 6);
      expect(boden.massstab, art).toBe(mitte.massstab);
    }
  });

  it('gleicher Maßstab → Größenverhältnisse bleiben erhalten', () => {
    const glut = bildRahmen(bildInhalt(zeichenplan(REFERENZ_AUSSEHEN.glutdrache)), { massstab: 0.8 });
    const funke = bildRahmen(bildInhalt(zeichenplan(REFERENZ_AUSSEHEN.funkendrache)), { massstab: 0.8 });
    expect(funke.breite).toBeLessThan(glut.breite);
    expect(funke.hoehe).toBeLessThan(glut.hoehe);
  });

  it('schwebender Drache: Bodenpunkt liegt unterhalb des Bildes', () => {
    const plan = zeichenplan(REFERENZ_AUSSEHEN.himmelsdrache);
    const d = bildDaten(plan, bildRahmen(bildInhalt(plan), { massstab: 1 }));
    expect(plan.boden.amBoden).toBe(false);
    expect(d.boden[1]).toBeGreaterThan(d.hoehe);
  });
});

describe('Eier', () => {
  const ei: EiAussehen = {
    schale: { h: 14, s: 0.6, l: 0.52 }, zeichnung: { h: 2, s: 0.6, l: 0.26 }, muster: 'gesprenkelt', kontrast: 0.7,
    groesse: 60, form: 0.74, glanz: 0.4, seed: 11,
  };
  const klein = { breite: 48, hoehe: 64, cache: false } as const;

  it('Zeichnung: deterministisch, je Seed und Muster verschieden, glatt ohne Zeichnung', () => {
    for (const typ of ['gesprenkelt', 'gestreift', 'marmoriert'] as const) {
      const a = eiMuster(typ, 5, 0.74, klein), b = eiMuster(typ, 5, 0.74, klein);
      expect(Array.from(a.daten)).toEqual(Array.from(b.daten));
      expect(Array.from(eiMuster(typ, 6, 0.74, klein).daten)).not.toEqual(Array.from(a.daten));
      const deckung = a.daten.reduce((x, v) => x + (v > 128 ? 1 : 0), 0) / a.daten.length;
      expect(deckung, typ).toBeGreaterThan(0.01);
      expect(deckung, typ).toBeLessThan(0.7);
    }
    expect(eiMuster('glatt', 5, 0.74, klein).daten.every((v) => v === 0)).toBe(true);
    for (const seed of [0, -3, 2.5, Number.NaN]) expect(eiMuster('marmoriert', seed, 0.7, klein).daten).toHaveLength(48 * 64);
  });

  it('Plan: Größe und Form aus EiAussehen, steht auf dem Boden', () => {
    for (const form of [0.6, 0.85]) {
      const plan = eiPlan({ ...ei, form, groesse: 50 });
      const schale = netzGrenzen(plan.befehle.find((b) => b.name === 'ei')!.netz)!;
      expect(schale.minY).toBeCloseTo(0, 0);
      expect(schale.maxY).toBeGreaterThan(49);
      expect(schale.maxY).toBeLessThan(52);
      expect((schale.maxX - schale.minX) / 50).toBeGreaterThan(form * 0.98);
      expect((schale.maxX - schale.minX) / 50).toBeLessThan(form * 1.05);
      expect(plan.boden.x).toBe(0);
      expect(plan.muster).toEqual({ art: 'ei', typ: 'gesprenkelt', seed: 11, form });
    }
    expect(eiPlan(ei)).toEqual(eiPlan(structuredClone(ei)));
    // Glanzlicht nur bei glänzender Schale
    expect(eiPlan({ ...ei, glanz: 0 }).befehle.some((b) => b.name.startsWith('glanz'))).toBe(false);
    expect(eiPlan({ ...ei, glanz: 0.8 }).befehle.some((b) => b.name.startsWith('glanz'))).toBe(true);
    expect(ersteUnendliche(eiPlan({ ...ei, groesse: Number.NaN, form: Number.NaN, glanz: Number.NaN }).befehle.map((b) => b.netz))).toBeNull();
  });
});
