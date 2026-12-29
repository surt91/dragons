import { describe, expect, it } from 'vitest';
import {
  BAHN_REGEL, SCHUSS_PUNKTE, ZIELBAHN_REIHENFOLGE, type Zielbahn, type Zielschiessaufgabe, type Zielwerte, alsLeistung, pAusErgebnis, schiessstand,
  zielfuehrung, zielscheiben, zielwind,
} from '@drachen/kern';

/** Führungsgüte der Punkte am Bezug des Drachen (wie im Kern). */
const zielP = (pkt: number, ref: Pick<schiessstand.Bezugspunkte, 'ideal' | 'sauber'>): number => pAusErgebnis('zielschiessen', alsLeistung('zielschiessen', { null: 0, ...ref }), pkt);
const referenz = schiessstand.bezugspunkte;
const werteAus = (_s: schiessstand.Stand, z: schiessstand.Zustand, ref: schiessstand.Bezugspunkte) => ({ p: zielP(schiessstand.punkte(z), ref) });
import { fuehrungText, schussText, verpufftText, windText, zieleAuftrag, zieleAusgang, zieleStehen } from '../src/minispiele/zielschiessen/texte.ts';

const gleich = (w: number): Zielwerte => ({ praezision: w, gelassenheit: w, odemKraft: w, odemReichweite: w, wendigkeit: w, ausdauer: w });

function aufgabe(bahn: Zielbahn, seed: number, werte: Zielwerte, woche = 1 + (seed % 4) * 6): Zielschiessaufgabe {
  const v = { id: `t${seed}`, zielbahn: bahn, woche };
  return { bahn, aufstellung: 'nacheinander', ziele: zielscheiben(seed, v), wind: zielwind(seed, v), fuehrung: zielfuehrung(werte) };
}

const mittel = (xs: number[]): number => xs.reduce((a, b) => a + b, 0) / xs.length;

/** p der simulierten Spielstärken über viele Seeds. */
function messen(bahn: Zielbahn, w: number, seeds = 24): Record<'gut' | 'mittel' | 'schwach' | 'ideal' | 'sauber', number> {
  const p: Record<string, number[]> = { gut: [], mittel: [], schwach: [], ideal: [], sauber: [] };
  for (let seed = 1; seed <= seeds; seed++) {
    const s = schiessstand.erzeugeStand(aufgabe(bahn, seed, gleich(w)), seed);
    const ref = referenz(s);
    for (const art of ['gut', 'mittel', 'schwach', 'ideal', 'sauber'] as const) p[art]!.push(werteAus(s, schiessstand.simuliere(s, schiessstand.erzeugeSchuetze(art, s, seed * 7)), ref).p);
  }
  return Object.fromEntries(Object.entries(p).map(([k, v]) => [k, mittel(v)])) as Record<'gut' | 'mittel' | 'schwach' | 'ideal' | 'sauber', number>;
}

describe('Zielschießen: Ablauf', () => {
  it('ist deterministisch und gibt je Ziel genau einen Schuss ab', () => {
    for (const bahn of ZIELBAHN_REIHENFOLGE) {
      const s = schiessstand.erzeugeStand(aufgabe(bahn, 3, gleich(50)), 3);
      const a = schiessstand.simuliere(s, schiessstand.erzeugeSchuetze('mittel', s, 5));
      const b = schiessstand.simuliere(s, schiessstand.erzeugeSchuetze('mittel', s, 5));
      expect(a).toEqual(b);
      expect(a.phase).toBe('fertig');
      expect(a.schuesse.map((x) => x.ziel)).toEqual(s.aufgabe.ziele.map((_, i) => i));
    }
  });

  it('ohne Eingabe läuft die Zeit je Ziel ab: kein Punkt, p = 0', () => {
    const s = schiessstand.erzeugeStand(aufgabe('kruege', 2, gleich(50)), 2);
    let z = schiessstand.startZustand(s);
    while (z.phase !== 'fertig' && z.t < 200) z = schiessstand.schritt(s, z, schiessstand.KEINE_EINGABE);
    expect(z.schuesse.every((x) => x.art === 'zeit')).toBe(true);
    expect(z.t).toBeCloseTo(s.aufgabe.ziele.reduce((summe, _, i) => summe + schiessstand.zeitFuer(s, i), 0), 0);
    expect(schiessstand.zeitFuer(s, 0)).toBeGreaterThan(BAHN_REGEL.kruege.zeitJeZiel);
    expect(werteAus(s, z, referenz(s)).p).toBe(0);
  });

  it('zu lange gehalten verpufft die Ladung; erst nach dem Loslassen lädt der Drache neu', () => {
    const s = schiessstand.erzeugeStand(aufgabe('scheiben', 4, gleich(20)), 4);
    let z = schiessstand.startZustand(s);
    const halten = { ...schiessstand.KEINE_EINGABE, laden: true };
    while (z.phase === 'schwenk') z = schiessstand.schritt(s, z, halten);
    expect(z.phase).toBe('zielen');
    expect(z.gesperrt).toBe(false);
    let t = 0;
    while (z.verpufft === 0 && t++ < 1000) z = schiessstand.schritt(s, z, halten);
    expect(z.verpufft).toBe(1);
    expect(z.phase).toBe('zielen');
    z = schiessstand.schritt(s, z, halten);
    expect(z.phase).toBe('zielen');
    z = schiessstand.schritt(s, schiessstand.schritt(s, z, schiessstand.KEINE_EINGABE), halten);
    expect(z.phase).toBe('laden');
  });

  it('Wind und Abfall versetzen den Einschlag; wer vorhält, trifft besser', () => {
    // Herbst, schwacher Drache: viel Wind, kurze Reichweite
    const s = schiessstand.erzeugeStand(aufgabe('weite', 9, gleich(10), 13), 9);
    const z = { ...schiessstand.startZustand(s), phase: 'laden' as const, ladung: 1, x: s.lagen[0]!.x, y: s.lagen[0]!.y };
    const schuss = schiessstand.schiesse(s, z);
    expect(schuss.y).toBeGreaterThan(z.y);
    expect(schiessstand.punkte(schiessstand.simuliere(s, schiessstand.erzeugeSchuetze('ideal', s)))).toBeGreaterThan(schiessstand.punkte(schiessstand.simuliere(s, schiessstand.erzeugeSchuetze('schwach', s))));
  });

  it('Krüge zerspringen nur voll geladen', () => {
    const s = schiessstand.erzeugeStand(aufgabe('kruege', 1, gleich(100), 7), 1);
    const l = s.lagen[0]!;
    const halb = schiessstand.schiesse(s, { ...schiessstand.startZustand(s), phase: 'laden', ladung: 0.5, x: l.x, y: l.y, t: 1 });
    const voll = schiessstand.schiesse(s, { ...schiessstand.startZustand(s), phase: 'laden', ladung: 1, x: l.x, y: l.y, t: 1 });
    expect(halb.zersprungen).toBe(false);
    expect(voll.zersprungen || voll.abstand > 0.5).toBe(true);
    if (voll.zersprungen) expect(voll.wert).toBeGreaterThan(halb.wert);
  });
});

describe('Zielschießen: Punkte und Führungsgüte (ADR 0021)', () => {
  it('jeder Schuss zählt ganze Punkte: der Ring, beim Krug zersprungen oder mit Sprung; die Summe ist die Wertung', () => {
    for (const bahn of ZIELBAHN_REIHENFOLGE) {
      for (let seed = 1; seed <= 4; seed++) {
        const s = schiessstand.erzeugeStand(aufgabe(bahn, seed, gleich(60)), seed);
        const z = schiessstand.simuliere(s, schiessstand.erzeugeSchuetze('gut', s, seed));
        for (const x of z.schuesse) {
          expect(Number.isInteger(x.wert)).toBe(true);
          expect(x.wert).toBeGreaterThanOrEqual(0);
          expect(x.wert).toBeLessThanOrEqual(SCHUSS_PUNKTE.ringe);
        }
        expect(schiessstand.punkte(z)).toBe(z.schuesse.reduce((a, x) => a + x.wert, 0));
        expect(schiessstand.punkte(z)).toBeLessThanOrEqual(schiessstand.hoechstpunkte(s.aufgabe));
      }
    }
  });

  it('p ist monoton in den Punkten, sauber → 0,30, ideal → 1', () => {
    const ref = { ideal: 4, sauber: 2 };
    expect(zielP(0, ref)).toBe(0);
    expect(zielP(2, ref)).toBeCloseTo(0.3);
    expect(zielP(4, ref)).toBeCloseTo(1);
    expect(zielP(5, ref)).toBe(1);
    for (let x = 0; x < 4; x += 0.25) expect(zielP(x + 0.25, ref)).toBeGreaterThanOrEqual(zielP(x, ref));
  });

  it('je Bahn und Drache: guter Spieler klar vor mittlerem, mittlerer vor schwachem; mittel etwa in der Mitte des Korridors', () => {
    const alle: number[] = [];
    for (const bahn of ZIELBAHN_REIHENFOLGE) {
      for (const w of [25, 70]) {
        const m = messen(bahn, w);
        expect(m.ideal).toBeGreaterThan(0.9);
        expect(m.gut).toBeGreaterThan(m.mittel + 0.1);
        expect(m.mittel).toBeGreaterThan(m.schwach + 0.1);
        expect(m.mittel).toBeGreaterThan(0.3);
        expect(m.mittel).toBeLessThan(0.75);
        alle.push(m.mittel);
      }
    }
    expect(mittel(alle)).toBeGreaterThan(0.4);
    expect(mittel(alle)).toBeLessThan(0.6);
  });

  it('ein unruhiger Drache ist schwerer zu führen, sein bestes p bleibt erreichbar', () => {
    const ruhig: schiessstand.Stand = schiessstand.erzeugeStand(aufgabe('scheiben', 6, gleich(90)), 6);
    const unruhig: schiessstand.Stand = schiessstand.erzeugeStand(aufgabe('scheiben', 6, gleich(10)), 6);
    expect(ruhig.aufgabe.fuehrung.zittern).toBeLessThan(unruhig.aufgabe.fuehrung.zittern);
    expect(werteAus(unruhig, schiessstand.simuliere(unruhig, schiessstand.erzeugeSchuetze('ideal', unruhig)), referenz(unruhig)).p).toBeGreaterThan(0.9);
  });
});

describe('Zielschießen: Texte', () => {
  it('Wind und Führung in Worten', () => {
    expect(windText({ staerke: 0, richtung: 1, boeen: 0 })).toBe('windstill');
    expect(windText({ staerke: 0.7, richtung: -1, boeen: 0.2 })).toBe('stürmischer Wind von rechts');
    expect(fuehrungText(zielfuehrung(gleich(100))).map((x) => x.wert)).toEqual(['ruhig', 'rasch', 'weit']);
    expect(fuehrungText(zielfuehrung(gleich(0))).map((x) => x.wert)).toEqual(['unruhig', 'langsam', 'kurz']);
  });
  it('Verpufft: Rat nur für den, der selbst schießt', () => {
    expect(verpufftText(false).meldung.grund).toContain('Loslassen');
    expect(verpufftText(true)).toEqual({ meldung: { titel: 'Verpufft!', grund: null }, ansage: 'Die Ladung ist verpufft.' });
  });
  it('Proben „alle Ziele“ (ADR 0045): Auftrag, Stand und Ausgang; ein zu schwacher Treffer heißt so und zählt keine Punkte', () => {
    const a = { ...aufgabe('weite', 3, gleich(40)), aufstellung: 'stehend' as const, schuesse: 4, mindestRing: 6 };
    const ziele = a.ziele.slice(0, 3);
    expect(zieleAuftrag('ranke', { ...a, ziele })).toBe('Brenn alle drei Ranken weg. Jeder Treffer ab Ring 6 setzt eine Ranke in Brand. Du hast 4 Schüsse.');
    expect(zieleStehen('ranke', 2)).toBe('2 Ranken stehen noch');
    expect(zieleStehen('laterne', 1)).toBe('1 Laterne ist noch kalt');
    expect(zieleStehen('ranke', 0)).toBe('alle Ranken verbrannt');
    expect(zieleAusgang('ranke', 3, 3)).toBe('Alle drei Ranken verbrannt');
    expect(zieleAusgang('ranke', 2, 3)).toBe('Eine Ranke steht noch');
    expect(zieleAusgang('laterne', 1, 3)).toBe('Zwei Laternen sind noch kalt');
    const s = schiessstand.erzeugeStand({ ...a, ziele }, 3);
    const l = s.lagen[0]!;
    const schuss = { ziel: 0, art: 'treffer' as const, grund: null, abX: l.x, abY: l.y, x: l.x, y: l.y, abstand: 0.75, ladung: 1, zersprungen: false, wert: 3, t: 1 };
    expect(schussText(s, schuss, 'ziele')).toEqual({ titel: 'Ring 3 – zu schwach', grund: 'Erst ab Ring 6 reicht es – näher zur Mitte.' });
    expect(schussText(s, schuss, 'ergebnis').titel).toBe('Ring 3 +3');
  });
});
