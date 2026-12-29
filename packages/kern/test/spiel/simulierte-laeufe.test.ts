/** Ergebnis des Personals aus einem simulierten Lauf (ADR 0067): deterministisch, im Schnitt so gut wie seine Führungsgüte. */
import { describe, expect, it } from 'vitest';
import {
  REFERENZ_AUSSEHEN, type SchiessGegner, type Veranstaltung, alsLeistung, bereiteStartVor, duellAusgang, duellant, festtageImJahr, pAusErgebnis,
  personalLauf, rennart, rennlauf, rennstrecke, ringvorfuehrung, schiessaufgabe, schiessstand, startvorbereitung, werteStartAus, zuschauStarts,
} from '../../src/index.ts';
import { fuegeTierHinzu, leeresGestuet, reich } from './hilfen.ts';

const VERANSTALTUNGEN = [1, 2].flatMap((j) => festtageImJahr(j)).flatMap((f) => f.veranstaltungen);
const N = 40;
const SEEDS = Array.from({ length: N }, (_, i) => i);
const mittel = (f: (i: number) => number): number => SEEDS.reduce((s, i) => s + f(i), 0) / N;
const GUETEN = [0.4, 0.5, 0.6, 0.7, 0.8, 0.9];
const streu = (i: number, k: number): number => 30 + ((i * k) % 60);

/** Die erreichte Führungsgüte trifft die vorgegebene im Mittel und wächst mit ihr. */
function geeicht(erreicht: (p: number, i: number) => number, spanne: number): void {
  const werte = GUETEN.map((p) => mittel((i) => erreicht(p, i)));
  werte.forEach((w, k) => {
    expect(Math.abs(w - GUETEN[k]!), `p = ${GUETEN[k]}: ${w.toFixed(2)}`).toBeLessThan(spanne);
    if (k > 0) expect(w).toBeGreaterThan(werte[k - 1]!);
  });
}

describe('Führungsgüte der simulierten Läufe', () => {
  for (const klasse of ['flug', 'boden'] as const) {
    for (const format of ['zeit', 'feld'] as const) {
      it(`Rennen (${klasse}, ${format})`, () => {
        const vs = VERANSTALTUNGEN.filter((v) => v.disziplin === 'rennen' && rennart(v).rennklasse === klasse && (v.rennformat ?? 'zeit') === format);
        const laeufe = SEEDS.map((i) => {
          const strecke = rennstrecke(i + 1, vs[i % vs.length]!);
          const g = streu(i, 37);
          const fw = rennlauf.fahrwerte({ wendigkeit: g, ausdauer: streu(i, 53), panzerung: g, staerke: g }, streu(i, 29), klasse);
          return { strecke, fw, bezug: alsLeistung('rennen', rennlauf.bezugszeiten(strecke, fw)) };
        });
        geeicht((p, i) => {
          const { strecke, fw, bezug } = laeufe[i]!;
          return pAusErgebnis('rennen', bezug, rennlauf.rennzeit(rennlauf.simuliere(strecke, fw, rennlauf.erzeugeCoachPilot(p, strecke, fw, i))));
        }, 0.12);
      });
    }
  }

  it('Zielschießen', () => {
    const vs = VERANSTALTUNGEN.filter((v) => v.disziplin === 'zielschiessen');
    const staende = SEEDS.map((i) => {
      const werte = { praezision: streu(i, 37), odemReichweite: streu(i, 29), odemKraft: streu(i, 41), wendigkeit: streu(i, 53), ausdauer: streu(i, 31), gelassenheit: streu(i, 43) };
      const stand = schiessstand.erzeugeStand(schiessaufgabe(i + 1, vs[i % vs.length]!, werte), i);
      return { stand, bezug: alsLeistung('zielschiessen', schiessstand.bezugspunkte(stand)) };
    });
    geeicht((p, i) => {
      const { stand, bezug } = staende[i]!;
      return pAusErgebnis('zielschiessen', bezug, schiessstand.punkte(schiessstand.simuliere(stand, schiessstand.erzeugeCoachSchuetze(p, stand, i))));
    }, 0.12);
  });

  it('Schau, auch mit unruhigem Drachen', () => {
    geeicht((p, i) => {
      const programm = ringvorfuehrung.erzeugeProgramm({ aussehen: REFERENZ_AUSSEHEN.glutdrache, werte: { gelassenheit: streu(i, 37) - 25 }, seed: i });
      const { druecke, wahlen } = ringvorfuehrung.coachEingaben(programm, p, i);
      return ringvorfuehrung.werteSchauAus(programm, druecke, wahlen).p;
    }, 0.08);
  });
});

describe('Wertung eines Starts, den das Personal führt', () => {
  const start = (v: Veranstaltung, seed: number) => {
    const s = reich(leeresGestuet(seed));
    const tier = fuegeTierHinzu({ ...s, woche: v.woche, gestuet: { ...s.gestuet, geld: 9999, ruf: 100 } }, {
      art: v.disziplin === 'rennen' && rennart(v).rennklasse === 'boden' ? 'lindwurm' : 'glutdrache', geschlecht: 'maennlich', alter: 60,
    });
    return bereiteStartVor(tier.stand, v.id, tier.id, { fuehrung: 'personal' });
  };

  it('jeder Start lässt sich ansehen; das Ergebnis ist bei gleichem Stand gleich und passt ins Spiel', () => {
    for (const disziplin of ['schau', 'rennen', 'zielschiessen'] as const) {
      for (const meisterschaft of [false, true]) {
        const v = VERANSTALTUNGEN.find((x) => x.disziplin === disziplin && x.modus === 'feld' && x.meisterschaft === meisterschaft)!;
        for (let seed = 1; seed <= 4; seed++) {
          const { stand, vorbereitung: { start: { id } } } = start(v, seed);
          expect(zuschauStarts(stand, v.festtag)).toEqual([id]);
          expect(personalLauf(stand, id)).toEqual(personalLauf(stand, id));
          const a = werteStartAus(stand, id, 'coach').ergebnis;
          expect(werteStartAus(stand, id, 'coach').ergebnis).toEqual(a);
          expect(a.p).toBeGreaterThanOrEqual(0);
          expect(a.p).toBeLessThanOrEqual(1);
          const { schau } = startvorbereitung(stand, id);
          if (schau) {
            expect(a.ergebnis).toBeGreaterThanOrEqual(schau.korridor.min);
            expect(a.ergebnis).toBeLessThanOrEqual(schau.korridor.max);
          }
        }
      }
    }
  });
});

describe('Scheibenduell der Meisterschaft', () => {
  const schuss = (wert: number, abstand = 0.5) => ({ x: 0, y: 0, wert, abstand, art: 'treffer' as const });
  const gegner = (name: string, etappe1: number, etappe2: number): SchiessGegner => ({
    name, gestuet: name, art: 'glutdrache', etappe1, etappe2, finaleSchuesse: [schuss(5), schuss(5), schuss(5)], stechen: schuss(6, 0.4), ergebnis: 55,
  });
  const lauf = (...werte: number[]) => ({ schuesse: werte.map((w, ziel) => ({ ...schuss(w, 0.3), ziel, zersprungen: false })) }) as never;

  it('im Duell steht der Beste nach Etappe 2, der Etappe 1 überstanden hat', () => {
    const feld = [gegner('a', 9, 12), gegner('b', 8, 15), gegner('c', 7, 11), gegner('d', 6, 13), gegner('e', 1, 20)];
    expect(duellant(feld)?.name).toBe('b');
  });

  it('wer mehr Ringe hat, steht vor dem Gegner; bei Gleichstand entscheidet der Stechschuss', () => {
    const g = gegner('a', 9, 12);
    expect(duellAusgang(lauf(1, 1, 1, 1, 6, 6, 6), g)).toMatchObject({ gewonnen: true, ergebnis: 58 });
    expect(duellAusgang(lauf(1, 1, 1, 1, 1, 1, 1), g)).toMatchObject({ gewonnen: false, ergebnis: 43 });
    expect(duellAusgang(lauf(1, 1, 1, 1, 5, 5, 5, 6), g).gewonnen).toBe(true);
    expect(duellAusgang(lauf(1, 1, 1, 1, 5, 5, 5, 2), g)).toMatchObject({ gewonnen: false, ergebnis: 54 });
  });
});
