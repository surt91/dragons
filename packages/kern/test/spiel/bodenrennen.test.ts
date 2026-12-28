/**
 * Bodenrennen ohne Tore (ADR 0044): Gasse, Gelände-Elemente und ihre Wirkung im Rennlauf.
 */
import { describe, expect, it } from 'vitest';
import { BODENLAUF, BODENSTRECKEN, RENNLAUF, rennlauf, type Streckenprofil } from '../../src/index.ts';

const PROFILE = Object.keys(BODENSTRECKEN) as Streckenprofil[];

const SEEDS = [1, 2, 3, 7, 42, 1234, 99991];
const WERTE = { geschwindigkeit: 50, wendigkeit: 50, ausdauer: 50, staerke: 50, panzerung: 50, masse: 50 };
const fw = (werte = WERTE) => rennlauf.fahrwerte(werte, 40, 'boden');

function strecke(seed: number, profil: Streckenprofil): rennlauf.Strecke {
  return rennlauf.erzeugeStrecke(seed, profil, 'mit', 'boden', 'mit');
}

describe('Bodenstrecke', () => {
  it('hat keine Tore, aber Gelände; die Gasse um die Ideallinie ist immer brockenfrei', () => {
    for (const profil of PROFILE) {
      for (const seed of SEEDS) {
        const s = strecke(seed, profil);
        expect(s.tore).toHaveLength(0);
        expect(s.brocken.length).toBeGreaterThan(5);
        for (const b of s.brocken) {
          expect(Math.abs(b.y - rennlauf.linienHoehe(s, b.x)), `${profil} ${seed}`).toBeGreaterThanOrEqual(BODENLAUF.gasse + b.r);
          expect(b.y - b.r).toBeGreaterThan(RENNLAUF.decke);
          expect(b.y + b.r).toBeLessThan(RENNLAUF.boden);
        }
        for (const f of [...s.geroell, ...s.platten]) {
          expect(f.x1).toBeGreaterThan(f.x0);
          expect(f.y0).toBeGreaterThanOrEqual(RENNLAUF.decke);
          expect(f.y1).toBeLessThanOrEqual(RENNLAUF.boden);
        }
      }
    }
  });

  it('Flug- und Bodenstrecke desselben Samens teilen Länge und Ideallinie; das Flugrennen bleibt ohne Gelände', () => {
    for (const seed of SEEDS) {
      const flug = rennlauf.erzeugeStrecke(seed, 'bergpass', 'mit', 'flug', 'mit');
      const boden = strecke(seed, 'bergpass');
      expect(boden.laenge).toBe(flug.laenge);
      expect(boden.linie).toEqual(flug.linie);
      expect(flug.tore.map((t) => t.mitte)).toEqual(flug.linie.map((p) => p.mitte));
      expect(flug.brocken.length + flug.geroell.length + flug.platten.length).toBe(0);
    }
  });

  it('ohne Hilfen (Q2): keine Sonnensteine, dieselbe Ideallinie, die Gasse bleibt frei', () => {
    for (const profil of PROFILE) {
      for (const seed of SEEDS) {
        const mit = strecke(seed, profil);
        const ohne = rennlauf.erzeugeStrecke(seed, profil, 'mit', 'boden', 'ohne');
        expect(mit.thermiken.length).toBeGreaterThan(0);
        expect(ohne.thermiken).toHaveLength(0);
        expect(ohne.hilfen).toBe('ohne');
        expect(ohne.linie).toEqual(mit.linie);
        for (const b of ohne.brocken) expect(Math.abs(b.y - rennlauf.linienHoehe(ohne, b.x))).toBeGreaterThanOrEqual(BODENLAUF.gasse + b.r);
      }
    }
  });

  it('Profile: Bergpass mit den meisten Brocken, Sprint mit den meisten Felsplatten je Sekunde', () => {
    const dichte = (profil: Streckenprofil, art: 'brocken' | 'platten') =>
      SEEDS.reduce((sum, seed) => { const s = strecke(seed, profil); return sum + s[art].length / s.laenge; }, 0);
    expect(dichte('bergpass', 'brocken')).toBeGreaterThan(dichte('sprint', 'brocken'));
    expect(dichte('bergpass', 'brocken')).toBeGreaterThan(dichte('langstrecke', 'brocken'));
    expect(dichte('sprint', 'platten')).toBeGreaterThan(dichte('langstrecke', 'platten'));
    expect(dichte('sprint', 'platten')).toBeGreaterThan(dichte('bergpass', 'platten'));
  });
});

describe('Gelände im Lauf', () => {
  it('die Bezugsläufe bleiben in der Gasse und streifen keinen Brocken', () => {
    for (const profil of PROFILE) {
      for (const seed of SEEDS) {
        const s = strecke(seed, profil);
        for (const art of ['ideal', 'sauber'] as const) {
          const lauf = rennlauf.simuliere(s, fw(), rennlauf.erzeugePilot(art, s, fw()));
          expect(lauf.fertig).toBe(true);
          expect(lauf.gestreift, `${profil} ${seed} ${art}`).toHaveLength(0);
        }
      }
    }
  });

  it('ein Brocken lässt kurz stolpern, je Brocken höchstens einmal; Wendigkeit verkürzt das Stolpern', () => {
    const s = strecke(7, 'bergpass');
    const b = s.brocken[3]!;
    // Pilot, der stur auf die Höhe des Brockens zielt
    const stur: rennlauf.Pilot = () => ({ hoch: false, runter: false, sprint: false, zielY: b.y });
    const lauf = rennlauf.simuliere(s, fw(), stur);
    expect(lauf.gestreift.length).toBeGreaterThan(0);
    expect(new Set(lauf.gestreift).size).toBe(lauf.gestreift.length);
    expect(rennlauf.rennzeit(lauf)).toBeGreaterThan(rennlauf.bezugszeiten(s, fw()).sauber);
    const flink = fw({ ...WERTE, wendigkeit: 100 });
    const steif = fw({ ...WERTE, wendigkeit: 0 });
    expect(flink.stolperDauer).toBeLessThan(steif.stolperDauer);
  });

  it('Panzerung dämpft den Verlust im Geröll; Felsplatten machen schneller', () => {
    expect(fw({ ...WERTE, panzerung: 100 }).geroell).toBeGreaterThan(fw({ ...WERTE, panzerung: 0 }).geroell);
    expect(fw({ ...WERTE, panzerung: 0 }).geroell).toBeCloseTo(1 - BODENLAUF.geroellVerlust);
    const s = strecke(42, 'langstrecke');
    const zeit = (st: rennlauf.Strecke) => rennlauf.rennzeit(rennlauf.simuliere(st, fw(), rennlauf.erzeugePilot('sauber', st, fw())));
    const leer = { ...s, geroell: [], platten: [] };
    // ein Feld über die ganze Hanghöhe: Der Lauf muss hindurch
    const quer = [{ x0: s.laenge * 0.2, x1: s.laenge * 0.6, y0: RENNLAUF.decke, y1: RENNLAUF.boden }];
    expect(zeit({ ...leer, geroell: quer })).toBeGreaterThan(zeit(leer));
    expect(zeit({ ...leer, platten: quer })).toBeLessThan(zeit(leer));
  });

  it('am Boden gibt es keine Strafzeit: die Rennzeit ist die Ankunftszeit', () => {
    for (const seed of SEEDS) {
      const s = strecke(seed, 'sprint');
      const lauf = rennlauf.simuliere(s, fw(), rennlauf.erzeugePilot('schwach', s, fw(), seed));
      expect(rennlauf.rennzeit(lauf)).toBeCloseTo(lauf.zielzeit ?? lauf.t, 2);
    }
  });
});

describe('Stufenlose Höhensteuerung', () => {
  it('der Anteil bestimmt die Steigrate; in der Mitte hält der Drache seine Höhe', () => {
    const s = strecke(1, PROFILE[0]!);
    const nach = (anteil: number): rennlauf.RennZustand => {
      let z = rennlauf.startZustand(s, fw());
      for (let i = 0; i < 20; i++) z = rennlauf.schritt(z, { ...rennlauf.KEINE_EINGABE, zielY: rennlauf.hoehenziel(z, fw(), anteil) }, s, fw());
      return z;
    };
    expect(nach(0).vy).toBeCloseTo(0);
    expect(nach(-0.5).vy).toBeCloseTo(-0.5 * fw().steig);
    expect(nach(1).vy).toBeCloseTo(fw().steig);
  });
});
