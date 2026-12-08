import { type Aussehen, type ArtId, type Pose, REFERENZ_AUSSEHEN } from '@drachen/kern';
import { describe, expect, it } from 'vitest';
import {
  type Gliederfigur, type Papierfigur, type Punkt,
  GANGDAUER, STANDBILD_MORPHS, abtastZeiten, gangWeite, auf, bewegungsGrenzen, figurGrenzen, gliederfigur, haltungVon, loese, posenFigur, standStellung, stellung,
} from '../src/index.ts';

const ARTEN = Object.keys(REFERENZ_AUSSEHEN) as ArtId[];
const RAUM_POSEN: Pose[] = ['stehend', 'fressend', 'liegend', 'schlafend', 'laufend', 'fliegend'];
const abstand = (a: Punkt, b: Punkt): number => Math.hypot(a[0] - b[0], a[1] - b[1]);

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
    glieder: g, aufloesung: s, bilder, haut: null, beinhaut: [], kopfZu: bilder[g.kopf]!.bild, rasterZuWelt: [1 / s, 0, 0, -1 / s, r.minX, r.maxY],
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
    expect(standStellung(f, posenFigur('schlafend')!)).toEqual(schlaf);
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
