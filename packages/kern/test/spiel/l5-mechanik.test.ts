import { describe, expect, it } from 'vitest';
import {
  neuesSpiel, szeneFehlt, szeneMoeglich, voraussetzungErfuellt, wahlOffen, type AusflugSzeneDef,
} from '../../src/index.ts';

describe('L5-Kern-Erweiterungen (E1–E4)', () => {
  it('E1: Jahreszeit als Voraussetzung sperrt mit „Erst im Winter.“ außerhalb des Winters', () => {
    const s = neuesSpiel(1); // Woche 1 = Frühling
    const szene: AusflugSzeneDef = {
      id: 'test-winter',
      ziel: 'bergsee',
      titel: 'Lichterfest',
      text: 'Schnee liegt am See.',
      voraussetzungen: [{ art: 'jahreszeit', jahreszeit: 'winter' }],
      wahl: [
        { text: 'Mitfeiern', ergebnis: { text: 'Schön.', schliesstAb: true } },
        { text: 'Zuschauen', ergebnis: { text: 'Ruhig.', schliesstAb: true } },
      ],
    };
    const woche = (w: number) => ({ woche: w, bannstueckeGeloest: 0 });
    expect(voraussetzungErfuellt({ art: 'jahreszeit', jahreszeit: 'winter' }, s.ausfluege, woche(1))).toBe(false);
    expect(voraussetzungErfuellt({ art: 'jahreszeit', jahreszeit: 'fruehling' }, s.ausfluege, woche(1))).toBe(true);
    expect(szeneFehlt(szene, s.ausfluege, woche(1))).toBe('Erst im Winter.');
    expect(szeneMoeglich(szene, s.ausfluege, woche(1))).toBe(false);
    // Woche 19 = Winter (1–6 Frühling, 7–12 Sommer, 13–18 Herbst, 19–24 Winter)
    expect(szeneFehlt(szene, s.ausfluege, woche(19))).toBeNull();
    expect(szeneMoeglich(szene, s.ausfluege, woche(19))).toBe(true);
  });

  it('E2: Art, Eigenheit und Lieblingsbeschäftigung öffnen eine Wahl mit Vermerk', () => {
    const s = neuesSpiel(2);
    const id = Object.keys(s.drachen).find((k) => s.drachen[k]!.status === 'stall')!;
    const d = s.drachen[id]!;
    const mitArt = { text: 'Spezial', oeffnetDurch: { art: 'art' as const, spielArt: 'funkendrache' as const }, ergebnis: { text: 'Ok.' } };
    const offenArt = wahlOffen(s, d, mitArt);
    expect(offenArt.offen).toBe(true);
    expect(offenArt.vermerk).toContain('Funkendrache');

    const mitBesch = {
      text: 'Lieblingsweg',
      oeffnetDurch: { art: 'beschaeftigung' as const, beschaeftigung: d.vorlieben.beschaeftigung },
      ergebnis: { text: 'Ok.' },
    };
    expect(wahlOffen(s, d, mitBesch).offen).toBe(true);
  });
});
