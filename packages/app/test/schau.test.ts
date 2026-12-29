import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { REFERENZ_AUSSEHEN, SCHAU_TEILE, type ArtId } from '@drachen/kern';
import {
  type Moment,
  type Richter,
  SCHAU_ABLAUF,
  SCHAU_MERKMALE,
  type SchauMerkmal,
  type Staerken,
  besteWahl,
  erzeugeProgramm,
  momentQualitaet,
  richterDerVeranstaltung,
  schauP,
  simuliereEingaben,
  staerkenAusAussehen,
  trefferStufe,
  unruheAusGelassenheit,
  verfuegbareMerkmale,
  pNachRunde,
  rundenEnde,
  werteRhythmusAus,
  werteSchauAus,
  wertungspause,
  erscheinungsphase,
} from '../src/minispiele/schau/logik.ts';
import { gibtBild } from '../src/raeume/bilder.ts';

const ARTEN = Object.keys(REFERENZ_AUSSEHEN) as ArtId[];
const programm = (art: ArtId = 'glutdrache', gelassenheit = 50, seed = 1) =>
  erzeugeProgramm({ aussehen: REFERENZ_AUSSEHEN[art], werte: { gelassenheit }, seed });

describe('Ringvorführung: Richter', () => {
  const anredePasst = (r: { name: string; figur: string }) => (r.name.startsWith('Richterin ') ? 'richterin' : 'richter') === r.figur;

  it('jeder Richter hat eine gemalte Figur hinter dem Pult; Richterinnen die Richterin', () => {
    const richter = new Map(Array.from({ length: 60 }, (_, seed) => programm('glutdrache', 50, seed).richter).map((r) => [r.name, r.figur]));
    expect(richter.size).toBeGreaterThan(3);
    for (const [name, figur] of richter) {
      expect(gibtBild(`figuren/${figur}`), name).toBe(true);
      expect(anredePasst({ name, figur }), name).toBe(true);
    }
  });

  it('je Veranstaltung fest; über viele Veranstaltungen Richter und Richterin etwa gleich oft', () => {
    // Kennungen wie im Startfenster: Hash von Festtag und Veranstaltung, also oft nahe beieinander
    const kennungen = Array.from({ length: 2000 }, (_, i) => (i * 0x01000193) >>> 0);
    const zahl = { richter: 0, richterin: 0 };
    for (const k of kennungen) {
      const r = richterDerVeranstaltung(k);
      expect(richterDerVeranstaltung(k)).toEqual(r);
      expect(anredePasst(r), r.name).toBe(true);
      zahl[r.figur]++;
    }
    expect(zahl.richterin / kennungen.length).toBeGreaterThan(0.4);
    expect(zahl.richterin / kennungen.length).toBeLessThan(0.6);
    // Auch aufeinanderfolgende Kennungen streuen
    const folge = new Set(Array.from({ length: 40 }, (_, i) => richterDerVeranstaltung(i).figur));
    expect(folge.size).toBe(2);
  });

  it('gleiche Veranstaltung, verschiedene Starts: dieselbe Person, die Vorlieben hängen am Start', () => {
    const p = (seed: number) => erzeugeProgramm({ aussehen: REFERENZ_AUSSEHEN.glutdrache, werte: {}, seed, richterKennung: 77 });
    const a = p(1).richter;
    const b = p(2).richter;
    expect({ name: b.name, figur: b.figur }).toEqual({ name: a.name, figur: a.figur });
    expect(b.vorlieben).not.toEqual(a.vorlieben);
  });
});

function streuung(xs: number[]): number {
  const m = xs.reduce((a, b) => a + b, 0) / xs.length;
  return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / xs.length);
}

function abstaende(schlaege: readonly number[]): number[] {
  // nur innerhalb der Laufabschnitte
  const d: number[] = [];
  for (let i = 1; i < schlaege.length; i++) {
    const a = schlaege[i]! - schlaege[i - 1]!;
    if (a < 1.5) d.push(a);
  }
  return d;
}

describe('Ringvorführung: Programm', () => {
  it('ist deterministisch über den Seed', () => {
    expect(programm('wyvern', 30, 7)).toEqual(programm('wyvern', 30, 7));
    expect(programm('wyvern', 30, 7).schlaege).not.toEqual(programm('wyvern', 30, 8).schlaege);
  });

  it('dauert 30–60 s (ohne die Wertungspausen), Schritte aufsteigend und nicht zu dicht', () => {
    for (const art of ARTEN) {
      for (const g of [0, 50, 100]) {
        const p = programm(art, g, 3);
        const spiel = p.ende - SCHAU_ABLAUF.abschnitte * SCHAU_ABLAUF.wertungPause;
        expect(spiel).toBeGreaterThanOrEqual(30);
        expect(spiel).toBeLessThanOrEqual(60);
        expect(p.schlaege).toHaveLength(SCHAU_ABLAUF.abschnitte * SCHAU_ABLAUF.schlaegeJeAbschnitt);
        expect(p.momente).toHaveLength(SCHAU_ABLAUF.abschnitte);
        for (let i = 1; i < p.schlaege.length; i++) {
          expect(p.schlaege[i]! - p.schlaege[i - 1]!).toBeGreaterThanOrEqual(SCHAU_ABLAUF.kuerzesterTakt - 1e-9);
        }
      }
    }
  });

  it('Gelassenheit beruhigt den Takt: gelassene Drachen laufen gleichmäßig', () => {
    expect(unruheAusGelassenheit(90)).toBe(0);
    expect(unruheAusGelassenheit(5)).toBe(1);
    const ruhig = streuung(abstaende(programm('funkendrache', 90, 4).schlaege));
    const nervoes = streuung(abstaende(programm('funkendrache', 10, 4).schlaege));
    expect(ruhig).toBeLessThan(1e-9);
    expect(nervoes).toBeGreaterThan(0.05);
  });

  it('bietet nur Merkmale an, die der Drache zeigen kann', () => {
    expect(verfuegbareMerkmale(REFERENZ_AUSSEHEN.lindwurm)).not.toContain('fluegel');
    for (let seed = 1; seed < 30; seed++) {
      for (const m of programm('lindwurm', 50, seed).momente) {
        expect(m.optionen).toHaveLength(3);
        expect(m.optionen).not.toContain('fluegel');
        expect(new Set(m.optionen).size).toBe(3);
      }
    }
  });
});

describe('Ringvorführung: Wertungspause (Spieltest 2, Nr. 28)', () => {
  it('nach jeder Runde eine Pause ohne Schritt, bis der nächste Abschnitt beginnt; der Countdown endet am ersten Takt', () => {
    for (const seed of [1, 2, 3, 4]) {
      const p = programm('wyvern', 20, seed);
      for (let r = 0; r < p.momente.length; r++) {
        const von = rundenEnde(p, r);
        const bis = p.abschnitte[r + 1]?.beginn ?? p.ende;
        expect(bis - von).toBeCloseTo(SCHAU_ABLAUF.wertungPause, 9);
        expect(p.schlaege.some((x) => x >= von - SCHAU_ABLAUF.fenster && x < bis), `Runde ${r + 1}`).toBe(false);
        const mitte = wertungspause(p, (von + bis) / 2);
        expect(mitte?.runde).toBe(r);
        expect(mitte?.naechsterTakt).toBe(r + 1 < p.momente.length);
        expect(mitte!.rest).toBeCloseTo((bis - von) / 2, 9);
        if (r + 1 < p.momente.length) expect(p.schlaege.find((x) => x >= von)).toBeCloseTo(bis, 9);
      }
      expect(wertungspause(p, SCHAU_ABLAUF.vorlauf + 0.1)).toBeNull();
      expect(wertungspause(p, p.momente[0]!.beginn + 0.5)).toBeNull();
    }
  });

  it('ändert die Wertung nicht: Ergebnis hängt nur am Abstand der Drücke zu den Schritten', () => {
    const p = programm('glutdrache', 40, 5);
    const ohne = { ...p, schlaege: p.schlaege.map((x) => x + 7), abschnitte: p.abschnitte.map((a) => ({ beginn: a.beginn + 7, ende: a.ende + 7 })) };
    const e = simuliereEingaben(p, 'mittel', 9);
    const verschoben = e.druecke.map((x) => x + 7);
    expect(werteSchauAus(ohne, verschoben, e.wahlen).p).toBeCloseTo(werteSchauAus(p, e.druecke, e.wahlen).p, 12);
    // Ein Druck in der Pause trifft keinen Schritt.
    const inPause = (rundenEnde(p, 0) + p.abschnitte[1]!.beginn) / 2;
    expect(werteRhythmusAus(p.schlaege, [inPause]).treffer).toHaveLength(0);
    expect(pNachRunde(p, e.druecke, e.wahlen, p.momente.length - 1)).toBeCloseTo(werteSchauAus(p, e.druecke, e.wahlen).p, 12);
  });
});

describe('Ringvorführung: Rhythmus', () => {
  const schlaege = [1, 2, 3, 4];

  it('Trefferstufen nach Abweichung', () => {
    expect(trefferStufe(0.01)?.punkte).toBe(1);
    expect(trefferStufe(-0.08)?.punkte).toBe(0.75);
    expect(trefferStufe(0.14)?.punkte).toBe(0.4);
    expect(trefferStufe(0.2)?.punkte).toBe(0.15);
    expect(trefferStufe(0.3)).toBeNull();
  });

  it('genau im Takt → 1, nichts gedrückt → 0', () => {
    expect(werteRhythmusAus(schlaege, schlaege).qualitaet).toBe(1);
    expect(werteRhythmusAus(schlaege, []).qualitaet).toBe(0);
  });

  it('jeder Schritt zählt nur einmal; überzählige Drücke sind Fehltritte', () => {
    const a = werteRhythmusAus(schlaege, [1, 1.01, 2, 3, 4]);
    expect(a.treffer).toHaveLength(4);
    expect(a.fehltritte).toBe(1);
    expect(a.qualitaet).toBeCloseTo((4 - SCHAU_ABLAUF.fehltrittAbzug) / 4);
  });

  it('Dauerdrücken lohnt sich nicht', () => {
    const spam = Array.from({ length: 120 }, (_, i) => i * 0.05);
    expect(werteRhythmusAus(schlaege, spam).qualitaet).toBe(0);
  });

  it('Qualität liegt immer in [0, 1]', () => {
    fc.assert(
      fc.property(fc.array(fc.double({ min: -1, max: 50, noNaN: true }), { maxLength: 80 }), (druecke) => {
        const q = werteRhythmusAus(programm().schlaege, druecke).qualitaet;
        return q >= 0 && q <= 1;
      }),
    );
  });
});

describe('Ringvorführung: Präsentation relativ zum eigenen Drachen', () => {
  const richter: Richter = {
    name: 'Testrichterin',
    figur: 'richterin',
    bekannt: true,
    vorlieben: { hoerner: 1, fluegel: 0.5, muster: 0.9, farbe: 0, schwanz: 0.4, haltung: 0.4 },
  };
  const moment: Moment = { beginn: 0, dauer: 4, blick: 'fluegel', optionen: ['hoerner', 'fluegel', 'farbe'] };
  const stark: Staerken = { hoerner: 0.9, fluegel: 0.8, muster: 0.6, farbe: 0.7, schwanz: 0.5, haltung: 0.5 };

  it('beste Wahl → 1, schlechteste → 0, keine Wahl → 0', () => {
    const beste = besteWahl(moment, richter, stark);
    expect(momentQualitaet(moment, beste, richter, stark)).toBe(1);
    expect(momentQualitaet(moment, 'farbe', richter, stark)).toBe(0);
    expect(momentQualitaet(moment, null, richter, stark)).toBe(0);
  });

  it('der Blick des Richters zählt mit', () => {
    // ohne Blickbonus wären die Hörner besser; mit Blick auf die Flügel kippt es
    expect(besteWahl({ ...moment, blick: 'hoerner' }, richter, stark)).toBe('hoerner');
    const gleich: Staerken = { ...stark, hoerner: 0.8 };
    expect(besteWahl(moment, richter, gleich)).toBe('fluegel');
  });

  it('ein schwächerer Drache kann dieselbe Qualität erreichen (Skalierung der Stärken egal)', () => {
    fc.assert(
      fc.property(
        fc.record(Object.fromEntries(SCHAU_MERKMALE.map((m) => [m, fc.double({ min: 0.05, max: 1, noNaN: true })])) as Record<SchauMerkmal, fc.Arbitrary<number>>),
        fc.double({ min: 0.1, max: 1, noNaN: true }),
        fc.constantFrom(...moment.optionen),
        (s, faktor, wahl) => {
          const schwach = Object.fromEntries(SCHAU_MERKMALE.map((m) => [m, s[m] * faktor])) as Staerken;
          return Math.abs(momentQualitaet(moment, wahl, richter, s) - momentQualitaet(moment, wahl, richter, schwach)) < 1e-9;
        },
      ),
    );
  });

  it('Stärken aus dem Aussehen liegen in [0, 1]; ohne Flügel keine Flügelstärke', () => {
    for (const art of ARTEN) {
      for (const w of Object.values(staerkenAusAussehen(REFERENZ_AUSSEHEN[art]))) {
        expect(w).toBeGreaterThanOrEqual(0);
        expect(w).toBeLessThanOrEqual(1);
      }
    }
    expect(staerkenAusAussehen(REFERENZ_AUSSEHEN.lindwurm).fluegel).toBe(0);
  });
});

describe('Ringvorführung: Gesamtwertung', () => {
  it('perfektes Spiel → p = 1, nichts tun → p = 0', () => {
    for (const art of ARTEN) {
      const prog = programm(art, 20, 5);
      const beste = prog.momente.map((m) => besteWahl(m, prog.richter, prog.staerken));
      expect(werteSchauAus(prog, prog.schlaege, beste).p).toBe(1);
      expect(werteSchauAus(prog, [], []).p).toBe(0);
    }
  });

  it('p ist monoton in beiden Teilwerten und liegt in [0, 1]', () => {
    fc.assert(
      fc.property(fc.double({ min: 0, max: 1, noNaN: true }), fc.double({ min: 0, max: 1, noNaN: true }), fc.double({ min: 0, max: 0.5, noNaN: true }), (r, pr, d) => {
        const p = schauP(r, pr);
        return p >= 0 && p <= 1 && schauP(Math.min(1, r + d), pr) >= p && schauP(r, Math.min(1, pr + d)) >= p;
      }),
    );
  });

  it('Kalibrierung: gut ≈ 0,9, durchschnittlich ≈ 0,5, schwach deutlich darunter', () => {
    const mittelwert = (modus: 'gut' | 'mittel' | 'schwach'): number => {
      let summe = 0;
      let n = 0;
      for (const art of ARTEN) {
        for (let seed = 1; seed <= 12; seed++) {
          const prog = programm(art, 30 + seed * 4, seed);
          const e = simuliereEingaben(prog, modus, seed);
          summe += werteSchauAus(prog, e.druecke, e.wahlen).p;
          n++;
        }
      }
      return summe / n;
    };
    const gut = mittelwert('gut');
    const mittel = mittelwert('mittel');
    const schwach = mittelwert('schwach');
    expect(gut).toBeGreaterThan(0.8);
    expect(mittel).toBeGreaterThan(0.4);
    expect(mittel).toBeLessThan(0.65);
    expect(schwach).toBeLessThan(0.4);
    expect(gut).toBeGreaterThan(mittel);
    expect(mittel).toBeGreaterThan(schwach);
  });
});

describe('Ringvorführung – Gang der Papierfigur', () => {
  it('die Gangzyklen wachsen mit dem Weg und fallen mit der Schrittweite', async () => {
    const { gangZyklen } = await import('../src/minispiele/schau/zeichnen.ts');
    expect(gangZyklen(0, 30)).toBe(0);
    expect(gangZyklen(5, 0)).toBe(0);
    let vorher = 0;
    for (let pos = 0.5; pos <= 40; pos += 0.5) {
      const z = gangZyklen(pos, 30);
      expect(z).toBeGreaterThanOrEqual(vorher);
      vorher = z;
    }
    // doppelte Schrittweite: halb so viele Zyklen
    expect(gangZyklen(20, 60)).toBeCloseTo(gangZyklen(20, 30) / 2, 9);
    // im Takt etwa ein bis zwei Gangzyklen je Schritt (Drache mit rund 30 Einheiten je Zyklus)
    const jeSchritt = gangZyklen(32, 30) / 32;
    expect(jeSchritt).toBeGreaterThan(0.5);
    expect(jeSchritt).toBeLessThan(2.5);
  });

  it('Namensschilder der Finalgegner überdecken sich nie und springen beim Vorbeilaufen nicht', async () => {
    const { versetzteSchilder } = await import('../src/minispiele/schau/zeichnen.ts');
    const h = 22;
    fc.assert(fc.property(
      fc.integer({ min: 200, max: 330 }), fc.integer({ min: 200, max: 330 }), fc.integer({ min: 40, max: 130 }), fc.integer({ min: 40, max: 130 }),
      (untenA, untenB, bA, bB) => {
        let vorher: number[] | null = null;
        for (let x = -300; x <= 300; x++) {
          const a = { x: 0, unten: untenA, b: bA }, b = { x, unten: untenB, b: bB };
          const u = versetzteSchilder([a, b], h);
          if (Math.abs(x) < (bA + bB) / 2) expect(Math.abs(u[0]! - u[1]!)).toBeGreaterThanOrEqual(h);
          if (Math.abs(x) > (bA + bB) / 2 + 60) expect(u).toEqual([untenA, untenB]);
          if (vorher) u.forEach((y, k) => expect(Math.abs(y - vorher![k]!)).toBeLessThan(1.5));
          vorher = u;
        }
      },
    ), { numRuns: 60 });
  });

  it('gesteckte Wertungstafeln: jede Zahl passt ins Bild, am Rechner in eine Reihe, ohne Überdeckung', async () => {
    const { BREITE, gesteckteReihe } = await import('../src/minispiele/schau/zeichnen.ts');
    const { GREMIUM_PULT_UNTEN } = await import('../src/minispiele/richterpult.ts');
    for (const telefon of [false, true]) for (const gremium of [false, true]) for (let n = 1; n <= SCHAU_TEILE.length; n++) {
      const r = gesteckteReihe(n, gremium, telefon);
      expect(r.plaetze).toHaveLength(n);
      if (!telefon) expect(new Set(r.plaetze.map((p) => p.unten)).size).toBe(1);
      r.plaetze.forEach((p, i) => {
        // oben liegt am Smartphone die Kopfzeile auf dem Bild; einzeln bleibt die Tafel in der Hand des Richters frei
        expect(p.unten - r.pflock - r.hoehe).toBeGreaterThan(telefon ? 60 : 0);
        // die Pulte des Gremiums werden darüber gezeichnet, die leichte Neigung der Tafeln eingerechnet
        if (gremium) expect(p.unten - r.pflock - r.hoehe).toBeGreaterThan(GREMIUM_PULT_UNTEN + 5);
        expect(p.x - r.breite / 2).toBeGreaterThan(0);
        expect(p.x + r.breite / 2).toBeLessThan(gremium ? BREITE : telefon ? 346 : 440);
        for (const q of r.plaetze.slice(0, i)) expect(Math.abs(p.x - q.x) >= r.breite || Math.abs(p.unten - q.unten) >= r.hoehe).toBe(true);
      });
    }
  });

  it('der Drache läuft in seiner Bahn hin und her und dreht nur an den Enden um', async () => {
    const { bahnOrt, BREITE } = await import('../src/minispiele/schau/zeichnen.ts');
    let vorher = bahnOrt(0), wechsel = 0;
    for (let pos = 0.25; pos <= 128; pos += 0.25) {
      const ort = bahnOrt(pos);
      // er bleibt samt halber Leibeslänge im Bild und läuft nie rückwärts
      expect(ort.x).toBeGreaterThan(120);
      expect(ort.x).toBeLessThan(BREITE - 120);
      if (ort.nachRechts === vorher.nachRechts) expect(ort.nachRechts ? ort.x >= vorher.x : ort.x <= vorher.x).toBe(true);
      else wechsel++;
      vorher = ort;
    }
    // zwei Wege hin und zurück
    expect(wechsel).toBe(4);
  });
});

describe('Ringvorführung: Erscheinung in Teilen', () => {
  const mit = (teile: number) => erzeugeProgramm({ aussehen: REFERENZ_AUSSEHEN.glutdrache, werte: { gelassenheit: 50 }, seed: 3, erscheinungTeile: teile });

  it('ohne Teile keine Erscheinungsphase, der erste Takt kommt nach dem Vorlauf', () => {
    const p = mit(0);
    expect(p.erscheinung.teile).toBe(0);
    expect(p.schlaege[0]).toBe(SCHAU_ABLAUF.vorlauf);
    expect(erscheinungsphase(p, 0.5)).toBeNull();
  });

  it('jeder Teil bekommt seine Zeit, dann die Summe; der Lauf beginnt erst danach', () => {
    const p = mit(5);
    const e = p.erscheinung;
    expect(e.ende - e.beginn).toBeCloseTo(5 * SCHAU_ABLAUF.erscheinungJeTeil + SCHAU_ABLAUF.erscheinungSumme);
    expect(p.schlaege[0]).toBeCloseTo(e.ende + SCHAU_ABLAUF.vorlauf);
    expect(erscheinungsphase(p, e.beginn - 0.01)).toBeNull();
    for (let i = 0; i < 5; i++) {
      expect(erscheinungsphase(p, e.beginn + (i + 0.5) * SCHAU_ABLAUF.erscheinungJeTeil)?.schritt).toEqual({ art: 'teil', teil: i });
    }
    expect(erscheinungsphase(p, e.ende - 0.1)?.schritt).toEqual({ art: 'summe' });
    expect(erscheinungsphase(p, e.ende)).toBeNull();
  });

  it('die Erscheinung ändert Rhythmus und Präsentation nicht, nur ihre Lage in der Zeit', () => {
    const a = mit(0);
    const b = mit(6);
    const versatz = b.erscheinung.ende;
    expect(b.schlaege.map((x) => x - versatz)).toEqual(a.schlaege.map((x) => expect.closeTo(x, 9)));
    expect(b.momente.map((m) => m.blick)).toEqual(a.momente.map((m) => m.blick));
  });
});
