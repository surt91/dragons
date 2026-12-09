import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { RENNKLASSEN, RENNKLASSE_REIHENFOLGE, RENNLAUF, type Rennklasse, alsLeistung, pAusErgebnis, rennlauf, rennwert } from '@drachen/kern';
import { type Leistungswerte, P_SAUBER, wert } from '../src/minispiele/typen.ts';
import { RENN_KULISSE } from '../src/minispiele/rennen/kulisse.ts';
import { feldgegnerSkala } from '../src/minispiele/rennen/zeichnen.ts';
import { KATALOG } from '../src/lib/katalog.ts';

/** Fahrwerte wie im Kern: das Tempo aus dem Rennwert (Sprint), die übrigen Werte direkt (ADR 0021). */
function fahrwerteAus(w: Leistungswerte, k: Rennklasse) {
  const x = (id: Parameters<typeof wert>[1]) => wert(w, id);
  const rw = rennwert({ geschwindigkeit: x('geschwindigkeit'), wendigkeit: x('wendigkeit'), ausdauer: x('ausdauer'), masse: 30, staerke: x('staerke'), panzerung: x('panzerung') }, 'sprint', k);
  return rennlauf.fahrwerte(w, rw, k);
}

/** p einer Rennzeit, gemessen an den Bezugszeiten (wie der Kern es für die Worte zum Ergebnis tut). */
const rennP = (zeit: number, ref: rennlauf.Bezugszeiten): number => pAusErgebnis('rennen', alsLeistung('rennen', ref), zeit);
const werteRennenAus = (z: rennlauf.RennZustand, ref: rennlauf.Bezugszeiten) => ({ zeit: rennlauf.rennzeit(z), p: rennP(rennlauf.rennzeit(z), ref) });

const DRACHEN: Record<string, Leistungswerte> = {
  langsam: { geschwindigkeit: 10, wendigkeit: 15, ausdauer: 15 },
  mittel: {},
  schnell: { geschwindigkeit: 95, wendigkeit: 90, ausdauer: 90 },
  ausdauernd: { geschwindigkeit: 30, wendigkeit: 30, ausdauer: 95 },
  sprinter: { geschwindigkeit: 90, wendigkeit: 70, ausdauer: 10 },
};

function lauf(werte: Leistungswerte, art: rennlauf.PilotArt, seed = 1) {
  const fw = fahrwerteAus(werte, 'flug');
  const s = rennlauf.erzeugeStrecke(seed, 'sprint', 'mit', 'flug', 'mit');
  const ref = rennlauf.bezugszeiten(s, fw);
  const z = rennlauf.simuliere(s, fw, rennlauf.erzeugePilot(art, s, fw, seed));
  return { fw, s, ref, z, a: werteRennenAus(z, ref) };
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

  it('Strecke ist deterministisch und für alle Drachen gleich; der Bergpass hat größere Sprünge', () => {
    expect(rennlauf.erzeugeStrecke(3, 'sprint', 'mit', 'flug', 'mit')).toEqual(rennlauf.erzeugeStrecke(3, 'sprint', 'mit', 'flug', 'mit'));
    expect(rennlauf.erzeugeStrecke(3, 'sprint', 'mit', 'flug', 'mit').tore).not.toEqual(rennlauf.erzeugeStrecke(4, 'sprint', 'mit', 'flug', 'mit').tore);
    expect(rennlauf.erzeugeStrecke(3, 'langstrecke', 'mit', 'flug', 'mit').laenge).toBeGreaterThan(rennlauf.erzeugeStrecke(3, 'sprint', 'mit', 'flug', 'mit').laenge);
    const sprung = (p: 'sprint' | 'bergpass') => Math.max(...[1, 2, 3].flatMap((seed) => rennlauf.erzeugeStrecke(seed, p, 'mit', 'flug', 'mit').tore.map((t, i, a) => Math.abs(t.mitte - (a[i - 1]?.mitte ?? t.mitte)))));
    expect(sprung('bergpass')).toBeGreaterThan(sprung('sprint'));
    for (const t of rennlauf.erzeugeStrecke(3, 'bergpass', 'mit', 'flug', 'mit').tore) {
      expect(t.mitte - t.luecke / 2).toBeGreaterThanOrEqual(RENNLAUF.decke);
      expect(t.mitte + t.luecke / 2).toBeLessThanOrEqual(RENNLAUF.boden);
    }
  });

  it('Ideallinie verläuft durch alle Tormitten', () => {
    const s = rennlauf.erzeugeStrecke(2, 'sprint', 'mit', 'flug', 'mit');
    for (const t of s.tore) expect(rennlauf.linienHoehe(s, t.x)).toBeCloseTo(t.mitte, 6);
  });

  it('ein langsamer Drache braucht sichtbar länger; jeder Lauf dauert 10–90 s', () => {
    for (const werte of Object.values(DRACHEN)) {
      for (const art of ['ideal', 'sauber', 'schwach'] as const) {
        const { a } = lauf(werte, art, 5);
        expect(a.zeit).toBeGreaterThanOrEqual(10);
        expect(a.zeit).toBeLessThanOrEqual(90);
      }
    }
    expect(lauf(DRACHEN['langsam']!, 'sauber').a.zeit).toBeGreaterThan(lauf(DRACHEN['schnell']!, 'sauber').a.zeit * 1.3);
  });
});

describe('Rennen: Flugphysik', () => {
  const fw = fahrwerteAus({}, 'flug');
  const s = rennlauf.erzeugeStrecke(1, 'sprint', 'mit', 'flug', 'mit');

  it('Sprint kostet Energie, leere Energie macht erschöpft', () => {
    let z = rennlauf.startZustand(s, fw);
    const sprint = { ...rennlauf.KEINE_EINGABE, sprint: true };
    z = rennlauf.schritt(z, sprint, s, fw);
    expect(z.energie).toBeLessThan(fw.energieMax);
    expect(z.sprintet).toBe(true);
    z = { ...z, energie: 0.01 };
    z = rennlauf.schritt(z, sprint, s, fw);
    expect(z.erschoepft).toBe(true);
    // erschöpft: kein Sprint, langsamer als Reisetempo
    for (let i = 0; i < 60; i++) z = rennlauf.schritt(z, sprint, s, fw);
    expect(z.sprintet).toBe(false);
    expect(z.tempo).toBeLessThan(fw.reise);
  });

  it('Thermik füllt Energie auf', () => {
    const th = s.thermiken[0]!;
    const z0 = { ...rennlauf.startZustand(s, fw), x: (th.x0 + th.x1) / 2, y: th.mitte, rivaleX: -1e6, energie: 10 };
    const z1 = rennlauf.schritt(z0, rennlauf.KEINE_EINGABE, s, fw);
    expect(z1.thermik).toBe(true);
    expect(z1.energie - z0.energie).toBeCloseTo((fw.erholung + RENNLAUF.thermikErholung) * RENNLAUF.dt, 6);
  });

  it('im Windschatten wird der Drache mitgezogen und sprintet günstiger', () => {
    const basis = rennlauf.startZustand(s, fw);
    const x = 2000;
    const z0 = { ...basis, x, rivaleX: x + 120, y: rennlauf.linienHoehe(s, x + 120) };
    expect(rennlauf.imWindschatten(s, z0, fw)).toBe(true);
    let z = z0;
    for (let i = 0; i < 120; i++) z = rennlauf.schritt({ ...z, rivaleX: z.x + 120, y: rennlauf.linienHoehe(s, z.x + 120) }, rennlauf.KEINE_EINGABE, s, fw);
    expect(z.tempo).toBeGreaterThan(fw.reise * 1.08);
    const mitSprint = rennlauf.schritt(z0, { ...rennlauf.KEINE_EINGABE, sprint: true }, s, fw);
    expect(z0.energie - mitSprint.energie).toBeCloseTo(fw.sprintKosten * RENNLAUF.windschattenSprintKosten * RENNLAUF.dt, 6);
  });

  it('ohne Schrittmacher (Renn-Probe) gibt es keinen Windschatten, der beste Lauf sprintet trotzdem', () => {
    const allein = rennlauf.erzeugeStrecke(1, 'sprint', 'ohne', 'flug', 'mit');
    const x = 2000;
    const z0 = { ...rennlauf.startZustand(allein, fw), x, rivaleX: x + 120, y: rennlauf.linienHoehe(allein, x + 120) };
    expect(rennlauf.imWindschatten(allein, z0, fw)).toBe(false);
    const ideal = rennlauf.simuliere(allein, fw, rennlauf.erzeugePilot('ideal', allein, fw));
    expect(ideal.zeitWindschatten).toBe(0);
    expect(ideal.zeitSprint).toBeGreaterThan(1);
    const b = rennlauf.bezugszeiten(allein, fw);
    expect(b.ideal).toBeLessThan(b.sauber);
    // Ohne Windschatten ist der beste Lauf langsamer als mit, der saubere (ohne Sprint) gleich schnell.
    const mit = rennlauf.bezugszeiten(s, fw);
    expect(b.ideal).toBeGreaterThan(mit.ideal);
    expect(b.sauber).toBe(mit.sauber);
  });

  it('wer die Höhe nicht ändert, verpasst Tore und bekommt Strafzeit', () => {
    const z = rennlauf.simuliere(s, fw, () => rennlauf.KEINE_EINGABE);
    expect(rennlauf.verpassteTore(z)).toBeGreaterThan(0);
    expect(rennlauf.rennzeit(z)).toBeCloseTo((z.zielzeit ?? 0) + rennlauf.verpassteTore(z) * RENNLAUF.torStrafe, 2);
  });
});

describe('Rennen: Führungsgüte am Bezug des eigenen Drachen', () => {
  it('Referenzpilot schafft alle Tore und erreicht p = 1; sauber ohne Taktik ergibt p = 0,30', () => {
    for (const werte of Object.values(DRACHEN)) {
      const ideal = lauf(werte, 'ideal');
      expect(rennlauf.verpassteTore(ideal.z)).toBe(0);
      expect(ideal.a.p).toBe(1);
      expect(ideal.ref.ideal).toBeLessThan(ideal.ref.sauber * 0.95);
      const sauber = lauf(werte, 'sauber');
      expect(rennlauf.verpassteTore(sauber.z)).toBe(0);
      expect(sauber.a.p).toBeCloseTo(P_SAUBER, 6);
    }
  });

  it('p ist monoton fallend in der Zeit und liegt in [0, 1]', () => {
    const ref: rennlauf.Bezugszeiten = { ideal: 30, sauber: 36, null: 36 * RENNLAUF.nullFaktor };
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
      expect(Math.max(...ps) - Math.min(...ps)).toBeLessThan(0.2);
    }
  });

  it('Dauersprint führt in die Erschöpfung und ist schlechter als kluge Einteilung', () => {
    for (const werte of Object.values(DRACHEN)) {
      const dauer = lauf(werte, 'dauersprint', 3);
      const gut = lauf(werte, 'gut', 3);
      expect(dauer.a.p).toBeLessThan(gut.a.p);
    }
  });

  it('Kalibrierung: gut ≈ 0,9, durchschnittlich ≈ 0,5–0,7, schwach ≤ 0,3', () => {
    const mittelwert = (art: rennlauf.PilotArt): number => {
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

describe('Bodenrennen (ADR 0017, 0044): gleiche Steuerung, Gelände statt Toren, andere Werte und Kulisse', () => {
  it('am Boden tragen Stärke das Tempo und Panzerung die Ausdauer; Sonnensteine heben nicht', () => {
    const schwach = fahrwerteAus({ staerke: 10, panzerung: 10 }, 'boden');
    const stark = fahrwerteAus({ staerke: 90, panzerung: 90 }, 'boden');
    expect(stark.reise).toBeGreaterThan(schwach.reise);
    expect(stark.energieMax).toBeGreaterThan(schwach.energieMax);
    expect(fahrwerteAus({ staerke: 10 }, 'flug')).toEqual(fahrwerteAus({ staerke: 90 }, 'flug'));
    expect(stark.auftrieb).toBe(0);
    expect(fahrwerteAus({}, 'flug').auftrieb).toBe(RENNLAUF.thermikAuftrieb);
  });

  it('auch am Boden: sauber ohne Taktik p ≈ 0,30, der Idealpilot p = 1, gut schlägt schwach', () => {
    for (const seed of [1, 2, 3]) {
      const fw = fahrwerteAus({ staerke: 70, ausdauer: 60, panzerung: 80, geschwindigkeit: 30, wendigkeit: 20 }, 'boden');
      const s = rennlauf.erzeugeStrecke(seed, 'sprint', 'mit', 'boden', 'mit');
      const ref = rennlauf.bezugszeiten(s, fw);
      const p = (art: rennlauf.PilotArt) => werteRennenAus(rennlauf.simuliere(s, fw, rennlauf.erzeugePilot(art, s, fw, seed)), ref).p;
      expect(p('sauber')).toBeCloseTo(P_SAUBER, 1);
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

describe('Feldgegner je Tiefenbahn', () => {
  it('Bahn 0 hat die Größe des eigenen Drachen, hintere Bahnen kleiner, vordere größer', () => {
    expect(feldgegnerSkala(0)).toBe(1);
    fc.assert(fc.property(fc.double({ min: -1, max: 1, noNaN: true }), fc.double({ min: -1, max: 1, noNaN: true }), (a, b) => {
      if (a + 1e-6 < b) expect(feldgegnerSkala(a)).toBeLessThan(feldgegnerSkala(b));
      expect(feldgegnerSkala(a)).toBeGreaterThan(0.8);
      expect(feldgegnerSkala(a)).toBeLessThan(1.2);
    }));
  });
});
