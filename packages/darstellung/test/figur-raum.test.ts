import { type Aussehen, type ArtId, type Pose, REFERENZ_AUSSEHEN } from '@drachen/kern';
import { describe, expect, it } from 'vitest';
import {
  type Gliederfigur, type Papierfigur, type Punkt,
  STANDBILD_MORPHS, abtastZeiten, auf, bewegungsGrenzen, figurGrenzen, gliederfigur, haltungVon, loese, posenFigur, standStellung, stellung,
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
  return { glieder: g, aufloesung: s, bilder, kopfZu: bilder[g.kopf]!.bild, rasterZuWelt: [1 / s, 0, 0, -1 / s, r.minX, r.maxY] };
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
    expect(posenFigur('fressend')).toMatchObject({ bewegung: 'fressen', standzeit: 3 });
  });

  it.each(FAELLE.map(([n]) => n))('%s: Standbilder wie in der Tabelle – liegend offen, schlafend mit geschlossenen Augen', (name) => {
    const f = stand(name);
    const schlaf = stellung(f, 'schlafen', 5, STANDBILD_MORPHS);
    expect(standStellung(f, posenFigur('schlafend')!)).toEqual(schlaf);
    expect(standStellung(f, posenFigur('liegend')!)).toEqual({ ...schlaf, augenZu: 0 });
    expect(standStellung(f, posenFigur('fressend')!)).toEqual(stellung(f, 'fressen', 3, STANDBILD_MORPHS));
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
