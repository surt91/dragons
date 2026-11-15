/**
 * Zielschießen als dritte Disziplin (ADR 0018): Kalender, Basiswert, Gegnerfeld, Auswertung, Techniken, Personal und
 * die Abfrage fürs Minispiel. Regeln über mehrere Seeds, keine Einzelergebnisse.
 */
import { describe, expect, it } from 'vitest';
import {
  DISZIPLINEN, KORRIDOR, LIGA_REIHENFOLGE, NPC_ARTWERTE, NPC_FELD, RIVALEN_GESTUETE, SPIEL_ARTEN, TECHNIK, TECHNIKEN, ZIELBAHN_REIHENFOLGE,
  ZIELBAHNEN, ZIELSCHIESSEN, type Spielstand, type Veranstaltung, type Zielwerte, basiswert, bereiteStartVor, besterCoach,
  festtageImJahr, gegnerfeld, kalender, korridorFuer, pruefeStart, sichtbareInfo, stellePersonalEin, technikInfo,
  veranstaltungFuer, werteStartAus, zielwerteVon, zielGewichte, zielfuehrung, zielschiessAufgabe, zielwert, zielwind,
} from '../../src/index.ts';
import { aendereDrache, fuegeTierHinzu, leeresGestuet, reich } from './hilfen.ts';

const jahr = [1, 2].flatMap((j) => festtageImJahr(j));
const ziel = (liga: Veranstaltung['liga'] = 'dorf', f = jahr[0]!): Veranstaltung =>
  f.veranstaltungen.find((v) => v.liga === liga && v.disziplin === 'zielschiessen')!;

/** Gestüt in der Woche eines Festtags mit einem erwachsenen Tier jeder spielbaren Art. */
function stall(seed = 1, f = jahr[0]!): { s: Spielstand; ids: string[] } {
  let s: Spielstand = { ...reich(leeresGestuet(seed)), woche: f.woche, gestuet: { ...leeresGestuet(seed).gestuet, geld: 5000, ruf: 100 } };
  const ids: string[] = [];
  for (const art of SPIEL_ARTEN) {
    const r = fuegeTierHinzu(s, { art, geschlecht: 'maennlich', alter: 60 });
    s = r.stand;
    ids.push(r.id);
  }
  return { s, ids };
}

describe('Zielschießen: Kalender und Klassen (ADR 0018)', () => {
  it('je Festtag und Liga ein Zielschießen auf der Zielbahn des Festtags; die Bahn wechselt von Festtag zu Festtag', () => {
    for (const f of jahr) {
      for (const liga of LIGA_REIHENFOLGE) {
        const alle = f.veranstaltungen.filter((v) => v.liga === liga && v.disziplin === 'zielschiessen');
        expect(alle).toHaveLength(1);
        expect(alle[0]!.zielbahn).toBe(f.zielbahn);
        expect(alle[0]!.klasse ?? alle[0]!.rennklasse ?? null).toBeNull();
        expect(alle[0]!.name).toContain(ZIELBAHNEN[f.zielbahn].name);
      }
    }
    const eins = festtageImJahr(1);
    for (let i = 1; i < eins.length; i++) expect(eins[i]!.zielbahn).not.toBe(eins[i - 1]!.zielbahn);
    expect(new Set(jahr.map((f) => f.zielbahn))).toEqual(new Set(ZIELBAHN_REIHENFOLGE));
  });

  it('jede spielbare Art kann starten, auch der Lindwurm; es gibt keine Klassen', () => {
    for (let seed = 1; seed <= 4; seed++) {
      const { s, ids } = stall(seed);
      const f = jahr[0]!;
      for (const id of ids) {
        expect(pruefeStart(s, ziel('dorf', f).id, id)).toBeNull();
        expect(veranstaltungFuer(s, f.id, 'dorf', 'zielschiessen', id)?.id).toBe(ziel('dorf', f).id);
      }
    }
  });
});

describe('Zielschießen: Wertung', () => {
  it('Basiswert aus den Zielwerten nach den Gewichten der Bahn; Korridor mittel (± 12 %)', () => {
    const { s, ids } = stall(3);
    for (const f of jahr.slice(0, 3)) {
      const v = ziel('dorf', f);
      for (const id of ids) {
        const d = s.drachen[id]!;
        const b = basiswert(d, v, f.woche);
        expect(Object.keys(b.werte).sort()).toEqual(['ausdauer', 'gelassenheit', 'odemKraft', 'odemReichweite', 'praezision', 'wendigkeit']);
        expect(b.basiswert).toBeCloseTo(zielwert(b.werte as Zielwerte, f.zielbahn) * b.tagesform * b.erfahrung * b.technik, 0);
        const k = korridorFuer(s, d, v, b.basiswert);
        expect(k.min).toBeCloseTo(b.basiswert * (1 - KORRIDOR.zielschiessen.u), 1);
      }
      const g = zielGewichte(v);
      expect(Object.values(g).reduce((a, x) => a + x, 0)).toBeCloseTo(1, 6);
    }
    expect(KORRIDOR.zielschiessen.u).toBeGreaterThan(KORRIDOR.schau.u);
    expect(KORRIDOR.zielschiessen.u).toBeLessThan(KORRIDOR.rennen.u);
  });

  it('keine Art ist krass bevorzugt: jede Bahn hat einen anderen Besten, der Abstand bleibt weit unter dem im Flugrennen', () => {
    const besteJeBahn = ZIELBAHN_REIHENFOLGE.map((b) => [...SPIEL_ARTEN].sort((x, y) => zielwert(NPC_ARTWERTE[y], b) - zielwert(NPC_ARTWERTE[x], b))[0]);
    expect(new Set(besteJeBahn).size).toBeGreaterThan(1);
    for (const b of ZIELBAHN_REIHENFOLGE) {
      const werte = SPIEL_ARTEN.map((a) => zielwert(NPC_ARTWERTE[a], b));
      expect(Math.max(...werte) / Math.min(...werte)).toBeLessThan(1.6);
    }
  });

  it('Gegnerfeld: Rivalen (keine Gäste), Arten nach Liga, nie Lindwürmer; jedes Ergebnis im Korridor', () => {
    for (let seed = 1; seed <= 6; seed++) {
      for (const f of jahr) {
        for (const liga of LIGA_REIHENFOLGE) {
          const v = ziel(liga, f);
          const feld = gegnerfeld(seed, v);
          expect(feld).toHaveLength(7);
          for (const g of feld) {
            expect(RIVALEN_GESTUETE).toContain(g.gestuet);
            expect(g.gast).toBe(false);
            expect(g.art).not.toBe('lindwurm');
            expect(g.ergebnis).toBeGreaterThanOrEqual(g.korridor.min);
            expect(g.ergebnis).toBeLessThanOrEqual(g.korridor.max);
          }
        }
      }
    }
    // Höhere Ligen sind stärker.
    const mittel = (liga: Veranstaltung['liga']) => {
      const b = [1, 2, 3, 4].flatMap((seed) => jahr.flatMap((f) => gegnerfeld(seed, ziel(liga, f)).map((g) => g.basiswert)));
      return b.reduce((a, x) => a + x, 0) / b.length;
    };
    expect(mittel('regional')).toBeGreaterThan(mittel('dorf'));
    expect(mittel('koeniglich')).toBeGreaterThan(mittel('regional'));
    expect(NPC_FELD.dorf.zielArten.lindwurm).toBe(0);
  });

  it('Auswertung: Erfahrung im Zielschießen, Urkunde und Titel tragen den Namen der Disziplin', () => {
    for (let seed = 1; seed <= 3; seed++) {
      const { s: s0, ids } = stall(seed);
      // Ein klar überlegener Drache gewinnt: volle Entwicklung, viel Erfahrung.
      const id = ids[2]!;
      const voll = Object.fromEntries(Object.keys(s0.drachen[id]!.entwicklung).map((k) => [k, 1])) as Spielstand['drachen'][string]['entwicklung'];
      let s = aendereDrache(s0, id, { entwicklung: voll, erfahrung: { schau: 0, rennen: 0, zielschiessen: 100 }, bindung: 90 });
      let siege = 0;
      for (const f of jahr.slice(0, 4)) {
        s = { ...s, woche: f.woche };
        const n = bereiteStartVor(s, ziel('dorf', f).id, id, { fuehrung: 'selbst' });
        const r = werteStartAus(n.stand, n.vorbereitung.start.id, 1);
        expect(r.ergebnis.disziplin).toBe('zielschiessen');
        expect(r.ergebnis.erfahrung).toBeGreaterThanOrEqual(0);
        s = r.stand;
        if (r.ergebnis.platz === 1) {
          siege++;
          const urkunde = s.post.findLast((b) => b.art === 'urkunde')!;
          expect(urkunde.text).toMatch(/gewinnt das Dorfschießen/);
          expect(urkunde.ton).toBe('amtlich');
        }
      }
      expect(siege).toBeGreaterThanOrEqual(3);
      expect(s.drachen[id]!.titel).toContain('Champion Zielschießen');
      expect(sichtbareInfo(s, id).erfahrung.zielschiessen).toBe(100);
    }
  });
});

describe('Zielschießen: Personal, Techniken, Training', () => {
  it('der Schießmeister führt Starts im Zielschießen, nicht in Schau oder Rennen', () => {
    const { s } = stall(2);
    const t = stellePersonalEin(s, 'schiessmeister-konrad');
    expect(besterCoach(t, 'zielschiessen')?.id).toBe('schiessmeister-konrad');
    expect(besterCoach(t, 'rennen')?.id).not.toBe('schiessmeister-konrad');
  });

  it('je Zielbahn eine Technik; sie wirkt nur auf ihrer Bahn', () => {
    const { s, ids } = stall(4);
    const id = ids[1]!;
    const techniken = technikInfo(s, id).filter((t) => t.disziplin === 'zielschiessen');
    expect(techniken).toHaveLength(ZIELBAHN_REIHENFOLGE.length);
    for (const t of techniken) {
      expect(t.rennklasse).toBeNull();
      const gelernt = aendereDrache(s, id, { techniken: { [t.id]: TECHNIK.tage } });
      for (const f of jahr.slice(0, 3)) {
        const v = ziel('dorf', f);
        const ohne = basiswert(s.drachen[id]!, v, f.woche).technik;
        const mit = basiswert(gelernt.drachen[id]!, v, f.woche).technik;
        expect(mit).toBe(f.zielbahn === TECHNIKEN[t.id]!.anwendung.zielbahn ? ohne + TECHNIK.bonus : ohne);
      }
    }
  });

  it('jede Disziplin hat einen Trainingsplan und einen Coach unter den Kandidaten', async () => {
    const { START_PLAENE, PERSONAL_KANDIDATEN } = await import('../../src/index.ts');
    for (const d of DISZIPLINEN) {
      expect(START_PLAENE.some((p) => p.training === d)).toBe(true);
      expect(PERSONAL_KANDIDATEN.some((k) => k.rolle === 'coach' && k.disziplin === d)).toBe(true);
    }
  });
});

describe('Zielschießen: Abfrage fürs Minispiel', () => {
  const werte = (x: number): Zielwerte => ({ praezision: x, odemReichweite: x, odemKraft: x, wendigkeit: x, ausdauer: x, gelassenheit: x });

  it('bessere Werte machen das Zielen leichter: ruhiger, schneller geladen, länger gehalten, weiter, weniger Abdrift', () => {
    const schwach = zielfuehrung(werte(20));
    const stark = zielfuehrung(werte(80));
    expect(stark.zittern).toBeLessThan(schwach.zittern);
    expect(stark.zitterTempo).toBeLessThan(schwach.zitterTempo);
    expect(stark.aufladezeit).toBeLessThan(schwach.aufladezeit);
    expect(stark.haltezeit).toBeGreaterThan(schwach.haltezeit);
    expect(stark.reichweite).toBeGreaterThan(schwach.reichweite);
    expect(stark.schwenkzeit).toBeLessThan(schwach.schwenkzeit);
    expect(stark.abdrift).toBeLessThan(schwach.abdrift);
    // Die Präzision beruhigt das Fadenkreuz mehr als die Gelassenheit.
    expect(zielfuehrung({ ...werte(50), praezision: 90 }).zittern).toBeLessThan(zielfuehrung({ ...werte(50), gelassenheit: 90 }).zittern);
  });

  it('Ziele und Wind sind fest je Spiel und Veranstaltung, für alle Starter gleich; der Wind folgt der Jahreszeit', () => {
    for (let seed = 1; seed <= 4; seed++) {
      for (const f of jahr) {
        const { s: s0, ids } = stall(seed, f);
        const v = ziel('dorf', f);
        const n1 = bereiteStartVor(s0, v.id, ids[0]!);
        const n2 = bereiteStartVor(n1.stand, v.id, ids[2]!);
        const a = zielschiessAufgabe(n2.stand, n1.vorbereitung.start.id);
        const b = zielschiessAufgabe(n2.stand, n2.vorbereitung.start.id);
        expect(b.ziele).toEqual(a.ziele);
        expect(b.wind).toEqual(a.wind);
        expect(a.bahn).toBe(f.zielbahn);
        expect(a.ziele).toHaveLength(ZIELBAHNEN[f.zielbahn].ziele);
        // Die Führung folgt den Werten der Startvorbereitung.
        expect(a.fuehrung).toEqual(zielfuehrung(zielwerteVon(s0.drachen[ids[0]!]!, f.woche)));
        const [min, max] = ZIELSCHIESSEN.wind[kalender(f.woche).jahreszeit];
        expect(a.wind.staerke).toBeGreaterThanOrEqual(min);
        expect(a.wind.staerke).toBeLessThanOrEqual(max);
        expect(zielwind(seed, v)).toEqual(a.wind);
        for (const z of a.ziele) {
          expect(z.entfernung).toBeGreaterThanOrEqual(ZIELBAHNEN[f.zielbahn].entfernung[0]);
          expect(z.entfernung).toBeLessThanOrEqual(ZIELBAHNEN[f.zielbahn].entfernung[1]);
        }
      }
    }
    const { s: s0, ids } = stall(1);
    const rennen = jahr[0]!.veranstaltungen.find((v) => v.disziplin === 'rennen' && v.liga === 'dorf' && pruefeStart(s0, v.id, ids[1]!) === null)!;
    const n = bereiteStartVor(s0, rennen.id, ids[1]!);
    expect(() => zielschiessAufgabe(n.stand, n.vorbereitung.start.id)).toThrow();
    expect(() => zielschiessAufgabe(s0, 'S999')).toThrow();
  });
});
