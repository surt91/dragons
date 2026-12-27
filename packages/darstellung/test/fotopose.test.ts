import { type Aussehen, type ArtId, FOTO_POSEN, FOTO_REGLER, REFERENZ_AUSSEHEN } from '@drachen/kern';
import { describe, expect, it } from 'vitest';
import {
  FOTO_AUSGAENGE, STANDBILD_MORPHS, type FotoReglerwerte, type Gliederfigur, type Loesung, type Punkt, auf, fotoHaltung, fotoReglerFuer, fotoStellung,
  gliederfigur, kieferMaximum, loese, schlagAnteil, stellung,
} from '../src/index.ts';
import { fotoTiefen, fotoGesichtFrei } from '../src/figur/fotopose.ts';
import { hautInStellung, hautnetz } from '../src/figur/haut.ts';
import { ersteUnendliche } from './hilfen.ts';

/** Jede Pose mit ihrer Kennung. */
const POSEN = FOTO_POSEN.map((id) => ({ id, ...FOTO_AUSGAENGE[id] }));
const ARTEN = Object.keys(REFERENZ_AUSSEHEN) as ArtId[];
const FAELLE: [string, Aussehen][] = [
  ...ARTEN.map((art): [string, Aussehen] => [art, REFERENZ_AUSSEHEN[art]]),
  ['glutdrache-urschwinge', { ...REFERENZ_AUSSEHEN.glutdrache, fluegelPaare: 2 }],
];
const abstand = (a: Punkt, b: Punkt): number => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Alle Regler einzeln auf beiden Anschlägen, dazu gemeinsame Anschläge in wechselnden Vorzeichen (fest, ohne Zufall). */
const STELLUNGEN: FotoReglerwerte[] = [
  ...FOTO_REGLER.flatMap((r) => [{ [r]: -1 }, { [r]: 1 }]),
  ...Array.from({ length: 8 }, (_, k) => Object.fromEntries(FOTO_REGLER.map((r, i) => [r, (k * (2 * i + 1) + (k >> (i % 4))) % 2 === 0 ? 1 : -1]))),
  ...Array.from({ length: 3 }, (_, k) => Object.fromEntries(FOTO_REGLER.map((r, i) => [r, Math.sin(k * 7.3 + i * 2.1)]))),
];

function verbunden(f: Gliederfigur, l: Loesung, wo: string): void {
  const paar = (a: number, b: number, g: Punkt): void => expect(abstand(auf(l.lage[a]!, g), auf(l.lage[b]!, g)), `${wo} ${f.teile[a]!.name}`).toBeLessThan(1e-6);
  f.leib.forEach((ich, k) => { if (k !== f.wurzel) paar(ich, f.leib[k < f.wurzel ? k + 1 : k - 1]!, f.teile[ich]!.gelenk); });
  paar(f.kopf, f.leib[f.leib.length - 1]!, f.teile[f.kopf]!.gelenk);
  if (f.kiefer) paar(f.kiefer.teil, f.kopf, f.kiefer.lage.drehpunkt);
  if (f.spitze >= 0 && f.geo.spitze) paar(f.spitze, f.leib[0]!, f.geo.spitze.p);
  for (const r of f.beine) {
    paar(r.oben, f.leib[r.eltern]!, r.bein.anker);
    paar(r.unten, r.oben, r.bein.knie);
    paar(r.fuss, r.unten, r.bein.knoechel);
  }
  for (const r of f.fluegel) {
    paar(r.innen, f.leib[r.eltern]!, r.fluegel.R);
    if (r.hand >= 0) paar(r.hand, r.innen, r.fluegel.W);
  }
}

describe.each(FAELLE)('Fotopose – %s', (_, a) => {
  const figuren = { stehend: gliederfigur(a), fliegend: gliederfigur(a, { haltung: 'fliegend' }) };

  it('ohne Ausschlag bleibt die Ausgangspose, wie sie ist', () => {
    for (const x of POSEN) {
      const f = figuren[fotoHaltung(x.id)];
      expect(fotoStellung(f, x.id, {}), x.id).toEqual(stellung(f, x.bewegung, x.t, STANDBILD_MORPHS));
    }
  });

  it('jede Reglerstellung: Gelenke verbunden, nichts tiefer im Boden und kein Flügel weiter vor dem Gesicht, gültige Netze', () => {
    for (const x of POSEN) {
      const f = figuren[fotoHaltung(x.id)], netz = hautnetz(f), max = kieferMaximum(f);
      const ruhig = loese(f, fotoStellung(f, x.id, {})), basis = fotoTiefen(f, ruhig), frei = fotoGesichtFrei(f, ruhig);
      STELLUNGEN.forEach((r, k) => {
        const wo = `${x.id} #${k}`, p = fotoStellung(f, x.id, r), l = loese(f, p), tief = fotoTiefen(f, l);
        verbunden(f, l, wo);
        for (const teil of ['vorn', 'schweif', 'fluegel'] as const) {
          expect(tief[teil], `${wo} ${teil}`).toBeGreaterThanOrEqual(Math.min(0, basis[teil]) - 1e-3);
        }
        expect(fotoGesichtFrei(f, l), wo).toBeGreaterThanOrEqual(Math.min(1, frei) - 1e-3);
        expect(p.kiefer, wo).toBeLessThanOrEqual(max + 1e-9);
        expect(ersteUnendliche({ lage: l.lage, zeichnen: l.zeichnen, haut: hautInStellung(netz, l) }), wo).toBeNull();
      });
    }
  });

  it('ein Regler bewegt sich ohne Sprung und jeder angebotene bewirkt etwas', () => {
    const f = figuren.stehend, ruhe = fotoStellung(f, 'stehen', {});
    for (const r of fotoReglerFuer(f)) {
      const zu = (w: number): Loesung => loese(f, fotoStellung(f, 'stehen', { [r]: w }));
      let vor = zu(-1);
      for (let i = 1; i <= 80; i++) {
        const l = zu(-1 + i / 40);
        for (const t of [f.kopf, f.leib[0]!]) {
          const g = f.teile[t]!.gelenk;
          expect(abstand(auf(l.lage[t]!, g), auf(vor.lage[t]!, g)), `${r} ${i}`).toBeLessThan(0.06 * (f.geo.bbox.maxX - f.geo.bbox.minX));
        }
        vor = l;
      }
      expect([fotoStellung(f, 'stehen', { [r]: 1 }), fotoStellung(f, 'stehen', { [r]: -1 })].some((p) => JSON.stringify(p) !== JSON.stringify(ruhe)), r).toBe(true);
    }
  });

  it('ist deterministisch und verträgt ungültige Werte', () => {
    const f = figuren.stehend, r = { hals: 0.4, schweif: 0.7, fluegel: -0.3 };
    expect(fotoStellung(f, 'gehen', r)).toEqual(fotoStellung(f, 'gehen', r));
    expect(fotoStellung(f, 'gehen', { hals: Number.NaN, kopf: 7 })).toEqual(fotoStellung(f, 'gehen', { kopf: 1 }));
  });
});

it('keine Ausgangspose stellt einen Flügel vor das Gesicht', () => {
  const eng = ARTEN.flatMap((art) => POSEN.filter((x) => {
    const f = gliederfigur(REFERENZ_AUSSEHEN[art], { haltung: fotoHaltung(x.id) });
    return fotoGesichtFrei(f, loese(f, fotoStellung(f, x.id, {}))) < 1;
  }).map((x) => `${art}/${x.id}`));
  expect(eng).toEqual([]);
});

it('im Flug steht nie ein Flügel auf der Kante, weder beim Augenblick noch beim Regler', () => {
  const f = gliederfigur(REFERENZ_AUSSEHEN.wyvern, { haltung: 'fliegend' });
  for (let w = -1; w <= 1; w += 0.05) {
    const { schlag } = fotoStellung(f, 'fliegen', { fluegel: w }, w + 1);
    for (const fern of [true, false]) expect(Math.abs(schlagAnteil(schlag, fern)), `${w}`).toBeGreaterThan(0.3);
  }
});

it('der Lindwurm hat keine Flügelregler, der Glutdrache schon', () => {
  expect(fotoReglerFuer(gliederfigur(REFERENZ_AUSSEHEN.lindwurm))).not.toContain('fluegel');
  expect(fotoReglerFuer(gliederfigur(REFERENZ_AUSSEHEN.glutdrache))).toContain('fluegel');
});
