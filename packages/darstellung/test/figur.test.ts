import { type Aussehen, type ArtId, REFERENZ_AUSSEHEN, berechneAussehen, erzeugeGruender, erzeugeNachkomme, erzeugeZufall } from '@drachen/kern';
import { describe, expect, it } from 'vitest';
import {
  type Bewegung, type Gliederfigur, type Mat, type Punkt,
  ALLE_MORPHS, BEWEGUNGEN, EINS, auf, dehne, dreheUm, gliederfigur, haltungVon, loese, mal, mische, ruheStellung, schiebe, schlagAnteil, stellung,
  weltAbbildung,
} from '../src/index.ts';
import { KAMPF_BEWEGUNG, kampfStellung } from '../src/figur/kampf.ts';
import { KAMPF_BEWEGUNGEN } from '../src/figur/kampf-namen.ts';
import { gemischt } from '../src/figur/haut.ts';
import { halsSenkung } from '../src/figur/bewegung-hilfen.ts';
import { GLEITDAUER } from '../src/figur/bewegung.ts';
import { alleZahlen, ersteUnendliche } from './hilfen.ts';

const ARTEN = Object.keys(REFERENZ_AUSSEHEN) as ArtId[];
const BEWEGT = BEWEGUNGEN.filter((b) => b.id !== 'still' && b.haltung === 'stehend').map((b) => b.id);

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

const gruender = (art: ArtId, seed: number, geschlecht: 'weiblich' | 'maennlich') =>
  erzeugeGruender(art, erzeugeZufall(seed), { id: `test-${art}-${seed}`, geschlecht });
const mischling = erzeugeNachkomme(gruender('glutdrache', 101, 'weiblich'), gruender('funkendrache', 202, 'maennlich'), erzeugeZufall(606));

const FAELLE: [string, Aussehen][] = [
  ...ARTEN.map((art): [string, Aussehen] => [art, REFERENZ_AUSSEHEN[art]]),
  ['mischling', berechneAussehen(mischling.genom, { musterSeed: mischling.musterSeed })],
  ['glutdrache-schluepfling', jungtier(REFERENZ_AUSSEHEN.glutdrache, 0)],
  ['wyvern-jungdrache', jungtier(REFERENZ_AUSSEHEN.wyvern, 0.5)],
  ['lindwurm-schluepfling', jungtier(REFERENZ_AUSSEHEN.lindwurm, 0.1)],
  ['himmelsdrache-jungdrache', jungtier(REFERENZ_AUSSEHEN.himmelsdrache, 0.4)],
  ['wyvern-urschwinge', { ...REFERENZ_AUSSEHEN.wyvern, fluegelPaare: 2 }],
];
const FIGUREN = new Map(FAELLE.map(([name, a]) => [name, gliederfigur(a)]));
const figur = (name: string): Gliederfigur => FIGUREN.get(name)!;
const NAMEN = FAELLE.map(([name]) => name);

const abstand = (a: Punkt, b: Punkt): number => Math.hypot(a[0] - b[0], a[1] - b[1]);
const gleich = (m: Mat, n: Mat, eps = 1e-9): boolean => m.every((x, i) => Math.abs(x - n[i]!) <= eps);

describe('Matrizen', () => {
  it('Drehung um einen Punkt lässt ihn fest und erhält Abstände', () => {
    const p: Punkt = [3, -2], q: Punkt = [10, 5];
    const m = dreheUm(p, 0.7);
    expect(abstand(auf(m, p), p)).toBeLessThan(1e-12);
    expect(abstand(auf(m, q), p)).toBeCloseTo(abstand(q, p), 10);
  });

  it('mal verkettet: erst die rechte, dann die linke Abbildung', () => {
    const p: Punkt = [1, 2];
    const m = mal(schiebe(5, 0), dreheUm([0, 0], Math.PI / 2));
    expect(auf(m, p)[0]).toBeCloseTo(3, 10);
    expect(auf(m, p)[1]).toBeCloseTo(1, 10);
    expect(gleich(mal(EINS, m), m)).toBe(true);
  });

  it('Dehnung mit Faktor 1 ist die Identität, quer dehnt senkrecht zur Richtung', () => {
    expect(gleich(dehne([4, 4], 0.3, 1, 1), EINS, 1e-12)).toBe(true);
    const m = dehne([0, 0], 0, 1, 2);
    expect(auf(m, [3, 1])).toEqual([3, 2]);
  });

  it('weltAbbildung setzt den Bodenpunkt und spiegelt auf Wunsch', () => {
    expect(auf(weltAbbildung(2, [100, 300], 10), [10, 0])).toEqual([100, 300]);
    expect(auf(weltAbbildung(2, [100, 300], 10), [15, 20])).toEqual([110, 260]);
    expect(auf(weltAbbildung(2, [100, 300], 10, true), [15, 20])).toEqual([90, 260]);
  });
});

describe('Gliederfigur – Aufbau', () => {
  it.each(NAMEN)('%s: endliche Werte, jedes Teil hat eine Ebene', (name) => {
    const f = figur(name);
    expect(ersteUnendliche(f.teile.map((t) => ({ gelenk: t.gelenk, klammer: t.klammer, formen: t.formen })))).toBeNull();
    expect(ersteUnendliche({ rahmen: f.rahmen, schnauze: f.schnauze, bauchTief: f.bauchTief })).toBeNull();
    for (const t of f.teile) expect(f.ebenen[t.ebene], t.name).toBeDefined();
    expect(f.ebenen.leib!.length).toBeGreaterThan(0);
    expect(f.ebenen.kopf!.length).toBeGreaterThan(0);
    expect(f.kopfZu.length).toBe(f.ebenen.kopf!.length);
  });

  it.each(NAMEN)('%s: kein sichtbarer Befehl des Zeichenplans geht verloren oder liegt doppelt', (name) => {
    const f = figur(name);
    const verteilt = Object.values(f.ebenen).flat();
    const sichtbar = f.plan.befehle.filter((b) => !b.schatten && !b.name.endsWith('-schatten'));
    expect(new Set(verteilt).size).toBe(verteilt.length);
    expect(sichtbar.filter((b) => !verteilt.includes(b)).map((b) => b.name)).toEqual([]);
  });

  it.each(NAMEN)('%s: die Zeichenreihenfolge nennt jedes Teil genau einmal', (name) => {
    const f = figur(name);
    // der Unterkiefer wird mit dem Kopf gezeichnet
    expect([...f.reihenfolge, f.kiefer!.teil].sort((x, y) => x - y)).toEqual(f.teile.map((_, i) => i));
  });

  it.each(NAMEN)('%s: Leibkette aus Schwanz, Rumpf und Hals; Beine und Flügel hängen am Rumpf', (name) => {
    const f = figur(name);
    expect(f.schwanzTeile).toBeGreaterThanOrEqual(3);
    expect(f.halsTeile).toBeGreaterThanOrEqual(2);
    expect(f.wurzel).toBeGreaterThanOrEqual(f.schwanzTeile);
    expect(f.wurzel).toBeLessThan(f.leib.length - f.halsTeile);
    for (const b of [...f.beine, ...f.fluegel]) {
      expect(b.eltern).toBeGreaterThanOrEqual(f.schwanzTeile);
      expect(b.eltern).toBeLessThan(f.leib.length - f.halsTeile);
    }
    expect(f.beine.length).toBe(f.geo.beine.nah.length + f.geo.beine.fern.length);
    expect(f.fluegel.length).toBe((f.geo.fluegel ? 2 : 0) + (f.geo.hinterfluegel ? 2 : 0));
    expect(f.spitze >= 0).toBe(f.geo.spitze !== null && f.ebenen.spitze !== undefined);
  });

  it.each(NAMEN)('%s: alle Schnittformen liegen im Rahmen', (name) => {
    const f = figur(name), r = f.rahmen;
    for (const t of f.teile) {
      expect(t.gelenk[0], t.name).toBeGreaterThan(r.minX);
      expect(t.gelenk[0], t.name).toBeLessThan(r.maxX);
      expect(t.gelenk[1], t.name).toBeGreaterThan(r.minY);
      expect(t.gelenk[1], t.name).toBeLessThan(r.maxY);
    }
  });

  it('ist deterministisch', () => {
    const a = gliederfigur(REFERENZ_AUSSEHEN.glutdrache), b = gliederfigur(REFERENZ_AUSSEHEN.glutdrache);
    expect(a.teile.map((t) => [t.name, t.gelenk, t.klammer])).toEqual(b.teile.map((t) => [t.name, t.gelenk, t.klammer]));
    expect(a.reihenfolge).toEqual(b.reihenfolge);
  });

  it('schlangenförmige Drachen haben einen gegliederten Rumpf, die anderen einen starren', () => {
    const rumpf = (f: Gliederfigur): number => f.leib.length - f.schwanzTeile - f.halsTeile;
    expect(rumpf(figur('glutdrache'))).toBe(1);
    expect(rumpf(figur('wyvern'))).toBe(1);
    expect(rumpf(figur('lindwurm'))).toBeGreaterThan(1);
    expect(rumpf(figur('himmelsdrache'))).toBeGreaterThan(1);
  });

  it('Skelett: Becken und Schulterblatt sitzen fest am Rumpf, unter dem Bein, die Rippen nur im Rumpf', () => {
    const f = gliederfigur(REFERENZ_AUSSEHEN.glutdrache, { skelett: true });
    expect(f.beine.length).toBeGreaterThan(0);
    for (const b of f.beine) {
      expect(b.guertel, f.teile[b.oben]!.name).toBeGreaterThanOrEqual(0);
      expect(f.reihenfolge.indexOf(b.guertel)).toBeLessThan(f.reihenfolge.indexOf(b.oben));
      expect(f.ebenen[f.teile[b.guertel]!.ebene]!.length).toBeGreaterThan(0);
    }
    const l = loese(f, stellung(f, 'gehen', 0.4));
    for (const b of f.beine) expect(l.lage[b.guertel]).toEqual(l.lage[f.leib[b.eltern]!]);
    const mitRippen = f.leib.filter((t) => f.ebenen[f.teile[t]!.ebene]!.some((x) => x.name === 'koerper-rippen'));
    expect(mitRippen).toEqual(f.leib.slice(f.schwanzTeile, f.leib.length - f.halsTeile));
    // ohne Skelett kein Gürtel
    expect(figur('glutdrache').beine.every((b) => b.guertel === -1)).toBe(true);
  });

  it('Skelett: Am geknickten Hals läuft die Wirbelkette nicht als gerader Stummel über das nächste Halsteil hinaus', () => {
    // Die Wirbelkette liegt am Rücken (obere Kante des Leibstreifens). Die Rückenkante der Lasche eines Halsteils muss in
    // jeder Stellung an der Rückenkante des nächsten Teils enden; ragt sie weiter, steht eine zweite Wirbelreihe neben
    // der abknickenden Kette (Abwehr: Hals steil von oben, Kopf nach unten).
    const f = gliederfigur({ ...REFERENZ_AUSSEHEN.glutdrache, kopfTyp: 'schlank' }, { skelett: true });
    const ruecken = (t: number): Punkt[] => {
      const form = f.teile[t]!.formen?.[0];
      if (form?.art !== 'vieleck') throw new Error(`${f.teile[t]!.name}: kein Streifen`);
      return form.punkte.slice(0, form.punkte.length / 2);
    };
    const abstand = (p: Punkt, linie: Punkt[]): number => Math.min(...linie.slice(1).map((b, i) => {
      const a = linie[i]!, d: Punkt = [b[0] - a[0], b[1] - a[1]];
      const u = Math.max(0, Math.min(1, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2 || 1)));
      return Math.hypot(p[0] - a[0] - u * d[0], p[1] - a[1] - u * d[1]);
    }));
    const stellungen: [string, ReturnType<typeof stellung>][] = [
      ...KAMPF_BEWEGUNGEN.map((b): [string, ReturnType<typeof stellung>] => [b, kampfStellung(f, b, KAMPF_BEWEGUNG[b].bleibt ? KAMPF_BEWEGUNG[b].dauer : KAMPF_BEWEGUNG[b].hoehepunkt)]),
      ...BEWEGT.map((b): [string, ReturnType<typeof stellung>] => [b, stellung(f, b, 1)]),
    ];
    const hals = f.leib.slice(f.leib.length - f.halsTeile - 1);
    for (const [name, s] of stellungen) {
      const l = loese(f, s);
      for (let k = 0; k + 1 < hals.length; k++) {
        const a = hals[k]!, b = hals[k + 1]!;
        const ra = ruecken(a), rb = ruecken(b);
        const spitze = auf(l.lage[a]!, ra.at(-1)!);
        // Maß: halber Leibdurchmesser am Gelenk des nächsten Teils (Abstand Rückenkante – Gelenk)
        const r = Math.hypot(rb[0]![0] - f.teile[b]!.gelenk[0], rb[0]![1] - f.teile[b]!.gelenk[1]);
        const d = abstand(spitze, rb.map((p) => auf(l.lage[b]!, p)));
        expect(d / r, `${name}: ${f.teile[a]!.name} → ${f.teile[b]!.name}`).toBeLessThan(0.2);
      }
    }
  });

  it('Optionen: Zahl der Schwanz- und Halsglieder', () => {
    const f = gliederfigur(REFERENZ_AUSSEHEN.glutdrache, { schwanzTeile: 4, halsTeile: 3 });
    expect(f.schwanzTeile).toBe(4);
    expect(f.halsTeile).toBe(3);
  });
});

describe('Stellung lösen', () => {
  it.each(NAMEN)('%s: in der Ruhestellung liegt jedes Teil an seinem Platz', (name) => {
    const f = figur(name), l = loese(f, ruheStellung(f));
    // die Beine werden auch in Ruhe rückwärts gelöst; ein fast gestrecktes Bein darf um Bruchteile nachgeben
    const tol = 0.02 * f.geo.statur + 0.5;
    f.teile.forEach((t, i) => expect(abstand(auf(l.lage[i]!, t.gelenk), t.gelenk), t.name).toBeLessThan(tol));
    for (const i of [...f.leib, f.kopf]) expect(gleich(l.lage[i]!, EINS, 1e-9), f.teile[i]!.name).toBe(true);
    expect(l.augenZu).toBe(false);
  });

  it.each(NAMEN)('%s: jede Bewegung liefert zu jeder Zeit endliche Lagen', (name) => {
    const flug = gliederfigur(FAELLE.find(([n]) => n === name)![1], { haltung: 'fliegend' });
    for (const b of BEWEGUNGEN.filter((x) => x.id !== 'still')) {
      const f = b.haltung === 'fliegend' ? flug : figur(name);
      for (const t of [0, 0.37, 2.6, 7.3]) expect(ersteUnendliche(loese(f, stellung(f, b.id, t)).lage), `${b.id} t=${t}`).toBeNull();
    }
  });

  it.each(NAMEN)('%s: Glieder bleiben am Gelenk verbunden, Knochen behalten ihre Länge', (name) => {
    const f = figur(name);
    for (const b of BEWEGT) {
      for (const t of [0.3, 1.7, 4.1, 6.5, 9.2]) {
        // Wende (Kampf): Sie staucht die ganze Figur in x; Verbindungen und Längen werden ohne sie geprüft (die Wende
        // selbst prüft kampf.test.ts)
        const p = stellung(f, b, t), l = loese(f, { ...p, wende: 0 });
        const wo = `${b} t=${t}`;
        const laenge = abstand;
        // Leibkette: das Gelenk eines Glieds liegt dort, wo es sein Nachbar zur Wurzel hin hinträgt
        for (let k = 0; k < f.leib.length; k++) {
          if (k === f.wurzel) continue;
          const ich = f.leib[k]!, eltern = f.leib[k < f.wurzel ? k + 1 : k - 1]!;
          const g = f.teile[ich]!.gelenk;
          expect(abstand(auf(l.lage[ich]!, g), auf(l.lage[eltern]!, g)), `${wo} ${f.teile[ich]!.name}`).toBeLessThan(1e-6);
        }
        const hals = f.leib[f.leib.length - 1]!, kg = f.teile[f.kopf]!.gelenk;
        expect(abstand(auf(l.lage[f.kopf]!, kg), auf(l.lage[hals]!, kg)), `${wo} kopf`).toBeLessThan(1e-6);
        // der Kamm klebt an der Haut seines Fußes; gesträubt (Kampf) hebt er sich höchstens um seinen Hub ab
        for (const x of f.anhang) {
          const fuss = gemischt(l.lage, x.gewicht);
          if (p.fein.schuppen === 0) expect(l.lage[x.teil], wo).toEqual(fuss);
          else expect(abstand(auf(l.lage[x.teil]!, f.teile[x.teil]!.gelenk), auf(fuss, f.teile[x.teil]!.gelenk)), wo).toBeLessThanOrEqual(x.hub * 1.001 + 1e-9);
        }
        // Beine: Hüfte am Leib, Knie und Knöchel verbunden, Längen erhalten
        for (const r of f.beine) {
          const bein = r.bein;
          const huefte = auf(l.lage[r.oben]!, bein.anker), knie = auf(l.lage[r.oben]!, bein.knie), knoechel = auf(l.lage[r.unten]!, bein.knoechel);
          expect(abstand(huefte, auf(l.lage[f.leib[r.eltern]!]!, bein.anker)), `${wo} Hüfte`).toBeLessThan(1e-6);
          expect(abstand(knie, auf(l.lage[r.unten]!, bein.knie)), `${wo} Knie`).toBeLessThan(1e-6);
          expect(abstand(knoechel, auf(l.lage[r.fuss]!, bein.knoechel)), `${wo} Knöchel`).toBeLessThan(1e-6);
          expect(laenge(huefte, knie), `${wo} Oberschenkel`).toBeCloseTo(abstand(bein.anker, bein.knie), 6);
          expect(laenge(knie, knoechel), `${wo} Unterschenkel`).toBeCloseTo(abstand(bein.knie, bein.knoechel), 6);
        }
        // Flügel: Wurzel am Leib, Hand am Handgelenk
        for (const r of f.fluegel) {
          expect(abstand(auf(l.lage[r.innen]!, r.fluegel.R), auf(l.lage[f.leib[r.eltern]!]!, r.fluegel.R)), `${wo} Flügelwurzel`).toBeLessThan(1e-6);
          if (r.hand >= 0) expect(abstand(auf(l.lage[r.hand]!, r.fluegel.W), auf(l.lage[r.innen]!, r.fluegel.W)), `${wo} Hand`).toBeLessThan(1e-6);
        }
        expect(ersteUnendliche({ lage: l.lage, zeichnen: l.zeichnen })).toBeNull();
      }
    }
  });

  it.each(NAMEN.filter((n) => figur(n).geo.boden.amBoden))('%s: beim Gehen sinkt kein Knöchel unter seine Standhöhe', (name) => {
    const f = figur(name);
    for (let t = 0; t < 2.2; t += 0.11) {
      const l = loese(f, stellung(f, 'gehen', t));
      for (const r of f.beine) expect(auf(l.lage[r.fuss]!, r.bein.knoechel)[1], `t=${t}`).toBeGreaterThan(r.bein.knoechel[1] - 0.01);
    }
  });

  it('Mischen: an den Enden die Ausgangsstellungen, dazwischen linear', () => {
    const f = figur('glutdrache');
    const a = stellung(f, 'gehen', 0.4), b = stellung(f, 'schlafen', 5);
    const zahlen = (x: unknown): number[] => alleZahlen(x).map((z) => z.zahl);
    zahlen(mische(a, b, 0)).forEach((z, i) => expect(z).toBeCloseTo(zahlen(a)[i]!, 9));
    zahlen(mische(a, b, 1)).forEach((z, i) => expect(z).toBeCloseTo(zahlen(b)[i]!, 9));
    const m = mische(a, b, 0.5);
    expect(m.dy).toBeCloseTo((a.dy + b.dy) / 2, 10);
    expect(m.vorn[0]).toBeCloseTo((a.vorn[0]! + b.vorn[0]!) / 2, 10);
    expect(m.fuss[0]!.dx).toBeCloseTo((a.fuss[0]!.dx + b.fuss[0]!.dx) / 2, 10);
  });

  it('Papierwackeln ist je Bildtakt fest und ohne Stärke aus', () => {
    const f = figur('funkendrache'), p = ruheStellung(f);
    const a = loese(f, p, { wackeln: 0.01, takt: 3 }), b = loese(f, p, { wackeln: 0.01, takt: 3 }), c = loese(f, p, { wackeln: 0.01, takt: 4 });
    expect(a.lage).toEqual(b.lage);
    expect(a.lage).not.toEqual(c.lage);
    expect(gleich(loese(f, p, { wackeln: 0, takt: 3 }).lage[f.kopf]!, EINS)).toBe(true);
  });
});

describe('Bewegungen', () => {
  it.each(NAMEN)('%s: Standbild ist die Ruhestellung', (name) => {
    const f = figur(name);
    expect(stellung(f, 'still', 2.5)).toEqual(ruheStellung(f));
  });

  it.each(NAMEN)('%s: Fressen senkt die Schnauze zum Boden, Schlafen legt den Rumpf ab und schließt die Augen', (name) => {
    const f = figur(name), st = f.geo.statur;
    const schnauze = (b: Bewegung, t: number): number => auf(loese(f, stellung(f, b, t)).lage[f.kopf]!, f.schnauze)[1];
    const inRuhe = schnauze('still', 0);
    expect(schnauze('fressen', 3)).toBeLessThan(Math.max(8 * st, inRuhe * 0.6));
    const schlaf = stellung(f, 'schlafen', 5);
    expect(schlaf.augenZu).toBe(1);
    expect(schlaf.dy).toBeLessThanOrEqual(0.7 * st);
    expect(schnauze('schlafen', 5)).toBeLessThan(inRuhe);
  });

  it.each(NAMEN)('%s: im Schlaf biegt sich der Hals vorn auf, der Kopf knickt weniger als bei gleichmäßiger Beugung (L3 D)', (name) => {
    const f = figur(name);
    const p = stellung(f, 'schlafen', 5), l = loese(f, p);
    const schnauze = auf(l.lage[f.kopf]!, f.schnauze)[1];
    // Vergleich: derselbe Schlaf mit gleichmäßig gebeugtem Hals, Schnauze gleich tief
    const gleichmaessig = halsSenkung(f, p, schnauze, 0.92, 0);
    expect(p.kopf).toBeLessThan(0.85 * 0.92 * gleichmaessig);
    // die Schnauze liegt nicht unter dem Boden, auch kein Halsgelenk
    expect(schnauze).toBeGreaterThanOrEqual(0);
    for (const ti of f.leib.slice(f.leib.length - f.halsTeile)) expect(auf(l.lage[ti]!, f.teile[ti]!.gelenk)[1]).toBeGreaterThanOrEqual(0);
  });

  it.each(NAMEN)('%s: Gehen und Flügelschlag wiederholen sich', (name) => {
    const f = figur(name);
    const ohneBlinzeln = { ...ALLE_MORPHS, blinzeln: false };
    for (const [b, periode] of [['gehen', 2.2], ['fluegel', 1.2]] as const) {
      const p = stellung(f, b, 0.37, ohneBlinzeln), q = stellung(f, b, 0.37 + periode, ohneBlinzeln);
      expect(q.dy).toBeCloseTo(p.dy, 6);
      expect(q.fluegelInnen).toBeCloseTo(p.fluegelInnen, 6);
      q.hinten.forEach((w, i) => expect(w).toBeCloseTo(p.hinten[i]!, 6));
      q.fuss.forEach((x, i) => expect(x.dx).toBeCloseTo(p.fuss[i]!.dx, 6));
    }
  });

  it('die Abfolge blendet ohne Sprung von einer Bewegung in die nächste', () => {
    const f = figur('glutdrache');
    const kopf = (t: number): Punkt => auf(loese(f, stellung(f, 'abfolge', t)).lage[f.kopf]!, f.schnauze);
    // Wechsel Ruhe → Gehen bei 5 s, Gehen → Fressen bei 10,5 s
    for (const wechsel of [5, 10.5, 17.5, 21.1]) {
      for (let t = wechsel - 0.7; t < wechsel + 0.2; t += 1 / 60) {
        expect(abstand(kopf(t), kopf(t + 1 / 60)), `t=${t.toFixed(2)}`).toBeLessThan(4 * f.geo.statur + 4);
      }
    }
  });

  it('ohne Morphs: kein Atmen, kein Stauchen, kein Blinzeln', () => {
    const f = figur('glutdrache');
    const aus = { atmen: false, stauchen: false, blinzeln: false, wellen: true };
    for (let t = 0; t < 5; t += 0.05) {
      expect(stellung(f, 'ruhe', t, aus).atem).toBe(0);
      expect(stellung(f, 'ruhe', t, aus).augenZu).toBe(0);
      expect(stellung(f, 'fluegel', t, aus).stauch).toBe(0);
    }
  });
});

describe('Flugfigur', () => {
  const FLUG = new Map(FAELLE.map(([name, a]) => [name, gliederfigur(a, { haltung: 'fliegend' })]));
  const flug = (name: string): Gliederfigur => FLUG.get(name)!;

  it('Fliegen und Gleiten brauchen die Flugfigur, alles andere die Standfigur', () => {
    expect(haltungVon('fliegen')).toBe('fliegend');
    expect(haltungVon('gleiten')).toBe('fliegend');
    expect(haltungVon('gehen')).toBe('stehend');
    expect(figur('glutdrache').schlagRuhe).toBeNull();
    expect(flug('glutdrache').schlagRuhe).toBeGreaterThan(45);
    expect(flug('lindwurm').schlagRuhe).toBeNull();
  });

  it.each(NAMEN)('%s: vollständig zerlegt, in Ruhe an ihrem Platz, in der Luft', (name) => {
    const f = flug(name);
    const verteilt = Object.values(f.ebenen).flat();
    const sichtbar = f.plan.befehle.filter((b) => !b.schatten && !b.name.endsWith('-schatten'));
    expect(sichtbar.filter((b) => !verteilt.includes(b)).map((b) => b.name)).toEqual([]);
    // der Unterkiefer wird mit dem Kopf gezeichnet
    expect([...f.reihenfolge, f.kiefer!.teil].sort((x, y) => x - y)).toEqual(f.teile.map((_, i) => i));
    // der Lindwurm hebt auch in der Flugpose nicht ab: Er kriecht in Bögen am Boden
    expect(f.geo.boden.amBoden).toBe(f.aussehen.bauplan === 'wurm');
    const l = loese(f, ruheStellung(f));
    for (const i of [...f.leib, f.kopf, ...f.fluegel.map((r) => r.innen)]) expect(gleich(l.lage[i]!, EINS, 1e-9), f.teile[i]!.name).toBe(true);
    expect(ersteUnendliche(f.teile.map((t) => ({ gelenk: t.gelenk, formen: t.formen })))).toBeNull();
  });

  it.each(NAMEN)('%s: im Flug bleiben die Glieder verbunden, die Flügel sitzen an der Schulter', (name) => {
    const f = flug(name);
    for (const b of ['fliegen', 'gleiten'] as const) {
      for (let t = 0; t < 2; t += 0.07) {
        const l = loese(f, stellung(f, b, t));
        expect(ersteUnendliche({ lage: l.lage, zeichnen: l.zeichnen })).toBeNull();
        for (let k = 0; k < f.leib.length; k++) {
          if (k === f.wurzel) continue;
          const ich = f.leib[k]!, eltern = f.leib[k < f.wurzel ? k + 1 : k - 1]!, g = f.teile[ich]!.gelenk;
          expect(abstand(auf(l.lage[ich]!, g), auf(l.lage[eltern]!, g))).toBeLessThan(1e-6);
        }
        for (const r of f.fluegel) {
          expect(abstand(auf(l.lage[r.innen]!, r.fluegel.R), auf(l.lage[f.leib[r.eltern]!]!, r.fluegel.R))).toBeLessThan(1e-6);
          if (r.hand >= 0) expect(abstand(auf(l.lage[r.hand]!, r.fluegel.W), auf(l.lage[r.innen]!, r.fluegel.W))).toBeLessThan(1e-6);
        }
        for (const r of f.beine) {
          const huefte = auf(l.lage[r.oben]!, r.bein.anker);
          expect(abstand(huefte, auf(l.lage[f.leib[r.eltern]!]!, r.bein.anker))).toBeLessThan(1e-6);
        }
      }
    }
  });

  it('der Flügel schlägt von oben unter den Rumpf durch und wieder zurück', () => {
    const f = flug('glutdrache'), nah = f.fluegel.find((r) => !r.fluegel.fern)!;
    const spitze = nah.fluegel.F[0]!, schulter = nah.fluegel.R;
    const hoehe = (t: number): number => {
      const l = loese(f, stellung(f, 'fliegen', t));
      return auf(l.lage[nah.hand >= 0 ? nah.hand : nah.innen]!, spitze)[1] - auf(l.lage[nah.innen]!, schulter)[1];
    };
    const werte = Array.from({ length: 44 }, (_, i) => hoehe((i / 44) * 0.88));
    expect(hoehe(0)).toBeGreaterThan(0);
    expect(Math.min(...werte)).toBeLessThan(-0.3 * hoehe(0));
    expect(hoehe(0.88)).toBeCloseTo(hoehe(0), 4);
  });

  it('im Gleiten wiegen Spitze und Schwanz im Takt der Gleitwelle, nicht des Flügelschlags', () => {
    const f = flug('glutdrache');
    const wenden = (werte: number[]): number => werte.slice(2).filter((w, i) => Math.sign(w - werte[i + 1]!) !== Math.sign(werte[i + 1]! - werte[i]!)).length;
    const zeiten = Array.from({ length: 200 }, (_, i) => (i / 200) * GLEITDAUER);
    const spitze = zeiten.map((t) => stellung(f, 'gleiten', t).spitze);
    const schwanz = zeiten.map((t) => stellung(f, 'gleiten', t).hinten.at(-1)!);
    expect(wenden(spitze)).toBeLessThanOrEqual(2);
    expect(wenden(schwanz)).toBeLessThanOrEqual(2);
    const p0 = stellung(f, 'gleiten', 0.3), p1 = stellung(f, 'gleiten', 0.3 + GLEITDAUER);
    expect(p1.spitze).toBeCloseTo(p0.spitze, 9);
    expect(p1.hinten.at(-1)!).toBeCloseTo(p0.hinten.at(-1)!, 9);
  });

  it('schlagAnteil: von der Seite voll, auf der Kante null, ferner und naher Flügel leicht versetzt', () => {
    expect(schlagAnteil(90, false)).toBeCloseTo(1, 10);
    expect(schlagAnteil(90, true)).toBeCloseTo(1, 10);
    expect(schlagAnteil(0, true)).toBeGreaterThan(0);
    expect(schlagAnteil(0, false)).toBeLessThan(0);
    expect(schlagAnteil(-58, false)).toBeLessThan(-0.8);
  });

  it('Gleiten hält die Flügel ruhig über dem Rumpf', () => {
    const f = flug('wyvern');
    for (let t = 0; t < 4.4; t += 0.2) {
      const p = stellung(f, 'gleiten', t);
      expect(p.schlag).toBeGreaterThan(15);
      expect(p.schlag).toBeLessThan(50);
    }
  });
});

describe('Feine Zeichen des Kampfs am Skelett', () => {
  it('gesträubte Schuppen zeigt nur ein Drache mit Haut, nicht das Skelett', async () => {
    const { kampfzeichenPunkte } = await import('../src/figur/kampfzeichen.ts');
    const punkte = (skelett: boolean): number => {
      const f = gliederfigur(REFERENZ_AUSSEHEN.glutdrache, { skelett }), l = loese(f, ruheStellung(f));
      const nur = Object.fromEntries(Object.keys(l.fein).map((z) => [z, z === 'schuppen' ? 1 : 0])) as typeof l.fein;
      return kampfzeichenPunkte(f, { ...l, fein: nur }).length;
    };
    expect(punkte(false)).toBeGreaterThan(0);
    expect(punkte(true)).toBe(0);
  });
});
