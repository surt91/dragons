import { type Aussehen, type ArtId, type Pose, REFERENZ_AUSSEHEN } from '@drachen/kern';
import { describe, expect, it } from 'vitest';
import {
  type Gliederfigur, type Papierfigur, type Punkt,
  GANGDAUER, SCHATTEN_LEICHT, STANDBILD_MORPHS, abtastZeiten, figurBild, zeichneFigur, zeichneFigurEinblendend, gangWeite, innenschattenDeckung, SCHATTEN_EINBLENDEN, auf, bewegungsGrenzen, figurGrenzen, gliederfigur, haltungVon, loese, posenFigur, raumStellung, ruheStellung, standStellung, stellung,
} from '../src/index.ts';
import { EINBLENDEN } from '../src/figur/raum.ts';
import { knoechelBoden } from '../src/figur/stellung.ts';

const ARTEN = Object.keys(REFERENZ_AUSSEHEN) as ArtId[];
const RAUM_POSEN: Pose[] = ['stehend', 'fressend', 'liegend', 'schlafend', 'laufend', 'fliegend'];
const abstand = (a: Punkt, b: Punkt): number => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** Zahlen auf 9 Stellen gerundet (auch −0 → 0), um Stellungen zu vergleichen. */
const rund = (x: unknown): unknown => JSON.parse(JSON.stringify(x, (_, v: unknown) => (typeof v === 'number' ? +v.toFixed(9) : v)));

/** Schlüpfling wie im Kern (Wachstumsfaktor 0,35). */
function schluepfling(a: Aussehen): Aussehen {
  const s = 0.35;
  return {
    ...structuredClone(a),
    rumpfLaenge: a.rumpfLaenge * s, rumpfDicke: a.rumpfDicke * s, beinHoehe: a.beinHoehe * s, halsLaenge: a.halsLaenge * s, halsDicke: a.halsDicke * s,
    kopfLaenge: a.kopfLaenge * s, kopfHoehe: a.kopfHoehe * s, schwanzLaenge: a.schwanzLaenge * s, schwanzDicke: a.schwanzDicke * s,
    hornLaenge: 0, hornBreite: a.hornBreite * s, rueckenGroesse: a.rueckenGroesse * s, spitzenGroesse: a.spitzenGroesse * s,
  };
}

const FAELLE: [string, Aussehen][] = [
  ...ARTEN.map((art): [string, Aussehen] => [art, REFERENZ_AUSSEHEN[art]]),
  ['funkendrache-schluepfling', schluepfling(REFERENZ_AUSSEHEN.funkendrache)],
  ['glutdrache-urschwinge', { ...REFERENZ_AUSSEHEN.glutdrache, fluegelPaare: 2 }],
];
const STAND = new Map(FAELLE.map(([n, a]) => [n, gliederfigur(a)]));
const stand = (n: string): Gliederfigur => STAND.get(n)!;

/** Papierfigur ohne Bilder: je Teil ein Rechteck um seine Schnittformen bzw. sein Gelenk (für die Grenzen genügt das). */
function attrappe(g: Gliederfigur): Papierfigur {
  const s = 2, r = g.rahmen;
  const bilder = g.teile.map((t) => {
    const x = (t.gelenk[0] - r.minX) * s, y = (r.maxY - t.gelenk[1]) * s;
    return { bild: { width: 40, height: 30 } as HTMLCanvasElement, x: x - 20, y: y - 15 };
  });
  return {
    glieder: g, aufloesung: s, bilder, haut: null, beinhaut: [], fluegelhaut: [], kopfZu: bilder[g.kopf]!.bild, rasterZuWelt: [1 / s, 0, 0, -1 / s, r.minX, r.maxY],
    weltZuRaster: [s, 0, 0, -s, -r.minX * s, r.maxY * s], kiefer: null,
  };
}

describe('Papierfiguren in Räumen – Zuordnung', () => {
  it('jede Pose der Räume hat eine Figur, die Boxtür nicht', () => {
    for (const pose of RAUM_POSEN) {
      const p = posenFigur(pose)!;
      expect(p, pose).not.toBeNull();
      expect(p.haltung, pose).toBe(haltungVon(p.bewegung));
    }
    expect(posenFigur('boxtuer')).toBeNull();
    expect(posenFigur('fliegend')!.haltung).toBe('fliegend');
    expect(posenFigur('fressend')).toMatchObject({ bewegung: 'fressen', standzeit: 3.125 });
  });

  it.each(FAELLE.map(([n]) => n))('%s: Standbilder wie in der Tabelle – liegend offen, schlafend mit geschlossenen Augen', (name) => {
    const f = stand(name);
    const schlaf = stellung(f, 'schlafen', 5, STANDBILD_MORPHS);
    expect(rund(standStellung(f, posenFigur('schlafend')!))).toEqual(rund(schlaf));
    // liegend: derselbe Leib, dieselben Füße und Flügel wie im Schlaf, aber offene Augen und der Kopf erhoben
    const wach = standStellung(f, posenFigur('liegend')!);
    expect(wach.augenZu).toBe(0);
    expect(wach.dy).toBeCloseTo(schlaf.dy, 9);
    expect(wach.fuss).toEqual(schlaf.fuss);
    expect(wach.fluegelInnen).toBeCloseTo(schlaf.fluegelInnen, 9);
    const schnauze = (p: typeof wach): number => auf(loese(f, p).lage[f.kopf]!, f.schnauze)[1];
    expect(schnauze(wach)).toBeGreaterThan(schnauze(schlaf) + f.geo.kopf.hoehe * 0.3);
    expect(standStellung(f, posenFigur('fressend')!)).toEqual(stellung(f, 'fressen', 3.125, STANDBILD_MORPHS));
    // Standbilder blinzeln nicht
    for (const pose of ['stehend', 'laufend'] as const) expect(standStellung(f, posenFigur(pose)!).augenZu, pose).toBe(0);
  });
});

describe('Papierfiguren in Räumen – Ruhebild und Übergang', () => {
  it.each(FAELLE.map(([n]) => n))('%s: das Ruhebild im Stehen ist die Ruhestellung, ohne Wellen', (name) => {
    const f = stand(name);
    expect(rund(standStellung(f, posenFigur('stehend')!))).toEqual(rund(ruheStellung(f)));
    expect(rund(loese(f, standStellung(f, posenFigur('stehend')!)))).toEqual(rund(loese(f, ruheStellung(f))));
  });

  it.each(FAELLE.map(([n]) => n))('%s: Ruhebilder im Liegen hängen nicht von der Zeit ab (keine Wellen, kein Atem)', (name) => {
    const f = stand(name);
    for (const pose of ['liegend', 'schlafend'] as const) {
      const p = posenFigur(pose)!, ruhig = rund(standStellung(f, p));
      for (const t of [0.7, 2.3, 5, 11.9]) expect(rund(stellung(f, p.bewegung, t, STANDBILD_MORPHS)), `${pose} t=${t}`).toEqual(ruhig);
    }
  });

  it.each(FAELLE.map(([n]) => n))('%s: die Bewegung im Raum beginnt im Ruhebild und blendet ohne Sprung in ihren Lauf über', (name) => {
    const f = stand(name), st = f.geo.statur;
    const merk = (l: ReturnType<typeof loese>): Punkt[] => [auf(l.lage[f.kopf]!, f.schnauze), ...f.leib.map((i) => auf(l.lage[i]!, f.teile[i]!.gelenk))];
    for (const pose of RAUM_POSEN) {
      const p = posenFigur(pose)!;
      const g = p.haltung === 'fliegend' ? gliederfigur(FAELLE.find(([n]) => n === name)![1], { haltung: 'fliegend' }) : f;
      for (const t0 of [0, 3.7, 17.2]) {
        expect(rund(raumStellung(g, p, t0, 0)), `${pose} t0=${t0}`).toEqual(rund(standStellung(g, p)));
        expect(raumStellung(g, p, t0 + EINBLENDEN, EINBLENDEN), `${pose}`).toEqual(stellung(g, p.bewegung, t0 + EINBLENDEN));
        // je Bild (30 je Sekunde) bewegt sich kein Merkpunkt viel weiter als in der Bewegung selbst
        const schritte = (zu: (s: number) => Punkt[]): number[] => {
          const w: number[] = [];
          let vorher = zu(0);
          for (let s = 1 / 30; s <= EINBLENDEN + 0.1; s += 1 / 30) {
            const jetzt = zu(s);
            w.push(Math.max(...jetzt.map((q, i) => abstand(q, vorher[i]!))));
            vorher = jetzt;
          }
          return w;
        };
        const eigen = Math.max(...schritte((s) => merk(loese(g, stellung(g, p.bewegung, t0 + s)))));
        const blende = Math.max(...schritte((s) => merk(loese(g, raumStellung(g, p, t0 + s, s)))));
        expect(blende, `${pose} t0=${t0}`).toBeLessThan(1.5 * eigen + 4 * st + 2);
      }
    }
  });
});

describe('Papierfiguren in Räumen – Bewegung', () => {
  it.each(FAELLE.map(([n]) => n))('%s: liegen und schlummern bleiben liegen, nur die Augen unterscheiden sich', (name) => {
    const f = stand(name), st = f.geo.statur;
    const schlaf = stellung(f, 'schlafen', 5);
    for (let t = 0; t < 20; t += 0.37) {
      const wach = stellung(f, 'liegen', t), zu = stellung(f, 'schlummern', t);
      expect(zu.augenZu, `t=${t}`).toBe(1);
      expect(Math.abs(wach.dy - schlaf.dy), `t=${t}`).toBeLessThan(1.5 * st + 0.5);
      expect(wach.fuss).toEqual(zu.fuss);
    }
    // wach: die Augen sind meist offen (es blinzelt nur)
    const offen = abtastZeiten('liegen').filter((t) => stellung(f, 'liegen', t).augenZu < 0.5).length;
    expect(offen / abtastZeiten('liegen').length).toBeGreaterThan(0.85);
  });

  it.each(FAELLE.map(([n]) => n))('%s: in den Bewegungen der Räume bleiben die Füße stehen und nichts springt', (name) => {
    const f = stand(name), st = f.geo.statur, gross = f.geo.bbox.maxX - f.geo.bbox.minX;
    // der schwebende Himmelsdrache lässt die Beine baumeln; wer am Boden steht, bleibt mit den Füßen, wo er ist
    const amBoden = f.geo.boden.amBoden;
    for (const pose of ['stehend', 'fressend', 'liegend', 'schlafend'] as const) {
      const { bewegung } = posenFigur(pose)!;
      let vorher: ReturnType<typeof loese> | null = null;
      const fuesse0 = f.beine.map((r) => auf(loese(f, stellung(f, bewegung, 0)).lage[r.fuss]!, r.bein.knoechel));
      for (let t = 0; t < 14; t += 1 / 30) {
        const l = loese(f, stellung(f, bewegung, t));
        if (amBoden) {
          f.beine.forEach((r, i) => {
            expect(abstand(auf(l.lage[r.fuss]!, r.bein.knoechel), fuesse0[i]!), `${pose} t=${t.toFixed(2)} Fuß ${i}`).toBeLessThan(0.3 * st + 0.05);
          });
        }
        if (vorher) {
          // von Bild zu Bild (30 je Sekunde) bewegt sich die Schnauze nur ein wenig
          const a = auf(vorher.lage[f.kopf]!, f.schnauze), b = auf(l.lage[f.kopf]!, f.schnauze);
          expect(abstand(a, b), `${pose} t=${t.toFixed(2)} Schnauze`).toBeLessThan(0.025 * gross);
        }
        vorher = l;
      }
    }
  });

  it.each(FAELLE.map(([n]) => n))('%s: im Liegen bleiben Knie, Flügel und Schwanz über dem Boden', (name) => {
    const f = stand(name), st = f.geo.statur;
    for (const b of ['liegen', 'schlummern'] as const) {
      for (const t of [2.6, 5, 7.3]) {
        const l = loese(f, stellung(f, b, t));
        const wo = `${b} t=${t}`;
        if (f.geo.boden.amBoden) {
          for (const r of f.beine) expect(auf(l.lage[r.unten]!, r.bein.knie)[1], `${wo} Knie`).toBeGreaterThan(-0.5 * st);
        }
        // angelegte Flügel: keine Spitze und kein Hautrand im Boden
        for (const r of f.fluegel) {
          const hand = l.lage[r.hand >= 0 ? r.hand : r.innen]!;
          for (const q of [...r.fluegel.F, ...r.fluegel.hautUmriss]) expect(auf(hand, q)[1], `${wo} Flügel`).toBeGreaterThan(0);
        }
        for (let k = 0; k < f.wurzel; k++) {
          expect(auf(l.lage[f.leib[k]!]!, f.teile[f.leib[k]!]!.gelenk)[1], `${wo} Schwanz ${k}`).toBeGreaterThan(0);
        }
      }
    }
  });

  it.each(FAELLE.map(([n]) => n))('%s: im Liegen stehen die Füße flach am Boden, das Fußgelenk ist gesenkt', (name) => {
    const f = stand(name), st = f.geo.statur;
    if (!f.geo.boden.amBoden) return;
    for (const b of ['liegen', 'schlummern'] as const) {
      // auch im Übergang (schlafen: hinlegen ab 0,4 s) sinkt keine Zehe in den Boden und keine schwebt
      for (const [bew, t] of [[b, 5], ['schlafen', 1.2], ['schlafen', 2]] as const) {
        const l = loese(f, stellung(f, bew, t));
        for (const r of f.beine) {
          const B = r.bein, F = l.lage[r.fuss]!, wo = `${bew} t=${t}`;
          const zehe = auf(F, B.zehe)[1], spitze = auf(F, B.fuss)[1];
          expect(Math.min(zehe - B.zehe[1], spitze - B.fuss[1]), `${wo} Sohle`).toBeGreaterThan(-0.05 * st);
          expect(Math.min(zehe - B.zehe[1], spitze - B.fuss[1]), `${wo} Sohle`).toBeLessThan(0.05 * st);
        }
      }
      // liegt die Fußspitze vor der Zehe (Pfote bzw. Lauf), senkt sich das Fußgelenk ganz auf den Boden
      const l = loese(f, stellung(f, b, 5));
      for (const r of f.beine.filter((x) => (x.bein.zehe[0] - x.bein.knoechel[0]) * (x.bein.fuss[0] - x.bein.knoechel[0]) > 0)) {
        expect(auf(l.lage[r.fuss]!, r.bein.knoechel)[1], `${b} Fußgelenk`).toBeLessThan(knoechelBoden(r.bein, st) + 0.05 * st);
      }
    }
  });

  it.each(FAELLE.map(([n]) => n))('%s: im Liegen knickt der Kopf nicht gegen den Hals', (name) => {
    const f = stand(name), hals = f.leib[f.leib.length - 1]!;
    const w = (m: readonly number[]): number => Math.atan2(m[1]!, m[0]!);
    for (const b of ['liegen', 'schlummern', 'schlafen'] as const) {
      for (const t of [1.5, 2.6, 5]) {
        const l = loese(f, stellung(f, b, t));
        const d = w(l.lage[f.kopf]!) - w(l.lage[hals]!);
        expect(Math.abs(Math.atan2(Math.sin(d), Math.cos(d))), `${b} t=${t}`).toBeLessThan((22 * Math.PI) / 180);
      }
    }
  });

  // Lindwurm und Himmelsdrache liegen in Bögen, der Wyvern lässt den Schwanz liegen
  it.each(FAELLE.map(([n]) => n).filter((n) => !/^(lindwurm|himmels|wyvern)/.test(n)))(
    '%s: im Schlaf liegt der Drache enger als wach (Schwanz eingerollt, Flügel angelegt)',
    (name) => {
      const f = stand(name), papier = attrappe(f);
      const breite = (b: 'liegen' | 'schlummern'): number => {
        const g = figurGrenzen(papier, [loese(f, stellung(f, b, 5))]);
        return g.maxX - g.minX;
      };
      expect(breite('schlummern')).toBeLessThanOrEqual(breite('liegen') + 1e-6);
      // die Flügel stehen nicht hoch: ihr höchster Punkt liegt tiefer als im Stand
      const hoch = (l: ReturnType<typeof loese>): number => Math.max(...f.fluegel.flatMap((r) => r.fluegel.F.map((q) => auf(l.lage[r.hand >= 0 ? r.hand : r.innen]!, q)[1])));
      if (f.fluegel.length > 0) expect(hoch(loese(f, stellung(f, 'schlummern', 5)))).toBeLessThan(hoch(loese(f, stellung(f, 'still', 0))));
    },
  );

  it.each(FAELLE.map(([n]) => n).filter((n) => !n.startsWith('himmels')))('%s: wer gangWeite je Zyklus vorankommt, rutscht nicht', (name) => {
    const f = stand(name), w = gangWeite(f), st = f.geo.statur;
    expect(w).toBeGreaterThan(0);
    // ein Fuß im Stand bleibt am Boden stehen, wenn sich der Leib um w je Zyklus vorschiebt (Mittel über die Beine)
    const fehler: number[] = [];
    f.beine.forEach((r) => {
      const ort = (t: number): number => auf(loese(f, stellung(f, 'gehen', t)).lage[r.fuss]!, r.bein.knoechel)[0] + (w * t) / GANGDAUER;
      const amBoden = (t: number): boolean => auf(loese(f, stellung(f, 'gehen', t)).lage[r.fuss]!, r.bein.knoechel)[1] < r.bein.knoechel[1] + 0.05 * st;
      for (let t = 0; t < GANGDAUER; t += GANGDAUER / 40) {
        if (amBoden(t) && amBoden(t + GANGDAUER / 40)) fehler.push(Math.abs(ort(t + GANGDAUER / 40) - ort(t)) / (w / 40));
      }
    });
    // Rutschen je Schritt höchstens ein Viertel der Bewegung (Vorder- und Hinterbeine sind verschieden lang)
    const mittel = fehler.reduce((a, b) => a + b, 0) / Math.max(1, fehler.length);
    expect(mittel).toBeLessThan(0.25);
  });

  it('die Grenzen einer Bewegung umfassen jedes Bild und das Standbild', () => {
    const f = stand('glutdrache'), papier = attrappe(f);
    const standbild = loese(f, standStellung(f, posenFigur('fressend')!));
    const g = bewegungsGrenzen(papier, 'fressen', [standbild]);
    for (const t of [0, 1.3, 3, 4.4, 6.9]) {
      const e = figurGrenzen(papier, [loese(f, stellung(f, 'fressen', t))]);
      expect(e.minX, `t=${t}`).toBeGreaterThanOrEqual(g.minX - 1e-9);
      expect(e.maxX, `t=${t}`).toBeLessThanOrEqual(g.maxX + 1e-9);
      expect(e.minY, `t=${t}`).toBeGreaterThanOrEqual(g.minY - 1e-9);
      expect(e.maxY, `t=${t}`).toBeLessThanOrEqual(g.maxY + 1e-9);
    }
    // Fressen hebt und senkt den Kopf: die Bewegung braucht mehr Platz als das Standbild allein
    const nurStand = figurGrenzen(papier, [standbild]);
    expect(g.maxY).toBeGreaterThan(nurStand.maxY);
  });
});

/** Leinwand mit aufzeichnendem 2D-Kontext: merkt sich je `drawImage` die Leinwand und die Weichheit des Schattens. */
/** Ein gesetztes Bild: Leinwand, Weichheit und Deckung seines Schattens (0, wenn keiner). */
interface Zeichnung { leinwand: number; schatten: number; deckung: number }
function aufzeichnendesDokument(): { zeichnungen: Zeichnung[]; dokument: unknown } {
  const zeichnungen: Zeichnung[] = [];
  let nr = 0;
  const leinwand = (): unknown => {
    const id = nr++;
    const zustand: Record<string | symbol, unknown> = { shadowBlur: 0 };
    const stapel: Record<string | symbol, unknown>[] = [];
    const c: Record<string, unknown> = { width: 1, height: 1 };
    const ctx: unknown = new Proxy(zustand, {
      get(z, k) {
        if (k === 'canvas') return c;
        if (k === 'save') return () => stapel.push({ ...z });
        if (k === 'restore') return () => Object.assign(z, stapel.pop());
        if (k === 'drawImage') return () => zeichnungen.push({ leinwand: id, schatten: Number(z.shadowBlur) || 0, deckung: Number(z.shadowBlur) ? Number(/,\s*([\d.]+)\)$/.exec(String(z.shadowColor))?.[1] ?? 1) : 0 });
        if (k === 'createPattern' || k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop() {}, setTransform() {} });
        if (k === 'getTransform') return () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
        if (k in z) return z[k];
        return () => undefined;
      },
      set(z, k, v) { z[k] = v; return true; },
    });
    c.getContext = () => ctx;
    return c;
  };
  return { zeichnungen, dokument: { createElement: leinwand } };
}

describe('Papierfiguren in Räumen – Schatten', () => {
  it('feste Bilder werfen einen Gesamtschatten, keinen je Teil; bewegte Figuren behalten den Schatten je Teil', () => {
    const { zeichnungen, dokument } = aufzeichnendesDokument();
    const vorher = (globalThis as { document?: unknown }).document;
    (globalThis as { document?: unknown }).document = dokument;
    try {
      const f = stand('glutdrache'), fig = attrappe(f), l = loese(f, standStellung(f, posenFigur('stehend')!));
      figurBild(fig, l, { massstab: 0.5, dichte: 2 });
      const mitSchatten = zeichnungen.filter((z) => z.schatten > 0);
      expect(zeichnungen.filter((z) => z.schatten === 0).length).toBeGreaterThan(f.teile.length / 2);
      expect(mitSchatten).toHaveLength(1);
      // ohne Schatten: nichts wirft einen
      zeichnungen.length = 0;
      figurBild(fig, l, { massstab: 0.5, dichte: 2, schatten: null });
      expect(zeichnungen.filter((z) => z.schatten > 0)).toHaveLength(0);
      // bewegt (zeichneFigur): jedes Teil mit Schatten
      zeichnungen.length = 0;
      const ctx = (dokument as { createElement: () => { getContext: () => CanvasRenderingContext2D } }).createElement().getContext();
      zeichneFigur(ctx, fig, l, { abbildung: [1, 0, 0, -1, 0, 0], schatten: SCHATTEN_LEICHT });
      expect(zeichnungen.filter((z) => z.schatten > 0).length).toBeGreaterThan(f.teile.length / 2);
    } finally {
      (globalThis as { document?: unknown }).document = vorher;
    }
  });

  it('die Schatten je Teil blenden über seit stetig und monoton ein: 0 im Standbild, voll nach der Einblendzeit', () => {
    expect(innenschattenDeckung(0)).toBe(0);
    expect(innenschattenDeckung(-1)).toBe(0);
    expect(innenschattenDeckung(SCHATTEN_EINBLENDEN)).toBe(1);
    expect(innenschattenDeckung(EINBLENDEN)).toBe(1);
    const schritt = 1e-3;
    let zuvor = 0;
    for (let s = schritt; s <= SCHATTEN_EINBLENDEN + 0.05; s += schritt) {
      const d = innenschattenDeckung(s);
      expect(d).toBeGreaterThanOrEqual(zuvor);
      // stetig: kein Sprung größer als die höchste Steigung (1,5 / Einblendzeit) mal Schritt
      expect(d - zuvor).toBeLessThanOrEqual((1.5 / SCHATTEN_EINBLENDEN) * schritt + 1e-9);
      expect(innenschattenDeckung(s)).toBe(d);
      zuvor = d;
    }
  });

  it('beim Einblenden teilen sich Gesamtschatten und Schatten je Teil die Deckung', () => {
    const { zeichnungen, dokument } = aufzeichnendesDokument();
    const vorher = (globalThis as { document?: unknown }).document;
    (globalThis as { document?: unknown }).document = dokument;
    try {
      const f = stand('glutdrache'), fig = attrappe(f), l = loese(f, standStellung(f, posenFigur('stehend')!));
      const ctx = (dokument as { createElement: () => { getContext: () => CanvasRenderingContext2D } }).createElement().getContext();
      const o = { abbildung: [1, 0, 0, -1, 0, 0] as const, schatten: SCHATTEN_LEICHT };
      const voll = Number(/([\d.]+)\)$/.exec(SCHATTEN_LEICHT.farbe)![1]);
      const lauf = (innen: number): Zeichnung[] => {
        zeichnungen.length = 0;
        zeichneFigurEinblendend(ctx, fig, l, { ...o, abbildung: [...o.abbildung] }, innen);
        return zeichnungen.filter((z) => z.schatten > 0);
      };
      // im Standbild nur der Gesamtschatten in voller Deckung (wie figurBild)
      expect(lauf(0).map((z) => z.deckung)).toEqual([voll]);
      // eingeblendet wie zeichneFigur: jedes Teil mit vollem Schatten, kein Gesamtschatten
      const ein = lauf(1);
      expect(ein.length).toBeGreaterThan(f.teile.length / 2);
      expect(ein.every((z) => z.deckung === voll)).toBe(true);
      // dazwischen: Teile mit dem Anteil, der Gesamtschatten mit dem Rest
      const mitte = lauf(0.25), gesamt = mitte.at(-1)!;
      expect(gesamt.deckung).toBeCloseTo(voll * 0.75, 9);
      expect(mitte.slice(0, -1).every((z) => Math.abs(z.deckung - voll * 0.25) < 1e-9)).toBe(true);
      expect(new Set(mitte.slice(0, -1).map((z) => z.leinwand)).has(gesamt.leinwand)).toBe(false);
    } finally {
      (globalThis as { document?: unknown }).document = vorher;
    }
  });
});
