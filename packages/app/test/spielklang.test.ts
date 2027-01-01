/** Soundeffekte der Minispiele: Katalog, Dateien und Lautstärken gehören zusammen, und jedes Ereignis klingt genau einmal. */
import { describe, expect, it } from 'vitest';
import type { SchiessGegner } from '@drachen/kern';
import { KLANG_DATEIEN } from '../src/lib/klang-dateien.ts';
import { SPIELKLAENGE, andereFassung } from '../src/lib/spielklaenge.ts';
import type { Ablauf } from '../src/minispiele/kampf/ablauf.ts';
import { kampfKlaenge } from '../src/minispiele/kampf/klaenge.ts';
import { flugSchritt } from '../src/minispiele/rennen/flug.ts';
import { bewegungsKlaenge, rennKlaenge } from '../src/minispiele/rennen/klaenge.ts';
import type { Uebergang, ZielAblauf } from '../src/minispiele/zielschiessen/ablauf.ts';
import { zielKlaenge } from '../src/minispiele/zielschiessen/klaenge.ts';
import KATALOG from '../../../werkzeuge/klaenge/klaenge.json';

const arten = (liste: readonly { readonly art: string }[]): string[] => liste.map((x) => x.art);

describe('Soundeffekte der Minispiele', () => {
  it('jeder Klang hat einen Eintrag im Katalog, eine Datei und eine Lautstärke', () => {
    const namen = Object.keys(SPIELKLAENGE).sort();
    expect(Object.keys(KATALOG.klaenge).sort()).toEqual(namen);
    expect([...KLANG_DATEIEN.keys()].sort()).toEqual(namen);
    for (const [art, k] of Object.entries(KATALOG.klaenge)) expect(KLANG_DATEIEN.get(art), art).toHaveLength(k.seeds.length);
    for (const adresse of [...KLANG_DATEIEN.values()].flat()) expect(adresse).toMatch(/^data:[^,]*;base64,/);
  });

  it('zieht jede Fassung, aber nie zweimal hintereinander dieselbe', () => {
    expect([0, 0.3, 0.6, 0.9].map((x) => andereFassung(4, undefined, x))).toEqual([0, 1, 2, 3]);
    expect([0, 0.4, 0.9].map((x) => andereFassung(4, 1, x))).toEqual([0, 2, 3]);
    expect(andereFassung(1, 0, 0.9)).toBe(0);
  });

  it('im Rennen klingen Start, Tore, Brocken, Sprint und Ziel je einmal', () => {
    const still = { t: 0, tore: [], gestreift: [], sprintet: false, fertig: false } as const;
    const lauf = { ...still, t: 1 };
    expect(arten(rennKlaenge(still, still, -Infinity))).toEqual([]);
    expect(arten(rennKlaenge(still, lauf, -Infinity))).toEqual(['start']);
    expect(arten(rennKlaenge(lauf, { ...lauf, tore: ['durch'], sprintet: true }, -Infinity))).toEqual(['torDurch', 'sprint']);
    // setzt der Sprint im Wechsel aus und ein, rauscht es nicht jedes Mal
    expect(arten(rennKlaenge(lauf, { ...lauf, t: 1.1, sprintet: true }, 1))).toEqual([]);
    expect(arten(rennKlaenge({ ...lauf, sprintet: true }, { ...lauf, tore: ['verpasst'], gestreift: [3], sprintet: true, fertig: true }, 1))).toEqual(['torVerpasst', 'gestreift', 'jubel']);
  });

  it('je Zyklus ein Flügelschlag, am Boden zwei Tritte, im Gleiten und ohne Flügel nichts', () => {
    const zaehle = (klasse: 'flug' | 'boden', fluegel: boolean, gleiten = false): number => {
      let f = { phase: 0.1, gleiten: false }, n = 0;
      for (let i = 0; i < 600; i++) {
        const neu = flugSchritt(f, { frequenz: 2, gleiten }, 1 / 60, fluegel);
        n += bewegungsKlaenge(f, neu, klasse, fluegel).length;
        f = neu;
      }
      return n;
    };
    expect(zaehle('flug', true)).toBe(20);
    expect(zaehle('flug', false)).toBe(0);
    expect(zaehle('flug', true, true)).toBe(0);
    expect(zaehle('boden', false)).toBe(40);
  });

  it('im Bänderkampf klingen die Kommandos, der Ausgang und das Ende, aber nichts ohne Wechsel der Phase', () => {
    const gang = { kommando: 'vorstoss', gegnerKommando: 'abwehr', ausgang: 'gewonnen' };
    const ab = (phase: Ablauf['phase'], g: object = gang): Ablauf => ({ phase, zustand: { gaenge: [g] } }) as unknown as Ablauf;
    expect(arten(kampfKlaenge(ab('wahl'), ab('ausfuehrung')))).toEqual(['vorstoss']);
    expect(arten(kampfKlaenge(ab('ausfuehrung'), ab('ausfuehrung')))).toEqual([]);
    expect(arten(kampfKlaenge(ab('ausfuehrung'), ab('treffer')))).toEqual(['treffer', 'bandReisst']);
    expect(arten(kampfKlaenge(ab('ausfuehrung'), ab('treffer', { ...gang, ausgang: 'standgehalten' })))).toEqual(['abwehr']);
    expect(arten(kampfKlaenge(ab('treffer'), ab('ende')))).toEqual(['gong']);
  });

  it('beim Zielschießen klingen Schuss, Einschlag und Verpuffen; wer ausscheidet, wird nicht bejubelt', () => {
    const z = (phase: string, schuesse: readonly object[] = [], verpufft = 0) => ({ phase, schuesse, verpufft }) as unknown as Uebergang['vorher'];
    const ab = (phase: string): ZielAblauf<SchiessGegner> => ({ phase, duell: null }) as unknown as ZielAblauf<SchiessGegner>;
    const hoere = (vorher: Uebergang['vorher'], nachher: Uebergang['vorher']): string[] => arten(zielKlaenge(ab('lauf'), ab('lauf'), [{ vorher, nachher }]));
    expect(hoere(z('laden'), z('flug', [{ art: 'treffer' }]))).toEqual(['schuss']);
    expect(hoere(z('flug', [{ art: 'treffer' }]), z('treffer', [{ art: 'treffer' }]))).toEqual(['zielTreffer']);
    expect(hoere(z('flug', [{ art: 'daneben' }]), z('treffer', [{ art: 'daneben' }]))).toEqual(['daneben']);
    expect(hoere(z('laden'), z('zielen', [], 1))).toEqual(['verpufft']);
    expect(arten(zielKlaenge(ab('lauf'), ab('fertig'), []))).toEqual(['jubel']);
    expect(arten(zielKlaenge(ab('cut'), ab('fertig'), []))).toEqual([]);
  });
});
