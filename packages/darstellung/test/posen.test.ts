import { type Aussehen, type ArtId, type EiAussehen, type Pose, REFERENZ_AUSSEHEN } from '@drachen/kern';
import { describe, expect, it } from 'vitest';
import {
  POSEN, allePunkte, bauen, bildDaten, bildInhalt, bildRahmen, eiMuster, eiPlan, fluegelSchlag, fussBahn, haltungsprofil, netzGrenzen,
  weltZuBild, zeichenplan, type Geometrie, type Zeichenplan,
} from '../src/index.ts';
import { ersteUnendliche } from './hilfen.ts';

const ARTEN = Object.keys(REFERENZ_AUSSEHEN) as ArtId[];
const RUHE: Pose[] = ['stehend', 'liegend', 'schlafend', 'fressend'];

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

const schulterHoehe = (g: Geometrie): number => g.koerper.mitte[g.index.schulter]![1];
const tiefster = (g: Geometrie): number => Math.min(...allePunkte(g).map((p) => p[1]));

function pruefePlan(plan: Zeichenplan): void {
  for (const b of plan.befehle) {
    const ecken = b.netz.pos.length / 2;
    expect(b.netz.q.length, b.name).toBe(ecken);
    expect(b.netz.idx.length % 3, b.name).toBe(0);
    expect(Math.max(-1, ...b.netz.idx), b.name).toBeLessThan(ecken);
  }
  expect(ersteUnendliche(plan.befehle.map((b) => b.netz))).toBeNull();
  expect(ersteUnendliche({ bbox: plan.bbox, boden: plan.boden, anker: plan.anker, auge: plan.auge, portraet: plan.portraet })).toBeNull();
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
      for (const phase of [0, 0.37, 0.81]) {
        const g = bauen(a, { pose, phase });
        expect(ersteUnendliche(g), `${pose} ${phase}`).toBeNull();
        expect(g.pose).toBe(pose);
        pruefePlan(zeichenplan(a, { pose, phase }));
      }
    }
  });

  it.each(faelle)('%s: liegend und schlafend sind niedriger als stehend', (_, a) => {
    const stehend = bauen(a), liegend = bauen(a, { pose: 'liegend' }), schlafend = bauen(a, { pose: 'schlafend' });
    if (a.bauplan !== 'himmel') {
      expect(schulterHoehe(liegend)).toBeLessThan(schulterHoehe(stehend) * 0.9);
      expect(schulterHoehe(schlafend)).toBeLessThan(schulterHoehe(stehend) * 0.9);
    }
    expect(liegend.bbox.maxY).toBeLessThan(stehend.bbox.maxY);
    expect(schlafend.bbox.maxY).toBeLessThan(stehend.bbox.maxY);
    // der eingerollte Lindwurm türmt sich höher auf als der lang liegende
    if (a.bauplan !== 'wurm') expect(schlafend.bbox.maxY).toBeLessThanOrEqual(liegend.bbox.maxY + 1e-6);
  });

  it.each(faelle)('%s: Bodenposen stehen auf der Bodenlinie, nichts taucht ein', (_, a) => {
    for (const pose of [...RUHE, 'laufend' as const]) {
      const g = bauen(a, { pose, phase: 0.2 });
      if (g.schwebt) continue;
      const st = g.statur;
      // Krallenspitzen dürfen minimal eintauchen, sonst liegt alles über dem Boden
      expect(tiefster(g), pose).toBeGreaterThan(-2 * st);
      // … und irgendetwas berührt ihn (Füße bzw. Bauch)
      expect(tiefster(g), pose).toBeLessThan(3 * st);
      expect(g.boden.amBoden).toBe(true);
      expect(g.boden.von).toBeLessThanOrEqual(g.boden.bis);
    }
  });

  it.each(faelle)('%s: liegend ruht der Rumpf am Boden (die Brust auf den Ellbogen)', (_, a) => {
    const stehend = bauen(a);
    const rumpfUnten = (g: Geometrie): number => Math.min(...g.koerper.unten.slice(g.index.huefte, g.index.schulter + 1).map((p) => p[1]));
    for (const pose of ['liegend', 'schlafend'] as const) {
      const g = bauen(a, { pose });
      expect(rumpfUnten(g), pose).toBeLessThan(a.rumpfDicke * 0.2 + 2 * g.statur);
      // (der Lindwurm liegt auch im Stand mit dem Leib auf)
      if (!stehend.schwebt && haltungsprofil(a.bauplan).posen.stehend.leib === 'winkel') {
        expect(rumpfUnten(g), pose).toBeLessThan(rumpfUnten(stehend) * 0.5);
      }
    }
  });
});

describe('Posen – Einzelheiten', () => {
  it('fressend: der gemalte Kopf berührt vor dem Körper den Boden', () => {
    for (const art of ARTEN) {
      const a = REFERENZ_AUSSEHEN[art];
      const plan = zeichenplan(a, { pose: 'fressend' });
      const g = bauen(a, { pose: 'fressend' });
      expect(plan.kopfTief, art).not.toBeNull();
      expect(plan.kopfTief!, art).toBeGreaterThan(-1);
      expect(plan.kopfTief!, art).toBeLessThan(a.kopfLaenge * 0.12);
      expect(plan.auge![0], art).toBeGreaterThan(g.koerper.mitte[g.index.schulter]![0]);
    }
  });

  it('schlafend: Augen zu, Kopf ruht tief, Flügel angelegt, Schwanz umgelegt', () => {
    for (const art of ARTEN) {
      const a = REFERENZ_AUSSEHEN[art];
      const g = bauen(a, { pose: 'schlafend' });
      const plan = zeichenplan(a, { pose: 'schlafend' });
      expect(g.augenZu).toBe(true);
      expect(plan.befehle.find((b) => b.name === 'kopf')?.material.auge?.zu).toBe(true);
      expect(plan.kopfTief!, art).toBeLessThan(a.kopfHoehe * 0.4);
      if (g.fluegel) expect(g.fluegel.nah.art).toBe('angelegt');
      expect(g.schwanzWende, art).toBeGreaterThan(0);
      if (a.bauplan === 'wurm') {
        // Hufeisen: Der Schwanz liegt auf der fernen Seite (verdeckt weder Hals noch Kopf) und rollt die Spitze vor der
        // Schnauze ein; vorher lief er auf der nahen Seite über den Hals, danach ragte er als gerader Stab weit vor.
        expect(g.schwanzVorn, art).toBe(false);
        expect(plan.befehle.some((b) => b.name === 'schwanz-vorn'), art).toBe(false);
        const spitze = g.koerper.mitte[0]!;
        expect(spitze[0], art).toBeGreaterThan(g.koerper.mitte[g.index.schulter]![0]);
        expect(spitze[0], art).toBeLessThan(g.kopf.basis[0] + a.kopfLaenge * 1.1);
        expect(spitze[1], art).toBeLessThan(g.kopf.basis[1] + a.kopfHoehe * 0.5);
      } else {
        expect(g.schwanzVorn, art).toBe(true);
        expect(plan.befehle.some((b) => b.name === 'schwanz-vorn'), art).toBe(true);
      }
    }
    // wach: Augen offen
    expect(zeichenplan(REFERENZ_AUSSEHEN.glutdrache).befehle.find((b) => b.name === 'kopf')?.material.auge?.zu).toBe(false);
  });

  it('stehend bleibt die bisherige Seitenansicht', () => {
    const g = bauen(REFERENZ_AUSSEHEN.glutdrache);
    expect(g.pose).toBe('stehend');
    expect(g.kopfDrehung).toBe(0);
    expect(g.kopf.ansatz).toBe('unten');
    expect(g.fluegel?.nah.art).toBe('zeigen');
    expect(g.schwanzWende).toBe(0);
    expect(bauen(REFERENZ_AUSSEHEN.glutdrache, { pose: 'stehend' })).toEqual(g);
  });

  it('fliegend: schwebt, Flügel im Schlag, Beine angezogen', () => {
    const a = REFERENZ_AUSSEHEN.glutdrache;
    const g = bauen(a, { pose: 'fliegend', phase: 0.2 });
    expect(g.schwebt).toBe(true);
    expect(g.boden.amBoden).toBe(false);
    expect(g.fluegel?.nah.art).toBe('schlag');
    // Beine hängen nicht bis zur früheren Standhöhe herab
    const stand = bauen(a);
    expect(Math.min(...g.beine.nah.map((b) => b.zehe[1]))).toBeGreaterThan(Math.min(...stand.beine.nah.map((b) => b.zehe[1])) + a.beinHoehe * 0.3);
  });

  it('bewegte Posen: deterministisch, periodisch, fester Anker, Phase ändert das Bild', () => {
    for (const art of ARTEN) {
      for (const pose of ['fliegend', 'laufend'] as const) {
        const a = REFERENZ_AUSSEHEN[art];
        const g0 = bauen(a, { pose, phase: 0.3 });
        expect(bauen(structuredClone(a), { pose, phase: 0.3 })).toEqual(g0);
        // periodisch (bis auf Rundung der Phase)
        const g13 = bauen(a, { pose, phase: 1.3 });
        const abweichung = Math.max(...g13.koerper.mitte.flatMap((p, i) => [Math.abs(p[0] - g0.koerper.mitte[i]![0]), Math.abs(p[1] - g0.koerper.mitte[i]![1])]));
        expect(abweichung).toBeLessThan(1e-6);
        const g1 = bauen(a, { pose, phase: 0.8 });
        expect(g1.anker).toEqual(g0.anker);
        expect(g1).not.toEqual(g0);
      }
    }
  });

  it('Flügelschlag: kräftiger Abschlag, angewinkelter Aufschlag, ruhiges Gleiten', () => {
    expect(fluegelSchlag(0).hebung).toBeGreaterThan(60);
    const abschlag = [0.1, 0.2, 0.3].map((p) => fluegelSchlag(p));
    expect(abschlag.every((s) => s.streckung === 1)).toBe(true);
    expect(Math.min(...[0.38, 0.42, 0.46].map((p) => fluegelSchlag(p).hebung))).toBeLessThan(-45);
    expect(fluegelSchlag(0.7).streckung).toBeLessThan(0.8);
    const gleit = fluegelSchlag(0.55, 0, true);
    expect(gleit).toEqual(fluegelSchlag(0.05, 0, true));
    expect(gleit.wippen).toBe(0);
    // Fußbahn: erste Hälfte am Boden, dann angehoben
    expect(fussBahn(0.2).hub).toBe(0);
    expect(fussBahn(0.75).hub).toBeGreaterThan(0.9);
  });

  it('verändert das Aussehen nicht', () => {
    const a = structuredClone(REFERENZ_AUSSEHEN.wyvern);
    for (const pose of POSEN) zeichenplan(a, { pose, phase: 0.4 });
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

  it('gleicher Maßstab → Größenverhältnisse bleiben erhalten', () => {
    const glut = bildRahmen(bildInhalt(zeichenplan(REFERENZ_AUSSEHEN.glutdrache, { pose: 'liegend' })), { massstab: 0.8 });
    const funke = bildRahmen(bildInhalt(zeichenplan(REFERENZ_AUSSEHEN.funkendrache, { pose: 'liegend' })), { massstab: 0.8 });
    expect(funke.breite).toBeLessThan(glut.breite);
    expect(funke.hoehe).toBeLessThan(glut.hoehe);
  });

  it('schwebender Drache: Bodenpunkt liegt unterhalb des Bildes', () => {
    const plan = zeichenplan(REFERENZ_AUSSEHEN.himmelsdrache);
    const d = bildDaten(plan, bildRahmen(bildInhalt(plan), { massstab: 1 }));
    expect(plan.boden.amBoden).toBe(false);
    expect(d.boden[1]).toBeGreaterThan(d.hoehe);
  });

  it('Porträt: Kopf und Hals, Auge im Bild, feste Rahmengröße', () => {
    for (const art of ARTEN) {
      const plan = zeichenplan(REFERENZ_AUSSEHEN[art]);
      const p = bildInhalt(plan, { ausschnitt: 'portraet' });
      const ganz = plan.bbox;
      expect(p.maxX - p.minX, art).toBeLessThan(ganz.maxX - ganz.minX);
      const rahmen = bildRahmen(p, { ausschnitt: 'portraet', passend: { breite: 170, hoehe: 210 }, fest: true });
      expect(rahmen.breite).toBe(170);
      expect(rahmen.hoehe).toBe(210);
      const auge = weltZuBild(rahmen, plan.auge!);
      expect(auge[0], art).toBeGreaterThan(0);
      expect(auge[0], art).toBeLessThan(170);
      expect(auge[1], art).toBeGreaterThan(0);
      expect(auge[1], art).toBeLessThan(210);
    }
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
