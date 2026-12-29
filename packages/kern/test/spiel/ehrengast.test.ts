import { describe, expect, it } from 'vitest';
import {
  type Spielstand, type StartErgebnis, anschlagbrett, beendeWoche, bereiteStartVor, ehrengastWeg, festtageImJahr, LIGEN, pruefeStart,
  veranstaltungsGrund, werteStartAus,
} from '../../src/index.ts';
import { EHRENGAST } from '../../src/spiel/daten/wettbewerb.ts';
import { ehrengastKandidat as kandidat, fuegeTierHinzu } from './hilfen.ts';

const briefe = (s: Spielstand) => s.post.filter((b) => b.art === 'ehreneinladung');
const koeniglich = (disziplin: 'schau' | 'rennen' | 'kampf') => festtageImJahr(1)[0]!.veranstaltungen.find((v) => v.liga === 'koeniglich' && v.disziplin === disziplin)!;
const eingeladen = (seed = 5) => {
  const { s, id } = kandidat(undefined, seed);
  return { s: { ...s, drachen: { ...s.drachen, [id]: { ...s.drachen[id]!, ehrengast: 0 } }, gestuet: { ...s.gestuet, ruf: 40, geld: 5000 } }, id };
};

describe('Ehrengast der Königlichen Liga (ADR 0047)', () => {
  it('lädt genau einmal ein, sobald alle Bedingungen erfüllt sind', () => {
    const { s, id } = kandidat();
    const eins = beendeWoche(s).stand;
    expect(briefe(eins)).toHaveLength(1);
    expect(ehrengastWeg(eins, eins.drachen[id]!).eingeladen).toBe(eins.woche);
    expect(briefe(beendeWoche(eins).stand)).toHaveLength(1);
  });

  it.each(['seelenband', 'hort', 'starts', 'erfolg'] as const)('ohne „%s“ kommt keine Einladung', (mangel) => {
    const { s, id } = kandidat(mangel);
    const danach = beendeWoche(s).stand;
    expect(briefe(danach)).toHaveLength(0);
    expect(ehrengastWeg(danach, danach.drachen[id]!).schritte.filter((x) => !x.erfuellt).map((x) => x.art)).toEqual([mangel]);
  });

  it('zählt Siege erst ab der Regionalliga; dort genügt auch eine gewonnene Meisterschaft', () => {
    const { s, id } = kandidat('erfolg');
    const mit = (n: number, wie: Partial<StartErgebnis>) => {
      const ergebnisse = s.wettbewerb.ergebnisse.map((e, i) => (i < n ? { ...e, platz: 1, ...wie } : e));
      return ehrengastWeg({ ...s, wettbewerb: { ...s.wettbewerb, ergebnisse } }, s.drachen[id]!).schritte.find((x) => x.art === 'erfolg')!;
    };
    expect(mit(EHRENGAST.siege, { liga: 'dorf', meisterschaft: true })).toMatchObject({ ist: 0, erfuellt: false });
    expect(mit(EHRENGAST.siege - 1, { liga: 'regional' })).toMatchObject({ ist: EHRENGAST.siege - 1, erfuellt: false });
    expect(mit(EHRENGAST.siege, { liga: 'regional' }).erfuellt).toBe(true);
    expect(mit(1, { liga: 'regional', meisterschaft: true }).erfuellt).toBe(true);
    expect(mit(1, { liga: 'regional', meisterschaft: true, platz: 2 }).erfuellt).toBe(false);
  });

  it('öffnet nur dem Ehrengast die Königliche Liga, und nicht den Kampf', () => {
    const { s: s0, id } = eingeladen();
    const { stand: s, id: anderer } = fuegeTierHinzu(s0, { art: 'wyvern', geschlecht: 'maennlich' });
    expect(pruefeStart(s, koeniglich('schau').id, id)).toBeNull();
    expect(pruefeStart(s, koeniglich('schau').id, anderer)).toMatch(/Ruf 60/);
    expect(pruefeStart(s, koeniglich('kampf').id, id)).toMatch(/Ruf 60/);
    expect(veranstaltungsGrund(s, koeniglich('kampf'))).toMatch(/Ruf 60/);
    const zugang = anschlagbrett(s).eintraege.find((e) => e.veranstaltung.id === koeniglich('schau').id)!.zugang;
    expect(zugang).toBeNull();
  });

  it('bringt in der oberen Hälfte Ruf, darunter keinen; andere Drachen nur nach der Tabelle der Liga', () => {
    let gesehen = 0;
    for (let seed = 1; seed <= 80; seed++) {
      for (const gast of [true, false]) {
        const { s: s0, id } = eingeladen(seed);
        const { ehrengast: _, ...ohne } = s0.drachen[id]!;
        const s: Spielstand = { ...s0, gestuet: { ...s0.gestuet, ruf: 60 }, drachen: { ...s0.drachen, [id]: gast ? s0.drachen[id]! : ohne } };
        const a = bereiteStartVor(s, koeniglich('rennen').id, id, { fuehrung: 'personal' });
        const e = werteStartAus(a.stand, a.vorbereitung.start.id, 'coach').ergebnis;
        const tabelle = LIGEN.koeniglich.ruf[e.platz! - 1] ?? 0;
        const oben = e.platz! <= e.teilnehmer / 2;
        expect(e.rufAenderung).toBe(gast && oben ? Math.max(tabelle, EHRENGAST.ruf) : tabelle);
        if (gast && oben && e.platz! > 1) gesehen++;
      }
    }
    expect(gesehen).toBeGreaterThan(0);
  });
});
