/**
 * Mechanik der Abenteuer (ADR 0032, Bauabschnitt 2) an kleinen Testdaten: Der Spielkatalog bringt noch keine
 * Abenteuer-Inhalte mit; die Szenen hier hängt der Test über `vi.mock` an die Kataloge an.
 */
import { describe, expect, it, vi } from 'vitest';
import type { AusflugSzeneDef } from '../../src/spiel/daten/ausfluege.ts';
import {
  type Drache, type Spielstand, laufenderAusflug, pruefeAusflugswahl, waehleImAusflug,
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
