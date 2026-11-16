/**
 * Mechanik der Abenteuer (ADR 0032, Bauabschnitt 2) an kleinen Testdaten: Der Spielkatalog bringt noch keine
 * Abenteuer-Inhalte mit; die Szenen hier hängt der Test über `vi.mock` an die Kataloge an.
 */
import { describe, expect, it, vi } from 'vitest';
import type { AusflugSzeneDef } from '../../src/spiel/daten/ausfluege.ts';
import {
  type Drache, type Spielstand, abenteuerbuchSeite, laufenderAusflug, pruefeAusflugswahl, waehleImAusflug, wesenZuege,
} from '../../src/index.ts';
import { fuegeTierHinzu, leeresGestuet } from './hilfen.ts';

const TEST = vi.hoisted(() => {
  const ergebnis = (text: string) => ({ text, bindung: 1 });
  const szenen: AusflugSzeneDef[] = [
    {
      id: 'test-vier', ziel: 'wald', titel: 'Vier Wege', text: '{name} steht an einer Kreuzung.',
      voraussetzungen: [{ art: 'geruecht', geruecht: 'koehlerin' }, { art: 'gegenstand', gegenstand: 'fernrohr' }],
      wahl: [
        { text: 'Links', ergebnis: ergebnis('Links.') },
        { text: 'Rechts', ergebnis: ergebnis('Rechts.') },
        { text: 'Geradeaus', ergebnis: ergebnis('Geradeaus.') },
        { text: 'Zurück', ergebnis: { text: 'Zurück.', stimmung: 1 } },
      ],
    },
    {
      id: 'test-offen', ziel: 'wald', titel: 'Der Spalt', text: '{name} schaut in einen Spalt.',
      voraussetzungen: [{ art: 'geruecht', geruecht: 'koehlerin' }, { art: 'gegenstand', gegenstand: 'fernrohr' }],
      wahl: [
        { text: 'Warten', ergebnis: { text: 'Gewartet.', bindung: 1, schliesstAb: true } },
        { text: 'Umgehen', ergebnis: { text: 'Umgangen.', bindung: 1, schliesstAb: true } },
        { text: 'Hindurch', oeffnetDurch: { art: 'wesen', zug: 'mutig' }, ergebnis: { text: 'Hindurch.', bindung: 2, schliesstAb: true } },
        { text: 'Hinüber', oeffnetDurch: { art: 'wert', attribut: 'wendigkeit', ab: 0 }, ergebnis: { text: 'Hinüber.', bindung: 2, schliesstAb: true } },
      ],
    },
    {
      id: 'test-zu', ziel: 'wald', titel: 'Die Wand', text: '{name} steht vor einer Wand.',
      voraussetzungen: [{ art: 'geruecht', geruecht: 'koehlerin' }, { art: 'gegenstand', gegenstand: 'fernrohr' }],
      wahl: [
        { text: 'Warten', ergebnis: ergebnis('Gewartet.') },
        { text: 'Umkehren', ergebnis: ergebnis('Umgekehrt.') },
        { text: 'Hinauf', oeffnetDurch: { art: 'wert', attribut: 'wendigkeit', ab: 101 }, ergebnis: ergebnis('Hinauf.') },
      ],
    },
  ];
  return { szenen };
});

vi.mock('../../src/spiel/daten/ausfluege.ts', async (original) => {
  const echt = await original<typeof import('../../src/spiel/daten/ausfluege.ts')>();
  return { ...echt, ALLTAGSSZENEN: [...echt.ALLTAGSSZENEN, ...TEST.szenen] };
});

function gestuet(aenderung: Partial<Drache> = {}): { s: Spielstand; id: string } {
  const a = fuegeTierHinzu(leeresGestuet(5), { art: 'funkendrache', geschlecht: 'weiblich', aenderung: { bindung: 30, rufname: 'Funkel', ...aenderung } });
  return { s: a.stand, id: a.id };
}

/** Ein laufender Ausflug mit einer bestimmten Szene (wie nach `beginneAusflug`). */
function mitSzene(s: Spielstand, drachenId: string, szene: string): Spielstand {
  const ziel = TEST.szenen.find((x) => x.id === szene)?.ziel ?? 'wald';
  return { ...s, zuwendung: { ...s.zuwendung, ausflug: { drachenId, ziel, szene, woche: s.woche } } };
}

describe('Zwei bis vier Wahlen je Szene', () => {
  it('alle vier Wahlen sind wählbar und werden mit ihrer Stelle vermerkt; eine fünfte gibt es nicht', () => {
    const { s, id } = gestuet();
    const lauf = mitSzene(s, id, 'test-vier');
    expect(laufenderAusflug(lauf)!.wahl.map((w) => w.index)).toEqual([0, 1, 2, 3]);
    expect(pruefeAusflugswahl(lauf, 4)).toMatch(/eine der Möglichkeiten/);
    expect(pruefeAusflugswahl(lauf, 1.5)).toMatch(/eine der Möglichkeiten/);
    for (const wahl of [0, 1, 2, 3]) {
      const r = waehleImAusflug(lauf, wahl);
      expect(r.ergebnis.wahl).toBe(TEST.szenen[0]!.wahl[wahl]!.text);
      expect(r.stand.ausfluege.erlebt['test-vier']!.gewaehlt).toEqual([wahl]);
    }
  });
});

describe('Vom Drachen geöffnete Wahl', () => {
  it('erscheint nur, wenn sie offen ist, mit Vermerk; sonst ist sie nicht wählbar', () => {
    const { s, id } = gestuet();
    const zu = mitSzene(s, id, 'test-zu');
    expect(laufenderAusflug(zu)!.wahl.map((w) => w.index)).toEqual([0, 1]);
    expect(laufenderAusflug(zu)!.wahl.every((w) => w.geoeffnet === null)).toBe(true);
    expect(pruefeAusflugswahl(zu, 2)).toMatch(/eine der Möglichkeiten/);
    // Ein Wert ab 0 ist immer offen; der Vermerk nennt den Drachen.
    const offen = laufenderAusflug(mitSzene(s, id, 'test-offen'))!;
    expect(offen.wahl.find((w) => w.index === 3)).toMatchObject({ text: 'Hinüber', geoeffnet: 'Weil Funkel wendig genug ist.', moeglich: true });
  });

  it('der Wesenszug öffnet die Wahl genau dann, wenn der Drache ihn hat (über viele Drachen)', () => {
    let s = leeresGestuet(9);
    const gesehen = new Set<boolean>();
    for (let i = 0; i < 40; i++) {
      const t = fuegeTierHinzu(s, { art: i % 2 ? 'funkendrache' : 'glutdrache', geschlecht: i % 3 ? 'weiblich' : 'maennlich' });
      s = t.stand;
      const mutig = wesenZuege(s.drachen[t.id]!).includes('mutig');
      gesehen.add(mutig);
      const w = laufenderAusflug(mitSzene(s, t.id, 'test-offen'))!.wahl.find((x) => x.index === 2);
      expect(w !== undefined, t.id).toBe(mutig);
      if (w) expect(w.geoeffnet).toBe(`Weil ${s.drachen[t.id]!.rufname} mutig ist.`);
      expect(pruefeAusflugswahl(mitSzene(s, t.id, 'test-offen'), 2) === null).toBe(mutig);
    }
    expect([...gesehen].sort()).toEqual([false, true]);
  });

  it('das Abenteuerbuch vermerkt nach dem Abschluss, dass es einen anderen Weg gegeben hätte', () => {
    const { s, id } = gestuet();
    const ueber = waehleImAusflug(mitSzene(s, id, 'test-offen'), 3).stand;
    const eintrag = (stand: Spielstand) => abenteuerbuchSeite(stand, 'wald')!.eintraege.find((e) => e.schluessel === 'szene:test-offen');
    // Der mutige Weg (Stelle 2) blieb ungegangen.
    expect(eintrag(ueber)).toMatchObject({ zustand: 'abgeschlossen', andererWeg: true });
    // Wer beide geöffneten Wege gegangen ist, bekommt keinen Vermerk; nicht abgeschlossene Szenen nie.
    const beide = { ...ueber, ausfluege: { ...ueber.ausfluege, erlebt: { ...ueber.ausfluege.erlebt, 'test-offen': { ...ueber.ausfluege.erlebt['test-offen']!, gewaehlt: [2, 3] } } } };
    expect(eintrag(beide)).toMatchObject({ andererWeg: false });
    const offen = waehleImAusflug(mitSzene(s, id, 'test-zu'), 0).stand;
    expect(abenteuerbuchSeite(offen, 'wald')!.eintraege.find((e) => e.schluessel === 'szene:test-zu')).toMatchObject({ zustand: 'erlebt', andererWeg: false });
  });
});
