/**
 * Stellwerte der Schwierigkeitsgrade (Code-Review F13): Jede Stellgröße wirkt an allen Stellen, die sie lesen.
 *
 * Die Grade des Spiels (Schwer, Normal = `ausgewogen`, Sandbox) verstellen vorläufig nichts (ADR 0031). Dieser Test schiebt nur hier künstliche Grade in die Tabelle: je Stellgröße einen
 * („probe-preise“ …), der nur diese verstellt (Faktor aus `PROBE`), und einen, der alle verstellt („probe“). Er vergleicht
 * dasselbe Spiel mit und ohne Grad. Die Prüfungen stehen je Stellgröße in `WIRKUNG`: Kommt eine Stellgröße dazu,
 * verlangt der Compiler hier ihre Prüfung (und in `PROBE` ihren Faktor).
 */
import { describe, expect, it, vi } from 'vitest';
import {
  GEBAEUDE, GERAETE, KOSTEN, PERSONAL_KANDIDATEN, SCHWIERIGKEITEN, STELLGROESSEN, START, STALLBURSCHE, START_PLAENE, type GeraetId,
  type Schwierigkeit, type Spielstand, type Stellgroesse, type Stellwerte, type Veranstaltung, ausbauPreis, baueAus, beauftrageUmdekorieren, beendeWoche,
  deserialisiere, festtageImJahr, futterpreis, gegnerFuehrungHoechstens, gebaeudeInfo, gegenstandsAngebot, gegnerfeld, geraetPreis, kaufeGegenstand,
  kaufeGeraet, neuesSpiel, personalKandidaten, serialisiere, startaussicht, stellePersonalEin, stellwerte, umdekorierPreis, versorgung, wappenAendernPreis,
} from '../../src/index.ts';
import { fuegeTierHinzu, leeresGestuet, reich } from './hilfen.ts';

/** Faktoren der künstlichen Grade: jede Stellgröße deutlich weg von 1. */
const PROBE = vi.hoisted(() => ({ startgeld: 2, preise: 1.5, gegnerNiveau: 1.15, gegnerFuehrung: 0.8 }) satisfies Stellwerte);

vi.mock('../../src/spiel/daten/schwierigkeit.ts', async (original) => {
  const echt = await original<typeof import('../../src/spiel/daten/schwierigkeit.ts')>();
  const einzeln = echt.STELLGROESSEN.map((g) => [`probe-${g}`, { ...echt.SCHWIERIGKEITEN.ausgewogen, [g]: PROBE[g] }]);
  return { ...echt, SCHWIERIGKEITEN: { ...echt.SCHWIERIGKEITEN, ...Object.fromEntries(einzeln), probe: PROBE } };
});

// Nur im Test: Die künstlichen Grade kennt der Typ nicht, die Tabelle hier schon.
const ALLE = 'probe' as unknown as Schwierigkeit;
const nur = (g: Stellgroesse) => `probe-${g}` as unknown as Schwierigkeit;

const ohne = (seed = 3): Spielstand => neuesSpiel(seed);
const mit = (grad: Schwierigkeit, seed = 3): Spielstand => neuesSpiel(seed, { schwierigkeit: grad });
const mitGrad = (s: Spielstand, grad: Schwierigkeit): Spielstand => ({ ...s, schwierigkeit: grad });

const festtage = [1, 2].flatMap((j) => festtageImJahr(j));
const veranstaltungen = (filter: (v: Veranstaltung) => boolean): Veranstaltung[] => festtage.flatMap((f) => f.veranstaltungen).filter(filter);

/**
 * Summe der Plätze eines Gründers (mit Messstand) über jeden vierten Dorf- und Regionalstart zweier Jahre. Jeder Start
 * simuliert Bezugsläufe; alle Starts brauchten unter Last länger als die Zeitgrenze, ohne mehr zu belegen.
 */
function plaetze(grad: boolean, seed: number): number {
  let summe = 0;
  const starts = veranstaltungen((x) => x.liga !== 'koeniglich' && (x.klasse === 'offen' || x.klasse === 'funkendrache' || x.disziplin !== 'schau'));
  for (const v of starts.filter((_, i) => i % 4 === 0)) {
    const basis: Spielstand = { ...leeresGestuet(seed), woche: v.woche, geraete: ['messstand'] };
    const r = fuegeTierHinzu(basis, { art: 'funkendrache', geschlecht: 'weiblich', alter: 60 });
    const s = grad ? mitGrad(r.stand, nur('gegnerNiveau')) : r.stand;
    summe += startaussicht(s, v.id, r.id).zahlen!.stufen[1]!.platz;
  }
  return summe;
}

const WIRKUNG = {
  startgeld: () => {
    const a = ohne();
    const b = mit(nur('startgeld'));
    expect(a.gestuet.geld).toBe(START.geld);
    expect(b.gestuet.geld).toBe(Math.round(START.geld * PROBE.startgeld));
    expect(b.zeit.zeitraum.finanzen.kontostand).toBe(b.gestuet.geld);
    // Sonst ändert sich nichts.
    expect({ ...b, gestuet: a.gestuet, zeit: a.zeit, schwierigkeit: undefined }).toEqual({ ...a, schwierigkeit: undefined });
  },
  preise: () => {
    const a = reich(ohne());
    const b = reich(mit(nur('preise')));
    const p = (grund: number) => Math.round(grund * PROBE.preise);
    // Händler: dasselbe Angebot, teurer (gerundet wird erst nach dem Faktor).
    expect(b.markt.angebot.map((x) => x.id)).toEqual(a.markt.angebot.map((x) => x.id));
    a.markt.angebot.forEach((x, i) => expect(Math.abs(b.markt.angebot[i]!.preis - x.preis * PROBE.preise)).toBeLessThanOrEqual(1));
    // Geräte: Preis, Prüfung und Kauf.
    for (const g of Object.keys(GERAETE) as GeraetId[]) {
      expect(geraetPreis(a, g)).toBe(GERAETE[g].preis);
      expect(geraetPreis(b, g)).toBe(p(GERAETE[g].preis));
      if (g === 'schierlampe') expect(b.gestuet.geld - kaufeGeraet(b, g).gestuet.geld).toBe(p(GERAETE[g].preis));
    }
    // Ausbau: Preis, Info und Bau.
    expect(ausbauPreis(b, 'stall')).toBe(p(GEBAEUDE.stall.stufen[1]!.preis));
    expect(gebaeudeInfo(b, 'flugparcours').naechsteStufe!.preis).toBe(p(GEBAEUDE.flugparcours.stufen[0]!.preis));
    expect(b.gestuet.geld - baueAus(b, 'stall').gestuet.geld).toBe(p(GEBAEUDE.stall.stufen[1]!.preis));
    // Personal: Stallbursche, Bewerbungen, Handgeld beim Einstellen, Gehalt im Stand.
    expect(b.personal[0]!.gehalt).toBe(p(STALLBURSCHE.gehalt));
    for (const k of personalKandidaten(b)) {
      const grund = PERSONAL_KANDIDATEN.find((x) => x.id === k.id)!;
      expect([k.gehalt, k.handgeld]).toEqual([p(grund.gehalt), p(grund.handgeld)]);
    }
    const k = PERSONAL_KANDIDATEN[0]!;
    const eingestellt = stellePersonalEin(b, k.id);
    expect(b.gestuet.geld - eingestellt.gestuet.geld).toBe(p(k.handgeld));
    expect(eingestellt.personal.find((x) => x.id === k.id)!.gehalt).toBe(p(k.gehalt));
    // Ausrüstung beim Händler.
    const ware = gegenstandsAngebot(a);
    expect(ware.length).toBeGreaterThan(0);
    gegenstandsAngebot(b).forEach((x, i) => expect(x.preis).toBe(p(ware[i]!.preis!)));
    expect(b.gestuet.geld - kaufeGegenstand(b, ware[0]!.id).gestuet.geld).toBe(p(ware[0]!.preis!));
    // Atelier (Wappen & Umdekorieren).
    expect(wappenAendernPreis(b)).toBe(p(KOSTEN.wappenAendern));
    expect(umdekorierPreis(b, 'kontor')).toBe(p(KOSTEN.umdekorieren));
    expect(beauftrageUmdekorieren(b, 'kontor', 'Warme Holztäfelung').bezahlt).toBe(p(KOSTEN.umdekorieren));
    // Futter: je Portion und je Woche.
    expect(futterpreis(stellwerte(b), 'hammel', 'winter')).toBeCloseTo(futterpreis(stellwerte(a), 'hammel', 'winter') * PROBE.preise, 10);
    const plan = START_PLAENE.find((x) => x.id === 'plan-erhaltung')!;
    const kosten = (s: Spielstand) => versorgung(plan, 'adult', 'winter', stellwerte(s)).kosten;
    expect(kosten(b)).toBeCloseTo(kosten(a) * PROBE.preise, 0);
    // Eine Woche: Futter und Gehalt kosten mehr; der Wochenlauf zieht dieselben Zufallszahlen.
    const wa = beendeWoche(a).stand;
    const wb = beendeWoche(b).stand;
    expect(b.gestuet.geld - wb.gestuet.geld).toBeGreaterThan(a.gestuet.geld - wa.gestuet.geld);
    expect(wb.zufall).toEqual(wa.zufall);
  },
  gegnerNiveau: () => {
    for (const seed of [1, 2, 3]) {
      let a = 0;
      let b = 0;
      // Jeder Seed nimmt ein Drittel der Veranstaltungen, zusammen alle: Ein Feld zu erzeugen simuliert Bezugsläufe.
      for (const v of veranstaltungen(() => true).filter((_, i) => i % 3 === seed % 3)) {
        const fa = gegnerfeld(seed, v, stellwerte({}));
        const fb = gegnerfeld(seed, v, stellwerte({ schwierigkeit: nur('gegnerNiveau') }));
        // Dieselben Gegner (dieselben Zufallszüge), nur stärker.
        expect(fb.map((g) => [g.gestuet, g.art, g.name, g.p])).toEqual(fa.map((g) => [g.gestuet, g.art, g.name, g.p]));
        fa.forEach((g, i) => expect(fb[i]!.basiswert).toBeGreaterThanOrEqual(g.basiswert));
        a += fa.reduce((x, g) => x + g.basiswert, 0);
        b += fb.reduce((x, g) => x + g.basiswert, 0);
      }
      expect(b).toBeGreaterThan(a * 1.1);
      // Stärkere Gegner: Der eigene Drache landet weiter hinten.
      expect(plaetze(true, seed)).toBeGreaterThan(plaetze(false, seed));
    }
  },
  gegnerFuehrung: () => {
    const deckel = gegnerFuehrungHoechstens(stellwerte({ schwierigkeit: nur('gegnerFuehrung') }));
    let schlechter = 0;
    for (const seed of [1, 2, 3]) {
      // Im Kampf verschiebt die Führung beide Seiten einer Paarung; dort prüft `kampf.test.ts` die Deckelung.
      for (const v of veranstaltungen((x) => x.disziplin === 'rennen' || x.disziplin === 'zielschiessen')) {
        const fa = gegnerfeld(seed, v, stellwerte({}));
        const fb = gegnerfeld(seed, v, stellwerte({ schwierigkeit: nur('gegnerFuehrung') }));
        fa.forEach((g, i) => {
          const h = fb[i]!;
          expect(h.basiswert).toBe(g.basiswert);
          if (g.p <= deckel) expect(h.erwartet).toBe(g.erwartet);
          else if (v.disziplin === 'rennen') expect(h.erwartet).toBeGreaterThanOrEqual(g.erwartet);
          else expect(h.erwartet).toBeLessThanOrEqual(g.erwartet);
          if (h.erwartet !== g.erwartet) schlechter++;
        });
      }
    }
    expect(schlechter).toBeGreaterThan(20);
  },
} satisfies Record<Stellgroesse, () => void>;

describe('Stellwerte der Schwierigkeitsgrade (F13)', () => {
  it('„Ausgewogen“ sind die Werte der Tabellen; ohne gewählten Grad gilt „Ausgewogen“, und das Feld bleibt leer', () => {
    expect(STELLGROESSEN.every((x) => SCHWIERIGKEITEN.ausgewogen[x] === 1)).toBe(true);
    expect(stellwerte({})).toBe(SCHWIERIGKEITEN.ausgewogen);
    expect('schwierigkeit' in ohne()).toBe(false);
    expect(STELLGROESSEN.every((x) => PROBE[x] !== 1)).toBe(true);
  });

  it('„Schwer“ ist härter als Normal, die Sandbox spielt mit den Werten der Tabellen (Auftraggeber, 2026-11-17)', () => {
    const schwer = SCHWIERIGKEITEN.schwer;
    expect(schwer.startgeld).toBeLessThan(1);
    expect(schwer.preise).toBeGreaterThan(1);
    expect(schwer.gegnerNiveau).toBeGreaterThan(1);
    expect(schwer.gegnerFuehrung).toBeLessThanOrEqual(1);
    expect(STELLGROESSEN.every((x) => SCHWIERIGKEITEN.sandbox[x] === 1)).toBe(true);
    const s = neuesSpiel(5, { schwierigkeit: 'schwer' });
    expect(s.gestuet.geld).toBe(Math.round(START.geld * schwer.startgeld));
    expect(neuesSpiel(5, { schwierigkeit: 'sandbox' }).gestuet.geld).toBe(START.geld);
  });

  it('Ein anderer Grad zieht dieselben Zufallszahlen: gleiche Gründer, gleiches Angebot, gleicher Zufallszähler', () => {
    const a = ohne(5);
    const b = mit(ALLE, 5);
    expect(b.schwierigkeit).toBe(ALLE);
    expect(b.zufall).toEqual(a.zufall);
    expect(b.drachen).toEqual(a.drachen);
    expect(b.eier).toEqual(a.eier);
  });

  it('Der Grad bleibt beim Speichern; ein unbekannter Grad lädt nicht', () => {
    const b = mit(ALLE);
    expect(deserialisiere(serialisiere(b)).schwierigkeit).toBe(ALLE);
    const fremd = serialisiere(b).replace('"schwierigkeit":"probe"', '"schwierigkeit":"unbekannt"');
    expect(() => deserialisiere(fremd)).toThrow(/Schwierigkeitsgrad/);
  });

  for (const g of STELLGROESSEN) it(`Stellgröße „${g}“ wirkt an allen Lesestellen`, WIRKUNG[g]);
});
