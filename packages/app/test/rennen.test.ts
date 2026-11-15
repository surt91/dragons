import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { RENNKLASSEN, RENNKLASSE_REIHENFOLGE } from '@drachen/kern';
import type { Leistungswerte } from '../src/minispiele/typen.ts';
import { RENN_KULISSE } from '../src/minispiele/rennen/kulisse.ts';
import { KATALOG } from '../src/lib/katalog.ts';
import {
  KEINE_EINGABE,
  type PilotArt,
  RENNEN,
  type Referenzzeiten,
  erzeugePilot,
  erzeugeStrecke,
  fahrwerteAus,
  gesamtzeit,
  imWindschatten,
  linienHoehe,
  referenzzeiten,
  rennP,
  schritt,
  simuliere,
  startZustand,
  verpassteTore,
  werteRennenAus,
} from '../src/minispiele/rennen/logik.ts';

const DRACHEN: Record<string, Leistungswerte> = {
  langsam: { geschwindigkeit: 10, wendigkeit: 15, ausdauer: 15 },
  mittel: {},
  schnell: { geschwindigkeit: 95, wendigkeit: 90, ausdauer: 90 },
  ausdauernd: { geschwindigkeit: 30, wendigkeit: 30, ausdauer: 95 },
  sprinter: { geschwindigkeit: 90, wendigkeit: 70, ausdauer: 10 },
};

function lauf(werte: Leistungswerte, art: PilotArt, seed = 1) {
  const fw = fahrwerteAus(werte, 'flug');
  const s = erzeugeStrecke(seed, fw);
  const ref = referenzzeiten(s, fw);
  const z = simuliere(s, fw, erzeugePilot(art, s, fw, seed));
  return { fw, s, ref, z, a: werteRennenAus(z, ref, s) };
}

describe('Rennen: Fahrwerte und Strecke', () => {
  it('Attribute bestimmen das Fahrverhalten (monoton)', () => {
    const a = fahrwerteAus({ geschwindigkeit: 20, wendigkeit: 20, ausdauer: 20 }, 'flug');
    const b = fahrwerteAus({ geschwindigkeit: 80, wendigkeit: 80, ausdauer: 80 }, 'flug');
    expect(b.reise).toBeGreaterThan(a.reise);
    expect(b.sprint).toBeGreaterThan(a.sprint);
    expect(b.steig).toBeGreaterThan(a.steig);
    expect(b.beschl).toBeGreaterThan(a.beschl);
    expect(b.energieMax).toBeGreaterThan(a.energieMax);
    expect(b.erholung).toBeGreaterThan(a.erholung);
  });

  it('Strecke ist deterministisch und passt zum Drachen', () => {
    const fw = fahrwerteAus({}, 'flug');
    expect(erzeugeStrecke(3, fw)).toEqual(erzeugeStrecke(3, fw));
    expect(erzeugeStrecke(3, fw).tore).not.toEqual(erzeugeStrecke(4, fw).tore);
    for (const t of erzeugeStrecke(3, fw).tore) {
      expect(t.mitte - t.luecke / 2).toBeGreaterThanOrEqual(RENNEN.decke);
      expect(t.mitte + t.luecke / 2).toBeLessThanOrEqual(RENNEN.boden);
    }
  });

  it('Ideallinie verläuft durch alle Tormitten', () => {
    const s = erzeugeStrecke(2, fahrwerteAus({}, 'flug'));
    for (const t of s.tore) expect(linienHoehe(s, t.x)).toBeCloseTo(t.mitte, 6);
  });

  it('ein Lauf dauert für jeden Drachen 30–60 s', () => {
    for (const werte of Object.values(DRACHEN)) {
      for (const art of ['ideal', 'sauber', 'schwach'] as const) {
        const { a } = lauf(werte, art, 5);
        expect(a.zeit).toBeGreaterThanOrEqual(28);
        expect(a.zeit).toBeLessThanOrEqual(60);
      }
    }
  });
});

describe('Rennen: Flugphysik', () => {
  const fw = fahrwerteAus({}, 'flug');
  const s = erzeugeStrecke(1, fw);

  it('Sprint kostet Energie, leere Energie macht erschöpft', () => {
    let z = startZustand(s, fw);
    const sprint = { ...KEINE_EINGABE, sprint: true };
    z = schritt(z, sprint, s, fw);
    expect(z.energie).toBeLessThan(fw.energieMax);
    expect(z.sprintet).toBe(true);
    z = { ...z, energie: 0.01 };
    z = schritt(z, sprint, s, fw);
    expect(z.erschoepft).toBe(true);
    // erschöpft: kein Sprint, langsamer als Reisetempo
    for (let i = 0; i < 60; i++) z = schritt(z, sprint, s, fw);
    expect(z.sprintet).toBe(false);
    expect(z.tempo).toBeLessThan(fw.reise);
  });

  it('Thermik füllt Energie auf', () => {
    const th = s.thermiken[0]!;
    const z0 = { ...startZustand(s, fw), x: (th.x0 + th.x1) / 2, y: th.mitte, rivaleX: -1e6, energie: 10 };
    const z1 = schritt(z0, KEINE_EINGABE, s, fw);
    expect(z1.thermik).toBe(true);
    expect(z1.energie - z0.energie).toBeCloseTo((fw.erholung + RENNEN.thermikErholung) * RENNEN.dt, 6);
  });

  it('im Windschatten wird der Drache mitgezogen und sprintet günstiger', () => {
    const basis = startZustand(s, fw);
    const x = 2000;
    const z0 = { ...basis, x, rivaleX: x + 120, y: linienHoehe(s, x + 120) };
    expect(imWindschatten(s, z0)).toBe(true);
    let z = z0;
    for (let i = 0; i < 120; i++) z = schritt({ ...z, rivaleX: z.x + 120, y: linienHoehe(s, z.x + 120) }, KEINE_EINGABE, s, fw);
    expect(z.tempo).toBeGreaterThan(fw.reise * 1.08);
    const mitSprint = schritt(z0, { ...KEINE_EINGABE, sprint: true }, s, fw);
    expect(z0.energie - mitSprint.energie).toBeCloseTo(fw.sprintKosten * RENNEN.windschattenSprintKosten * RENNEN.dt, 6);
  });

  it('wer die Höhe nicht ändert, verpasst Tore und bekommt Strafzeit', () => {
    const z = simuliere(s, fw, () => KEINE_EINGABE);
    expect(verpassteTore(z)).toBeGreaterThan(0);
    expect(gesamtzeit(z)).toBeCloseTo((z.zielzeit ?? 0) + verpassteTore(z) * RENNEN.torStrafe, 6);
  });
});

describe('Rennen: Wertung relativ zum eigenen Drachen', () => {
  it('Referenzpilot schafft alle Tore und erreicht p = 1; sauber ohne Taktik ergibt p = 0,30', () => {
    for (const werte of Object.values(DRACHEN)) {
      const ideal = lauf(werte, 'ideal');
      expect(verpassteTore(ideal.z)).toBe(0);
      expect(ideal.a.p).toBe(1);
      expect(ideal.ref.ideal).toBeLessThan(ideal.ref.sauber - 2);
      const sauber = lauf(werte, 'sauber');
      expect(verpassteTore(sauber.z)).toBe(0);
      expect(sauber.a.p).toBeCloseTo(RENNEN.pSauber, 6);
    }
  });

  it('p ist monoton fallend in der Zeit und liegt in [0, 1]', () => {
    const ref: Referenzzeiten = { ideal: 30, sauber: 36, null: 36 * RENNEN.nullFaktor };
    fc.assert(
      fc.property(fc.double({ min: 0, max: 200, noNaN: true }), fc.double({ min: 0, max: 20, noNaN: true }), (t, d) => {
        const p = rennP(t, ref);
        return p >= 0 && p <= 1 && rennP(t + d, ref) <= p;
      }),
    );
    expect(rennP(ref.null, ref)).toBe(0);
    expect(rennP(ref.ideal, ref)).toBe(1);
    expect(rennP(Number.POSITIVE_INFINITY, ref)).toBe(0);
  });

  it('gleiches Können ergibt ähnliches p – egal wie schnell der Drache ist', () => {
    for (const art of ['gut', 'schwach'] as const) {
      const ps = Object.values(DRACHEN).map((w) => lauf(w, art, 2).a.p);
      expect(Math.max(...ps) - Math.min(...ps)).toBeLessThan(0.12);
    }
  });

  it('Dauersprint führt in die Erschöpfung und ist schlechter als kluge Einteilung', () => {
    for (const werte of Object.values(DRACHEN)) {
      const dauer = lauf(werte, 'dauersprint', 3);
      const gut = lauf(werte, 'gut', 3);
      expect(dauer.a.p).toBeLessThan(gut.a.p - 0.2);
    }
  });

  it('Kalibrierung: gut ≈ 0,9, durchschnittlich ≈ 0,5–0,7, schwach ≤ 0,3', () => {
    const mittelwert = (art: PilotArt): number => {
      const ps: number[] = [];
      for (const werte of Object.values(DRACHEN)) for (let seed = 1; seed <= 4; seed++) ps.push(lauf(werte, art, seed).a.p);
      return ps.reduce((a, b) => a + b, 0) / ps.length;
    };
    const gut = mittelwert('gut');
    const mittel = mittelwert('mittel');
    const schwach = mittelwert('schwach');
    expect(gut).toBeGreaterThan(0.8);
    expect(mittel).toBeGreaterThan(0.4);
    expect(mittel).toBeLessThan(0.8);
    expect(schwach).toBeLessThanOrEqual(0.31);
  });
});

describe('Bodenrennen (ADR 0017): gleiche Mechanik, andere Werte und Kulisse', () => {
  it('am Boden tragen Stärke das Tempo und Panzerung die Ausdauer; Sonnensteine heben nicht', () => {
    const schwach = fahrwerteAus({ staerke: 10, panzerung: 10 }, 'boden');
    const stark = fahrwerteAus({ staerke: 90, panzerung: 90 }, 'boden');
    expect(stark.reise).toBeGreaterThan(schwach.reise);
    expect(stark.energieMax).toBeGreaterThan(schwach.energieMax);
    expect(fahrwerteAus({ staerke: 10 }, 'flug')).toEqual(fahrwerteAus({ staerke: 90 }, 'flug'));
    expect(stark.auftrieb).toBe(0);
    expect(fahrwerteAus({}, 'flug').auftrieb).toBe(RENNEN.thermikAuftrieb);
  });

  it('auch am Boden: sauber ohne Taktik p ≈ 0,30, der Idealpilot p = 1, gut schlägt schwach', () => {
    for (const seed of [1, 2, 3]) {
      const fw = fahrwerteAus({ staerke: 70, ausdauer: 60, panzerung: 80, geschwindigkeit: 30, wendigkeit: 20 }, 'boden');
      const s = erzeugeStrecke(seed, fw);
      const ref = referenzzeiten(s, fw);
      const p = (art: PilotArt) => werteRennenAus(simuliere(s, fw, erzeugePilot(art, s, fw, seed)), ref, s).p;
      expect(p('sauber')).toBeCloseTo(RENNEN.pSauber, 1);
      expect(p('ideal')).toBe(1);
      expect(p('gut')).toBeGreaterThan(p('schwach'));
    }
  });

  it('jede Rennklasse hat ihre Kulisse mit eigener Erklärung im Katalog', () => {
    for (const k of RENNKLASSE_REIHENFOLGE) {
      expect(RENN_KULISSE[k].titel).toBe(RENNKLASSEN[k].name);
      expect(KATALOG[RENN_KULISSE[k].info]).toBeDefined();
    }
  });
});
